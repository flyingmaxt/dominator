// The attendants' three boxes, after the player's photograph and list: small
// grey consoles on the round rail, just big enough for their buttons, a flat
// back and a lid that falls away toward the attendant. The rear load box has
// the ENABLE as a smooth green mushroom, the GATES switch and an E-STOP, the
// other two only a guarded green 800T. In what order the three sit on the lid,
// and every legend, is an estimate.
// Millimetres on the box: x the attendant's right, y up, z toward them, the
// middle of its foot at the origin. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {plateColors} from '../iron-menace/panel.js'
import {P} from './track.js'
import {station} from './platform.js'

const pi=Math.PI,back=-46,ridge=-26,front=46,high=98,low=60,slope=Math.atan2(high-low,front-ridge),lid=Math.hypot(high-low,front-ridge)
const layout={full:{l:182,at:{airGates:59,estop:0,enable:-59}},one:{l:66,at:{enable:0}}}
const kindOf=P0=>P0.mushroom?layout.full:layout.one
// Where on the lid a control sits in the box's own axes, and in the world:
// {x,y,z} the face of the button, nx,ny,nz the way it is pressed from.
const onLid=(x,v,w)=>[x,(high+low)/2-3+v*Math.sin(slope)+w*Math.cos(slope),(ridge+front)/2-v*Math.cos(slope)+w*Math.sin(slope)]
export function buttonAt(P0,id){
 const [x,y,z]=onLid(kindOf(P0).at[id],-9,id==='airGates'?34:id==='enable'?28:39),o=P0.out
 return {x:P0.at.x+o*x/1e3,y:P+P0.y+y/1e3,z:P0.at.z+o*z/1e3,nx:0,ny:Math.cos(slope),nz:o*Math.sin(slope)}
}
const canvasTex=(w,h,draw)=>{const k=8,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.scale(k,k);q.textAlign='center';q.textBaseline='middle';draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const plate=(w,h,backing,lines,ink)=>new T.MeshStandardMaterial({roughness:.45,metalness:.1,map:canvasTex(w,h,(q)=>{q.fillStyle=backing;q.fillRect(0,0,w,h);q.strokeStyle='#ffffff80';q.lineWidth=.6;q.strokeRect(1.4,1.4,w-2.8,h-2.8);q.fillStyle=ink;for(const [t,x,y,s=5.6] of lines){q.font='bold '+s+'px Arial';q.fillText(t,x,y)}})})
let mats=null
const materials=()=>mats??={
 paint:new T.MeshStandardMaterial({color:0x8d9795,roughness:.48,metalness:.25}),seam:new T.MeshStandardMaterial({color:0x1b1d1e,roughness:.9}),steel:new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85}),black:new T.MeshStandardMaterial({color:0x17191a,roughness:.6,metalness:.2}),
 enable:plate(54,15,plateColors.green,[['DISPATCH',27,5,5.4],['ENABLE',27,11,5.4]],'#eef3f0'),
 estop:plate(54,15,'#c9a200',[['EMERGENCY',27,5,5.4],['STOP',27,11,5.4]],'#17140a'),gates:plate(54,15,'#17181a',[['GATES',27,4.6,5],['CLOSED',13,11,4.4],['OPEN',42,11,4.4]],'#f2f2ee')
}
export function makeBox(P0){
 const M=materials(),{l,at}=kindOf(P0),g=new T.Group(),root=new T.Group(),near=new T.Group();g.position.set(P0.at.x,P+P0.y,P0.at.z);g.rotation.y=P0.out>0?0:pi
 g.add(root);root.scale.setScalar(.001);root.add(near)
 const add=(geo,m,x=0,y=0,z=0,to=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 const solid=(pts,len,m,bevel=2)=>add(new T.ExtrudeGeometry(new T.Shape(pts.map(([z,y])=>new T.Vector2(-z,y))),{depth:len-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:2}).rotateY(pi/2).translate(-len/2+bevel,0,0),m)
 // The box, the dark gasket and the folded lid with a lip all round.
 solid([[back,0],[front,0],[front,low-7],[ridge,high-7],[back,high-7]],l,M.paint)
 solid([[back+3,high-9],[ridge,high-9],[front-3,low-9],[front-3,low-6],[ridge,high-5],[back+3,high-5]],l-6,M.seam,.8)
 solid([[back-2,high-12],[back-2,high],[ridge+1,high],[front+3,low-1],[front+3,low-13],[front+1,low-13],[front+1,low-5],[ridge,high-5],[back,high-5],[back,high-12]],l+4,M.paint,1)
 for(const x of [-1,1])for(const v of [-1,1]){const [px,py,pz]=onLid(x*(l/2-5),v*(lid/2-5.5),3.4);const o=add(new T.CylinderGeometry(2.6,2.8,1.6,12),M.steel,px,py,pz,near);o.rotation.x=slope}
 // Black plate and clamps down to the rail, its lead.
 add(new T.BoxGeometry(l*.86,6,80),M.black,0,-3,0)
 for(const x of P0.mushroom?[-60,60]:[0])add(new T.BoxGeometry(24,30,74),M.black,x,-20,0)
 const cord=(pts,r,c)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),30,r,10),c)
 cord([[-l/2+20,4,back+16],[-l/2+16,-70,back-6],[-l/2+14,-260,back-14],[-l/2+14,-1040,back-14]],7,M.black)
 // The lid's own face: legend plates and hardware, z off the metal.
 const face=new T.Group(),[,fy,fz]=onLid(0,0,3);face.position.set(0,fy,fz);face.rotation.x=slope-pi/2;near.add(face)
 for(const [id,x] of Object.entries(at)){const o=add(new T.PlaneGeometry(54,15),id==='enable'?M.enable:id==='estop'?M.estop:M.gates,x,30,.6,face);o.castShadow=false}
 const set=hardwareSet(face)
 const enable=set.add(P0.mushroom?{id:'enable',kind:'dome'}:{id:'enable',kind:'pb',color:'green'},at.enable,-9,'grey')
 const estop=at.estop!=null?set.add({id:'estop',kind:'mush',hex:true},at.estop,-9,'grey'):null
 const knob=at.airGates!=null?set.add({id:'airGates',kind:'sel'},at.airGates,-9,'grey'):null
 set.finish()
 near.traverse(o=>{if(o.isMesh)o.castShadow=!o.material.transparent&&o.castShadow})
 const press=(op,down,mix)=>op.head.position.z+=((down?op.travel:0)-op.head.position.z)*mix
 return {g,near,
  // q: the box's state; lit: its ENABLE's lamp.
  set(q,lit,mix){
   press(enable,q.enable,mix);light(enable,lit)
   if(estop)press(estop,q.estop,mix)
   if(knob)knob.head.rotation.z+=((q.airGates?-1:1)*pi/4-knob.head.rotation.z)*mix
  }}
}
export const makeBoxes=world=>Object.fromEntries(Object.entries(station.panels).map(([id,P0])=>{const q=makeBox(P0);q.g.userData.keep=true;world.add(q.g);return [id,q]}))
