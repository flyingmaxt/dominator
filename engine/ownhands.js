// The player's own hands, from their eyes, for any ride: work gloves
// with the tool each check and each step takes (handtools.js), a key at a
// gate's lock, a flashlight in the left hand; and bare hands for the crossing
// (cross.js): both off the panel, or an arm out across the track.
import * as T from 'three'
import {FirstHands,pinches} from './firsthand.js'
import {crewVariants} from './people.js'
import {makeHandtools,toolFor} from './handtools.js'
import {lockWork} from './gates.js'
import {progress} from './gateworks.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},{sin,cos,max,min,PI:pi}=Math
const flicker=t=>8+4*sin(t*9)+2*sin(t*23)
export function makeOwnhands({world,cam,S,gateworks,gateById,placeOf,pointById}){
 const {M,canvasTex}=S,kit=makeHandtools({M,canvasTex}),lampKit=makeHandtools({M,canvasTex}),root=new T.Group();root.userData.keep=true;world.add(root)
 let gloved=null,bare=null,held=null,rest=0,clock=0,face='',torchUp=0
 const pair=g=>{if(g?gloved:bare)return g?gloved:bare;const h=new FirstHands({variant:g?crewVariants('maint')[0]:crewVariants('crew')[4],gloves:g||null});h.root.visible=false;root.add(h.root);return g?gloved=h:bare=h}
 const f=V(),R=V(),U=V(),goal=V(),at=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),m4=new T.Matrix4(),e1=new T.Euler(),p1=V(),p2=V()
 const look=()=>{f.set(0,0,-1).applyQuaternion(cam.quaternion);R.set(1,0,0).applyQuaternion(cam.quaternion);U.set(0,1,0).applyQuaternion(cam.quaternion)}
 const frame=(r,u,z)=>cam.position.clone().addScaledVector(R,r).addScaledVector(U,u).addScaledVector(f,-z),way=(r,u,z)=>R.clone().multiplyScalar(r).addScaledVector(U,u).addScaledVector(f,-z)
 // A tool's hands, out of its own space into the world.
 const out=(t,time,u)=>{const l=t.hands(time,u),o={};t.g.updateMatrixWorld(true);for(const s of ['R','L']){if(!l[s])continue;const h=o[s]={...l[s]};h.at=V(...h.at).applyMatrix4(t.g.matrixWorld);for(const k of ['axis','palm','fdir'])if(h[k])h[k]=V(...h[k]).transformDirection(t.g.matrixWorld)}return o}
 // The surface the eyes meet on the way to a spot that lies inside a part: the
 // tool stops there. Looked for once per spot, and again after a lean.
 const ray=new T.Raycaster(),face3={key:null,eye:V(1e9),at:0,back:0};let solid=null
 function surface(key,to,now){
  if(face3.key===key&&(face3.eye.distanceToSquared(cam.position)<.02||now-face3.at<300))return face3.back
  if(!solid||now-solid.at>9000){solid={at:now,l:[]};world.traverseVisible(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.geometry.index!==undefined&&!Array.isArray(o.material)&&!o.material.transparent&&o.material.depthTest!==false&&!o.material.alphaTest)solid.l.push(o)});const own=new Set();root.traverse(o=>own.add(o));solid.l=solid.l.filter(o=>!own.has(o))}
  const d=to.clone().sub(cam.position),l=d.length();ray.set(cam.position,d.normalize());ray.near=Math.max(.05,l-.3);ray.far=l+.02;const h=ray.intersectObjects(solid.l,false)[0]
  Object.assign(face3,{key,at:now,back:h?Math.max(0,l-h.distance):0});face3.eye.copy(cam.position);return face3.back
 }
 // The work somebody is at, and what with.
 function task(s){
  const g=s.gauge,d=g?.d,q=g?.q;if(!g||g.kind==='gate')return null
  if(g.kind==='check'){const i=g.item??s.nextItem(g.p);return i?{id:toolFor(null,i.tool,i.type),p:g.p,item:i,g}:null}
  if(!q||q.k==='part'||q.k==='cab')return null;const p=pointById[d.p],i=p.items.find(i=>i.id===d.item);return {id:toolFor(q,q.tool,i?.type),p,item:i,g,d,q}
 }
 function reading(s,w,busy){
  const {g,d,q}=w;let text='—',share=0
  if(g.kind==='check'){const r=s.sheet[g.p.id],l=r?.last&&r.reads[r.last];if(busy){text=flicker(s.time).toFixed(1);share=.3+.5*g.share}else if(l){text=(l.text.match(/-?\d+(\.\d+)?/)||[''])[0]||'OK';share=.6}}
  else if(q.k==='tune'){text=d.st.v?.toFixed(q.goal[1]-q.goal[0]<1?2:1)??'—';share=((d.st.v??0)-q.range[0])/(q.range[1]-q.range[0])}
  else if(q.k==='pick'){const last=d.st.reads?.findLast(r=>r!=null);text=d.st.at!=null?flicker(s.time).toFixed(1):last?(last.match(/-?\d+(\.\d+)?/)||['OL'])[0]:'—'}
  else{text=busy?flicker(s.time).toFixed(1):'—';share=g.share}
  return [text,share]
 }
 function tool(s,ms){
  const w=task(s),id=w&&(kit.has(w.id)?w.id:'hands');if(id!==held){if(held)kit.get(held).g.visible=false;held=id;rest=0;if(id)root.add(kit.get(id).g)}
  if(!id)return null
  const t=kit.get(id),busy=s.gripping||!!s.turning||w.d?.st.at!=null;t.g.visible=true
  rest+=((busy?1:0)-rest)*(1-Math.exp(-ms/130));clock+=busy?ms/1000:0;const u=smooth(rest)
  // At rest in front of the chest; at work with its tip where the work is, as
  // far as an arm and a step of leaning reach.
  const hold=frame(...t.rest);q2.copy(cam.quaternion);at.copy(hold)
  if(w.item){
   const a=placeOf(s,w.p,w.item);goal.set(a.x,a.y,a.z);const back=busy||rest>.05?surface(w.p.id+w.item.id,goal,performance.now()):0,d=f.clone().copy(goal).sub(cam.position),l=d.length()-back;d.normalize();const reach=min(l-.02,.68)-(t.away||0);goal.copy(cam.position).addScaledVector(d,max(.3,reach))
   // Its own axes: back toward the eyes, up as the head is up.
   m4.lookAt(cam.position,goal,U);q2.slerp(q1.setFromRotationMatrix(m4),u);at.lerp(goal,u)
  }
  if(t.low)q2.multiply(q1.setFromEuler(e1.set(t.low[0]*u,t.low[1]*u,0,'YXZ')))
  const o=t.move?.(clock,u)??{};p1.set(...(o.p??[0,0,0]));if(o.r){q1.setFromEuler(e1.set(...o.r,'XYZ'));if(o.about){p2.set(...o.about);p1.add(p2).sub(p2.clone().applyQuaternion(q1))}}
  t.g.position.copy(at).add(p1.applyQuaternion(q2));t.g.quaternion.copy(q2);if(o.r)t.g.quaternion.multiply(q1)
  if(t.show){const [a,b]=reading(s,w,busy);if(a+b!==face){face=a+b;t.show(a,b)}}
  return {hands:out(t,clock,u),lit:!!t.light&&u>.4,light:!!t.light}
 }
 // At a lock: the right hand with the key, the left on the lock or the gate;
 // then both pull the bolt or the chain and the right one swings the gate.
 function lock(s){
  const g=gateById[s.gauge.g.id??s.gauge.g],w=s.unlocking;if(!g||!w)return null
  const {p,out:n}=gateworks.lockAt(g.id),marks=Object.fromEntries(lockWork[g.lock].marks.map(([a,b])=>[b,a])),e=progress(s,g),pad=g.lock==='padlock',far=g.lock==='prosafe'?.053:.043
  // Beside the gate, as whoever stands at it sees it.
  const side=R.clone().addScaledVector(n,-R.dot(n)).normalize(),high=pad?V().crossVectors(side,n).normalize():V(0,1,0);if(!pad&&high.dot(U)<0)high.negate();const towards=cam.position.clone().sub(p).setY(0).normalize()
  const key=smooth((e-marks.key+.13)/.13),turn=smooth((e-marks.turn+.02)/.1)*pi/2,off=marks.bolt??marks.shackle??marks.swing,o={}
  if(e<off-.01&&e>0){
   const k=q1.setFromAxisAngle(n,(pad?-1:-1)*turn*.9),bow=p.clone().addScaledVector(n,far+(1-key)*.16);if(1-key>.02)bow.addScaledVector(side,(1-key)*.1).addScaledVector(U,-(1-key)*.1)
   const fd=pad?side.clone().multiplyScalar(-.55).addScaledVector(n,-.62).addScaledVector(towards,-.35):n.clone().multiplyScalar(-.75).addScaledVector(side,-.55).addScaledVector(high,.35),pl=pad?side.clone().multiplyScalar(-.55).addScaledVector(towards,-.5).addScaledVector(n,.4):side.clone().multiplyScalar(-.7).addScaledVector(high,-.55).addScaledVector(n,-.1)
   o.R={at:bow,fdir:fd.applyQuaternion(k),palm:pl.applyQuaternion(k),pinch:pinches.key}
  }else if(e<marks.swing-.04){
   // Bolt, shackle or chain.
   const c=p.clone().addScaledVector(side,.05).addScaledVector(U,pad?.05:-.03);if(pad)c.y+=.03*sin(e*40);o.R={at:c.addScaledVector(towards,.03),fdir:way(-.62,.5,-.6),palm:way(-.55,-.35,-.6),pinch:pinches.thin}
  }else{
   // A push on the frame of the leaf, as far as the arm goes along.
   const c=p.clone().addScaledVector(side,.1).addScaledVector(U,.1);if(c.distanceTo(cam.position)<.95)o.R={at:c.addScaledVector(towards,.045).addScaledVector(U,-.09),fdir:way(-.15,.95,-.2),palm:way(-.1,-.1,-1),fingers:'open'}
  }
  if(g.lock!=='guard'&&(pad?e<marks.swing-.02:e<off)){const b=pad?p.clone().addScaledVector(n,-.036):p.clone().addScaledVector(side,-.13).addScaledVector(U,-.05)
   o.L=pad?{at:b.addScaledVector(side,-.012).addScaledVector(towards,.016),fdir:way(.62,.42,-.62),palm:way(.35,-.1,-.8),pinch:pinches.thin}:{at:b.addScaledVector(towards,.05).addScaledVector(U,-.07),fdir:way(.12,.95,-.2),palm:way(.05,-.1,-1),fingers:{f:.12,t:.16,d:.1,th:-.02,tt:.1,td:.05,ad:.3}}}
  return {hands:o}
 }
 const bothUp=t=>({R:{at:frame(.27+.004*sin(t*1.7),-.075,-.5),fdir:way(.1,1,.1),palm:way(-.12,.05,-1),fingers:{f:.03,t:.09,d:.05,th:-.12,tt:.04,td:.02,ad:.05}},L:{at:frame(-.27,-.07+.004*sin(t*1.5),-.5),fdir:way(-.1,1,.1),palm:way(.12,.05,-1),fingers:{f:.04,t:.1,d:.06,th:-.12,tt:.04,td:.02,ad:.05}}})
 // An arm out at the other side, the hand waving across.
 const across=t=>({R:{at:frame(.13+.05*sin(t*3.2),-.09,-.62),fdir:way(-.12+.1*sin(t*3.2),.32,-1),palm:way(-1,-.15,0),fingers:{f:.03,t:.08,d:.05,th:-.05,tt:.05,td:.02,ad:.6}}})
 return {
  kit,get hands(){return {gloved,bare}},
  // Whether the tool in the hand is a light that shines.
  update(s,{ms,mode,torch,at:own}){
   const wrench=s.wrench&&(mode==='mech'||mode==='booth'&&s.role==='operator'),dt=min(.1,ms/1000),t=s.time;let g=null,b=null,lit=false,lone=false;if(!wrench&&!gloved?.root.visible&&!bare?.root.visible&&!s.passage?.mine&&!s.handsOff?.on){if(held){kit.get(held).g.visible=false;held=null}return false}
   look()
   const show=mode==='booth'&&s.role==='operator'&&s.handsOff?.on,ask=s.passage?.mine&&s.passage.phase!=='go'&&own
   if(wrench&&!show){
    const r=s.gauge?.kind==='gate'?lock(s):null;if(r&&held){kit.get(held).g.visible=false;held=null}
    const k=r??tool(s,ms);look();g=k?.hands??null;lit=!!k?.lit;lone=!!k?.light
    if(ask)g={...g,...across(t)}
   }else{if(held){kit.get(held).g.visible=false;held=null}if(show)s.wrench?g=bothUp(t):b=bothUp(t);else if(ask&&mode==='platform')b=across(t)}
   // A light on: in the left hand, as long as that one is free.
   const l=lampKit.get('light'),on=!!(wrench&&torch&&!show&&!g?.L&&!lone);torchUp+=((on?1:0)-torchUp)*(1-Math.exp(-ms/120));l.g.visible=torchUp>.05;if(l.g.visible){
    root.add(l.g);l.g.position.copy(frame(-.19,-.17-.3*(1-smooth(torchUp)),-.56));const a=f.clone().addScaledVector(R,.12).normalize();m4.lookAt(V(),a,U);l.g.quaternion.setFromRotationMatrix(m4);l.g.updateMatrixWorld(true)
    if(on)(g??={}).L={at:V(0,0,.22).applyMatrix4(l.g.matrixWorld),axis:V(0,0,1).transformDirection(l.g.matrixWorld),palm:way(.2,1,0),r:.0135}
   }
   if(wrench||gloved)pair(true).pose(cam,g,dt);if(b||bare)pair(false).pose(cam,b,dt)
   return lit
  }
 }
}
// Going down on a knee or up a ladder the eyes stay on the work: the view turns
// by as much as the work moved in it.
export function keepSight(look,q,from,to){
 const at=e=>{const x=q.x-e.x,z=q.z-e.z,d=Math.hypot(x,z);return {d,yaw:Math.atan2(x,z),pitch:Math.atan2(q.y-e.y,Math.max(.12,d))}},a=at(from),b=at(to)
 if(a.d>.12&&b.d>.12)look.yaw+=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))
 look.pitch+=b.pitch-a.pitch
}
