// The ride's supply: six cabinets in an electrical room under the front of the
// load platform, reached down the emergency stairs and round the front of the
// station (where the room is and what stands in it are assumptions), and
// maintenance's jobs around the ride at opening and closing. DOM-free; mixed
// into the ride like platform.js.
//
// From one published coaster control system: a PLC runs the ride, the air
// compressor and the brakes, and the chain has a variable speed drive of its
// own. Which cabinet feeds what here, the order they go on, how long each one
// takes and where they are locked out are reconstructions (see REALISM.md).
import {radio} from '../../engine/messages.js'
import {emptyStop} from './guests.js'
import {speeds} from './track.js'
import {stops} from './equipment.js'
import {switchPlan,doorMethods} from '../../engine/switchplan.js'

// The room in its own plan (engine/switchplan.js) and where that plan's zero is.
export const here={x:3.7,z:0}
export const plan={x0:.4,x1:7.43,z0:3.42,z1:5.92,floor:.06,ceil:2.68,front:3.92,wall:7.55,door:{z0:4.8,z1:5.75}}
// In the order they go on, from the door inward.
export const cabinets=[
 {id:'main',kind:'main',x:6.1,w:.8,name:'MAIN DISCONNECT',text:'main disconnect'},
 {id:'plc',kind:'plc',x:4.98,w:1.3,name:'RIDE CONTROL · PLC',text:'PLC cabinet'},
 {id:'lift',kind:'lift',x:3.82,w:.9,name:'LIFT DRIVE',text:'lift drive'},
 {id:'tires',kind:'bank',x:2.88,w:.9,name:'TIRE DRIVES',text:'tire drives'},
 {id:'sam',kind:'bank',x:1.94,w:.9,name:'CHASSIS AND FLOOR DRIVES',text:'chassis and floor drives'},
 {id:'air',kind:'air',x:.98,w:.94,name:'BRAKE AIR',text:'air compressor'}
]
export const layout=switchPlan({plan,at:here,cabinets,doors:{main:[.22,2.8],plc:[.37,2.42],lift:[.2,2.8],tires:[0,2.8],sam:[0,2.8],air:[0,1.62]}})
export const {cab,leaf,turned,doorSpot,lookSpot,shutSpot,clearZ,cabinetSpot,room}=layout
// Seconds until each is up once it is fed: the PLC's start-up, the lift
// drive's capacitors charging, the small drives' self test.
export const upTime={plc:14,lift:8,tires:5,sam:6}
export const lowAir=100          // psi, the brakes' minimum
export const chainLook=8         // seconds of empty chain that count as a look at it

export function installPower(s){
 s.supply={main:true,plc:true,lift:true,tires:true,sam:true,air:true,ready:{plc:1,lift:1,tires:1,sam:1}}
 s.cabDoors=Object.fromEntries(cabinets.map(c=>[c.id,false]))
 s.brakeTest=null;s.field=null
}
// How the ride stands overnight: everything off, one train in the station and
// the other on a storage track beside the transfer track, the receiver bled
// down.
// shed: maintenance has both trains in storage, to go over them in the morning.
export function lieDark(s,shed=false){
 Object.assign(s.supply,{main:false,plc:false,lift:false,tires:false,sam:false,air:false,ready:{plc:0,lift:0,tires:0,sam:0}})
 s.airBase=s.air=0;s.latched=true;s.desk.power=s.desk.panelKey=s.desk.keys.panelPower=false;s.screenCold=true
 if(s.trains[1].phase!=='storage')s.toStorage(s.trains[1],0)
 for(const x of s.trains[0].seats)Object.assign(x,{h:emptyStop,cmd:2,pin:2,lock:true,sensed:true,flapOpen:false,flapHung:false,flapTo:1,flap:1,flapIn:true})
 s.locked=true
 if(shed){s.toStorage(s.trains[0],[0,1].find(l=>!s.storedIn(l)));s.floor=s.floorCmd=0}
}

