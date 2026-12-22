// The attendant panels, one on the wall in each corner of the station, after
// the player's three photographs and description of the real ones: a small
// plain grey box with just enough room for its buttons, the E-STOP on its
// top and the STATION STOP on the front the same silver push-pull mushroom
// with the dark red center (the player's photograph of the button), the
// STATION STOP on a red plate; right under it a large green
// illuminated 800T mushroom, the ENABLE, after the player's own photograph of
// one, on a green plate that reads DISPATCH AND ADVANCE in the lettering of
// the operator panel (the player). The back load panel also has the AIR
// GATES selector. Millimetres, x right, y up, z out
// of the door, the middle of the box at panelAt(info) over the platform.
//
// From the photos: the front about twice as high as it is wide, the top
// quarter or more of it bare, the two plates touching and equally wide, the
// green button down at the bottom edge; a silver sticker on the side and a
// dark red conduit out of the bottom. The size in millimetres follows from
// the buttons (57 and 41.5 mm heads) and the player's "just room for the two
// buttons". The back load panel is in none of the photos; its box is the
// same one, taller for the selector. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from './hardware.js'
import {plateColors} from './panel.js'

export const panelY=1.3
export const panelAt=info=>info.y??panelY
const W=84,D=92,topZ=-46,plateW=62
const layout=airGates=>airGates?{h:204,stop:-4,enable:-69,gates:47}:{h:160,stop:18,enable:-47}
// Where a button is on a panel, in metres from the middle of its door: how
// far up, how far out its face stands; down: it is pressed from above.
export function pressSpot(info,button){
 const l=layout(info.airGates)
 if(button==='estop')return {y:l.h/2e3+.039,z:topZ/1e3,down:true}
 return button==='enable'?{y:l.enable/1e3,z:.0375}:button==='stationStop'?{y:l.stop/1e3,z:.039}:{y:l.gates/1e3,z:.04}
}
const canvasTex=(w,h,draw)=>{const k=8,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.scale(k,k);q.textAlign='center';q.textBaseline='middle';draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const words=(q,t,x,y,size,color)=>{q.fillStyle=color;q.font='bold '+size+'px Arial';q.fillText(t,x,y)}
const plate=(h,back,lines,ink)=>new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(plateW,h,(q,w)=>{q.fillStyle=back;q.fillRect(0,0,w,h);q.strokeStyle='#ffffff80';q.lineWidth=.6;q.strokeRect(1.4,1.4,w-2.8,h-2.8);for(const [t,y] of lines)words(q,t,w/2,y,5.7,ink)})})
let mats=null
function materials(){
 return mats??={
  paint:new T.MeshStandardMaterial({color:0xb4b7b8,roughness:.46,metalness:.3}),
  seam:new T.MeshStandardMaterial({color:0x1b1d1e,roughness:.9}),
  steel:new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85}),
  pipe:new T.MeshStandardMaterial({color:0x5d1c1a,roughness:.5,metalness:.25}),
  sticker:new T.MeshStandardMaterial({color:0xd3d6d8,roughness:.4,metalness:.3}),
  // Engraved legends: red over the STATION STOP, green over the ENABLE,
  // black over the selector.
  stop:plate(52,'#b3141c',[['STATION STOP',6.4]],'#fff8f4'),
  enable:plate(66,plateColors.green,[['DISPATCH AND',6],['ADVANCE',12.6]],'#eef3f0'),
  gates:new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(plateW,56,(q,w,h)=>{q.fillStyle='#17181a';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff70';q.lineWidth=.7;q.strokeRect(1.6,1.6,w-3.2,h-3.2);words(q,'AIR GATES',w/2,6.6,6.4,'#f2f2ee');words(q,'CLOSE',11,15.5,5.2,'#f2f2ee');words(q,'OPEN',w-11,15.5,5.2,'#f2f2ee')})})
 }
}
export function makeWallPanel({airGates,y=panelY}){
 const M=materials(),l=layout(airGates),g=new T.Group(),root=new T.Group(),near=new T.Group();g.add(root);root.scale.setScalar(.001);root.add(near)
 const add=(geo,m,x,y,z,to=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 // The cast box, its gasket and the cover with four slotted screws.
 add(new RoundedBoxGeometry(W,l.h,D-13,3,6),M.paint,0,0,-(D+13)/2)
 add(new T.BoxGeometry(W-3,l.h-3,3),M.seam,0,0,-12)
 add(new RoundedBoxGeometry(W,l.h,11.4,3,4.5),M.paint,0,0,-5.7)
 for(const x of [-1,1])for(const y of [-1,1]){
  const at=[x*(W/2-6.8),y*(l.h/2-7)]
  add(new T.CylinderGeometry(3.6,3.9,2,14).rotateX(Math.PI/2),M.steel,...at,.8,near);add(new T.BoxGeometry(5.6,.9,.5).rotateZ(x*y*.6+.3),M.seam,...at,1.8,near)
 }
 // Conduit from the bottom down the wall to the floor.
 const long=y*1e3-l.h/2
 add(new T.CylinderGeometry(9,9,long,14),M.pipe,6,-l.h/2-long/2,20-D);add(new T.CylinderGeometry(14.5,14.5,15,8),M.steel,6,-l.h/2-7,20-D);add(new T.CylinderGeometry(12.4,12.4,22,16),M.pipe,6,-l.h/2-24,20-D)
 for(const y of [.35,.8])add(new RoundedBoxGeometry(52,16,22,2,3),M.pipe,6,-l.h/2-long*y,10-D)
 // The silver sticker on its right side.
 add(new T.PlaneGeometry(46,17).rotateY(Math.PI/2),M.sticker,W/2+.5,l.h/2-28,-43,near)
 const top=new T.Group();top.position.set(0,l.h/2,topZ);top.rotation.x=-Math.PI/2;near.add(top)
 add(new T.PlaneGeometry(plateW,52),M.stop,0,l.stop+5,.7,near)
 add(new T.PlaneGeometry(plateW,66),M.enable,0,l.enable+11,.7,near)
 if(airGates)add(new T.PlaneGeometry(plateW,56),M.gates,0,l.gates+8,.7,near)
 const lid=hardwareSet(top),set=hardwareSet(near)
 const estop=lid.add({id:'estop',kind:'mush',hex:true},0,0,'grey')
 const stop=set.add({id:'stationStop',kind:'mush',hex:true},0,l.stop,'grey')
 const enable=set.add({id:'enable',kind:'wide'},0,l.enable,'grey')
 const knob=airGates?set.add({id:'airGates',kind:'sel'},0,l.gates,'grey'):null
 set.finish();lid.finish()
 near.traverse(o=>{if(o.isMesh)o.castShadow=!o.material.transparent})
 const press=(op,down,mix)=>op.head.position.z+=((down?op.travel:0)-op.head.position.z)*mix
 return {g,near,
  set(q,lit,mix){
   press(estop,q.estop,mix);press(enable,q.enable,mix);press(stop,q.stop,mix);light(enable,lit)
   if(knob)knob.head.rotation.z+=((q.airGates?-1:1)*Math.PI/4-knob.head.rotation.z)*mix
  }}
}
