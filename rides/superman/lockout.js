// Locking the ride out before anybody goes into the restricted area, as the
// player described it for Iron Menace: a rotary LOCKOUT switch in the booth,
// here under the window toward the way out, and the same again in the
// electrical room. The
// switch is turned OFF, a hasp goes through it, everybody who goes out closes
// a padlock of their own on the hasp and keeps its key. A holder beside each
// switch has the hasp and the padlocks, hanging open with their keys in them.
// DOM-free; mixed into the ride like platform.js.
//
// The control system senses the switch, nothing else: OFF drops the ride like
// an E-stop and keeps every drive off. The hasp, the locks and their keys are
// the crew's own business and never on its screen. Which circuit the switch
// is in, the number of locks and all times are assumptions (REALISM.md).
import {radio} from '../../engine/messages.js'
import {hung,stepsFor,rest,lockHands} from '../../engine/lockout.js'
import {P} from './track.js'
import {station} from './platform.js'
import {room,here} from './power.js'

// at: the switch's own place and the holder's, for eyes and hands; turn: which
// way the switch looks, square to what it is mounted on; spot: where somebody
// stands for each, and which way they face.
const wall=station.booth.x1-.07         // the inner face of the wall behind the operator
export const points={
 booth:{name:'BOOTH',boxed:P+.98,    // on a box of its own: the height its conduit comes from
  switch:{at:{x:wall-.09,y:P+.8,z:-3.4},turn:-Math.PI/2,spot:{x:wall-.5,z:-3.4,y:P},face:Math.PI/2},
  holder:{at:{x:wall,y:P+.84,z:-2.98},spot:{x:wall-.5,z:-3,y:P},face:Math.PI/2}},
 room:{name:'ELECTRICAL ROOM',
  switch:{at:{x:5.68+here.x,y:room.floor+1.32,z:room.z1-.09},turn:Math.PI,spot:{x:5.72+here.x,z:room.z1-.49,y:room.floor},face:0},
  holder:{at:{x:6.09+here.x,y:room.floor+1.4,z:room.z1-.012},spot:{x:6.1+here.x,z:room.z1-.49,y:room.floor},face:0}}
}
export const lockSteps=stepsFor('E STOP LOCKOUT')
export const lockOffTime=5.6     // about what taking it all off again takes
const pace=1.3
// Where maintenance has to be on or beside the track for a repair.
export const outside=new Set(['lift','drive','top','brakes','transfer','floor','sam'])
const moving=new Set(['depart','entry','lift','course','sv','turn','sf','advance','shunt'])

export function installLockout(s){
 s.lockout={booth:rest(),room:rest()}
 s.roomTech=null;s.stillFor=0
}
// How it hangs overnight: maintenance's lock in the electrical room.
export function lieLocked(s){Object.assign(s.lockout.room,{on:false,hasp:true,locks:[{who:'maintenance',key:false,at:s.time}],hands:{}})}