// ---- Maintenance's jobs, step by step: each yields until the next tick.
function*wait(sec){while(sec>0)sec-=yield}
// The track to stop i (0 the ride, then the storage tracks) from its panel: it
// stops by itself wherever it lines up, and goes on after a new press.
function*slide(s,i){
 while(s.tableStop!==i){
  const from=s.tableStop,way=from<0?(stops[i]<s.table.z?'storage':'ride'):i>from?'storage':'ride'
  yield*hold(s,way,()=>s.moveBlock(way),()=>s.tableStop>=0&&s.tableStop!==from);yield*wait(.5)
 }
}
// Keeps one of the transfer panel's buttons down until done() says so.
function*hold(s,id,block,done){
 while(!done()){
  const go=s.transferLive&&!block()
  if(go!==s.transfer[id])s.panelPress(id,go)
  yield
 }
 if(s.transfer[id])s.panelPress(id,false)
}
// An E-stop out on the ride pushed in, seen by the control system, and out.
function*tryStop(s,where){const press=()=>where==='transfer'?s.panelPress('estop'):s.localPress(where,'estop');press();yield*wait(1.6);if((where==='transfer'?s.transfer:s.local[where]).estop)press()}
// Their hasp and padlock on the room's LOCKOUT switch, or off it.
function*locking(s,on){let dt=0;while(!s.roomWork(on,dt))dt=yield}
const jobs={
 *lockOff(s,f){
  yield*wait(3);yield*locking(s,false)
  radio(s,'Maintenance','Superman, the track walk is done and everybody is off the track. Track, chain, wheels and brakes are good on both trains. My lock is off and the LOCKOUT switch in the electrical room is ON.')
  yield*wait(2.5)
 },
 *cabinetsOn(s,f){
  yield*wait(5)
  while(s.lockout.room.locks.length)yield
  for(const {id} of cabinets){f.at=id;yield*wait(1.5);f.press=id;yield*wait(.5);s.throwSwitch(id,true);yield*wait(.6);f.press=null}
  while(s.supply.ready.plc<1||s.supply.ready.lift<1)yield
  radio(s,'Maintenance','Superman, the cabinets are on and the air is coming up. You can turn the panel on.')
 },
 *cabinetsOff(s,f){
  yield*wait(5)
  for(const {id} of [...cabinets].reverse()){f.at=id;yield*wait(1.4);f.press=id;yield*wait(.5);s.throwSwitch(id,false);yield*wait(.5);f.press=null}
  f.at=null;yield*locking(s,true)
  radio(s,'Maintenance','Superman, everything is off and I have locked it out in the electrical room. Good night.')
 },
 // The chain runs empty from the desk while somebody looks along it.
 *lift(s,f){
  yield*wait(9);f.at='top';f.told='Beside the lift.'
  for(let t=0;t<chainLook;)t+=(yield)*(s.chainAlone?1:0)
  yield*wait(3);f.at='liftPanel';yield*tryStop(s,'lift');yield*wait(1)
  radio(s,'Maintenance','Superman, the chain, its guides and the anti-rollbacks are good, and the E-stop at the foot of the lift works. It is out again. Reset and carry on.')
 },
 *bring(s,f){
  yield*wait(6);f.at='transfer';let n=null
  const next=()=>s.trains.find(t=>t.phase==='storage'&&t.duty!=='off')
  while(next()||s.onTransfer&&!s.stationTrain){
   if(!s.onTransfer){
    const {lane,id}=next();n=id+1
    while(!s.transferLive)yield
    yield*slide(s,lane+1)
    while(s.tableStored!==lane)yield
    yield*wait(.8);yield*hold(s,'forward',()=>s.jogBlock(1),()=>!s.storedIn(lane)&&!!s.onTransfer)
   }
   if(s.stationTrain)break
   // Both come out in the morning: the first one goes on into the station.
   yield*home(s);yield*hold(s,'forward',()=>s.jogBlock(1),()=>!!s.stationTrain)
   while(s.arrival||s.stationTrain?.v)yield
   n=null;yield*wait(1.5)
  }
  yield*home(s);if(s.opening&&!s.opened)yield*tryStop(s,'transfer')
  radio(s,'Maintenance','Superman, '+(n||s.onTransfer?'train '+(n??2)+' is on the transfer track and the track':'the transfer track')+' is locked to the ride.'+(s.opening&&!s.opened?' I tried the E-stop on the transfer panel, it is out again.':'')+(n||s.onTransfer?' She is yours.':''))
 },
 *store(s,f){
  yield*wait(6);f.at='transfer'
  const lane=[0,1].find(l=>!s.storedIn(l))
  if(lane!=null){
   // From where it waits onto the transfer track first: out of the brake
   // behind it, or, seats up, back out of the station.
   if(!s.onTransfer){const way=s.trains.some(t=>t.phase==='sfHold')?1:-1;while(!s.transferLive)yield;yield*hold(s,way>0?'forward':'reverse',()=>s.jogBlock(way),()=>!!s.onTransfer)}
   yield*wait(.8)
   yield*slide(s,lane+1)
   while(s.tableStored!==lane)yield
   yield*wait(.8);yield*hold(s,'reverse',()=>s.jogBlock(-1),()=>!!s.storedIn(lane))
  }
  yield*home(s)
  radio(s,'Maintenance','Superman, the train is in storage and the transfer track is back and locked. The panel is yours again.')
 }
}
// The transfer track back to the ride, empty or with a train on it.
function*home(s){
 yield*wait(.6)
 if(s.tableStop!==0){while(!s.transferLive)yield;yield*slide(s,0)}
 while(!s.tableHome)yield
 yield*wait(.6)
}
export const jobNames={lockOff:'taking their lock off',cabinetsOn:'switching the cabinets on',cabinetsOff:'switching the cabinets off',lift:'looking along the lift',bring:'bringing a train out of storage',store:'putting a train away'}

