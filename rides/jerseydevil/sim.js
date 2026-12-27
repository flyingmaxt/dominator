// Jersey Devil Coaster: the ride and its control system. DOM-free; the
// platform's guests and crew are mixed in from platform.js.
//
// The operator's panel is the public picture of it (Irvine Ondrey Engineering
// for Rocky Mountain Construction), control by control: CONTROL POWER, RIDE
// MODE, BYPASS MODE and OPERATOR ENABLE keys, PROSAFE KEY, LOCKOUT, the touch
// screen with ACKNOWLEDGE under it, EMERGENCY STOP RESET / EMERGENCY STOP,
// RIDE, LIFT and STATION START / STOP, and OPERATOR ACKNOWLEDGE. There is no
// button named DISPATCH: the trains roll through the station without stopping
// once OPERATOR ACKNOWLEDGE latches authorization (dispatch.js).
// The other interlocks and the order of things are a reconstruction from the
// panel, the sister ride's screen and the videos, not the ride's program
// (REALISM.md).
import {record,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {L,CARS,P,marks,zones,blocks,carS,carOffset,half,wrap,xAt,sAt,holds,gap,speeds,g,slope,crestS,chainStart,chainEnd,sensors,tires,brakes,frame,release,freeRun} from './track.js'
import {beeper,horn} from './horns.js'
import {installPlatform,platformMethods,station,panelIds,seatX} from './platform.js'
import {guestMethods,emptyStop,proven,seatName} from './guests.js'
import {delayMethods} from './delays.js'
import {faultMethods} from './faults.js'
import {manualMethods} from './manual.js'
import {dispatchMethods} from './dispatch.js'
import {releaseBarMethods} from './releasebar.js'
import {evacMethods} from './evac.js'
import {equipmentMethods,fieldPanels} from './equipment.js'
import {installDuty,dutyMethods} from './duty.js'
import {installLockout,lockMethods} from './lockout.js'
import {installPower,powerMethods,cabinetMethods,lowAir} from './power.js'
import {ioMethods} from './io.js'
import {installDay,dayMethods} from './openclose.js'
import {installTrains,trainMethods} from './trains.js'
import {installUpkeep,upkeepMethods} from './upkeep.js'
import {installGates,gateMethods} from './gates.js'
import {installCross,crossMethods} from './cross.js'
export {station,panelIds}
export const windLimit=35        // mph, no train sent above (estimate)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
import {coast,trim,newPlant,plantStep} from './machinery.js'
// The part of the lap a train covers, tail to nose, against a stretch of it.
const over=(t,a,b)=>[0,L,-L].some(o=>t.s+half+o>a+1e-3&&t.s-half+o<b-1e-3)
// A train's tail past the last of the station's tires: the chain has it alone.
const tailOff=tires.at(-1).s+.2
const running=new Set(['launch','lift','course','course2','block','brakes','turn'])
const keyNames={power:'CONTROL POWER',mode:'RIDE MODE',bypass:'BYPASS MODE',enable:'OPERATOR ENABLE'}

export class JerseyDevil{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,attendants=4,post,seed,running=4}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles;this.attendants=attendants
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  // powerKey: where the CONTROL POWER switch stands; power: whether the panel
  // is alive, which takes the PLC too (power.js).
  this.desk={power:true,powerKey:true,mode:'auto',bypass:false,enable:true,prosafe:true,lockout:false,estop:false,opAck:false,screen:'operations',keys:{power:true,mode:true,bypass:false,enable:true}}
  this.latched=false;this.run=false;this.stopping=null;this.liftOn=false;this.stationOn=false;this.warnAt=null;this.liftWarnAt=null;this.startedAt=null
  this.faults=[];this.alarms=[];this.alarmLog=[];this.plant=newPlant()
  installPower(this)
  this.lastDispatch=-1e9;this.stepDt=0
  this.chainV=0;this.chainRun=0                      // speed of the chain and how far it has run
  this.air=this.airBase=this.airTarget=104
  this.gremlins={};this.screenBack=0
  this.jog={};this.unknown=false
  this.table={at:0,to:0,z:0,v:0,locked:true}          // the transfer table: 0 on the main track, 1 to 4 at the storage bays
  this.doors=[1,2,3,4].map(()=>({open:0,v:0}))         // the bays' roll-up doors: 0 shut, 1 up
  this.dropped=[];this.over=null;this.notice=null
  this.installEquipment()
  this.box={estop:false,stationStop:false,enable:false};this.lever={by:null,work:null}   // the unload side's panel
  const at=[sAt(8.3)-half,marks.entry,marks.brakes,marks.block],phase=['station','pre','brakes','block']
  this.trains=at.map((s,i)=>({id:i,s,v:0,application:0,mass:CARS*410,phase:phase[i],heldAt:0,seats:this.emptySeats(),loaded:false,dispatchedAt:-1e9,clear:{},enabled:false}))
  installTrains(this,running)
  this.closed=false;installDay(this)
  installPlatform(this);installDuty(this);installLockout(this);installUpkeep(this);installGates(this);installCross(this)
  this.handover(role,post)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 emptySeats(){return Array.from({length:CARS},()=>({p:null,h:emptyStop,lock:true,past:true,sensed:true,cycled:true,checks:{},passed:false,lift:false,released:false,bypass:false,for:null}))}
 // ---- Trains and blocks.
 get stationTrain(){return this.platformTrains[0]||null}
 get onTrack(){return this.trains.filter(t=>!t.lane&&!t.back)}
 blockOf(id){return blocks.find(b=>b.id===id)}
 occupied(id){const b=this.blockOf(id);return this.onTrack.some(t=>over(t,b.from,b.to))}
 trainIn(id){const b=this.blockOf(id);return this.onTrack.find(t=>over(t,b.from,b.to))||null}
 // The train ahead of t on the lap, and the space between its tail and t's nose.
 ahead(t){let best=null,d=1e9;for(const o of this.onTrack)if(o!==t){const q=wrap(o.s-t.s);if(q<d){d=q;best=o}}return best?{t:best,gap:d-2*half}:{t:null,gap:1e9}}
 // post: which attendant the player is, by the name of the place they stand.
 handover(role,post='loadCheck'){
  Object.assign(this.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0})
  this.role=role;this.playerCrew=role==='attendant'?Math.max(0,this.crews.findIndex(c=>c.post===post)):-1;this.dispatchUp();this.leverOff();this.lever.by=null;this.releasePanels()
  // The crew that takes over from the player finds the panels as they belong.
  if(role==='staff'){for(const k of Object.keys(fieldPanels))if(this.at(k).estop)this.localPress(k,'estop');if(!this.blockPower)this.localPress('block','disconnect');this.transfer.dest='run'}
  // Whoever holds ENABLE goes on holding it, unless the player takes that post.
  this.crews.forEach((c,i)=>{const own=!c.player;c.player=i===this.playerCrew;if(!(own&&!c.player&&c.action?.hold))c.action=null;if(c.player){c.task=null;c.path=[];c.signal=null}})
  this.boxPress('enable',false);this.boxPress('stationStop',false);if(role!=='operator'&&this.box.estop)this.boxPress('estop')
  this.ai.wait=0
 }
 get postFree(){return !this.estopIn&&!this.latched&&this.opened&&!this.shutdown&&!this.crews.some(c=>c.task)&&!this.over&&!this.evac&&this.lever.by==null}
 get reliefBlock(){
  if(this.openCabinet||this.field?.at||this.desk.mode!=='auto'||this.desk.bypass||this.plant.job||this.activeFaults.length||this.keyAway||!this.desk.prosafe||this.desk.lockout||this.brakeTest||this.lockBusy('booth','op')||this.lockBusy('room','op'))return 'Finish maintenance and recovery first.'
  if(!this.postFree||this.crews.some(c=>c.action||c.signal)||this.trains.some(t=>t.enabled||t.auth)||this.box.enable||this.stopping)return 'Wait for checks, dispatch and stop requests to finish.'
  return null
 }
 get changeSafe(){return this.postFree}
 get dayDone(){return !!(this.closing&&this.closed&&!this.walkers.length&&!this.trains.some(t=>t.seats.some(x=>x.p))&&!this.trains.some(t=>Math.abs(t.v)>.01)&&(this.shut||this.role==='attendant'&&this.shutdown&&!this.run))}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // ---- What the PLC senses; the screen shows only this. A switch sees the
 // long plates under the cars, so it stays made while a train is over it.
 onFlag(s){return this.onTrack.some(t=>Math.abs(wrap(t.s-s+L/2)-L/2)<half-.35)}
 get sensed(){
  const f=this.fault('block')
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),
   made:Object.fromEntries(sensors.map(p=>{const on=this.onFlag(p.s);return [p.id,{A:this.headShown(p.id,'A',f?.part===p.id&&f.side==='A'?!on:on),B:this.headShown(p.id,'B',f?.part===p.id&&f.side==='B'?!on:on)}]})),
   seats:this.stationTrain?this.stationTrain.seats.map(x=>this.seatState(x)):null,
   train:this.stationTrain?.id??null,ack:!!this.toSend?.auth,enable:!!this.toSend?.enabled,
   course:this.courseTime,timed:this.timedTrain?.id??this.lastTimed,moving:this.platformTrains.some(t=>Math.abs(t.v)>.01),lastCourse:this.lastCourse,chain:this.chainV,station:this.stationOn,lift:this.liftOn,run:this.run,
   wind:this.sharedWind??8,air:this.air,mode:this.desk.mode,table:this.table,stored:[1,2,3,4].map(n=>this.trains.some(t=>t.stored===n)),prosafe:this.desk.prosafe
  }
 }
 // Yellow, red, green or white, as the legend of the screen has it.
 seatState(x){return x.bypass?'bypassed':x.sensed&&x.cycled?'locked':!x.cycled&&x.lock?'needs':x.lock&&x.past&&!x.cycled?'needs':'unlocked'}
 get timedTrain(){
  return this.trains.filter(t=>t.crestAt!=null&&['course','course2','block'].includes(t.phase)).sort((a,b)=>a.crestAt-b.crestAt)[0]
 }
 get courseTime(){const t=this.timedTrain;return t?this.time-t.crestAt:null}
 // What turns: a tire runs while a train is on it or on its way to it.
 tireV(q){
  const t=this.onTrack.find(t=>carS(t.s).some(c=>Math.abs(wrap(c-q.s+L/2)-L/2)<.8))
  if(t&&!['lift','course','course2'].includes(t.phase))return t.v
  if(!this.run||this.latched||this.estopIn)return 0
  if(q.set==='station'||q.set==='pre')return this.stationOn&&this.warnAt==null?speeds.creep:0
  return 0
 }
 brakeShut(b){if(this.brakeTest)return this.inTest(b)?0:1;const t=this.onTrack.find(t=>carS(t.s).some(c=>Math.abs(wrap(c-b.s+L/2)-L/2)<1));return t?t.v<.05||t.braking?1:0:this.run?0:1}
 get estopIn(){return this.desk.estop||this.desk.lockout||!this.desk.prosafe||this.box.estop||!this.lockout.room.on||!!this.panelStop}
 get estopWhere(){return this.desk.estop?'OPERATOR PANEL':this.desk.lockout?'LOCKOUT':!this.lockout.room.on?'LOCKOUT · POWER ROOM':!this.desk.prosafe?'PROSAFE KEY OFF':'EMERGENCY STOP · '+(this.box.estop?'UNLOAD PANEL':fieldPanels[this.panelStop].name)}
 get stopBlock(){return this.estopIn?this.desk.estop?'EMERGENCY STOP':this.estopWhere:this.latched?'EMERGENCY STOP RESET NEEDED':null}
 // ---- Why a train would not leave the platform, and what each start waits for.
 get liftFault(){return this.supply.ready.lift<1?'LIFT DRIVE HAS NO SUPPLY':this.fault('chain')?.text||this.fault('drive')?.text||this.fault('driveComm')?.text||this.fault('motor')?.text||null}
 get liftBlock(){return !this.liftOn?'LIFT STOPPED':this.liftFault||(this.occupied('lift')&&!this.trains.some(t=>t.phase==='launch')?'LIFT OCCUPIED':null)||(this.trains.some(t=>t.phase==='launch')?'LIFT OCCUPIED':null)}
 restraintsProven(t){return t.seats.every(proven)}
 // What holds the front train at the end of the platform.
 inhibitsOf(t){
  const out=[],d=this.desk
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push(this.stopBlock);else if(this.latched)out.push('EMERGENCY STOP RESET NEEDED')
  if(!d.enable)out.push('OPERATOR ENABLE OFF')
  if(this.activeFaults.some(f=>f.stop))out.push(this.activeFaults.find(f=>f.stop).text)
  if(!this.run||this.stopping)out.push(this.stopping?'RIDE STOPPING':'RIDE STOPPED')
  if(!this.stationOn)out.push('STATION STOPPED')
  if(!t){out.push('NO TRAIN IN STATION');return out}
  const n=t.seats.filter(x=>!x.bypass&&!x.sensed).length,m=t.seats.filter(x=>!x.bypass&&x.sensed&&!x.cycled).length
  if(t.seats.some(x=>x.bypass&&x.p))out.push('BYPASS CONFLICT')
  if(n)out.push(n+' LAP BAR'+(n>1?'S':'')+' NOT LOCKED')
  if(m)out.push(m+' LAP BAR'+(m>1?'S':'')+' NEED TO OPEN')
  if(t.seats.some(x=>x.released))out.push('LAP BAR RELEASED FROM SCREEN')
  if(!t.auth){if(!t.enabled)out.push('DISPATCH ENABLE');out.push('OPERATOR ACKNOWLEDGE')}
  const lb=this.liftBlock;if(lb)out.push(lb)
  if((this.sharedWind??0)>windLimit)out.push('HIGH WIND')
  return out
 }
 get inhibits(){return this.inhibitsOf(this.stationTrain)}
 get startBlock(){const d=this.desk;return this.stopBlock||(!d.enable?'OPERATOR ENABLE OFF':null)||(d.mode!=='auto'?'NOT IN AUTO':null)||(this.supply.ready.tires<1?'TIRE DRIVES HAVE NO SUPPLY':null)||(!this.blockPower?'BLOCK BRAKE DISCONNECT OFF':null)||(this.activeFaults.find(f=>f.stop)?.text)||(this.gateOpen?this.gateOpen.short.toUpperCase()+' OPEN':null)||(this.alarms.length?'ACKNOWLEDGE NEEDED':null)||(this.unknown?'TRAIN POSITION UNKNOWN':null)||(this.table.at!==0||!this.table.locked?'TRANSFER TABLE NOT HOME':null)||(this.air<lowAir?'LOW AIR':null)}
 get stationBlock(){return this.stopBlock||(!this.run?'RIDE NOT STARTED':null)||(this.stopping?'RIDE STOPPING':null)||(this.trains.some(t=>t.phase==='station'&&t.seats.some(x=>x.released))?'LAP BAR RELEASED FROM SCREEN':null)}
 // Lamps: a start button flashes while it can be pressed and is steady while
 // what it starts runs; a stop button is lit while it holds its part still.
 get lamps(){
  if(!this.desk.power)return {}
  const auto=this.desk.mode==='auto'
  return {
   estopReset:this.latched?this.estopIn?'on':'flash':'off',estop:this.desk.estop?'on':'off',
   rideStart:this.run?'on':!this.startBlock?'flash':'off',rideStop:!this.run||this.stopping?this.stopping?'flash':'on':'off',
   liftStart:this.liftOn?'on':this.run&&auto&&!this.liftFault?'flash':'off',liftStop:this.liftOn?'off':'on',
   stationStart:this.stationOn?'on':!this.stationBlock?'flash':'off',stationStop:this.stationOn?'off':'on',
   opAck:this.ackLamp,ack:this.alarms.length?'flash':'off',
   buzzer:this.warnAt!=null||this.alarms.length>0&&this.time-(this.alarmAt??-9)<4
  }
 }
 nose(t){return xAt(t.s)+half}
 // ---- The panel.
 press(id){
  const d=this.desk;if(this.handsOff?.on&&this.role==='operator')this.showHands(false,['stationStop','rideStop','liftStop','estop'].includes(id))
  this.touched={id,at:this.time}
  if(id==='estop'){
   if(d.estop){d.estop=false;this.record('EMERGENCY STOP PULLED OUT');this.event('button');return true}
   d.estop=true;this.halt('EMERGENCY STOP',true);return true
  }
  this.event('button')
  if(!d.power){if(id==='opAck')d.opAck=true;return this.refuse('CONTROL POWER OFF')}
  switch(id){
   case 'estopReset':
    if(this.estopIn)return this.refuse('RESET REFUSED · '+this.stopBlock)
    if(!this.latched)return false
    this.latched=false;this.record('EMERGENCY STOP RESET');return true
   case 'ack':return this.acknowledge()
   case 'rideStart':return this.rideStart()
   case 'rideStop':return this.rideStop('RIDE STOP')
   case 'liftStart':return this.liftStart()
   case 'liftStop':if(!this.liftOn)return false;this.liftOn=false;this.record('LIFT STOP');this.event('liftStop');return true
   case 'stationStart':return this.stationStart()
   case 'stationStop':return this.stationStop('STATION STOP')
   case 'opAck':return this.dispatchDown()
  }
  return false
 }
 // Let go of again: only the dispatch has to be held.
 release(id){return id==='opAck'?this.dispatchUp():false}
 turn(id,value){
  const d=this.desk;if(this.handsOff?.on&&this.role==='operator')this.showHands(false,['stationStop','rideStop','liftStop','estop'].includes(id))
  this.touched={id,at:this.time}
  if(id==='mode'){
   const order=['manual','auto','transfer'],to=value??order[(order.indexOf(d.mode)+1)%3];if(to===d.mode)return false
   d.mode=to;this.event('keyTurn');this.jog={};this.record('RIDE MODE '+to.toUpperCase())
   if(to!=='auto'&&this.run)this.rideStop('MODE CHANGED')
   if(to==='auto')this.findTrains()
   return true
  }
  // The switch does not turn with the hasp through it (lockout.js).
  if(id==='lockout'){const off=value??!d.lockout;return off!==d.lockout&&!this.lockDo('booth',off?'off':'on','op')}
  // The trapped key turns between OFF and ON (the player). Only at OFF does it
  // come out, for maintenance, who open the gates to the track with it; nothing
  // moves until it is back and turned ON.
  if(id==='prosafe'){
   const to=value??!d.prosafe;if(to===d.prosafe)return false
   if(to&&this.keyAway)return this.refuse('PROSAFE KEY IS OUT WITH MAINTENANCE')
   d.prosafe=to;this.event('keyTurn')
   if(!to)this.halt('PROSAFE KEY OFF',true);else this.record('PROSAFE KEY ON')
   return true
  }
  if(!(id in keyNames))return false
  if(id==='power'){
   const to=value??!d.powerKey;if(to===d.powerKey)return false
   d.powerKey=to;this.event('keyTurn')
   if(!to&&d.power){this.record('CONTROL POWER OFF');d.power=false;this.halt('CONTROL POWER OFF',true);this.jog={}}
   if(to&&this.supply.ready.plc===1)this.powerOn()
   return true
  }
  const to=value??!d[id];if(to===d[id])return false
  d[id]=to;this.event('keyTurn');this.record(keyNames[id]+(to?' ON':' OFF'),id==='bypass'&&to)
  if(id==='enable'&&!to&&this.run)this.rideStop('OPERATOR ENABLE OFF')
  if(id==='bypass'&&!to)for(const t of this.trains)for(const x of t.seats)x.bypass=false
  return true
 }
 refuse(text){this.denied++;this.record(text);this.event('deny');return false}
 // The controller's log: nothing without the controller.
 record(text,alarm=false){if(this.supply.ready.plc===1)record(this,text,alarm)}
 alarm(text){if(!this.alarms.includes(text)){
   this.alarmLog.unshift({text,at:this.time,first:!this.alarms.length&&!this.activeFaults.some(f=>f.text!==text)})
   this.alarmLog.length=Math.min(80,this.alarmLog.length)
   this.alarms.push(text)
  }this.alarmAt=this.time;this.record(text,true);this.event('alarm')}
 acknowledge(only=null){
  if(only!=null&&!this.alarms.includes(only))return false
  const had=this.alarms.length
  for(const a of this.alarmLog)if(a.ack==null&&(only==null||a.text===only))a.ack=this.time
  this.alarms=only==null?[]:this.alarms.filter(x=>x!==only)
  let reset=0
  for(const f of this.faults)if(f.active&&(only==null||only===f.text)&&!f.cause()&&!f.needsTech){f.active=false;reset++}
  this.faults=this.faults.filter(f=>f.active)
  if(had||reset)this.record('ACKNOWLEDGE'+(reset?' · '+reset+' CLEARED':''))
  return !!(had||reset)
 }
 rideStart(){
  if(this.run&&!this.stopping)return false
  const why=this.startBlock;if(why)return this.refuse('RIDE START REFUSED · '+why)
  this.run=true;this.stopping=null;this.record('RIDE START');this.event('rideStart');return true
 }
 rideStop(text){if(!this.run||this.stopping)return false;this.stopping={text,at:this.time};if(this.stationOn){this.stationOn=false;this.warnAt=null}this.clearDispatch();this.record(text+' · TRAINS RUN TO THEIR BRAKES');this.event('stationHalt');return true}
 liftStart(){
  if(this.liftOn)return false
  const why=this.stopBlock||(!this.run?'RIDE NOT STARTED':null)||this.liftFault;if(why)return this.refuse('LIFT START REFUSED · '+why)
  this.liftOn=true;this.liftWarnAt=this.time;this.record('LIFT START');this.event('liftStart');return true
 }
 // The beeper sounds before the station moves off and while it starts (the
 // back-seat video); before the chain moves, a horn.
 // The lift's drive has a variable speed, as on Iron Menace (the player): the
 // chain only creeps while the lift is empty. For a dispatch it comes up to the
 // speed at which the station's tires bring the train, takes it at that, and
 // pulls away once the last car is off the last tire; over the top it idles again.
 get chainTarget(){
  // By hand it runs at the lift's own speed with nothing on it, else slowly.
  if(this.jog.liftFwd)return this.manualWhy('liftFwd')?0:this.trains.some(t=>t.phase==='launch'||t.phase==='lift')?speeds.jog:speeds.lift
  if(!this.liftRuns||!this.run||this.estopIn)return 0
  const t=this.trains.find(t=>t.phase==='lift')
  if(t)return t.held?0:t.s-half<tailOff?speeds.launch:t.s>crestS-6?speeds.top:speeds.lift
  return this.trains.some(t=>t.phase==='launch')?speeds.launch:speeds.idle
 }
 get liftRuns(){return this.liftOn&&this.liftWarnAt==null}
 stationStart(){
  if(this.stationOn)return false
  const why=this.stationBlock;if(why)return this.refuse('STATION START REFUSED · '+why)
  if(this.crews.some(c=>c.signal==='stop'||c.signal==='open'||c.signal==='fist'))noteConduct(this,'stopIgnored','station started','operator')
  this.stationOn=true;this.warnAt=this.startedAt=this.time;this.record('STATION START');this.event('stationWarn');return true
 }
 stationStop(text){if(!this.stationOn)return false;this.stationOn=false;this.warnAt=null;this.clearDispatch();this.record(text);this.event('stationHalt');return true}
 // Everything stops where it is: brakes shut, tires and chain stop. Nothing on
 // the course can stop a train: it runs on to the next brakes.
 halt(text,latch){
  if(latch)this.latched=true
  this.run=false;this.stopping=null;this.liftOn=false;this.stationOn=false;this.warnAt=null;this.clearDispatch()
  if(this.history[0]?.message!==text)this.record(text,true)
  this.event('halt')
 }
 // ---- One bar from the screen, with the station standing.
 screenSeat(train,k,what){
  const t=this.trains[train],x=k==='all'?t:t?.seats[k]
  if(!x||t.phase!=='station')return this.refuse('NO TRAIN IN STATION')
  this.touched={id:'screen',at:this.time}
  if(k==='all')return this.screenAll(t,what)
  if(what==='bypass'){
   if(!this.desk.bypass)return this.refuse('BYPASS MODE KEY IS OFF')
   if(x.for!=null)return this.refuse(seatName(k).toUpperCase()+' · BOARDING IN PROGRESS')
   if(x.p)return this.refuse(seatName(k).toUpperCase()+' · BYPASS REFUSED, SEAT OCCUPIED')
   x.bypass=!x.bypass;this.record(seatName(k).toUpperCase()+(x.bypass?' BYPASSED':' BYPASS OFF'),x.bypass);return true
  }
  if(what==='release'){
   if(this.stationOn||t.v>.01)return this.refuse('RELEASE REFUSED · STOP THE STATION FIRST')
   if(x.released)return false
   if(!this.crews.some(c=>c.signal==='open'&&c.rowTrain===train&&c.row===k))noteConduct(this,'releaseNoSignal',seatName(k),'operator')
   for(const c of this.crews)if(c.player&&c.signal==='open'&&c.rowTrain===train&&c.row===k)c.signal=null
   x.held=false;x.released=x.passed=true;x.lock=false;x.stuck=null;x.cycled=false;x.zoneAt=this.time;x.checks={};t.clear={};this.loseDispatch(t,'LAP BAR RELEASED')
   this.record(seatName(k).toUpperCase()+' LAP BAR RELEASED');this.event('unlock');return true
  }
  if(!x.released)return false
  if(!this.crews.some(c=>c.signal==='fist'&&c.rowTrain===train&&c.row===k)&&x.p)noteConduct(this,'lockNoSignal',seatName(k),'operator')
  x.released=false;x.lock=true;this.record(seatName(k).toUpperCase()+' LAP BAR LOCKED');this.event('latch')
  for(const c of this.crews)if(c.signal==='fist'&&c.rowTrain===train&&c.row===k)c.signal=null
  return true
 }
 // Every bar of the train at once: the platform is cleared for the weather.
 screenAll(t,what){
  if(this.stationOn||t.v>.01)return this.refuse('RELEASE REFUSED · STOP THE STATION FIRST')
  if(what==='release'){
   for(const x of t.seats){x.released=x.passed=true;x.lock=false;x.stuck=null;x.cycled=false;x.zoneAt=this.time;x.checks={};if(x.p)x.p.off??='all'}
   t.clear={};this.loseDispatch(t);this.record('TRAIN '+(t.id+1)+' · ALL LAP BARS RELEASED');this.event('unlock');return true
  }
  if(what!=='lock')return false
  const open=t.seats.filter(x=>x.released);if(!open.length)return false
  for(const x of open){x.released=false;x.lock=true}
  this.record('TRAIN '+(t.id+1)+' · ALL LAP BARS LOCKED');this.event('latch');return true
 }
 // ---- Every tick.
 tick(dt){
  this.time+=dt;this.stepDt=dt
  this.updateDay?.();this.supplyStep(dt);this.fieldStep(dt);this.brakeTestStep(dt)
  this.faultStep(dt);this.serviceStep(dt);this.upkeepStep(dt);this.gatesStep(dt);this.passStep(dt);plantStep(this,dt)
  this.air=this.airBase*(1+Math.sin(this.time*.21)*.02)
  if(this.warnAt!=null&&this.time-this.warnAt>beeper.lead)this.warnAt=null
  if(this.liftWarnAt!=null&&(!this.liftOn||this.time-this.liftWarnAt>horn.lead)){if(this.liftOn)this.event('liftMove');this.liftWarnAt=null}
  this.chainV+=clamp(this.chainTarget-this.chainV,-1.4*dt,.9*dt);this.chainRun+=this.chainV*dt
  this.doorStep(dt);this.tableStep?.(dt);this.leverStep(dt);this.dispatchStep()
  // Front to back, so that a train sees where the one ahead has gone.
  for(const t of [...this.onTrack].sort((a,b)=>b.s-a.s))this.trainStep(t,dt)
  for(const t of this.trains)this.unrest(t)
  if(this.stopping&&!this.trains.some(t=>running.has(t.phase)&&(t.v>.01||t.phase==='lift'&&this.liftOn&&!t.held))){this.record('RIDE STOPPED · '+this.stopping.text);this.run=false;this.liftOn=false;this.stopping=null;this.event('rideStopped')}
  this.platformStep(dt);this.lockStep(dt);this.estopTestStep();this.openingStep();this.closingStep();this.wishStep();this.logStep();this.operatorStep(dt)
 }
 // How long riders have stood somewhere on the way.
 unrest(t){
  if(t.v<.05&&t.phase!=='station'&&!t.lane&&t.seats.some(x=>x.p)){
   t.stuckAt??=this.time;t.unease=clamp((this.time-t.stuckAt-14)/90,0,1)
   // With the crew beside the train somebody is talking to them.
   if(this.evac?.train===t.id&&this.evac.cars.includes('out'))t.talkedAt=this.time
   if(this.time-Math.max(t.stuckAt,this.paAt,t.talkedAt??0)>120&&!(t.askedFor>t.stuckAt)){t.askedFor=this.time;noteConduct(this,'noAnnouncement','','operator');feed(this,'Riders on the stopped train are shouting down: nobody has told them what is going on.',{who:'Unload'})}
  }else{t.stuckAt=null;t.unease=0}
 }
 courseFree(id,self){const b=this.blockOf(id);return !this.onTrack.some(t=>t!==self&&over(t,b.from,b.to)&&!(id==='course'&&t.phase==='lift'))}
 trainStep(t,dt){
  const go=this.run&&!this.latched&&!this.estopIn,toward=(to,a)=>{t.v+=clamp(to-t.v,-a*dt,a*dt)}
  const stopAt=(mark,vmax,up,down)=>{const left=mark-t.s;if(left<-.05){toward(0,down*1.6);return !t.v}const to=Math.min(vmax,Math.sqrt(Math.max(0,1.6*down*left)));toward(to,to>t.v?up:t.v>vmax?down*1.6:down*1.2);if(left<Math.max(.02,t.v*dt)&&t.v<.35){t.s=mark;t.v=0;return true}return false}
  if(this.jogStep(t,dt))return
  t.braking=false
  switch(t.phase){
   // On the station's tires, a slow walk; held at the end of the platform until
   // everything is in order, and never closer than the gap to the one ahead.
   case 'station':{
    const move=go&&this.stationOn&&this.warnAt==null,a=this.ahead(t),front=a.t?.phase!=='station'||a.gap>60,left=holds.station-this.nose(t)
    if(front&&move&&left<.35){
     const why=this.inhibitsOf(t)
     if(!why.length){this.send(t);break}
     if(!t.waiting){t.waiting=true;t.waitAt=this.time;this.record('TRAIN WAITING AT END OF PLATFORM · '+why[0]);this.event('hold')}
    }
    const room=a.t&&(!front||['launch','lift'].includes(a.t.phase))?a.gap-gap:1e9
    const v=move&&left>.03&&room>0?Math.min(speeds.creep,Math.sqrt(2*.3*Math.max(0,Math.min(left,room)))+.02):0
    toward(v,v<t.v?.55:.3)
    break
   }
   case 'launch':{
    // Off the end of the platform on its authorization, until the chain has it.
    // Its tail is still in the station: STATION STOP counts, and takes it away.
    if(!go||!this.liftRuns||!this.stationOn||!t.auth){toward(0,1);if(!t.v&&!t.short){t.short=true;this.record('TRAIN '+(t.id+1)+' STOPPED BEFORE THE LIFT');this.event('hold')}break}
    t.short=false;toward(speeds.launch,.55)
    if(t.s+half>=chainStart+1.6){t.phase='lift';t.auth=null;t.enabled=false;this.record('TRAIN '+(t.id+1)+' ON LIFT');this.event('catch')}
    break
   }
   // On the chain. Short of the top it waits while the course is not clear.
   case 'lift':{
    const n=t.s+half,hold=(!this.courseFree('course')||this.occupied('block'))&&n>crestS-9&&n<crestS-1
    if(!go||!this.liftRuns||hold){toward(0,2.2);if(hold&&!t.held){t.held=true;this.record('TRAIN HELD ON LIFT · COURSE OCCUPIED')}if(!t.v&&!t.lie){t.lie=true;this.event('rollback')}break}
    t.held=t.lie=false
    toward(this.chainV,1)
    // Over the top its own weight takes it off the chain.
    if(t.s>crestS+1.2&&-g*slope(t.s)>.6){t.phase='course';t.crestAt=this.time;this.event('crest')}
    break
   }
   case 'course':case 'course2':
    t.v=Math.max(.6,t.v+coast(this,t)*dt)
    if(t.phase==='course'&&t.s+half>=zones.block[0]){t.phase='block';this.event('trim')}
    if(t.phase==='course2'&&t.s+half>=zones.brakes[0]){t.phase='brakes';if(t.crestAt!=null){this.lastCourse=this.time-t.crestAt;this.lastTimed=t.id;t.lastCourse=this.lastCourse}t.crestAt=null;this.event('return')}
    break
   // The block brake: slowed on its way through, or stopped there while the
   // second half is not clear.
   case 'block':{
    const free=go&&!this.stopping&&this.blockPower&&this.courseFree('course2',t)&&!this.occupied('brakes')&&!this.fault('blockBrake')&&!this.jams(t,'block')
    if(!free||t.wait){
     t.braking=t.v>.1
     if(stopAt(marks.block,speeds.blockOut,.4,3.4)&&!t.wait){t.wait=true;t.heldAt=this.time;this.record('TRAIN HELD ON BLOCK BRAKE');this.event('brakeClose')}
     if(t.wait&&free&&this.time-t.heldAt>.8){t.wait=false;this.event('brakeOpen')}
     break
    }
    if(t.v>speeds.blockOut){trim(this,t,speeds.blockOut,2.3,dt)}else toward(speeds.blockOut*.8,.9)
    if(t.s-half>=zones.block[1]||t.s>zones.block[1]&&slope(t.s)<-.12)t.phase='course2'
    break
   }
   case 'brakes':{
    const a=this.ahead(t),free=go&&!this.stopping&&!this.brakesHold(a)&&!this.jams(t,'brakes')
    if(!free||t.wait){
     t.braking=t.v>.1
     if(stopAt(marks.brakes,speeds.brakes,.4,4.2)&&!t.wait){t.wait=true;t.heldAt=this.time;this.event('brakeClose')}
     if(t.wait&&free&&this.time-t.heldAt>.6){t.wait=false;t.phase='turn';this.event('brakeOpen')}
     break
    }
    if(t.v>speeds.brakes){trim(this,t,speeds.brakes,4,dt)}else toward(speeds.turn,.8)
    if(t.s+half>zones.brakes[1])t.phase='turn'
    break
   }
   // Off the final brakes it rolls down through the turn by its own weight;
   // nothing there drives or stops it. Three brakes before the transfer table
   // slow it to the pace of the table's tires, or hold it.
   case 'turn':{
    if(t.s-half>freeRun[0]&&t.s+half<freeRun[1]){toward(speeds.turn,.8);break}
    if(!go){t.braking=t.v>.05;toward(0,1.6);break}
    // Behind the one ahead, should that have stopped in the way.
    const a=this.ahead(t),room=Math.max(0,a.gap-1.6);if(!room){t.braking=t.v>.05;toward(0,1.6);break}
    const left=marks.entry-t.s,v=Math.min(Math.sqrt(1.4*room)+(a.t?.v||0)*.8,left>18?speeds.turn:Math.max(speeds.pre*Math.min(1,.35+left/6),.1))
    if(stopAt(marks.entry,v,.7,.8)){t.phase='pre';this.event('prestation')}
    break
   }
   // Behind the platform; in as soon as the one ahead has made room.
   case 'pre':{
    const a=this.ahead(t),x=this.nose(t),move=go&&this.stationOn&&this.warnAt==null&&(a.gap>gap+.15||x>holds.entry+.2&&a.gap>gap)
    toward(move?speeds.creep:0,.4)
    if(x>station.rear)this.arrive(t)
    break
   }
  }
  t.s+=t.v*dt
  if(t.s>=L){t.s-=L}
 }
 arrive(t){
  t.visit=(t.visit??0)+1;t.phase='station';t.waiting=false;this.trainHome(t);this.freshSeats(t);this.rideAftermath(t);this.upkeepLap(t);this.record('TRAIN '+(t.id+1)+' IN STATION');this.event('arrive')
  if(t.dispatchedAt>0){this.cycles++;const n=t.seats.filter(x=>x.p).length;this.riders+=n;this.tally(n)}
 }
 // The way round to the platform is free once the train there has moved up.
 brakesHold(a){const t=a.t;if(!t)return false;if(['turn','pre'].includes(t.phase))return true;return t.phase==='station'&&xAt(t.s)-half<-24}
 send(t){
  t.phase='launch';t.dispatchedAt=this.time;t.waiting=false
  if(this.lastDispatch>0)this.lastInterval=this.time-this.lastDispatch
  this.dispatches++;this.firstDispatch??=this.time
  this.dispatchChecks(t);t.short=false
  this.record('TRAIN '+(t.id+1)+' LEAVES STATION');this.event('dispatch');this.signalsReset(t);this.afterDispatch(t)
 }
}
for(const m of [platformMethods,guestMethods,delayMethods,faultMethods,manualMethods,dispatchMethods,releaseBarMethods,evacMethods,equipmentMethods,dutyMethods,lockMethods,powerMethods,cabinetMethods,dayMethods,ioMethods,trainMethods,upkeepMethods,gateMethods,crossMethods])Object.defineProperties(JerseyDevil.prototype,Object.getOwnPropertyDescriptors(m))
