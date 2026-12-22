// The ride's supply: five cabinets in a small electrical room under the booth
// (the player: under the station) and maintenance's jobs around the ride at
// opening and closing. DOM-free; mixed into the ride like platform.js.
//
// From one published coaster control system: a PLC runs the ride, the air
// compressor and the brakes, and the chain has a variable speed drive of its
// own. Which cabinet feeds what here, the order they go on, how long each one
// takes and the lock's place are reconstructions (see REALISM.md).
import {radio} from '../../engine/messages.js'
import {emptyStop} from './guests.js'

// In the order they go on, from the room's door inward. x: the middle of each
// one along the room (their fronts face +z); w: width.
export const cabinets=[
 {id:'main',x:6.1,w:.8,name:'MAIN DISCONNECT',text:'main disconnect'},
 {id:'plc',x:4.98,w:1.3,name:'RIDE CONTROL · PLC',text:'PLC cabinet'},
 {id:'lift',x:3.82,w:.9,name:'LIFT DRIVE',text:'lift drive'},
 {id:'tires',x:2.86,w:.9,name:'TIRE AND FLOOR DRIVES',text:'tire and floor drives'},
 {id:'air',x:1.88,w:.94,name:'BRAKE AIR',text:'air compressor'}
]
// The room in plan and height, and its door in the block wall by the foot of
// the exit stairs. front: the cabinets' doors.
export const room={x0:1.3,x1:6.78,z0:2.92,z1:5.42,floor:.06,ceil:2.1,front:3.42,wall:6.9,door:{z0:4.3,z1:5.25}}
export const cabinetSpot=id=>({x:cabinets.find(c=>c.id===id).x,y:room.floor,z:room.front+.62})
// Seconds until each is up once it is fed: the PLC's start-up, the lift
// drive's capacitors charging, the small drives' self test.
export const upTime={plc:14,lift:8,tires:5}
export const lowAir=100          // psi, the brakes' minimum

export function installPower(s){
 s.supply={main:true,plc:true,lift:true,tires:true,air:true,lock:null,ready:{plc:1,lift:1,tires:1}}
 s.brakeTest=null;s.field=null
}
// How the ride stands overnight: everything off, maintenance's lock on the
// main, one train in the station and the other on the storage track in the
// bay (the player), the receiver bled down.
export function lieDark(s,storedAt){
 Object.assign(s.supply,{main:false,plc:false,lift:false,tires:false,air:false,lock:'maintenance',ready:{plc:0,lift:0,tires:0}})
 s.airBase=s.air=0;s.latched=true;s.desk.power=s.desk.panelKey=s.desk.keys.panelPower=false;s.screenCold=true
 Object.assign(s.trains[1],{phase:'storage',st:1,s:storedAt})
 for(const x of s.trains[0].seats)Object.assign(x,{h:emptyStop,lock:true,past:true,sensed:true,buckled:true,belt:1})
 s.locked=true
}

// ---- Maintenance's jobs, step by step: each yields until the next tick.
function*wait(sec){while(sec>0)sec-=yield}
// Keeps one of the transfer panel's buttons down until done() says so.
function*hold(s,id,block,done){
 while(!done()){
  const go=s.transferLive&&!block()
  if(go!==s.transfer[id])s.panelPress(id,go)
  yield
 }
 if(s.transfer[id])s.panelPress(id,false)
}
function*tryStop(s,press){press(s);yield*wait(1.6);if((press===liftStop?s.crest:s.transfer).estop)press(s)}
const liftStop=s=>s.liftPress('estop'),transferStop=s=>s.panelPress('estop')
const jobs={
 *lockOff(s,f){
  f.at='main';yield*wait(4);f.press='lock';yield*wait(2);s.supply.lock=null;s.event('padlock');f.press=null
  radio(s,'Maintenance','Iron Menace, the track walk is done and everybody is off the track. Track, chain, wheels and magnets are good on both trains. My lock is off the main disconnect.')
  yield*wait(2.5)
 },
 *cabinetsOn(s,f){
  yield*wait(5)
  while(s.supply.lock==='maintenance')yield
  if(s.supply.lock){s.supply.lock=null;s.event('padlock')}
  for(const {id} of cabinets){f.at=id;yield*wait(1.5);f.press=id;yield*wait(.5);s.throwSwitch(id,true);yield*wait(.6);f.press=null}
  while(s.supply.ready.plc<1||s.supply.ready.lift<1)yield
  radio(s,'Maintenance','Iron Menace, the cabinets are on and the air is coming up. You can turn the panel on.')
 },
 *cabinetsOff(s,f){
  yield*wait(5)
  for(const {id} of [...cabinets].reverse()){f.at=id;yield*wait(1.4);f.press=id;yield*wait(.5);s.throwSwitch(id,false);yield*wait(.5);f.press=null}
  f.press='lock';yield*wait(2);s.supply.lock='maintenance';s.event('padlock');f.press=null
  radio(s,'Maintenance','Iron Menace, everything is off and my lock is on the main. Good night.')
 },
 *lift(s,f){
  yield*wait(9);f.at='crest';f.told='At the lift panel.'
  while(!s.crest.enabled||s.liftJogBlock(1))yield
  yield*wait(1.5)
  for(const [id,dir,sec] of [['forward',1,4],['reverse',-1,4]]){
   for(let t=0;t<sec;){const go=!s.liftJogBlock(dir);if(go!==s.crest[id])s.liftPress(id,go);t+=(yield)*(go?1:0)}
   s.liftPress(id,false);yield*wait(1)
  }
  yield*tryStop(s,liftStop)
  radio(s,'Maintenance','Iron Menace, the chain, its guides and the anti-rollbacks are good, and the E-stop up here works. You can take the lift back.')
 },
 *bring(s,f){
  yield*wait(6);f.at='transfer'
  if(s.stored&&!s.onTransfer){
   while(!s.transferLive)yield
   if(s.transfer.select!=='storage'){s.panelTurn();yield*wait(.8)}
   yield*hold(s,'move',()=>s.moveBlock,()=>s.table.pos===1)
   while(!s.tableStored)yield
   yield*wait(.8);yield*hold(s,'reverse',()=>s.jogBlock(-1),()=>!s.stored&&!!s.onTransfer)
  }
  yield*home(s);yield*tryStop(s,transferStop)
  radio(s,'Maintenance','Iron Menace, train 2 is on the transfer track and the track is locked to the ride. The panel is yours again.')
 },
 *store(s,f){
  yield*wait(6);f.at='transfer'
  if(!s.stored){
   while(!s.transferLive||!s.onTransfer)yield
   if(s.transfer.select!=='storage'){s.panelTurn();yield*wait(.8)}
   yield*hold(s,'move',()=>s.moveBlock,()=>s.table.pos===1)
   while(!s.tableStored)yield
   yield*wait(.8);yield*hold(s,'forward',()=>s.jogBlock(1),()=>!!s.stored)
  }
  yield*home(s)
  radio(s,'Maintenance','Iron Menace, the train is in the bay and the transfer track is back and locked. The panel is yours again.')
 }
}
// The transfer section back to the ride, empty or with a train on it.
function*home(s){
 yield*wait(.6)
 if(s.table.pos>0){while(!s.transferLive)yield;if(s.transfer.select!=='ride'){s.panelTurn();yield*wait(.8)}yield*hold(s,'move',()=>s.moveBlock,()=>s.table.pos===0)}
 while(!s.tableHome)yield
 yield*wait(.6)
}
export const jobNames={lockOff:'taking their lock off',cabinetsOn:'switching the cabinets on',cabinetsOff:'switching the cabinets off',lift:'checking the lift',bring:'bringing train 2 on',store:'putting a train away'}

