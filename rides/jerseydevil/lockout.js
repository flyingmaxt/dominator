// The LOCKOUT on Jersey Devil Coaster's panel, worked as on Iron Menace and
// Hydra (the player): the rotary switch is turned OFF, a hasp goes through its
// handle, the operator closes a padlock of their own on it and keeps the key.
// Hasp and padlocks hang on a holder in the booth. DOM-free; the hands' work
// is engine/lockout.js. The handle stands upright at ON and turns a quarter to
// the left for OFF, as the marks round it in the picture of the panel have it.
//
// In an evacuation nobody lets a bar go before the operator's lock is on: that
// it is asked for then, beside the PROSAFE KEY, is taken over from the other
// two rides, not known for this one.
import {hung,stepsFor,rest,lockHands} from '../../engine/lockout.js'
import {controls,face,keyDrop} from './desk.js'
import {station,panelAt,tilt,inBooth} from './platform.js'

const b=station.booth,q=controls.find(c=>c.id==='lockout'),x=(q.u-.5)*face.w,y=(.5-q.v)*face.h-keyDrop/1e3,out=.02
export const points={booth:{name:'BOOTH',
 switch:{at:{x:panelAt.x-x,y:panelAt.y+y*Math.sin(tilt)+out*Math.cos(tilt),z:panelAt.z+y*Math.cos(tilt)-out*Math.sin(tilt)},spot:{x:station.console.x,z:station.console.z},face:0},
 holder:{at:station.lockHolder,spot:{x:station.lockHolder.x,z:station.lockHolder.z+.52},face:Math.PI}
}}
export {hung}
export const lockSteps=stepsFor('LOCKOUT')
export function installLockout(s){
 // The switch is the panel's own.
 s.lockout={booth:Object.defineProperty(rest(),'on',{get:()=>!s.desk.lockout,set(v){s.desk.lockout=!v},enumerable:true})}
}
export const lockMethods={
 ...lockHands(points,lockSteps),
 // The switch's contact, in the same circuit as the E-STOPs.
 lockSensed(){if(this.desk.lockout)this.halt('LOCKOUT SWITCH OFF · DRIVES OFF',true);else this.record('LOCKOUT SWITCH ON')},
 // Somebody's own padlock closed on the hasp, its key in their pocket.
 lockedOut(who='op'){const q=this.lockout.booth;return !q.on&&q.hasp&&q.locks.some(l=>l.who===who&&!l.key)},
 // true: it is time to lock out; false: time to take it off; null: nobody says.
 get lockWanted(){const e=this.evac;return !e?.ok||this.desk.prosafe?null:!e.clear},
 // What the hasp's key offers the player in the booth, {step,label}, or null.
 // It never turns the switch OFF under a running ride, and never takes a lock
 // off right after it was hung or while somebody is still out.
 get lockOffer(){
  const q=this.lockout.booth,mine=q.locks.find(l=>l.who==='op'),want=this.lockWanted,busy=this.lockBusy('booth','op')
  if(!inBooth(this.op.x,this.op.z))return null
  if(want===null&&(mine&&!mine.key&&this.time-mine.at<5||!busy&&!q.hasp&&q.on))return null
  const step=want===null&&!busy&&q.hasp?'haspOff':this.lockNext('booth','op',want??undefined);if(!step)return null
  return {step,label:step==='take'&&q.hasp?'Take a padlock off the holder':lockSteps[step].label}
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
