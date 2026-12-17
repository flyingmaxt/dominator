import {initConsole,request,record,sample,pending,operatorHint,inhibit,lbs,psi} from './console.js'
import {initFaults,faultTick,faultEvent,find,settle,raise,weighCells,callTech,blocks,techNeedsEmpty} from './faults.js'
import {newBank,planBoarding,seatGuests,correction,autoRepair} from './boarding.js'
import {bit,inspectionState} from './inspection.js'
import {Line} from './queue.js'
import {Simulator,inspect,smooth} from './sim.js'
import {station,dist} from './platform.js'

const dt=1/240
// One human position per shift. The platform crew works independently of the
// booth: they load, check and unload on their own and signal the all-clear.
// The operator never calls a group. They lock, weigh, fill, launch and
// handle whatever the plant does wrong.
export class Shift extends Simulator{
 constructor(drop,event,role='operator'){
  super(drop,event)
  Object.assign(this,inspectionState(),{role,splitWeigh:true,bankSeats:newBank(),arrival:null,gate:0,magnet:true,called:false,pushing:false,post:station(drop),body:null,line:new Line(drop),passengers:[],gripping:false,riderKg:[]})
  initConsole(this);initFaults(this)
 }
 trip(){return super.action('stop')}
 mode(p){
  const old=this.phase
  if(p==='unlocking')this.releasing=this.bankSeats.map(b=>[b.bar,b.belt])
  super.mode(p)
  const words={armed:'TANK AT SETPOINT · '+psi.tank(this.targetTank)+' PSI',flight:'LAUNCH VALVE OPEN',lift:'LIFT VALVE OPEN',summit:'TOP BRAKE ON · TURBO FILL',
   abort:'CONTROLLED DESCENT',checking:'CREW CHECK STARTED',boarding:'BOARDING',exiting:'UNLOAD',lower:'CAR LOWERING',settle:'RESIDUAL VENT'}
  if(words[p]&&old!==p)record(this,words[p])
  if(p==='boarding')faultEvent(this,'boarding')
 }
 get runningDesk(){return this.role!=='attendant'}
 get canWalk(){return false}
 walk(){return false}
 get supplyRate(){return .0125*this.comps.filter(c=>c.run).length}
 setKey(key){
  if(!['off','maint','run'].includes(key))return false
  if(this.role!=='operator')return false
  const was=this.key
  if(was===key)return true
  this.key=key;this.auto=false;this.event('key')
  if(key==='off'){this.clear();this.weightValid=false;this.ventOpen=false;this.mass=0}
  if(key==='maint'){this.group=0;this.called=this.admit=false;record(this,'MAINTENANCE MODE')}
  if(key==='run'&&was==='maint'){this.group=9+Math.floor(Math.random()*4);this.done=false;record(this,'RUN MODE')}
  return true
 }
 get entrance(){return this.done?0:this.gate}
 get near(){return this.body&&dist(this.post,this.body)<.49}
 get secured(){return this.magnet&&super.secured&&this.bankSeats.every(b=>!correction(b))}
 get ready(){
  if(this.role!=='operator')return super.ready
  return this.phase==='armed'&&!inhibit(this,'boost')
 }
 get settling(){return this.bankSeats.some(b=>b.waiting)}
 get loadingOpen(){return this.run&&this.power&&!this.stop&&!this.unloadRequested&&!techNeedsEmpty(this)&&!blocks(this,'load')}
 get task(){
  if(this.stop||!this.run||this.phase!=='idle'||this.done)return ''
  if(!this.called)return 'call'
  if(this.closingCall)return 'cancel'
  if(!this.count&&this.group)return this.magnet?'release':this.gate===1?'waiting':'open'
  if(this.gate)return 'close'
  if(!this.magnet)return 'latch'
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
  if(this.role==='operator')return operatorHint(this)
  if(this.stop)return ['Emergency stop',this.phase!=='idle'?'Waiting for the car and crew to stop.':'Operator resetting the ride.']
  if(this.phase==='recall')return ['Crew returning','Checks invalidated.']
  if(!this.run)return [this.power?'Maintenance':'Power off','Ride closed by the booth.']
  const att=!this.runningDesk
  if(this.phase==='resetting')return ['Closing exit','Waiting for the exit gate to latch.']
  if(this.phase==='opening')return ['Exit gate','Opening the exit for departing guests.']
  if(this.phase==='weighed')return ['Car weighed','Operator preparing to fill.']
  if(this.phase==='locking')return ['Locking restraints','Operator selected LOCK.']
  if(this.phase==='boarding')return ['Boarding',this.count+' of '+this.group+' seated · Guests are securing their restraints.']
  if(this.phase==='checking')return ['Restraint checks',this.checked===12?'Attendant returning to the gate.':this.checked+' of 12 checked · Waiting for the all-clear.']
  if(this.phase==='armed')return ['Ready to dispatch','Operator at the panel · Stay at the gate.']
  if(this.phase!=='idle')return super.hint
  if(this.done)return this.bar?['Back at station','Operator releasing restraints.']:['Unloading','Stand by for the exit gate.']
  const percentage=Math.round(100*this.entrance)+'% open'
  return ({
   call:['Station ready',att?'Load when the next group is at the gate.':'Crew preparing to load.'],
   release:['Loading',att?'Turn the MAGNET switch off · M':'Attendant releasing the gate magnet.'],
   open:['Gate unlocked · '+percentage,att?'Grab the handle and drag up and left to open.':'Attendant opening the gate.'],
   waiting:['Waiting for riders',this.line.staged+' of '+this.group+' at the gate · Boarding starts when the group arrives.'],
   close:['All aboard · '+percentage,att?'Drag the handle down and right to close.':'Attendant closing the gate.'],
   latch:['Gate closed',att?'Turn MAGNET on to secure the gate · M':'Waiting for the magnetic latch.'],
   settling:['Guests settling in','Waiting for the last riders to finish.'],
   lower:['Gate secured',att?'Waiting for the operator to lock restraints.':'Operator locking restraints.'],
   inspect:[this.checked+' / 12 checked',att?'Secure any open harnesses and belts before checking.':'Attendant starting restraint checks.'],
   signal:['All 12 seats checked',att?this.near?'Signal ALL CLEAR · C':'Return to the gate · B':'Waiting for the all-clear.'],
   charge:['Platform clear',att?'Operator weighing and filling.':'Operator preparing the ride.']
  })[this.task]||super.hint
 }
 clear(){
  super.clear()
  Object.assign(this,inspectionState())
 }
 beginPull(i,part,point=null,key=null){
  if(this.runningDesk||this.task!=='inspect'||this.pull||!this.body?.canReach(i)||!bit[part]||this.body.path.length)return false
  if(this.checks[i]&bit[part])return false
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
 signal(){
  this.crewClear=true;this.cool=0;this.event('ready')
 }
 switchMagnet(){
  this.magnet=!this.magnet;this.cool=0;this.event(this.magnet?'latch':'key')
  if(this.magnet&&this.count)faultEvent(this,'latched')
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
 action(k){
  if(this.role==='operator')return request(this,k)
  if(k==='boost'&&this.ready&&this.hold>=1)return super.action(k)
  if(this.role==='attendant'){
   if(!this.near||this.gripping)return false
   if(k==='magnet'&&['release','latch'].includes(this.task)){this.switchMagnet();return true}
   if(k==='swing'&&['open','close'].includes(this.task)){this.pushing=true;return true}
   if(k==='signal'&&this.task==='signal'){this.signal();return true}
   return false
  }
  return false
 }
 // The booth phone to the maintenance shop. The platform crew needs no calls:
 // they load, check, re-latch and unload on their own.
 callMaint(){
  if(this.role!=='operator')return false
  callTech(this);return true
 }
 get crew(){
  if(['checking','recall'].includes(this.phase))return super.crew
  const {x,z,angle}=this.post
  const reach=['open','close','release','latch'].includes(this.task)||this.gateCheck?smooth(this.cool*2):0
  return {x:x+Math.sin(angle)*.39*reach,z:z+Math.cos(angle)*.39*reach,angle:angle+(this.crewClear?Math.PI:0),reach,swing:0,seat:-1,wave:this.crewClear&&!this.done?1-smooth(this.height/.66):0}
 }
 // Operator-side plant behaviour layered over the base cycle.
 plant(old){
  faultTick(this,dt)
  for(const k of ['weigh','vent'])if(this.cover[k]&&this.time-this.coverAt[k]>(k==='vent'&&this.ventOpen?1e9:6)){this.cover[k]=0;this.event('cover')}
  if(this.bootUntil&&this.time>=this.bootUntil){
   this.bootUntil=0;record(this,'PLC RUN · SELF TEST OK')
   if(this.powerCycled)settle(this,'relay')
   this.powerCycled=false
  }
  if(this.ventOpen&&this.tank>0&&['idle','weighed'].includes(this.phase))this.tank=Math.max(0,this.tank-dt*.44)
  if(this.tank===0&&this.fillStuck){this.fillStuck=false;settle(this,'fill')}
  if(this.phase==='charging'&&this.fillStall){
   const cap=this.fillStall.at*this.targetTank
   if(this.tank>=cap){
    this.t-=dt;this.fillStall.time+=dt
    if(this.fillStall.time>5){this.fillStall=null;this.fillStuck=true;raise(this,'fill',{drop:this.drop});this.mode('fillhold')}
   }
  }
  if(old==='weighing'&&this.phase==='weighed'){
   this.weightValid=true;weighCells(this,this.mass);faultEvent(this,'weighed')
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
  if(this.unloadRequested&&this.phase==='idle'&&this.height<.006&&!this.bar){
   if(this.count&&!this.done){this.done=true;this.exitRequested=true;this.cool=0;this.reseat=false}
   this.unloadRequested=false
  }
  if(this.key==='maint'&&this.done&&this.phase==='idle'&&!this.bar){this.done=false;this.clear()}
  // Maintenance needs the car empty: the crew closes the queue gate and walks off anyone
  // seated but not yet locked in. Locked riders wait for the operator to release them.
  if(techNeedsEmpty(this)){
   if(pending(this)&&!this.closingCall){this.admit=false;this.closingCall=true;this.cool=0}
   if(this.count&&!this.done&&this.phase==='idle'&&!this.bar&&this.height<.006&&!this.gate&&this.magnet&&!this.settling)this.unloadRequested=true
  }
 }
 update(pressed){
  const old=this.phase,op=this.runningDesk,aiDesk=this.role!=='operator'
  if(this.pull?.key)this.tension((this.time-this.pull.start)/.46)
  this.line.update(dt,old==='boarding'?this.t:null,this.group)
  if(old==='checking')autoRepair(this)
  if(old==='weighed'&&aiDesk&&this.cool>.9&&this.secured)this.mode('charging')
  // A launch valve that never proves open: the PLC aborts and vents before the car moves.
  if(old==='delay'&&this.valveFail&&this.t+.02>=this.delay){
   this.valveFail=false;raise(this,'valve');record(this,'LAUNCH ABORTED · VALVE NOT PROVEN OPEN');this.mode('lower')
  }
  super.update(aiDesk?this.ready&&this.cool>1.1:pressed)
  sample(this)
  if(!aiDesk)this.plant(old)
  if(old==='checking'&&this.phase==='idle'){
   record(this,'PLATFORM CLEAR')
   if(!aiDesk&&this.crewClear)this.event('clear')
  }
  if(old==='unlocking'){
   this.bankSeats.forEach((b,i)=>{
    const [bar,belt]=this.releasing[i]
    b.belt=belt*(1-smooth((1-this.bar)/.22))
    b.bar=bar*smooth(this.bar/.78)
   })
  }
  if(old==='unlocking'&&this.phase==='idle'&&this.reseat){
   this.reseat=false;this.reboarding=true;this.arrival=this.time
   this.bankSeats=planBoarding(this.group,false)
  }
  if(this.arrival!=null&&this.manifest&&!this.manifest.exit&&this.settling)seatGuests(this)
  if(old==='resetting'&&this.phase==='idle'){
   this.admit=this.reboarding=this.checkingRequested=this.exitRequested=this.closingCall=false
   if(this.key==='maint')this.group=0
   this.weighStart=0;this.supplyStart=undefined;record(this,'STATION RESET')
   this.gate=0;this.called=false;this.magnet=true;this.arrival=null;this.bankSeats=newBank();this.riderKg=[]
  }
  if(old==='locking'&&this.phase==='idle')this.manual=true
  if(this.phase!=='idle'||this.stop||!this.run){this.pushing=false;return}
  if(this.done){
   if(this.cool>.85){
    if(this.bar){if(aiDesk)super.action('bars')}
    else if(this.autoExit||this.exitRequested)this.mode(!this.group||!this.count||this.gate===1?'exiting':'opening')
   }
   return
  }
  let a=this.task
  if(this.gripping&&this.canGrab)return
  this.gripping=false
  if(a==='cancel'){
   if(this.gate>0)this.positionGate(Math.max(0,this.gate-1/360))
   else{
    if(!this.magnet)this.switchMagnet()
    this.called=this.closingCall=false
   }
   return
  }
  if(a==='call'&&this.loadingOpen&&this.cool>({staff:6,attendant:1.3}[this.role]??2.4)){this.called=true;this.admit=true;this.cool=0;this.event('ready');return}
  if(a==='waiting'&&this.line.ready(this.group)&&(aiDesk||this.admit)){
   this.passengers=this.line.take(this.group)
   this.riderKg=this.passengers.map(()=>48+Math.round(Math.random()*52))
   this.bankSeats=planBoarding(this.group,this.passengers[0].id===0)
   this.arrival=this.time
   this.mode('boarding')
   return
  }
  if(a==='open'||a==='close'){
   if(!this.near)this.pushing=false
   if(op?this.cool>.65:this.pushing){
    let dir=a==='open'?1:-1
    this.positionGate(Math.max(0,Math.min(1,this.gate+dir/360)))
   }
   return
  }
  this.pushing=false
  if(this.cool<1.12)return
  if(op){
   if(a==='release'||a==='latch')this.switchMagnet()
   if(a==='inspect'&&(this.autoCheck||this.checkingRequested)){
    this.checkingRequested=false
    this.clear();this.manual=true
    this.route=inspect(12,[this.post.x,this.post.z],this.post.side,this.bankSeats)
    this.mode('checking')
   }
  }
  if(aiDesk){
   if(a==='lower')super.action('bars')
   if(a==='charge'&&this.air>.97&&this.secured)super.action('weigh')
  }
 }
}
