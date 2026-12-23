// Locking the ride out before anybody goes into the restricted area, as the
// player described it for Iron Menace: a rotary LOCKOUT switch in the booth,
// here on the rear wall behind the operator, next to the door, and the same
// again in the electrical room. The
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
import {P} from './track.js'
import {station} from './platform.js'
import {room,shift} from './power.js'

// at: the switch's own place and the holder's, for eyes and hands; turn: which
// way the switch looks, square to what it is mounted on; spot: where somebody
// stands for each, and which way they face.
const wall=station.booth.x0+.1          // the rear wall's inner face
export const points={
 booth:{name:'BOOTH',boxed:P+2.76,   // on a box of its own: the height its conduit comes from
  switch:{at:{x:wall+.09,y:P+1.28,z:4.78},turn:Math.PI/2,spot:{x:wall+.5,z:4.8,y:P},face:-Math.PI/2},
  holder:{at:{x:wall,y:P+1.36,z:5.2},spot:{x:wall+.5,z:5.18,y:P},face:-Math.PI/2}},
 room:{name:'ELECTRICAL ROOM',
  switch:{at:{x:5.68+shift,y:room.floor+1.32,z:room.z1-.09},turn:Math.PI,spot:{x:5.72+shift,z:room.z1-.49,y:room.floor},face:0},
  holder:{at:{x:6.09+shift,y:room.floor+1.4,z:room.z1-.012},spot:{x:6.1+shift,z:room.z1-.49,y:room.floor},face:0}}
}
export const hung=4              // padlocks on each holder
// One hand's work after another. where: at the switch or the holder; len: how
// long somebody takes over it.
export const lockSteps={
 off:{where:'switch',len:1,label:'Turn the E STOP LOCKOUT switch OFF'},
 take:{where:'holder',len:1.2,label:'Take the hasp and a padlock off the holder'},
 hasp:{where:'switch',len:1.3,label:'Put the hasp through the switch'},
 lock:{where:'switch',len:1.1,label:'Close your padlock on the hasp'},
 key:{where:'switch',len:.8,label:'Take the key out and keep it'},
 keyIn:{where:'switch',len:1.3,label:'Key in, take your padlock off'},
 haspOff:{where:'switch',len:1,label:'Take the hasp off the switch'},
 on:{where:'switch',len:1,label:'Turn the E STOP LOCKOUT switch ON'},
 hang:{where:'holder',len:1.2,label:'Hang it back on the holder'}
}
export const lockOffTime=5.6     // about what taking it all off again takes
const pace=1.3,who2=who=>who==='maintenance'?'maintenance':who==='op'?'the operator':'an attendant'
// Where maintenance has to be on or beside the track for a repair.
export const outside=new Set(['lift','top','brakes','transfer','floor'])
const moving=new Set(['depart','entry','lift','course','br1','br2','advance','shunt'])

const rest=()=>({on:true,hasp:false,locks:[],hands:{},work:{}})
export function installLockout(s){
 s.lockout={booth:rest(),room:rest()}
 s.roomTech=null;s.stillFor=0
}
// How it hangs overnight: maintenance's lock in the electrical room.
export function lieLocked(s){Object.assign(s.lockout.room,{on:false,hasp:true,locks:[{who:'maintenance',key:false,at:s.time}],hands:{}})}

