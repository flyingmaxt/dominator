// The attendant panels, one on the wall in each corner of the station, after
// the player's two photographs and description of the real ones: a small
// plain grey box, the E-STOP on its top a mushroom red all over with a silver
// rim; half way down the front the STATION STOP, the operator panel's silver
// mushroom with the red center on a red plate; under it a large green
// illuminated 800T mushroom, the ENABLE, after the player's own photograph of
// one, on a green plate that reads DISPATCH AND ADVANCE in the lettering of
// the operator panel (the player). The back load panel also has the AIR
// GATES selector. Millimetres, x right, y up, z out
// of the door, the middle of the box at panelY over the platform.
//
// Measured in the photos against the mushroom (a 57 mm head is
// assumed): the box about 98 wide, 180 high and 104 deep, the red plate 58
// wide, its button .46 and the mushroom .8 of the way down, a thin conduit
// out of the bottom. The back load panel is in neither photo; its box is the
// same one, taller for the selector. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from './hardware.js'
import {plateColors} from './panel.js'

export const panelY=1.3
const W=98,D=104,topZ=-50
const layout=airGates=>airGates?{h:250,stop:-23,enable:-91,gates:55}:{h:180,stop:14,enable:-54}
// Where a button is on a panel, in metres from the middle of its door: how
// far up, how far out its face stands; down: it is pressed from above.
export function pressSpot(info,button){
 const l=layout(info.airGates)
 if(button==='estop')return {y:l.h/2e3+.04,z:topZ/1e3,down:true}
 return button==='enable'?{y:l.enable/1e3,z:.0375}:button==='stationStop'?{y:l.stop/1e3,z:.041}:{y:l.gates/1e3,z:.04}
}
const canvasTex=(w,h,draw)=>{const k=8,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.scale(k,k);q.textAlign='center';q.textBaseline='middle';draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const words=(q,t,x,y,size,color)=>{q.fillStyle=color;q.font='bold '+size+'px Arial';q.fillText(t,x,y)}
let mats=null
function materials(){
 return mats??={
  paint:new T.MeshStandardMaterial({color:0xb4b7b8,roughness:.46,metalness:.3}),
  seam:new T.MeshStandardMaterial({color:0x1b1d1e,roughness:.9}),
  steel:new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85}),
  pipe:new T.MeshStandardMaterial({color:0x8f9294,roughness:.42,metalness:.7}),
  // Engraved legends: red over the STATION STOP, black over the selector,
  // the yellow ring under the E-STOP.
  stop:new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(58,56,(q,w,h)=>{q.fillStyle='#b3141c';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff90';q.lineWidth=.7;q.strokeRect(1.6,1.6,w-3.2,h-3.2);words(q,'STATION STOP',w/2,7.4,6.4,'#fff8f4')})}),
  enable:new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(72,75,(q,w,h)=>{q.fillStyle=plateColors.green;q.fillRect(0,0,w,h);q.strokeStyle='#ffffff70';q.lineWidth=.7;q.strokeRect(1.6,1.6,w-3.2,h-3.2);words(q,'DISPATCH AND',w/2,6.2,6.4,'#eef3f0');words(q,'ADVANCE',w/2,12.9,6.4,'#eef3f0')})}),
  gates:new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(64,68,(q,w,h)=>{q.fillStyle='#17181a';q.fillRect(0,0,w,h);q.strokeStyle='#ffffff70';q.lineWidth=.7;q.strokeRect(1.6,1.6,w-3.2,h-3.2);words(q,'AIR GATES',w/2,7.6,7,'#f2f2ee');words(q,'CLOSE',12.5,17.5,5.4,'#f2f2ee');words(q,'OPEN',w-12.5,17.5,5.4,'#f2f2ee')})}),
  estop:new T.MeshStandardMaterial({roughness:.5,map:canvasTex(68,68,(q,w)=>{
   q.fillStyle='#e6b800';q.fillRect(0,0,w,w);q.font='bold 6.6px Arial';q.fillStyle='#241f05'
   for(const [text,mid,r,flip] of [['EMERGENCY',-Math.PI/2,28.4,1],['STOP',Math.PI/2,28.4,-1]])[...text].forEach((ch,i,a)=>{const u=mid+flip*(i-(a.length-1)/2)*.225;q.save();q.translate(w/2+r*Math.cos(u),w/2+r*Math.sin(u));q.rotate(u+flip*Math.PI/2);q.fillText(ch,0,0);q.restore()})
  })})
 }
}
export function makeWallPanel({airGates}){
 const M=materials(),l=layout(airGates),g=new T.Group(),root=new T.Group(),near=new T.Group();g.add(root);root.scale.setScalar(.001);root.add(near)
 const add=(geo,m,x,y,z,to=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 // The cast box, its gasket and the cover with four slotted screws.
 add(new RoundedBoxGeometry(W,l.h,D-13,3,6),M.paint,0,0,-(D+13)/2)
 add(new T.BoxGeometry(W-3,l.h-3,3),M.seam,0,0,-12)
 add(new RoundedBoxGeometry(W,l.h,11.4,3,4.5),M.paint,0,0,-5.7)
 for(const x of [-1,1])for(const y of [-1,1]){
  const at=[x*(W/2-8.5),y*(l.h/2-8.5)]
  add(new T.CylinderGeometry(3.6,3.9,2,14).rotateX(Math.PI/2),M.steel,...at,.8,near);add(new T.BoxGeometry(5.6,.9,.5).rotateZ(x*y*.6+.3),M.seam,...at,1.8,near)
 }
 // Conduit from the bottom down the wall to the floor.
 const long=panelY*1e3-l.h/2
 add(new T.CylinderGeometry(9,9,long,14),M.pipe,-18,-l.h/2-long/2,-82);add(new T.CylinderGeometry(14.5,14.5,15,8),M.pipe,-18,-l.h/2-7,-82);add(new T.CylinderGeometry(12.4,12.4,22,16),M.steel,-18,-l.h/2-24,-82)
 for(const y of [.35,.8])add(new RoundedBoxGeometry(52,16,22,2,3),M.steel,-18,-l.h/2-long*y,-93)
 const top=new T.Group();top.position.set(0,l.h/2,topZ);top.rotation.x=-Math.PI/2;near.add(top)
 add(new T.CircleGeometry(34,40),M.estop,0,0,.7,top)
 add(new T.PlaneGeometry(58,56),M.stop,0,l.stop+5,.7,near)
 add(new T.PlaneGeometry(72,75),M.enable,0,l.enable+7,.7,near)
 if(airGates)add(new T.PlaneGeometry(64,68),M.gates,0,l.gates+8,.7,near)
 const lid=hardwareSet(top),set=hardwareSet(near)
 const estop=lid.add({id:'estop',kind:'redMush'},0,0,'yellow')
 const stop=set.add({id:'stationStop',kind:'mush'},0,l.stop,'grey')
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
