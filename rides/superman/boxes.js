// The attendants' boxes, after a photograph in the operators' video of the
// sister ride at Great America: a steel cabinet let into the wall, its door
// folded back, a white plate at the back of it and on that, on two rails, a
// small gray push-button station with a black legend plate: EMERGENCY STOP, a
// silver mushroom with a red middle, on top; under it a black selector with a
// white pointer; at the bottom the guarded green dispatch button. A round
// yellow sticker beside it says FOOT FLAPS FIRST! Great Adventure has one, on
// the wall at the rear end of the load side (the player); that it looks like
// this and holds the air gates' selector too is an estimate (REALISM.md).
// Millimeters in the cabinet: x the attendant's right, y up, z toward them,
// the middle of its opening at the origin. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {P} from './track.js'
import {station} from './platform.js'

const pi=Math.PI,W=330,H=380,rim=20,back=-150,front=20,sx=38,face=-62
// Where each button sits on its station: [y, how far its front stands out].
const holes=P0=>P0.airGates?{estop:[56,34],airGates:[1,30],enable:[-56,44]}:{estop:[29,34],enable:[-29,44]}
// In the world: {x,y,z} the face of the button, nx,ny,nz the way it is
// pressed from.
export function buttonAt(P0,id){
 const [y,h]=holes(P0)[id],a=Math.sin(P0.turn),b=Math.cos(P0.turn)
 return {x:P0.at.x+(b*sx+a*(face+h))/1e3,y:P+P0.y+y/1e3,z:P0.at.z+(b*(face+h)-a*sx)/1e3,nx:a,ny:0,nz:b}
}
const tex=(w,h,draw,k=6)=>{const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d');q.scale(k,k);q.textAlign='center';q.textBaseline='middle';draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
let seed=71;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
// Old paint: streaks, scuffs and a little rust along the edges.
const worn=(base,rust)=>tex(120,140,(q,w,h)=>{
 q.fillStyle=base;q.fillRect(0,0,w,h)
 for(let i=0;i<500;i++){q.fillStyle=rnd()<.5?'#0000000a':'#ffffff10';q.fillRect(rnd()*w,rnd()*h,.4+rnd()*1.2,2+rnd()*14)}
 for(let i=0;i<rust;i++){const e=rnd()<.5,x=e?(rnd()<.5?rnd()*3:w-rnd()*3):rnd()*w,y=e?rnd()*h:h-rnd()*4;q.fillStyle=`rgba(96,58,30,${.15+rnd()*.4})`;q.beginPath();q.ellipse(x,y,.4+rnd()*1.4,.5+rnd()*2.6,0,0,7);q.fill()}
},4)
let mats=null
const materials=()=>mats??={
 steel:new T.MeshStandardMaterial({map:worn('#8b9088',60),roughness:.55,metalness:.2}),lip:new T.MeshStandardMaterial({color:0x7d8079,roughness:.5,metalness:.3}),
 plate:new T.MeshStandardMaterial({map:worn('#e4e5e0',14),roughness:.55}),cast:new T.MeshStandardMaterial({color:0x82888b,roughness:.5,metalness:.35}),
 zinc:new T.MeshStandardMaterial({color:0xb4b8ba,roughness:.35,metalness:.85}),dark:new T.MeshStandardMaterial({color:0x1b1e20,roughness:.7}),rail:new T.MeshStandardMaterial({color:0x23382f,roughness:.6,metalness:.3}),
 cord:new T.MeshStandardMaterial({color:0x151617,roughness:.85}),
 sticker:new T.MeshStandardMaterial({roughness:.5,map:tex(66,66,(q)=>{
  q.fillStyle='#17180f';q.beginPath();q.arc(33,33,33,0,7);q.fill();q.fillStyle='#e3dc21';q.beginPath();q.arc(33,33,31.4,0,7);q.fill()
  q.fillStyle='#15160e';const t='FOOT FLAPS FIRST',a0=-pi*1.17,a1=pi*.17;q.font='bold 9px "Arial Narrow", Arial'
  ;[...t].forEach((c,i)=>{const a=a0+(a1-a0)*i/(t.length-1);q.save();q.translate(33+Math.cos(a)*25,33+Math.sin(a)*25);q.rotate(a+pi/2);q.fillText(c,0,0);q.restore()})
  q.beginPath();q.moveTo(29.6,19);q.lineTo(36.4,19);q.lineTo(34.4,41);q.lineTo(31.6,41);q.closePath();q.fill();q.beginPath();q.arc(33,49,3.4,0,7);q.fill()
 },8)}),
 legends:Object.fromEntries([[3,170],[2,116]].map(([n,h])=>[n,new T.MeshStandardMaterial({roughness:.42,metalness:.15,map:tex(56,h,(q,w)=>{
  q.fillStyle='#17181a';q.fillRect(0,0,w,h);q.fillStyle='#e9e9e4';q.font='bold 5px Arial'
  const at=n===3?[56,1,-56]:[29,-29],y=v=>h/2-v
  q.fillText('EMERGENCY STOP',28,y(at[0]+24));if(n===3){q.fillText('GATES',28,y(at[1]+25.5));q.font='bold 3.9px Arial';q.fillText('CLOSED',11,y(at[1]+20));q.fillText('OPEN',45,y(at[1]+20));q.font='bold 5px Arial'}
  q.fillText('DISPATCH',28,y(at.at(-1)+(n===3?28:24)))
 },8)})])),
 badge:new T.MeshStandardMaterial({roughness:.35,metalness:.3,map:tex(46,12,(q)=>{q.fillStyle='#d9dbd9';q.fillRect(0,0,46,12);q.fillStyle='#2b2d30';q.beginPath();q.arc(6.5,6,3.6,0,7);q.fill();q.font='bold 4.6px Arial';q.fillText('ALLEN-BRADLEY',28,6.3)},8)}),
 can:new T.MeshStandardMaterial({roughness:.35,metalness:.25,map:tex(100,70,(q)=>{q.fillStyle='#2a3f8f';q.fillRect(0,0,100,70);q.fillStyle='#e8c522';q.fillRect(0,14,100,22);q.fillStyle='#fff';q.fillRect(0,44,100,14);q.fillStyle='#1b2a5c';q.font='bold 9px Arial';for(const x of [25,75]){q.fillText('SILICONE',x,22);q.fillText('SPRAY',x,31)};q.fillStyle='#777';q.font='3px Arial';for(let i=0;i<4;i++)for(const x of [25,75])q.fillText('lubricant for hinges and pins',x,47+i*3)})}),
 cap:new T.MeshStandardMaterial({color:0xb3161c,roughness:.45})
}
export function makeBox(P0){
 const M=materials(),at=holes(P0),n=Object.keys(at).length,g=new T.Group(),root=new T.Group(),near=new T.Group()
 g.position.set(P0.at.x,P+P0.y,P0.at.z);g.rotation.y=P0.turn;g.add(root);root.scale.setScalar(.001);root.add(near)
 const add=(geo,m,x=0,y=0,z=0,to=root)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 const bx=(m,x,y,z,w,h,d,to)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,to)
 // The cabinet: five sheets, a rim turned in round its mouth, feet of angle
 // bolted to the wall behind it.
 const mid=(back+front)/2,deep=front-back
 bx(M.steel,0,0,back,W,H,3)
 for(const s of [-1,1]){bx(M.steel,s*W/2,0,mid,3,H,deep);bx(M.steel,0,s*H/2,mid,W+3,3,deep);bx(M.lip,s*(W/2-rim/2+1.5),0,front,rim,H+3,3);bx(M.lip,0,s*(H/2-rim/2+1.5),front,W-2*rim+6,rim,3)}
 bx(M.lip,0,H/2+6,mid+6,W+26,3,deep+22).rotation.x=.05                    // a drip edge
 for(const s of [-1,1])bx(M.zinc,0,s*(H/2-60),back-9,W+110,36,6)
 // Its door, folded right back beside it: a pan with a latch. D: which side.
 const D=P0.door??1
 {
  const door=new T.Group();door.position.set(D*(W/2+4),0,front+3);door.rotation.y=D*pi*.945;root.add(door)
  bx(M.steel,-D*W/2,0,0,W,H,2.4,door);for(const s of [-1,1]){bx(M.lip,-D*W/2+s*(W/2-1.5),0,-7,3,H,14,door);bx(M.lip,-D*W/2,s*(H/2-1.5),-7,W,3,14,door)}
  add(new T.CylinderGeometry(11,11,8,20).rotateX(pi/2),M.zinc,D*(26-W),0,4,door);bx(M.zinc,D*(26-W),0,12,7,46,8,door);bx(M.zinc,D*(18-W),0,-9,44,16,3,door)
  for(const y of [-120,120])add(new T.CylinderGeometry(6,6,62,14),M.lip,0,y,0,door)
 }
 // The catch it closes on.
 for(const y of [-30,30])add(new T.CylinderGeometry(5,5,12,12).rotateZ(pi/2),M.zinc,D*(12-W/2),y,front-16,near)
 add(new T.CylinderGeometry(4,4,62,12),M.zinc,D*(20-W/2),0,front-16,near)
 // The white plate with its screws and two unused bolts, the rails, the station.
 bx(M.plate,-4,8,back+12,250,300,3)
 for(const x of [-120,112])for(const y of [-134,150])add(new T.CylinderGeometry(4,4,2.4,12).rotateX(pi/2),M.zinc,x,y,back+14.5,near)
 for(const x of [-78,92]){add(new T.CylinderGeometry(12,12,2,24).rotateX(pi/2),M.zinc,x,108,back+14.4,near);add(new T.CylinderGeometry(6.5,6.5,7,6).rotateX(pi/2),M.zinc,x,108,back+17,near)}
 for(const x of [sx-15,sx+15])bx(M.rail,x,0,back+20,17,H-8,14)
 const eh=n===3?212:158,ed=face-(back+27)
 add(new RoundedBoxGeometry(98,eh,ed-5,3,7),M.cast,sx,0,back+27+(ed-5)/2)
 add(new RoundedBoxGeometry(98,eh,6,3,2.8),M.cast,sx,0,face-3)
 bx(M.dark,sx,0,face-6.4,95,eh-3,1.6)
 for(const x of [-41,41])for(const y of n===3?[-eh/2+9,0,eh/2-9]:[-eh/2+9,eh/2-9])add(new T.CylinderGeometry(4,4.2,3,12).rotateX(pi/2),M.dark,sx+x,y,face+1,near)
 const lh=n===3?170:116
 add(new T.PlaneGeometry(56,lh),M.legends[n],sx,-7,face+.6,near).castShadow=false
 add(new T.PlaneGeometry(46,12),M.badge,sx,eh/2-13,face+.6,near).castShadow=false
 add(new T.CircleGeometry(33,40),M.sticker,-74,18,back+14.2).castShadow=false
 // Its cable: out of the bottom of the station into a fitting in the floor.
 const cable=new T.CatmullRomCurve3([[sx,-eh/2+4,back+50],[sx-4,-eh/2-22,back+52],[-30,-eh/2-(n===3?40:62),back+64],[-86,-H/2+34,back+72],[-98,-H/2+4,back+74]].map(p=>new T.Vector3(...p)))
 add(new T.TubeGeometry(cable,36,8.5,12),M.cord)
 add(new T.CylinderGeometry(13,13,20,20),M.zinc,sx,-eh/2-8,back+50);add(new T.CylinderGeometry(20,20,16,8),M.zinc,-98,-H/2+10,back+74);add(new T.CylinderGeometry(15,17,16,20),M.zinc,-98,-H/2+24,back+74)
 if(P0.airGates){const c=new T.Group();c.position.set(112,-H/2+2,back+76);near.add(c);add(new T.CylinderGeometry(26,26,126,28,1,true),M.can,0,63,0,c);add(new T.CylinderGeometry(20,26,10,28),M.zinc,0,131,0,c);add(new T.CylinderGeometry(17,20,34,24),M.cap,0,152,0,c);add(new T.SphereGeometry(17,20,8,0,2*pi,0,pi/2).scale(1,.35,1),M.cap,0,169,0,c)}
 // The buttons.
 const plate=new T.Group();plate.position.set(sx,0,face+.8);near.add(plate)
 const set=hardwareSet(plate)
 const enable=set.add({id:'enable',kind:'pb',long:1.4,color:'green'},0,at.enable[0],'grey'),estop=set.add({id:'estop',kind:'mush'},0,at.estop[0],'grey')
 const knob=at.airGates?set.add({id:'airGates',kind:'sel'},0,at.airGates[0],'grey'):null
 set.finish()
 near.traverse(o=>{if(o.isMesh)o.castShadow=!o.material.transparent&&o.castShadow})
 const press=(op,down,mix)=>op.head.position.z+=((down?op.travel:0)-op.head.position.z)*mix
 return {g,near,
  // q: the box's state; lit: its dispatch button's lamp.
  set(q,lit,mix){
   press(enable,q.enable,mix);light(enable,lit);press(estop,q.estop,mix)
   if(knob)knob.head.rotation.z+=((q.airGates?-1:1)*pi/4-knob.head.rotation.z)*mix
  }}
}
export const makeBoxes=world=>Object.fromEntries(Object.entries(station.panels).map(([id,P0])=>{const q=makeBox(P0);q.g.userData.keep=true;world.add(q.g);return [id,q]}))