export const lockMethods={
 // ---- What the control system senses: which switch is OFF, or null.
 get lockedOff(){return this.lockout.booth.on?this.lockout.room.on?null:'ELECTRICAL ROOM':'BOOTH'},
 // ---- Somebody's own padlock closed on a hasp, its key in their pocket.
 // Without `at` in either place.
 lockedOut(who,at){return (at?[at]:['booth','room']).some(k=>{const q=this.lockout[k];return !q.on&&q.hasp&&q.locks.some(l=>l.who===who&&!l.key)})},
 // The switch ON and everything back on the holder.
 lockRest(at){const q=this.lockout[at];return q.on&&!q.hasp&&!q.locks.length&&!Object.keys(q.hands).length},
 // Somebody in the middle of it: a lock on the hasp or in their hand.
 lockBusy(at,who){const q=this.lockout[at];return q.locks.some(l=>l.who===who)||who in q.hands||who in q.work},
 // Whether somebody may go into the restricted area: behind their own lock,
 // or, the operator, to the transfer panel with TRANSFER MODE enabled or to
 // the brake and lift panels once they have control and the ride stands, for
 // that needs the power on.
 mayEnter(who){return this.lockedOut(who)||who==='op'&&(this.desk.mode==='transfer'||!this.run&&this.local.enabled)},
 // ---- What somebody does next, or null when there is nothing left. on: true
 // to lock out, false to clear it, left out for whichever they are at.
 lockNext(at,who,on){
  const q=this.lockout[at],mine=q.locks.find(l=>l.who===who),h=q.hands[who]
  if(on===undefined)on=mine?mine.key:!h?.back
  if(on){
   if(mine)return mine.key?'key':null
   if(q.on)return 'off'
   return !h?.lock?'take':!q.hasp?'hasp':'lock'
  }
  if(mine)return 'keyIn'
  if(q.hasp&&!q.locks.length)return 'haspOff'
  if(!q.on&&!q.hasp&&!Object.entries(q.hands).some(([k,n])=>k!==String(who)&&!n.back))return 'on'
  return h?'hang':null
 },
 // Does it. Returns why not, or null.
 lockDo(at,step,who){
  const q=this.lockout[at],h=q.hands[who],mine=q.locks.find(l=>l.who===who),done=k=>{this.event('lockout:'+k+':'+at);return null}
  if(step==='off'||step==='on'){
   const on=step==='on';if(q.on===on)return null
   if(on&&q.hasp)return 'The hasp is through the switch, so it does not turn. '+(q.locks.length?'The locks come off first, then the hasp.':'Take the hasp off first.')
   q.on=on;this.lockSensed(at);return done('switch')
  }
  if(step==='take'){
   if(h||mine)return null
   if(q.locks.length+Object.values(q.hands).filter(n=>n.lock).length>=hung)return 'There is no padlock left on the holder.'
   q.hands[who]={lock:true,hasp:!q.hasp&&!Object.values(q.hands).some(n=>n.hasp)};return done('take')
  }
  if(step==='hasp'){
   if(q.on)return 'The hasp only goes through the switch when it is OFF.'
   if(q.hasp)return null
   const from=h?.hasp?h:Object.values(q.hands).find(n=>n.hasp);if(from)from.hasp=false
   q.hasp=true;return done('hasp')
  }
  if(step==='lock'){
   if(!q.hasp)return 'The hasp has to be on the switch first.'
   if(!h?.lock)return 'Take a padlock off the holder first.'
   delete q.hands[who];q.locks.push({who,key:true,at:this.time});return done('padlock')
  }
  if(step==='key'){if(!mine?.key)return null;mine.key=false;mine.at=this.time;return done('key')}
  if(step==='keyIn'){
   if(!mine)return 'That is not your lock. Only whoever hung a lock takes it off.'
   q.locks.splice(q.locks.indexOf(mine),1);q.hands[who]={lock:true,hasp:false,back:true};return done('padlock')
  }
  if(step==='haspOff'){
   if(q.locks.length)return 'There is still a lock on the hasp. It is '+(q.locks[0].who===who?'yours: take it off first.':who2(q.locks[0].who)+"'s, and only they take it off.")
   if(!q.hasp)return null
   q.hasp=false;q.hands[who]={lock:false,...h,hasp:true,back:true};return done('hasp')
  }
  if(step==='hang'){if(!h)return null;delete q.hands[who];q.hungAt=this.time;return done('take')}
  return null
 },
 // What a click means: on the switch with whatever hangs on it, or on the
 // holder. Returns a step.
 lockTouch(at,what,who){
  const q=this.lockout[at],h=q.hands[who],mine=q.locks.find(l=>l.who===who)
  if(what==='holder')return h?'hang':'take'
  if(mine)return mine.key?'key':'keyIn'
  if(q.on)return 'off'
  if(h&&!h.back&&(h.hasp||h.lock))return q.hasp?'lock':'hasp'
  return q.hasp?'haspOff':'on'
 },
 // ---- What the work key offers the player where they stand: {at,step,label}
 // or null. It never turns the switch OFF under a running ride, and never
 // takes a lock off right after it was hung or while anybody is still out.
 lockOffer(who){
  const me=who==='op'?this.op:this.crews[who];if(!me)return null
  const at=this.inCabinets(me)?'room':this.inBooth(me)?'booth':null;if(!at)return null
  const q=this.lockout[at],mine=q.locks.find(l=>l.who===who),want=this.lockWanted(at,who)
  if(want===null){
   if(mine&&!mine.key&&(this.shutdown||this.time-mine.at<5))return null
   // Nothing of theirs on it: finish what was begun, or lock out by choice.
   if(!this.lockBusy(at,who)&&(q.locks.length||q.on&&(this.run||at==='room'||this.time-(q.hungAt??-9)<5)))return null
  }
  const step=want===null&&!this.lockBusy(at,who)&&q.hasp?'haspOff':this.lockNext(at,who,want??undefined)
  if(!step)return null
  const {where,label}=lockSteps[step]
  return {at,step,where,label:step==='take'&&q.hasp?'Take a padlock off the holder':label}
 },
 // true: it is time to lock out here; false: time to take it off; null:
 // nobody says.
 lockWanted(at,who){
  const e=this.evac
  if(at==='room')return this.shutdown&&!this.supply.main&&!this.lockout.room.locks.length?true:null
  return !e?.ok||!this.keyOut?null:e.clear?false:who==='op'||this.lockedOut('op','booth')?true:null
 },
 inBooth(o){const b=station.booth;return Math.abs((o.y??P)-P)<.4&&o.x>b.x0+.1&&o.x<b.x1&&o.z>b.z0&&o.z<b.z1},
 // ---- The switch's contact, in the same circuit as the E-stops.
 lockSensed(at){
  const q=this.lockout[at],text='LOCKOUT SWITCH '+(q.on?'ON':'OFF')+' · '+points[at].name
  if(this.supply.ready.plc<1)this.latched=true
  else if(q.on)this.record(text)
  else this.halt(text,true)
 },
 // ---- Somebody working through it by themselves: true once it is done.
 // go(place): brings them there, true once they stand there.
 lockWork(at,who,on,dt,go){
  const q=this.lockout[at],step=this.lockNext(at,who,on)
  if(!step){delete q.work[who];return true}
  const w=q.work[who]??={step:null,t:0}
  if(w.step!==step){w.step=step;w.t=0}
  if(!go(points[at][lockSteps[step].where]))return false
  w.t+=dt
  if(w.t>=lockSteps[step].len){w.step=null;this.lockDo(at,step,who)}
  return false
 },
 // Maintenance in the electrical room, along the wall between the switch and
 // the holder; drawn from roomTech.
 roomWork(on,dt){
  const done=this.lockWork('room','maintenance',on,dt,q=>{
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
  const go=this.trains.some(t=>Math.abs(t.v)>.01||this.run&&moving.has(t.phase))||this.sequence||this.floor!==this.floorCmd||this.table.moving
  this.stillFor=go?0:this.stillFor+dt
 },
 // true: their lock belongs on now; false: off; null: none of their business.
 get techWant(){
  const e=this.evac,mine=this.lockBusy('room','maintenance')
  if(!this.supply.main||['cabinetsOn','cabinetsOff','lockOff'].includes(this.field?.kind))return null
  if(e)return e.clear?!!this.activeFaults.find(f=>f.major)?.needsTech:e.locked||e.ok&&this.keyOut&&!this.gateNeeded
  return this.activeFaults.some(f=>f.needsTech&&this.trackFault(f)&&this.time>=f.callAt+1.5&&(!f.major||f.fixAt!=null)&&!(f.wentOut&&this.time>=f.fixAt-lockOffTime))&&(mine||this.stillFor>1)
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
   if(this.lockWork('booth','op',g,dt,q=>there(q.spot,q.face))&&there(station.console,Math.PI))this.ai.lockGoal=null
  }
  const want=this.techWant,mine=this.lockBusy('room','maintenance')
  if(want==null||!want&&!mine||want&&this.lockedOut('maintenance','room')&&!this.roomTech)return
  if(want&&!mine&&!this.evac)radio(this,'Maintenance','Hydra, I am locking the ride out in the electrical room before I go out there.')
  this.roomWork(want,dt)
 }
}
