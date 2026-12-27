// The two panels out on the ride.
//
// The box at the foot of the lift is modeled after a photo in the operators'
// video of the sister ride at Great America: a small gray Allen-Bradley
// station with a black legend plate and three devices one above the other,
// EMERGENCY STOP, a silver mushroom with a red middle, and JOG LIFT and JOG
// FEEDER, green and guarded; a gray steel cabinet with its hinges on the
// right stands behind it on the same post. The transfer panel is not in any
// picture: a gray cabinet front with the same operators, its buttons what
// such a panel needs (equipment.js).
// Millimeters on a box: x its user's right, y up, z toward them, the middle
// of its front at the origin. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {pickOn} from '../iron-menace/enclosure.js'
import {fieldPanels} from './equipment.js'
import {fieldSpots} from './footway.js'

const pi=Math.PI
// w,h: the front; pw,ph: the black plate; dx,dy: from button to button; up:
// how far a legend stands above its button.
const sizes={lift:{w:92,h:172,pw:58,ph:140,dx:0,dy:47,y0:44,up:22.6,font:4.6,front:0},transfer:{w:330,h:352,pw:270,ph:292,dx:88,dy:92,y0:84,up:33,font:7.4,front:0}}
const place=(id,op)=>{const q=sizes[id],cols=Math.max(...fieldPanels[id].ops.map(o=>o.col));return [(op.col-cols/2)*q.dx,q.y0-op.row*q.dy]}
// Where one of a panel's operators is in the world: the face of it.
export function fieldButton(id,opId){
 const p=fieldSpots[id],op=fieldPanels[id].ops.find(o=>o.id===opId),[x,y]=place(id,op),z=op.kind==='mush'?34:op.long?44:34,r=p.face+pi
 return {x:p.x+(x*Math.cos(r)+z*Math.sin(r))/1e3,y:p.y+y/1e3,z:p.z+(z*Math.cos(r)-x*Math.sin(r))/1e3}
}
let mats=null
const materials=()=>mats??={
 cast:new T.MeshStandardMaterial({color:0xa9adab,roughness:.5,metalness:.35}),paint:new T.MeshStandardMaterial({color:0xb3b7b3,roughness:.5,metalness:.2}),
 zinc:new T.MeshStandardMaterial({color:0xb4b8ba,roughness:.35,metalness:.85}),dark:new T.MeshStandardMaterial({color:0x1b1e20,roughness:.7}),screw:new T.MeshStandardMaterial({color:0x6d6a63,roughness:.45,metalness:.8}),
 red:new T.MeshStandardMaterial({color:0xb01726,roughness:.45,metalness:.08}),pipe:new T.MeshStandardMaterial({color:0x8a9193,roughness:.5,metalness:.5})
}
const tex=(w,h,draw,k=8)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.scale(k,k);q.textAlign='center';q.textBaseline='middle';draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function legend(id){
 const s=sizes[id]
 return new T.MeshStandardMaterial({roughness:.42,metalness:.15,map:tex(s.pw,s.ph,(q,w,h)=>{
  q.fillStyle='#17181a';q.fillRect(0,0,w,h);q.fillStyle='#e9e9e4';q.font=`bold ${s.font}px Arial`
  for(const op of fieldPanels[id].ops){const [x,y]=place(id,op),l=op.label.split('\n');l.forEach((t,i)=>q.fillText(t,w/2+x,h/2-y-s.up-(l.length-1-i)*s.font*1.12))}
 },id==='lift'?9:5)})
}
const badge=()=>new T.MeshStandardMaterial({roughness:.35,metalness:.3,map:tex(46,12,q=>{q.fillStyle='#d9dbd9';q.fillRect(0,0,46,12);q.fillStyle='#2b2d30';q.beginPath();q.arc(6.5,6,3.6,0,7);q.fill();q.font='bold 4.6px Arial';q.fillText('ALLEN-BRADLEY',28,6.3)})})
function makeOne(id){
 const M=materials(),s=sizes[id],p=fieldSpots[id],g=new T.Group(),root=new T.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.face+pi;root.scale.setScalar(.001);g.add(root)
 const add=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 const bx=(m,x,y,z,w,h,d)=>add(new T.BoxGeometry(w,h,d),m,x,y,z)
 const tube=(pts,r,m)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.2),24,r,12),m)
 const screw=(x,y,z,r=4.4)=>{add(new T.CylinderGeometry(r,r*1.1,3,14).rotateX(pi/2),M.screw,x,y,z);bx(M.dark,x,y,z+1.4,r*1.5,.9,.6).rotation.z=(x*7+y*3)%3}
 if(id==='lift'){
  // The cast station: body, cover, six screws, the maker's plate.
  add(new RoundedBoxGeometry(s.w,s.h,58,3,7),M.cast,0,0,-36);add(new RoundedBoxGeometry(s.w,s.h,8,3,3),M.cast,0,0,-4);bx(M.dark,0,0,-8.6,s.w-3,s.h-3,1.4)
  for(const x of [-1,1])for(const y of [-1,0,1])screw(x*(s.w/2-8),y*(s.h/2-9),.8)
  add(new T.PlaneGeometry(46,12),badge(),0,s.h/2-9,.7).castShadow=false
  // The cabinet behind it, its hinges on the right, a drip edge on top.
  bx(M.paint,12,70,-150,150,330,150);bx(M.dark,12,70,-74.4,146,326,1.4);bx(M.paint,12,70,-72,150,330,3.4);bx(M.paint,12,239,-146,162,4,172)
  for(const y of [-40,180]){add(new T.CylinderGeometry(6,6,58,14),M.zinc,92,y,-74);bx(M.zinc,80,y,-71,26,46,3)}
  // One red post under both, its foot on the stairs' frame, conduit beside it.
  add(new T.CylinderGeometry(38,38,1880,20),M.red,12,-830,-150);bx(M.red,12,-1770,-150,170,14,170);bx(M.zinc,12,-60,-66,40,120,8)
  tube([[0,-84,-40],[0,-150,-40],[-20,-240,-80],[-44,-420,-120],[-44,-1760,-120]],11,M.pipe)
 }else{
  // A cabinet as wide as its plate, the door's gap round the front, hinges on
  // the left, two latches on the right, on two struts from the walkway.
  bx(M.paint,0,0,-88,s.w,s.h,150);bx(M.dark,0,0,-12.6,s.w-4,s.h-4,1.6);add(new RoundedBoxGeometry(s.w,s.h,11,2,3),M.paint,0,0,-6);bx(M.paint,0,s.h/2+5,-82,s.w+16,5,176)
  for(const y of [-120,120]){add(new T.CylinderGeometry(6,6,60,14),M.zinc,-s.w/2-4,y,-10);bx(M.zinc,s.w/2+3,y,-14,8,44,22)}
  for(const x of [-1,1])for(const y of [-1,1])screw(x*(s.pw/2+9),y*(s.ph/2+9),0,3.8)
  for(const x of [-110,110]){bx(M.zinc,x,-615,-185,42,1620,42);bx(M.zinc,x,-1420,-185,110,10,110)}for(const y of [-120,120])bx(M.zinc,0,y,-172,300,40,18)
  tube([[60,-176,-90],[60,-260,-90],[48,-420,-150],[48,-1420,-150]],19,M.pipe);tube([[-40,-176,-90],[-40,-300,-90],[-30,-480,-150],[-30,-1420,-150]],13,M.pipe)
  add(new T.CylinderGeometry(24,24,22,20),M.zinc,60,-187,-90);add(new T.CylinderGeometry(18,18,20,20),M.zinc,-40,-186,-90)
 }
 const plate=add(new T.PlaneGeometry(s.pw,s.ph),legend(id),0,id==='lift'?-7:0,.7);plate.castShadow=false
 if(id==='lift')plate.position.y=0
 const face=new T.Group();face.position.z=.8;root.add(face)
 const set=hardwareSet(face),ops=fieldPanels[id].ops,made=ops.map(op=>set.add(op,...place(id,op),'grey'));set.finish()
 return {id,g,made,ops,face,where:ops.map(op=>{const [x,y]=place(id,op);return [op,x,y,id==='lift'?22:36]})}
}
// panels.update(s,mix), pick(x,y,cam) -> {where,op,d}, g by name.
export function makeFieldPanels(world){
 const all=Object.fromEntries(Object.keys(fieldPanels).map(id=>[id,makeOne(id)]))
 for(const p of Object.values(all)){p.g.userData.keep=true;world.add(p.g)}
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
