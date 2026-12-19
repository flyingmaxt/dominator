// Demon Drop: an Intamin first-generation Freefall, as a DOM-free simulation.
//
// Sourced (see REALISM.md for each source):
//  - six cars, four riders side by side, over-the-shoulder harnesses;
//  - the station loads three cars at a time, then sends them out to wait for
//    their turn up the tower;
//  - a car rolls backwards out of the station, stops at the bottom of the
//    tower and is lifted straight up inside it; at the top it moves forward
//    onto the drop track outside the tower and hangs a moment before release;
//  - 60 ft of vertical free fall, then another 33 ft while levelling out,
//    riders ending on their backs; fin brakes on the runout; drive wheels at
//    the end of the runout;
//  - the drive tyres carry the car past the tilt section onto the drive
//    tyres at the end of the runout, then push it back onto the tilt section,
//    which flips down a quarter turn and sets it upright on the pre-station
//    track; the car drives out between the section's side rails, and the
//    section swings back up to close the runout;
//  - a car may not enter the lift until the previous car has completed its
//    descent;
//  - the operator console (a photograph of the real panel): keyed OPERATION
//    MODE and PARK RIDE ENABLE, ACKNOWLEDGE, EMERGENCY RESET, a PanelView Plus
//    1000 touch screen with PANELVIEW ENABLE, E-STOP LOCKOUT and ESTOP, RIDE
//    START / STOP, STATION START / STOP, DISPATCH CAR 1-3 and CAR 1-3
//    RESTRAINT RELEASE. There is no gate or restraint-lock button on it.
// Everything else is a game assumption: exact dimensions, speeds, what each
// button does beyond its label, that CAR 1 is the front load position, that
// the attendant works the gates, that the harnesses lock themselves as a
// ratchet when pulled down, the screen pages and the fault list.
// The station follows the player's account of the real one: the track runs
// through it between two platforms; guests board from the load side, cross
// the car's floor in front of the seats and leave on the unload side; one
// attendant on each platform checks that side's two harnesses on every car;
// each has a small safe zone with a gate near the tower and an ENABLE and an
// ESTOP, and returns there to hold ENABLE with the thumbs up before dispatch.
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {demonDrop} from './ride.js'

export const g=9.81
export const SEATS=4
export const seatZ=i=>(1.5-i)*.74
export const SLOTS=3
// Platform sides: 0 the load side (-z, the queue), 1 the unload side (+z).
// Each attendant checks the two seats on their side.
export const sideSeats=[[2,3],[1,0]]
export const sideSign=side=>side?1:-1
const ft=.3048
// Side view in metres: x away from the tower along the runout (riders face +x),
// y up. x is the car's back, where its wheels ride the track.
export const geo={
 liftX:-1.2,dropX:1.55,
 fall:60*ft,R:33*ft,runY:4.8,
 lowY:.35,
 // Three load positions, a car length plus a platform apart.
 slots:[7.2,11.8,16.4],
 // Closest two cars may stand on the lower track, origin to origin.
 pitch:2.5,carDepth:1.7,
 // Where returning cars wait when the load positions are full: clear of the
 // end of the platform and the operator's stand.
 holdX:24,
 brakeFrom:13.5,stopAt:46,runEnd:50
}
geo.top=geo.runY+geo.R+geo.fall
geo.curve=Math.PI*geo.R/2
geo.runStart=geo.dropX+geo.R
geo.dropLength=geo.fall+geo.curve+(geo.runEnd-geo.runStart)
// Tilt section: a quarter-turn frame hinged on a torque tube under the
// runout rails. A car on its back with its origin at runEnd is turned
// upright and set down at landX on the pre-station track. With the pivot at
// (tiltX,tiltY) those two poses are one rigid quarter turn apart.
geo.tiltY=geo.runY-.6
geo.landX=geo.runEnd-(2*geo.tiltY-geo.lowY-geo.runY)
geo.tiltX=(geo.lowY+geo.runEnd+geo.landX-geo.runY)/2
// How far past the tilt section the end drive tyres carry the car first.
geo.overrun=2.7
// Transfer timing, seconds: out onto the end tyres, settle, pushed back, flip.
geo.transfer={out:3,settle:.8,back:3,flip:6}
geo.transfer.total=geo.transfer.out+geo.transfer.settle+geo.transfer.back+geo.transfer.flip
// The pre-station track begins where the tilt section sets the car down.
geo.rampFoot=geo.landX
// Station plan, metres from the centreline: the track bed is the full width
// of a car (body 1.66 each side of centre) plus running clearance, with a
// platform on each side out to the fence. Guests and attendants step across
// the car's own floor in front of the seats, never onto the track bed.
export const station={pit:1.85,fence:4.6,aisle:1.25}
// The attendants' safe zones at the tower end of each platform, the lane they
// walk along the platform, and where they stand to check a seat: on the car's
// floor in front of it, entering from their own side.
export const zone={x:geo.slots[0]-.95,z:3}
export const zonePoint=side=>({x:zone.x,z:sideSign(side)*zone.z})
export const laneZ=zone.z
export const checkPoint=(k,i)=>({x:geo.slots[k]+station.aisle,z:seatZ(i)})
const seatSide=i=>seatZ(i)>0?1:0

const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// Tilt section angle, 0 level with the runout to PI/2 hanging, after f
// seconds of the flip.
export const tiltAngle=f=>Math.PI/2*smooth(f/geo.transfer.flip)

