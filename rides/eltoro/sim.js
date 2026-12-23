// El Toro: the ride and its control system. DOM-free; the platform's guests
// and crew are mixed in from platform.js.
//
// The operator's panel is the photograph of it (2009), control by control:
// EMERGENCY STOP, STATION ENTRANCE GATES CLOSE/OPEN, "RESTRAINTS ARE IN MINIMUM
// POSITION FOR LARGEST GUEST · PUSH TO VERIFY ALL RESTRAINTS CHECKED", STATION
// ADVANCE, STATION DISPATCH and HARNESS RELEASE. The yellow desk beside it has
// what starts and resets the ride: RIDE STOP, E-STOP RESET, RIDE ON, AUTO
// START, BLOCK RESET / MAN / AUTO, MOTOR-DRIVE WARM UP MODE, MAINT. ENABLE, a
// HARNESS UNLOCK for every car, WARNING, TROUBLE, FAULT RESET, and the screen
// "Train Sensors". Each control does what its label says. The blocks, sensors
// and speeds are that screen's; the interlocks, the order of things and every
// time the videos do not show are a reconstruction, not the ride's program
// (REALISM.md).
//
// The player: the booth is at the front of the unload side, and there is one
// ENABLE, at the rear of the load side.
import {record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {P,L,marks,zones,blocks,carS,carHalf,wrap,speeds,g,slope,drag,trims,lift,liftSpeed,hook,catchHome,catchRelease,cableEnd,sensors,eyes,brakes,tires,sAt,ROWS,SEATS,CARS,PERCAR,FT} from './track.js'
import {installPlatform,platformMethods,station,panelIds} from './platform.js'
import {guestMethods,emptyStop,proven} from './guests.js'
import {faultMethods} from './faults.js'
import {manualMethods} from './manual.js'
import {installDuty,dutyMethods} from './duty.js'
export {station,panelIds}
export const windLimit=35        // mph, dispatch inhibited above (estimate)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const coast=t=>-g*slope(t.s)-drag.roll-drag.air*t.v*t.v
// The circuit is closed: the main track runs over the start of the lap.
export const onBlock=(t,b)=>carS(t.s).some(c=>{c=wrap(c);return c>=b.from-carHalf&&c<b.to+carHalf||c+L<b.to+carHalf})
const moving=new Set(['depart','entrance','lift','main','brake','roll','advance'])
const keyNames={mode:'BLOCK RESET / MAN / AUTO',warmUp:'WARM UP MODE',maint:'MAINT. ENABLE',reset:'E-STOP RESET',faultReset:'FAULT RESET'}

export class ElToro{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,attendants=4,seed}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles;this.attendants=attendants
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  // gates: the panel's selector. The keys of the yellow desk are maintenance's;
  // the mode key stands in AUTO.
  this.desk={power:true,gates:'close',mode:'auto',warmUp:false,maint:false,estop:false,deskStop:false,screen:'sensors',keys:{mode:true,warmUp:false,maint:false,reset:true,faultReset:true}}
  this.latched=false;this.run=false;this.stopping=null
  this.faults=[];this.alarms=[]
  this.locked=true                    // the harness valves: shut (true) or let go by HARNESS RELEASE
  this.verified=false                 // VERIFY ALL RESTRAINTS CHECKED was pushed for this load
  this.lastDispatch=-1e9;this.parkedAt=0
  // The catch car: s along the track, its speed, home, hooked, or on its way back.
  this.catch={s:catchHome,v:0,state:'home',at:0}
  this.air=this.airBase=this.airTarget=112;this.stepDt=0
  this.gremlins={lamps:{},gate:null};this.screenBack=0
  this.jog={};this.unknown=false          // manual moves: the buttons held, and whether anything was moved by hand
  this.dropped=[];this.over=null;this.notice=null
  this.trains=[0,1].map(i=>({id:i,s:marks.station,v:0,phase:'station',heldAt:0,resume:null,seats:this.emptySeats(),loaded:false,dispatchedAt:-1e9,unlocked:false}))
  Object.assign(this.trains[1],{s:marks.wait,phase:'waitHold'})
  for(const t of this.trains)for(const x of t.seats)Object.assign(x,{h:emptyStop,past:true,sensed:true,buckled:true,belt:1})
  this.opened=true;this.closed=false;this.shutdown=false
  installPlatform(this);installDuty(this)
  this.handover(role)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 emptySeats(){return Array.from({length:ROWS*SEATS},()=>({p:null,h:0,lock:true,past:false,sensed:false,cycled:true,buckled:false,belt:0,checked:false}))}
 // ---- Trains and blocks.
 get stationTrain(){return this.trains.find(t=>t.phase==='station')||null}
 occupied(id){const b=blocks.find(k=>k.id===id);return this.trains.some(t=>onBlock(t,b))}
 trainIn(id){const b=blocks.find(k=>k.id===id);return this.trains.find(t=>onBlock(t,b))||null}
 handover(role){
  Object.assign(this.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0})
  this.role=role;this.playerCrew=role==='attendant'?0:-1
  this.crews.forEach((c,i)=>{c.player=i===this.playerCrew;c.action=null;this.releaseEnable(c)})
  this.ai.wait=0
 }
 get postFree(){const st=this.stationTrain;return !!st&&!this.estopIn&&!this.latched&&!st.seats.some(x=>x.p)&&!this.boardingNow()&&!this.shutdown}
 get changeSafe(){return this.postFree}
 get dayDone(){return !!(this.closing&&this.closed&&!this.walkers.length&&!this.lanes.some(l=>l.length)&&!this.trains.some(t=>t.seats.some(x=>x.p))&&!this.trains.some(t=>moving.has(t.phase)))}
 get waiting(){return this.trains.find(t=>t.phase==='waitHold')||null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // ---- What the PLC senses; the screen shows only this.
 // A photo-eye sees any part of a car, a position switch only the flag that
 // each car carries behind its middle.
 onFlag(s){return this.trains.some(t=>carS(t.s).some(c=>Math.abs(wrap(c-1.09-s+L/2)-L/2)<.13))}
 onSwitch(s){return this.trains.some(t=>carS(t.s).some(c=>Math.abs(wrap(c-s+L/2)-L/2)<1.25))}
 get inPosition(){const st=this.stationTrain,w=this.trains.find(t=>t.phase==='waitHold'||t.phase==='brakeHold');return {station:!!st&&!st.v,wait:!!w}}
 get switchState(){const f=this.fault('switch');return f?'NOT LOCKED':'POSITIONED TO RIDE & LOCKED'}
 get tableHome(){return !this.fault('switch')}
 get sensed(){
  const st=this.stationTrain
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),inPosition:this.inPosition,
   made:Object.fromEntries(sensors.map(p=>[p.id,this.onFlag(p.s)||p.group==='LB'&&p.n===2&&this.catch.state==='home'||p.group==='LT'&&this.catch.state!=='home'&&Math.abs(this.catch.s-p.s)<1])),
   eyes:Object.fromEntries(eyes.map(e=>[e.id,!this.onSwitch(e.s)])),
   cars:Array.from({length:CARS},(_,c)=>!!st&&st.seats.slice(c*PERCAR*SEATS,(c+1)*PERCAR*SEATS).every(x=>x.sensed)),
   locks:st?st.seats.map(x=>x.sensed):null,gates:this.gatesShut?'closed':'open',
   winch:this.catch.s-catchHome,winchV:this.catch.v,catch:this.catch.state,switch:this.switchState,
   passing:this.passing,wind:this.sharedWind??8,air:this.air,trains:this.trains.length,mode:this.desk.mode
  }
 }
 // What turns and what closes between the rails: a tire runs while a train is
 // on it or on its way to it, a brake is shut except to let one through.
 tireV(q){
  const t=this.trains.find(t=>carS(t.s).some(c=>Math.abs(wrap(c-q.s+L/2)-L/2)<1.3)&&Math.abs(t.v)>.05)
  if(t&&t.phase!=='lift'&&t.phase!=='main')return t.v
  if(!this.run||this.latched||this.estopIn)return 0
  if(q.set==='foot')return this.trains.some(t=>t.phase==='entrance')||this.desk.warmUp?speeds.foot:0
  if(q.set==='turn')return this.trains.some(t=>t.phase==='depart'||t.phase==='entrance')?speeds.turn:0
  if(q.set==='station')return this.trains.some(t=>t.phase==='advance')?speeds.station:0
  return this.trains.some(t=>t.phase==='roll')?speeds.run:0
 }
 brakeShut(b){
  if(b.area===1)return !this.manualBlock&&this.jog.down1?0:1
  const over=this.trains.find(t=>carS(t.s).some(c=>Math.abs(wrap(c-b.s+L/2)-L/2)<1.6))
  if(this.jogging(over)||over&&!this.manualBlock&&this.jog[b.area===2?(b.s<12?'brake2':'waitBrake'):'stationBrake'])return 0
  if(!over)return b.area===2?(this.waiting||!this.run?1:0):0
  if(b.area===2)return over.phase==='brake'||over.phase==='brakeHold'||over.phase==='stopped'?1:0
  return over.v&&over.phase!=='stopped'?0:1
 }
 // The first switches over the top, in ft/s: the speeds the screen keeps.
 passing={}
 get gatesShut(){return this.gates.every(g=>g<.03)}
 get estopIn(){return this.desk.estop||this.desk.deskStop||panelIds.some(k=>this.panels[k].estop)}
 get estopWhere(){return this.desk.estop?'OPERATOR PANEL':this.desk.deskStop?'CONTROL DESK':station.posts[panelIds.find(k=>this.panels[k].estop)]?.name}
 get stopBlock(){return this.estopIn||this.latched?'E-STOP':null}
 // ---- Restraints. The ENABLE and VERIFY take only with every one down past
 // minimum and its valve shut.
 get restraintsProven(){const st=this.stationTrain;return !!st&&!st.v&&this.locked&&!!st.unlocked&&st.seats.every(proven)}
 get enablePermit(){return this.restraintsProven&&this.desk.power&&!this.estopIn&&!this.latched}
 get clearing(){const t=this.trainIn('station');return !!t&&(t.phase==='depart'||t.phase==='entrance')&&!this.estopIn&&!this.latched}
 get enablePanels(){return panelIds.filter(k=>this.crews.some(c=>c.post===k))}
 get enables(){const ok=this.enablePermit||this.clearing;return Object.fromEntries(panelIds.map(k=>[k,ok&&this.panels[k].made]))}
 get allEnabled(){const en=this.enables;return this.enablePanels.every(k=>en[k])}
 // Why the lift would not take a train now.
 get liftBlock(){return this.fault('winch')||this.fault('cable')?'LIFT FAULT':this.occupied('entrance')&&!this.clearing?'LIFT ENTRANCE OCCUPIED':this.occupied('lift')?'LIFT OCCUPIED':null}
 get inhibits(){
  const d=this.desk,st=this.stationTrain,out=[]
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push('E-STOP PRESSED · '+this.estopWhere);else if(this.latched)out.push('E-STOP RESET NEEDED')
  if(this.activeFaults.length)out.push(this.activeFaults[0].text)
  if(!this.run||this.stopping)out.push(this.stopping?'RIDE STOPPING':'RIDE NOT STARTED')
  if(d.warmUp)out.push('WARM UP MODE')
  if(d.maint)out.push('MAINT. ENABLE ON')
  if(!this.tableHome)out.push('TRACK SWITCH NOT LOCKED')
  if(!st)out.push('NO TRAIN IN STATION')
  else{
   if(!this.locked)out.push('HARNESSES RELEASED')
   else{
    const n=st.seats.filter(x=>!x.sensed).length
    if(n)out.push(n+' HARNESS'+(n>1?'ES':'')+' NOT IN MINIMUM POSITION')
    const m=st.unlocked?st.seats.filter(x=>x.sensed&&!x.cycled).length:0
    if(m)out.push(m+' HARNESS'+(m>1?'ES':'')+' NOT CYCLED')
    if(!st.unlocked)out.push('HARNESSES NOT RELEASED SINCE ARRIVAL')
   }
   if(!this.verified)out.push('RESTRAINTS NOT VERIFIED')
   for(const k of this.enablePanels)if(!this.enables[k])out.push(station.posts[k].name+' NOT ENABLED')
   if(d.gates==='open'||!this.gatesShut)out.push('ENTRANCE GATES OPEN')
  }
  const lb=this.liftBlock;if(lb)out.push(lb)
  if((this.sharedWind??0)>windLimit)out.push('HIGH WIND')
  return out
 }
 get dispatchReady(){return !this.inhibits.length}
 get verifyReady(){return this.restraintsProven&&!this.estopIn&&!this.latched&&!this.verified}
 get canAdvance(){return this.run&&!this.stopping&&!this.latched&&!this.estopIn&&!!this.waiting&&!this.occupied('station')&&this.tableHome&&this.gatesShut&&this.desk.gates==='close'&&!this.desk.warmUp}
 get canRelease(){const st=this.stationTrain;return !!st&&!st.v&&!this.estopIn&&!this.latched}
 // Lamps: flashing while a button is waited for, steady while it is in effect.
 get lamps(){
  const q=this.desk.power,st=this.stationTrain
  if(!q)return {}
  return {
   gates:this.desk.gates==='open'?'on':this.gatesWanted?'flash':'off',
   verify:this.verified?'on':this.verifyReady?'flash':'off',
   advance:this.trains.some(t=>t.phase==='advance')?'on':this.canAdvance?'flash':'off',
   dispatch:this.clearing?'on':this.dispatchReady?'flash':'off',
   release:st&&!st.v&&!this.locked?'on':this.canRelease&&!st.unlocked?'flash':'off',
   rideOn:this.run,autoStart:!this.run&&!this.startBlock?'flash':this.run?'on':'off',
   rideStop:this.stopping?'flash':this.run?'off':'on',man:this.manualLamps,
   cars:Array.from({length:CARS},(_,c)=>!!st&&st.seats.slice(c*PERCAR*SEATS,(c+1)*PERCAR*SEATS).some(x=>!x.lock)),
   manual:this.desk.mode==='man',automatic:this.desk.mode==='auto',
   warning:!!this.stopping||this.desk.warmUp||this.desk.maint||this.alarms.length>0,trouble:this.activeFaults.length>0||this.latched,
   unlock:this.desk.maint&&this.canRelease
  }
 }
 get gatesWanted(){const st=this.stationTrain;return !!st&&!st.v&&!this.locked&&!this.boardingNow()&&st.seats.every(x=>!x.p)&&this.lanes.some(l=>l.length)}
 // ---- The panels.
 press(id,arg){
  const d=this.desk;this.touched={id,at:this.time}
  if(id==='estop'||id==='deskStop'){
   if(d[id]){d[id]=false;this.record('E-STOP PULLED OUT · '+(id==='estop'?'OPERATOR PANEL':'CONTROL DESK'));this.event('button');return true}
   d[id]=true;this.halt('E-STOP PRESSED · '+(id==='estop'?'OPERATOR PANEL':'CONTROL DESK'),true);return true
  }
  if(id.startsWith('m:'))return this.manual(id,arg??true)
  this.event('button')
  if(!d.power)return this.refuse('CONTROL POWER OFF')
  switch(id){
   case 'verify':return this.verify()
   case 'advance':return this.advance()
   case 'dispatch':return this.dispatch()
   case 'release':return this.releaseHarness()
   case 'autoStart':return this.rideStart()
   case 'rideStop':return this.rideStop('RIDE STOP PRESSED')
   case 'unlockCar':return this.unlockCar(arg)
   case 'estopReset':
    if(this.estopIn)return this.refuse('E-STOP STILL PRESSED · '+this.estopWhere)
    if(!this.latched)return false
    this.latched=false;this.record('E-STOP RESET');return true
   case 'faultReset':return this.acknowledge()
  }
  return false
 }
 turn(id,value){
  const d=this.desk;this.touched={id,at:this.time}
  if(id==='gates'){
   const to=value??(d.gates==='open'?'close':'open');if(to===d.gates)return false
   d.gates=to;this.event('keyTurn')
   if(!d.power)return true
   const why=to==='open'?this.gateBlock:null;if(why)return this.refuse('GATES STAY SHUT · '+why)
   this.record('STATION ENTRANCE GATES '+(to==='open'?'OPEN':'CLOSE'));return true
  }
  if(id==='mode'){
   const to=value??(d.mode==='auto'?'man':'auto');if(to===d.mode)return false
   d.mode=to;this.event('keyTurn');this.record((to==='auto'?'AUTOMATIC':to==='man'?'MANUAL':'BLOCK RESET')+' MODE')
   if(to!=='auto'&&this.run)this.rideStop('MODE CHANGED')
   if(to==='reset'&&!this.run)this.blockReset()
   return true
  }
  if(id==='warmUp'||id==='maint'){
   if(id==='warmUp'&&!d.warmUp&&(this.occupied('lift')||this.occupied('entrance')))return this.refuse('WARM UP REFUSED · TRAIN ON THE LIFT')
   d[id]=value??!d[id];this.event('keyTurn');this.record(keyNames[id]+' '+(d[id]?'ON':'OFF'),d[id]);return true
  }
  return false
 }
 refuse(text){this.denied++;this.record(text);this.event('deny');return false}
 record(text,alarm=false){record(this,text,alarm)}
 alarm(text){if(!this.alarms.includes(text))this.alarms.push(text);this.record(text,true);this.event('alarm')}
 acknowledge(){
  const had=this.alarms.length;this.alarms.length=0;let reset=0
  for(const f of this.faults)if(f.active&&!f.cause()&&!f.needsTech){f.active=false;reset++}
  this.faults=this.faults.filter(f=>f.active)
  if(had||reset)this.record('FAULT RESET'+(reset?' · '+reset+' CLEARED':''))
  return !!(had||reset)
 }
 get startBlock(){return this.stopBlock||(this.activeFaults[0]?.text)||(this.alarms.length?'FAULT RESET NEEDED':null)||(this.desk.mode!=='auto'?'NOT IN AUTOMATIC':null)||(this.unknown?'BLOCK RESET NEEDED':null)||(this.desk.warmUp?'WARM UP MODE':null)||(this.air<95?'LOW AIR':null)}
 rideStart(){
  if(this.run&&!this.stopping)return false
  const why=this.startBlock;if(why)return this.refuse('AUTO START REFUSED · '+why)
  this.run=true;this.stopping=null
  for(const t of this.trains)if(t.phase==='stopped'){t.phase=t.resume||'stopped';t.resume=null}
  this.record('AUTO START');this.event('rideStart');return true
 }
 rideStop(text){if(!this.run)return false;this.stopping={text,at:this.time};this.record(text);return true}
 // Everything stops where it is: brakes close, tires and winch stop.
 halt(text,latch){
  if(latch)this.latched=true
  this.run=false;this.stopping=null;this.dropEnables()
  // Nothing on the main track can stop a train: it runs on to the brakes.
  for(const t of this.trains)if(['depart','entrance','lift','roll','advance'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
  this.record(text,true);this.event('halt')
 }
 // ---- Harnesses. HARNESS RELEASE lets go of the whole train; pushed again,
 // the valves shut and every bar only goes further down.
 releaseHarness(){
  const t=this.stationTrain
  if(!t)return this.refuse('HARNESS RELEASE REFUSED · NO TRAIN IN STATION')
  if(t.v)return this.refuse('HARNESS RELEASE REFUSED · TRAIN MOVING')
  return this.locked?this.unlockAll():this.lockAll()
 }
 unlockAll(){
  const t=this.stationTrain;if(!t||t.v)return false
  if(this.verified||t.seats.some(x=>x.p?.state==='seated')&&this.locked&&t.unlocked){
   // Opened again with guests in it: everybody who was checked is checked again.
   if(!this.crews.some(c=>c.signal==='open'))noteConduct(this,'releaseNoSignal','','operator')
   this.reopenedAt=this.time
  }
  if(!t.unlocked)for(const x of t.seats)x.cycled=false
  this.locked=false;this.verified=false
  for(const x of t.seats){x.checked=false;if(!x.stuck)x.lock=false}
  t.unlocked=true;this.signalsReset();this.record('HARNESS RELEASE');this.event('unlock');return true
 }
 lockAll(){
  const t=this.stationTrain;if(!t||this.locked)return false
  this.locked=true;for(const x of t.seats)x.lock=true
  if(this.reopenedAt&&!this.crews.some(c=>c.signal==='fist')&&t.seats.some(x=>x.p))noteConduct(this,'lockNoSignal','','operator')
  this.reopenedAt=null
  this.record('HARNESSES LOCKED');this.event('lock')
  if(this.boardingNow()&&this.role==='operator')noteConduct(this,'restraintEarly','',this.role)
  return true
 }
 // One car from the yellow desk, with MAINT. ENABLE on.
 unlockCar(c){
  const t=this.stationTrain
  if(!this.desk.maint)return this.refuse('HARNESS UNLOCK '+(c+1)+' · MAINT. ENABLE IS OFF')
  if(!t||t.v)return this.refuse('HARNESS UNLOCK '+(c+1)+' · NO TRAIN IN STATION')
  const seats=t.seats.slice(c*PERCAR*SEATS,(c+1)*PERCAR*SEATS)
  for(const x of seats){x.lock=false;x.stuck=null;x.checked=false}
  this.verified=false;this.dropEnables();this.record('HARNESS UNLOCK CAR '+(c+1));this.event('unlock');return true
 }
 get reopened(){const t=this.stationTrain;return !!t&&this.locked&&t.seats.some(x=>!x.lock)}
 verify(){
  const t=this.stationTrain
  if(this.verified)return false
  if(!t)return this.refuse('VERIFY REFUSED · NO TRAIN IN STATION')
  if(!this.restraintsProven){const n=t.seats.filter(x=>!proven(x)).length;return this.refuse('VERIFY REFUSED · '+(!this.locked?'HARNESSES RELEASED':!t.unlocked?'NOT RELEASED SINCE ARRIVAL':n+' NOT IN MINIMUM POSITION'))}
  this.verified=true;this.record('ALL RESTRAINTS CHECKED · VERIFIED')
  // What the switches cannot tell: whether anybody has checked them.
  if(!this.crews.every(c=>c.signal==='clear'||c.player))noteConduct(this,'noAllClear','','operator')
  return true
 }
 // ---- Trains sent on.
 advance(){
  if(!this.waiting)return this.refuse('ADVANCE REFUSED · NO TRAIN WAITING')
  if(!this.canAdvance)return this.refuse('ADVANCE REFUSED · '+(this.stopBlock||(!this.run?'RIDE NOT STARTED':this.occupied('station')?'STATION OCCUPIED':!this.gatesShut||this.desk.gates==='open'?'ENTRANCE GATES OPEN':'TRACK SWITCH')))
  this.waiting.phase='advance';this.record('STATION ADVANCE');this.event('advance');return true
 }
 dispatch(){
  const t=this.stationTrain
  if(!this.dispatchReady)return this.refuse('DISPATCH REFUSED · '+this.inhibits[0])
  this.dispatchChecks(t)
  t.phase='depart';t.dispatchedAt=this.time;this.verified=false
  if(this.lastDispatch>0)this.lastInterval=this.time-this.lastDispatch
  this.dispatches++;this.firstDispatch??=this.time
  this.record('STATION DISPATCH');this.event('dispatch');this.afterDispatch(t);return true
 }
 // ---- Every tick.
 tick(dt){
  this.time+=dt;this.stepDt=dt
  this.updateDay?.()
  this.faultStep(dt);this.serviceStep(dt)
  this.air=this.airBase*(1+Math.sin(this.time*.21)*.02)
  for(const t of this.trains)this.trainStep(t,dt)
  this.catchStep(dt)
  if(this.stopping&&!this.trains.some(t=>moving.has(t.phase))){this.run=false;this.record('RIDE STOPPED · '+this.stopping.text);this.stopping=null}
  this.platformStep(dt);this.logStep();this.operatorStep(dt)
 }
 // The lift takes a train when its catch car is home and the way over the top
 // will be clear.
 get liftReady(){return this.catch.state==='home'&&!this.occupied('lift')&&!this.fault('winch')&&!this.fault('cable')}
 get aheadClear(){const b=blocks.find(k=>k.id==='main');return !this.trains.some(t=>t.phase!=='lift'&&onBlock(t,b))}
 waitFree(t){const b=blocks[0];return this.tableHome&&!this.trains.some(o=>o!==t&&onBlock(o,b))}
 catchStep(dt){
  const c=this.catch,t=this.trains.find(t=>(t.phase==='lift'||t.phase==='stopped'&&t.resume==='lift'))
  if(t){c.state='hooked';c.s=t.s+hook;c.v=t.v;return}
  const run=!this.latched&&!this.estopIn
  if(c.state==='hooked'){c.state='back';c.at=this.time;c.v=0}
  if(this.jogCatch(c,dt))return
  if(c.state==='back'){
   if(this.time-c.at<1.2)return
   const left=c.s-catchHome,to=run?-Math.min(lift.back,Math.sqrt(2*1.1*Math.max(0,left))+.04):0
   c.v+=clamp(to-c.v,-1.3*dt,2.5*dt);c.s+=c.v*dt
   if(c.s<=catchHome+.02){c.s=catchHome;c.v=0;c.state='home';this.event('catchHome')}
  }else if(this.desk.warmUp&&c.state==='home')c.v=0
 }
 trainStep(t,dt){
  const run=this.run&&!this.latched&&!this.estopIn||!!this.stopping
  const toward=(to,a)=>{t.v+=clamp(to-t.v,-a*dt,a*dt)}
  const stopAt=(mark,vmax,up,down)=>{
   const left=mark-t.s;toward(Math.min(vmax,Math.sqrt(Math.max(0,2*down*left))),t.v>vmax?down*1.6:Math.max(up,down))
   if(left<.03&&t.v<.14){t.s=mark;t.v=0;return true}return false
  }
  if(this.jogStep(t,dt))return
  const s0=t.s
  switch(t.phase){
   // Tires push it out of the station, then round the first curve.
   case 'depart':
    toward(t.s<sAt(9)?speeds.launch:3.2,.95)
    if(!this.trainIn('station')||t.s>sAt(18)){t.phase='entrance';this.event('free')}
    break
   case 'entrance':{
    const mark=marks.entrance
    if(!this.liftReady&&!t.go){if(stopAt(mark,speeds.turn,.5,.55)&&!t.told){t.told=true;this.record('TRAIN WAITING AT LIFT ENTRANCE');this.event('brakeClose')}}
    else{
     const left=catchHome-hook-t.s
     toward(left>12?speeds.turn:speeds.foot,.55)
     if(left<4)t.go=true
     if(t.s+hook>=catchHome){t.phase='lift';t.go=t.told=false;this.catch.state='hooked';this.event('catch')}
    }
    break
   }
   case 'lift':{
    // Held short of the top while the main track is not clear.
    const c=t.s+hook,hold=!this.aheadClear&&c>lift.down-14&&c<lift.down
    toward(hold?0:liftSpeed(c),hold?1.6:.62)
    if(c>=catchRelease){t.phase='main';this.event('crest')}
    break
   }
   case 'main':{
    // Its own weight and drag, then brake area 1 on the far side of the last hill.
    let a=coast(t)
    const nose=t.s+carS(0)[0],tail=t.s+carS(0)[CARS-1]
    if(nose>trims.from&&tail<trims.to){
     const k=clamp((nose-trims.from-6)/11,0,1),to=speeds.trimMid+(speeds.trimOut-speeds.trimMid)*k
     if(t.v>to)a=Math.min(a,-Math.min(4.2,(t.v-to)*4));if(!t.trimming){t.trimming=true;this.event('trim')}
    }
    t.v=Math.max(1.2,t.v+a*dt)
    if(t.s+t.v*dt>=L-1.6){t.s+=t.v*dt-L;t.phase='brake';t.trimming=false;this.event('return');return}
    break
   }
   // Brake area 2: down to a walk as the nose comes over the calipers and on
   // to the place behind the station, or to a stop right there if the way is
   // not free.
   case 'brake':
    if(run&&this.waitFree(t)){
     toward(speeds.run,3.4)
     if(t.v<speeds.run+.05)t.phase='roll'
    }else{
     const left=marks.brake-t.s;toward(Math.sqrt(Math.max(0,2*3.6*left)),9)
     if(left<.03||t.v<.05){t.v=0;t.phase='brakeHold';t.heldAt=this.time;this.record('TRAIN HELD ON WAITING BRAKE');this.event('brakeClose')}
    }
    break
   case 'brakeHold':{
    t.v=0
    if(run&&!this.stopping&&this.time-t.heldAt>1&&this.waitFree(t)){t.phase='roll';this.event('brakeOpen')}
    break
   }
   case 'roll':
    if(stopAt(marks.wait,speeds.run,.6,.6)){t.phase='waitHold';this.record('TRAIN IN POSITION · WAITING BRAKE');this.event('brakeClose')}
    break
   case 'advance':
    if(stopAt(marks.station,speeds.station,.7,.55))this.arrived(t)
    break
   case 'stopped':toward(0,t.resume==='lift'?3.5:4);break
   default:t.v=0
  }
  t.s=Math.min(L,t.s+t.v*dt)
  // The speed each pair of switches saw last.
  if(t.v>.3){const n0=s0+carS(0)[0],n1=t.s+carS(0)[0];for(const p of sensors)if(n0<p.s&&n1>=p.s||n0-L<p.s&&n1-L>=p.s)this.passing[p.id]=t.v/FT}
 }
 arrived(t){
  t.phase='station';t.v=0;t.s=marks.station;this.locked=true;this.verified=false;t.unlocked=false;t.opened=null;this.parkedAt=this.time
  this.record('TRAIN IN POSITION · STATION');this.event('arrive')
  if(t.dispatchedAt>0){this.cycles++;const n=t.seats.filter(x=>x.p).length;this.riders+=n;this.tally(n)}
  this.arrivedPlatform(t)
 }
}
for(const m of [platformMethods,guestMethods,faultMethods,manualMethods,dutyMethods])Object.defineProperties(ElToro.prototype,Object.getOwnPropertyDescriptors(m))
