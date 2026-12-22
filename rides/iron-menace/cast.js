// Everyone on Iron Menace: guests walking, waiting, boarding and riding, the
// platform attendants at their work, the operator and maintenance. Bodies,
// strides and gestures come from engine/people.js; what they do and where
// comes from the sim. Riders' hands: on the vest's horns, on a thigh, or up
// in the air on the drop; who does what, and the crew's small habits, are
// invented.
import * as T from 'three'
import {Person,crewPose,crewVariant,gaitPose,idlePose,gaze,lookSized} from '../../engine/people.js'
import {poseRider} from '../../engine/rider-pose.js'
import {dress,react} from '../../engine/appearance.js'
import {holdPoints} from './train.js'
import {fitOf,fitted} from './fit.js'
import {wallSpots} from './wallpanels.js'
import {station,levelAt} from './platform.js'
import {bodyOf} from './guests.js'
import {path as queuePath} from './queue.js'
import {P,CARS,SEATS,rowOffset,seatZ,at,zones,lipS} from './track.js'
import {W as deskW,H as deskH,controls} from './desk.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const turn=(a,b)=>((b-a+pi)%(2*pi)+2*pi)%(2*pi)-pi
const noise=(a,b)=>{const q=Math.sin(a*91.7+b*47.3)*9871.37;return q-Math.floor(q)}

export function makeCast({world,cam,post,panel,panelY,transfer,crest}){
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
 const lone=role=>{const f=new Person(role);world.add(f.root);return f}
 const crewFigs=station.crew.map((_,i)=>lone(crewVariant('crew')+i%2))
 const opFig=lone(crewVariant('crew')+1),maint=Math.max(crewVariant('maint'),crewVariant('maintenance'))
 const techFig=lone(maint<0?crewVariant('crew'):maint),callFig=lone(maint<0?crewVariant('crew'):maint)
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
  if(dt>0){m.v+=(d/dt-m.v)*(1-Math.exp(-dt*9));m.x=x;m.z=z;m.t=t;m.h+=turn(m.h,heading)*(1-Math.exp(-dt*quick))}
  return {d,v:m.v,h:m.h}
 }
 // Standing or walking on the ground.
 function stand(f,id,x,y,z,heading,t,o={}){
  const m=motion(f,x,z,t,heading)
  f.root.position.set(x,y,z);f.root.rotation.y=m.h
  const e=gaze(t,id,{range:.5,rest:o.look||0})
  if(m.v>.16){f.transitionTo('walk',t,id,.3);gaitPose(f,m.d,m.v,{look:e.look*.6,nod:e.nod*.5})}
  else idlePose(f,t,id,o)
 }

 // ---- Riders. The hands of rider p in seat k at this moment.
 function handsOf(p,x,k,tr,t,busy){
  if(busy.has(k)||x.pull>.05)return {L:'lap',R:'lap'}
  const riding=p.state==='riding'&&tr.phase!=='station',brave=noise(p.id,3)
  if(riding&&['drop','course'].includes(tr.phase)){
   if(brave<.26)return {L:'up',R:'up'}
   if(brave<.38)return noise(p.id,5)<.5?{L:'up',R:'horn'}:{L:'horn',R:'up'}
   return {L:'horn',R:'horn'}
  }
  if(riding&&['crest','hold'].includes(tr.phase))return brave<.2?{L:'up',R:'up'}:{L:'horn',R:'horn'}
  const n=Math.floor(t/(6+5*noise(p.id,9))+noise(p.id,10)*3),u=noise(p.id,n+40)
  return u<.4?{L:'horn',R:'horn'}:u<.58?{L:'lap',R:'horn'}:u<.76?{L:'horn',R:'lap'}:u<.95||x.h<.8?{L:'lap',R:'lap'}:{L:'horn',R:'up'}
 }
 // How a rider's body sits and how the restraint lies on it, measured once on
