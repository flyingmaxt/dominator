// The player's own person around the ride: a few steps by themselves to a
// cabinet, a LOCKOUT switch or the place a job is at, what a pointer finds
// there, and where the eyes go meanwhile. main.js turns keys and clicks into
// these; what the hands then do is up to the sim (power.js, lockout.js,
// upkeep.js).
import {cabinets,cabinetSpot,doorSpot,shutSpot,lookSpot,clearZ,cab,turned,room} from './outside.js'
import {points as lockPoints,lockSteps} from './lockout.js'
import {pointById,placeOf,doorOf} from './defects.js'
import {step as walkStep} from './roam.js'
import {inBooth,station} from './layout.js'
import {P} from './track.js'

const nameOf=id=>cabinets.find(c=>c.id===id)
export function onSite({v,getSim,getRole,atDesk,note,show,goDesk,release}){
 // A few steps by itself to where a hand reaches, then what it came for.
 let stroll=null,lifted=0,gateAt=null
 const sim=()=>getSim(),role=()=>getRole(),mech=()=>role()==='maintenance'
 const body=()=>mech()?sim().fitter:role()==='operator'?sim().op:sim().crews[sim().playerCrew]
 const own=()=>role()==='operator'?'booth':mech()?'mech':'platform'
 const free=()=>role()==='operator'||mech(),below=()=>free()&&sim().inCabinets(body())
 const who=()=>role()==='operator'?'op':mech()?'maintenance':sim().playerCrew
 // ---- The cabinets in the electrical room: their disconnects and doors.
 const pickCabinet=(x,y)=>{const c=below()||v.mode==='power'?v.pickCabinet(x,y):null;return c&&(below()||c.kind==='door')?c:null}
 // An open door is shut first: nobody works a switch round it.
 function cabinetGo(id){
  if(!below())return
  if(sim().openCabinet)return doorGo(sim().openCabinet,()=>cabinetGo(id))
  stroll={to:cabinetSpot(id),face:0,eye:v.cabinetHandle(id),then:()=>sim().throwSwitch(id)}
 }
 // A cabinet's door: up to its handle, open it and step in front of it; or to
 // its edge, and shut it. From the camera in the corner it goes by itself.
 function doorGo(id,then){
  const s=sim();if(!below()){const why=s.cabinetDoor(id);if(why)note(why,4200);return}
  const open=s.cabDoors[id];if(!open&&s.openCabinet)return doorGo(s.openCabinet,()=>doorGo(id))
  const to=(open?shutSpot:doorSpot)(id),o=body()
  // Round a door that stands open.
  const via=s.openCabinet&&Math.abs(to.x-o.x)>.25?[{x:o.x,z:Math.min(o.z,clearZ)},{x:to.x,z:Math.min(o.z,clearZ)}]:null
  stroll={to,via,face:0,eye:v.cabinetLatch(id,open),then(){
   const why=s.cabinetDoor(id);if(why)return note(why,4200)
   if(s.cabDoors[id]){const c=cab[id];stroll={to:lookSpot(id),face:0,eye:{...turned({x:c.left+c.door/2,z:0}),y:room.floor+1.12,z:room.front+.4},then(){}}}
   else then?.()
  }}
 }
 // The door the work is behind, the open one, or the nearest that can be opened.
 const jobDoor=()=>{const s=sim(),d=s.fixing,q=d?.kind.steps[d.step],p=s.checking,i=p&&s.nextItem(p),c=q?.k==='cab'?q.cab:i?doorOf(p,i):null;return c&&!s.cabDoors[c]&&(c==='plc'||!s.supply[c])&&!(q?.k==='cab'&&q.on)?c:null}
 const nearDoor=()=>{const s=sim();return s.wrench&&jobDoor()||s.openCabinet||(below()?cabinets.filter(c=>c.id==='plc'||!s.supply[c.id]).sort((a,b)=>Math.abs(doorSpot(a.id).x-body().x)-Math.abs(doorSpot(b.id).x-body().x))[0].id:'plc')}
 const doorHere=()=>{if(!below())return null;const id=nearDoor();return {label:(sim().cabDoors[id]?'Shut the ':'Open the ')+(id==='plc'?'PLC cabinet':nameOf(id).text+(id==='main'?'':' cabinet')),key:'C',go:()=>doorGo(id)}}
 // The switch a repair waits for, behind whose door it is.
 function jobSwitch(){const s=sim(),d=s.wrench&&below()?s.fixing:null,q=d?.kind.steps[d.step];return q?.k==='cab'&&!!s.supply[q.cab]!==!!q.on&&!(q.on&&(s.lockout.room.locks.length||s.lockBusy('room',s.me)))?{id:q.cab,at:q.cab,label:(q.on?'Switch on: ':'Switch off: ')+nameOf(q.cab).name}:null}
 const cabinetName=({id,kind})=>{
  const s=sim(),c=nameOf(id);if(kind!=='door')return c.name+' · '+(s.supply[id]?'ON, switch off':'OFF, switch on')
  return c.name+' · '+(!s.cabDoors[id]&&id!=='plc'&&s.supply[id]?'door held shut while its disconnect is ON':(s.cabDoors[id]?'shut the door':'open the door')+(nearDoor()===id?' (C)':''))
 }
 // ---- The LOCKOUT switches with their hasps and padlocks (lockout.js).
 const lockPlace=()=>{const q=role()==='staff'?null:body();return q?sim().inCabinets(q)?'room':inBooth(q.x,q.z)&&Math.abs((q.y??P)-station.booth.floor)<.6?'booth':null:null}
 const pickLock=(x,y)=>{const at=lockPlace(),q=at&&v.pickLock(x,y);return q?.at===at?q:null}
 function lockGo(at,step){
  const q=lockPoints[at][lockSteps[step].where]
  stroll={to:q.spot,face:q.face,eye:q.at,then(){const why=sim().lockDo(at,step,who());if(why)note(why,4200)}}
 }
 function lockName({at,what}){
  const s=sim(),q=s.lockout[at],me=who(),step=s.lockTouch(at,what,me),mine=q.locks.some(l=>l.who===me),h=q.hands[me],small=lockSteps[step].label
  if(what==='holder')return 'Lockout station · '+(h?'hang it back':mine?'your padlock is on the hasp':q.hasp?'take a padlock':'take the hasp and a padlock')
  const other=q.locks.find(l=>l.who!==me)
  if(other&&!mine&&!h?.lock)return (other.who==='op'?"The operator's":other.who==='second'?"The second technician's":other.who==='maintenance'?"Maintenance's":"An attendant's")+' lock · only they take it off'
  return 'E STOP LOCKOUT · '+(q.on?'ON · '+(s.run?'turning it OFF stops the ride':'turn it OFF'):'OFF · '+small[0].toLowerCase()+small.slice(1))
 }
 // ---- Pointer: what is there, and what a click on it does.
 function touch(x,y){
  const b=pickCabinet(x,y);if(b){b.kind==='door'?doorGo(b.id):cabinetGo(b.id);return true}
  const l=pickLock(x,y);if(l){lockGo(l.at,sim().lockTouch(l.at,l.what,who()));return true}
  return false
 }
 function under(x,y){
  const b=pickCabinet(x,y);if(b)return cabinetName(b)
  const l=pickLock(x,y);return l?lockName(l):v.readCabinet(x,y,sim())||''
 }
 // ---- From place to place.
 // The eyes go to what is to be looked at there, or along the way they came.
 function lookAt(p){
  const o=body(),q=p&&sim().spotOf(p);if(!q)return v.turnTo(o.heading??0,-.12)
  const y=(o.y??P)+1.66,d=Math.hypot(q.x-o.x,q.z-o.z);v.turnTo(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.1,Math.min(.9,Math.atan2(q.y-y,Math.max(.3,d)))))
 }
 function arrive(why,p=null){stroll=null;if(why){note(why,5200);return false}show(own());lookAt(p);note('',0);return true}
 function travel(z){if(!sim().wrench)return;release();if(role()==='operator'&&z==='booth')return goDesk();arrive(sim().mechGo(z))}
 const visit=p=>{release();arrive(sim().goItem(p),p)}
 function goNext(){const g=sim().upkeepHint?.go;if(!g)return note('Nothing is waiting anywhere right now.');pointById[g]?visit(g):travel(g)}
 // The cabinets for an operator whose job is not maintenance: with the ride
 // stopped, straight there.
 function toCabinets(){const s=sim();if(role()==='operator'&&!s.wrench&&!s.run&&!s.inCabinets(s.op)){release();stroll=null;Object.assign(s.op,{...cabinetSpot(s.nextSwitch?.at??'plc'),heading:0})}}
 // ---- Every frame.
 // With the hands at work the eyes stay on what they are at, and on the next
 // one on the way there.
 function lead(dt,dragging){
  const s=sim();if(!s.wrench||v.mode!==own()||dragging)return
  // A lock done: the eyes come up again, to the way through.
  if(s.unlocking){lifted=performance.now()+900;gateAt=s.unlocking.id}
  else if(lifted){if(performance.now()<lifted)v.lead(s.wayThrough(gateAt,body())??v.heading,-.1,1-Math.exp(-dt*6));else lifted=0;return}
  if(!(s.gripping||s.turning))return
  const g=s.gauge,o=body(),p=g?.kind==='check'?g.p:g?.d&&pointById[g.d.p],i=g?.item??(g?.d?p?.items.find(i=>i.id===g.d.item):null);if(!i&&!s.unlocking)return
  const q=i?placeOf(s,p,i):g.g.lockAt,d=Math.hypot(q.x-o.x,q.z-o.z);if(d<.05)return
  v.lead(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.35,Math.min(1.1,Math.atan2(q.y-(o.y??P)-v.eye,Math.max(.12,d-Math.hypot(v.lean.x,v.lean.z))))),1-Math.exp(-dt*5))
 }
 // On the way by themselves. True: they are.
 function walk(dt){
  const q=stroll,c=body();if(!q)return false
  const to=q.via?.[0]??q.to,dx=to.x-c.x,dz=to.z-c.z,d=Math.hypot(dx,dz),k=Math.min(d,1.9*dt),away=q.eye?v.face(q.eye,1-Math.exp(-7*dt)):0
  if(d>.04){const x=c.x,z=c.z;walkStep(sim(),c,dx/d*k,dz/d*k);c.stride=1;c.heading=Math.atan2(dx,dz);if(Math.hypot(c.x-x,c.z-z)<k*.2)stroll=null}
  else if(q.via?.length)q.via.shift()
  else{c.stride=0;c.heading=q.face??0;if(away<.12){stroll=null;q.then()}}
  return true
 }
 return {body,own,free,below,who,cabinetGo,doorGo,nearDoor,doorHere,jobSwitch,lockGo,touch,under,lookAt,travel,visit,goNext,toCabinets,lead,walk,stop(){stroll=null},looksAway(){if(stroll)stroll.eye=null}}
}