// Where a car is and how it is turned. tilt 0 is upright, PI/2 lying on its
// back (riders facing the sky).
export function carPose(c){
 const {liftX,dropX,top,fall,R,lowY,runY,runStart,runEnd}=geo
 switch(c.sec){
  case 'track':return {x:c.x,y:lowY,tilt:0}
  case 'lift':return {x:liftX,y:lowY+c.d,tilt:0}
  case 'top':return {x:liftX+c.d,y:top,tilt:0}
  case 'drop':{
   const d=c.d
   if(d<=fall)return {x:dropX,y:top-d,tilt:0}
   if(d<=fall+geo.curve){const a=(d-fall)/R;return {x:dropX+R-R*Math.cos(a),y:top-fall-R*Math.sin(a),tilt:a}}
   return {x:runStart+d-fall-geo.curve,y:runY,tilt:Math.PI/2}
  }
  case 'right':{
   // Out past the tilt section onto the end drive tyres, pushed back onto
   // it, then turned a quarter turn about its pivot onto the lower track.
   const t=geo.transfer,d=c.d,ov=geo.overrun
   if(d<t.out)return {x:runEnd+ov*smooth(d/t.out),y:runY,tilt:Math.PI/2}
   if(d<t.out+t.settle)return {x:runEnd+ov,y:runY,tilt:Math.PI/2}
   const b=d-t.out-t.settle
   if(b<t.back)return {x:runEnd+ov*(1-smooth(b/t.back)),y:runY,tilt:Math.PI/2}
   const a=tiltAngle(b-t.back)
   const rx=runEnd-geo.tiltX,ry=runY-geo.tiltY,ca=Math.cos(a),sa=Math.sin(a)
   return {x:geo.tiltX+rx*ca+ry*sa,y:geo.tiltY-rx*sa+ry*ca,tilt:Math.PI/2-a}
  }
 }
 return {x:0,y:0,tilt:0}
}

const items=['phone','sunglasses','hat','keys','water bottle']
const seat=()=>({p:null,bar:0,locked:false,closed:false,checked:false,issue:null,sit:0,leave:0,sitTime:6})
export class DemonDrop{
 constructor({role='operator',cars=6,faultRate=0,testCycles=0}={}){
  this.role=role;this.faultRate=faultRate
  // Opening: every car makes an empty test cycle before guests are admitted.
  this.testsLeft=testCycles;this.testCycles=testCycles
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.closed=false;this.tech=null;this.power=true
  // Console state. A shift starts with the ride running.
  this.estop=false;this.lockout=false;this.tripped=false;this.parkEnable=true;this.mode='auto'
  this.rideOn=true;this.stationOn=true;this.alarm=false
  this.cycles=0;this.riders=0;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.entry=false;this.exit=false;this.gates={entry:0,exit:0}
  this.dispatchUntil=[-1,-1,-1];this.cradle=geo.lowY;this.cradleV=0;this.tilt=0;this.tiltUp=false
  this.binItems=[];this.faults=[];this.wind=9;this.windHold=false
  this.group=SEATS;this.lastDispatch=null;this.dispatchLine=0;this.commandAt=-9
  // The two attendants start the shift in their safe zones.
  this.crews=[0,1].map(side=>{const p=zonePoint(side);return {side,slot:-1,seat:-1,task:'',until:0,wait:0,x:p.x,z:p.z,heading:Math.PI/2,walking:false,distance:0,enable:false,signal:null,signalAt:-9,stop:false,goal:null}})
  this.marker=null
  // Three cars in the load positions, three in the return line behind them.
  this.cars=[]
  for(let i=0;i<cars;i++){
   const x=i<SLOTS?geo.slots[i]:geo.holdX+(i-SLOTS)*geo.pitch
   this.cars.push({id:i,sec:'track',x,v:0,d:0,mode:i<SLOTS?'held':'return',slot:i<SLOTS?i:-1,
    seats:Array.from({length:SEATS},seat),hold:0,stuck:false,loaded:false,releaseUntil:-9})
  }
  this.line=null
  this.onEvent=null
 }
 // Control power: the park key on and no emergency stop latched.
 get run(){return this.power&&this.parkEnable&&!this.tripped}
 get rideRun(){return this.run&&this.rideOn}
 // The load-side attendant: the player's post when working the platform.
 get crew(){return this.crews[0]}
 // The operator reads the two hand signals together: a STOP or a fist from
 // either attendant wins; the all clear is both thumbs up.
 get signal(){
  const a=this.crews.map(c=>c.signal)
  return a.includes('stop')?'stop':a.includes('fist')?'fist':a.every(x=>x==='clear')?'clear':null
 }
 set signal(v){for(const c of this.crews)c.signal=v}
 get signalAt(){return Math.max(...this.crews.map(c=>c.signalAt))}
 get stationRun(){return this.run&&this.stationOn}
 event(name){this.events.push(name);if(this.events.length>40)this.events.shift();this.onEvent?.(name)}
 // The cars standing in the load positions, by position.
 get stationCars(){return [0,1,2].map(k=>this.cars.find(c=>c.mode==='held'&&c.slot===k)||null)}
 get held(){return this.cars.filter(c=>c.mode==='held')}
 occupied(sec){return this.cars.some(c=>c.sec===sec)}
 get waiting(){return this.cars.filter(c=>c.sec==='track'&&c.mode==='go')}
 // A car has completed its descent once it is level on the runout, in the fin brakes.
 descending(){return this.cars.some(c=>c.sec==='drop'&&c.d<geo.fall+geo.curve+geo.brakeFrom-geo.runStart)}