// a spare figure (a few milliseconds each: `ahead` does one a frame, for
// guests on their way to a seat).
 const spare=new Person(0);let measured=0
 function fit(p,t,ahead){
  const size=sizeOf(p),q=fitted(size);if(q||ahead&&measured)return q
  measured++
  return fitOf(spare,size,harness=>poseRider(spare,{p,ticket:-1,size,t,bar:1,turn:0,harness,hands:{L:'lap',R:'lap'},walk:0,g:1,look:0,floorOffset:0,standTravel:0,lean:0,moving:false,phase:0}))
 }
 function rider(p,x,k,seat,turned,own,tr,t,distance,visible,busy){
  const size=sizeOf(p),f=riderFig(p.id,seat,size),harness=own.harness
  dress(f,p.id,distance)
  const riding=p.state==='riding'&&tr.phase!=='station',g=riding?1+Math.min(1.5,Math.abs(tr.v)*.05):1
  const e=gaze(t,p.id,{range:riding?.3:.62})
  const drop=riding&&(tr.phase==='drop'||tr.phase==='course'),fast=drop?Math.min(1,tr.v/22):0
  poseRider(f,{p,ticket:p.id,size,t,bar:Math.min(1.05,x.h+.06),turn:turned,harness,hands:handsOf(p,x,k,tr,t,busy),along:Math.max(.46,Math.min(.85,.64+.34*(noise(p.id,31)-.5)+(size.tall?(1.72-size.tall)*.9:0))),walk:0,g,
   look:drop?0:e.look,floorOffset:0,standTravel:0,lean:0,squint:.8*fast,moving:false,phase:0,
   // Feet swing out from the guard under the knees, never back into it.
   swing:harness.bend>1?0:riding?.03+.03*Math.sin(t*2.6+k):noise(p.id,20)<.35?.04+.04*Math.sin(t*(1.6+noise(p.id,21))+p.id):0,kick:.02})
  react(f,p,t,!riding&&Math.abs(e.look)>.3?.6:0,fast,0)
  f.root.visible=visible
 }

 // ---- The seat's grips as a crew member at a seat reaches them.
 const local=(f,p)=>f.root.worldToLocal(p)
 const heading=(f,seat,v)=>v.transformDirection(seat.matrixWorld).applyQuaternion(f.root.quaternion.clone().invert())
 function seatHands(f,seat,turned,a,tug){
  seat.updateWorldMatrix(true,false);f.root.updateWorldMatrix(true,false)
  const hold=(d,key)=>{const h=holdPoints(turned,d,tug)[key];return {at:local(f,seat.localToWorld(h.at)),axis:heading(f,seat,h.axis),r:h.r}}
  // Facing the rider: the left hand takes the rider's right-hand horn.
  let L=hold(-1,'horn'),R=hold(1,'horn');if(L.at.x<R.at.x)[L,R]=[R,L]
  // The right hand then lets go, comes out round the horn and takes the belt.
  const u=a.t/a.len,k=smooth((u-.5)/.09)*(1-smooth((u-.955)/.045)),belt=hold(1,'belt'),off=Math.sin(pi*k)
  const at=R.at.clone().lerp(belt.at,k);at.z-=.11*off;at.x-=.03*off
  const near=k>.5?belt:R,open=Math.min(1,Math.abs(k-.5)*2)
  return {hands:{L:L.at,R:at},bars:{L:{r:L.r,axis:L.axis,slant:.12,palm:V(-.55,0,.83)},R:{r:near.r,axis:R.axis.clone().lerp(belt.axis,k).normalize(),slant:.12,palm:V(.55+.25*k,0,.83-.25*k).normalize(),close:smooth((open-.45)/.5)}}}
 }

 // ---- The platform crew.
 function attendant(s,c,i,t,trains,hidden){
  const f=crewFigs[i],y=c.y??P,a=c.action,hold=c.holding,id=1000+i
  f.root.visible=!hidden;dress(f,undefined,away(c.x,y,c.z))
  const booth=Math.atan2(station.console.x-c.x,station.console.z-c.z)
  const press=hold?{id:hold,button:'enable'}:a?.kind==='panel'?a:null
  // Holding ENABLE they stand side-on, the button at arm's length beside them,
  // and turn their head and shoulders to what they watch.
  let turned=0,side=0
  if(hold){
   const q=station.panels[hold],to=Math.atan2(q.at.x-c.x,q.at.z-c.z),d=turn(to,q.watch)
   side=to+Math.sign(d)*Math.min(Math.abs(d),1.62);turned=turn(side,q.watch)
  }
  const facing=hold?side:a?c.heading:c.signal&&!c.path.length?booth:c.heading
  const m=motion(f,c.x,c.z,t,facing,9)
  f.root.position.set(c.x,y,c.z);f.root.rotation.y=m.h
  const o={signal:c.signal?{clear:'clear',stop:'stop',open:'release',fist:'point'}[c.signal]:'',signalT:t-(c.signalAt??0),seat:-1}
  const e=gaze(t,id,{range:.4})
  if(m.v>.2&&!a&&!hold&&!c.signal){f.transitionTo('walk',t,id,.3);gaitPose(f,m.d,m.v,{look:e.look*.7});return}
  if(press){
   const at=station.panels[press.id].at,out=press.id.startsWith('front')?-.045:.045
   f.root.updateWorldMatrix(true,false)
   o.pressAt=local(f,V(at.x+out,P+panelY+wallSpots[press.button]/1e3,at.z))
   if(press.button!=='airGates')o.pressInto=V(-Math.sign(out),0,0).applyAxisAngle(V(0,1,0),-f.root.rotation.y)
   if(hold){o.twist=Math.max(-.32,Math.min(.32,turned*.35));o.look=Math.max(-1.05,Math.min(1.05,turned-.8*o.twist))+e.look*.2}else o.look=.2*Math.sign(o.pressAt.x)
   crewPose(f,o,t);return
  }
  if(a?.kind==='check'){
   const st=s.stationTrain,k=a.k,q=st&&trains[s.trains.indexOf(st)][Math.floor(k/SEATS)].seats[k%SEATS]
   if(q){const u=a.t/a.len;o.seat=k;Object.assign(o,seatHands(f,q.seat,q.turned??0,a,st.seats?.[k]?.tug||0));o.reach=smooth(u/.12)*(1-smooth((u-.93)/.07)*.5);o.beltPull=.6*Math.max(0,Math.sin((u-.58)/.37*pi));o.look=0;crewPose(f,o,t);return}
  }
  if(a?.kind==='clean'||a?.kind==='lever'){
   const lift=a.kind==='lever',w=t*5.2
   o.seat=0;o.reach=smooth(a.t/.5)*(1-smooth((a.t-a.len+.4)/.4))
   o.hands=lift?{R:V(-.12,.98+.05*Math.max(0,Math.sin(a.t*3)),.46),L:V(.2,1.12,.4)}:{R:V(-.05+.17*Math.sin(w),1.02+.06*Math.cos(w*.7),.52+.05*Math.cos(w)),L:V(.24,1.2,.42)}
   crewPose(f,o,t);return
  }
  if(a?.kind==='measure'){
   stick.visible=true;stick.position.set(c.x+Math.sin(m.h)*.5,P,c.z+Math.cos(m.h)*.5);stick.rotation.y=m.h
   o.seat=0;o.reach=.75;o.hands={R:V(-.02,1.16,.5),L:V(.05,1.42,.48)};crewPose(f,o,t);return
  }
  if(c.signal){o.look=e.look*.3;crewPose(f,o,t);return}
  idlePose(f,t,id,{gesture:[['',''],['clasp','clasp'],['',''],['hip',''],['clasp','clasp'],['','']][Math.floor(noise(i,Math.floor(t/9))*6)],look:e.look*.4})
 }

 // ---- The operator: hands on the desk, reaching for whatever is pressed.
 const press=V()
 function operator(s,t,hidden,ui){
  const o=s.op,f=opFig,atDesk=Math.abs(o.x-station.console.x)<.5&&Math.abs(o.z-station.console.z)<.3,id=1010
  f.root.visible=!hidden;if(hidden){f.mv=null;return}
  dress(f,undefined,away(o.x,o.y,o.z))
  const m=motion(f,o.x,o.z,t,atDesk?pi:o.heading,8)
  f.root.position.set(o.x,o.y,o.z);f.root.rotation.y=m.h
  if(m.v>.2){f.transitionTo('walk',t,id,.3);gaitPose(f,m.d,m.v,{});return}
  if(!atDesk){idlePose(f,t,id);return}
  f.root.updateWorldMatrix(true,false)
  const spot=q=>{panel.mount.localToWorld(press.set((q.x-.5)*deskW,(.5-q.y)*deskH,26));return local(f,press.clone())}
  const both=s.desk.dispatchL&&s.desk.dispatchR,last=s.touched&&t-s.touched.at<.9&&controls.find(q=>q.id===s.touched.id)
  const rest=k=>({hand:V(k*.26,1.0,.3),fdir:V(-k*.25,-.25,1),palm:V(0,-1,.05),elbow:V(k*.7,-.5,-.7),fingers:'relaxed'})
  const reachTo=q=>{const p=spot(q),k=p.x>=0?1:-1;return {k,arm:{hand:p.add(V(k*.015,.085,-.11)),fdir:V(-k*.05,-.62,.78),palm:V(-k*.1,-.78,-.62),elbow:V(k*.75,-.6,-.5),forward:.12,fingers:{f:.5,t:.6,d:.3,th:.2,tt:.2,ad:.9}}}}
  const arms={L:rest(1),R:rest(-1)}
  if(both){for(const n of ['dispatchL','dispatchR']){const r=reachTo(controls.find(q=>q.id===n));arms[r.k>0?'L':'R']=r.arm}}
  else if(last){const r=reachTo(last);arms[r.k>0?'L':'R']=r.arm}
  else if(noise(5,Math.floor(t/11))<.4)arms.L={swing:.02,out:.02}
  // Eyes: the platform to their left, the desk, the lift.
  const n=Math.floor(t/3.4),look=last||both?0:[1.05,.9,0,.25,1.1,-.45][Math.floor(noise(8,n)*6)],prev=[1.05,.9,0,.25,1.1,-.45][Math.floor(noise(8,n-1)*6)],u=smooth((t/3.4-n)*3.4/.45)
  f.transitionTo('desk:'+(both?'both':last?last.id:arms.L.hand?'rest':'one'),t,id,.22)
  idlePose(f,t,id,{arms,look:last||both?0:prev+(look-prev)*u,nod:last||both||look===0?.3:.03,lean:last||both?.16:.07})
 }

 // ---- Maintenance at the transfer panel, and on a call.
 function panelTech(s,t,z0,hidden,hiddenTop){
  const near=Math.hypot(s.op.x-transfer.x,s.op.z-transfer.z-z0)<1.4
  const show=(on,x,y,z)=>{techFig.root.visible=on;if(on){dress(techFig,undefined,away(x,y,z));techFig.root.position.set(x,y,z);techFig.root.rotation.y=0};return on}
  if(s.crest.enabled){
   // At the top of the lift.
   const x=crest.x-.1,z=crest.z-.68,on=s.crest.forward?'forward':s.crest.reverse?'reverse':null
   if(!show(!hiddenTop&&Math.hypot(s.op.x-crest.x,s.op.z-crest.z)>=1.4,x,crest.deck,z))return
   if(!on)return idlePose(techFig,t,1020)
   const [bx,by]=crest.spot(on)
   return crewPose(techFig,{pressAt:V(crest.x-bx/1000-x,crest.y+by/1000-crest.deck,crest.z-.05-z),reach:0,seat:-1},t)
  }
  const x=transfer.x-.1,z=transfer.z-.62+z0,q=s.transfer
  if(!show(s.transfer.enabled&&!hidden&&!near,x,transfer.deck,z))return
  const on=['move','forward','reverse'].find(k=>q[k])
  if(!on){idlePose(techFig,t,1020);return}
  const [bx,by]=transfer.spot(on)
  crewPose(techFig,{pressAt:V(transfer.x-bx/1000-x,transfer.y+by/1000-transfer.deck,transfer.z-.05+z0-z),reach:0,seat:-1},t)
 }
 const calls={
  lift:()=>({x:at(zones.chain[0]).x-1.2,y:P-.13,z:1.75,h:pi/2}),bay:()=>({x:2,y:.06,z:15.6,h:0}),
  floor:()=>({x:3.1,y:P,z:-1.7,h:0}),brakes:()=>({x:-19.6,y:P-.13,z:1.75,h:pi}),transfer:()=>({x:-8,y:P-.13,z:1.75,h:pi}),
  seat:f=>({x:rowOffset(Math.floor((f.seat??0)/SEATS))+.7,y:P,z:Math.max(-1.1,Math.min(1.1,seatZ((f.seat??0)%SEATS))),h:-pi/2})
 }
 function onCall(s,t){
  const f=s.faults.find(f=>f.active&&f.here),q=f&&calls[f.at]?.(f)
  callFig.root.visible=!!q;if(!q){callFig.mv=null;return}
  dress(callFig,undefined,away(q.x,q.y,q.z))
  callFig.root.position.set(q.x,q.y,q.z);callFig.root.rotation.y=q.h
  // Leaning in, both hands on the job, now and then straightening up.
  const u=.5+.5*Math.sin(t*.35),work=smooth((u-.2)*3)
  crewPose(callFig,{reach:work,seat:0,hands:{R:V(-.1+.03*Math.sin(t*4.1),.92+.03*Math.cos(t*5.3),.45),L:V(.13,.95+.02*Math.sin(t*1.7),.43)}},t)
 }

 return {
  opFig,crewFigs,
  begin(){measured=0;for(const f of riderPool.values())f.used=false},
  // Seats someone's hands are on, by the train in the station.
  busy(s,tr){const b=new Set();if(tr===s.stationTrain)for(const c of s.crews)if(c.action?.kind==='check')b.add(c.action.k);return b},
  rider,fit,
  endRiders(){for(const [k,f] of riderPool)if(!f.used){f.root.visible=false;f.root.removeFromParent();riderPool.delete(k);freeRiders.push(f)}},
  draw(s,t,{mode,trains,ui}){
   for(const f of pool.values())f.used=false
   const place=(p,x,y,z,heading,o)=>{
    if(Math.hypot(x-cam.position.x,z-cam.position.z)>80)return
    const f=fig(p.id,sizeOf(p))
    dress(f,p.id,away(x,y,z));react(f,p,t,p.chat?.6:0)
    stand(f,p.id,x,y,z,heading,t,o)
   }
   for(const p of s.line?.people||[]){const q=queuePath.at(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading)}
   for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading)}
   for(const lane of s.lanes)for(const p of lane)place(p,p.x,P,p.z,p.heading??0)
   for(const p of s.walkers)place(p,p.x,levelAt(p.x,p.z),p.z,p.heading??0)
   for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
   stick.visible=false
   crewFigs.forEach((f,i)=>{if(i>=s.crews.length)f.root.visible=false})
   s.crews.forEach((c,i)=>attendant(s,c,i,t,trains,Math.max(0,s.playerCrew)===i&&mode==='platform'))
   operator(s,t,mode==='booth',ui)
   panelTech(s,t,transfer.shift(s),mode==='transfer',mode==='crest');onCall(s,t)
  }
 }
}
