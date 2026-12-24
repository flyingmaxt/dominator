// The lockout switches with their hasps, padlocks and holders in 3D
// (lockout.js), modelled on the player's three photos: a rotary disconnect
// with a red bar handle sunk in a tall yellow ring that has a slot in its
// side, a scissor hasp of plated steel with red vinyl tabs and six holes, and
// red Zenex safety padlocks with a tall shackle, their DANGER label and a
// brass key. Sizes are the makers' usual ones for such parts; the holder, the
// nameplates and the box in the electrical room are made up. Millimetres,
// x right, y up, z out of the face, in a frame at each switch and holder.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const hooks=[-128,-74,-20,34],haspX=112      // where they hang on the holder
const pi=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const flatten=g=>g.index?g.toNonIndexed():g
const merged=l=>mergeGeometries(l.map(flatten))
const roundRect=(w,h,r,x=0,y=0)=>{const s=new T.Shape(),a=x-w/2,b=y-h/2;s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.absarc(a+w-r,b+r,r,-pi/2,0);s.lineTo(a+w,b+h-r);s.absarc(a+w-r,b+h-r,r,0,pi/2);s.lineTo(a+r,b+h);s.absarc(a+r,b+h-r,r,pi/2,pi);s.lineTo(a,b+r);s.absarc(a+r,b+r,r,pi,pi*1.5);return s}
const holed=(s,x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,pi*2,true);s.holes.push(p);return s}
const slab=(s,depth,bevel=.5,z=0)=>new T.ExtrudeGeometry(s,{depth:depth-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:18}).translate(0,0,z+bevel)
const box=(w,h,d,x,y,z,r=.8)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)).translate(x,y,z)
// Round about z: points [radius, height].
const lathe=(p,seg=56,from=0,to=2*pi)=>new T.LatheGeometry(p.map(([r,h])=>new T.Vector2(r,h)),seg,from,to).rotateX(pi/2)

