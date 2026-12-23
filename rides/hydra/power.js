// The ride's supply: five cabinets in a small electrical room under the booth
// (taken over from Iron Menace, where the player put it under the station)
// and maintenance's jobs around the ride at
// opening and closing. DOM-free; mixed into the ride like platform.js.
//
// From one published coaster control system: a PLC runs the ride, the air
// compressor and the brakes, and the chain has a variable speed drive of its
// own. Which cabinet feeds what here, the order they go on, how long each one
// takes and where they are locked out are reconstructions (see REALISM.md).
import {radio} from '../../engine/messages.js'
import {emptyStop} from './guests.js'
import {speeds,storeTravel} from './track.js'

// In the order they go on, from the room's door inward. x: the middle of each
// one along the room (their fronts face +z); w: width.
export const shift=1.05                  // the booth stands this much farther forward than Iron Menace's
export const cabinets=[
 {id:'main',x:6.1+shift,w:.8,name:'MAIN DISCONNECT',text:'main disconnect'},
 {id:'plc',x:4.98+shift,w:1.3,name:'RIDE CONTROL · PLC',text:'PLC cabinet'},
 {id:'lift',x:3.82+shift,w:.9,name:'LIFT DRIVE',text:'lift drive'},
 {id:'tires',x:2.86+shift,w:.9,name:'TIRE AND FLOOR DRIVES',text:'tire and floor drives'},
 {id:'air',x:1.88+shift,w:.94,name:'BRAKE AIR',text:'air compressor'}
]
// The room in plan and height, and its door in the block wall by the foot of
// the exit stairs. front: the cabinets' doors.
export const room={x0:1.3+shift,x1:7.43+shift,z0:3.42,z1:5.92,floor:.06,ceil:2.1,front:3.92,wall:7.55+shift,door:{z0:4.8,z1:5.75}}
export const cabinetSpot=id=>({x:cabinets.find(c=>c.id===id).x,y:room.floor,z:room.front+.62})
// Seconds until each is up once it is fed: the PLC's start-up, the lift
// drive's capacitors charging, the small drives' self test.
export const upTime={plc:14,lift:8,tires:5}
export const lowAir=100          // psi, the brakes' minimum
export const chainLook=8         // seconds of empty chain that count as a look at it

export function installPower(s){
 s.supply={main:true,plc:true,lift:true,tires:true,air:true,ready:{plc:1,lift:1,tires:1}}
 s.brakeTest=null;s.field=null
}
// How the ride stands overnight: everything off, one train in the station and
// the other on the storage track beside the brakes, the receiver bled down.
export function lieDark(s,storedAt){
 Object.assign(s.supply,{main:false,plc:false,lift:false,tires:false,air:false,ready:{plc:0,lift:0,tires:0}})
 s.airBase=s.air=0;s.latched=true;s.desk.power=s.desk.panelKey=s.desk.keys.panelPower=false;s.screenCold=true
 Object.assign(s.trains[1],{phase:'storage',st:1,reach:storeTravel,s:storedAt})
 for(const x of s.trains[0].seats)Object.assign(x,{h:emptyStop,lock:true,past:true,sensed:true,buckled:true,belt:1})
 s.locked=true
}

// ---- Maintenance's jobs, step by step: each yields until the next tick.
function*wait(sec){while(sec>0)sec-=yield}
// The section to one end or the other from its panel.
const slide=(s,way)=>hold(s,way,()=>s.moveBlock(way),()=>s.table.pos===(way==='storage'?1:0))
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
  radio(s,'Maintenance','Hydra, the track walk is done and everybody is off the track. Track, chain, wheels and brakes are good on both trains. My lock is off and the LOCKOUT switch in the electrical room is ON.')
  yield*wait(2.5)
 },
 *cabinetsOn(s,f){
  yield*wait(5)
  while(s.lockout.room.locks.length)yield
  for(const {id} of cabinets){f.at=id;yield*wait(1.5);f.press=id;yield*wait(.5);s.throwSwitch(id,true);yield*wait(.6);f.press=null}
  while(s.supply.ready.plc<1||s.supply.ready.lift<1)yield
  radio(s,'Maintenance','Hydra, the cabinets are on and the air is coming up. You can turn the panel on.')
 },
 *cabinetsOff(s,f){
  yield*wait(5)
  for(const {id} of [...cabinets].reverse()){f.at=id;yield*wait(1.4);f.press=id;yield*wait(.5);s.throwSwitch(id,false);yield*wait(.5);f.press=null}
  f.at=null;yield*locking(s,true)
  radio(s,'Maintenance','Hydra, everything is off and I have locked it out in the electrical room. Good night.')
 },
 // The chain runs empty from the desk while somebody looks along it.
 *lift(s,f){
  yield*wait(9);f.at='top';f.told='Beside the lift.'
  for(let t=0;t<chainLook;)t+=(yield)*(s.chainAlone?1:0)
  yield*wait(3);f.at='liftPanel';yield*tryStop(s,'lift');yield*wait(1)
  radio(s,'Maintenance','Hydra, the chain, its guides and the anti-rollbacks are good, and the E-stop at the foot of the lift works. It is out again. Reset and carry on.')
 },
 *bring(s,f){
  yield*wait(6);f.at='transfer'
  if(s.stored&&!s.onTransfer){
   while(!s.transferLive)yield
   yield*slide(s,'storage')
   while(!s.tableStored)yield
   yield*wait(.8);yield*hold(s,'forward',()=>s.jogBlock(1),()=>!s.stored&&!!s.onTransfer)
  }
  // On the way back past them, the E-stops out there.
  yield*home(s);yield*tryStop(s,'transfer');yield*wait(5);f.at='br2';yield*tryStop(s,'br2');yield*wait(7);f.at='br1';yield*wait(1);yield*tryStop(s,'br1')
  radio(s,'Maintenance','Hydra, train 2 is on the transfer track and the track is locked to the ride. I tried the E-stops on the transfer panel and both brake panels, they are out again. She is yours.')
 },
 *store(s,f){
  yield*wait(6);f.at='transfer'
  if(!s.stored){
   // From where it waits onto the transfer section first.
   if(!s.onTransfer){while(!s.transferLive)yield;yield*hold(s,'forward',()=>s.jogBlock(1),()=>!!s.onTransfer)}
   yield*wait(.8)
   yield*slide(s,'storage')
   while(!s.tableStored)yield
   yield*wait(.8);yield*hold(s,'reverse',()=>s.jogBlock(-1),()=>!!s.stored)
  }
  yield*home(s)
  radio(s,'Maintenance','Hydra, the train is in storage and the transfer track is back and locked. The panel is yours again.')
 }
}
// The transfer section back to the ride, empty or with a train on it.
function*home(s){
 yield*wait(.6)
 if(s.table.pos>0){while(!s.transferLive)yield;yield*slide(s,'ride')}
 while(!s.tableHome)yield
 yield*wait(.6)
}
export const jobNames={lockOff:'taking their lock off',cabinetsOn:'switching the cabinets on',cabinetsOff:'switching the cabinets off',lift:'looking along the lift',bring:'bringing train 2 out of storage',store:'putting a train away'}

