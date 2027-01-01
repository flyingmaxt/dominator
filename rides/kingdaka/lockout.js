// Locking Kingda Ka out before anybody goes where trains run: a rotary LOCKOUT
// switch in the booth, on the wall beside the door, and the same again in the
// electrical room. The switch is turned OFF, a hasp goes through it, everybody
// who goes out closes a padlock of their own on the hasp and keeps its key. A
// holder beside each switch has the hasp and the padlocks. DOM-free; mixed into
// the ride like platform.js.
//
// The control system senses the switch, nothing else: OFF drops the ride like
// an E-stop and keeps every drive and the winch off. The hasp, the locks and
// their keys are the crew's own business. That this ride had such switches,
// where they are, and every time here are assumptions (REALISM.md).
import {radio} from '../../engine/messages.js'
import {hung,stepsFor,rest,lockHands} from '../../engine/lockout.js'
import {station,inBooth} from './layout.js'
import {room,here} from './outside.js'

// at: the switch's own place and the holder's, for eyes and hands; turn: which
// way it looks; spot: where somebody stands for each, and which way they face.
const b=station.booth,wall=b.z0+.11,F=b.floor
export const points={
 booth:{name:'BOOTH',
  switch:{at:{x:b.x1-.56,y:F+1.3,z:wall+.09},turn:0,spot:{x:b.x1-.56,z:wall+.5,y:F},face:Math.PI},
  holder:{at:{x:b.x1-.2,y:F+1.36,z:wall+.012},spot:{x:b.x1-.3,z:wall+.5,y:F},face:Math.PI}},
 room:{name:'ELECTRICAL ROOM',
  switch:{at:{x:here.x-5.68,y:room.floor+1.32,z:room.z0+.09},turn:0,spot:{x:here.x-5.72,z:room.z0+.49,y:room.floor},face:Math.PI},
  holder:{at:{x:here.x-6.09,y:room.floor+1.4,z:room.z0+.012},spot:{x:here.x-6.1,z:room.z0+.49,y:room.floor},face:Math.PI}}
}
export const lockSteps=stepsFor('E STOP LOCKOUT')
export const lockOffTime=5.6     // about what taking it all off again takes
const pace=1.3
// Where maintenance has to be on or beside the track for a repair.
export const outside=new Set(['launch','pulleys','front','rear','brakes','tower'])

export function installLockout(s){
 s.lockout={booth:rest(),room:rest()}
 s.roomTech=null;s.stillFor=0
}
// How it hangs overnight: maintenance's lock in the electrical room.
export function lieLocked(s,who='maintenance'){Object.assign(s.lockout.room,{on:false,hasp:true,locks:[{who,key:false,at:s.time}],hands:{}})}

