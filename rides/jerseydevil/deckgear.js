// What stands and hangs about on Jersey Devil Coaster's platform in three.js:
// deck boxes, bins, bollards, height sticks, water coolers, the bottle rack
// and what guests leave in it, the phone and cabinet boxes and the signs, as
// in the player's videos and their 360 degree photograph of the station. The
// words on the yellow signs under the eaves cannot be read there past the
// heading; the rest of them is made up.
import * as T from 'three'
import {P} from './track.js'
import {station} from './platform.js'
import {prep,bx,cy} from '../../engine/along.js'

const pi=Math.PI
// A deck box: thin-walled resin, its body tapering down to a dark foot, a lid
// that overhangs it all round and falls a little to the edges, a black latch.
function chest(root,x,y,z,w,d,h=.66){
 const slab=(w0,d0,y0,w1,d1,y1,r)=>{const v=[],rim=(a,b,c)=>{const o=[];for(const [sx,sz,q] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=4;i++){const t=(q+i/4)*pi/2;o.push([sx*(a/2-r)+Math.cos(t)*r,c,sz*(b/2-r)+Math.sin(t)*r])}return o},A=rim(w0,d0,y0),B=rim(w1,d1,y1),n=A.length;for(let i=0;i<n;i++){const j=(i+1)%n;v.push(...A[i],...B[i],...A[j],...B[i],...B[j],...A[j]);v.push(...B[i],0,y1,0,...B[j])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));return g}
 const g=new T.Group();g.position.set(x,y,z);root.add(g);const put=(m,l)=>{const o=new T.Mesh(prep(l),m);o.castShadow=o.receiveShadow=true;g.add(o)}
 const resin=new T.MeshStandardMaterial({color:0xcfccc4,roughness:.72}),lid=new T.MeshStandardMaterial({color:0xdcdad3,roughness:.68}),dark=new T.MeshStandardMaterial({color:0x222325,roughness:.8})
 put(dark,[bx(w-.07,.03,d-.07,0,.015,0)]);put(resin,[slab(w-.07,d-.07,.025,w-.03,d-.03,h-.13,.035),slab(w-.055,d-.055,.12,w-.045,d-.045,.135,.035)])
 put(lid,[slab(w-.012,d-.012,h-.145,w,d,h-.135,.04),slab(w,d,h-.135,w-.004,d-.004,h-.055,.04),slab(w-.004,d-.004,h-.055,w-.05,d-.05,h-.022,.035),slab(w-.05,d-.05,h-.022,w*.5,d*.4,h,.03)])
 put(dark,[bx(.075,.05,.014,0,h-.15,-d/2-.002),bx(.03,.03,.02,0,h-.14,-d/2-.006)])
}
export function deckGear(root,S,{coal,silver,blackS,paintY,railM}){
 const {M,B,beam,canvasTex,zinc,white,red,dark}=S,{front,rear,south,columns}=station
 const put=(list,m)=>{const o=new T.Mesh(prep(list),m);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 // The rack for bottles and bags by the exit: dark boards with round holes.
 const rackM=M(0x57616c,.75,.03),holeM=M(0x0d0f11,1,0,null)
 {
  const x0=-8.1,x1=-5.7,z=3.02;for(const x of [x0,x1])B(root,rackM,x,P+.56,z,.05,1.12,.42);for(const y of [.98,.42]){B(root,rackM,(x0+x1)/2,P+y,z,x1-x0-.05,.035,.4);for(let i=0;i<9;i++)for(const k of [-.09,.09]){const o=new T.Mesh(new T.CircleGeometry(.047,20).rotateX(-pi/2),holeM);o.position.set(x0+.2+i*.25,P+y+.0185,z+k);root.add(o)}}
  B(root,rackM,(x0+x1)/2,P+1.09,z+.19,x1-x0-.05,.07,.03)
  const green=new T.MeshPhysicalMaterial({color:0x0e8a3c,roughness:.18,transparent:true,opacity:.86}),lid=M(0x0d7a35,.4,.02,null)
  for(const [i,k,y] of [[0,-.09,.98],[3,-.09,.98],[4,.09,.98],[1,-.09,.42],[6,.09,.42]]){const x=x0+.2+i*.25;const b=new T.Mesh(prep([cy(.043,.24,'y',x,P+y-.02,z+k,20,.034)]),green);root.add(b);const c=new T.Mesh(prep([cy(.047,.035,'y',x,P+y+.115,z+k,20),cy(.012,.05,'y',x+.02,P+y+.15,z+k,8),new T.TorusGeometry(.03,.007,6,14).rotateX(pi/2).translate(x-.05,P+y+.12,z+k)]),lid);root.add(c)}
  B(root,M(0x2350a8,.8,.02,null),x1-.55,P+.48,z,.26,.09,.18).rotation.y=.4;B(root,M(0xe6e6e2,.8,.02,null),x1-.44,P+.465,z+.03,.14,.05,.17).rotation.y=.4
 }
 // Black bins with a domed top, a flap in the side.
 const binM=M(0x151618,.42,.08,null),flap=M(0x050506,1,0,null);for(const [x,z] of station.bins){
  const pts=[[.2,0],[.235,.03],[.255,.8],[.262,.84],[.262,.88],[.25,.93],[.21,1.03],[.13,1.1],[0,1.125]].map(p=>new T.Vector2(...p)),o=new T.Mesh(new T.LatheGeometry(pts,28),binM);o.position.set(x,P,z);o.castShadow=o.receiveShadow=true;root.add(o)
  const k=z<0?1:-1,m=B(root,flap,x,P+.985,z+k*.222,.24,.13,.02,{shadow:false});m.rotation.x=-k*.62
 }
 // Deck boxes of gray-white resin, the lid's rim over a tapered body.
 for(const [x0,x1,z0,z1] of station.chests)chest(root,(x0+x1)/2,P,(z0+z1)/2,x1-x0,z1-z0)
 // Behind the one beside the booth, at the queue's rail: a red and black box
 // with a gray latched case on top.
 {const x=2.72,z=-2.84;B(root,red,x,P+.28,z,.46,.56,.24);B(root,blackS,x,P+.72,z,.46,.32,.24);const c=M(0xb4b8ba,.5,.12,null);B(root,c,x,P+.99,z,.5,.2,.26);B(root,M(0xc6cacb,.5,.12,null),x,P+1.1,z,.52,.045,.28);for(const k of [-.13,.13])B(root,dark,x+k,P+1.05,z+.142,.05,.07,.014,{shadow:false})}
 // Bollards: white tube, a gold band under the white cap, round black feet.
 for(const [x,z] of station.bollards){put([cy(.0445,.9,'y',x,P+.47,z,18),cy(.0465,.035,'y',x,P+1.052,z,18)],white);put([cy(.0452,.13,'y',x,P+.97,z,18)],paintY);put([cy(.15,.03,'y',x,P+.015,z,24),cy(.12,.03,'y',x,P+.04,z,24),cy(.06,.05,'y',x,P+.07,z,16)],dark)}
 // The height sticks: red below 48 inches, green above, a blue arm.
 const stick=(x,z)=>{const y48=1.2192;beam(root,zinc,[x,P,z],[x,P+1.66,z],.05,.05);B(root,red,x,P+y48/2+.1,z+.028,.075,y48-.24,.014);B(root,M(0x1f9a4b,.45,.02,null),x,P+y48+.2,z+.028,.075,.4,.014);B(root,M(0x1c3fa0,.4,.05,null),x,P+y48+.018,z+.2,.05,.036,.36);B(root,dark,x,P+.01,z,.2,.02,.2)
  const t=canvasTex(96,384,(g,w,h)=>{g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.clearRect(0,0,w,h);g.fillText('48"',w/2,60);g.save();g.translate(60,230);g.rotate(-pi/2);g.font='bold 30px Arial';g.fillText('TOO SHORT',0,0);g.restore()}),o=new T.Mesh(new T.PlaneGeometry(.075,.3),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5}));o.position.set(x,P+y48-.32,z+.036);root.add(o)}
 for(const {x,z} of station.sticks)stick(x,z)
 // Yellow water coolers with a red lid, on the booth's landing and on the exit
 // deck.
 for(const [x,z,y] of station.coolers){put([cy(.15,.4,'y',x,y+.24,z,26,.142)],M(0xf0b90e,.42,.03,null));put([cy(.158,.06,'y',x,y+.47,z,26),cy(.1,.025,'y',x,y+.51,z,20)],M(0xc4161c,.42,.03,null));put([cy(.145,.05,'y',x,y+.025,z,26)],M(0xc4161c,.42,.03,null));B(root,white,x-.153,y+.13,z,.04,.04,.045,{shadow:false});for(const k of [-1,1])B(root,white,x,y+.4,z+k*.16,.09,.035,.03,{shadow:false})}
 // Flip-flops their owners slipped off, along the foot of the queue's rail.
 {const shades=[0x17181b,0x2b4f8c,0x7d5a3c,0xb8443a,0x17181b];[[-4.2,.2],[-3.55,-.3],[-1.1,.1],[.5,.35],[1.2,-.15]].forEach(([x,a],i)=>{for(const k of [-.06,.06]){const g=new T.Group();g.position.set(x+k,P,-2.78+(k>0?.03:0));g.rotation.y=a+k;root.add(g);const s=new T.Shape();s.absellipse(0,.06,.047,.075,0,pi,false,0);s.absellipse(0,-.075,.037,.055,pi,2*pi,false,0);const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.018,bevelEnabled:false}).rotateX(-pi/2),M(shades[i],.8,.02,null));o.castShadow=true;g.add(o);for(const q of [-1,1])beam(g,dark,[0,.022,-.05],[q*.04,.024,.02],.008,.008,{shadow:false})}})}
 // Signs.
 const board=(w,h,x,y,z,a,draw,{px=520,back=true}={})=>{const t=canvasTex(Math.round(w*px),Math.round(h*px),draw);t.anisotropy=8;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(x+Math.sin(a)*.008,y,z+Math.cos(a)*.008);o.rotation.y=a;root.add(o);if(back)B(root,M(0x2a2c2f,.6,.1,null),x,y,z,w,h,.014).rotation.y=a;return o}
 board(.44,.62,rear-.0,P+.66,-1.42,-pi/2,(g,w,h)=>{g.fillStyle='#101013';g.fillRect(0,0,w,h);g.strokeStyle='#f0c9d2';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#fff';g.textAlign='center';g.font='bold 54px Arial';g.fillText('Riders',w/2,66);g.font='bold 33px Arial';['Prepare to Exit','Ride Vehicle','Once Your','Restraint Has','Been Released.'].forEach((q,i)=>g.fillText(q,w/2,112+i*44));g.beginPath();g.moveTo(w*.3,h-66);g.lineTo(w*.55,h-66);g.lineTo(w*.55,h-88);g.lineTo(w*.74,h-54);g.lineTo(w*.55,h-20);g.lineTo(w*.55,h-42);g.lineTo(w*.3,h-42);g.fill()})
 board(1.62,.54,-9.35,P+2.2,south+.12,0,(g,w,h)=>{g.fillStyle='#f0a81a';g.fillRect(0,0,w,h);g.strokeStyle='#b84a10';g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#0c0c0e';g.beginPath();g.moveTo(26,70);g.lineTo(250,70);g.lineTo(236,170);g.lineTo(138,246);g.lineTo(40,170);g.fill();g.fillStyle='#d5202c';g.beginPath();g.arc(138,140,48,0,7);g.fill();g.fillStyle='#efe7da';g.textAlign='center';g.font='900 74px Georgia';g.fillText('DEVIL',138,168,206);g.font='bold 24px Georgia';g.fillText('JERSEY',138,92);g.fillText('COASTER',138,206);g.textAlign='center';g.fillStyle='#c4161c';g.font='900 86px Arial';g.fillText('WARNING',555,88,520);g.font='900 58px Arial';g.fillText('DO NOT CROSS',555,146,520);g.fillText('TRACK',555,196,520);g.fillStyle='#111';g.font='bold 40px Arial';g.fillText('RIDE IN MOTION',555,250,520)},{px:520})
 for(const x of [-8.5,-10.3])beam(root,coal,[x,P+1.7,south+.08],[x,P+2.5,south+.08],.03,.03)
 board(.36,.46,front-.36,P+.7,-3.52,pi/2,(g,w,h)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.fillRect(0,0,w,54);g.fillStyle='#fff';g.textAlign='center';g.font='900 36px Arial';g.fillText('NOTICE',w/2,41);g.fillStyle='#1c1c1c';g.font='bold 20px Arial';['Remove hats, glasses','and phones. Pockets','must be empty.','Bags and bottles','go in the rack.'].forEach((q,i)=>g.fillText(q,w/2,92+i*29))})
 // The two yellow boards under the unload side's eaves.
 for(const x of [.95,-5]){
  board(1.5,.62,x,P+3.05,3.5,pi,(g,w,h)=>{
   g.fillStyle='#dfae2f';g.fillRect(0,0,w,h);const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'rgba(255,232,150,.35)');q.addColorStop(1,'rgba(150,86,10,.3)');g.fillStyle=q;g.fillRect(0,0,w,h)
   g.fillStyle='#6c1836';g.fillRect(150,16,w-170,52);g.fillStyle='#f1c94b';g.textAlign='center';g.font='900 40px Arial';g.fillText('ATTENTION RIDERS',(w+130)/2,56)
   g.fillStyle='#6c1836';g.beginPath();g.moveTo(20,16);g.lineTo(130,16);g.lineTo(122,84);g.lineTo(75,122);g.lineTo(28,84);g.fill();g.fillStyle='#e9e1cf';g.font='900 34px Georgia';g.fillText('JD',75,72)
   g.fillStyle='#6c1836';g.fillRect(24,142,196,112);g.fillStyle='#e9e1cf';g.fillRect(34,152,82,92);g.fillRect(126,152,84,92);g.fillStyle='#6c1836';g.beginPath();g.arc(75,180,15,0,7);g.fill();g.fillRect(58,198,34,38);g.beginPath();g.arc(168,180,15,0,7);g.fill();g.fillRect(151,198,34,38);g.strokeStyle='#c4161c';g.lineWidth=7;g.beginPath();g.moveTo(130,240);g.lineTo(206,156);g.stroke()
   g.fillStyle='#2b1210';g.textAlign='left';g.font='bold 22px Arial';['Keep your hands, arms, legs and feet inside the car.','Hats, glasses and phones do not ride with you.','Do not raise your bar. It opens by itself in the station.','Get off to the right and leave by the ramp.'].forEach((t,i)=>g.fillText(t,240,108+i*36,w-262))
   g.fillStyle='#6c1836';g.fillRect(0,h-34,w,34);g.fillStyle='#f1c94b';g.font='bold 19px Arial';g.textAlign='center';g.fillText('CAUTION: THE TRAIN KEEPS MOVING WHILE YOU GET ON AND OFF',w/2,h-11,w-30)
  })
  for(const k of [-.6,.6])beam(root,blackS,[x+k,P+3.35,3.5],[x+k,P+3.6,3.5],.03,.03,{shadow:false})
 }
 // Steel control cabinets off the platform's rear end, conduits below the deck.
 {const cab=(x,y,z,w,h,d)=>{B(root,M(0xb1b6b8,.4,.45,null),x,y,z,w,h,d);B(root,dark,x-w/2-.004,y+.02,z+d*.36,.012,.1,.03,{shadow:false});for(const k of [-.3,.3])B(root,zinc,x-w/2-.004,y+k*h*.9,z-d*.44,.014,.05,.03,{shadow:false})};cab(rear-.35,P+.42,2.55,.3,.86,.62);beam(root,zinc,[rear-.35,P-.5,2.35],[rear-.35,P,2.35],.05,.05);beam(root,zinc,[rear-.35,P-.5,2.75],[rear-.35,P,2.75],.05,.05)
  for(const y of [.72,.8])beam(root,zinc,[rear,P-y,2.9],[front,P-y,2.9],.035,.035,{round:true});cab(front-.4,P-1.3,2.7,.5,.9,.4)}
 // A broom and the wet-floor cone in the corner of the pen.
 {const c=new T.Mesh(new T.ConeGeometry(.13,.6,14),M(0xf2b90f,.5,.02,null));c.position.set(15.9,P+.3,-3);root.add(c);beam(root,M(0xc79a5b,.7,.02,null),[15.5,P+.02,-3.05],[15.62,P+1.4,-3.22],.025,.025,{round:true});B(root,M(0xb3161b,.8,.02,null),15.5,P+.06,-3.07,.32,.1,.06)
  // A sheet of plywood against the black rail near the front column.
  const p=B(root,M(0xb99a6a,.82,.02),15.05,P+.6,3.2,1.2,1.2,.018);p.rotation.x=.13}
 // A white and gray box on the front column of the unload side.
 {const x=columns[5]-.17;B(root,white,x,P+.98,3.4,.14,.4,.26);B(root,M(0x9a9fa2,.5,.2,null),x-.075,P+.98,3.4,.012,.34,.2,{shadow:false});beam(root,zinc,[x,P,3.4],[x,P+.8,3.4],.03,.03,{round:true})}
 void silver;void railM
}