export const powerMethods={
 // The chain at speed in MANUAL with nothing on the lift.
 get chainAlone(){return this.desk.mode==='manual'&&this.chainOn&&this.chainV>speeds.chain*.9&&!this.occupied('lift')&&!this.occupied('entry')},
 get supplyReady(){const r=this.supply.ready;return r.plc===1&&r.lift===1&&r.tires===1},
 get compressor(){return this.supply.main&&this.supply.air},
 // The compressor's motor runs until the receiver is full, then now and then
 // for what the brakes and gates have used.
 get pumping(){return this.compressor&&(this.airBase<Math.min(this.airTarget,118)-.5||this.time%95<13)},
 // What keeps the drives and brakes from working, or null.
 get supplyBlock(){const r=this.supply.ready;return r.tires<1?'TIRE DRIVES HAVE NO SUPPLY':r.lift<1?'LIFT DRIVE HAS NO SUPPLY':this.airBase<lowAir?'BRAKE AIR LOW':null},
 // ---- The cabinets' switches. Returns whether it moved.
 throwSwitch(id,value){
  const q=this.supply
  if(!(id in q.ready)&&id!=='main'&&id!=='air')return false
  const on=value??!q[id];if(on===q[id])return false
  // Nothing goes on while anybody is still locked out.
  const l=on&&this.lockout.room.locks[0]
  if(l){this.tell(l.who==='op'?'Your lock is still on the LOCKOUT switch. Take it off first.':"Maintenance's lock is on the LOCKOUT switch: somebody may still be on the track. Nothing goes on until they take it off.");return false}
  q[id]=on;this.event('breaker')
  // The controller logs what it can still see.
  if(q.ready.plc===1&&id!=='main'&&id!=='plc')this.record({lift:'LIFT DRIVE',tires:'TIRE AND FLOOR DRIVES',air:'AIR COMPRESSOR'}[id]+(on?' SWITCHED ON':' SWITCHED OFF'),!on&&this.run)
  return true
 },
 // Somebody in the electrical room.
 inCabinets(o){return !!o&&Math.abs((o.y??9)-room.floor)<.5&&o.x>room.x0&&o.x<room.wall&&o.z>room.z0&&o.z<room.z1},
 // The next switch in order for whoever stands in front of them: on from the
 // main down in the morning, off from the far end up at night.
 get nextSwitch(){
  const q=this.supply,name=id=>cabinets.find(c=>c.id===id).name
  if(this.lockout.room.locks.length||this.lockBusy('room','maintenance')||this.field?.kind.startsWith('cabinets'))return null
  if(this.shutdown){
   if(this.desk.panelKey)return null
   const c=[...cabinets].reverse().find(c=>q[c.id])
   return c?{id:c.id,at:c.id,label:'Switch off: '+name(c.id)}:null
  }
  const c=cabinets.find(c=>!q[c.id]);return c?{id:c.id,at:c.id,label:'Switch on: '+name(c.id)}:null
 },
 supplyStep(dt){
  const q=this.supply,r=q.ready,d=this.desk
  for(const k of ['plc','lift','tires']){
   const on=q.main&&q[k],was=r[k];r[k]=on?Math.min(1,r[k]+dt/upTime[k]):0
   if(was<1&&r[k]===1&&k==='plc'){this.record('CONTROLLER RUNNING');if(d.panelKey)this.powerOn()}
   if(was===1&&!on){
    if(k==='plc'){this.screenCold=true;if(d.power){d.power=false;this.halt('CONTROL POWER LOST',true)}}
    else if(this.run){const text=k==='lift'?'LIFT DRIVE SUPPLY LOST':'TIRE DRIVE SUPPLY LOST';this.alarm(text);this.halt(text,false)}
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
 // after another, with nothing on the brake run.
 get brakeTestBlock(){
  if(this.stopBlock)return this.stopBlock
  if(this.run)return 'RIDE NOT STOPPED'
  if(this.desk.mode!=='manual')return 'NOT IN MANUAL'
  if(this.airBase<lowAir)return 'BRAKE AIR LOW'
  if(this.occupied('br1')||this.occupied('br2'))return 'TRAIN ON THE BRAKES'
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