// ---- The parts.
export const jaw=19
const ringX=-40,ringZ=26,droop=.17     // the hasp's jaw and how it hangs in the switch
export function haspParts(){
 // Drawn hanging: the jaw's middle at the origin, the tabs below.
 const plate=k=>{
  const s=new T.Shape();s.absarc(0,0,28,-.62,pi+.62);s.bezierCurveTo(-15*k,-31,-13,-36,-12,-50);s.lineTo(12,-50);s.bezierCurveTo(13,-36,15*k,-31,28*Math.cos(-.62),28*Math.sin(-.62))
  return holed(holed(holed(s,0,0,jaw),-24,-5,1.5),24,-5,1.5)
 }
 const steel=[slab(plate(1.25),1.7,.3,-1.8),slab(plate(1.1),1.7,.3,.1)]
 // The rivet in its pressed dish, the seam where the two jaws lap and the
 // step across each arm.
 steel.push(lathe([[0,4.6],[3,4.4],[5,3.4],[5.6,1.6]],24).translate(0,-34,0),lathe([[8.2,2.4],[8.8,2.1],[9.4,1.6]],28).translate(0,-34,0))
 for(const k of [-1,1])steel.push(box(9.4,.8,.5,k*23.5,.5,1.95,.2))
 steel.push(box(.8,9,.6,-9,21.6,1.95,.2).rotateZ(.12))
 const tabs=roundRect(37,49,7,0,-73);for(const x of [-9,9])for(const y of [-58,-72.5,-87])holed(tabs,x,y,4.7)
 return {steel:merged(steel),vinyl:slab(tabs,6.2,1.9,-3.1)}
}
export const leg=11,hang=38,tall=47,lift=9           // the padlock: half its shackle's width, its reach, the body
export function lockParts(){
 // The top of the shackle's inside at the origin, the body hanging below.
 const path=new T.CurvePath();path.add(new T.LineCurve3(V(-leg,-hang-22,0),V(-leg,3-leg,0)))
 const arc=[];for(let i=0;i<=14;i++){const a=pi-i*pi/14;arc.push(V(Math.cos(a)*leg,3-leg+Math.sin(a)*leg,0))}
 const line=[V(-leg,-hang-22,0),V(-leg,-hang+8,0),...arc,V(leg,-hang+8,0),V(leg,-hang-5,0)]
 const curve=new T.CatmullRomCurve3(line,false,'catmullrom',.08)
 const shackle=merged([new T.TubeGeometry(curve,64,3,12),new T.SphereGeometry(3,12,8).translate(leg,-hang-5,0)])
 const body=merged([new RoundedBoxGeometry(38,tall,19,4,3.6).translate(0,-hang-tall/2,0),lathe([[0,1.2],[5.2,1.2],[5.6,.2]],20).rotateX(pi/2).translate(0,-hang-tall,0)])
 const face=new T.PlaneGeometry(33,42).translate(0,-hang-tall/2,9.58),back=new T.PlaneGeometry(33,42).rotateY(pi).translate(0,-hang-tall/2,-9.58)
 // The key: a big six-sided head on a short blade.
 const k=new T.Shape(),y=-hang-tall;k.moveTo(-3.6,y+8);k.lineTo(-3.6,y-4);k.lineTo(-8.5,y-6);k.lineTo(-11.5,y-14);k.lineTo(-9.5,y-23);k.lineTo(-5,y-27);k.lineTo(5,y-27);k.lineTo(9.5,y-23);k.lineTo(11.5,y-14);k.lineTo(8.5,y-6);k.lineTo(3.6,y-4);k.lineTo(3.6,y+8)
 const key=slab(holed(k,0,y-21,2.8),2.3,.5,-1.15)
 return {body,face:merged([face,back]),shackle,key}
}
function switchParts(){
 const gap=.2,yellow=[slab(roundRect(84,84,8),5,.9),
  lathe([[41.6,4],[41.4,15]],64,pi*1.5+gap,2*pi-2*gap),lathe([[37.6,15],[37.6,4]],64,pi*1.5+gap,2*pi-2*gap),
  lathe([[41.4,15],[40.8,34.6],[40.2,35.8],[38.8,36.2],[37.6,35.6],[37.6,15],[41.4,15]],72)]
 for(const k of [-1,1])yellow.push(box(4,1,11,-39.6*Math.cos(gap),-k*39.6*Math.sin(gap),9.5,.3))
 // The handle, turning as one: its rim inside the ring, the floor with the
 // holes the hasp goes through at OFF, and the grip across it.
 const floor=new T.Shape();floor.absarc(0,0,35,0,pi*2);for(const k of [-1,1]){const p=new T.Path();p.absellipse(k*29,0,5.4,7.6,0,pi*2,true);floor.holes.push(p)}
 const red=[lathe([[37.2,6],[37.2,34.4],[36.2,34.8],[35,34],[34.6,13]],64),slab(floor,2.4,.3,11)]
 const grip=new T.Shape();grip.moveTo(-14.5,12);grip.lineTo(-13,34);grip.quadraticCurveTo(-12.6,36.6,-10,36.6);grip.lineTo(10,36.6);grip.quadraticCurveTo(12.6,36.6,13,34);grip.lineTo(14.5,12)
 red.push(new T.ExtrudeGeometry(grip,{depth:62,bevelEnabled:true,bevelSize:1.2,bevelThickness:2.4,bevelOffset:-1.2,bevelSegments:3}).translate(0,0,-31).rotateX(pi/2))
 // The pointed end and the ribs a hand grips by.
 const tip=new T.Shape();tip.moveTo(-9.5,0);tip.lineTo(0,-13);tip.lineTo(9.5,0);red.push(slab(tip,2.2,.7,36).translate(0,33,0))
 for(const x of [-1,1])for(const e of [-1,1])for(let i=0;i<4;i++)red.push(box(3,1.5,15,x*13.9,e*(17+i*4),25,.6))
 return {yellow:merged(yellow),red:merged(red),screw:merged([lathe([[0,37.6],[3.2,37.6],[4.2,36.8],[4.4,36]],20),box(1,4.6,.4,0,0,37.7,.1),box(4.6,1,.4,0,0,37.7,.1)])}
}

