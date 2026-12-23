// El Toro by hand: what the blue and yellow buttons of the control desk do in
// MANUAL MODE with the ride stopped. DOM-free; mixed into the ride like
// platform.js.
//
// A FORWARD or REVERSE button turns that stretch's drive tires as long as it
// is held and opens the brakes there; the switch at a stopping place stops the
// train on it, and the button has to be let go and pressed again to go on.
// TRAIN PARK and STATION AUTO ADVANCE run to the place by themselves. Whatever
// was moved by hand is unknown to the block logic until the key has been on
// BLOCK RESET. The legends come from the photograph as far as they can be
// read; how the functions work together is an estimate (REALISM.md).
import {carS,marks,tires,speeds,catchHome,CARS,CAR} from './track.js'
const apart=CARS*CAR+.75                 // between the middles of two trains
const jogs={waitFwd:['wait',1],stationFwd:['station',1],entFwd:['turn',1],waitRev:['wait',-1],stationRev:['station',-1],entRev:['turn',-1]}
const names={brake2:'BRAKE AREA 2 OPEN',waitBrake:'WAITING BRAKE OPEN',stationBrake:'STATION BRAKE OPEN',catchHome:'CATCH CAR HOME',waitFwd:'WAITING BRAKE FORWARD',stationFwd:'STATION FORWARD',entFwd:'LIFT ENTRANCE FORWARD',park:'LIFT ENTRANCE TRAIN PARK',waitRev:'WAITING BRAKE REVERSE',stationRev:'STATION REVERSE',entRev:'LIFT ENTRANCE REVERSE',auto:'STATION AUTO ADVANCE',slack:'CABLE SLACK RESET',down1:'BRAKE AREA 1 BRAKES DOWN',boost:'SPEED BOOST'}
const still=['station','waitHold','brakeHold','stopped']
const on=(t,set)=>tires.some(q=>(q.set===set||set==='turn'&&q.set==='foot')&&carS(t.s).some(c=>Math.abs(c-q.s)<1.3))
const near=(t,m)=>Math.abs(t.s-m)<.12
export const manualMethods={
 get manualBlock(){return !this.desk.power?'CONTROL POWER OFF':this.stopBlock||(this.desk.mode!=='man'?'NOT IN MANUAL MODE':this.run?'RIDE STILL RUNNING':null)},
 // A button of the desk's manual field pressed or let go.
 manual(id,down=true){
  const k=id.replace('m:','')
  if(!(k in names))return false
  if(!down){delete this.jog[k];return true}
  this.touched={id,at:this.time};this.event('button')
  const why=this.manualBlock;if(why)return this.refuse(names[k]+' · '+why)
  if((k==='stationFwd'||k==='stationRev'||k==='auto')&&(!this.locked||!this.gatesShut||this.desk.gates==='open'))return this.refuse(names[k]+' · '+(!this.locked?'HARNESSES RELEASED':'ENTRANCE GATES OPEN'))
  if(k==='slack'){const f=this.fault('cable');if(!f)return false;if(f.needsTech)return this.refuse('CABLE SLACK STILL SENSED');return this.acknowledge()}
  if(k==='park'||k==='auto'){this.jog[k]=!this.jog[k];if(!this.jog[k])delete this.jog[k];this.record(names[k]+(this.jog[k]?'':' OFF'));return true}
  this.jog[k]=true;for(const t of this.trains)t.atMark=null
  if(k!=='boost')this.record(names[k]);return true
 },
 // The train a move is for, and where it has to stop.
 jogStep(t,dt){
  if(this.manualBlock||!still.includes(t.phase)){if(Object.keys(this.jog).length&&this.manualBlock)this.jog={};return false}
  let v=0,to=null
  for(const [k,[set,dir]] of Object.entries(jogs))if(this.jog[k]&&on(t,set))v=dir*(this.jog.boost&&dir>0?1.2:speeds.jog)
  if(this.jog.park&&t.s>marks.station+.2&&t.s<marks.entrance){v=1.2;to=marks.entrance}
  if(this.jog.auto&&t.s>=marks.wait-.2&&t.s<marks.station){v=1.2;to=marks.station}
  // Brakes let go on the slope behind the station: it rolls by itself.
  if(!v&&this.jog.brake2&&t.s<marks.wait-3)v=.6
  if(!v)return false
  const by=v>0?1:-1,stops=[marks.brake,marks.wait,marks.station,marks.entrance]
  if(t.atMark!=null&&t.atMark===Object.keys(this.jog).join()){t.v=0;return true}
  // Never up to another train, back over the brakes or on to the catch car.
  for(const o of this.trains)if(o!==t&&(o.s-t.s)*by>0&&Math.abs(o.s-t.s)<apart+Math.abs(v*dt)){t.v=0;return true}
  if(v<0&&t.s<=marks.brake||v>0&&t.s>=marks.entrance){t.v=0;return true}
  if(t.phase!=='stopped'){if(t===this.stationTrain){this.verified=false;t.unlocked=false}t.phase='stopped'}
  t.resume=null;this.unknown=true
  t.v+=Math.max(-.9*dt,Math.min(.9*dt,v-t.v))
  const s1=t.s+t.v*dt,m=stops.find(m=>(m-t.s)*by>1e-6&&(m-s1)*by<=0)
  if(m!=null){t.s=m;t.v=0;t.atMark=Object.keys(this.jog).join();if(to===m){delete this.jog.park;delete this.jog.auto}this.record('TRAIN IN POSITION · '+(m===marks.station?'STATION':m===marks.wait?'WAITING BRAKE':m===marks.entrance?'LIFT ENTRANCE':'BRAKE AREA 2'));this.event('brakeClose')}
  else t.s=s1
  return true
 },
 jogging(t){return !!t&&!this.manualBlock&&Object.keys(this.jog).length>0&&Math.abs(t.v)>.02},
 // The catch car sent down by hand.
 jogCatch(c,dt){
  if(this.manualBlock||!this.jog.catchHome||c.state!=='back')return false
  c.v=-1.2;c.s=Math.max(catchHome,c.s+c.v*dt);if(c.s<=catchHome+.02){c.s=catchHome;c.v=0;c.state='home';this.event('catchHome')}
  return true
 },
 // BLOCK RESET: every train that was moved by hand takes the block it is in.
 blockReset(){
  if(!this.unknown)return
  for(const t of this.trains){
   if(t.phase!=='stopped'||t.resume)continue
   t.atMark=null;t.v=0
   if(near(t,marks.station)){t.phase='station';t.s=marks.station;this.locked=true;this.verified=false;t.unlocked=false;this.parkedAt=this.time}
   else if(near(t,marks.wait)){t.phase='waitHold';t.s=marks.wait}
   else if(t.s<marks.wait){t.phase='brakeHold';t.heldAt=this.time}
   else t.resume=t.s<marks.station?'advance':'entrance'
  }
  this.unknown=false;this.record('BLOCK RESET')
 },
 get manualLamps(){const o={};if(!this.manualBlock)for(const k of Object.keys(this.jog))o[k]='on';return o}
}
