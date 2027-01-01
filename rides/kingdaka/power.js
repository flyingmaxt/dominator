// Kingda Ka's supply: six cabinets in an electrical room in the building beside
// the launch (outside.js), and maintenance's jobs around the ride at opening
// and closing. DOM-free; mixed into the ride like platform.js.
//
// Which cabinet feeds what, the order they go on, how long each one takes and
// where they are locked out are reconstructions (REALISM.md). What is known of
// the real ride is what they feed: pumps that fill accumulators with oil for a
// winch with 32 hydraulic motors, tires, two track switches, a transfer track,
// and brakes in the launch track that compressed air moves.
import {radio} from '../../engine/messages.js'
import {doorMethods} from '../../engine/switchplan.js'
import {cabinets,room} from './outside.js'
import {emptyStop} from './guests.js'
export {cabinets,room} from './outside.js'
// Seconds until each is up once it is fed: the PLC's start-up, the pumps'
// soft starters, the small drives' self test.
export const upTime={plc:14,lift:8,tires:5,switches:6}
export const lowAir=90           // psi, what the brakes in the launch track need to go down
export const fullAir=104
export const warmTime=40         // seconds of MOTOR-DRIVE WARM UP that count in the morning (an hour or so for real)

export function installPower(s){
 s.supply={main:true,plc:true,lift:true,tires:true,switches:true,air:true,ready:{plc:1,lift:1,tires:1,switches:1}}
 s.cabDoors=Object.fromEntries(cabinets.map(c=>[c.id,false]))
 s.airBase=fullAir;s.field=null
}
// How the ride stands overnight: everything off, the trains in the station with
// their restraints down, the air bled off. shed: maintenance has every train in
// storage, to go over them in the morning.
export function lieDark(s,shed=false){
 Object.assign(s.supply,{main:false,plc:false,lift:false,tires:false,switches:false,air:false,ready:{plc:0,lift:0,tires:0,switches:0}})
 s.airBase=0;s.acc=0;s.latched=true;s.desk.power=s.desk.keys.power=false;s.run=s.autoRun=false;s.sinceStart=0
 for(const t of s.trains)for(const x of t.seats)Object.assign(x,{h:emptyStop,past:true,sensed:true,lock:true,buckled:true,belt:1})
 if(shed)for(const t of [...s.trains].reverse())if(t.phase!=='storage')s.toStorage(t)
}

// ---- Maintenance's jobs, step by step: each yields until the next tick.
function*wait(sec){while(sec>0)sec-=yield}
// Their hasp and padlock on the room's LOCKOUT switch, or off it.
function*locking(s,on){let dt=0;while(!s.roomWork(on,dt))dt=yield}
const say=(s,text)=>radio(s,'Maintenance','Kingda Ka, '+text)
const jobs={
 *lockOff(s){
  yield*wait(3);yield*locking(s,false)
  say(s,'the track walk is done and everybody is off the track. Track, cable, winch, brakes and wheels are good. My lock is off and the LOCKOUT switch in the electrical room is ON.')
  yield*wait(2.5)
 },
 *cabinetsOn(s,f){
  yield*wait(5)
  while(s.lockout.room.locks.length)yield
  for(const {id} of cabinets){f.at=id;yield*wait(1.5);f.press=id;yield*wait(.5);s.throwSwitch(id,true);yield*wait(.6);f.press=null}
  while(s.supply.ready.plc<1||s.supply.ready.lift<1)yield
  say(s,'the cabinets are on and the air is coming up. You can turn the panel on.')
 },
 *cabinetsOff(s,f){
  yield*wait(5)
  for(const {id} of [...cabinets].reverse()){f.at=id;yield*wait(1.4);f.press=id;yield*wait(.5);s.throwSwitch(id,false);yield*wait(.5);f.press=null}
  f.at=null;yield*locking(s,true)
  say(s,'everything is off and I have locked it out in the electrical room. Good night.')
 },
 *bring(s,f){
  yield*wait(5);f.at='transfer'
  const next=()=>s.trains.filter(t=>t.phase==='storage'&&t.duty!=='off').sort((a,b)=>b.slot-a.slot||a.lane-b.lane).find(t=>!s.trains.some(o=>o.phase==='storage'&&o.lane===t.lane&&o.slot>t.slot))
  const out=[]
  for(let t=next();t;t=next()){
   if(s.occupied('transfer')){yield*home(s);yield*wait(.5);if(s.occupied('transfer'))break}
   yield*s.slideTable(1+t.lane);yield*wait(.7)
   yield*s.pullTrain(t);yield*wait(.5);yield*home(s);yield*wait(.6)
   yield*s.parkTrain(t);out.push(t.id+1)
  }
  yield*home(s)
  say(s,(out.length?(out.length>1?'trains '+out.slice(0,-1).join(', ')+' and '+out.at(-1)+' are':'train '+out[0]+' is')+' out of storage and ':'')+'the transfer track is back in the ride with its pins in. The panel is yours again.')
 },
 *store(s,f){
  yield*wait(5);f.at='transfer'
  const next=()=>s.trains.find(t=>t.duty==='off'&&s.canStore(t)),in_=[]
  for(let t=next();t;t=next()){
   yield*home(s);yield*s.fetchTrain(t);yield*wait(.6)
   const place=s.freeLane();yield*s.slideTable(1+place.lane);yield*wait(.7)
   yield*s.pushTrain(t,place);in_.push(t.id+1);yield*wait(.5)
  }
  yield*home(s)
  say(s,(in_.length?(in_.length>1?'trains '+in_.join(' and ')+' are':'train '+in_[0]+' is')+' in storage and ':'')+'the transfer track is back in the ride with its pins in. The panel is yours again.')
 }
}
// The transfer track back to the ride, empty or with a train on it.
function*home(s){yield*s.slideTable(0)}
export const jobNames={lockOff:'taking their lock off',cabinetsOn:'switching the cabinets on',cabinetsOff:'switching the cabinets off',bring:'bringing trains out of storage',store:'putting a train away'}

