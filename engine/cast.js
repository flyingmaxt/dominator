// Everyone at a ride with trains and a platform: guests walking, waiting,
// boarding and riding, the attendants at their work, the operator and
// maintenance. Bodies, strides and gestures come from people.js; what they do
// and where comes from the ride's sim, and everything about its seats, rails,
// boxes and benches from its own cast.js, as `ride`:
//  station, P, SEATS, levelAt(x,z), bodyOf(p), queueAt(d)
//  fitOf, fitted (seatfit.js), holdPoints(turn,d,tug) -> {bar, belt}: where a
//   crew member's hands take the restraint and the belt
//  down: how far closed (h) a restraint is on a ride when hands can hold it (.9)
//  phases {home, fast, top}: train phases: rolling in, the drops, over the edge
//  button(id,which) -> {p, into, down}: an attendant's button in the world and
//   which way it is pressed
//  handrail(f,x,y,z,heading,ahead) -> {k, arm} or null: a hand on the rail
//   beside a walkway or stairs; climb(f,p,{harness,size,t}): poses who is getting on
//   or off a car, false for anybody else; climbing(x,z): on the lift's stairs or slope
//  inRow(p): an evacuated rider still between the seats, rowHeading(p): how
//   they face the rail when they have frozen; socketIn(z) -> the battery's socket
//   in its car
//  points, lockSteps, outside (lockout.js), charger (evac.js), desk {W,H,
//   controls}, deskMic, room, cabinets, cabinetSpot, cabinetHandle(id),
//   cabinetHeading (which way one faces at the cabinets: pi unless given; the
//   LOCKOUT is on the wall behind)
//  benches: panels maintenance works at: {on(s), hidden(o), at(s) -> {x,y,z,h},
//   held(s) -> button or null, spot(s,button) -> world point, near}
//  calls {place: (fault,s) -> {x,y,z,h,stand,low}}
//  tools(helpers): what they carry on a ride without a battery pack:
//   {arm(f,front) -> arms while walking or standing, hold(f,by): where it is
//   then, work({s,f,c,i,t,a,id,trains,by}) -> true once it has posed them}
// Riders' hands: on the restraint's grips, on a thigh, or up in the air on
// the drops; who does what, and the crew's small habits, are invented.
import * as T from 'three'
import {Person,crewPose,tread,crewVariant,gaitPose,idlePose,gaze,lookSized} from './people.js'
import {poseRider} from './rider-pose.js'
import {dress,react} from './appearance.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const turn=(a,b)=>((b-a+pi)%(2*pi)+2*pi)%(2*pi)-pi
const noise=(a,b)=>{const q=Math.sin(a*91.7+b*47.3)*9871.37;return q-Math.floor(q)}
// What a crew member's hands do while nothing is up: never a phone.
const atEase=(i,t)=>[['',''],['clasp','clasp'],['',''],['hip',''],['clasp','clasp'],['','']][Math.floor(noise(i,Math.floor(t/9))*6)]