 // ---- What the sensors report. The PanelView shows only these.
 get sensed(){
  const st=this.stationCars
  return {
   slots:st.map(c=>!!c),
   locked:st.map(c=>c?c.seats.map(x=>x.locked):[false,false,false,false]),
   closed:st.map(c=>c?c.seats.map(x=>x.closed&&x.locked):[false,false,false,false]),
   base:this.waiting.length,lift:this.occupied('lift'),top:this.occupied('top'),
   drop:this.occupied('drop'),transfer:this.occupied('right'),tiltHome:this.tilt<=0,
   returnCount:this.cars.filter(c=>c.mode==='return').length,
   entry:this.entry||this.gates.entry>0,exit:this.exit||this.gates.exit>0,wind:this.wind,windHold:this.windHold,
   estop:this.estop,lockout:this.lockout,tripped:this.tripped,parkEnable:this.parkEnable,mode:this.mode,
   ride:this.rideOn,station:this.stationOn,alarm:this.alarm,
   // The PLC counts empty descents at the brake-run switch during opening.
   tests:this.testsLeft,
   fault:this.faults.find(f=>f.active)?.id||null,
   enables:this.crews.map(c=>c.enable),attStops:this.crews.map(c=>c.stop)
  }
 }
 // Dispatch permissives for the car in position k, from sensed signals only.
 permissives(k){
  const n=this.sensed
  return {
   power:this.run,auto:n.mode==='auto',ride:n.ride,station:n.station,car:n.slots[k],
   ahead:n.slots.slice(0,k).every(x=>!x),
   restraints:n.slots[k]&&n.locked[k].every(Boolean)&&n.closed[k].every(Boolean),
   gates:!n.entry&&!n.exit,
   wind:!n.windHold,fault:!n.fault,ack:!n.alarm,
   enables:n.enables.every(Boolean)
  }
 }
 canDispatch(k){return Object.values(this.permissives(k)).every(Boolean)}
 anyDispatch(){return [0,1,2].some(k=>this.canDispatch(k))}
 // A car's harnesses are held open for a moment after RESTRAINT RELEASE.
 releasing(c){return !!c&&this.time<c.releaseUntil}

 get canReset(){return this.tripped&&!this.estop&&!this.lockout&&this.parkEnable&&!this.crews.some(c=>c.stop)}
 // ---- Operator console. Each command returns true when accepted.
 command(k,arg){
  const ok=v=>{if(!v&&this.role==='operator')this.denied++;return v}
  const trip=why=>this.trip(why)
  switch(k){
   case 'estop':
    // A maintained mushroom: push to stop, pull to release. Releasing it does not reset.
    this.estop=!this.estop
    if(this.estop)trip('ESTOP');else record(this,'ESTOP PULLED OUT')
    return true
   case 'lockout':
    this.lockout=!this.lockout
    if(this.lockout)trip('E-STOP LOCKOUT ON');else record(this,'E-STOP LOCKOUT OFF')
    return true
   case 'reset':
    if(!this.canReset)return ok(false)
    this.tripped=false;record(this,'EMERGENCY RESET');return true
   case 'ack':
    if(!this.alarm)return ok(false)
    this.alarm=false;record(this,'ALARM ACKNOWLEDGED');return true
   case 'parkKey':
    this.parkEnable=!this.parkEnable
    if(!this.parkEnable){this.rideOn=false;this.stationOn=false}
    record(this,'PARK RIDE ENABLE '+(this.parkEnable?'ON':'OFF'));return true
   case 'mode':
    this.mode=this.mode==='auto'?'manual':'auto';record(this,'OPERATION MODE '+this.mode.toUpperCase());return true
   case 'rideStart':
    if(!this.run||this.rideOn)return ok(false)
    this.rideOn=true;record(this,'RIDE START');this.event('start');return true
   case 'rideStop':
    if(!this.rideOn)return ok(false)
    this.rideOn=false;record(this,'RIDE STOP');return true
   case 'stationStart':
    if(!this.run||this.stationOn)return ok(false)
    this.stationOn=true;record(this,'STATION START');this.event('start');return true
   case 'stationStop':
    if(!this.stationOn)return ok(false)
    this.stationOn=false;record(this,'STATION STOP');return true
   case 'release':{
    const c=this.stationCars[arg??0]
    if(!this.run||!c)return ok(false)
    for(const x of c.seats){x.locked=false;x.closed=false;x.checked=false;x.issue=null}
    c.releaseUntil=this.time+2.5
    if(this.signal==='clear'||!this.held.some(o=>o.seats.some(x=>x.p&&!x.p.rode&&x.locked)))this.signal=null
    record(this,'CAR '+((arg??0)+1)+' RESTRAINT RELEASE');this.event('unlatch');return true
   }
   case 'dispatch':{
    const pos=arg??0
    if(!this.canDispatch(pos))return ok(false)
    if(this.role==='operator'){
     if(this.weatherHold)noteConduct(this,'weatherDispatch','','operator')
     if(this.signal==='stop')noteConduct(this,'stopIgnored','','operator')
     else if(this.signal!=='clear')noteConduct(this,'noAllClear','car '+(pos+1),'operator')
    }
    this.dispatchUntil[pos]=this.time+1.1
    this.dispatch(this.stationCars[pos]);return true
   }
  }
  return ok(false)
 }
 trip(why){this.tripped=true;this.rideOn=false;this.stationOn=false;record(this,why,true);this.event('estop')}
 // An attendant's ESTOP on their safe-zone panel: push to stop, pull to release.
 attendantStop(side){
  const c=this.crews[side];c.stop=!c.stop
  if(c.stop)this.trip((side?'UNLOAD':'LOAD')+' SIDE ESTOP');else record(this,(side?'UNLOAD':'LOAD')+' SIDE ESTOP PULLED OUT')
  return true
 }
 inZone(side){const c=this.crews[side],p=zonePoint(side);return Math.abs(c.x-p.x)<.05&&Math.abs(c.z-p.z)<.05}
 // ENABLE is a maintained button inside the safe zone: it can only be held there.
 enableHold(side,on){
  const c=this.crews[side]
  if(on&&!this.inZone(side))return false
  if(c.enable!==on){c.enable=on;record(this,(side?'UNLOAD':'LOAD')+' SIDE ENABLE '+(on?'HELD':'RELEASED'))}
  return true
 }
 // The player attendant walks to a seat (and checks it on arrival) or to the safe zone.
 attendTo(side,goal){this.crews[side].goal=goal;return true}
 dispatch(c){
  c.mode='go';c.slot=-1
  const riders=c.seats.filter(x=>x.p).length
  this.cycles++;this.riders+=riders
  // Pace is judged on dispatches with a full line waiting.
  if(this.lastDispatch!=null&&this.dispatchLine>=8)this.stats.busyIntervals.push(this.time-this.lastDispatch)
  this.lastDispatch=this.time;this.dispatchLine=(this.line?.people.length||0)+(this.line?.fast.length||0)
  for(const x of c.seats)if(x.p){
   x.p.rode=true
   if(x.p.item&&!x.p.stored){this.riderStats.items++;if(this.role==='attendant')noteConduct(this,'missedLoose',x.p.item,'attendant');x.p.lost=true;this.lostItems++}
  }
  c.loaded=false
  // The all clear covers the cars it was given for. Once the last leaves, it is spent.
  if(!this.held.length){this.signal=null;this._premature=false}
  record(this,'DISPATCH CAR '+(c.id+1));this.event('dispatch')
 }
 // The attendant opens and closes the platform gates by hand.
 gate(kind){
  if(kind!=='entry'&&kind!=='exit')return false
  this[kind]=!this[kind];record(this,(kind==='entry'?'ENTRY':'EXIT')+' GATE '+(this[kind]?'OPEN':'CLOSED'));this.event('gate')
  return true
 }