export const cabinetMethods=doorMethods(cabinets)
export const powerMethods={
 // The control system itself has no supply or is still starting.
 get dark(){return this.supply.ready.plc<1},
 get supplyReady(){const r=this.supply.ready;return r.plc===1&&r.lift===1&&r.tires===1&&r.switches===1},
 get compressor(){return this.supply.main&&this.supply.air},
 get airTarget(){return this.fault('air')?72:fullAir},
 // The compressor's motor runs until the receiver is full, then now and then
 // for what the brakes have used.
 get pumping(){return this.compressor&&(this.airBase<this.airTarget-.5||this.time%95<13)},
 // What keeps the drives and brakes from working, or null.
 get supplyBlock(){const r=this.supply.ready;return r.tires<1?'TIRE DRIVES HAVE NO SUPPLY':r.switches<1?'TRACK SWITCHES HAVE NO SUPPLY':r.lift<1?'WINCH PUMPS HAVE NO SUPPLY':this.airBase<lowAir?'LAUNCH BRAKE AIR LOW':null},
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
  if(!this.dark&&id!=='main'&&id!=='plc')this.record({lift:'WINCH PUMPS',tires:'TIRE DRIVES',switches:'TRACK SWITCHES',air:'AIR COMPRESSOR'}[id]+(on?' SWITCHED ON':' SWITCHED OFF'),!on&&this.run)
  return true
 },
 // Somebody in the electrical room.
 inCabinets(o){return !!o&&Math.abs((o.y??9)-room.floor)<.5&&o.x>room.wall&&o.x<room.x1&&o.z>room.z0&&o.z<room.z1},
 // The next switch in order for whoever stands in front of them: on from the
 // main down in the morning, off from the far end up at night.
 get nextSwitch(){
  const q=this.supply,name=id=>cabinets.find(c=>c.id===id).name
  if(this.lockout.room.locks.length||this.lockBusy('room',this.techId)||this.wrench&&this.lockBusy('room',this.me)||this.field?.kind.startsWith('cabinets'))return null
  if(this.shutdown){
   if(this.desk.power)return null
   const c=[...cabinets].reverse().find(c=>q[c.id])
   return c?{id:c.id,at:c.id,label:'Switch off: '+name(c.id)}:null
  }
  const c=cabinets.find(c=>!q[c.id]);return c?{id:c.id,at:c.id,label:'Switch on: '+name(c.id)}:null
 },
 supplyStep(dt){
  const q=this.supply,r=q.ready,d=this.desk
  for(const k of ['plc','lift','tires','switches']){
   const on=q.main&&q[k],was=r[k];r[k]=on?Math.min(1,r[k]+dt/upTime[k]):0
   if(was<1&&r[k]===1&&k==='plc'){this.latched=true;this.record('CONTROLLER RUNNING')}
   if(was===1&&!on){
    if(k==='plc'){this.halt('CONTROL POWER LOST',true)}
    else if(this.run){const text={lift:'WINCH PUMP',tires:'TIRE DRIVE',switches:'TRACK SWITCH'}[k]+' SUPPLY LOST';this.alarm(text);this.halt(text,false)}
   }
  }
  const to=this.compressor?this.airTarget:0
  this.airBase+=Math.max(-dt*(this.compressor?.9:.035),Math.min(dt*(this.airBase<60?5:3.4),to-this.airBase))
  if(d.warmUp&&!this.dark&&d.power&&!this.estopIn&&!this.latched)this.warmed=(this.warmed??0)+dt
 },
 // ---- Maintenance sent to do one of the jobs above.
 sendField(kind){
  if(this.field||!jobs[kind])return false
  const f=this.field={kind,at:null,press:null,since:this.time};f.run=jobs[kind](this,f);f.run.next();return true
 },
 cancelField(){if(!this.field||this.table.moving||this.trains.some(t=>t.phase==='shunt'))return false;this.field=null;return true},
 fieldStep(dt){const f=this.field;if(f&&f.run.next(dt).done){if(this.field===f)this.field=null}}
}