export function castFor(ride,{world,cam,post,panel}){
 const {station,P,SEATS,levelAt,bodyOf,holdPoints,fitOf,fitted,phases,handrail,climbing,charger,points:lockPoints,lockSteps,outside,cabinets,cabinetSpot,room}=ride,{W:deskW,H:deskH,controls}=ride.desk
 // A ride's own names: a train that stands to load; those moving slowly.
 const docked=phases.docked??'station',slow=tr=>phases.slow?phases.slow.includes(tr.phase):tr.phase==='lift'||tr.phase.startsWith('br')
 // ---- Figures, pooled.
 const pool=new Map(),freeFigs=[],riderPool=new Map(),freeRiders=[]
 function fig(key,size){
  let f=pool.get(key)
  if(!f){f=freeFigs.pop()||new Person(size.variant);world.add(f.root);f.mv=null;pool.set(key,f)}
  f.setVariant(size.variant);f.root.scale.set(...size.scale);f.root.visible=true;f.used=true
  return f
 }
 function riderFig(key,seat,size){
  let f=riderPool.get(key)
  if(!f){f=freeRiders.pop()||new Person(size.variant);riderPool.set(key,f)}
  if(f.root.parent!==seat)seat.add(f.root)
  f.root.visible=true;f.used=true
  return f
 }
 // In a headset, where there is a picture every 11 ms, everybody moves in every
 // second one, farther off in every third or fifth: some now, the others next.
 const due=(f,id,d)=>{const n=post.frame,every=d<7?2:d<20?3:5;if(n&&f.moves===id&&(n+Math.abs(Math.round(id)))%every)return false;f.moves=id;return true}
 const lone=role=>{const f=new Person(role);world.add(f.root);return f}
 const crewFigs=station.crew.map((_,i)=>lone(crewVariant('crew',i)))
 const opFig=lone(crewVariant('crew',4)),techFig=lone(crewVariant('maint')),callFig=lone(crewVariant('maint',1))
 const stick=new T.Group()
 {
  const wood=new T.MeshStandardMaterial({color:0xd9c9a0,roughness:.6}),red=new T.MeshStandardMaterial({color:0xb3221c,roughness:.6})
  const add=(m,w,h,y)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,.022),m);o.position.y=y;o.castShadow=true;stick.add(o)}
  add(wood,.05,2.02,1.01);for(const h of [48,78]){add(red,.055,.03,h*.0254);const arm=new T.Mesh(new T.BoxGeometry(.24,.02,.022),red);arm.position.set(.13,h*.0254,0);stick.add(arm)}
  stick.visible=false;world.add(stick)
 }
 const focus=V(),scale=()=>[1,1.2,1.5,1.85][post.level]
 const away=(x,y,z)=>cam.position.distanceTo(focus.set(x,y+1.3,z))*scale()

 // A guest's body and size, from their height and build.
 const sizes=new WeakMap()
 function sizeOf(p){
  let q=sizes.get(p)
  if(!q||q.tall!==p.tall){const b=p.tall?p:p.heightIn?{tall:bodyOf(p).h,kg:bodyOf(p).kg}:p;q={tall:p.tall,...lookSized(p.id,b)};sizes.set(p,q)}
  return q
 }

 // ---- How someone has moved since the last frame: metres, speed and a
 // heading that turns instead of snapping.
 function motion(f,x,z,t,heading,quick=7){
  const m=f.mv,dt=m?t-m.t:0,d=m?Math.hypot(x-m.x,z-m.z):0
  if(!m||dt<0||dt>.7||d>1.6){f.mv={x,z,t,v:0,h:heading};return {d:0,v:0,h:heading}}
  const dx=x-m.x,dz=z-m.z
  if(dt>0){m.v+=(d/dt-m.v)*(1-Math.exp(-dt*9));m.x=x;m.z=z;m.t=t;m.h+=turn(m.h,heading)*(1-Math.exp(-dt*quick))}
  return {d,dx,dz,v:m.v,h:m.h}
 }
 // Standing or walking on the ground.
 function stand(f,id,x,y,z,heading,t,o={}){
  const m=motion(f,x,z,t,heading)
  f.root.position.set(x,y,z);f.root.rotation.y=m.h
  const e=gaze(t,id,{range:.5,rest:o.look||0})
  if(m.v>.16){
   // Off the ride: some throw both arms up, some turn to whoever they rode
   // with, a wobbly one holds a hand out for balance.
   const q=o.rode,arms={};let act='walk',look=e.look*.6
   if(q){
    const s=f.height/1.75,Y=f.rest[6].y,n=Math.floor(t/2.4+noise(id,71)*5),u=noise(id,n+300),joy=(q.excitement??.5)-.3*(q.fear??.5)
    if(q.shaky>0){act='shaky';for(const [k,d] of [['L',1],['R',-1]])arms[k]={hand:V(d*.4*s,Y-(.4-.05*Math.sin(t*3+d))*s,.12),fdir:V(d*.6,-.35,.5),palm:V(0,-1,0),elbow:V(d*.8,-.5,-.4),fingers:'open'}}
    else if(u<.2*joy+.02){act='cheer';for(const [k,d] of [['L',1],['R',-1]])arms[k]={hand:V(d*.3*s,Y+(.44+.03*Math.sin(t*9+d))*s,.08),fdir:V(d*.1,1,.1),palm:V(-d*.3,0,1),elbow:V(d*.9,-.2,-.2),lift:.24,forward:.06,fingers:noise(id,72)<.5?'fist':'open'}}
    else if(u>.6)look=(noise(id,n+400)<.5?-1:1)*.75
   }
   f.transitionTo(act,t,id,.35);gaitPose(f,m.d,m.v,{look,nod:e.nod*.5,arms})
  }
  else idlePose(f,t,id,o)
 }
 // Down on their haunches (k 0 to 1), hands as given.
 function crouch(f,t,id,k,arms,o={}){
  const s=f.height/1.75,hips=f.rest[0].clone();hips.y-=.37*s*k;hips.z-=.15*s*k
  const legs={};for(const [n,d] of [['L',1],['R',-1]]){const r=f.at('foot.'+n);legs[n]={foot:V(d*(.1*s+.06*k),r.y+(d<0?.075*s*k:0),r.z+(d>0?.13:-.16)*s*k),knee:V(d*(.12+.3*k),0,1),sole:[d<0?.75*k:0,d*.12]}}
  const life=gaze(t,id,{range:.1})
  f.pose({hips,pitch:.2*k,lean:.62*k,look:o.look??life.look*.4,nod:(o.nod??.18)*k,blink:Math.sin(t*1.7+id)>.995?1:0,legs,arms})
 }
 // ---- The battery pack: hanging from the right hand at the side, or up in
 // front by its handle in the left with the right free for the plug and
 // RELEASE. Its place follows the hand (evacgear.js draws it).
 const pack={on:false,by:null,p:V(),q:new T.Quaternion()},packTurn=new T.Quaternion(),packUp=V()
 const tools=ride.tools?.({local:(f,p)=>f.root.worldToLocal(p),crouch:(...a)=>crouch(...a),pack})??null
 const packArm=(f,front)=>{if(tools)return tools.arm(f,front);const s=f.height/1.75,Y=f.rest[6].y;return front?{L:{hand:V(.03,Y-.3*s,.36*s),bar:{r:.013,slant:.1,free:.5},pinky:V(1,0,0),palm:V(0,-1,.12).normalize(),elbow:V(.8,-.7,-.2),fingers:'grip'}}
  :{R:{hand:V(-.255*s,Y-.545*s,.05),bar:{r:.013,slant:.1,free:.5},pinky:V(0,0,-1),palm:V(1,0,0),elbow:V(-.5,0,-1),fingers:'grip'}}}
 function hangPack(f,by,front,hand=front?'L':'R'){
  f.root.updateWorldMatrix(true,true);pack.on=true;pack.by=by
  if(tools)return tools.hold(f,by)
  f.root.localToWorld(pack.p.copy(f.gripPoint(hand)))
  pack.q.setFromAxisAngle(V(0,1,0),f.root.rotation.y+(front?pi:-pi/2));if(front)pack.q.multiply(packTurn.setFromAxisAngle(V(1,0,0),-.38))
  pack.p.add(packUp.set(0,-.175,0).applyQuaternion(pack.q))
 }
 // ---- A long steel bar (ride.bar: length, tip(s) -> where its far end goes
 // under a car, hook): at its balance in the right hand on the way, both hands
 // on it at work. Its place follows the hands; `tool` says where to draw it,
 // its far end at p and the rest along q's x axis.
 const tool={on:false,p:V(),q:new T.Quaternion()},toolAxis=V(),toolX=V(1,0,0)
 const barArm=f=>{const s=f.height/1.75,Y=f.rest[6].y;return {R:{hand:V(-.25*s,Y-.56*s,.05),bar:{r:.0165,slant:.1,free:.5},pinky:V(0,0,-1),palm:V(1,0,0),elbow:V(-.5,0,-1),fingers:'grip'}}}
 function carryBar(f){
  f.root.updateWorldMatrix(true,true);tool.on=true
  const h=f.root.rotation.y;toolAxis.set(-Math.sin(h),-.12,-Math.cos(h)).normalize();tool.q.setFromUnitVectors(toolX,toolAxis)
  f.root.localToWorld(tool.p.copy(f.gripPoint('R'))).addScaledVector(toolAxis,-ride.bar.length*.52)
 }
 function barWork(f,t,id,s,a){
  f.root.updateWorldMatrix(true,false)
  const size=f.height/1.75,Y=f.rest[6].y
  if(a){
   // Off its hooks, or back on them.
   const u=a.t/a.len,k=a.job==='take'?smooth(u/.55):1-smooth((u-.45)/.55),h=ride.bar.hook,at=local(f,V(h.x,h.y,h.z)),arms={}
   for(const [n,d] of [['R',-1],['L',1]])arms[n]={hand:at.clone().add(V(d*.17,0,0)),bar:{r:.0165,slant:.1,free:.6},pinky:V(d,0,0),palm:V(0,-.7,.7),from:V(d*.24*size,Y-.5*size,.08),mix:k,elbow:V(d*.7,-.7,-.3),fingers:'grip',close:smooth(k*2-1)}
   crouch(f,t,id,.35*k,arms,{nod:.3*k});return
  }
  const w=s.lever.work
  if(!w){f.transitionTo('bar',t,id,.3);idlePose(f,t,id,{arms:barArm(f),look:gaze(t,id,{range:.4}).look});carryBar(f);return}
  // Its end on the valve arm under the car, both hands leaning on the other.
  const press=smooth((w.t-.45)/.4),tip=ride.bar.tip(s,w),end=f.root.localToWorld(V(-.02,(.93-.1*press)*size,.36*size)),arms={}
  toolAxis.subVectors(end,tip).normalize();tool.on=true;tool.p.copy(tip);tool.q.setFromUnitVectors(toolX,toolAxis)
  const axis=toolAxis.clone().transformDirection(f.root.matrixWorld.clone().invert())
  for(const [n,d,at] of [['R',-1,.94],['L',1,.76]])arms[n]={hand:local(f,tip.clone().addScaledVector(toolAxis,ride.bar.length*at)),bar:{r:.0165,slant:.12,free:.5},pinky:axis.clone().negate(),palm:V(-d*.55,-.35,.75).normalize(),elbow:V(d*.85,-.3,-.35),fingers:'grip'}
  f.transitionTo('barWork',t,id,.3);crouch(f,t,id,.34+.12*press,arms,{nod:.42})
 }
 // The right hand on the pack's RELEASE (down 0 to 1).
 const releaseArm=(f,down)=>{const s=f.height/1.75,Y=f.rest[6].y,dir=V(.34,.1,.93).normalize();return {hand:V(.03+.045,Y-.3*s-.13,.36*s-.13+.02*down).addScaledVector(dir,-.165),fdir:dir,palm:V(.55,-.55,-.2).normalize(),elbow:V(-.8,-.7,-.2),fingers:{f:.32,t:.3,d:.2,th:.2,tt:.1,ad:.8}}}

 // ---- A rider walked off the train: along the row past the seats, crouched
 // and holding on, then down by the handrail (evac.js moves them).
 function evacuee(p,t){
  const y=p.y??levelAt(p.x,p.z);if(Math.hypot(p.x-cam.position.x,p.z-cam.position.z)>80)return
  const f=fig(p.id,sizeOf(p)),s=f.height/1.75,Y=f.rest[6].y;dress(f,p.id,away(p.x,y,p.z));react(f,p,t,0,p.nerves>0&&p.froze?.9:.35,0)
  const inRow=ride.inRow(p),bend=ride.bend?.(p),held=p.froze&&p.nerves>0,m=motion(f,p.x,p.z,t,held?ride.rowHeading(p):p.heading??0,inRow?5:7),up=climbing(p.x,p.z);f.root.position.set(p.x,y,p.z);f.root.rotation.y=m.h
  const rail=!inRow&&(up||noise(p.id,51)<.55)?handrail(f,p.x,y,p.z,m.h,.2):null,near=rail?.k,arms={}
  if(rail)arms[near]=rail.arm
  if(bend){
   // Ducking out from under the seats: hands low in front, for balance.
   for(const [k,d] of [['L',1],['R',-1]])arms[k]={hand:V(d*.25*s,Y-(.62+bend.drop)*s+.05*Math.sin(p.id+d+(p.x+p.z)*5),(.12+.42*Math.sin(Math.min(1.2,bend.lean)))*s),fdir:V(-d*.15,-.75,.6),palm:V(-d*.5,-.5,-.6),elbow:V(d*.7,-.3,-.6),fingers:'relaxed'}
   f.transitionTo('bent',t,p.id,.25);gaitPose(f,m.d,m.v,{lean:bend.lean,drop:bend.drop,nod:bend.nod,look:0,arms});return
  }
  if(inRow){
   // The seats are on their right: a hand on them, the other out for balance.
   arms.R={hand:V(-.33*s,Y-.42*s,.17+.05*Math.sin(p.z*9)),fdir:V(-.5,-.55,.65),palm:V(-.1,-.85,-.45),elbow:V(-.55,-.7,-.6),fingers:'lap'}
   arms.L={hand:V(.19*s,Y-.47*s,.21),fdir:V(.1,-.55,.8),palm:V(-.45,-.8,-.2),elbow:V(.4,-.8,-.6),fingers:'relaxed'}
  }
  if(held&&rail){
   const far=handrail(f,p.x,y,p.z,m.h,.42);if(far){far.arm.elbow=V(near==='L'?-.4:.4,-1,.1);arms[near==='L'?'R':'L']=far.arm}
   f.transitionTo('frozen',t,p.id,.4);crouch(f,t,p.id,.42,arms,{look:.3*Math.sin(t*.9),nod:.5});return
  }
  if(m.v>.12){f.transitionTo('walk',t,p.id,.3);gaitPose(f,m.d,m.v,{lean:inRow?.3:up?-.02:0,nod:inRow||up?.3:.05,look:0,arms})}
  else{f.transitionTo('evac wait',t,p.id,.4);const e=gaze(t,p.id,{range:.5});idlePose(f,t,p.id,{arms:{L:arms.L||{swing:.02,out:.02},R:arms.R||{swing:.02,out:.02}},look:e.look,lean:inRow?.22:0,nod:inRow?.1:0})}
 }

 // ---- Riders. The hands of rider p in seat k at this moment.
 function handsOf(p,x,k,tr,t,busy){
  if(busy.has(k)||x.pull>.05||x.h<(ride.down??.9)&&tr.phase!==docked)return {L:'lap',R:'lap'}
  const riding=p.state==='riding'&&tr.phase!==docked,brave=noise(p.id,3)
  if(p.filming)return {L:'grip',R:'grip'}
  // Stopped on the way for long: arms waved at whoever may be watching, hands
  // wrung in laps.
  if(riding&&tr.unease>.25&&tr.stuckAt!=null){
   const n=Math.floor(t/(4+3*noise(p.id,9))+noise(p.id,10)*3),u=noise(p.id,n+70)
   if(u<.16*tr.unease)return {L:'lap',R:'up'}
   return u<.55?{L:'grip',R:'grip'}:u<.8?{L:'lap',R:'grip'}:{L:'lap',R:'lap'}
  }
  // Home again: they clap and throw an arm up as the train rolls in.
  if(riding&&phases.home.includes(tr.phase)||p.rode&&tr.phase===docked&&x.lock){
   const n=Math.floor(t/2.6+noise(p.id,10)*3),u=noise(p.id,n+90),joy=(p.excitement??.5)-.4*(p.fear??.5)
   if(u<.42*joy)return {L:'clap',R:'clap'};if(u<.42*joy+.12)return {L:'grip',R:'up'}
  }
  if(riding&&phases.fast.includes(tr.phase)){
   if(brave<.26)return {L:'up',R:'up'}
   if(brave<.38)return noise(p.id,5)<.5?{L:'up',R:'grip'}:{L:'grip',R:'up'}
   return {L:'grip',R:'grip'}
  }
  if(riding&&phases.top(tr))return brave<.2?{L:'up',R:'up'}:{L:'grip',R:'grip'}
  const n=Math.floor(t/(6+5*noise(p.id,9))+noise(p.id,10)*3),u=noise(p.id,n+40)
  return u<.4?{L:'grip',R:'grip'}:u<.58?{L:'lap',R:'grip'}:u<.76?{L:'grip',R:'lap'}:u<.95||x.h<.8?{L:'lap',R:'lap'}:{L:'grip',R:'up'}
 }
 // How a rider's body sits and how the restraint lies on it, measured once on