// ---- What it is all made of, and the holder on the wall.
const text=(c,t,x,y,size,color='#111',o={})=>{c.save();c.translate(x,y);if(o.turn)c.rotate(o.turn);c.fillStyle=color;c.font=(o.style??'bold ')+size+'px Arial';c.textAlign=o.align??'center';c.textBaseline='middle';if(o.wide){const w=c.measureText(t).width;c.scale(o.wide/w,1)}c.fillText(t,0,0);c.restore()}
export function lockSkin(M,canvasTex){
 const steel=M(0xc3c7ca,.3,.9,null),bright=M(0xe2e5e7,.16,1,null),brass=M(0xd9b25a,.3,.6,null),yellow=M(0xeebb1c,.42,.02,null),red=M(0x9a2119,.45,.02,null),vinyl=M(0xdb3118,.28,0,null),grey=M(0xb4b9b8,.5,.2,null),glow=M(0xd98a2c,.6,0,null)
 const bodyM=new T.MeshStandardMaterial({color:0xcf1a22,roughness:.4})
 const label=canvasTex(330,420,(c,w,h)=>{
  c.fillStyle='#cf1a22';c.fillRect(0,0,w,h)
  const mold='#9c1017';[...'SAFETY'].forEach((k,i)=>text(c,k,22,64+i*46,25,mold));[...'LOCKOUT'].forEach((k,i)=>text(c,k,w-22,52+i*42,25,mold));text(c,'Master',w/2,h-26,52,mold,{wide:196})
  c.fillStyle='#fbfbf8';c.beginPath();c.roundRect(48,14,w-96,334,16);c.fill();c.lineWidth=5;c.strokeStyle='#111';c.stroke()
  c.fillStyle='#111';c.beginPath();c.roundRect(58,26,w-116,112,10);c.fill();c.fillStyle='#d3131b';c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.ellipse(w/2,82,102,44,0,0,pi*2);c.fill();c.stroke();text(c,'DANGER',w/2,84,44,'#fff',{wide:160})
  text(c,'LOCKED',w/2,186,50,'#111',{wide:176});text(c,'OUT',w/2,240,50,'#111',{wide:98});text(c,'DO NOT REMOVE',w/2,310,30,'#111',{wide:206})
 })
 const labelM=new T.MeshStandardMaterial({map:label,roughness:.42})
 const board=canvasTex(1020,720,(c,w,h)=>{
  c.fillStyle='#eebb1c';c.fillRect(0,0,w,h);c.fillStyle='#c4161c';c.fillRect(0,0,w,112);text(c,'LOCKOUT STATION',w/2,60,72,'#fff',{wide:790})
  text(c,'ONE PERSON · ONE LOCK · ONE KEY',w/2,h-46,42,'#1c1a10',{wide:860});c.strokeStyle='#1c1a1055';c.lineWidth=3;c.strokeRect(9,9,w-18,h-18)
  // Where each thing hangs, drawn on the board.
  const X=x=>(x+170)*3,Y=y=>(120-y)*3;c.fillStyle='#c99a0c'
  for(const x of hooks){c.beginPath();c.roundRect(X(x-19),Y(51-hang-lift),114,tall*3,14);c.fill();c.lineWidth=18;c.strokeStyle='#c99a0c';c.beginPath();c.arc(X(x),Y(43),33,pi,0);c.lineTo(X(x+11),Y(5));c.moveTo(X(x-11),Y(43));c.lineTo(X(x-11),Y(5));c.stroke()}
  c.lineWidth=27;c.beginPath();c.arc(X(haspX),Y(32),70,0,pi*2);c.stroke();c.beginPath();c.roundRect(X(haspX-18.5),Y(-17),111,147,20);c.fill();c.fillRect(X(haspX-12),Y(6),72,72)
 })
 return {steel,bright,brass,yellow,red,vinyl,grey,glow,bodyM,labelM,boardM:new T.MeshStandardMaterial({map:board,roughness:.5})}
}
const mesh=(g,m,o={})=>{const q=new T.Mesh(g,m);q.castShadow=o.cast??true;q.receiveShadow=true;return q}
export function holderOn(ho,{yellow,boardM,bright}){
 ho.add(mesh(box(340,240,3,0,0,1.5,1.4),yellow),mesh(new T.PlaneGeometry(338,238).translate(0,0,3.1),boardM,{cast:false}))
 ho.add(mesh(merged([...hooks,haspX].map(x=>merged([new T.CylinderGeometry(2.4,2.4,27,10).rotateX(pi/2).translate(x,48.6,16),new T.CylinderGeometry(2.4,2.4,9,10).translate(x,52,29),new T.SphereGeometry(2.4,10,8).translate(x,56.5,29),new T.SphereGeometry(2.4,10,8).translate(x,48.6,29)]))),bright))
}