export {hung}
export const lockMethods={
 // The hands' work itself, step by step.
 ...lockHands(points,lockSteps),
 // ---- What the control system senses: which switch is OFF, or null.
 get lockedOff(){return this.lockout.booth.on?this.lockout.room.on?null:'ELECTRICAL ROOM':'BOOTH'},
 // ---- Somebody's own padlock closed on a hasp, its key in their pocket.
 // Without `at` in either place.
 lockedOut(who,at){return (at?[at]:['booth','room']).some(k=>{const q=this.lockout[k];return !q.on&&q.hasp&&q.locks.some(l=>l.who===who&&!l.key)})},
 // Whether somebody may go into the restricted area: behind their own lock,
 // or, the operator, to the transfer panel with TRANSFER on or to the box at
 // the lift with the ride stopped in MANUAL, for that needs the power on.
 mayEnter(who){return this.lockedOut(who)||who==='op'&&(this.desk.mode==='transfer'||!this.run&&this.desk.mode==='manual')},
 // Maintenance's lock in the electrical room, whoever of them hung it.
 get techLocked(){return this.lockedOut('maintenance','room')||this.lockedOut('second','room')},
 // ---- What the work key offers the player where they stand: {at,step,label}
 // or null. It never turns the switch OFF under a running ride, and never
 // takes a lock off right after it was hung, while anybody is still out or
 // while the player's own work out there still needs it.
 lockOffer(who){
  const me=who==='maintenance'?this.fitter:who==='op'?this.op:this.crews[who];if(!me)return null
  const own=this.wrench&&who===this.me,at=this.inCabinets(me)?'room':this.inBooth(me)?'booth':null;if(!at)return null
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
  const e=this.evac,own=this.ownWant(at,who)
  if(own!==undefined&&(at==='room'||own!==null||!e?.ok))return own
  if(at==='room')return this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length?true:null
  return !e?.ok||!this.keyOut?null:e.clear?false:who==='op'||this.lockedOut('op','booth')?true:null
 },
 // The same for the player who does the maintenance; undefined for others.
 ownWant(at,who){
  if(!this.wrench||who!==this.me)return undefined
  const e=this.evac,mine=this.lockBusy(at,who)
  if(at==='room'&&this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length)return true
  if(e&&!e.clear)return who==='maintenance'?at==='room'&&(e.locked||e.ok&&this.keyOut&&!this.gateNeeded)&&!this.lockedOut(who,at)?true:null:null
  if(at==='booth'&&!this.hands)return null
  if(this.needsLock)return this.lockedOut(who,at)||!mine&&this.isolated?null:mine||this.quiet||!this.lockout[at].on?true:null
  return null
 },
 inBooth(o){const b=station.booth;return Math.abs((o.y??P)-P)<.4&&o.x>b.x0+.1&&o.x<b.x1&&o.z>b.z0&&o.z<b.z1},
 // ---- The switch's contact, in the same circuit as the E-stops.
 lockSensed(at){
  const q=this.lockout[at],text='LOCKOUT SWITCH '+(q.on?'ON':'OFF')+' · '+points[at].name
  if(this.supply.ready.plc<1)this.latched=true
  else if(q.on)this.record(text)
  else this.halt(text,true)
 },
 // Maintenance, or with the player doing that the second technician, in the
 // electrical room, along the wall between the switch and
 // the holder; drawn from roomTech.
 roomWork(on,dt){
  const done=this.lockWork('room',this.techId,on,dt,q=>{
   const t=this.roomTech??={x:q.spot.x,z:q.spot.z,at:null},d=q.spot.x-t.x
   t.at=null;if(Math.abs(d)>.02){t.x+=Math.sign(d)*Math.min(Math.abs(d),pace*dt);return false}
   t.at=q.at;return true
  })
  if(done)this.roomTech=null
  return done
 },
 // ---- Maintenance locks out by themselves for a repair out by the track and
 // for an evacuation.
 trackFault(f){return outside.has(f.at)&&!this.field&&this.supply.main},
 // Nothing on the ride moves or is about to, for a moment already.
 stillStep(dt){
  // Floor and seats stand as well once a fault holds them half way.
  const at=this.floor+this.sam+this.trains.reduce((n,t)=>n+t.tilt+t.pins[0],0),held=at===this.stillAt&&['floor','floorDrive','sam'].some(id=>this.fault(id));this.stillAt=at
  const go=this.trains.some(t=>Math.abs(t.v)>.01||this.run&&moving.has(t.phase))||(this.sequence||this.arrival||this.floor!==this.floorCmd)&&!held||this.table.moving
  this.stillFor=go?0:this.stillFor+dt
 },
 // true: their lock belongs on now; false: off; null: none of their business.
 get techWant(){
  const e=this.evac,mine=this.lockBusy('room',this.techId)
  if(!this.supply.main||['cabinetsOn','cabinetsOff','lockOff'].includes(this.field?.kind))return null
  // The player's own lock is what counts; the second technician steps in
  // when nobody comes.
  if(e&&!e.clear&&this.role==='maintenance'&&(this.lockedOut('maintenance','room')||this.time-(e.lockCall??=this.time)<60))return mine?false:null
  const mineToo=f=>!this.wrench||f.helper
  if(e)return e.clear?this.activeFaults.some(f=>f.major&&f.needsTech&&mineToo(f)):e.locked||e.ok&&this.keyOut&&!this.gateNeeded
  return this.activeFaults.some(f=>f.needsTech&&mineToo(f)&&this.trackFault(f)&&this.time>=f.callAt+1.5&&(!f.major||f.fixAt!=null)&&!(f.wentOut&&this.time>=f.fixAt-lockOffTime))&&(mine||this.stillFor>1)
 },
 lockStep(dt){
  this.stillStep(dt)
  // The simulated operator: from the console to the switch and back.
  const g=this.ai.lockGoal,o=this.op
  if(g!=null&&this.role!=='operator'){
   const there=(q,face)=>{
    if(Math.hypot(o.x-q.x,o.z-q.z)<.03){o.path=null;o.stride=0;o.heading=face;return true}
    if(o.path?.at(-1)?.to!==q){o.path=[{x:q.x,z:q.z,to:q}];o.face=face}
    return false
   }
   if(this.lockWork('booth','op',g,dt,q=>there(q.spot,q.face))&&there(station.console,station.console.face))this.ai.lockGoal=null
  }
  const want=this.techWant,mine=this.lockBusy('room',this.techId)
  if(want==null||!want&&!mine||want&&this.lockedOut(this.techId,'room')&&!this.roomTech)return
  if(want&&!mine&&!this.evac)radio(this,'Maintenance','Superman, I am locking the ride out in the electrical room before I go out there.')
  this.roomWork(want,dt)
 }
}