export const powerMethods={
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
  if(id==='lock')return this.padlock()
  if(!(id in q.ready)&&id!=='main'&&id!=='air')return false
  const on=value??!q[id];if(on===q[id])return false
  if(id==='main'&&q.lock){this.tell(q.lock==='maintenance'?"Maintenance's lock is through the handle: somebody may still be on the track. Only they take it off.":'Your lock is through the handle. Take it off first.');return false}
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
  if(q.lock==='maintenance'||this.field?.kind.startsWith('cabinets'))return null
  if(this.shutdown){
   if(this.desk.panelKey)return null
   const c=[...cabinets].reverse().find(c=>q[c.id])
   return c?{id:c.id,at:c.id,label:'Switch off: '+name(c.id)}:q.lock?null:{id:'lock',at:'main',label:'Hang your lock and tag on the main'}
  }
  if(q.lock)return {id:'lock',at:'main',label:'Take your lock and tag off'}
  const c=cabinets.find(c=>!q[c.id]);return c?{id:c.id,at:c.id,label:'Switch on: '+name(c.id)}:null
 },
 // The lock and tag through the main's handle: only with it OFF, and only
 // whoever hung it takes it off again.
 padlock(){
  const q=this.supply
  if(q.lock==='maintenance'){this.tell("That is maintenance's lock. Only whoever hung a lock takes it off.");return false}
  if(!q.lock&&q.main){this.tell('The lock only goes through the handle with the main disconnect OFF.');return false}
  q.lock=q.lock?null:'booth';this.event('padlock');return true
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
 // The desk comes alive. After a cold start the panel PC starts too and the
 // safety circuit waits for its reset.
 powerOn(){
  this.desk.power=true;this.record('PANEL POWER ON')
  if(!this.screenCold)return
  this.screenCold=false;this.coldBoot=this.screenBack=this.time+18;this.latched=true
  if(this.airBase<lowAir)this.alarm('LOW BRAKE AIR')
 },
 // ---- The brake test on the HMI: every fin down and up, every clamp open
 // and closed, one after another, with nothing on the brake run.
 get brakeTestBlock(){
  if(this.estopIn||this.latched)return 'E-STOP'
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
 brakeTestStep(dt,fins,grips){
  const q=this.brakeTest;if(!q)return
  if(this.brakeTestBlock||!this.desk.power){this.brakeTest=null;this.record('BRAKE TEST STOPPED',true);return}
  q.t+=dt;const n=Math.floor(q.t/testStep);if(n!==q.n){q.n=n;if(n<fins+grips)this.event('brakeOpen')}
  if(q.t>(fins+grips)*testStep+1.2){
   this.brakeTest=null
   if(this.fault('clamp')){this.record('BRAKE TEST FAILED · '+this.fault('clamp').text,true);return}
   this.brakeTestAt=this.time;this.record('BRAKE TEST PASSED · '+fins+' FINS · '+grips+' CLAMPS')
  }
 },
 // What the test is doing, for the HMI.
 brakeTestText(names){const q=this.brakeTest;return q?q.n<names.length?names[Math.max(0,q.n)]:'CHECKING':null},
 // Whether the test has fin or clamp n off its safe position right now.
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