// a spare figure (a few milliseconds each: `ahead` does one a frame, for
// guests on their way to a seat).
 const spare=new Person(0);let measured=0
 function fit(p,t,ahead){
  const size=sizeOf(p),q=fitted(size);if(q||ahead&&measured)return q
  measured++
  return fitOf(spare,size,(harness,turn=0,h='lap')=>poseRider(spare,{p,ticket:-1,size,t,bar:1,turn,harness,hands:{L:h,R:h},walk:0,g:1,look:0,floorOffset:0,standTravel:0,lean:0,moving:false,phase:0}))
 }
 function rider(p,x,k,seat,turned,own,tr,t,distance,visible,busy){
  const size=sizeOf(p),f=riderFig(p.id,seat,size),harness=own.harness
  if(!due(f,p.id,distance)){f.root.visible=visible;return}
  dress(f,p.id,distance)
  if(ride.climb?.(f,p,{harness,size,t})){f.root.visible=visible;return}
  if(f.root.rotation.x){f.root.rotation.x=0;f.transition=null}
  const riding=p.state==='riding'&&tr.phase!==docked,g=riding?1+Math.min(1.5,Math.abs(tr.v)*.05):1
  const stuck=riding&&tr.stuckAt!=null&&t-tr.stuckAt>12,worry=stuck?tr.unease||0:0
  // Where they look: round at the view and at each other on the lift, down
  // over the edge while the chain holds them, about them when nothing moves.
  const e=gaze(t,p.id,{range:stuck?.85:riding?(slow(tr)?.6:.3):.62})
  const down=riding&&phases.top(tr)?.3+.12*noise(p.id,33):tr.phase==='lift'&&riding&&!stuck?-.14*noise(p.id,34):stuck?.22*Math.max(0,Math.sin(t*.4+p.id)):0
  const drop=riding&&phases.fast.includes(tr.phase),fast=drop?Math.min(1,tr.v/22):0
  poseRider(f,{p,ticket:p.id,prop:p.filming?'phone':undefined,raise:!!p.filming,size,t,bar:Math.min(1.05,x.h+.06),turn:turned,harness,hands:handsOf(p,x,k,tr,t,busy),along:ride.along(noise(p.id,31),size.tall),walk:0,g,foot:p.feet||p.step?ride.feetOut?.(k,tr,t,p,seat):undefined,
   look:drop?0:e.look,nod:down,floorOffset:0,standTravel:0,lean:0,squint:.8*fast,moving:false,phase:0,
   // Feet swing out from what is under the knees, never back into it.
   swing:harness.bend>1?0:riding?.03+.03*Math.sin(t*2.6+k):noise(p.id,20)<.35?.04+.04*Math.sin(t*(1.6+noise(p.id,21))+p.id):0,kick:.02})
  react(f,p,t,(!riding||slow(tr))&&Math.abs(e.look)>.3?.6:0,Math.max(fast,.75*worry,riding&&phases.edge?.(tr)?.55:0),drop?.8:0)
  f.root.visible=visible
 }

 // ---- The seat's grips as a crew member at a seat reaches them.
 const local=(f,p)=>f.root.worldToLocal(p)
 const heading=(f,seat,v)=>v.transformDirection(seat.matrixWorld).applyQuaternion(f.root.quaternion.clone().invert())
 function seatHands(f,seat,turned,a,tug){
  seat.updateWorldMatrix(true,false);f.root.updateWorldMatrix(true,false)
  const hold=(d,key)=>{const h=holdPoints(turned,d,tug)[key];return {at:local(f,seat.localToWorld(h.at)),axis:heading(f,seat,h.axis),r:h.r}}
  // Facing the rider: the left hand takes the rider's right-hand grip.
  let L=hold(-1,'bar'),R=hold(1,'bar');if(L.at.x<R.at.x)[L,R]=[R,L]
  // The right hand then lets go, comes out round the bar and takes the belt.
  // Opening an empty seat it is the other way round: the belt first, then
  // both hands on the restraint on its way up.
  const u=a.t/a.len,k=a.kind==='open'?1-smooth((u-.38)/.1):smooth((u-.5)/.09)*(1-smooth((u-.955)/.045)),belt=hold(1,'belt'),off=Math.sin(pi*k)
  const at=R.at.clone().lerp(belt.at,k);at.z-=.11*off;at.x-=.03*off
  const near=k>.5?belt:R,open=Math.min(1,Math.abs(k-.5)*2)
  return {hands:{L:L.at,R:at},bars:{L:{r:L.r,axis:L.axis,slant:.12,palm:V(-.55,0,.83)},R:{r:near.r,axis:R.axis.clone().lerp(belt.axis,k).normalize(),slant:.12,palm:V(.55+.25*k,0,.83-.25*k).normalize(),close:smooth((open-.45)/.5)}}}
 }

 // ---- The platform crew.
 function attendant(s,c,i,t,trains,hidden){
  const f=crewFigs[i],y=c.y??P,a=c.action,hold=c.holding,id=1000+i
  f.root.visible=!hidden;dress(f,undefined,away(c.x,y,c.z))
  // Whom a sign is for: the booth, or somebody else (station.signalTo).
  const eyes=station.signalTo?.(c)??station.console,booth=Math.atan2(eyes.x-c.x,eyes.z-c.z)
  const press=hold?{id:hold,button:'enable'}:a?.kind==='panel'?a:null
  // Holding ENABLE they stand side-on, the button at arm's length beside them,
  // and turn their head and shoulders to what they watch.
  let turned=0,side=0
  if(hold){
   const q=station.panels[hold],to=Math.atan2(q.at.x-c.x,q.at.z-c.z),d=turn(to,q.watch)
   side=to+Math.sign(d)*Math.min(Math.abs(d),1.62);turned=turn(side,q.watch)
  }
  const facing=hold?side:a?c.heading:c.signal&&c.signal!=='cross'&&!c.path.length?booth:c.heading
  const m=motion(f,c.x,c.z,t,facing,9)
  f.root.position.set(c.x,y,c.z);f.root.rotation.y=m.h
  const o={signal:c.signal?{clear:'clear',stop:'stop',open:'release',fist:'point',cross:'cross'}[c.signal]:'',signalT:t-(c.signalAt??0),seat:-1,down:c.down||0}
  // Holding a button for it, they give the thumb straight up instead where the
  // ride wants that (station.holdHigh).
  if(c.signal==='clear'&&station.thumbsOut){if(press&&station.holdHigh)o.high=true;else o.toward=turn(m.h,booth)}
  // A hand up to the booth: seen (c.nodAt, where a ride gives signs from there).
  const nod=t-(c.nodAt??1e9)
  if(nod>=0&&nod<2.2&&!c.signal&&!a&&!hold&&m.v<.2){
   const u=smooth(nod/.45)*smooth((2.2-nod)/.45),s0=f.height/1.75;f.transitionTo('nod',t,id,.25)
   f.root.rotation.y=motion(f,c.x,c.z,t,booth,9).h
   return void idlePose(f,t,id,{arms:{R:{hand:V(-.3,1.02+.68*u,.14+.1*u).multiplyScalar(s0),fdir:V(-.05,2*u-1,.25),palm:V(0,.1,1),elbow:V(-.8,-.7,-.25),fingers:'open'}},look:0,nod:-.03})
  }
  const e=gaze(t,id,{range:.4})
  const carrying=s.packWork?.by===i,out=y!==P,barIn=!!ride.bar&&s.lever.by===i
  if(m.v>.2&&!a&&!hold&&!c.signal){
   const arms={...carrying?packArm(f,false):barIn?barArm(f):{}};
   if(out){const q=handrail(f,c.x,y,c.z,facing,.2);if(q&&!arms[q.k])arms[q.k]=q.arm}
   f.transitionTo('walk',t,id,.3);gaitPose(f,m.d,m.v,{look:e.look*.7,lean:(out&&Math.abs(c.y-(c.wasY??c.y))>.002?.06:0)+.85*(c.stoop||0),drop:.3*(c.stoop||0),nod:-.3*(c.stoop||0),arms});c.wasY=c.y
   if(barIn)carryBar(f)
   if(carrying)hangPack(f,i,false);return
  }
  // Whatever the hands do, feet that go somewhere take steps: ahead as in a
  // walk, along the train or backwards in small ones.
  const afoot=()=>{
   const h=f.root.rotation.y,x=m.dx||0,z=m.dz||0,on=x*Math.sin(h)+z*Math.cos(h),off=x*Math.cos(h)-z*Math.sin(h)
   if(m.v>.35&&on>.75*Math.hypot(on,off))o.gait={d:m.d,v:m.v};else o.tread=tread(f,off,on)
   return o
  }
  // An empty restraint brought down again with one hand, the bar in the other.
  if(a?.kind==='shut'&&ride.bar){
   const q=trains[a.train]?.[Math.floor(a.k/SEATS)]?.seats[a.k%SEATS],u=a.t/a.len
   if(q){const g=seatHands(f,q.seat,q.turned??0,{t:0,len:1},0),b=barArm(f).R;crewPose(f,{...afoot(),seat:a.k,hands:{L:g.hands.L,R:barIn?b.hand:g.hands.R},bars:{L:g.bars.L,R:barIn?{r:.0165,axis:b.pinky.clone().negate(),palm:b.palm,slant:.1}:g.bars.R},reach:smooth(u/.25)*(1-smooth((u-.88)/.12)),look:0},t);if(barIn)carryBar(f);return}
  }
  if(barIn&&a?.kind!=='panel'||a?.kind==='tool'){barWork(f,t,id,s,a?.kind==='tool'?a:null);if(barIn&&a?.kind==='tool'&&a.t<a.len*.5)carryBar(f);return}
  if(a?.kind==='evac'||carrying||s.evac&&(out||c.guide)){evacWork(s,f,c,i,t,a?.kind==='evac'?a:null,carrying,id,trains);return}
  if(press){
   afoot()
   const q=ride.button(press.id,press.button)
   f.root.updateWorldMatrix(true,false);o.pressAt=local(f,q.p)
   if(q.into)o.pressInto=q.into.applyAxisAngle(V(0,1,0),-f.root.rotation.y)
   if(hold){o.twist=Math.max(-.32,Math.min(.32,turned*.35));o.look=Math.max(-1.05,Math.min(1.05,turned-.8*o.twist))+e.look*.2}else o.look=.2*Math.sign(o.pressAt.x)
   crewPose(f,o,t);return
  }
  if(a?.kind==='check'||a?.kind==='open'){
   // At a train that rolls on meanwhile they go along with it, step by step.
   afoot();delete o.gait
   const st=a.train!=null?s.trains[a.train]:s.stationTrain,k=a.k,q=st&&trains[s.trains.indexOf(st)][Math.floor(k/SEATS)].seats[k%SEATS]
   if(q){const u=a.t/a.len;o.seat=k;Object.assign(o,seatHands(f,q.seat,q.turned??0,a,st.seats?.[k]?.tug||0));if(a.kind==='open'){o.reach=smooth(u/.14)*(1-smooth((u-.84)/.16));o.beltPull=.5*Math.max(0,Math.sin((u-.14)/.24*pi))}else{o.reach=smooth(u/.12)*(1-smooth((u-.93)/.07)*.5);o.beltPull=.6*Math.max(0,Math.sin((u-.58)/.37*pi))}o.look=0;crewPose(f,o,t);return}
  }
  if(a?.kind==='clean'||a?.kind==='belt'){
   afoot();const buckle=a.kind==='belt',w=t*5.2
   o.seat=0;o.reach=smooth(a.t/.5)*(1-smooth((a.t-a.len+.4)/.4))
   o.hands=buckle?{R:V(-.07+.012*Math.sin(a.t*9),.9+.02*Math.sin(a.t*6),.5),L:V(.08,.89,.5)}:{R:V(-.05+.17*Math.sin(w),1.02+.06*Math.cos(w*.7),.52+.05*Math.cos(w)),L:V(.24,1.2,.42)}
   crewPose(f,o,t);return
  }
  if(a?.kind==='measure'){
   stick.visible=true;stick.position.set(c.x+Math.sin(m.h)*.5,P,c.z+Math.cos(m.h)*.5);stick.rotation.y=m.h
   afoot();o.seat=0;o.reach=.75;o.hands={R:V(-.02,1.16,.5),L:V(.05,1.42,.48)};crewPose(f,o,t);return
  }
  // Talking to a guest: one hand explains, the other rests.
  if(a?.kind==='talk'){
   afoot();const n=Math.floor(t/1.9+i),w=t*2.1,g=noise(i,n);o.seat=0;o.reach=smooth(a.t/.45)*(1-smooth((a.t-a.len+.45)/.45))*(.62+.2*g)
   o.hands={R:V(-.17+.12*Math.sin(w)*g,1.1+.1*Math.sin(w*.7+1),.42+.05*Math.cos(w)),L:V(.17,1.0+.03*Math.sin(w*.4),.34)};o.look=e.look*.2;crewPose(f,o,t);return
  }
  if(c.signal||o.down){afoot();o.look=e.look*.3;crewPose(f,o,t);return}
  idlePose(f,t,id,{gesture:atEase(i,t),look:e.look*.4})
 }

 // A hand at the LOCKOUT switch or its holder: at, from lockout.js.
 const lockHand=(f,q)=>{f.root.updateWorldMatrix(true,false);const p=local(f,V(q.x,q.y,q.z));p.z-=.045;return {pressAt:p,reach:0,seat:-1}}
 const lockJob={lockTake:'holder',lockOn:'switch',lockOff:'switch',lockHang:'holder'}
 // ---- Their work in an evacuation (evac.js says what and when).
 const sock=V()
 function evacWork(s,f,c,i,t,a,carrying,id,trains){
  const e=s.evac,w0=s.packWork,size=f.height/1.75,Y=f.rest[6].y,u=a?a.t/a.len:0,in01=smooth(u/.16)*(1-smooth((u-.86)/.14)),job=a?.job
  const low=(d,x,y,z)=>({hand:V(d*x*size,y*size,z*size),fdir:V(-d*.25,-.75,.6),palm:V(-d*.85,-.2,-.45),elbow:V(d*.8,-.3,-.5),fingers:'grip'})
  if(lockJob[job])return void crewPose(f,lockHand(f,lockPoints.booth[lockJob[job]].at),t)
  // A ride's own tools blend into their own poses.
  if(tools?.work({s,f,c,i,t,a,id,trains,by:i}))return
  // idlePose without arms of its own changes over by itself.
  if(job==='shut'&&a.seat==null&&!(f.mv.v>.12))return void idlePose(f,t,id,{gesture:['',''],lean:.1})
  const by=e?.file.find(w=>!w.done&&Math.hypot(w.x-c.x,w.z-c.z)<1.5)
  if(!by&&!job&&!carrying)return void idlePose(f,t,id,{gesture:atEase(i,t),look:gaze(t,id,{range:.5}).look})
  f.transitionTo('evac:'+(job||(carrying?'pack':'stand')),t,id,.35)
  if(job==='strap'||job==='strapOff'){
   // Pumping the ratchet, or letting it off.
   const w=.5+.5*Math.sin(t*(job==='strap'?7:3));crouch(f,t,id,in01,{R:low(-1,.05,.3+.2*w*in01,.55),L:low(1,.14,.26,.56)});return
  }
  if(job==='board'||job==='boardOff'){
   // Set down over the rails, or lifted off them.
   const h=job==='board'?1-smooth(u*1.3):smooth((u-.3)*1.5);crouch(f,t,id,(1-h)*in01,{R:low(-1,.26,.24+.62*h,.52),L:low(1,.26,.24+.62*h,.52)});return
  }
  if(job==='shut'){
   // At each seat the same two hands as in a check in the station: the vest
   // down, then the belt.
   const q=a.seat!=null&&trains[e.train]?.[a.r]?.seats[a.seat]
   if(q){const u=a.u;crewPose(f,{seat:a.r*SEATS+a.seat,...seatHands(f,q.seat,q.turned??0,{t:u,len:1},s.evacTrain.seats[a.r*SEATS+a.seat].tug||0),reach:smooth(u/.15)*(1-smooth((u-.93)/.07)*.5),beltPull:.6*Math.max(0,Math.sin((u-.58)/.37*pi)),look:0},t);return}
   const m=f.mv;if(m.v>.12)gaitPose(f,m.d??m.v/30,m.v,{lean:a.in?.12:.05,nod:.1,arms:{}});else idlePose(f,t,id,{lean:.1});return
  }
  if(job==='take'||job==='hang'){
   // One hand on its handle, the other under its corner.
   const at=charger.at;f.root.updateWorldMatrix(true,false);const h=local(f,V(at.x,at.y+.175,at.z)),k=job==='take'?smooth(u/.6):1-smooth((u-.4)/.6),arms={}
   arms.R={hand:h.clone(),bar:{r:.013,slant:.1,free:.7},pinky:V(-1,0,0),palm:V(0,-.86,.5),from:V(-.22*size,Y-.5*size,.1),mix:k,elbow:V(-.6,-.7,-.4),fingers:'grip',close:smooth(k*2-1)}
   arms.L={hand:h.clone().add(V(.2,-.3,-.1)),fdir:V(-.35,.1,.93),palm:V(-.9,.35,0),from:V(.22*size,Y-.5*size,.1),mix:k,elbow:V(.7,-.7,-.3),fingers:'open'}
   // It hangs low, under the window: down to it with bent knees.
   crouch(f,t,id,.62*in01,arms,{nod:.22*k});if(carrying)hangPack(f,i,false,'R');return
  }
  if(job==='plug'||job==='unplug'){
   // Down to the socket at the end of the row, the pack beside them.
   const car=trains[w0?.train??e?.train]?.[a.r]?.car,arms={}
   if(car){f.root.updateWorldMatrix(true,false);car.updateWorldMatrix(true,false);local(f,car.localToWorld(sock.copy(ride.socketIn(c.z))));const dir=sock.clone().sub(V(-.12,Y*.62,.2)).normalize();arms.R={hand:sock.clone().addScaledVector(dir,-.1),fdir:dir,palm:V(.8,-.4,0),elbow:V(-.8,-.3,-.4),fingers:'grip',from:V(-.22*size,Y-.45*size,.1),mix:in01}}
   arms.L={hand:V(.26*size,.62*size+.12*(1-in01),.22),bar:{r:.013,slant:.1,free:.5},pinky:V(0,0,-1),palm:V(-1,0,0),elbow:V(.6,0,-1),fingers:'grip'}
   crouch(f,t,id,in01*.95,arms);hangPack(f,i,false,'L');return
  }
  if(carrying){
   // Waiting with it, or RELEASE held down, eyes on the row.
   const on=job==='release',arms=packArm(f,true);if(on||w0.plug!=null)arms.R=releaseArm(f,on?1:0)
   const watch=gaze(t,id,{range:.35});idlePose(f,t,id,{arms,look:on?0:watch.look,nod:on?.34:.12,lean:.04});hangPack(f,i,true);return
  }
  // Beside the row: a hand out to whoever comes past, the other on the rail.
  if(by){
   const arms={},h=Math.atan2(by.x-c.x,by.z-c.z),d=turn(f.root.rotation.y,h),k=d>=0?1:-1
   arms[k>0?'L':'R']={hand:V(k*.33*size,Y-.27*size+.02*Math.sin(t*2),.36*size),fdir:V(k*.45,.12,.85),palm:V(-k*.25,.85,.1),elbow:V(k*.7,-.8,-.3),fingers:'open'}
   idlePose(f,t,id,{arms:{L:arms.L||{swing:.02,out:.02},R:arms.R||{swing:.02,out:.02}},look:Math.max(-1,Math.min(1,d)),nod:.12});return
  }
  idlePose(f,t,id,{arms:{L:{swing:.02,out:.02},R:{swing:.02,out:.02}},look:gaze(t,id,{range:.5}).look})
 }

 // ---- The operator: hands on the desk, reaching for whatever is pressed.
 const press=V()
 function operator(s,t,hidden,ui,trains){
  const o=s.op,f=opFig,atDesk=ride.atDesk?.(o)??(Math.abs(o.x-station.console.x)<.5&&Math.abs(o.z-station.console.z)<.3),id=1010
  f.root.visible=!hidden;if(hidden){f.mv=null;return}
  dress(f,undefined,away(o.x,o.y,o.z))
  const m=motion(f,o.x,o.z,t,atDesk?ride.deskHeading??pi:o.heading,8)
  // Close up to the panel, on a ride whose own spot is further back (deskStep).
  const near=ride.deskStep?f.near=Math.max(0,Math.min(1,(f.near??0)+(atDesk&&m.v<.2?1:-1)*Math.min(.05,Math.abs(t-(f.nearT??t)))/.45)):0;f.nearT=t
  const up=near*near*(3-2*near)*(ride.deskStep??0)
  f.root.position.set(o.x+Math.sin(m.h)*up,o.y,o.z+Math.cos(m.h)*up);f.root.rotation.y=m.h
  // On the stool at the panel, where a ride has one: every pose below from there.
  const sat=ride.sitting?.(s)
  const carrying=s.packWork?.by==='op',barIn=!!ride.bar&&s.lever.by==='op'
  if(m.v>.2){f.transitionTo('walk',t,id,.3);gaitPose(f,m.d,m.v,{arms:carrying?packArm(f,false):barIn?barArm(f):{}});if(carrying)hangPack(f,'op',false);if(barIn)carryBar(f);return}
  if(barIn&&!atDesk){barWork(f,t,id,s);return}
  // Locking out, or taking it off again.
  const lock=s.role!=='operator'&&s.lockout?.booth.work.op?.step
  if(lock)return void crewPose(f,lockHand(f,lockPoints.booth[lockSteps[lock].where].at),t)
  // Both hands up and clear of the panel, for somebody who crosses the track.
  if(s.handsOff?.on&&atDesk){f.transitionTo('sign',t,id,.2);return void crewPose(f,{signal:'handsup',signalT:t-s.handsOff.at,seat:-1,look:0,sit:sat},t)}
  // A sign from the booth to the platform: arms crossed, or a thumb up.
  const q=s.signShown
  if(q){f.transitionTo('sign',t,id,.2);return void crewPose(f,{signal:q.kind==='off'?'stop':'clear',signalT:t-q.at,seat:-1,look:0,sit:sat},t)}
  if(!atDesk){
   if(carrying&&tools){if(!tools.work({s,f,c:o,i:'op',t,a:null,id,trains,by:'op'})){f.transitionTo('pack',t,id,.35);idlePose(f,t,id,{arms:packArm(f,true)});hangPack(f,'op',true)}}
   else if(carrying){const arms=packArm(f,true);const q=s.packWork;if(q.plug!=null)arms.R=releaseArm(f,q.holding?1:0);f.transitionTo('pack',t,id,.35);idlePose(f,t,id,{arms,nod:q.holding?.34:.1});hangPack(f,'op',true)}
   else idlePose(f,t,id)
   return
  }
  f.root.updateWorldMatrix(true,false)
  const spot=q=>{if(ride.controlSpot)press.copy(ride.controlSpot(q));else panel.mount.localToWorld(press.set((q.x-.5)*deskW,(.5-q.y)*deskH,26));return local(f,press.clone())}
  const talking=s.pa&&t-s.pa.at<Math.min(9,s.pa.text.length/16),mic=ride.deskMic
  const both=s.desk.dispatchL&&s.desk.dispatchR,last=s.touched&&t-s.touched.at<.9&&controls.find(q=>q.id===s.touched.id)
  const rest=k=>({hand:V(k*.26,1.0,.3),fdir:V(-k*.25,-.25,1),palm:V(0,-1,.05),elbow:V(k*.7,-.5,-.7),fingers:'relaxed'})
  // The index finger goes down on it: the wrist as far off as the fingertip
  // reaches (along the hand, out of the palm, toward the thumb's side).
  const reachTo=q=>{const p=spot(q),k=p.x>=0?1:-1,fdir=V(-k*.05,-.74,.67).normalize(),palm=V(-k*.1,-.67,-.74).normalize();return {k,arm:{hand:p.addScaledVector(fdir,-.159).add(V(k*.032,0,0)),fdir,palm,elbow:V(k*.75,-.6,-.5),forward:.12,fingers:{f:.2,t:.3,d:.18,th:.45,tt:.5,ad:.3,point:1}}}}
  const arms={L:rest(1),R:rest(-1)}
  // How far they have to lean in for a hand to get there.
  const leanTo=(least,...sides)=>{
   let l=least
   for(const n of sides){
    const w=arms[n].hand,h=f.rest[0],sh=f.rest[n==='L'?6:13],up=sh.y-h.y,arm=(f.len['upperarm.'+n]+f.len['forearm.'+n])*.97,y0=h.y-(sat?.u>0?sat.u*Math.max(0,h.y-sat.top-.1*f.height/1.75):0),z0=-(sat?.u>0?sat.back*sat.u:0)
    while(l<.8&&Math.hypot(w.x-sh.x-(n==='L'?.055:-.055),w.y-y0-up*Math.cos(l*.85),w.z-z0-up*Math.sin(l*.85))>arm)l+=.02
   }
   return l
  }
  let lean=.07
  if(both){for(const n of ['dispatchL','dispatchR']){const r=reachTo(controls.find(q=>q.id===n));arms[r.k>0?'L':'R']=r.arm}lean=leanTo(.16,'L','R')}
  else if(last){const r=reachTo(last),n=r.k>0?'L':'R';arms[n]=r.arm;lean=leanTo(.16,n)}
  else if(talking){const r=mic.clone();local(f,r);arms.L={hand:r.add(V(.02,.07,-.13)),fdir:V(0,-.55,.83),palm:V(-.1,-.8,-.6),elbow:V(.8,-.5,-.5),fingers:{f:.4,t:.4,d:.3,th:.2,tt:.2,ad:.9}};lean=.16+.16*(sat?.u??0)}
  else if(noise(5,Math.floor(t/11))<.4)arms.L={swing:.02,out:.02}
  // Eyes: the platform to their left (or as the ride has it), the desk, the lift.
  const n=Math.floor(t/3.4),looks=ride.deskLooks??[1.05,.9,0,.25,1.1,-.45],look=last||both?0:looks[Math.floor(noise(8,n)*6)],prev=looks[Math.floor(noise(8,n-1)*6)],u=smooth((t/3.4-n)*3.4/.45)
  f.transitionTo('desk:'+(both?'both':last?last.id:talking?'mic':arms.L.hand?'rest':'one'),t,id,.22)
  idlePose(f,t,id,{arms,look:last||both||talking?0:prev+(look-prev)*u,nod:(last||both||look===0?.3:.03)-(sat?.u??0)*.06,lean,sit:sat})
 }

 // ---- Maintenance in the electrical room, at a panel, and on a call.
 let fieldAt=null
 const cabinetIds=new Set(cabinets.map(c=>c.id)),front=ride.cabinetHeading??pi,right=front?1:-1
 function panelTech(s,t,o){
  // In the electrical room at the LOCKOUT switch and its holder.
  if(s.roomTech){
   const q=s.roomTech,mine=s.op.y<1&&Math.hypot(s.op.x-q.x,s.op.z-q.z)<.6,x=q.x-(mine?.66*right:0);fieldAt=null
   dress(techFig,undefined,away(x,room.floor,q.z));techFig.root.visible=true;techFig.root.position.set(x,room.floor,q.z)
   const m=motion(techFig,x,q.z,t,pi-front,8);techFig.root.rotation.y=m.h
   if(m.v>.2){techFig.transitionTo('walk',t,1020,.3);return gaitPose(techFig,m.d,m.v,{})}
   return q.at?crewPose(techFig,lockHand(techFig,q.at),t):idlePose(techFig,t,1020)
  }
  // At the cabinets under the station: along the row, a hand on each switch.
  if(s.field?.at&&cabinetIds.has(s.field.at)){
   const to=cabinetSpot(s.field.at),mine=s.op.y<1&&Math.hypot(s.op.x-to.x,s.op.z-to.z)<.6
   to.x+=.12*right;if(mine)to.x+=.62*right
   if(!fieldAt||fieldAt.t>t||t-fieldAt.t>1)fieldAt={...to,t}
   const far=to.x-fieldAt.x,dt=t-fieldAt.t;fieldAt.t=t;if(Math.abs(far)>.02)fieldAt.x+=Math.sign(far)*Math.min(Math.abs(far),1.3*dt)
   dress(techFig,undefined,away(fieldAt.x,fieldAt.y,fieldAt.z));techFig.root.visible=true;techFig.root.position.set(fieldAt.x,fieldAt.y,fieldAt.z)
   const m=motion(techFig,fieldAt.x,fieldAt.z,t,Math.abs(far)>.1?Math.sign(far)*pi/2:front,8);techFig.root.rotation.y=m.h
   if(m.v>.2){techFig.transitionTo('walk',t,1020,.3);return gaitPose(techFig,m.d,m.v,{})}
   if(!s.field.press)return idlePose(techFig,t,1020)
   const q=ride.cabinetHandle(s.field.press);return crewPose(techFig,{pressAt:V((fieldAt.x-q.x)*right,q.y-fieldAt.y,(fieldAt.z-q.z)*right),reach:0,seat:-1},t)
  }
  fieldAt=null;techFig.root.visible=false
  const q=ride.benches.find(q=>q.on(s));if(!q||q.hidden(o))return
  const w=q.at(s);if(Math.hypot(s.op.x-w.x,s.op.z-w.z)<1.4&&Math.abs(s.op.y-w.y)<2)return
  techFig.root.visible=true;dress(techFig,undefined,away(w.x,w.y,w.z));techFig.root.position.set(w.x,w.y,w.z);techFig.root.rotation.y=w.h
  const on=q.held(s);if(!on)return idlePose(techFig,t,1020)
  techFig.root.updateWorldMatrix(true,false);crewPose(techFig,{pressAt:local(techFig,q.spot(s,on)),reach:0,seat:-1},t)
 }
 let called=null,meFig=null
 function onCall(s,t,o){
  const f=s.faults.find(f=>f.active&&f.here)??(s.visit?.here&&s.stationTrain?{at:'visit'}:null)
  // Out by the track only behind their own lock (lockout.js).
  const q=f&&(!outside.has(f.at)||s.lockedOut(s.techId??'maintenance'))&&ride.calls[f.at]?.(f,s)
  callFig.root.visible=!!q&&!(o.mode==='crest'&&f.at==='top');if(!q){callFig.mv=called=null;return}
  dress(callFig,undefined,away(q.x,q.y,q.z))
  // Walks from one place to the next at the same level.
  if(!called||called.y!==q.y||Math.hypot(called.x-q.x,called.z-q.z)>16||t<called.t||t-called.t>1)called={x:q.x,y:q.y,z:q.z,t}
  const far=Math.hypot(q.x-called.x,q.z-called.z),dt=t-called.t;called.t=t
  if(far>.02){const k=Math.min(1,1.75*dt/far);called.x+=(q.x-called.x)*k;called.z+=(q.z-called.z)*k}
  const m=motion(callFig,called.x,called.z,t,far>.25?Math.atan2(q.x-called.x,q.z-called.z):q.h,8)
  callFig.root.position.set(called.x,called.y,called.z);callFig.root.rotation.y=m.h
  if(m.v>.2){callFig.transitionTo('walk',t,1021,.3);gaitPose(callFig,m.d,m.v,{});return}
  if(q.stand){
   const u=smooth((.5+.5*Math.sin(t*.35)-.2)*3);return crewPose(callFig,{reach:u,seat:-1,hands:{R:V(-.12+.02*Math.sin(t*4),1.2,.42),L:V(.14,1.16,.4)}},t)
  }
  // Down at a wheel: a torch in one hand, the other on the cover.
  if(q.low){const s0=callFig.height/1.75;return crouch(callFig,t,1021,1,{R:{hand:V(-.1*s0+.03*Math.sin(t*1.1),.62*s0,.44*s0),fdir:V(.1,-.1,1),palm:V(.6,-.6,0),elbow:V(-.8,-.4,-.3),fingers:'grip'},L:{hand:V(.13*s0,(.46+.03*Math.sin(t*2.3))*s0,.5*s0),fdir:V(0,-.3,1),palm:V(-.3,-.9,0),elbow:V(.8,-.3,-.3),fingers:'open'}},{nod:.3+.08*Math.sin(t*.7)})}
  // Leaning in, both hands on the job, now and then straightening up.
  const u=.5+.5*Math.sin(t*.35),work=smooth((u-.2)*3)
  crewPose(callFig,{reach:work,seat:0,hands:{R:V(-.1+.03*Math.sin(t*4.1),.92+.03*Math.cos(t*5.3),.45),L:V(.13,.95+.02*Math.sin(t*1.7),.43)}},t)
 }

 const cheers=[['hair',''],['','hip'],null,null,null,null,null,null]
 return {
  opFig,crewFigs,techFig,callFig,pack,tool,
  get fieldAt(){return fieldAt},
  begin(){measured=0;for(const f of riderPool.values())f.used=false},
  // Seats someone's hands are on, by the train in the station.
  busy(s,tr){const b=new Set();for(const c of s.crews)if(c.action?.kind==='check'&&(c.action.train!=null?s.trains[c.action.train]:s.stationTrain)===tr)b.add(c.action.k);return b},
  rider,fit,
  endRiders(){for(const [k,f] of riderPool)if(!f.used){f.root.visible=false;f.root.removeFromParent();riderPool.delete(k);freeRiders.push(f)}},
  draw(s,t,{mode,trains,ui,eyes=mode==='booth'}){
   for(const f of pool.values())f.used=false
   const place=(p,x,y,z,heading,o)=>{
    if(Math.hypot(x-cam.position.x,z-cam.position.z)>80)return
    const f=fig(p.id,sizeOf(p)),d=away(x,y,z);if(!due(f,p.id,d))return
    dress(f,p.id,d);react(f,p,t,p.chat?.6:0)
    stand(f,p.id,x,y,z,heading,t,o)
   }
   for(const p of s.line?.people||[]){const q=ride.queueAt(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading)}
   for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading)}
   for(const lane of s.lanes)for(const p of lane)place(p,p.x,P,p.z,p.heading??0,s.leaning?.w===p?{lean:.5*smooth((s.time-s.leaning.at)/.7)*(s.leaning.back?1-smooth((s.time-s.leaning.back)/.6):1),arms:{L:{hand:V(.2,1.02,.42),fdir:V(-.3,-.2,1),palm:V(0,-1,0),fingers:'grip'},R:{hand:V(-.16,1.2,.75),fdir:V(0,.05,1),palm:V(.4,-1,0),fingers:'open'}}}:undefined)
   for(const p of s.walkers)if(p.state==='evac')evacuee(p,t);else if(p.openingBelt!=null)place(p,p.x,levelAt(p.x,p.z),p.z,ride.rowHeading(p),{lean:.38,nod:.3,arms:{L:{hand:V(.09,.93,.42),fdir:V(-.5,-.4,.8),palm:V(-.7,-.3,-.2),fingers:'grip'},R:{hand:V(-.07,.94,.43),fdir:V(.5,-.4,.8),palm:V(.7,-.3,-.2),fingers:'grip'}}})
   else place(p,p.x,levelAt(p.x,p.z,p.y),p.z,p.heading??0,{gesture:p.filming?['','phone']:p.rode&&cheers[Math.floor(noise(p.id,Math.floor(t/5))*8)]||undefined,rode:p.rode&&p.state==='leave'?p:null})
   for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
   stick.visible=false;pack.on=tool.on=false
   crewFigs.forEach((f,i)=>{if(i>=s.crews.length)f.root.visible=false})
   s.crews.forEach((c,i)=>attendant(s,c,i,t,trains,Math.max(0,s.playerCrew)===i&&mode==='platform'))
   operator(s,t,eyes,ui,trains)
   panelTech(s,t,{mode});onCall(s,t,{mode})
   // The player as maintenance, seen from another camera.
   const me=ride.player?.(s,mode);if(me||meFig){meFig??=lone(crewVariant('maint',2));meFig.root.visible=!!me;if(me){const y=me.y??P;dress(meFig,undefined,away(me.x,y,me.z));const m=motion(meFig,me.x,me.z,t,me.heading??0,8);meFig.root.position.set(me.x,y,me.z);meFig.root.rotation.y=m.h;if(m.v>.2){meFig.transitionTo('walk',t,1022,.3);gaitPose(meFig,m.d,m.v,{})}else idlePose(meFig,t,1022)}}
  }
 }
}
