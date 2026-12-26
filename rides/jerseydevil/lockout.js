// The LOCKOUT on Jersey Devil Coaster's panel, worked as on Iron Menace and
// Hydra (the player): the rotary switch is turned OFF, a hasp goes through its
// handle, the operator closes a padlock of their own on it and keeps the key.
// Hasp and padlocks hang on a holder in the booth. DOM-free; the hands' work
// is engine/lockout.js. The handle stands upright at ON and turns a quarter to
// the left for OFF, as the marks round it in the picture of the panel have it.
//
// In an evacuation nobody lets a bar go before the operator's lock is on: that
// it is asked for then, beside the PROSAFE KEY, is taken over from the other
// two rides, not known for this one. The power room under the platform has a
// switch and a holder of its own, as on both of them: maintenance's lock hangs
// there overnight.
import {hung,stepsFor,rest,lockHands} from '../../engine/lockout.js'
import {plan,turned,room} from './power.js'
import {controls,face,keyDrop} from './desk.js'
import {station,panelAt,tilt,inBooth} from './platform.js'

const b=station.booth,q=controls.find(c=>c.id==='lockout'),x=(q.u-.5)*face.w,y=(.5-q.v)*face.h-keyDrop/1e3,out=.02
// On the wall across from the cabinets, a switch on a box of its own; along: how
// far down the room's plan (power.js).
const across=(along,off,y)=>({...turned({x:along,z:plan.z1-off}),y:plan.floor+y})
export const points={booth:{name:'BOOTH',
 switch:{at:{x:panelAt.x-x,y:panelAt.y+y*Math.sin(tilt)+out*Math.cos(tilt),z:panelAt.z+y*Math.cos(tilt)-out*Math.sin(tilt)},spot:{x:station.console.x,z:station.console.z},face:0},
 holder:{at:station.lockHolder,spot:{x:station.lockHolder.x,z:station.lockHolder.z+.52},face:Math.PI}
},room:{name:'POWER ROOM',
 switch:{at:across(5.1,.09,1.32),turn:0,spot:across(5.14,.49,0),face:Math.PI},
 holder:{at:across(5.51,.012,1.4),spot:across(5.52,.49,0),face:Math.PI}
}}
export {hung}
export const lockSteps=stepsFor('LOCKOUT')
export function installLockout(s){
 // The switch is the panel's own.
 s.lockout={booth:Object.defineProperty(rest(),'on',{get:()=>!s.desk.lockout,set(v){s.desk.lockout=!v},enumerable:true}),room:rest()}
 s.roomTech=null
}
// How it hangs overnight.
export function lieLocked(s){Object.assign(s.lockout.room,{on:false,hasp:true,locks:[{who:'maintenance',key:false,at:s.time}],hands:{}})}
const pace=1.3
export const lockMethods={
 ...lockHands(points,lockSteps),
 // The switch's contact, in the same circuit as the E-STOPs.
 lockSensed(at='booth'){
  const q=this.lockout[at],where=at==='booth'?'':' · '+points[at].name;if(this.supply.ready.plc<1){this.latched=true;return}
  if(!q.on)this.halt('LOCKOUT SWITCH OFF'+where+' · DRIVES OFF',true);else this.record('LOCKOUT SWITCH ON'+where)
 },
 // Somebody's own padlock closed on the hasp, its key in their pocket.
 lockedOut(who='op',at='booth'){const q=this.lockout[at];return !q.on&&q.hasp&&q.locks.some(l=>l.who===who&&!l.key)},
 // true: it is time to lock out; false: time to take it off; null: nobody says.
 get lockWanted(){const e=this.evac;return !e?.ok||this.desk.prosafe?null:!e.clear},
 get roomWanted(){return this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length?true:null},
 // Where the operator can get at a LOCKOUT, or null.
 get lockPlace(){const o=this.mech;return this.inCabinets(o)?'room':this.role!=='maintenance'&&inBooth(o.x,o.z)&&(o.y??9)>1?'booth':null},
 // What the hasp's key offers the player where they are, {at,step,label}, or
 // null. It never turns the switch OFF under a running ride, and never takes a
 // lock off right after it was hung, while somebody is still out, or for the
 // night.
 get lockOffer(){
  const at=this.lockPlace;if(!at)return null
  const q=this.lockout[at],mine=q.locks.find(l=>l.who===this.me),want=(at==='room'?this.roomWanted:this.lockWanted)??this.ownWant(at),busy=this.lockBusy(at,this.me)
  if(want===null&&(mine&&!mine.key&&(at==='room'&&this.shutdown||this.time-mine.at<5)||!busy&&(!q.hasp&&q.on||q.locks.length&&!mine)))return null
  const step=want===null&&!busy&&q.hasp?'haspOff':this.lockNext(at,this.me,want??undefined);if(!step)return null
  return {at,step,label:step==='take'&&q.hasp?'Take a padlock off the holder':lockSteps[step].label}
 },
 // For whoever does maintenance by hand: locked out before hands go near the
 // track, and cleared once nothing is left to do there.
 ownWant(at){
  if(!this.wrench||at==='booth'&&!this.hands)return null
  // Never under a ride that still runs.
  if(this.needsLock)return this.isolated&&!this.lockedOut(this.me,at)||!this.keyMine&&this.run?null:true
  return this.lockBusy(at,this.me)?false:null
 },
 // Maintenance in the power room, along the wall between the switch and the
 // holder; drawn from roomTech.
 roomWork(on,dt){
  const done=this.lockWork('room','maintenance',on,dt,q=>{
   const t=this.roomTech??={x:q.spot.x,z:q.spot.z,at:null},d=q.spot.x-t.x
   t.at=null;if(Math.abs(d)>.02){t.x+=Math.sign(d)*Math.min(Math.abs(d),pace*dt);return false}
   t.at=q.at;return true
  })
  if(done)this.roomTech=null
  return done
 },
 // The simulated operator: from the panel to the holder and back.
 lockStep(dt){
  const ai=this.ai,o=this.op;if(ai.lockGoal==null)return
  if(this.role==='operator'){ai.lockGoal=null;return}
  const there=(q,face)=>{
   if(Math.hypot(o.x-q.x,o.z-q.z)<.03){o.path=[];o.stride=0;o.heading=face;return true}
   if(o.path?.at(-1)?.to!==q){o.path=[{x:q.x,z:q.z,to:q}];o.face=face}
   return false
  }
  if(this.lockWork('booth','op',ai.lockGoal,dt,q=>there(q.spot,q.face))&&there(station.console,0))ai.lockGoal=null
 }
}
