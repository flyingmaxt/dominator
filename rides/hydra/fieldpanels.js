// The panels out on the ride, from the player's front-row video: light grey
// sloped steel boxes with a gasketed lid, a black faceplate and Allen-Bradley
// operators in pierced chrome guards. A brake panel has one guarded button and
// a red mushroom, the lift panel a mushroom and two guarded buttons, the
// transfer panel a mushroom, two green lamps and five guarded buttons in
// three rows. Their sizes, their stands and where each operator sits are
// measured; the legends are not to be read there (see equipment.js).
// Millimetres on a box: x its user's right, y up, z toward them, the middle
// of its foot at the origin. Needs the DOM (canvas textures).
import * as T from 'three'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {pickOn} from '../iron-menace/enclosure.js'
import {fieldPanels} from './equipment.js'
import {fieldSpots,landingY} from './footway.js'

const pi=Math.PI
const sizes={
 br1:{w:300,d:280,front:98,back:182,dx:112,dy:0,y0:-4},lift:{w:430,d:280,front:98,back:182,dx:124,dy:0,y0:-4},
 transfer:{w:325,d:325,front:115,back:290,dx:94,dy:96,y0:96}
}
sizes.br2=sizes.br1
// Its lid, from a hand's breadth behind the back edge down to the front one.
const lidOf=q=>{const back=-q.d/2,ridge=back+28,front=q.d/2;return {back,ridge,front,slope:Math.atan2(q.back-q.front,front-ridge),len:Math.hypot(q.back-q.front,front-ridge)}}
const place=(id,op)=>{const q=sizes[id],cols=Math.max(...fieldPanels[id].ops.map(o=>o.col));return [(op.col-cols/2)*q.dx,q.y0-op.row*q.dy]}
// Up the lid's face from its middle, w off it, in the box's own axes.
const onLid=(q,x,v,w)=>{const l=lidOf(q);return [x,(q.back+q.front)/2+v*Math.sin(l.slope)+w*Math.cos(l.slope),(l.ridge+l.front)/2-v*Math.cos(l.slope)+w*Math.sin(l.slope)]}
// Where one of a panel's operators is in the world, moved along by `shift`
// (the transfer section's way to the side): the face of it.
export function fieldButton(id,opId,shift=0){
 const p=fieldSpots[id],op=fieldPanels[id].ops.find(o=>o.id===opId),[u,v]=place(id,op),[x,y,z]=onLid(sizes[id],u,v,op.kind==='mush'?52:34),r=p.face+pi
 return {x:p.x+(x*Math.cos(r)+z*Math.sin(r))/1e3,y:p.y+y/1e3,z:p.z+(z*Math.cos(r)-x*Math.sin(r))/1e3+shift}
}
let mats=null
const materials=()=>mats??={
 paint:new T.MeshStandardMaterial({color:0xb4bab8,roughness:.45,metalness:.22}),seam:new T.MeshStandardMaterial({color:0x1b1d1e,roughness:.9}),steel:new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85}),
 black:new T.MeshStandardMaterial({color:0x17191a,roughness:.6,metalness:.2}),strut:new T.MeshStandardMaterial({color:0x9ba1a3,roughness:.42,metalness:.7}),pipe:new T.MeshStandardMaterial({color:0x8a9193,roughness:.5,metalness:.5}),
 rust:new T.MeshStandardMaterial({color:0x6e3a24,roughness:.8,metalness:.1})
}
function faceMap(id,w,h){
 const k=5,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d');g.scale(k,k);g.fillStyle='#1b1c1d';g.fillRect(0,0,w,h)
 g.textAlign='center';g.textBaseline='middle'
 for(const op of fieldPanels[id].ops){
  const [u,v]=place(id,op),x=w/2+u,y=h/2-v,lines=op.label.split('\n');g.fillStyle='#ecece6';g.font='bold 9px Arial'
  lines.forEach((t,i)=>g.fillText(t,x,y+(lines.length>1?30:33)+i*9.5))
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function makeOne(id){
 const M=materials(),q=sizes[id],l=lidOf(q),p=fieldSpots[id],g=new T.Group(),root=new T.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.face+pi;root.scale.setScalar(.001);g.add(root)
 const add=(geo,m,x=0,y=0,z=0,to=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 const solid=(pts,len,m,bevel=2)=>add(new T.ExtrudeGeometry(new T.Shape(pts.map(([z,y])=>new T.Vector2(-z,y))),{depth:len-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2}).rotateY(pi/2).translate(-len/2+bevel,0,0),m)
 const {back,ridge,front}=l,hi=q.back,lo=q.front
 solid([[back,0],[front,0],[front,lo-12],[ridge,hi-12],[back+10,hi-14],[back,hi-34]],q.w,M.paint,2.5)
 solid([[back+12,hi-14],[ridge,hi-13],[front-3,lo-13],[front-3,lo-9],[ridge,hi-9],[back+14,hi-9]],q.w-6,M.seam,.8)
 // The folded lid and its lip.
 solid([[back+8,hi-9],[back+12,hi-2],[ridge+2,hi],[front+4,lo-1],[front+4,lo-20],[front+1.5,lo-20],[front+1.5,lo-9],[ridge,hi-9]],q.w+6,M.paint,1)
 for(const x of [-1,1])for(const v of [-1,1]){const [px,py,pz]=onLid(q,x*(q.w/2-9),v*(l.len/2-9),1),o=add(new T.CylinderGeometry(4,4.4,3,14),M.steel,px,py,pz);o.rotation.x=l.slope}
 const face=new T.Group(),[,fy,fz]=onLid(q,0,0,0);face.position.set(0,fy,fz);face.rotation.x=l.slope-pi/2;root.add(face)
 const w=q.w-44,h=l.len-44;add(new T.BoxGeometry(w+6,h+6,1.6),M.seam,0,0,.4,face);const plate=add(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:faceMap(id,w,h),roughness:.5,metalness:.15}),0,0,1.6,face);plate.castShadow=false
 const set=hardwareSet(face),ops=fieldPanels[id].ops,made=ops.map(op=>set.add(op.kind==='mush'?{...op,hex:true,red:true}:op,...place(id,op),'grey'));set.finish()
 // ---- What it stands on.
 const tube=(pts,r,m)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.2),28,r,10),m)
 if(id==='transfer'){
  // A plate on two struts bolted to the walkway's outer beam, a crossbar and
  // a rusty brace between them, its conduits bent in below.
  add(new T.BoxGeometry(q.w+70,8,q.d+30),M.rust,-10,-5,-6);add(new T.BoxGeometry(q.w+40,14,40),M.black,0,-15,90)
  for(const x of [-105,105]){add(new T.BoxGeometry(41,1560,8),M.strut,x,-800,96);for(const e of [-17,17])add(new T.BoxGeometry(7,1560,34),M.strut,x+e,-800,77);add(new T.BoxGeometry(60,60,240),M.strut,x,-1520,170)}
  add(new T.BoxGeometry(260,41,30),M.strut,0,-420,84)
  {const o=add(new T.CylinderGeometry(17,17,560,12),M.rust,-20,-190,-30);o.rotation.z=.95}
  tube([[60,-10,20],[60,-240,20],[10,-620,30],[10,-1560,30]],21,M.pipe);tube([[-50,-10,-10],[-50,-420,-10],[-30,-760,10],[-30,-1560,10]],15,M.pipe)
 }else{
  // On a dark plate over the handrail, a grey pole stub (rust brown at the
  // service brake) behind it, conduit and leads down the post.
  add(new T.BoxGeometry(q.w+46,7,q.d-30),M.black,0,-4,-8);for(const x of id==='lift'?[-150,150]:[0])add(new T.BoxGeometry(50,46,60),M.black,x,-28,38)
  const tall=id==='br1'?1250:760;add(new T.CylinderGeometry(30,30,tall,16),id==='br1'?M.rust:M.pipe,id==='br1'?-300:id==='lift'?-120:-70,tall/2-300,-215)
  if(id==='lift')for(const x of [-150,150])add(new T.CylinderGeometry(24,24,1300,14),M.pipe,x,-655,-96)
  tube([[40,-6,-60],[40,-220,-60],[90,-430,-40],[90,-1090,-40]],14,M.pipe);tube([[-30,-6,-40],[-34,-260,-34],[-60,-560,-30],[-52,-1080,-34]],7,M.black)
  add(new T.BoxGeometry(110,130,70),M.paint,90,-900,-70)
 }
 const where=ops.map(op=>{const [x,y]=place(id,op);return [op,x,y,42]})
 return {id,g,made,ops,face,where}
}
// panels.update(s,dt mix), pick(x,y,cam) -> {where,op}, g by name.
export function makeFieldPanels(world,section){
 const all=Object.fromEntries(Object.keys(fieldPanels).map(id=>[id,makeOne(id)]))
 for(const p of Object.values(all)){p.g.userData.keep=true;(p.id==='transfer'?section:world).add(p.g)}
 return {
  all,
  update(s,mix=1){
   for(const p of Object.values(all)){
    const q=p.id==='transfer'?s.transfer:s.local[p.id]
    p.made.forEach((op,i)=>{
     const c=p.ops[i]
     if(c.kind==='pilot')light(op,s.desk.power&&(q.lamps||(c.id==='enabled'?s.transferLive:s.table.lock>.995)))
     else op.head.position.z+=((q[c.id]?op.travel:0)-op.head.position.z)*mix
    })
   }
  },
  pick(x,y,cam){let best=null;for(const p of Object.values(all)){const op=pickOn(p.face,p.where,x,y,cam);if(op){const d=p.g.getWorldPosition(new T.Vector3()).distanceTo(cam.position);if(!best||d<best.d)best={where:p.id,op,d}}}return best}
 }
}
export {landingY}
