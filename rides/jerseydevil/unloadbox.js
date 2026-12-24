// The attendant's box on the unload side, after the player's photograph of the
// real one: a plain gray box with a screwed-on lid on the navy column behind
// the white deck box, one column of three buttons, the E-STOP on top with
// yellow round it, STATION STOP well below that and the small green dispatch
// ENABLE at the bottom; two thin cables run up the column from it and one
// down. On the floor under it is a yellow square for whoever holds the button
// (the player). The photograph is small: sizes are read from it to within a few
// millimeters, the lettering is an estimate. Millimeters on the box: x to its
// user's right, y up, z out of the lid. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {pickOn} from '../iron-menace/enclosure.js'
import {P} from './track.js'
import {station} from './platform.js'

const pi=Math.PI,W=96,H=218,D=76,at={estop:63,stationStop:-31,enable:-80},over={estop:0,stationStop:0,enable:5},out={estop:39,stationStop:39,enable:28},V=(...a)=>new T.Vector3(...a)
// The button's face in the world and the way it is pressed.
export const buttonAt=id=>({p:V(station.box.x-over[id]/1e3,P+station.box.y+at[id]/1e3,station.box.z-out[id]/1e3),into:V(0,0,1)})
// Gray paint that has been outside for years.
function worn(){
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');let q=41;const rnd=()=>(q=q*16807%2147483647)/2147483647
 g.fillStyle='#b9bab6';g.fillRect(0,0,256,512)
 for(let i=0;i<900;i++){g.fillStyle=rnd()<.6?`rgba(92,88,82,${rnd()*.09})`:`rgba(236,236,230,${rnd()*.12})`;g.beginPath();g.arc(rnd()*256,rnd()*512,1+rnd()*9,0,7);g.fill()}
 for(let i=0;i<26;i++){const x=rnd()*256,y=rnd()*400,l=30+rnd()*150,k=g.createLinearGradient(0,y,0,y+l);k.addColorStop(0,`rgba(96,84,66,${.05+rnd()*.13})`);k.addColorStop(1,'rgba(96,84,66,0)');g.fillStyle=k;g.fillRect(x,y,1+rnd()*5,l)}
 for(let i=0;i<34;i++){g.strokeStyle=`rgba(70,70,70,${.12+rnd()*.25})`;g.lineWidth=.6+rnd();const x=rnd()*256,y=rnd()*512;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd()*22-11,y+rnd()*22-11);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function makeUnloadBox(world){
 const q=station.box,g=new T.Group(),root=new T.Group();g.position.set(q.x,P+q.y,q.z);g.rotation.y=pi;g.userData.keep=true;root.scale.setScalar(.001);g.add(root);world.add(g)
 const paint=new T.MeshStandardMaterial({map:worn(),roughness:.62,metalness:.12}),seam=new T.MeshStandardMaterial({color:0x17191a,roughness:.9}),steel=new T.MeshStandardMaterial({color:0xa9acae,roughness:.42,metalness:.8}),cable=new T.MeshStandardMaterial({color:0x9ba0a2,roughness:.6,metalness:.1})
 const add=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 add(new RoundedBoxGeometry(W,H,D-7,3,3),paint,0,0,-D/2-3.5);add(new T.BoxGeometry(W-4,H-4,3),seam,0,0,-6);add(new RoundedBoxGeometry(W+2,H+2,5,3,1.8),paint,0,0,-2.5)
 for(const x of [-1,1])for(const y of [-1,1]){add(new T.CylinderGeometry(3.2,3.5,2,14).rotateX(pi/2),steel,x*(W/2-7),y*(H/2-7),.8);add(new T.BoxGeometry(5,1,.4),seam,x*(W/2-7),y*(H/2-7),1.9).rotation.z=x*y+.4}
 // Cables: two up the column, drawing together toward its edge, one down.
 const run=(pts,r=4.4)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),40,r,8),cable),gland=(x,y,k)=>{add(new T.CylinderGeometry(8,8,10,6),steel,x,y+k*5,-D/2);add(new T.CylinderGeometry(5.6,7,9,14),seam,x,y+k*14,-D/2)}
 gland(-14,H/2,1);gland(12,H/2,1);gland(18,-H/2,-1)
 run([[-14,H/2+8,-D/2],[-16,H/2+90,-D+6],[-52,H/2+300,-D-1],[-62,H/2+620,-D-1],[-60,H/2+1300,-D-1],[-60,1960,-D-1]]);run([[12,H/2+8,-D/2],[8,H/2+100,-D+6],[-40,H/2+330,-D-1],[-50,H/2+640,-D-1],[-49,H/2+1300,-D-1],[-49,1960,-D-1]])
 run([[18,-H/2-8,-D/2],[20,-H/2-80,-D+6],[62,-H/2-330,-D-1],[70,-H/2-700,-D-1],[70,-q.y*1e3+4,-D-1]],3.6)
 for(const y of [H/2+640,H/2+1180])add(new T.BoxGeometry(30,9,4),steel,-55,y,-D+4)
 const c=document.createElement('canvas');c.width=W*10;c.height=H*10;const k=c.getContext('2d');k.scale(10,10);k.textAlign='center';k.textBaseline='middle'
 const plate=(y,w,h,fill,ink)=>{k.fillStyle=fill;k.beginPath();k.roundRect(W/2-w/2,H/2-y-h/2,w,h,2);k.fill();k.strokeStyle='rgba(40,40,36,.45)';k.lineWidth=.4;k.stroke();k.fillStyle=ink},say=(t,y,px)=>{k.font='bold '+px+'px Arial';k.fillText(t,W/2,H/2-y)}
 plate(at.estop+6,72,74,'#d9b02a','#151515');say('EMERGENCY',at.estop+36,8.4);say('STOP',at.estop-26,8.4)
 plate(at.stationStop+32,68,11,'#d8d9d4','#1a1b1b');say('STATION STOP',at.stationStop+32,8)
 plate(at.enable-21,46,8,'#d8d9d4','#1a1b1b');say('DISPATCH',at.enable-21,6.6)
 for(let i=0;i<240;i++){const s=Math.sin(i*91.7)*43758.5,u=s-Math.floor(s),t=Math.sin(i*37.3)*24634.6,v=t-Math.floor(t);k.globalCompositeOperation='source-atop';k.fillStyle=`rgba(96,88,72,${u*v*.22})`;k.beginPath();k.arc(u*W,v*H,.4+u*2.4,0,7);k.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;add(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.55}),0,0,.3).castShadow=false
 const set=hardwareSet(root),made={estop:set.add({id:'estop',kind:'ruby',ring:'E-STOP'},0,at.estop,'yellow'),stationStop:set.add({id:'stationStop',kind:'ruby'},0,at.stationStop,'grey'),enable:set.add({id:'enable',kind:'dome'},over.enable,at.enable,'grey')};set.finish()
 // The square on the floor: brushed-on yellow paint, worn where people stand.
 {
  const {x,z}=q.spot,[a,b]=q.square,n=512,f=document.createElement('canvas');f.width=n;f.height=Math.round(n*b/a);const p=f.getContext('2d'),w=n*.052/(2*a);p.strokeStyle='#e3b81c';p.lineWidth=w;p.lineJoin='miter';p.strokeRect(w/2+2,w/2+2,n-w-4,f.height-w-4)
  p.globalCompositeOperation='destination-out';let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647
  for(let i=0;i<1500;i++){p.fillStyle=`rgba(0,0,0,${rnd()*.5})`;p.beginPath();p.arc(rnd()*n,rnd()*f.height,rnd()*2.6,0,7);p.fill()}
  for(let i=0;i<70;i++){p.strokeStyle=`rgba(0,0,0,${.15+rnd()*.4})`;p.lineWidth=.6+rnd()*2;const u=rnd()*n,v=rnd()*f.height;p.beginPath();p.moveTo(u,v);p.lineTo(u+rnd()*70-35,v+rnd()*24-12);p.stroke()}
  const t=new T.CanvasTexture(f);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const o=new T.Mesh(new T.PlaneGeometry(2*a,2*b).rotateX(-pi/2),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));o.position.set(x,P+.004,z);o.receiveShadow=true;world.add(o)
 }
 const where=Object.keys(at).map(id=>[{id},over[id],at[id],id==='enable'?22:26]),mid=V(q.x,P+q.y,q.z)
 return {
  g,
  update(s,mix=1){
   for(const [id,op] of Object.entries(made))op.head.position.z+=((s.box[id]?op.travel:0)-op.head.position.z)*mix
   const blink=s.time%1<.5,stops=s.boxStops==='flash'&&blink;light(made.estop,stops);light(made.stationStop,stops);light(made.enable,s.enableLamp==='on'||s.enableLamp==='flash'&&blink)
  },
  // The button under the pointer for somebody within an arm's length.
  pick(x,y,cam){return cam.position.distanceTo(mid)<1.6?pickOn(root,where,x,y,cam)?.id??null:null}
 }
}
