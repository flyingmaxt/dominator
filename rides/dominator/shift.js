import {dominator} from './ride.js'
import {admitParty,resolveParty,heightLook} from './passengers.js'
import {noteConduct} from '../../engine/conduct.js'
import {newShop,wear,journal} from './workshop.js'
import {newController,scan} from './controller.js'
import {newAir,airStep} from './air.js'
import {initConsole,request,record,sample,pending,operatorHint,inhibit,lbs,psi,driving} from './console.js'
import {initFaults,faultTick,faultEvent,find,settle,raise,weighCells,callTech,blocks,techNeedsEmpty} from './faults.js'
import {newBank,allocateSeats,planBoarding,seatGuests,correction,autoRepair} from './boarding.js'
import {bit,inspectionState} from './inspection.js'
import {Line} from './queue.js'
import {Simulator,inspect,smooth,restraintSeconds,restraintTravel} from './sim.js'
import {updateDay} from './day.js'
import {station,dist,crewZone,crewRoute,inPen,local} from './platform.js'
import {initRiders,planIssues,updateRiders,atSeat,applyFit,issueAt,removeRider,feed,updateSignals,inView,seen} from './riders.js'

const dt=1/240
// One human position per shift. The platform crew works independently of the
// booth: they load, check and unload on their own and signal the all-clear.
// The load attendant works from a safe zone outside the restricted area, with
// their own gate and panel: LOAD GATE and UNLOAD GATE magnet switches and a
// maintained ENABLE button. Nobody is in the restricted area while the ride
// operates.
// The operator never calls a group. They lock, weigh, fill, launch and
// handle whatever the plant does wrong.
export class Shift extends Simulator{
 constructor(drop,event,role='operator'){
  super(drop,event)
  Object.assign(this,inspectionState(),{role,splitWeigh:true,bankSeats:newBank(),arrival:null,gate:0,magnet:true,called:false,pushing:false,post:station(drop),zone:crewZone(drop),exitMagnet:true,exitGate:0,exitPushing:false,opGate:0,clearKey:false,clearHeld:false,body:null,line:new Line(drop),passengers:[],gripping:false,riderKg:[]})
  initConsole(this);initFaults(this);initRiders(this)
  this.program=role==='operator'?'manual':'auto'
  this.stats={dispatches:0,interval:0,last:null,downtime:0,wait:0,served:0,seconds:{}}
  this.shop=newShop();this.plc=newController();this.pneumatics=newAir()
  this.loadingMotion=null;this.valveTravel=0;this.posts=0;this.closed=false
 }
 trip(){this.sequence=false;this.slowDown=false;return super.action('stop')}
 mode(p){
  const old=this.phase
  if(p==='abort')this.interrupted=true
  super.mode(p)
  if(['idle','vent','abort','lower','fillhold'].includes(p))this.sequence=false
  if(p==='idle')this.slowDown=false
  if(p==='flight'||p==='lift'){
   const st=this.stats
   if(this.weatherHold)noteConduct(this,'weatherDispatch','','operator')
   // Dispatch spacing only counts while a full group was waiting: an empty
   // queue is not the crew's pace.
   if(st.last!=null&&st.busy)(st.busyIntervals??=[]).push(this.time-st.last)
   st.busy=this.line.people.length+this.line.fast.length>=12
   if(st.last!=null)st.interval=this.time-st.last
   st.last=this.time;st.dispatches++
  }
  if(p==='exiting')this.exitRequested=false
  const words={armed:'TANK AT SETPOINT · '+psi.tank(this.targetTank)+' PSI',flight:'LAUNCH VALVE OPEN',lift:'LIFT VALVE OPEN',summit:'TOP BRAKE ON · TURBO FILL',
   abort:'CONTROLLED DESCENT',lower:'CAR LOWERING',settle:'RESIDUAL VENT'}
  if(words[p]&&old!==p)record(this,words[p])
  if(p==='boarding')faultEvent(this,'boarding')
 }
 // During loading the pawls can move while the boarding clock and gate keep running.
 get restraintMotion(){
  return this.loadingMotion?.motion||(['locking','unlocking'].includes(this.phase)?this.phase:null)
 }
 get lockSelected(){return this.restraintMotion?this.restraintMotion==='locking':this.bar>.5}
 moveRestraints(motion){
  if(motion==='locking'){this.relock=false;wear(this,motion)}
  else this.releasing=this.bankSeats.map(b=>[b.bar,b.belt])
  if(!this.run||this.done||this.phase!=='boarding'&&!this.gate&&this.magnet){
   this.mode(motion);return
  }
  this.loadingMotion={motion,start:this.time}
  this.event(motion)
 }
 advanceLoadingMotion(){
  const {motion,start}=this.loadingMotion
  const elapsed=this.time-start
  this.bar=restraintTravel(motion,elapsed)
  if(motion==='unlocking')this.releaseSeats(elapsed)
  if(elapsed<restraintSeconds)return
  this.loadingMotion=null;this.event('click')
  if(motion==='locking'){
   this.manual=true;faultEvent(this,'locked')
  }else if(this.reseat){
   // Keep the manifest, seat assignments and fit limits, including guests still walking.
   this.reseat=false
   for(let i=0;i<this.group;i++){
    const b=this.bankSeats[this.places?.[i]??i]
    b.waiting=true;b.resumeAt=this.time-this.arrival
   }
  }
 }
 releaseSeats(elapsed){
  this.bankSeats.forEach((b,i)=>{
   const [bar,belt]=this.releasing[i]
   const u=Math.max(0,elapsed-(b.releaseDelay||0))
   b.belt=belt*(1-smooth(u/.34))
   b.bar=bar*(1-smooth((u-.34)/1.11))
   b.reach=b.thread=0
  })
 }
 get runningDesk(){return this.role!=='attendant'}
 get canWalk(){return false}
 walk(){return false}
 get supplyRate(){
  const a=this.pneumatics
  return .00245*Math.sqrt(295/(273+a.ambient))*this.comps.reduce((sum,c)=>sum+(c.run?1-Math.max(0,c.temp-165)*.0015:0),0)
 }
 setKey(key){
  if(!['off','maint','run'].includes(key))return false
  if(this.role!=='operator'&&!this.opening)return false
  const was=this.key
  if(was===key)return true
  this.key=key;this.sequence=false;this.auto=false;this.event('key')
  if(key==='off'){this.clear();this.weightValid=false;this.ventOpen=false;this.mass=0}
  if(key==='maint'){this.group=0;this.called=this.admit=false;record(this,'MAINTENANCE MODE')}
  if(key==='run'&&was==='maint'){
   if(this.shop.phase==='testing'&&!this.testRequired&&!this.shop.player){
    journal(this,'Test accepted · returned to operations');this.shop.job=null;this.shop.phase='complete'
   }
   this.group=9+Math.floor(Math.random()*4);this.done=false;record(this,'RUN MODE')}
  return true
 }
 get exit(){
  if(this.access&&this.phase==='boarding'){
   const start=(this.group-1)*1.02
   return Math.max(this.exitGate,smooth((this.t-start+1.4)/1.4)*(1-smooth((this.t-start-3.6)/1.35)))
  }
  return this.exitGate
 }
 // The ride is in operation from ENABLE until the car is back and stopped:
 // the restricted area stays empty.
 get stationPhase(){
  return ['idle','boarding','exiting','resetting','checking','recall','locking','unlocking','opening','closing'].includes(this.phase)
 }
 get inOperation(){
  return !this.stationPhase||this.phase==='idle'&&(this.height>.006||this.crewClear&&!this.done)
 }
 get atExit(){return this.body&&dist(this.zone.exit,this.body)<.7}
 get inPen(){return inPen(this.body,this.drop)}
 get entrance(){return this.done?0:this.gate}
 get near(){return this.body&&dist(this.post,this.body)<.6}
 get secured(){return this.magnet&&this.exitMagnet&&this.exitGate===0&&this.clearHeld&&super.secured&&this.bankSeats.every(b=>!correction(b))}
 get ready(){
  return this.phase==='armed'&&!inhibit(this,'boost')
 }
 get settling(){return this.bankSeats.some(b=>b.waiting)}
 get loadingOpen(){return !this.closed&&this.run&&this.power&&!this.stop&&!this.unloadRequested&&!techNeedsEmpty(this)&&!blocks(this,'load')}
 get task(){
  if(this.stop||!this.run)return ''
  // Unloading: unlock the UNLOAD GATE at the panel, walk in through the crew
  // gate and open the unload gate; after the guests leave, close it and lock it
  // again from the panel.
  if(this.phase==='resetting')return this.exitGate>0?'closeExit':!this.exitMagnet?'lockExit':''
  if(this.phase==='exiting')return 'unloading'
  // The crew carries on with the unload gate while the booth releases the restraints.
  if(this.phase!=='idle'&&!(this.done&&this.phase==='unlocking'))return ''
  if(this.done){
   if(!this.count||this.height>.006)return ''
   if(this.exitMagnet&&this.exitGate===0)return 'unlockExit'
   return this.exitGate<1?'openExit':'unloading'
  }
  if(this.crewSignal)return 'hold'
  // Weather hold: nobody boards. Secure the load gate and wait for Park Ops.
  if(this.weatherHold&&!this.count)return this.gate?'close':!this.magnet?'latch':''
  if(!this.count&&(this.bar||this.loadingMotion)&&!this.closingCall)return ''
  if(!this.called)return 'call'
  if(find(this,'gate')&&this.count&&this.magnet&&!this.gateCheck)return 'relatch'
  if(this.closingCall)return 'cancel'
  if(!this.count&&this.group)return this.magnet?'release':this.gate===1?'waiting':'open'
  if(this.gate)return 'close'
  if(!this.magnet)return 'latch'
  if(this.loadingMotion||this.unloadRequested)return ''
  if(this.settling)return 'settling'
  if(!this.bar)return 'lower'
  if(!this.crewClear)return this.checked===12?'signal':'inspect'
  return 'charge'
 }
 get next(){
  if(this.stop||!this.run)return super.next
  if(this.done)return this.phase==='idle'&&this.bar?'bars':''
  if(this.phase==='weighed')return this.secured?'fill':''
  if(this.phase!=='idle')return super.next
  return ({call:'load',lower:'bars',charge:this.air>.97&&this.secured?'weigh':''})[this.task]||''
 }
 get hint(){
  if(this.weatherHold&&this.run&&!this.count&&this.phase==='idle'&&!this.gate&&this.magnet)return ['Weather hold','Lightning within 10 miles. The queue stays closed until Park Ops lifts the hold, 30 minutes after the last strike.']
  if(this.closed&&!this.count&&this.run&&this.phase==='idle')return this.closing?['Closed for the day','Choose New shift to start another day.']:['Tower closed','Use Shift log to reopen this tower.']
  if(this.role==='operator')return operatorHint(this)
  if(this.stop)return ['Emergency stop',this.phase!=='idle'?'Waiting for the car and crew to stop.':'Operator resetting the ride.']
  if(this.phase==='recall')return ['Crew returning','Checks invalidated.']
  if(this.closed&&!this.count)return ['Tower closed','The other tower can operate independently.']
  if(this.opening&&!this.run)return ['Opening test','The booth is cycling the empty carriage.']
  if(!this.run)return [this.power?'Maintenance':'Power off','Ride closed by the booth.']
  const att=!this.runningDesk,pen=this.inPen,panel=t=>att?pen?t:'Return to your panel in the safe zone · B':null
  const pre=['weighing','weighed','charging','fillhold','armed','delay'].includes(this.phase)
  if(this.phase==='resetting')return this.task==='closeExit'?['Unload complete',att?this.atExit?'Hold G to close the unload gate.':'Walk to the unload gate · B':'Attendant closing the unload gate.']:
   this.task==='lockExit'?['Unload gate closed',panel('Turn UNLOAD GATE to LOCK · U')||'Attendant locking the unload gate.']:['Station reset','Unload gate locked.']
  if(this.phase==='exiting')return ['Unloading','Guests leaving by the unload gate.']
  if(this.phase==='opening')return ['Exit gate','Opening the exit for departing guests.']
  if(this.phase==='weighed')return ['Car weighed',att&&!this.clearHeld?'ENABLE released · Hold C or the ride cannot launch.':'Operator preparing to fill.']
  if(this.phase==='locking')return ['Locking restraints','Operator selected LOCK.']
  if(this.phase==='boarding')return ['Boarding',this.count+' of '+this.group+' seated · Guests are securing their restraints.']
  if(this.phase==='checking')return ['Restraint checks',this.checked===12?'Attendant returning to the safe zone.':this.checked+' of 12 checked · Waiting for the all-clear.']
  if(att&&pre&&this.crewClear&&!this.clearHeld)return ['ENABLE released','Hold ENABLE · C. The ride will not launch without it.']
  if(this.phase==='armed'&&!this.ready)return ['Dispatch held',inhibit(this,'boost')]
  if(this.phase==='armed')return ['Ready to dispatch',att?'Keep holding ENABLE in the safe zone.':'Attendant holding ENABLE in the safe zone.']
  if(this.crewSignal&&!inView(this.body,this.drop))return ['Booth can\'t see you','Return to your stand in the safe zone to signal '+(this.crewSignal==='stop'?'STOP':'RELEASE')+' · B']
  if(this.crewSignal==='stop')return ['Attendant · STOP signal','Arms crossed overhead in view of the booth. Waiting for the operator to cancel the cycle.']
  if(this.crewSignal==='release')return ['Attendant · RELEASE signal','Fist opening and closing in view of the booth. Waiting for the operator to release the restraints.']
  if(att&&this.phase==='idle'&&this.crewClear&&!this.done&&!seen(this,'clear'))return ['Thumbs up',panel(this.clearHeld?'Holding ENABLE · Give the booth a thumbs up · H':'Hold ENABLE · C, and give the booth a thumbs up · H')]
  if(this.phase!=='idle')return super.hint
  if(this.done){
   const t=this.task
   if(t==='unlockExit')return ['Back at station',panel('Turn UNLOAD GATE to UNLOCK · U')||'Attendant unlocking the unload gate.']
   if(t==='openExit')return ['Unload gate unlocked',att?this.atExit?'Hold G to open the unload gate.':'Go through your gate to the unload gate · B':'Attendant opening the unload gate.']
   return this.bar?['Unload gate open','Operator releasing restraints.']:['Unloading','Guests leaving by the unload gate.']
  }
  const percentage=Math.round(100*this.entrance)+'% open',load=t=>att?this.near?t:'Walk to the load gate · B':null
  return ({
   relatch:['Gate lock unproven',att?'Unlock LOAD GATE at the panel, pull the gate back to the latch and lock it again.':'Attendant re-latching the load gate.'],call:['Station ready',att?'Load when the next group is at the gate.':'Crew preparing to load.'],
   release:['Loading',panel('Turn LOAD GATE to UNLOCK · M')||'Attendant unlocking the load gate.'],
   open:['Load gate unlocked · '+percentage,load('Grab the handle and drag up and left to open.')||'Attendant opening the load gate.'],
   waiting:['Waiting for riders',this.line.staged+' of '+this.group+' at the gate · Boarding starts when the group arrives.'],
   close:['All aboard · '+percentage,load('Drag the handle down and right to close.')||'Attendant closing the load gate.'],
   latch:['Load gate closed',panel('Turn LOAD GATE to LOCK · M')||'Attendant locking the load gate at the panel.'],
   settling:['Guests settling in','Waiting for the last riders to finish.'],
   lower:['Load gate locked',att?!this.relock?'Waiting for the operator to lock the restraints.':seen(this,'lock')?'Closed fist seen. Operator locking restraints.':panel('Show the booth a closed fist to lock · H'):this.relock?'Attendant signalling LOCK.':'Operator locking restraints.'],
   inspect:[this.checked+' / 12 checked',att?pen?'Go through your gate onto the platform and check every seat · N':'Secure any open harnesses and belts before checking.':'Attendant starting restraint checks.'],
   signal:['All 12 seats checked',att?panel('Hold ENABLE · C, and give the booth a thumbs up · H'):'Attendant returning to the safe zone.'],
   charge:['Platform clear',att?'Keep holding ENABLE until the car launches.':'Operator preparing the ride.']
  })[this.task]||super.hint
 }
 clear(){
  super.clear()
  this.clearKey=this.clearHeld=false
  Object.assign(this,inspectionState())
 }
 beginPull(i,part,point=null,key=null){
  if(this.runningDesk||this.task!=='inspect'||this.pull||!this.body?.canReach(i)||!bit[part]||this.body.path.length)return false
  if(this.checks[i]&bit[part])return false
  const g=this.guestIssue(i)
  if(g&&(g.kind!=='fit'||g.stage==='remove')){this.guestNote=g;this.guestNoteUntil=this.time+2.5;return false}
  const fix=correction(this.bankSeats[i])
  if(fix&&part!==(fix==='lower'?'bar':'belt'))return false
  this.pull={fix,i,part,point,key,start:this.time,amount:0,side:0,taut:false}
  this.recoil=null
  this.event('grasp')
  return true
 }
 tension(amount,side=0){
  const p=this.pull
  if(!p||!Number.isFinite(amount)||!Number.isFinite(side))return
  if(this.task!=='inspect'||!this.body?.canReach(p.i)){this.endPull(true);return}
  p.amount=Math.min(1,Math.max(0,amount));p.side=side
  if(p.fix){p.taut=p.amount>=1&&(p.fix!=='buckle'||Math.abs(side)<=.28);return}
  if(!p.taut&&p.amount>=1){
   p.taut=true
   this.event(p.part==='bar'?'barStop':'belt')
  }
 }
 endPull(cancel=false){
  const p=this.pull
  if(!p)return false
  this.pull=null
  this.recoil={...p,end:this.time}
  if(cancel||!p.taut||this.task!=='inspect'||!this.body.canReach(p.i))return false
  if(p.fix){
   const b=this.bankSeats[p.i],fit=issueAt(this,p.i,['fit'])
   if(p.fix==='lower'&&fit&&(b.fitStop??1)<1){
    fit.pushes=(fit.pushes||0)+1
    if(fit.marginal&&fit.pushes>1){b.bar=1;b.fitStop=1;fit.stage='done';this.event('ratchet');feed(this,'Breathe out for me... there, it clicked.',{who:'You',heard:true,seat:p.i});return true}
    b.bar=b.fitStop;this.recoil.amount=0;this.event('ratchet')
    feed(this,fit.marginal?'It\'s one click short. Ask them to breathe out and push again.':'The harness stops short of the last click. This guest does not fit. Take them off: R signals RELEASE to the booth.',{who:'Seat '+String(p.i+1).padStart(2,'0'),heard:true,seat:p.i})
    return false
   }
   this.bankSeats[p.i][p.part]=1
   this.recoil.amount=0
   this.event(p.fix==='lower'?'ratchet':'snap')
   return true
  }
  if(correction(this.bankSeats[p.i]))return false
  this.checks[p.i]|=bit[p.part]
  this.event('settle')
  if(this.checks[p.i]===3)this.verify(p.i)
  return true
 }
 verify(i){
  if(this.runningDesk||this.task!=='inspect'||!this.body?.canReach(i)||this.verified[i]||this.checks[i]!==3||correction(this.bankSeats[i]))return false
  this.verified[i]=true;this.checked++;this.event('tick');return true
 }
 // ENABLE at the attendant panel, after every seat is checked and the
 // attendant is back in the safe zone. It is a maintained button: the PLC sees
 // it only while it is held, and the crew holds it until the car launches.
 signal(){
  this.crewClear=true;this.clearKey=true;this.cool=0;this.event('ready')
 }
 // UNLOAD GATE magnet switch on the attendant panel.
 switchExit(){
  this.exitMagnet=!this.exitMagnet;this.cool=0;this.event(this.exitMagnet?'latch':'key')
 }
 positionExit(value){
  if(value===this.exitGate)return
  if(this.exitGate===0||this.exitGate===1)this.event('hinge')
  this.exitGate=value
  if(value===0||value===1){this.event('latch');this.exitPushing=false;this.cool=0}
 }
 switchMagnet(){
  if(this.task==='relatch'){this.gate=.16;this.reseatingGate=true}
  this.magnet=!this.magnet;this.cool=0;this.event(this.magnet?'latch':'key')
  if(this.magnet&&this.count){
   if(this.reseatingGate){settle(this,'gate');this.reseatingGate=false}
   else faultEvent(this,'latched')
  }
 }
 get awaiting(){return this.group>0&&!this.count&&!this.done&&this.phase==='idle'&&!this.line.ready(this.group)}
 get canGrab(){return !this.runningDesk&&this.near&&!this.magnet&&['open','waiting','close','latch'].includes(this.task)}
 grab(){
  if(!this.canGrab)return false
  this.gripping=true;this.pushing=false;return true
 }
 moveGate(fraction){
  if(!this.gripping||!this.canGrab||!Number.isFinite(fraction))return false
  this.positionGate(Math.max(0,Math.min(1,fraction)))
  return true
 }
 positionGate(value){
  if(value===this.gate)return
  if(this.gate===0||this.gate===1)this.event('hinge')
  this.gate=value
  if(value===0||value===1){
   this.event('latch');this.pushing=false;this.cool=0
  }
 }
 // The panel stays live in the pen. Gate switches may be reversed while closed.
 panelIssue(k){
  if(!this.inPen)return 'Return to the attendant panel in the safe zone.'
  if(this.stop||!this.run)return 'Station controls stopped.'
  if(k==='signal'){
   if(this.task==='signal'||this.crewClear&&!this.done&&['idle','weighing','weighed','charging','fillhold','armed','delay'].includes(this.phase))return ''
   return 'ENABLE requires locked gates and all twelve seat checks before dispatch.'
  }
  if(this.height>.006||this.crewClear&&!this.done)return 'Gate controls locked during operation.'
  if(k==='magnet'){
   if(this.gate)return 'Close the load gate before locking it.'
   if(this.phase!=='idle'||this.done||!this.exitMagnet||this.exitGate)return 'Load gate unavailable during boarding, unloading or a cycle.'
   return ''
  }
  if(this.exit)return 'Close the unload gate before locking it.'
  return this.done&&['idle','unlocking','resetting'].includes(this.phase)?'':'Unload gate available after the car returns.'
 }
 action(k){
  if(this.role==='operator')return request(this,k)
  if(k==='boost'&&this.ready&&this.hold>=1)return request(this,k,true)
  if(this.role==='attendant'){
   if(this.encounter&&this.near&&(k==='talk'||k==='remove'&&this.encounter.kind==='height'))return resolveParty(this,this.encounter.kind==='height'?k==='talk'?'admit':'refuse':undefined)
   if(k==='talk'||k==='remove')return this.guestAction(k)
   if(k==='stopSignal')return this.stopSignal()
   if(k==='hand'||k==='fist')return this.handSignalKey(k==='fist'?'lock':'clear')
   if(k==='signalUp'){this.clearKey=false;return true}
   if(this.gripping)return false
   const a=this.task
   if(['magnet','exitMagnet','signal'].includes(k)){
    if(this.panelIssue(k))return false
    if(k==='magnet'){
     if(this.weatherHold&&this.magnet&&!this.count&&!this.weatherHold.noted){this.weatherHold.noted=true;noteConduct(this,'weatherSlow','load gate unlocked','attendant')}
     this.switchMagnet()
    }
    else if(k==='exitMagnet')this.switchExit()
    else if(a==='signal')this.signal()
    else this.clearKey=true
    return true
   }
   if(k==='swing'&&this.near&&['open','close'].includes(a)){this.pushing=true;return true}
   if(k==='swing'&&this.atExit&&['openExit','closeExit'].includes(a)){this.exitPushing=true;return true}
   return false
  }
  return false
 }
 // A guest problem at a seat the attendant player can reach.
 guestIssue(i){
  return this.issues.find(x=>x.seat===i&&(x.kind==='item'&&x.stage==='pending'||x.kind==='scared'&&!x.early&&x.stage==='pending'||x.stage==='remove'||x.kind==='late'&&x.stage==='recheck'||x.kind==='fit'&&x.stage==='pending'&&x.pushes))
 }
 get guestPrompt(){
  if(this.role!=='attendant'||!this.body)return null
  if(this.encounter&&this.near){
   const e=this.encounter
   if(e.kind==='height')return {seat:-1,title:'At the '+dominator.minHeight+' in marker · '+heightLook(e.p.heightIn,dominator.minHeight),tip:'Rides · I    Too short · R',keys:['talk','remove']}
   return {seat:-1,title:e.question,tip:e.action+' · I',keys:['talk']}
  }
  const late=this.issues.find(x=>x.kind==='late'&&x.stage==='out')
  if(late)return {seat:late.seat,issue:late,title:'Seat '+String(late.seat+1).padStart(2,'0')+' · '+(late.what==='belt'?'belt unbuckled':late.what==='phone'?'phone out':'hat off'),tip:'Signal STOP to the booth now · X',keys:['stopSignal']}
  if(this.task!=='inspect'&&this.task!=='hold')return null
  for(let i=0;i<12;i++){
   if(!this.body.canReach(i))continue
   const g=this.guestIssue(i)
   if(!g)continue
   const seat='Seat '+String(i+1).padStart(2,'0')
   if(g.stage==='remove')return {seat:i,issue:g,title:seat+' · guest coming off',tip:this.crewSignal==='release'?'RELEASE signalled. Waiting for the booth.':'Signal RELEASE to the booth · R',keys:this.crewSignal?[]:['remove']}
   if(g.kind==='item')return {seat:i,issue:g,title:seat+' · holding '+g.item,tip:g.asked?(g.leaves?'Guest refuses. Take them off · R':'Insist: bin or step off · I'):'Loose article. Ask for it · I',keys:g.asked&&g.leaves?['remove']:['talk']}
   if(g.kind==='scared')return {seat:i,issue:g,title:seat+' · guest wants off',tip:'Reassure them, then take them off · I',keys:['talk']}
   if(g.kind==='late')return {seat:i,issue:g,title:seat+' · '+(g.what==='belt'?'belt unbuckled':g.what),tip:g.what==='belt'?'Rebuckle the belt · I':'Take it to the bin · I',keys:['talk']}
   if(g.kind==='fit')return {seat:i,issue:g,title:seat+' · harness short',tip:g.marginal?'Push again: ask them to breathe out.':'Guest does not fit. Take them off · R',keys:g.marginal?[]:['remove']}
  }
  return null
 }
 guestAction(k){
  const q=this.guestPrompt
  if(!q||!q.keys.includes(k))return false
  const g=q.issue,i=q.seat,who='Seat '+String(i+1).padStart(2,'0')
  if(k==='talk'){
   if(g.kind==='item'){
    if(!g.refuse||g.asked&&!g.leaves){
     feed(this,'I need the '+g.item+' in the bin, please.',{who:'You',heard:true,seat:i})
     feed(this,g.refuse?'Ugh. Fine.':'Oh, sorry. Here.',{who,heard:true,seat:i})
     g.stage='done';delete g.p.item;this.binItems.push(g.item);this.riderStats.items++;this.event('settle');return true
    }
    g.asked=true
    feed(this,'The '+g.item+' has to go in the bin, or you can\'t ride.',{who:'You',heard:true,seat:i})
    feed(this,g.leaves?'Forget it. I\'m not giving you my '+g.item+'. Let me off.':'I\'m not leaving it in a bin. Everybody else has theirs.',{who,heard:true,seat:i})
    if(g.leaves)g.stage='remove'
    return true
   }
   if(g.kind==='scared'){
    feed(this,'No problem at all. We\'ll get you off.',{who:'You',heard:true,seat:i});g.stage='remove';return true
   }
   if(g.kind==='late'){
    if(g.what==='belt')this.bankSeats[i].belt=1
    else{delete g.p.item;this.binItems.push(g.what);this.riderStats.items++}
    g.stage='done';g.out=false;this.checks[i]=0;this.verified[i]=false;this.event('snap')
    feed(this,g.what==='belt'?'Leave that buckled.':'That goes in the bin. Nothing loose up there.',{who:'You',heard:true,seat:i})
    return true
   }
  }
  if(k==='remove'){
   g.stage='remove';g.blocks=true
   this.crewSignal='release';this.signalSeat=i;this.signalAt=this.time;this.relock=true
   feed(this,'Guest coming off · signal RELEASE to the booth',{seat:i})
   return true
  }
  return false
 }
 // The player attendant's hand signal: a closed fist when everyone is seated
 // (lock the restraints), a thumbs up while holding the ENABLE button. The booth
 // only acts on what it can see.
 handSignalKey(kind='clear'){
  if(!inView(this.body,this.drop))return false
  const pre=['idle','weighing','weighed','charging','fillhold','armed','delay'].includes(this.phase)
  if(kind==='lock')return this.task==='lower'&&this.relock?(this.playerHand='lock',true):false
  if(this.crewClear&&!this.done&&pre&&this.height<.3){this.playerHand='clear';return true}
  // A thumbs up with seats still unchecked. The booth cannot act on it
  // without ENABLE, but it is the wrong signal and gets written up.
  if(this.count&&!this.done&&this.phase==='idle'&&this.bar===1&&this.checked<12&&this.prematureAt!==this.cycles){
   this.prematureAt=this.cycles
   noteConduct(this,'prematureClear',this.checked+' of 12 checked','attendant')
   feed(this,'Thumbs up given with '+(12-this.checked)+' seat'+(this.checked===11?'':'s')+' unchecked. The booth waits for ENABLE.')
   return true
  }
  return false
 }
 // The attendant's STOP hand signal to the booth.
 stopSignal(){
  if(this.role!=='attendant'||this.crewSignal==='stop'||!['weighing','weighed','charging','armed','delay','lift'].includes(this.phase))return false
  this.clearHeld=this.clearKey=false;this.crewSignal='stop';this.signalSeat=-1;this.signalAt=this.time;this.relock=true
  const late=this.issues.find(x=>x.kind==='late'&&x.stage==='out')
  if(late){late.stage='stop';late.blocks=true;this.signalSeat=late.seat;this.riderStats.stops++}
  feed(this,'Signal STOP to the booth')
  return true
 }
 // The booth phone to the maintenance shop. The platform crew needs no calls:
 // they load, check, re-latch and unload on their own.
 callMaint(){
  if(this.role!=='operator')return false
  callTech(this);return true
 }
 get crew(){
  if(['checking','recall'].includes(this.phase))return super.crew
  const c=this.crewPos||this.zone.stand
  // A moment at the seat with the guest before setting off to signal.
  if(this.crewSignal==='release'&&this.crewHoldPose&&this.time-this.signalAt<1.2)return {...this.crewHoldPose,signal:'',seat:this.signalSeat}
  if(this.crewPath?.length)return {x:c.x,z:c.z,angle:c.angle,reach:0,swing:Math.sin(this.crewWalked*5.1),stride:1,sideways:0,seat:-1,wave:0,signal:''}
  const spot=this.crewSpot(),here=dist(c,spot)<.05,a=this.task
  const work=here&&(spot.key==='stand'?['release','latch','unlockExit','lockExit'].includes(a)&&this.cool<1.6:
   spot.key==='post'?['open','close'].includes(a)||this.gateCheck:spot.key==='exit'?['openExit','closeExit'].includes(a):false)
  const reach=work?smooth(this.cool*2):0
  const shown=this.shownAt!=null?this.handSignal:''
  const angle=here?spot.angle:c.angle
  const age=shown?this.time-this.shownAt:0
  const signalT=shown&&shown!=='stop'&&this.confirmedAt==null?Math.min(age,Math.abs(age-5),Math.abs(age-10)):age
  return {x:c.x+Math.sin(angle)*.3*reach,z:c.z+Math.cos(angle)*.3*reach,angle,reach,swing:0,seat:-1,wave:0,signal:shown,signalT,
   press:this.clearHeld&&inPen(c,this.drop)?1:0,panel:this.zone.panel}
 }
 // Where the AI attendant needs to be for the job in hand: the panel in the
 // safe zone, the load gate, the unload gate, or the crew gate to start checks.
 crewSpot(){
  const z=this.zone,a=this.task,p=this.phase
  if(['unloading','openExit','closeExit'].includes(a))return {...z.exit,key:'exit'}
  if(['open','close','waiting'].includes(a)||p==='boarding'||a==='cancel'&&this.gate>0||this.gateCheck)return {...this.post,key:'post'}
  if(a==='inspect'&&!this.crewSignal)return {...z.inner,key:'inner'}
  return {...z.stand,key:'stand'}
 }
 crewAt(key){
  const c=this.crewPos,spot=this.crewSpot()
  return !!c&&spot.key===key&&!this.crewPath?.length&&dist(c,spot)<.05
 }
 // The crew walks between the panel, the gates and the seats by their own
 // routes: through the crew gate, never through the load or unload gate.
 walkCrew(){
  if(['checking','recall'].includes(this.phase)){
   const c=super.crew;this.crewPos={x:c.x,z:c.z,angle:c.angle};this.crewPath=[];this.crewGoal='';return
  }
  this.crewPos??={...this.zone.stand}
  // Anyone back in the restricted area voids the all-clear: the crew gives it
  // again from the panel once they are out.
  if(this.crewClear&&!this.done&&!inPen(this.crewPos,this.drop)&&this.phase==='idle')this.crewClear=false
  const goal=this.crewSpot()
  if(goal.key!==this.crewGoal){
   this.crewGoal=goal.key
   this.crewPath=dist(this.crewPos,goal)<.05?[]:crewRoute(this.crewPos,goal,this.drop)
   if(!this.crewPath.length&&dist(this.crewPos,goal)>=.05)this.crewPath=[{x:goal.x,z:goal.z}]
  }
  if(this.crewSignal==='release'&&this.time-this.signalAt<1.2)return
  let step=(this.crewPace??1.45)*dt
  while(step>1e-6&&this.crewPath.length){
   const n=this.crewPath[0],dx=n.x-this.crewPos.x,dz=n.z-this.crewPos.z,d=Math.hypot(dx,dz)
   if(d>1e-4)this.crewPos.angle=Math.atan2(dx,dz)
   const m=Math.min(step,d)
   this.crewPos.x+=d?dx/d*m:0;this.crewPos.z+=d?dz/d*m:0
   this.crewWalked=(this.crewWalked||0)+m;step-=m
   if(m>=d){this.crewPath.shift();if(!this.crewPath.length)this.cool=Math.min(this.cool,.4)}
  }
 }
 // The crew's work at the panel and the unload gate, and the ENABLE hold.
 crewWork(op){
  const a=this.task,pre=['idle','weighing','weighed','charging','fillhold','armed','delay'].includes(this.phase)
  const who=op?this.crewPos:this.body
  if(op&&!this.stop&&this.run){
   if(a==='unlockExit'&&this.crewAt('stand')&&this.cool>1.12)this.switchExit()
   if(a==='lockExit'&&this.crewAt('stand')&&this.cool>1.12)this.switchExit()
   if((a==='openExit'||a==='closeExit')&&this.crewAt('exit')&&this.cool>.65)this.exitPushing=true
   if(a==='signal'&&this.crewAt('stand')&&this.cool>1.12)this.signal()
   this.clearKey=this.crewClear&&this.crewSignal!=='stop'&&!this.done&&pre&&!this.weatherHold&&this.crewAt('stand')
  }
  if(this.exitPushing){
   if(['openExit','closeExit'].includes(a)&&(op||this.atExit))this.positionExit(Math.max(0,Math.min(1,this.exitGate+(a==='openExit'?1:-1)/360)))
   else this.exitPushing=false
  }
  // The maintained ENABLE input, as the PLC sees it.
  const held=!!(this.clearKey&&this.crewSignal!=='stop'&&this.crewClear&&!this.done&&pre&&!this.stop&&inPen(who,this.drop))
  if(held!==this.clearHeld){
   this.clearHeld=held
   if(held)record(this,'ENABLE ON')
   else if(pre&&this.crewClear&&!this.done)record(this,'ENABLE RELEASED')
  }
  if(!pre||this.done)this.clearKey=op?false:this.clearKey&&pre
  // The crew gate swings open as someone passes through it, and shuts behind them.
  const g=this.zone.gate,q=who&&local(who,this.zone.side),near=!!who&&Math.abs(q.u-g.u)<.45&&Math.abs(q.r-4.94)<.4
  this.opGate=Math.max(0,Math.min(1,this.opGate+(near?1:-1)*dt*2.4))
 }
 // Operator-side plant behaviour layered over the base cycle.
 plant(old){
  const st=this.stats
  st.seconds[this.phase]=(st.seconds[this.phase]||0)+dt
  if(this.stop||this.closed||!this.run||this.faults.some(f=>f.active))st.downtime+=dt
  this.valveTravel=Math.max(0,Math.min(1,this.valveTravel+(driving(this)?dt:-dt)*12))
  const support=['weighing','weighed','charging','fillhold','armed','delay','lower','vent'].includes(this.phase)
  this.posts=support?this.height:Math.max(0,Math.min(this.height,this.posts-dt*1.3))
  faultTick(this,dt)
  for(const k of ['weigh','vent'])if(this.cover[k]&&this.time-this.coverAt[k]>(k==='vent'&&this.ventOpen?1e9:6)){this.cover[k]=0;this.event('cover')}
  if(this.bootUntil&&this.time>=this.bootUntil){
   this.bootUntil=0;record(this,'PLC RUN · SELF TEST OK')
   if(this.powerCycled)settle(this,'relay')
   this.powerCycled=false
  }
  if(this.ventOpen&&this.tank>0&&['idle','weighed'].includes(this.phase))this.tank=Math.max(0,this.tank-dt*.44)
  if(this.tank===0&&this.fillStuck){this.fillStuck=false;settle(this,'fill')}
  if(this.phase==='delay'&&(blocks(this,'launch')||!this.weightValid||!this.clearHeld&&this.key!=='maint'||!this.run&&this.key!=='maint')){
   this.valveFail=false;this.weightValid=false;this.mode('lower');record(this,'LAUNCH INHIBITED · CANCELLED')
  }
  if(this.phase==='charging'&&this.t>12&&!this.fillStall){
   this.fillStuck=true;raise(this,'fill',{drop:this.drop});this.mode('fillhold')
  }
  if(this.phase==='charging'&&this.fillStall){
   const cap=this.fillStall.at*this.targetTank
   if(this.tank>=cap){
    this.fillStall.time+=dt
    if(this.fillStall.time>5){this.fillStall=null;this.fillStuck=true;raise(this,'fill',{drop:this.drop});this.mode('fillhold')}
   }
  }
  if(this.phase==='weighing'&&this.parkDay&&this.time>=(this.cellSampleAt||0)){
   this.cellSampleAt=this.time+.08
   weighCells(this,this.actualMass)
   const fraction=Math.min(1,this.height/.66)
   this.cells=this.cells.map((load,i)=>load*fraction*(this.g+.014*Math.sin(this.t*17+i)*Math.max(0,2-this.t)))
  }
  if(old==='weighing'&&this.phase==='weighed'){
   this.weightValid=true;faultEvent(this,'weighed');weighCells(this,this.mass)
   if(!this.weightValid){this.rejectedSample=[...this.cells];this.sequence=false}
   else if(this.parkDay)this.mass=Math.round(this.cells.reduce((sum,v)=>sum+v,0))
   if(this.weightValid)record(this,'WEIGHT '+lbs(this.mass).toLocaleString()+' LB · SETPOINT '+psi.tank(this.targetTank)+' PSI')
   else record(this,'WEIGHT REJECTED · CELL SPREAD')
  }
  if(old==='locking'&&this.phase==='idle'&&this.bar===1)faultEvent(this,'locked')
  if((old==='return'||old==='abort')&&this.phase==='idle'){
   if(this.key==='maint'&&old==='return'){this.testRequired=Math.max(0,this.testRequired-1);record(this,'TEST CYCLE COMPLETE')}
   else if(old==='return')faultEvent(this,'docked')
   record(this,this.height>.006?'CARRIAGE NOT HOME':'CARRIAGE HOME')
  }
  const home=find(this,'home')
  if(home&&this.height<.006)settle(this,'home')
  const prox=find(this,'prox')
  if(prox&&prox.cause==='harness'&&this.verified[prox.seat]){
   // The bar ratchets, so the attendant simply pushes it further down while it stays locked.
   settle(this,'prox',prox.seat)
  }
  if(this.unloadRequested&&this.phase==='idle'&&this.height<.006&&!this.bar&&!this.loadingMotion&&!this.gate&&this.magnet){
   if(this.count&&!this.done){this.done=true;this.exitRequested=true;this.cool=0;this.reseat=false}
   this.unloadRequested=false
  }
  if(this.key==='maint'&&this.done&&this.phase==='idle'&&!this.bar){this.done=false;this.clear()}
  // Maintenance needs the car empty: the crew closes the queue gate and walks off anyone
  // seated but not yet locked in. Locked riders wait for the operator to release them.
  if(this.weatherHold&&this.count&&!this.done&&this.phase==='idle'&&!this.bar&&this.height<.006&&!this.gate&&this.magnet&&!this.settling&&!this.loadingMotion)this.unloadRequested=true
  if(techNeedsEmpty(this)){
   if(pending(this)&&!this.closingCall){this.admit=false;this.closingCall=true;this.cool=0}
   if(this.count&&!this.done&&this.phase==='idle'&&!this.bar&&this.height<.006&&!this.gate&&this.magnet&&!this.settling)this.unloadRequested=true
  }
 }
 update(pressed){
  const old=this.phase,op=this.runningDesk,aiDesk=this.role!=='operator'
  if(this.parkDay&&!(this.time<this.dayAt)){
   this.dayAt=this.time+.1;updateDay(this,this.neighbor||{})
  }
  if(this.pull?.key)this.tension((this.time-this.pull.start)/.46)
  if(this.phase==='idle'&&!this.called&&!this.count&&this.run&&this.shop.blocked.length)this.group=Math.min(this.group,12-this.shop.blocked.length)
  this.line.update(dt,old==='boarding'?this.t:null,this.group)
  if(old==='checking')autoRepair(this)
  // The program is armed only by a successful WEIGH command.
  if(this.sequence&&!aiDesk&&this.faults.length)this.sequence=false
  if(this.sequence&&old==='weighed'&&this.t>.85&&!inhibit(this,'fill'))request(this,'fill',true)
  if(this.sequence&&old==='armed'&&this.t>1&&this.ready)request(this,'boost',true)
  if(aiDesk&&!this.sequence&&old==='weighed'&&this.cool>.9&&!inhibit(this,'fill'))request(this,'fill',true)
  // Drop the dispatch contact before the final delay step, including within
  // one physics tick of launch. Never infer guest or crew states in the PLC.
  if(old==='delay'&&this.run&&(!this.clearHeld||!this.magnet||this.gate||this.exit||!this.exitMagnet||blocks(this,'launch'))){
   this.valveFail=false;this.weightValid=false;this.mode('lower');record(this,'LAUNCH INHIBITED · CANCELLED')
  }
  // A launch valve that never proves open: the PLC aborts and vents before the car moves.
  if(this.phase==='delay'&&this.valveFail&&this.t+.02>=this.delay){
   this.valveFail=false;raise(this,'valve');record(this,'LAUNCH ABORTED · VALVE NOT PROVEN OPEN');this.mode('lower')
  }
  // The attendant pauses the check at a seat with a guest problem, or stops checking
  // altogether and signals the booth.
  if(this.phase==='checking'&&!this.stop){
   if(this.crewHold>0){this.crewHold-=dt;this.t=Math.max(0,this.t-dt)}
   else{
    const at=this.route.at(this.t),handled=this.route.handled??=new Set()
    if(at.seat>=0&&at.barPull>0&&!handled.has(at.seat)){
     handled.add(at.seat)
     const hold=atSeat(this,at.seat,at)
     if(hold<0){const r=this.route;this.clear();this.route=r;this.mode('idle')}
     else this.crewHold=hold
    }
   }
  }
  // The AI operator watches the attendant: STOP cancels the cycle, RELEASE frees the bars.
  if(aiDesk&&seen(this,'stop',1.1)&&['weighing','weighed','charging','armed','fillhold','delay','lift'].includes(this.phase))request(this,'return',true)
  // The station resets only once the crew has closed and locked the unload gate.
  if(this.phase==='resetting'&&(this.exitGate>0||!this.exitMagnet))this.t=0
  super.update(!this.sequence&&(aiDesk?this.ready&&this.cool>1.1&&!this.crewSignal:this.program==='manual'||!this.run?pressed:false))
  if(this.loadingMotion)this.advanceLoadingMotion()
  sample(this)
  this.plant(old)
  airStep(this,dt)
  scan(this)
  updateRiders(this,old)
  if(op)this.walkCrew()
  this.crewWork(op)
  updateSignals(this,op,op?(this.crewPath?.length?null:this.crewPos):this.body)
  // Cancelling a cycle drops the PLC's ENABLE latch. The crew must signal again.
  if(old==='lower'&&this.phase==='idle'&&!this.done&&this.crewClear)this.clear()
  this.trace?.update(this)
  if(this.sequence&&!aiDesk&&this.faults.length){
   this.sequence=false;record(this,'AUTOMATIC CYCLE HELD')
  }
  if(aiDesk&&this.faults.length&&this.time>=(this.aiCheckAt||0)){
   this.aiCheckAt=this.time+.6
   if(this.faults.some(f=>!f.active))request(this,'fault',true)
   if(this.stop&&!this.platformStop)request(this,'reset',true)
  }
  if(aiDesk&&this.opening&&this.key==='maint'&&this.phase==='idle'&&this.cool>1){
   if(this.done&&this.bar||this.testRequired&&!this.bar)request(this,'bars',true)
   else if(this.testRequired)request(this,'weigh',true)
   else request(this,'mode',true)
  }
  // The crew's checks end back at the crew gate. ENABLE waits until they
  // are out of the restricted area and at the panel.
  if(old==='checking'&&this.phase==='idle'&&this.crewClear)this.crewClear=false
  if(this.clearHeld&&!this.heldBefore&&!aiDesk)this.event('clear')
  this.heldBefore=this.clearHeld
  if(old==='unlocking')this.releaseSeats(this.phase==='idle'?restraintSeconds:this.t)
  if(old==='unlocking'&&this.phase==='idle'&&this.reseat){
   this.reseat=false;this.reboarding=true;this.arrival=this.time
   if(this.parkDay||this.places)allocateSeats(this)
   else this.bankSeats=planBoarding(this.group,false)
   applyFit(this)
  }
  if(!this.done&&this.restraintMotion!=='unlocking'&&!this.unloadRequested&&this.arrival!=null&&this.manifest&&!this.manifest.exit&&this.settling)seatGuests(this)
  if(old==='resetting'&&this.phase==='idle'){
   if(this.binItems.length){
    const count=this.binItems.length
    this.lostItems=(this.lostItems||0)+Number(this.collectAt==null&&this.cycles%5===3&&!!this.issueRate)
    feed(this,'Exit bin · '+count+' item'+(count===1?'':'s')+' collected or tagged.')
    this.binItems=[];this.collectAt=null
   }
   this.admissionDone=this.swapFriends=false;this.encounter=null;this.preferred=undefined
   this.admit=this.reboarding=this.checkingRequested=this.exitRequested=this.closingCall=false
   if(this.key==='maint')this.group=0
   this.weightValid=false;this.weighStart=0;this.supplyStart=undefined;record(this,'STATION RESET')
   this.gate=0;this.called=false;this.magnet=true;this.arrival=null;this.relock=false;this.bankSeats=newBank();this.riderKg=[];this.places=this.ranks=null;this.access=false
  }
  if(old==='locking'&&this.phase==='idle')this.manual=true
  this.lowerSince=this.task==='lower'&&this.phase==='idle'?this.lowerSince??this.time:null
  if(this.phase!=='idle'||this.stop||!this.run){this.pushing=false;return}
  if(this.done){
   if(this.cool>.85&&this.bar){if(aiDesk&&!inhibit(this,'bars'))request(this,'bars',true)}
   else if(!this.bar&&!this.count&&this.cool>.85)this.mode('exiting')
   // Guests leave once the restraints are open and the crew has the unload gate open.
   else if(!this.bar&&this.exitGate===1&&(this.autoExit||this.exitRequested)&&this.cool>.5)this.mode('exiting')
   return
  }
  let a=this.task
  if(this.gripping&&this.canGrab)return
  this.gripping=false
  if(this.gateCheck)return
  if(a==='cancel'){
   if(this.gate>0){if(!op||this.crewAt('post'))this.positionGate(Math.max(0,this.gate-1/360))}
   else if(!op||this.crewAt('stand')){
    if(!this.magnet)this.switchMagnet()
    this.called=this.closingCall=false
   }
   return
  }
  if(a==='call'&&this.loadingOpen&&this.cool>({staff:6,attendant:1.3}[this.role]??2.4)){this.called=true;this.admit=true;this.cool=0;this.event('ready');return}
  if(a==='waiting'&&this.loadingOpen&&this.line.ready(this.group)&&(aiDesk||this.admit)){
   if(!admitParty(this)||this.time<this.admitAfter)return
   if(this.parkDay&&this.group>=3){
    const people=this.line.people
    let split=this.group
    while(split>1&&people[split]?.party===people[split-1].party)split--
    if(split>1)this.group=split
   }
   this.access=this.parkDay&&this.group<12-this.shop.blocked.length&&this.cycles%6===2&&!this.closing
   this.passengers=this.line.take(this.group)
   if(this.access){
    this.passengers.push({id:1000+this.cycles,party:-1,kg:76,joined:this.time,assistance:true})
    this.group++;record(this,'ALTERNATE ACCESS · EXIT')
   }
   this.riderKg=this.passengers.map(p=>p.kg)
   this.stats.served+=this.passengers.length
   for(const guest of this.passengers)this.stats.wait+=this.time-guest.joined
   if(this.parkDay)allocateSeats(this,this.tutorial&&this.passengers[0].id===0)
   else this.bankSeats=planBoarding(this.group,this.passengers[0].id===0)
   planIssues(this)
   this.arrival=this.time
   this.mode('boarding')
   return
  }
  if(a==='open'||a==='close'){
   if(!this.near)this.pushing=false
   if(op?this.cool>.65&&this.crewAt('post'):this.pushing){
    let dir=a==='open'?1:-1
    this.positionGate(Math.max(0,Math.min(1,this.gate+dir/360)))
   }
   return
  }
  this.pushing=false
  if(this.cool<1.12)return
  if(op){
   if((a==='release'||a==='latch'||a==='relatch')&&this.crewAt('stand'))this.switchMagnet()
   if(a==='inspect'&&(this.autoCheck||this.checkingRequested)&&this.crewAt('inner')){
    this.checkingRequested=false
    this.clear();this.manual=true
    // Checks start and end at the crew gate: booth side first, all the way round.
    // Start with the seats on the crew's own side, nearest first, and walk
    // round the car from there, never across it.
    this.route=inspect(12,[this.zone.inner.x,this.zone.inner.z],this.zone.side,this.bankSeats,this.zone.dir)
    this.mode('checking')
   }
  }
  if(aiDesk){
   if(a==='hold'&&seen(this,'release',1.6)&&this.bar&&!inhibit(this,'bars'))request(this,'bars',true)
   if(a==='lower'&&(this.relock?seen(this,'lock',1):this.time-this.lowerSince>1.2)&&!inhibit(this,'bars'))request(this,'bars',true)
   if(a==='charge'&&this.secured&&seen(this,'clear',.8)&&!this.weatherHold&&!inhibit(this,'weigh'))request(this,'weigh',true)
   // Weather hold: a loaded car at the station is released and unloaded.
   if(this.weatherHold&&this.bar===1&&this.count&&!this.done&&this.phase==='idle'&&this.height<.006&&!inhibit(this,'bars'))request(this,'bars',true)
  }
 }
}
