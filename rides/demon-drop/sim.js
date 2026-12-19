import {approach,enter,leave,crossing,walkAway,returnToMidway,toRow,rowWalk,rowArrived} from './platform.js'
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
//    tyres at the end of the runout; the section's station end drops to a
//    45 degree incline; the car is driven back down the incline, its cabin
//    tilting upright on the way, onto the pre-station track, and the
//    section rises again to close the runout;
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
import {jobs,schedule,serviceStep,repair} from './service.js'
import {brakeRun,slow} from './brakes.js'
import {descent,drive,guides} from './motion.js'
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
 pitch:2.5,carDepth:1.7,carHeight:2.42,
 // Where returning cars wait when the load positions are full: clear of the
 // end of the platform and the operator's stand.
 holdX:24,
 brakeFrom:14,stopAt:46,runEnd:50
}
geo.top=geo.runY+geo.R+geo.fall
geo.curve=Math.PI*geo.R/2
geo.level=geo.fall+geo.curve+guides.upper
geo.runStart=geo.dropX+geo.R
geo.dropLength=geo.fall+geo.curve+(geo.runEnd-geo.runStart)
// Tilt section: the last 6 m of the runout, hinged at its outer end. With a
// car out past it on the end drive tyres, its station end drops to a 45
// degree incline down to the pre-station track. The car is driven back onto
// it and comes down it, its cabin tilting from lying on its back to upright
// on the way, and rolls off the foot onto the pre-station track.
// Contact levels: the car's back on the runout rails sits backDrop under its
// origin; its floor sits on the lower track at lowY.
geo.backDrop=.21
geo.tiltTop=geo.runEnd
geo.tiltRise=geo.runY-geo.backDrop-geo.lowY
geo.tiltFoot=geo.tiltTop-geo.tiltRise
geo.tiltLength=geo.tiltRise*Math.SQRT2
geo.tiltAngle=Math.PI/4
// The car stands on the end tyres with its whole back clear of the hinge.
geo.overrun=geo.carHeight+.05
// The car leaves the incline with its front clear of the foot.
geo.landX=geo.tiltFoot-geo.carDepth-.3
// Transfer timing, seconds: out onto the end tyres, settle, section down, descent.
geo.transfer={out:3,settle:.6,lower:4,down:8}
geo.transfer.total=geo.transfer.out+geo.transfer.settle+geo.transfer.lower+geo.transfer.down
// The pre-station track begins where the car rolls off the incline.
geo.rampFoot=geo.landX
const path=descent(geo)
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
// The surface the car rests on at x: runout rails beyond the hinge, the
// lowered incline, the pre-station track short of its foot. In the car's own
// terms, its back rests on the runout and its floor on the lower track.
function restLevel(x){
 if(x>=geo.tiltTop)return geo.runY-geo.backDrop
 if(x<=geo.tiltFoot)return geo.lowY
 return geo.lowY+(x-geo.tiltFoot)*geo.tiltRise/(geo.tiltTop-geo.tiltFoot)
}
// The car's hull for resting it on a surface: back plate and floor.
const hull=[]
for(let y=0;y<=geo.carHeight;y+=.2)hull.push([-geo.backDrop,y])
for(let x=-geo.backDrop;x<=geo.carDepth;x+=.19)hull.push([x,0])
hull.push([geo.carDepth,0])
// Down the lowered incline: s from 0 (on the end tyres, lying on its back) to
// 1 (upright on the pre-station track). The cabin tilts upright as it goes;
// at every point it rests on the surface beneath it. The linkage that tilts
// the cabin is not documented publicly; this is the simplest smooth motion.
export function descentPose(s){
 const u=smooth(s),tilt=Math.PI/2*(1-u)
 const x=geo.tiltTop+geo.overrun+(geo.landX-geo.tiltTop-geo.overrun)*u
 const c=Math.cos(tilt),sn=Math.sin(tilt)
 let y=-Infinity
 for(const [hx,hy] of hull){const px=x+hx*c-hy*sn,py=hx*sn+hy*c;y=Math.max(y,restLevel(px)-py)}
 return {x,y,tilt}
}
// Where on the descent the floor wheels first stand on the pre-station track.
geo.setDown=(()=>{for(let i=0;i<=2000;i++)if(descentPose(i/2000).y<=geo.lowY+1e-6)return i/2000;return 1})()
// Where a car is and how it is turned. tilt 0 is upright, PI/2 lying on its
// back (riders facing the sky).
export function carPose(c){
 const {liftX,top,lowY,runY,runEnd}=geo
 switch(c.sec){
  case 'track':return {x:c.x,y:lowY,tilt:0}
  case 'lift':return {x:liftX,y:lowY+c.d,tilt:0}
  case 'top':return {x:liftX+c.d,y:top,tilt:0}
  case 'drop':return path.pose(c.d)
  case 'right':{
   // Out past the tilt section onto the end drive tyres; the section drops;
   // then driven back down the incline onto the lower track.
   const t=geo.transfer,d=c.d,ov=geo.overrun
   if(d<t.out)return {x:runEnd+ov*smooth(d/t.out),y:runY,tilt:Math.PI/2}
   if(d<t.out+t.settle+t.lower)return {x:runEnd+ov,y:runY,tilt:Math.PI/2}
   return descentPose((d-t.out-t.settle-t.lower)/t.down)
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
  this.testsLeft=testCycles;this.testCycles=testCycles;this.tested=new Set();this.testSeats=new Map()
  this.frames=0;this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.stock={};this.proofPending=false;this.proving=null;this.wet=false;this.windClear=0
  this.closed=false;this.tech=null;this.power=true
  // Console state. A shift starts with the ride running.
  this.estop=false;this.lockout=false;this.tripped=false;this.parkEnable=true;this.mode='auto'
  this.rideOn=true;this.stationOn=true;this.alarm=false
  this.cycles=0;this.riders=0;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.entry=false;this.exit=false;this.gates={entry:0,exit:0};this.gateProof={entry:1,exit:1};this.incident=null;this.recovered=0;this.evacuated=0;this.relief=[]
  this.dispatchUntil=[-1,-1,-1];this.cradle=geo.lowY;this.cradleV=0;this.tilt=0;this.tiltUp=false
  this.pa=null;this.announcements=0;this.reassured=0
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
  this.traces=[];this.landing=null;this.tiltHomeTime=1;this.pickup=0
  this.pairs=brakeRun(geo)
  this.wear={lift:0,brakes:0,tyres:0,tilt:0,gates:0}
  this.gateWear={entry:0,exit:0};this.bankWear={pickup:0,reverse:0}
  this.lostFound=[];this.departures=[]
  // The group waiting outside each load position's entry gate.
  this.rows=[null,null,null]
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
 // A car is still rolling into a load position: the train is not yet in.
 // A returned train that a fault has left short: no car is pulling in and
 // maintenance is out or a fault is active. The operator then releases
 // the cars already in with RESTRAINT RELEASE instead of waiting.
 get heldUp(){return !this.arriving&&this.held.length<SLOTS&&this.held.some(c=>c.fresh)&&(!!this.tech||this.faults.some(f=>f.active&&f.id!=='wind'))}
 get arriving(){return this.cars.some(c=>c.mode==='return'&&c.target>=0)}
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
   drop:this.occupied('drop'),transfer:this.occupied('right'),tiltHome:this.tilt<=0&&this.tiltHomeTime>=.15&&!this.blocked('home'),
   returnCount:this.cars.filter(c=>c.mode==='return').length,
   entry:this.entry||this.gateProof.entry<.08||this.gateFault('entry'),exit:this.exit||this.gateProof.exit<.08||this.gateFault('exit'),wind:this.wind,windHold:this.windHold,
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
 // A group has walked down from the queue head and stands at gate k.
 rowReady(k){const r=this.rows[k];return !!r&&rowArrived(r)}
 // Harness latches open: the RESTRAINT RELEASE button, or the automatic
 // release once a returned train is stopped in all three positions.
 unlatch(c){
  for(const x of c.seats){x.locked=false;x.closed=false;x.checked=false;x.issue=null}
  c.releaseUntil=this.time+2.5;c.fresh=false
  if(this.incident?.car===c&&this.incident.awaitRelease)this.finishUnload()
  if(this.signal==='clear'||!this.held.some(o=>o.seats.some(x=>x.p&&!x.p.rode&&x.locked)))this.signal=null
 }

 get canReset(){return this.power&&this.tripped&&!this.estop&&!this.lockout&&this.parkEnable&&!this.crews.some(c=>c.stop)}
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
    if(!this.power||!this.alarm)return ok(false)
    for(const f of this.faults)if(f.ack==null)f.ack=this.time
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
    this.unlatch(c)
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
 trip(why){this.resetAfter=null;this.tripped=true;this.rideOn=false;this.stationOn=false;record(this,why,true);this.event('estop')}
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
  if(c.enable!==on){c.enable=on;if(!on&&c.signal==='clear')c.signal=null;record(this,(side?'UNLOAD':'LOAD')+' SIDE ENABLE '+(on?'HELD':'RELEASED'))}
  return true
 }
 // The player attendant walks to a seat (and checks it on arrival) or to the safe zone.
 attendTo(side,goal){this.crews[side].goal=goal;return true}
 trace(c,phase){
  const p=carPose(c)
  this.traces.push({vehicle:c.id+1,phase,t:this.time,x:p.x,y:p.y,v:c.v})
  if(this.traces.length>480)this.traces.shift()
 }
 dispatch(c){
  c.cycles=(c.cycles||0)+1;c.joint=0
  c.mass=1270+c.seats.reduce((w,x)=>w+(x.p?.kg||0),0)
  c.seatProof=c.seats.map(x=>!x.p&&x.locked&&x.closed&&x.checked)
  c.proof=c.seatProof.every(Boolean)
  if(this.proofPending&&!this.tech&&c.proof&&!this.proving){this.proving=c;record(this,'EMPTY PROOF VEH '+(c.id+1))}
  this.trace(c,'dispatch')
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
  this[kind]=!this[kind]
  // Platform gates open only once every car coming in has stopped.
  if(this[kind]&&this.arriving&&kind==='entry')noteConduct(this,'gateMoving','entry','attendant')
  if(this[kind]){this.autoPage(kind==='exit'?'exit':'welcome');this.signal=null;this.wear.gates++;this.gateWear[kind]++;this.gateProof[kind]=0}
  else this.maybeFault('gate',null,{gate:kind})
  record(this,(kind==='entry'?'ENTRY':'EXIT')+' GATE '+(this[kind]?'OPEN':'CLOSED'));this.event('gate')
  return true
 }

 // Announcements are communications, never electrical permissives.
 stow(p){
  if(!p.item||p.stored)return false
  let slot=0
  while(this.binItems.some(b=>b.slot===slot))slot++
  this.binItems.push({item:p.item,id:p.id,slot})
  p.stored=true
  return true
 }
 announce(key){
  if(!['welcome','items','bars','wait','exit','close'].includes(key))return false
  this.announcements++
  this.pa={key,at:this.time,until:this.time+7}
  this.event('pa:'+key)
  if(key==='items'||key==='bars'){
   for(const c of this.held)for(const x of c.seats){
    const p=x.p
    if(!p||p.rode||p.refusal||x.checked||p.cooperation<.36)continue
    p.response={key,at:this.time+2.1+1.7*(1-p.cooperation)}
   }
  }
  if(key==='wait'){
   for(const c of this.cars)if(c.waiting>10||this.tech||this.weatherHold){
    for(const x of c.seats)if(x.p){
     if(!x.p.reassuredUntil||x.p.reassuredUntil<this.time)this.reassured++
     x.p.reassuredUntil=this.time+45
    }
   }
  }
  return true
 }
 autoPage(key){
  if(this.role!=='operator'&&(!this.pa||this.time>this.pa.until))this.announce(key)
 }
 // Incidents belong to people, never to a PLC seat switch.
 requestHelp(c,i,reason){
  if(this.incident)return
  const x=c.seats[i]
  x.checked=false;x.issue=reason
  this.incident={car:c,seat:i,reason,at:this.time}
  this.signal=null
  this.handSignal('stop',seatSide(i))
  this.enableHold(seatSide(i),false)
  feed(this,'Vehicle '+(c.id+1)+' seat '+(i+1)+' · '+reason)
 }
 resolveGuest(action){
  const m=this.incident
  if(!m||m.car.mode!=='held')return false
  const x=m.car.seats[m.seat],p=x.p
  if(!p||m.awaitRelease)return false
  if(action==='assist'){
   if(p.noFit||p.leaveRide){feed(this,'The guest needs to leave this car. Request a release.');return false}
   p.obstruction=false;p.refusal=false
   x.fit=1;x.checked=false;x.issue='Recheck after assistance'
   this.incident=null;this.signal=null
   feed(this,'Guest ready for a fresh restraint check.')
  }else if(action==='unload'){
   m.awaitRelease=true
   // No radio between the platform and the booth: the operator sees the
   // attendant standing at the car and the stop signal still up.
   feed(this,'Waiting for the operator to release position '+(m.car.slot+1)+' so the guest can leave.')
   if(!x.locked)this.finishUnload()
  }else return false
  return true
 }
 finishUnload(){
  const m=this.incident,x=m.car.seats[m.seat]
  x.p.rode=true;x.p.withdrew=true;x.leave=0
  this.riderStats.removed++;this.incident=null;this.signal=null
  feed(this,'Guest leaving via the exit. Recheck this car.')
 }
 guestStep(h){
  const m=this.incident
  if(m&&this.weatherHold)this.incident=null
  else if(m){
   if(m.car.mode!=='held'||!m.car.seats[m.seat].p)this.incident=null
   else if(!m.awaitRelease&&(this.role!=='attendant'||seatSide(m.seat)===1)&&this.time-m.at>3){
    const p=m.car.seats[m.seat].p
    this.resolveGuest(p.noFit||p.leaveRide?'unload':'assist')
   }
  }
  for(const c of this.cars){
   const waiting=c.mode!=='held'&&c.v<.005&&c.seats.some(x=>x.p)
   c.waiting=waiting?(c.waiting||0)+h:0
   if(c.waiting>45&&!c.advised){c.advised=true;this.autoPage('wait');radio(this,'Lead','Vehicle '+(c.id+1)+' held. Check in with the riders.')}
   if(c.waiting>150&&!c.supervised){c.supervised=true;radio(this,'Lead','Supervisor attending vehicle '+(c.id+1)+'.')}
   if(!waiting){c.advised=false;c.supervised=false}
   if(c.mode!=='held'||this.incident)continue
   for(const [i,x] of c.seats.entries()){
    const p=x.p
    if(!p||p.rode||!x.checked||!p.latePhone||this.signal!=='clear')continue
    p.latePhone=false;p.item='phone';p.stored=false
    this.requestHelp(c,i,'Phone out after all clear')
   }
  }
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
  if(!x.p){const was=x.locked&&x.bar>.97;x.bar=1;x.locked=true;x.closed=!this.faults.some(f=>f.active&&f.id==='prox'&&f.car===c.id&&f.seat===i);x.checked=true;return was?'Empty seat, harness down and locked':'Empty seat, harness pulled down and locked'}
  if(x.sit<1||x.p.rode)return null
  if(!x.locked)return 'Harness is not locked yet'
  if(this.incident?.car===c&&this.incident.seat===i)return this.incident.reason
  const reason=x.p.noFit?'Restraint cannot reach the closed switch':x.p.leaveRide?'Guest asks to exit':x.p.refusal?'Guest refuses to stow article':x.p.obstruction?'Clothing caught under restraint':null
  if(reason){this.requestHelp(c,i,reason);return reason}
  // A harness pushed down a click is a routine part of the check, not an
  // issue: it does not call for a closed fist. A loose article is.
  let found='',issue=''
  if(x.bar<.97){x.bar=1;x.closed=true;found='Harness pushed down to the last click'}
  if(this.stow(x.p)){issue=x.p.item+' to the bin';found=(found?found+'; ':'')+issue}
  x.wear=(x.wear||0)+1
  if(this.faults.some(f=>f.active&&f.id==='prox'&&f.car===c.id&&f.seat===i))x.closed=false
  x.checked=true
  if(issue)x.issue=issue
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
 get proofRun(){return this.proofPending&&!this.tech&&this.held.length>0&&this.held.every(c=>!c.seats.some(x=>x.p))}
 get emptyRun(){return this.clearing||this.testing||this.proofRun}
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

 blocked(id){return this.faults.some(f=>f.id===id&&f.active)}
 gateFault(side){return this.faults.some(f=>f.id==='gate'&&f.active&&(!f.gate||f.gate===side))}
 maybeFault(id,c,details={}){
  const factor=this.gateWear[details.gate]??this.bankWear[details.bank]??this.wear[jobs[id][2]]??0
  if(this.faultRate&&Math.random()<Math.min(.08,this.faultRate*(.0012+factor*.000035)*(this.wet?1.6:1)))
   this.raise(id,{car:c?.id,...details})
 }
 // ---- Faults.
 raise(id,extra={}){
  if(this.faults.some(f=>f.id===id&&f.active))return
  const f={id,active:true,at:this.time,resettable:false,...extra}
  this.faults.push(f)
  f.text=id==='wind'?'Wind over the limit. The lift holds.':jobs[id][0]+(extra.car!=null?' · vehicle '+(extra.car+1):'')+(extra.seat!=null?' seat '+(extra.seat+1):'')
  if(f.gate)f.text+=' · '+f.gate
  if(f.bank)f.text+=' · '+f.bank
  // An interrupted test cannot certify a subsequent repair.
  if(jobs[id])this.proving=null
  if(id==='prox'&&this.cars[extra.car])this.cars[extra.car].seats[extra.seat].closed=false
  this.alarm=true
  record(this,'FAULT '+id.toUpperCase(),true);this.event('alarm')
  this.callTech()
 }
 // Maintenance works one fault at a time, oldest first, a stuck car before all else.
 callTech(){return schedule(this)}
 repair(id){return repair(this,id)}
 // Fictional supervisor outcome after a prolonged hold. Retain the
 // disabled car and contact states until service or restart.
 clearStranded(){
  if(!this.tripped)return false
  const c=this.cars.find(c=>c.supervised&&c.waiting>=180)
  if(!c)return false
  for(const x of c.seats)if(x.p){
   this.evacuated++
   this.binItems=this.binItems.filter(b=>b.id!==x.p.id)
   x.p=null;x.sit=x.leave=0;x.checked=false
  }
  c.loaded=false;c.supervised=false
  radio(this,'Lead','Simulated evacuation complete. Vehicle '+(c.id+1)+' remains stopped.')
  return true
 }
 repeatSignal(side){
  const a=this.crews[side]
  if(!a||!a.signal||a.signal==='stop'||!a.enable||!this.inZone(side))return false
  a.signal=null;a.wait=0;a.task='check';a.until=this.time+.9+side*.18
  this.repeats++
  feed(this,'The operator asks the '+(side?'unload':'load')+' side to give the signal again.',{who:'Booth',heard:false})
  return true
 }
 handover(){
  const note=Array.from(this.faults.filter(f=>f.active),f=>f.id).join(', ')||'No active defects'
  const report=note+' · '+this.cars.filter(c=>c.seats.some(x=>x.p)).length+' occupied vehicles'+(this.proofPending?' · proof due':'')
  this.relief.push({time:this.time,report})
  feed(this,'Handover to the relief operator: '+report,{who:'Booth'})
 }
 // A game-only control power interruption leaves drive requests dropped out.
 setPower(on){
  if(this.power===on)return
  this.power=on
  if(!on)this.trip('CONTROL POWER LOST')
  else record(this,'CONTROL POWER RESTORED')
 }
 // ---- Simulation.
 tick(dt){
  const h=1/60
  this.acc=(this.acc||0)+dt
  while(this.acc+1e-10>=h){this.acc-=h;this.step(h)}
 }
 step(h){
  if(this.frames++%6===0)this.updateDay?.()
  this.time+=h
  this.wet=this.weather==='rain'||!!this.weatherHold
  this.wind=(this.sharedWind??9)+(this.weather==='gusts'?5.4*Math.sin(.17*this.time)+2.1:0)
  if(this.wind>34){
   this.windClear=0
   if(!this.windHold){this.windHold=true;this.raise('wind')}
  }else if(this.windHold){
   this.windClear=this.wind<31?this.windClear+h:0
   if(this.windClear>=20){
    this.windHold=false
    const f=this.faults.find(f=>f.id==='wind'&&f.active)
    if(f){f.active=false;f.cleared=this.time}
   }
  }
  serviceStep(this)
  for(const k of ['entry','exit']){
   if(!this[k]&&this.gates[k]===1&&crossing(this.cars,k))continue
   this.gates[k]=Math.max(0,Math.min(1,this.gates[k]+(this[k]?1:-1)*h/.7))
   this.gateProof[k]=this.gates[k]>0?0:this.gateProof[k]+h
  }
  this.tiltHomeTime=this.tilt>0?0:this.tiltHomeTime+h
  for(const pad of this.pairs){
   pad.heat*=1-h/(this.wet?65:115)
   pad.contact=0
  }
  this.moveCars(h)
  for(const c of this.cars){
   const delta=(c.v-(c.lastV||0))/h
   c.acceleration=(c.acceleration||0)*.75+Math.max(-14,Math.min(14,delta))*.25
   c.lastV=c.v
   c.loadG=1
   if(c.sec==='drop'){
    const index=Math.floor(c.d/2.8)
    if(index!==c.joint){c.joint=index;this.event('joint')}
    const theta=carPose(c).tilt
    const rate=(theta-(c.angle||0))/h
    c.loadG=Math.min(7,Math.sin(theta)+Math.max(0,rate)*c.v/g)
    c.angle=theta
    c.rolling=(c.rolling||0)+h*c.v
   }else{
    c.angle=0
    if(c.sec==='lift')c.loadG=1+c.acceleration/g
    if(c.sec==='right'&&!this.tilt)c.rolling=(c.rolling||0)+h*c.v*(c.d<geo.transfer.out?1:-1)
   }
  }
  this.stationStep(h)
  this.guestStep(h)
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
    c.d+=drive(c,L-c.d,h,6,3,2)
    if(c.d>=L&&free('top')){this.trace(c,'summit');this.event('summit');c.sec='top';c.d=0;c.v=0;c.hold=0}
   }else if(sec==='top'){
    const L=geo.dropX-geo.liftX
    if(c.d<L){
     c.d+=drive(c,L-c.d,h,.65,.5)
     if(c.d>=L){c.v=0;this.trace(c,'hang');this.event('latch')}
    }
    else{
     c.v=0;c.hold+=h
     // The hang over the drop track varies so riders cannot count it down.
     c.holdFor??=2+Math.random()*3
     if(c.hold>=c.holdFor&&free('drop')&&free('right')&&this.tilt<=0&&this.tiltHomeTime>=.15&&this.rideRun&&!this.windHold&&!this.blocked('home')){
      this.trace(c,'release');c.mass??=1270;c.released=this.time;c.stopX=null;c.pickup=false
      c.sec='drop';c.d=0;c.v=0;c.holdFor=null;c.peak=0;c.braking=false;this.event('release')}
    }
   }else if(sec==='drop'){
    const runX=geo.runStart+c.d-(geo.fall+geo.curve)
    if(runX<geo.brakeFrom){
     const before=c.d
     path.coast(c,h)
     if(before<geo.fall&&c.d>=geo.fall)this.trace(c,'pullout')
     if(before<geo.level&&c.d>=geo.level)this.trace(c,'level')
    }else if(!c.pickup){
     if(!c.braking){
      this.trace(c,'brake');this.event('brake');c.braking=true
      this.wear.brakes+=c.mass/1500
      // A short stop is an excess clamping force in this model.
      // Crossing the pickup sensor is a result, never the brake target.
      const short=this.forceShort||Math.random()<this.faultRate*(.02+this.wear.brakes*.00001)
      this.forceShort=false
      c.clamp=short?1.064:1
      c.brakeWork=0
     }
     const x=slow(c,this.pairs,runX,h,this.wet)
     if(!c.v){
      c.pickup=true;c.stopX=x;this.trace(c,'braked');this.event('padsOff')
      if(x<geo.stopAt){
       c.stuck=true;this.raise('short',{car:c.id})
      }else this.trace(c,'pickup')
     }
    }else if(c.recovering&&c.stuck&&this.rideRun){
     c.v=.25;c.d+=h*c.v
     if(runX+h*c.v>=geo.stopAt){c.stuck=false;c.v=0;this.trace(c,'pickup')}
    }else if(!c.stuck&&this.rideRun&&!this.blocked('tyre')){
     if(!c.rolled){
      c.rolled=true
      if(this.testsLeft>0&&c.proof&&!this.tested.has(c.id)){
       this.testSeats.set(c.id,c.seatProof.slice());this.tested.add(c.id);this.testsLeft--
       feed(this,this.testsLeft?'Test cycle complete, car '+(c.id+1)+'. '+this.testsLeft+' to go.':'Test cycles complete. The ride is open.')
      }
      this.wear.tyres++;this.bankWear.pickup++;this.maybeFault('tyre',c,{bank:'pickup'})
     }
     if(this.blocked('tyre'))c.v=0
     else c.d+=drive(c,geo.dropLength-c.d,h,.95,this.wet?.55:.85)
    }else c.v=0
    c.peak=Math.max(c.peak||0,c.v)
    if(c.d>=geo.dropLength&&free('right')){
     this.trace(c,'overrun');c.sec='right';c.d=0;c.v=0;c.rolled=false
    }
   }else if(sec==='right'){
    // Out onto the end tyres, then the section lowers; the descent waits
    // until the landing on the pre-station track is clear of the last
    // waiting car.
    const t=geo.transfer,lowerAt=t.out+t.settle,downAt=lowerAt+t.lower
    const last=this.cars.filter(o=>o.sec==='track').reduce((m,o)=>Math.max(m,o.x),-99)
    const before=c.d
    if(this.blocked('tilt')||this.blocked('tyre')){c.v=0;continue}
    if(c.d<downAt)c.d=Math.min(downAt,c.d+h)
    else if(last<geo.landX-geo.pitch)c.d=Math.min(t.total,c.d+h)
    if(before<lowerAt&&c.d>=lowerAt){this.trace(c,'tilt');this.event('tilt');this.maybeFault('tilt',c)}
    if(before===downAt&&c.d>before){this.trace(c,'reverse');this.event('reverse');this.bankWear.reverse++;this.maybeFault('tyre',c,{bank:'reverse'})}
    const setDown=downAt+geo.setDown*t.down
    if(before<setDown&&c.d>=setDown){this.trace(c,'setDown');this.event('setDown')}
    const p=carPose(c),prev=carPose({sec:'right',d:before})
    c.v=Math.hypot(p.x-prev.x,p.y-prev.y)/h
    this.tilt=c.d>lowerAt?Math.min(1,(c.d-lowerAt)/t.lower):0
    if(c.d>=t.total){c.sec='track';c.x=geo.landX;c.v=0;c.mode='return';c.slot=-1;this.landing=c;this.trace(c,'land');this.event('land');this.wear.tilt++}
   }
  }
  // The empty tilt section swings back up to close the runout.
  if(this.landing&&this.landing.x+geo.carDepth+.1<=geo.landX){
   this.trace(this.landing,'clear');this.tiltUp=true;this.landing=null
  }
  if(this.tiltUp&&this.rideRun&&!this.blocked('tilt')){
   this.tilt=Math.max(0,this.tilt-h/5)
   if(this.tilt<=0){this.tiltUp=false;this.maybeFault('home')}
  }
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
    c.mode='held';c.slot=c.target;record(this,'CAR '+(c.id+1)+' IN POSITION '+(c.slot+1));this.trace(c,'station');this.event('arrive');c.fresh=true;c.arrivedAt=this.time
    if(this.proving===c){
     this.proving=null;this.proofPending=!!this.tech
     record(this,'PROOF RETURN VEH '+(c.id+1));radio(this,'Maint','Empty car returned. Proof run complete.')
    }
   }
   // At the foot of the tower: the lift takes it when the previous car has
   // completed its descent and nothing is in the lift or at the top.
   if(c.mode==='go'&&i===0&&this.rideRun&&Math.abs(c.x-geo.liftX)<.01&&this.cradle===geo.lowY&&!this.occupied('lift')&&!this.occupied('top')&&!this.descending()&&!this.windHold){
    // Pace pickup at the base instead of holding the next cabin over
    // the drop for the entire tyre and return cycle. Estimated timing.
    if(this.cars.some(o=>o.sec==='drop'||o.sec==='right'&&o.d<geo.transfer.out+geo.transfer.settle))return
    if(!c.docked){c.docked=true;this.trace(c,'docked');this.wear.lift++;this.maybeFault('lift',c)}
    if(this.blocked('lift')||this.blocked('short'))return
    this.pickup+=h
    if(this.pickup>=.6){
     this.pickup=0;c.docked=false;c.sec='lift';c.d=0;c.v=0;this.trace(c,'hoist');this.event('hoist')
    }
   }
  })
 }
 // ---- Station: guests out, guests in.
 stationStep(h){
  if(this.departures.length)walkAway(this,h)
  const held=this.held
  // Returned harnesses stay locked until the whole train of three is
  // stopped in the station, then all twelve release together.
  const st=this.stationCars
  if(this.stationRun&&[0,1,2].every(k=>st[k]&&st[k].mode==='held'&&st[k].v===0)&&st.some(c=>c.fresh)){
   for(const c of st)if(c.fresh)this.unlatch(c)
   record(this,'RESTRAINTS AUTO RELEASE');this.event('unlatch')
  }
  for(const c of held){
   const open=this.releasing(c)
   for(const x of c.seats){
    // Released harnesses swing up.
    if(!x.locked&&(open||!x.p||x.p.rode))x.bar=Math.max(0,x.bar-h/1.2)
    if(!x.p)continue
    // In a weather hold, guests in a released car get off.
    const p=x.p
    if(p.response&&this.time>=p.response.at&&x.sit>=.72){
     if(!p.rode&&!x.checked&&!p.refusal&&!p.noFit&&!p.obstruction){
      if(p.response.key==='items'&&this.stow(p))feed(this,'Guest hands over '+p.item+' after the announcement.')
      if(p.response.key==='bars'&&x.fit<1)x.fit=1
     }
     p.response=null
    }
    if(!x.p.rode&&this.weatherHold&&!x.locked&&x.sit>=1)x.p.rode=true
    if(x.p.rode&&!x.locked){
     const i=c.seats.indexOf(x)
     if(x.bar<.05)leave(this,c,x,i,h,c.x+station.aisle,seatZ(i),station.fence)
    }else if(!x.p.rode){
     if(this.time<x.boardAt)continue
     // Walk from the entry gate to the seat, climb in, pull the harness down.
     if(x.sit<1)enter(this,c,x,c.seats.indexOf(x),h)
     if(x.sit>=1&&!open&&x.bar<x.fit){
      const tooth=Math.floor(x.bar*9)
      x.bar=Math.min(x.fit,x.bar+h/(1.4+x.p.fear))
      if(Math.floor(x.bar*9)>tooth)this.event('ratchet')
      // The ratchet catches from the first click; the switch reads closed only at the last.
      if(x.bar>.45&&!x.locked){x.locked=true}
      x.closed=x.locked&&x.bar>.97&&!this.faults.some(f=>f.active&&f.id==='prox'&&f.car===c.id&&c.seats[f.seat]===x)
      if(x.locked&&x.bar>=x.fit&&x.fit>.97&&this.faultRate&&!this.faults.some(f=>f.id==='prox'&&f.active)&&Math.random()<(.01+.00012*(x.wear||0))*this.faultRate){x.closed=false;this.raise('prox',{car:c.id,seat:c.seats.indexOf(x)})}
     }
    }
   }
  }
  // Grouping: the grouper sends the next group from the queue head to a
  // load position's entry gate, where it waits behind the closed gate for
  // its car. An empty car's gate is filled before one whose car is loading.
  const gateAt=k=>geo.slots[k]+station.aisle
  if(this.line&&!this.closed&&!this.weatherHold&&!this.testsLeft){
   const open=k=>{const c=this.stationCars[k];return c&&!c.loaded&&!c.seats.some(x=>x.p||x.locked)?1:0}
   for(const k of [0,1,2].sort((a,b)=>open(b)-open(a))){
    if(this.rows[k])continue
    let n=Math.min(this.group,SEATS)
    // Leave the last place free when it would split a small family.
    const q=this.line.people
    if(!this.closing&&n===4&&q.length>=5&&!this.line.fastQuota(n)&&q[3].party===q[4].party&&q[2].party!==q[3].party)n=3
    if(!this.line.ready(n))break
    const guests=this.line.take(n)
    this.rows[k]={at:this.time,guests:guests.map((p,j)=>({p,r:toRow(this,p,gateAt(k),j,station.fence)}))}
   }
  }
  for(const r of this.rows)if(r)rowWalk(r,h)
  // Boarding: each empty car in position takes the group at its own gate.
  if(!this.marker&&!this.exit&&!this.gates.exit&&!held.some(c=>c.seats.some(x=>x.p?.rode))&&this.entry&&this.gates.entry===1&&this.line&&!this.closed&&!this.weatherHold&&!this.testsLeft&&!this.proofPending&&!this.tech){
   this.stationCars.forEach((c,k)=>{
    if(!c||c.loaded||c.seats.some(x=>x.p||x.locked)||this.releasing(c)||!this.rowReady(k))return
    const row=this.rows[k]
    this.rows[k]=null
    row.guests.forEach(({p,r:walked},i)=>{
     const x=c.seats[i];x.p=p;x.sit=0;x.bar=0;x.checked=false;x.issue=null
     // Some guests stop pulling the harness a click or two short.
     x.fit=Math.random()<.25?.86+Math.random()*.08:1
     const complex=this.incidents!==false&&(this.issueRate??1)>0
     const chance=complex?Math.random()/(this.issueRate||1):2
     p.noFit=chance<.009;p.oversize=p.noFit||p.kg>96
     p.obstruction=chance>=.009&&chance<.018
     p.leaveRide=chance>=.018&&chance<.025
     p.latePhone=chance>=.025&&chance<.034
     if(p.noFit||p.obstruction)x.fit=.8
     x.boardAt=this.time+i*.14+(p.assistance?.45:0)
     p.rode=false;p.stored=false;p.boardedAt=this.time
     this.stats.served++;this.stats.wait+=Math.max(0,this.line.clock-p.joined)
     if(Math.random()<.22*(this.issueRate??1))p.item=items[Math.floor(Math.random()*items.length)]
     p.refusal=!!p.item&&complex&&p.cooperation<.05
     if(p.item)p.latePhone=false
     if(!this.marker&&Math.random()<.05*(this.issueRate??1)){p.heightIn=demonDrop.minHeight-2+Math.floor(Math.random()*4);this.marker={p,car:c,seat:i,at:null};feed(this,'Guest at the '+demonDrop.minHeight+' in marker.',{who:'Guest',heard:true})}
     const end=walked.at(walked.length)
     approach(this,x,c.x+station.aisle,seatZ(i),station.fence,[end.x,end.z],[0,1,2].map(gateAt))
    })
    c.loaded=true
   })
  }
  for(const c of held)if(!c.seats.some(x=>x.p))c.loaded=false
  this.boarding=held.some(c=>c.seats.some(x=>x.p&&!x.p.rode&&x.sit<1))
 }
 // The player's attendant walks where sent and checks the seat on arrival.
 playerCrew(h){
  const crew=this.crews[0],goal=crew.goal
  if(!goal){crew.walking=false;return}
  if(goal==='zone'){crew.seat=crew.slot=-1;if(this.walkCrew(0,zonePoint(0),h)){crew.goal=null;crew.heading=Math.PI/2}return}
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
  if(!m||m.at===null)return false
  if(choice==='measure'){m.measured=true;feed(this,'Second measurement · '+m.p.heightIn+' inches');return true}
  const x=m.car.seats[m.seat],short=m.p.heightIn<demonDrop.minHeight
  const refuse=choice?choice==='refuse':short
  if(refuse){
   if(x.p===m.p){if(x.inbound)returnToMidway(this,x);x.p=null;x.sit=0;x.bar=0;x.inbound=null}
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
  const empty=held.filter(c=>!c.seats.some(x=>x.p)&&!c.seats.some(x=>x.locked)&&!this.releasing(c))
  // Groups for the empty cars: at the gate, or on the way down from the queue.
  const ks=empty.map(c=>this.stationCars.indexOf(c))
  const canFill=!!this.line&&this.line.ready(Math.min(this.group,SEATS))&&!this.closed&&!this.weatherHold&&!this.testsLeft
  const coming=k=>!!this.rows[k]&&!this.rowReady(k)||!this.rows[k]&&canFill
  const atGate=ks.filter(k=>this.rowReady(k))
  // Open once every empty car has its group at the gate, or as many as the
  // line can give.
  const groupFor=atGate.length>0&&(atGate.length===ks.length||!ks.some(coming))
  // No checks while a group is at, or walking to, an empty car's gate and
  // could board it.
  const canBoard=!this.closed&&!this.weatherHold&&!this.testsLeft&&!this.proofPending&&!this.tech
  const seated=(toSend.length||this.emptyRun)&&!back.length&&toSend.every(c=>c.seats.every(x=>!x.p||x.sit>=1&&x.locked&&x.bar>=x.fit))&&!this.boarding&&!this.entry&&!this.exit&&!held.some(c=>this.releasing(c))&&!(canBoard&&ks.some(k=>this.rows[k]))
  for(const side of [0,1]){
   const crew=this.crews[side]
   crew.wait=Math.max(0,crew.wait-h)
   if(side===0&&this.role==='attendant'){this.playerCrew(h);continue}
   if(this.incident&&seatSide(this.incident.seat)===side&&!this.weatherHold){
    crew.task='';crew.walking=false;continue
   }
   if(side===0&&this.marker?.at!=null&&this.time-this.marker.at>2.5)this.decideHeight()
   const gate=k=>{this.gate(k);crew.wait=.8+Math.random()*.6}
   if(!crew.wait&&crew.task!=='check'){
    // The unload side opens its gates while released riders get off; the
    // load side opens its gates while an open car waits for a group.
    if(side===1){
     const leaving=back.some(c=>c.seats.some(x=>x.p?.rode&&!x.locked))
     if(leaving&&!this.exit&&!this.arriving){gate('exit');continue}
     if(!back.length&&this.exit){gate('exit');continue}
    }else{
     if(!back.length&&!this.exit&&!this.entry&&groupFor&&!this.arriving&&!this.closed&&!this.weatherHold&&!this.testsLeft&&!this.proofPending&&!this.tech){gate('entry');continue}
     if(!this.entry&&this.boarding){gate('entry');continue}
     if(this.entry&&(back.length||this.arriving||!atGate.length&&!ks.some(coming)||this.weatherHold||this.proofPending||this.tech)&&!this.boarding&&!this.marker){gate('entry');continue}
    }
   }
   const seats=sideSeats[side]
   if(seated&&!this.incident&&!this.weatherHold&&crew.signal!=='clear'){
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
      crew.until=this.time+(this.stationCars[k].seats[i].p?1.75:.78)+.32*Math.random()+side*.14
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
   if(!this.power)return
   if(this.alarm)return act('ack')
   // In the attendant/visitor roles the simulated operator waits for
   // every maintained stop to clear before acknowledging a restart.
   if(this.canReset&&(!this.tech||this.tech.phase==='Verify')){
    if(this.resetAfter==null){
     this.resetAfter=this.time+5
     feed(this,'All stops released. The operator looks over the platform before the restart.',{who:'Booth'})
    }else if(this.time>=this.resetAfter){this.resetAfter=null;return act('reset')}
    return
   }
   this.resetAfter=null
   if(this.incident?.awaitRelease&&this.run)return act('release',this.incident.car.slot)
   if(!this.run)return
   if(!this.rideOn)return act('rideStart')
   if(!this.stationOn)return act('stationStart')
   const pos=c=>this.stationCars.indexOf(c)
   // Returned riders: the harnesses release on their own once all three
   // cars are in. A car still locked after that is released by hand.
   const locked=back.find(c=>(!c.fresh||this.heldUp&&this.time-c.arrivedAt>6)&&c.seats.some(x=>x.locked&&x.p?.rode))
   if(locked)return act('release',pos(locked))
   if(back.length)return
   // In a weather hold a loaded car does not leave: release it and the riders come off.
   if(this.weatherHold){const c=toSend.find(c=>c.seats.some(x=>x.locked));if(c)return act('release',pos(c));return}
   // An empty car left locked from the last round opens for the next group.
   const stale=held.find(c=>!c.seats.some(x=>x.p)&&c.seats.some(x=>x.locked))
   if(stale&&!toSend.length&&this.rowReady(pos(stale))&&!this.closed&&!this.testsLeft&&!this.proofPending)return act('release',pos(stale))
   // On the all clear, send each car front first.
   if(this.signal==='clear'&&!this.incident&&this.time-this.signalAt>.55&&(toSend.length||this.emptyRun)){
    const k=[0,1,2].find(k=>this.stationCars[k])
    if(k!=null&&this.canDispatch(k)){this.aiWait=1.1;return act('dispatch',k)}
   }
  }
 }
}