 // ---- The attendant: seat checks and hand signals.
 // check(k,i): push down and pull up on the harness, look for loose items.
 check(k,i){
  const c=this.stationCars[k],x=c?.seats[i]
  if(!x)return null
  x.testAt=this.time
  // An empty seat rides with its harness down and locked.
  if(this.releasing(c))return null
  // An empty seat rides with its harness pulled down to the last click.
  if(!x.p){const was=x.locked&&x.bar>.97;x.bar=1;x.locked=true;x.closed=true;x.checked=true;return was?'Empty seat, harness down and locked':'Empty seat, harness pulled down and locked'}
  if(x.sit<1||x.p.rode)return null
  if(!x.locked)return 'Harness is not locked yet'
  let found=''
  if(x.bar<.97){x.bar=1;x.closed=true;found='Harness pushed down to the last click'}
  if(x.p.item&&!x.p.stored){x.p.stored=true;this.binItems.push({item:x.p.item,id:x.p.id});found=(found?found+'; ':'')+x.p.item+' to the bin'}
  x.checked=true
  if(found)x.issue=found
  return found||'Harness snug, no loose items'
 }
 // At closing, the final occupied vehicle can be behind three empty
 // station cars. Cycle those through the normal check and dispatch sequence.
 get clearing(){
  return this.closing&&!this.closed&&!this.weatherHold&&this.held.length>0&&
   (this.held.length===SLOTS||this.signal==='clear')&&
   !this.line?.people.length&&!this.line?.overflow.length&&!this.line?.fast.length&&
   this.held.every(c=>c.seats.every(x=>!x.p))&&this.cars.some(c=>c.seats.some(x=>x.p?.rode))
 }
 // Opening test cycles: the station cars go out empty through the normal
 // check, all clear and dispatch until every car has made one cycle.
 get testing(){
  return this.testsLeft>0&&!this.weatherHold&&this.held.length>0&&
   (this.held.length===SLOTS||this.signal==='clear'||this.cars.filter(c=>c.mode!=='held').length<SLOTS)&&
   this.held.every(c=>c.seats.every(x=>!x.p))
 }
 // Empty cars going out: closing or the opening test cycles.
 get emptyRun(){return this.clearing||this.testing}
 // Every seat of every car standing in the station, empty seats included.
 checkedAll(){
  const held=this.held
  return (this.emptyRun||held.some(c=>c.seats.some(x=>x.p&&!x.p.rode)))&&held.every(c=>c.seats.every(x=>x.checked))
 }
 // One side's seats in every car standing in the station.
 checkedSide(side){
  const held=this.held
  return (this.emptyRun||held.some(c=>c.seats.some(x=>x.p&&!x.p.rode)))&&held.every(c=>sideSeats[side].every(i=>c.seats[i].checked))
 }
 handSignal(kind,side=0){
  const crew=this.crews[side]
  if(kind==='clear'&&side===0&&!this.checkedSide(0)&&this.role==='attendant'&&!this._premature){this._premature=true;noteConduct(this,'prematureClear','','attendant')}
  if(kind==='fist'&&!this.held.some(c=>sideSeats[side].some(i=>c.seats[i].issue)))return false
  crew.signal=kind;crew.signalAt=this.time;this.event('signal')
  return true
 }