// lock: the two places (points) and the number of padlocks (hung) from the
// ride's lockout.js, its electrical room and the desk the switch is on.
export function makeLockGear({world,M,canvasTex,lock:{points,hung,room,desk}}){
 const skin=lockSkin(M,canvasTex),{steel,bright,brass,yellow,red,vinyl,grey,glow,bodyM,labelM}=skin
 const plate=canvasTex(504,156,(c,w,h)=>{c.fillStyle='#fdfdf8';c.fillRect(0,0,w,h);c.fillStyle='#c4161c';c.fillRect(0,0,w,78);text(c,'E STOP LOCKOUT',w/2,41,56,'#fff',{wide:466});c.fillStyle='#111';c.fillRect(38,92,13,50);text(c,'OFF',118,119,46);c.fillRect(268,111,50,13);text(c,'ON',378,119,46);c.strokeStyle='#111';c.lineWidth=4;c.strokeRect(2,2,w-4,h-4)})
 const L=lockParts(),H=haspParts(),W=switchParts(),turned={},places={}
 // The same set in both places.
 for(const [at,q] of Object.entries(points)){
  const root=new T.Group();root.userData.keep=true;world.add(root)
  const frame=(p,ry)=>{const g=new T.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=ry;g.scale.setScalar(.001);root.add(g);g.updateMatrix();return g}
  const sw=frame(q.switch.at,q.switch.turn),ho=frame(q.holder.at,q.holder.face+pi)
  sw.add(mesh(W.yellow,yellow),mesh(new T.CircleGeometry(37,40).translate(0,0,7),glow,{cast:false}))
  const dial=new T.Group();dial.add(mesh(W.red,red),mesh(W.screw,steel,{cast:false}));sw.add(dial)
  sw.add(mesh(new T.PlaneGeometry(100,31).translate(0,-84,1.3),new T.MeshStandardMaterial({map:plate,roughness:.5}),{cast:false}))
  if(at==='room'||q.boxed){
   // On a box of its own, fed through a conduit from the ceiling.
   const up=((q.boxed??room.ceil)-q.switch.at.y)*1000
   sw.add(mesh(merged([box(130,186,88,0,-14,-45,4),box(118,174,3,0,-14,-.8,1)]),grey),mesh(new T.CylinderGeometry(13,13,up-79,16).translate(0,79+(up-79)/2,-45),steel))
  }
  holderOn(ho,skin)
  const hasp=new T.Group();hasp.add(mesh(H.steel,steel),mesh(H.vinyl,vinyl));hasp.matrixAutoUpdate=false;hasp.scale.setScalar(.001);root.add(hasp)
  const set=(g,m,cast=true)=>{const o=new T.InstancedMesh(g,m,hung);o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;root.add(o);return o}
  places[at]={root,sw,ho,dial,hasp,body:set(L.body,bodyM),face:set(L.face,labelM,false),shackle:set(L.shackle,bright),key:set(L.key,brass),key0:'',eye:V(q.switch.at.x,q.switch.at.y,q.switch.at.z)}
 }
 const m=new T.Matrix4(),a=new T.Matrix4(),r=new T.Matrix4(),X=V(),Y=V(),Z=V(),up=V(0,1,0)
 const basis=(x,y,z,p)=>m.makeBasis(x,y,z).setPosition(p)
 // Lock number n on the hasp in the switch, in the switch's frame.
 function onHasp(n,key){
  const [t,k,side]=[[87,9,1],[58,9,1],[87,-9,0],[72.5,9,1]][n],c=Math.cos(droop),s=Math.sin(droop),p=V(ringX-t*c,-t*s+3,ringZ+k)
  // Three of them round the tab's outer edge, one round its end.
  if(side){p.z+=leg;basis(X.set(0,0,1),up,Z.set(-1,0,0),p)}else{p.x-=leg;basis(X.set(1,0,0),up,Z.set(0,0,1),p)}
  // With the key in, the hand still holds it tipped up.
  return key?m.multiply(r.makeRotationZ(side?.95:-.95)):m
 }
 function layout(s,at){
  const q=s.lockout[at],g=places[at]
  const out=Object.values(q.hands).filter(h=>h.lock).length+q.locks.length,rest=hung-out,away=Object.values(q.hands).some(h=>h.hasp)
  let n=0,keys=0
  const put=(base,m,open,key)=>{
   a.multiplyMatrices(base,m);g.shackle.setMatrixAt(n,a)
   // Open, the body has dropped off the short leg and swung round the long one.
   if(open)a.multiply(r.makeTranslation(-leg,-lift,0)).multiply(r.makeRotationY(-.55)).multiply(r.makeTranslation(leg,0,0))
   g.body.setMatrixAt(n,a);g.face.setMatrixAt(n,a);if(key)g.key.setMatrixAt(keys++,a);n++
  }
  // On the holder from the hasp's side in.
  for(let i=0;i<rest;i++)put(g.ho.matrix,m.makeTranslation(hooks[hooks.length-1-i],51,15.5),true,true)
  q.locks.forEach((l,i)=>put(g.sw.matrix,onHasp(i,l.key),false,l.key))
  for(const o of [g.body,g.face,g.shackle]){o.count=n;o.instanceMatrix.needsUpdate=true;o.boundingSphere=null}
  g.key.count=keys;g.key.instanceMatrix.needsUpdate=true;g.key.boundingSphere=null
  g.hasp.visible=!away
  if(q.hasp){const c=Math.cos(droop),k=Math.sin(droop);basis(X.set(0,0,1),Y.set(c,k,0),Z.set(-k,c,0),V(ringX,0,ringZ));g.hasp.matrix.multiplyMatrices(g.sw.matrix,m)}
  else g.hasp.matrix.multiplyMatrices(g.ho.matrix,m.makeTranslation(haspX,51-jaw,12))
  g.hasp.matrixWorldNeedsUpdate=true
 }
 function update(s,cam,ms){
  for(const at in places){
   const g=places[at],q=s.lockout[at],d=g.eye.distanceTo(cam.position)
   g.root.visible=at==='booth'?d<9:d<8&&cam.position.y<room.ceil+.3
   const to=q.on?-pi/2:0;turned[at]=g.root.visible&&turned[at]!=null?turned[at]+(to-turned[at])*(1-Math.exp(-ms/80)):to
   if(!g.root.visible)continue
   g.dial.rotation.z=turned[at]
   const key=q.hasp+JSON.stringify([q.locks.map(l=>l.key),Object.values(q.hands).map(h=>[h.lock,h.hasp])])
   if(key!==g.key0){g.key0=key;layout(s,at)}
  }
 }
 // ---- The switch with what hangs on it, or the holder, under a point of the
 // picture: {at,what} or null. From behind the desk only what sticks out past
 // the side of its enclosure.
 const ray=new T.Raycaster(),point=new T.Vector2(),side=V();ray.far=2.9
 function under(nx,ny,cam){
  ray.setFromCamera(point.set(nx,ny),cam)
  for(const at in places){
   const g=places[at];if(!g.root.visible)continue
   const hit=ray.intersectObject(g.root,true).find(h=>h.object.visible);if(!hit)continue
   if(desk&&at==='booth'&&cam.position.x<g.eye.x){
    const {origin:o,direction:d}=ray.ray;side.copy(d).multiplyScalar((g.eye.x-o.x)/d.x).add(o)
    const back=side.z-desk.z0;if(back<.5&&back>-.01&&side.y<g.eye.y+.092-back*.459)return null
   }
   return {at,what:hit.point.distanceTo(g.ho.position)<hit.point.distanceTo(g.eye)?'holder':'switch'}
  }
  return null
 }
 // They are small from where one stands: a near miss counts too.
 const about=[[0,0]];for(const r of [.013,.026])for(let i=0;i<8;i++)about.push([Math.cos(i*pi/4)*r,Math.sin(i*pi/4)*r])
 function pick(nx,ny,cam){for(const [x,y] of about){const q=under(nx+x,ny+y*cam.aspect,cam);if(q)return q}return null}
 return {update,pick}
}