export const cabinetMethods=doorMethods(cabinets)
export const powerMethods={
 // The chain at speed in MANUAL with nothing on the lift.
 get chainAlone(){return this.desk.mode==='manual'&&this.chainOn&&this.chainV>speeds.chain*.9&&!this.occupied('lift')},
 get supplyReady(){const r=this.supply.ready;return r.plc===1&&r.lift===1&&r.tires===1&&r.sam===1},
 get compressor(){return this.supply.main&&this.supply.air},
 // The compressor's motor runs until the receiver is full, then now and then
 // for what the brakes and gates have used.
 get pumping(){return this.compressor&&(this.airBase<Math.min(this.airTarget,118)-.5||this.time%95<13)},
 // What keeps the drives and brakes from working, or null.
 get supplyBlock(){const r=this.supply.ready;return r.tires<1?'TIRE DRIVES HAVE NO SUPPLY':r.sam<1?'SAM HAS NO SUPPLY':r.lift<1?'LIFT DRIVE HAS NO SUPPLY':this.airBase<lowAir?'BRAKE AIR LOW':null},
 // ---- The cabinets' switches. Returns whether it moved.
 throwSwitch(id,value){
  const q=this.supply
  if(!(id in q.ready)&&id!=='main'&&id!=='air')return false
  const on=value??!q[id];if(on===q[id])return false
  // Nothing goes on while anybody is still locked out.
  const l=on&&this.lockout.room.locks[0]
  if(l){this.tell(l.who===(this.wrench?this.me:'op')?'Your lock is still on the LOCKOUT switch. Take it off first.':"Maintenance's lock is on the LOCKOUT switch: somebody may still be on the track. Nothing goes on until they take it off.");return false}
  if(on&&id!=='plc')this.shutCabinet(id)
  q[id]=on;this.event('breaker')
  // The controller logs what it can still see.
  if(q.ready.plc===1&&id!=='main'&&id!=='plc')this.record({lift:'LIFT DRIVE',tires:'TIRE DRIVES',sam:'CHASSIS AND FLOOR DRIVES',air:'AIR COMPRESSOR'}[id]+(on?' SWITCHED ON':' SWITCHED OFF'),!on&&this.run)
  return true
 },
 // Somebody in the electrical room.
 inCabinets(o){return !!o&&Math.abs((o.y??9)-room.floor)<.5&&o.x>room.x0&&o.x<room.wall&&o.z>room.z0&&o.z<room.z1},
 // The next switch in order for whoever stands in front of them: on from the
 // main down in the morning, off from the far end up at night.
 get nextSwitch(){
  const q=this.supply,name=id=>cabinets.find(c=>c.id===id).name
  if(this.lockout.room.locks.length||this.lockBusy('room',this.techId)||this.wrench&&this.lockBusy('room',this.me)||this.field?.kind.startsWith('cabinets'))return null
  if(this.shutdown){
   if(this.desk.panelKey)return null
   const c=[...cabinets].reverse().find(c=>q[c.id])
   return c?{id:c.id,at:c.id,label:'Switch off: '+name(c.id)}:null
  }
  const c=cabinets.find(c=>!q[c.id]);return c?{id:c.id,at:c.id,label:'Switch on: '+name(c.id)}:null
 },
 supplyStep(dt){
  const q=this.supply,r=q.ready,d=this.desk
  for(const k of ['plc','lift','tires','sam']){
   const on=q.main&&q[k],was=r[k];r[k]=on?Math.min(1,r[k]+dt/upTime[k]):0
   if(was<1&&r[k]===1&&k==='plc'){this.record('CONTROLLER RUNNING');if(d.panelKey)this.powerOn()}
   if(was===1&&!on){
    if(k==='plc'){this.screenCold=true;if(d.power){d.power=false;this.halt('CONTROL POWER LOST',true)}}
    else if(this.run){const text={lift:'LIFT DRIVE',tires:'TIRE DRIVE',sam:'SAM'}[k]+' SUPPLY LOST';this.alarm(text);this.halt(text,false)}
   }
  }
 },
 // The desk comes alive. After a cold start the PanelView starts too and the
 // safety circuit waits for its reset.
 powerOn(){
  this.desk.power=true;this.record('CONTROL POWER ON')
  if(!this.screenCold)return
  this.screenCold=false;this.coldBoot=this.screenBack=this.time+18;this.latched=true
  if(this.airBase<lowAir)this.alarm('LOW BRAKE AIR')
 },
 // ---- The brake test on the PanelView: every brake open and closed, one
 // after another, with no train in either of them.
 get brakeTestBlock(){
  if(this.stopBlock)return this.stopBlock
  if(this.run)return 'RIDE NOT STOPPED'
  if(this.desk.mode!=='manual')return 'NOT IN MANUAL'
  if(this.airBase<lowAir)return 'BRAKE AIR LOW'
  if(this.occupied('sv')||this.occupied('sf'))return 'TRAIN ON THE BRAKES'
  return null
 },
 startBrakeTest(){
  const why=this.brakeTestBlock;if(why)return this.refuse('BRAKE TEST REFUSED · '+why)
  if(this.brakeTest)return false
  this.brakeTest={t:0,n:-1};this.record('BRAKE TEST STARTED');return true
 },
 brakeTestStep(dt,grips){
  const q=this.brakeTest;if(!q)return
  if(this.brakeTestBlock||!this.desk.power){this.brakeTest=null;this.record('BRAKE TEST STOPPED',true);return}
  q.t+=dt;const n=Math.floor(q.t/testStep);if(n!==q.n){q.n=n;if(n<grips)this.event('brakeOpen')}
  if(q.t>grips*testStep+1.2){
   this.brakeTest=null
   if(this.fault('clamp')){this.record('BRAKE TEST FAILED · '+this.fault('clamp').text,true);return}
   this.brakeTestAt=this.time;this.record('BRAKE TEST PASSED · '+grips+' BRAKES')
  }
 },
 // What the test is doing, for the PanelView.
 brakeTestText(names){const q=this.brakeTest;return q?q.n<names.length?names[Math.max(0,q.n)]:'CHECKING':null},
 // Whether the test has brake n open right now.
 inTest(n){const q=this.brakeTest;return !!q&&q.t>=n*testStep&&q.t<n*testStep+.95},
 // ---- Maintenance sent to do one of the jobs above.
 sendField(kind){
  if(this.field||!jobs[kind])return false
  const f=this.field={kind,at:null,press:null,since:this.time};f.run=jobs[kind](this,f);f.run.next();return true
 },
 cancelField(){if(!this.field)return false;this.releasePanel();this.field=null;return true},
 fieldStep(dt){const f=this.field;if(f&&f.run.next(dt).done){if(this.field===f)this.field=null}}
}
const testStep=.8