export {hung}
export const lockMethods={
 ...lockHands(points,lockSteps),
 // ---- What the control system senses: which switch is OFF, or null.
 get lockedOff(){return this.lockout.booth.on?this.lockout.room.on?null:'ELECTRICAL ROOM':'BOOTH'},
 // ---- Somebody's own padlock closed on a hasp, its key in their pocket.
 // Without `at` in either place.
 lockedOut(who,at){return (at?[at]:['booth','room']).some(k=>{const q=this.lockout[k];return !q.on&&q.hasp&&q.locks.some(l=>l.who===who&&!l.key)})},
 // Whether somebody may go between the switches at the platform's ends: behind
 // their own lock, or, the operator, with the ride stopped and every train
 // standing.
 mayEnter(who){return this.lockedOut(who)||who==='op'&&!this.run&&this.stillFor>1},
 // Maintenance's lock in the electrical room, whoever of them hung it.
 get techLocked(){return this.lockedOut('maintenance','room')||this.lockedOut('second','room')},
 // ---- What the work key offers the player where they stand: {at,step,label}
 // or null. It never turns the switch OFF under a running ride, and never
 // takes a lock off right after it was hung, while anybody is still out or
 // while the player's own work out there still needs it.
 lockOffer(who){
  const me=who==='maintenance'?this.fitter:who==='op'?this.op:this.crews[who];if(!me)return null
  const own=this.wrench&&who===this.me,at=this.inCabinets(me)?'room':Math.abs((me.y??0)-F)<.4&&inBooth(me.x,me.z)?'booth':null;if(!at)return null
  const q=this.lockout[at],mine=q.locks.find(l=>l.who===who),want=this.lockWanted(at,who)
  if(want===null){
   if(mine&&!mine.key&&(this.shutdown||own&&this.needsLock||this.time-mine.at<5))return null
   // Nothing of theirs on it: finish what was begun, or lock out by choice.
   if(!this.lockBusy(at,who)&&(q.locks.length||q.on&&(this.run||at==='room'&&!own||this.time-(q.hungAt??-9)<5)))return null
  }
  const step=want===null&&!this.lockBusy(at,who)&&q.hasp?'haspOff':this.lockNext(at,who,want??undefined)
  if(!step)return null
  const {where,label}=lockSteps[step]
  return {at,step,where,label:step==='take'&&q.hasp?'Take a padlock off the holder':label}
 },
 // true: it is time to lock out here; false: time to take it off; null:
 // nobody says.
 lockWanted(at,who){
  const own=this.ownWant(at,who);if(own!==undefined)return own
  return at==='room'&&this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length?true:null
 },
 // The same for the player who does the maintenance; undefined for others.
 ownWant(at,who){
  if(!this.wrench||who!==this.me)return undefined
  const mine=this.lockBusy(at,who)
  if(at==='room'&&this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length)return true
  if(at==='booth'&&!this.hands)return null
  if(this.needsLock)return this.lockedOut(who,at)||!mine&&this.isolated?null:mine||this.quiet||!this.lockout[at].on?true:null
  return null
 },
 // ---- The switch's contact, in the same circuit as the E-stops.
 lockSensed(at){
  const q=this.lockout[at],text='LOCKOUT SWITCH '+(q.on?'ON':'OFF')+' · '+points[at].name
  if(this.dark)this.latched=true
  else if(q.on)this.record(text)
  else this.halt(text,true)
 },
 // Maintenance, or with the player doing that the second technician, in the
 // electrical room, along the wall between the switch and the holder; drawn
 // from roomTech.
 roomWork(on,dt){
  const done=this.lockWork('room',this.techId,on,dt,q=>{
   const t=this.roomTech??={x:q.spot.x,z:q.spot.z,at:null},d=q.spot.x-t.x
   t.at=null;if(Math.abs(d)>.02){t.x+=Math.sign(d)*Math.min(Math.abs(d),pace*dt);return false}
   t.at=q.at;return true
  })
  if(done)this.roomTech=null
  return done
 },
 // ---- Maintenance locks out by themselves for a repair out by the track.
 trackFault(f){return outside.has(f.at)&&!this.field&&this.supply.main},
 // Nothing on the ride moves or is about to, for a moment already.
 stillStep(dt){
  const go=this.trains.some(t=>Math.abs(t.v)>.01||['seq','run','free','fins'].includes(t.phase)||this.live&&['out','home','advance','settle','brakes'].includes(t.phase)&&!this.waits(t))||Math.abs(this.catch.v)>.01||this.table.moving||this.switchBusy('front')&&this.live||this.switchBusy('rear')&&this.live
  this.stillFor=go?0:this.stillFor+dt
 },
 // A train that has been sent but stands behind something for now.
 waits(t){return t.phase==='out'&&!t.on||t.phase==='settle'&&!t.settled},
 // true: their lock belongs on now; false: off; null: none of their business.
 get techWant(){
  const mine=this.lockBusy('room',this.techId)
  if(!this.supply.main||['cabinetsOn','cabinetsOff','lockOff'].includes(this.field?.kind))return null
  const q=this.activeFaults.filter(f=>f.needsTech&&(!this.wrench||f.helper)&&this.trackFault(f))
  return q.some(f=>f.here&&f.left>0)&&(mine||this.stillFor>1)
 },
 lockStep(dt){
  this.stillStep(dt)
  const want=this.techWant,mine=this.lockBusy('room',this.techId)
  if(want==null||!want&&!mine||want&&this.lockedOut(this.techId,'room')&&!this.roomTech)return
  if(want&&!mine&&!this.toldLock){this.toldLock=true;radio(this,'Maintenance','Kingda Ka, every train stands. I am locking the ride out in the electrical room before I go out there.')}
  if(this.roomWork(want,dt)&&!want)this.toldLock=false
 }
}