 // ---- Faults.
 raise(id,extra={}){
  if(this.faults.some(f=>f.id===id&&f.active))return
  const f={id,active:true,at:this.time,resettable:false,...extra}
  this.faults.push(f)
  const text={short:'Car stopped short of the drive wheels at the end of the brake run.',
   prox:'Harness switch on car '+((extra.car??0)+1)+' seat '+((extra.seat??0)+1)+' reads open with the harness down.',
   wind:'Wind over the limit. The lift holds.'}[id]
  f.text=text
  this.alarm=true
  record(this,'FAULT '+id.toUpperCase(),true);this.event('alarm')
  this.callTech()
 }
 // Maintenance works one fault at a time, oldest first, a stuck car before all else.
 callTech(){
  if(this.tech)return false
  // A car stuck short of the drive wheels holds the whole ride: it goes first.
  const open=this.faults.filter(f=>f.active&&f.id!=='wind'),f=open.find(f=>f.id==='short')||open[0]
  if(!f)return false
  radio(this,'Maint','Maintenance on the way: '+f.text)
  this.tech={f,until:this.time+(f.id==='short'?240:150)+Math.random()*120}
  return true
 }

 // ---- Simulation.
 tick(dt){
  const h=1/60
  this.acc=(this.acc||0)+dt
  while(this.acc>=h){this.acc-=h;this.step(h)}
 }
 step(h){
  this.time+=h
  this.wind=this.sharedWind??9
  this.windHold=this.wind>34
  if(this.tech&&this.time>=this.tech.until){
   const f=this.tech.f
   if(f.active){
    f.active=false
    if(f.id==='short'){const c=this.cars.find(c=>c.stuck);if(c)c.stuck=false}
    if(f.id==='prox'){const c=this.cars[f.car],x=c?.seats[f.seat];if(x)x.closed=x.locked&&x.bar>.97}
    radio(this,'Maint',f.id==='short'?'Car is on the drive wheels. You are clear.':'Switch adjusted. Seat reads closed.');record(this,'FAULT CLEARED '+f.id.toUpperCase())
   }
   this.tech=null
   this.callTech()
  }
  for(const k of ['entry','exit']){
   this.gates[k]=Math.max(0,Math.min(1,this.gates[k]+(this[k]?1:-1)*h/.7))
  }
  this.moveCars(h)
  this.stationStep(h)
  this.ai(h)
  this.line?.update(h,null,this.group)
 }
 moveCars(h){
  const free=sec=>!this.cars.some(c=>c.sec===sec)
  for(const sec of ['right','drop','top','lift'])for(const c of this.cars.filter(c=>c.sec===sec)){
   // The drop finishes on its own; everything else stops with the ride.
   if(!this.rideRun&&sec!=='drop'){c.v=0;continue}
   if(sec==='lift'){
    const L=geo.top-geo.lowY
    c.v=Math.min(6,c.v+3*h,Math.sqrt(2*2*Math.max(0,L-c.d))+.05)
    c.d=Math.min(L,c.d+c.v*h)
    if(c.d>=L&&free('top')){this.event('summit');c.sec='top';c.d=0;c.v=0;c.hold=0}
   }else if(sec==='top'){
    const L=geo.dropX-geo.liftX
    if(c.d<L){c.v=Math.min(.45,c.v+.4*h,Math.sqrt(2*.4*(L-c.d))+.01);c.d=Math.min(L,c.d+c.v*h)}
    else{
     c.v=0;c.hold+=h
     // The hang over the drop track varies so riders cannot count it down.
     c.holdFor??=2+Math.random()*3
     if(c.hold>=c.holdFor&&free('drop')&&free('right')&&this.tilt<=0&&this.rideRun){c.sec='drop';c.d=0;c.v=0;c.holdFor=null;c.peak=0;c.braking=false;this.event('release')}
    }
   }else if(sec==='drop'){
    const {fall,R}=geo,curveEnd=fall+geo.curve
    const runX=geo.runStart+c.d-curveEnd
    let a
    if(c.d<fall)a=g-.0006*c.v*c.v
    else if(c.d<curveEnd)a=g*Math.cos((c.d-fall)/R)-.0006*c.v*c.v
    else if(runX>=geo.brakeFrom&&runX<geo.stopAt){
     // Fin brakes, graded to bring the car to the drive wheels.
     const left=Math.max(.5,geo.stopAt-runX)
     a=-Math.min(12,c.v*c.v/(2*left))-.3
    }else a=-.2
    if(runX>=geo.brakeFrom&&runX<geo.stopAt){
     if(!c.braking){this.event('brake');c.braking=true}
     a*=.38+.62*smooth((runX-geo.brakeFrom)/3.1)
    }
    c.v=Math.max(0,c.v+a*h)
    if(runX>=geo.stopAt-.2){
     if(!c.rolled&&this.testsLeft>0&&!c.seats.some(x=>x.p)){this.testsLeft--;feed(this,this.testsLeft?'Test cycle complete, car '+(c.id+1)+'. '+this.testsLeft+' to go.':'Test cycles complete. The ride is open.')}
     if(!c.rolled){c.rolled=true;if(this.faultRate&&Math.random()<.02*this.faultRate){c.stuck=true;this.raise('short')}}
     // Drive wheels carry it to the end of the runout.
     if(!c.stuck)c.v=Math.min(Math.max(c.v,.8),Math.sqrt(1.8*Math.max(0,geo.dropLength-c.d))+.015)
    }
    if(c.stuck)c.v=0
    c.d+=c.v*h
    c.peak=Math.max(c.peak||0,c.v)
    if(c.d>=geo.dropLength){c.d=geo.dropLength;c.v=0;if(free('right')){c.sec='right';c.d=0;c.rolled=false}}
   }else if(sec==='right'){
    // Out onto the end tyres and back are powered; the flip waits until the
    // landing on the pre-station track is clear of the last waiting car.
    const t=geo.transfer,flipAt=t.out+t.settle+t.back
    const last=this.cars.filter(o=>o.sec==='track').reduce((m,o)=>Math.max(m,o.x),-99)
    const before=c.d
    if(c.d<flipAt||last<geo.landX-geo.pitch)c.d=Math.min(t.total,c.d+h)
    if(before<t.out+t.settle&&c.d>=t.out+t.settle)this.event('reverse')
    if(before<flipAt&&c.d>=flipAt)this.event('tilt')
    const ov=geo.overrun
    c.v=c.d<t.out?ov*6*(c.d/t.out)*(1-c.d/t.out)/t.out:0
    this.tilt=c.d>flipAt?(c.d-flipAt)/t.flip:0
    if(c.d>=t.total){c.sec='track';c.x=geo.landX;c.v=.4;c.mode='return';c.slot=-1;this.tiltUp=true}
   }
  }
  // The empty tilt section swings back up to close the runout.
  if(this.tiltUp&&this.rideRun){this.tilt=Math.max(0,this.tilt-h/5);if(this.tilt<=0)this.tiltUp=false}
  // Return the empty lift cradle under the same clock as the cabin.
  // Waiting cars cannot board a lift still on its way down.
  const up=this.cars.find(c=>c.sec==='lift')
  if(up||this.cars.some(c=>c.sec==='top'&&c.d<1.85)){
   this.cradle=up?geo.lowY+up.d:geo.top;this.cradleV=0
  }else if(this.rideRun&&this.cradle>geo.lowY){
   this.cradleV=Math.min(5.4,this.cradleV+3*h,Math.sqrt(6*(this.cradle-geo.lowY))+.02)
   this.cradle=Math.max(geo.lowY,this.cradle-h*this.cradleV)
  }else this.cradleV=0
  this.moveTrack(h)
 }
 // The lower track: cars move toward the tower, nose to tail, and never pass.
 moveTrack(h){
  const cars=this.cars.filter(c=>c.sec==='track').sort((a,b)=>a.x-b.x)
  // Load positions fill front first. A returning car heads for the position
  // after the last one held or claimed by the cars in front of it; it cannot
  // pass a car standing in the station.
  let used=-1
  for(const c of cars){
   if(c.mode==='held')used=Math.max(used,c.slot)
   else if(c.mode==='return'){c.target=used+1<SLOTS?used+1:-1;if(c.target>=0)used=c.target;else used=SLOTS}
  }
  cars.forEach((c,i)=>{
   const ahead=cars[i-1],min=ahead?ahead.x+geo.pitch:-Infinity
   let goal
   if(c.mode==='held')goal=geo.slots[c.slot]
   // A waiting car must stay clear of the empty cradle's return path.
   else if(c.mode==='go')goal=geo.liftX+(this.cradle===geo.lowY?0:geo.pitch)
   else goal=c.target>=0?geo.slots[c.target]:Math.max(min,geo.holdX)
   const want=goal
   goal=Math.max(goal,min)
   const gap=c.x-goal
   if(!this.stationRun){c.v=0;return}
   c.v=Math.min(.9,c.v+.6*h,Math.sqrt(2*.6*Math.max(0,gap))+.02)
   if(gap<=.004){c.x=goal;c.v=0}else c.x=Math.max(goal,c.x-c.v*h)
   // Arrived in its load position.
   if(c.mode==='return'&&c.target>=0&&c.v===0&&Math.abs(c.x-want)<.01){
    c.mode='held';c.slot=c.target;record(this,'CAR '+(c.id+1)+' IN POSITION '+(c.slot+1));this.event('arrive')
   }
   // At the foot of the tower: the lift takes it when the previous car has
   // completed its descent and nothing is in the lift or at the top.
   if(c.mode==='go'&&i===0&&this.rideRun&&Math.abs(c.x-geo.liftX)<.01&&this.cradle===geo.lowY&&!this.occupied('lift')&&!this.occupied('top')&&!this.descending()&&!this.windHold){
    c.sec='lift';c.d=0;c.v=0;this.event('hoist')
   }
  })
 }
 // ---- Station: guests out, guests in.
 stationStep(h){
  const held=this.held
  for(const c of held){
   const open=this.releasing(c)
   for(const x of c.seats){
    // Released harnesses swing up.
    if(!x.locked&&(open||!x.p||x.p.rode))x.bar=Math.max(0,x.bar-h/1.2)
    if(!x.p)continue
    // In a weather hold, guests in a released car get off.
    if(!x.p.rode&&this.weatherHold&&!x.locked&&x.sit>=1)x.p.rode=true
    if(x.p.rode&&!x.locked){
     if(x.bar<.05&&this.exit&&this.gates.exit===1){x.leave+=h/6;if(x.leave>=1){if(x.p.stored){const b=this.binItems.findIndex(o=>o.id===x.p.id);if(b>=0)this.binItems.splice(b,1)}x.p=null;x.leave=0;x.sit=0;x.issue=null;x.checked=false}}
    }else if(!x.p.rode){
     if(this.marker?.p===x.p)continue
     // Walk from the entry gate to the seat, climb in, pull the harness down.
     x.sit=Math.min(1,x.sit+h/x.sitTime)
     if(x.sit>=1&&!open&&x.bar<x.fit){
      const tooth=Math.floor(x.bar*9)
      x.bar=Math.min(x.fit,x.bar+h/(1.4+x.p.fear))
      if(Math.floor(x.bar*9)>tooth)this.event('ratchet')
      // The ratchet catches from the first click; the switch reads closed only at the last.
      if(x.bar>.45&&!x.locked){x.locked=true}
      x.closed=x.locked&&x.bar>.97
      if(x.locked&&x.bar>=x.fit&&x.fit>.97&&this.faultRate&&!this.faults.some(f=>f.id==='prox'&&f.active)&&Math.random()<.01*this.faultRate){x.closed=false;this.raise('prox',{car:c.id,seat:c.seats.indexOf(x)})}
     }
    }
   }
  }
  // Boarding: each empty car in position takes the next group.
  if(this.entry&&this.gates.entry===1&&this.line&&!this.closed&&!this.weatherHold&&!this.testsLeft){
   for(const c of this.stationCars){
    if(!c||c.loaded||c.seats.some(x=>x.p||x.locked)||this.releasing(c))continue
    const n=Math.min(this.group,SEATS)
    if(!this.line.ready(n))break
    const guests=this.line.take(n)
    guests.forEach((p,i)=>{
     const x=c.seats[i];x.p=p;x.sit=0;x.bar=0;x.checked=false;x.issue=null
     // Some guests stop pulling the harness a click or two short.
     x.fit=Math.random()<.25?.86+Math.random()*.08:1
     x.sitTime=(3+.75*i+1.2*c.slot)/1.1+3+3*p.fear
     p.rode=false;p.stored=false;p.boardedAt=this.time
     this.stats.served++;this.stats.wait+=Math.max(0,this.line.clock-p.joined)
     if(Math.random()<.22*(this.issueRate??1))p.item=items[Math.floor(Math.random()*items.length)]
     if(!this.marker&&Math.random()<.05*(this.issueRate??1)){p.heightIn=demonDrop.minHeight-2+Math.floor(Math.random()*4);this.marker={p,car:c,seat:i,at:this.time};feed(this,'Guest at the '+demonDrop.minHeight+' in marker.',{who:'Guest',heard:true})}
    })
    c.loaded=true
   }
  }
  for(const c of held)if(!c.seats.some(x=>x.p))c.loaded=false
  this.boarding=held.some(c=>c.seats.some(x=>x.p&&!x.p.rode&&x.sit<1))
 }
 // The player's attendant walks where sent and checks the seat on arrival.
 playerCrew(h){
  const crew=this.crews[0],goal=crew.goal
  if(!goal){crew.walking=false;return}
  if(goal==='zone'){if(this.walkCrew(0,zonePoint(0),h)){crew.goal=null;crew.heading=Math.PI/2}return}
  const c=this.stationCars[goal.k]
  if(!c||seatSide(goal.i)!==0){crew.goal=null;return}
  crew.seat=-1
  if(this.walkCrew(0,checkPoint(goal.k,goal.i),h)){
   crew.goal=null;crew.heading=-Math.PI/2
   const r=this.check(goal.k,goal.i)
   if(r){crew.slot=goal.k;crew.seat=goal.i;crew.until=this.time+2;feed(this,'Car '+(c.id+1)+' seat '+(goal.i+1)+': '+r)}
  }
 }
 // The height marker at the entrance. The simulated attendant measures correctly.
 decideHeight(choice){
  const m=this.marker
  if(!m)return false
  const x=m.car.seats[m.seat],short=m.p.heightIn<demonDrop.minHeight
  const refuse=choice?choice==='refuse':short
  if(refuse){
   if(x.p===m.p){x.p=null;x.sit=0;x.bar=0}
   this.line.departed++
   if(!short)noteConduct(this,'heightRefused',m.p.heightIn+' in','attendant')
   feed(this,short?'Guest measured '+m.p.heightIn+' in and is turned away at the marker.':'The guest measured '+m.p.heightIn+' in. The family leaves upset.')
  }else{
   if(short)noteConduct(this,'heightAdmit',m.p.heightIn+' in, minimum '+demonDrop.minHeight,'attendant')
   feed(this,'Height verified at the marker.')
  }
  this.marker=null
  return true
 }
 // Walk an attendant to a point on their own platform: out to the lane beside
 // the cars, along it, then in. Leaving the safe zone lets go of ENABLE.
 walkCrew(side,to,h){
  const p=this.crews[side],sg=sideSign(side)
  let {x,z}=to
  if(Math.abs(x-p.x)>.01){
   z=sg*laneZ
   if(Math.abs(z-p.z)>.01)x=p.x
  }
  const dx=x-p.x,dz=z-p.z,len=Math.hypot(dx,dz)
  p.walking=len>.01
  if(!p.walking)return Math.abs(to.x-p.x)<.01&&Math.abs(to.z-p.z)<.01
  if(p.enable)this.enableHold(side,false)
  const d=Math.min(len,1.72*h)
  p.heading=Math.atan2(dx,dz);p.distance+=d
  p.x+=dx*d/len;p.z+=dz*d/len
  return false
 }
 // ---- The attendants. The player's side follows the player's orders; the
 // simulated attendants work their own platform.
 ai(h){
  const held=this.held
  const toSend=held.filter(c=>c.seats.some(x=>x.p&&!x.p.rode))
  const back=held.filter(c=>c.seats.some(x=>x.p?.rode))
  const lineReady=this.line&&this.line.ready(Math.min(this.group,SEATS))
  const empty=held.filter(c=>!c.seats.some(x=>x.p)&&!c.seats.some(x=>x.locked)&&!this.releasing(c))
  const seated=(toSend.length||this.emptyRun)&&!back.length&&toSend.every(c=>c.seats.every(x=>!x.p||x.sit>=1&&x.locked&&x.bar>=x.fit))&&!this.boarding&&!this.entry&&!this.exit&&!held.some(c=>this.releasing(c))
  for(const side of [0,1]){
   const crew=this.crews[side]
   crew.wait=Math.max(0,crew.wait-h)
   if(side===0&&this.role==='attendant'){this.playerCrew(h);continue}
   if(side===0&&this.marker&&this.time-this.marker.at>2.5)this.decideHeight()
   const gate=k=>{this.gate(k);crew.wait=.8+Math.random()*.6}
   if(!crew.wait&&crew.task!=='check'){
    // The unload side opens its gates while released riders get off; the
    // load side opens its gates while an open car waits for a group.
    if(side===1){
     const leaving=back.some(c=>c.seats.some(x=>x.p?.rode&&!x.locked))
     if(leaving&&!this.exit){gate('exit');continue}
     if(!back.length&&this.exit){gate('exit');continue}
    }else{
     if(!this.exit&&!this.entry&&empty.length&&lineReady&&!this.closed&&!this.weatherHold&&!this.testsLeft){gate('entry');continue}
     if(this.entry&&(!empty.length||!lineReady||this.weatherHold)&&!this.boarding&&!this.marker){gate('entry');continue}
    }
   }
   const seats=sideSeats[side]
   if(seated&&!this.weatherHold&&crew.signal!=='clear'){
    if(crew.task!=='check'){crew.task='check';crew.until=this.time+.35}
    if(this.time<crew.until)continue
    let found=null
    for(const k of [0,1,2]){
     const c=this.stationCars[k];if(!c)continue
     const i=seats.find(i=>!c.seats[i].checked)
     if(i!==undefined){found=[k,i];break}
    }
    if(found){
     const [k,i]=found
     crew.seat=-1
     if(this.walkCrew(side,checkPoint(k,i),h)){
      crew.slot=k;crew.seat=i;this.check(k,i)
      crew.until=this.time+(this.stationCars[k].seats[i].p?2.06:.92)
     }
    }else if(this.checkedSide(side)){
     crew.seat=-1
     if(this.walkCrew(side,zonePoint(side),h)){
      // Back in the safe zone: hold ENABLE, then the thumbs up. A fist
      // first when a harness had to be pushed down or an item taken.
      this.enableHold(side,true)
      if(held.some(c=>seats.some(i=>c.seats[i].issue))&&crew.signal!=='fist'){this.handSignal('fist',side);crew.until=this.time+1.4}
      else if(held.every(c=>seats.every(i=>c.seats[i].closed))){this.handSignal('clear',side);crew.task=''}
     }
    }
   }else{
    crew.task='';crew.seat=-1
    // Holding for the dispatch, or back to the safe zone to wait for the next cars.
    const pending=crew.signal==='clear'&&(toSend.length||this.emptyRun)
    if(!pending&&crew.enable&&!toSend.length)this.enableHold(side,false)
    if(!pending)this.walkCrew(side,zonePoint(side),h);else crew.walking=false
   }
  }
  this.aiWait=Math.max(0,(this.aiWait||0)-h)
  if(this.role!=='operator'&&!this.aiWait){
   const act=(k,a)=>{this.command(k,a);this.aiWait=.9+Math.random()*.8}
   if(this.alarm)return act('ack')
   if(!this.run)return
   if(!this.rideOn)return act('rideStart')
   if(!this.stationOn)return act('stationStart')
   const pos=c=>this.stationCars.indexOf(c)
   // A returned car: release its harnesses so the riders can get off.
   const locked=back.find(c=>c.seats.some(x=>x.locked&&x.p?.rode))
   if(locked)return act('release',pos(locked))
   if(back.length)return
   // In a weather hold a loaded car does not leave: release it and the riders come off.
   if(this.weatherHold){const c=toSend.find(c=>c.seats.some(x=>x.locked));if(c)return act('release',pos(c));return}
   // An empty car left locked from the last round opens for the next group.
   const stale=held.find(c=>!c.seats.some(x=>x.p)&&c.seats.some(x=>x.locked))
   if(stale&&!toSend.length&&lineReady&&!this.closed&&!this.testsLeft)return act('release',pos(stale))
   // On the all clear, send each car front first.
   if(this.signal==='clear'&&(toSend.length||this.emptyRun)){
    const k=[0,1,2].find(k=>this.stationCars[k])
    if(k!=null&&this.canDispatch(k)){this.aiWait=1.1;return act('dispatch',k)}
   }
  }
 }
}
