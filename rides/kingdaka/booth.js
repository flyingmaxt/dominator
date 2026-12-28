// The launch booth in the middle under the front gable: pine walls inside
// with their upright grooves, the reddish floor, the doorway to the landing,
// the window to the launch, an open counter back over the platforms, the panel
// in its stainless cabinet right of the doorway, and what the player's two
// photographs show round it: the beige telephone, the red box with the
// microphone and its key, the gray rack with a list beside it, a junction box,
// crates. Outline, sill, doorway and lattice are measured (layout.js). In the
// player's photographs the wall at the right is nearer to the panel than here.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {station,HIGH} from './layout.js'
import {P} from './track.js'
import {desk} from './desk.js'
import {prep,cy,tube,bx} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {worldMapped} from '../../engine/look.js'
import {grain} from '../eltoro/wood.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a),{booth:b,desk:con}=station,F=HIGH,top=F+b.height
// What shiny things in here reflect: pine walls and ceiling, the red floor,
// daylight in the windows and the lamp, not the open sky.
export function boothReflections(renderer){
 const room=new T.Scene(),side=(c,w,h,x,y,z,ry=0,rx=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...c),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');room.add(m)}
 const w=b.x1-b.x0,d=b.z1-b.z0,h=b.height,wall=[.3,.215,.12],day=[1.05,1.08,1.1]
 side([.2,.12,.095],w,d,0,-1,0,0,pi/2);side([.27,.2,.12],w,d,0,h-1,0,0,pi/2)
 for(const [x,z,l,r] of [[w/2,0,d,pi/2],[-w/2,0,d,pi/2],[0,d/2,w,0],[0,-d/2,w,0]]){side(wall,l,1.3,x,-.35,z,r);side(z>0?wall:day,l-.7,1.05,x*.995,.82,z*.995,r);side(wall,l,h,x*1.01,h/2-1,z*1.01,r)}
 side([5,4.7,4],.45,.45,0,h-1.06,0,0,pi/2)
 const p=new T.PMREMGenerator(renderer),env=p.fromScene(room,.02,.1,20).texture;p.dispose();return env
}
export const tilt=1.13,sill=F+1.22,head=F+2.2
export function makeBooth({S,world,panel,stn}){
 const {M,B,beam,canvasTex,rnd}=S,g=new T.Group();world.add(g);g.userData.keep=true
 const steel=M(0xc9cbcc,.38,.42,null),beige=M(0xd8cdb4,.45,.02,null),black=M(0x141517,.5,.12,null),red=M(0xb01a1c,.42,.08,null),zinc=M(0x9ea3a6,.42,.7,null),grayM=M(0x8b9194,.5,.25,null)
 // Upright grooves every 200 mm in stained pine; tan boards outside.
 const wallT=grain(canvasTex,rnd,{base:[198,154,92],dark:[136,90,46],knots:5}),panelT=canvasTex(512,512,(c,w,h)=>{c.save();c.translate(w,0);c.rotate(pi/2);c.drawImage(wallT.image,0,0,h,w);c.restore();for(const x of [0,170,341]){c.fillStyle='#3a2412';c.fillRect(x,0,7,h);c.fillStyle='rgba(255,226,176,.25)';c.fillRect(x+8,0,3,h)}},true)
 const pine=worldMapped(new T.MeshStandardMaterial({map:panelT,roughness:.72}),.62),trimM=new T.MeshStandardMaterial({map:grain(canvasTex,rnd,{base:[158,112,62],dark:[96,60,30],knots:2}),roughness:.6})
 const slats=worldMapped(new T.MeshStandardMaterial({map:canvasTex(64,256,(c,w,h)=>{for(let i=0;i<4;i++){c.fillStyle=['#a98853','#b0905a','#a28250','#ad8c56'][i];c.fillRect(0,i*64,w,64);c.fillStyle='#4b3820';c.fillRect(0,i*64,w,7)}},true),roughness:.85}),.62)
 const floorM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(c,w,h)=>{c.fillStyle='#b47f6b';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle=`rgba(${rnd()<.5?'70,34,26':'214,150,130'},${rnd()*.13})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*3)}for(let i=0;i<14;i++){c.fillStyle=`rgba(60,36,30,${.03+rnd()*.07})`;c.beginPath();c.ellipse(rnd()*w,rnd()*h,20+rnd()*70,14+rnd()*40,rnd()*3,0,7);c.fill()}},true),roughness:.72}),2)
 const put=(geo,m,shadow=true,p=g)=>{const o=new T.Mesh(geo,m);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
 const rb=(m,x,y,z,w,h,d,r=.008,p=g)=>{const o=put(new RoundedBoxGeometry(w,h,d,3,r),m,true,p);o.position.set(x,y,z);return o}
 put(bx(b.x1-b.x0,.03,b.z1-b.z0,(b.x0+b.x1)/2,F-.012,(b.z0+b.z1)/2),floorM,false)
 // ---- Walls: a face inside, one outside, openings cut out of both.
 const t=.11,wall=(axis,at,a,c,out,holes)=>{
  const cuts=[a,...holes.flatMap(h=>[h[0],h[1]]),c].sort((p,q)=>p-q),piece=(u0,u1,y0,y1)=>{if(u1-u0<.005||y1-y0<.005)return;for(const [m,o] of [[pine,-out*t*.27],[slats,out*t*.27]]){const w=t*.46;put(axis==='x'?bx(w,y1-y0,u1-u0,at+o,(y0+y1)/2,(u0+u1)/2):bx(u1-u0,y1-y0,w,(u0+u1)/2,(y0+y1)/2,at+o),m)}}
  for(let i=0;i<cuts.length-1;i++){const u0=cuts[i],u1=cuts[i+1],h=holes.find(q=>u0>=q[0]-.001&&u1<=q[1]+.001);if(!h)piece(u0,u1,F,top);else{piece(u0,u1,F,h[2]);piece(u0,u1,h[3],top)}}
 }
 const glass=new T.MeshPhysicalMaterial({color:0xe9f1ee,roughness:.05,metalness:0,transparent:true,opacity:.13,envMapIntensity:.8,depthWrite:false}),panes=[]
 const window_=(axis,at,u0,u1,y0,y1,n,open)=>{
  for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;put(axis==='x'?bx(t+.03,y1-y0,.06,at,(y0+y1)/2,u):bx(.06,y1-y0,t+.03,u,(y0+y1)/2,at),trimM)}
  for(const [y,d] of [[y0,.1],[y1,.03]])put(axis==='x'?bx(t+d,.05,u1-u0+.08,at,y,(u0+u1)/2):bx(u1-u0+.08,.05,t+d,(u0+u1)/2,y,at),trimM)
  if(open)return
  const p=put(axis==='x'?bx(.006,y1-y0,u1-u0,at,(y0+y1)/2,(u0+u1)/2):bx(u1-u0,y1-y0,.006,(u0+u1)/2,(y0+y1)/2,at),glass,false);p.receiveShadow=false;p.renderOrder=5;panes.push(p)
 }
 // The front wall: the door at the left, the window to the launch beside it.
 // Over the platforms an open counter between posts; glass on the right.
 const d0=b.door.z-b.door.w/2,d1=b.door.z+b.door.w/2,f0=d1+.14,f1=b.z1-t-.02
 wall('x',b.x1-t/2,b.z0,b.z1,1,[[d0,d1,F,F+2.08],[f0,f1,sill,head]]);window_('x',b.x1-t/2,f0,f1,sill,head,3)
 wall('x',b.x0+t/2,b.z0,b.z1,-1,[[b.z0+.66,f1,sill-.12,head]]);window_('x',b.x0+t/2,b.z0+.66,f1,sill-.12,head,3,true)
 wall('z',b.z1-t/2,b.x0+t,b.x1-t,1,[[b.x0+.2,b.x1-.2,sill-.12,head]]);window_('z',b.z1-t/2,b.x0+.2,b.x1-.2,sill-.12,head,2)
 wall('z',b.z0+t/2,b.x0+t,b.x1-t,-1,[[b.x0+.4,b.x1-.7,sill-.12,head]]);window_('z',b.z0+t/2,b.x0+.4,b.x1-.7,sill-.12,head,1)
 // Lattice of square laths outside, below the windows.
 {
  const q=[],lat=(axis,at,u0,u1,y0,y1)=>{for(let y=y0;y<=y1+.001;y+=.115)q.push(axis==='x'?bx(.03,.034,u1-u0,at,y,(u0+u1)/2):bx(u1-u0,.034,.03,(u0+u1)/2,y,at));const n=Math.round((u1-u0)/.2);for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;q.push(axis==='x'?bx(.034,y1-y0,.034,at,(y0+y1)/2,u):bx(.034,y1-y0,.034,u,(y0+y1)/2,at))}}
  lat('x',b.x1+.03,d1+.1,b.z1,F-.5,sill-.03);lat('x',b.x0-.03,b.z0,b.z1,F-.02,sill-.16);lat('z',b.z1+.03,b.x0,b.x1,F-.02,sill-.16);lat('z',b.z0-.03,b.x0,b.x1,F-.02,sill-.16);put(prep(q),stn.tanM);const back=M(0x3a2d1e,.95,.02,null);for(const g of [bx(.012,sill-F+.42,b.z1-d1-.1,b.x1+.008,(sill+F-.5)/2,(b.z1+d1+.1)/2),bx(.012,sill-F-.14,b.z1-b.z0,b.x0-.008,(sill+F-.14)/2,(b.z0+b.z1)/2),bx(b.x1-b.x0,sill-F-.14,.012,(b.x0+b.x1)/2,(sill+F-.14)/2,b.z1+.008),bx(b.x1-b.x0,sill-F-.14,.012,(b.x0+b.x1)/2,(sill+F-.14)/2,b.z0-.008)])put(g,back)
  // Its floor beams.
  for(const x of [b.x0+.06,b.x1-.06])put(bx(.12,.3,b.z1-b.z0,x,F-.18,(b.z0+b.z1)/2),stn.tanM);for(const z of [b.z0+.06,b.z1-.06])put(bx(b.x1-b.x0,.3,.12,(b.x0+b.x1)/2,F-.18,z),stn.tanM);for(const z of [b.z0+.08,b.z1-.08])put(cy(.08,F-.33-P,'y',b.x0+.1,(F-.33+P)/2,z,16),stn.tanM)
 }
 for(const z of [d0-.035,d1+.035])put(bx(t+.05,2.1,.07,b.x1-t/2,F+1.05,z),trimM);put(bx(t+.05,.07,b.door.w+.14,b.x1-t/2,F+2.11,b.door.z),trimM);put(bx(t+.02,.01,b.door.w,b.x1-t/2,F-.001,b.door.z),M(0x9a958b,.85,.05,null),false)
 // The door stands open against the wall outside.
 {const o=put(bx(.045,2.03,b.door.w-.3,b.x1+.075,F+1.03,d0-.42),slats);o.userData.door=true;put(cy(.026,.07,'x',b.x1+.13,F+1,d0-.1,14),zinc)}
 put(bx(b.x1-b.x0+.3,.09,b.z1-b.z0+.3,(b.x0+b.x1)/2,top+.045,(b.z0+b.z1)/2),stn.greenT);put(bx(b.x1-b.x0-.1,.02,b.z1-b.z0-.1,(b.x0+b.x1)/2,top-.012,(b.z0+b.z1)/2),pine,false)
 for(const [x0,x1,z0,z1] of [[b.x0+t,b.x1-t,b.z1-t-.018,b.z1-t],[b.x1-t-.018,b.x1-t,d1+.07,b.z1-t]])put(bx(x1-x0,.09,z1-z0,(x0+x1)/2,F+.045,(z0+z1)/2),trimM)
 // Signs outside: two notices to the platforms, one by the stairs.
 {
  const board=(w,h,x,y,z,ry,m)=>{put(new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),m,false)}
  const notice=new T.MeshStandardMaterial({roughness:.6,map:canvasTex(260,250,(c,w,h)=>{c.fillStyle='#f3f1ec';c.fillRect(0,0,w,h);c.fillStyle='#c0282c';c.fillRect(8,8,w-16,58);c.textAlign='center';c.fillStyle='#fff';c.font='bold 44px Arial';c.fillText('NOTICE',w/2,53);c.fillStyle='#20242a';c.font='bold 27px Arial';['Loose Articles','Are Not Permitted','On This Ride.'].forEach((q,i)=>c.fillText(q,w/2,104+i*33));for(let i=0;i<4;i++){c.strokeStyle='#c0282c';c.lineWidth=5;c.beginPath();c.arc(48+i*55,212,19,0,7);c.moveTo(35+i*55,199);c.lineTo(61+i*55,225);c.stroke()}})})
  for(const z of [.9,1.5])board(.44,.43,b.x0-.055,F+.85,z,-pi/2,notice)
  board(.72,.24,b.x0+.95,F+.76,b.z1+.055,0,new T.MeshStandardMaterial({roughness:.6,map:canvasTex(360,120,(c,w,h)=>{c.fillStyle='#17614f';c.fillRect(0,0,w,h);c.strokeStyle='#a7d63c';c.lineWidth=5;c.strokeRect(4,4,w-8,h-8);c.fillStyle='#e9efe2';c.font='italic bold 34px "Trebuchet MS",Arial';c.textAlign='center';c.fillText('Please Hold',w/2,50);c.fillText('Handrails',w/2,92)})}))
 }
 // ---- The panel's cabinet: a deep stainless body under a sloped lid.
 {
  const w=desk.W/1000,h=desk.H/1000,half=h/2+.004,lid=new T.Group(),mx=con.x+.02,my=F+.965;lid.position.set(mx,my,con.z);lid.rotation.set(-tilt,-pi/2,0,'YXZ');g.add(lid)
  lid.add(panel.mount);panel.mount.scale.setScalar(.001)
  const on=(v,q)=>[mx+v*Math.sin(tilt)-q*Math.cos(tilt),my+v*Math.cos(tilt)+q*Math.sin(tilt)],lo=on(-half,-.014),hi=on(half,-.014)
  const side=new T.Shape([[hi[0]-.012,F],[lo[0]+.05,F],[lo[0]+.03,lo[1]-.075],[lo[0]+.004,lo[1]-.07],[lo[0]+.004,lo[1]],[hi[0]-.012,hi[1]]].map(([x,y])=>new T.Vector2(x,y)))
  const o=put(new T.ExtrudeGeometry(side,{depth:w-.02,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelOffset:-.002,bevelSegments:2}).translate(0,0,con.z-(w-.02)/2),steel);o.castShadow=true
  for(const z of [-.24,.24]){const l=put(cy(.0105,.012,'x',lo[0]-.001,lo[1]-.036,con.z+z,18),zinc);put(bx(.002,.004,.012,lo[0]-.0078,lo[1]-.036,con.z+z),black,false)}
  for(const [y,z] of [[.52,.36],[.52,-.36],[.1,.36],[.1,-.36]])put(cy(.006,.004,'x',lo[0]+.036,F+y,con.z+z,12),zinc,false)
 }
 const things=[],face=b.x1-t
 // ---- On the front wall, left to right: telephone, rack with its list, the
 // red box with the microphone, the junction box with its lid up.
 {
  const z=d1+.2,y=F+1.09;rb(beige,face-.02,y,z,.04,.21,.11,.012);rb(beige,face-.06,y+.01,z-.0,.035,.2,.05,.016);for(const e of [-1,1])rb(beige,face-.052,y+.01+e*.085,z,.05,.05,.056,.018)
  const pts=[];for(let i=0;i<=130;i++){const u=i/130;pts.push([face-.05+Math.cos(i*.9)*.009,y-.1-.34*Math.sin(u*pi)-.05*u,z+.05*u-.02+Math.sin(i*.9)*.009])}put(tube(pts,.003,{seg:5,n:380}),beige,false)
  things.push({at:V(face-.05,y,z),r:.17,hit:{kind:'phone',label:'Phone'}})
 }
 {
  const z=con.z-.13,y=F+1.12;rb(grayM,face-.05,y,z,.1,.17,.24,.004);for(const [q,n] of [[.045,'108'],[-.035,'94']]){put(bx(.003,.062,.15,face-.1015,y+q,z-.03),black,false);const p=put(new T.PlaneGeometry(.06,.024).rotateY(-pi/2).translate(face-.1035,y+q+.004,z-.05),new T.MeshStandardMaterial({map:canvasTex(120,48,(c,w,h)=>{c.fillStyle='#0d120f';c.fillRect(0,0,w,h);c.fillStyle='#d8e6cf';c.font='bold 34px monospace';c.textAlign='center';c.fillText(n,w/2,36)}),roughness:.4}),false);for(const u of [.02,.045]){put(cy(.0075,.016,'x',face-.11,y+q,z+u,14),zinc,false)}}
  const p=put(new T.PlaneGeometry(.3,.4).rotateY(-pi/2).translate(face-.004,F+.96,con.z+.86),new T.MeshStandardMaterial({roughness:.8,map:canvasTex(300,400,(c,w,h)=>{c.fillStyle='#eeefec';c.fillRect(0,0,w,h);c.fillStyle='#2d6b48';c.font='bold 17px Arial';c.fillText('KINGDA KA · OPENING LIST',16,28);c.fillStyle='#444';for(let i=0;i<17;i++){c.fillStyle='#777';c.fillRect(16,48+i*19,10,10);c.fillStyle='#5a5c5e';c.fillRect(34,51+i*19,120+(i*53%110),4)}c.fillStyle='#38423c';c.fillRect(w-20,8,12,12)})}),false)
 }
 let mic
 {
  const z=con.z+.36,y=F+1.13;rb(red,face-.035,y,z,.07,.15,.24,.004);mic=new T.Group();mic.position.set(face-.09,y+.015,z-.03);g.add(mic);rb(black,0,0,0,.036,.085,.06,.012,mic);put(cy(.02,.004,'x',-.019,.012,0,18),grayM,false,mic)
  put(prep([cy(.014,.012,'x',face-.076,y-.01,z+.075,18),bx(.012,.022,.004,face-.088,y-.01,z+.075)]),zinc,false)
  const pts=[];for(let i=0;i<=120;i++){const u=i/120;pts.push([face-.08+Math.cos(i*.92)*.009,y-.03-.26*Math.sin(u*pi)*(1-.3*u)-.03*u,z-.03+.1*u+Math.sin(i*.92)*.009])}put(tube(pts,.003,{seg:5,n:360}),black,false)
  put(new T.PlaneGeometry(.09,.03).rotateY(-pi/2).translate(face-.0715,y+.055,z+.065),new T.MeshStandardMaterial({map:canvasTex(180,60,(c,w,h)=>{c.fillStyle='#b01a1c';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='bold 30px Arial';c.textAlign='center';c.fillText('PUBLIC ADDRESS',w/2,40,w-10)}),roughness:.5}),false)
  things.push({at:mic.position.clone(),r:.15,hit:{kind:'mic',label:'Microphone'}})
 }
 {const z=con.z+1.3,y=F+1.02;rb(zinc,face-.05,y,z,.1,.2,.2,.004);const l=rb(zinc,face-.18,y+.17,z,.18,.004,.2,.002);l.rotation.z=.75;put(prep([cy(.012,1.2,'z',face-.03,F+1.02,z-.7,12),cy(.012,.9,'y',face-.03,F+.5,z,12)]),zinc)}
 // ---- Crates in the corner at the right, a chair, the log on its clip.
 {
  const crate=(x,y,z,c,turn)=>{const o=new T.Group();o.position.set(x,y,z);o.rotation.y=turn;g.add(o);const m=M(c,.6,.02,null),q=[];for(const [w,d,X,Z] of [[.33,.012,0,.16],[.33,.012,0,-.16],[.012,.33,.16,0],[.012,.33,-.16,0]]){q.push(bx(w,.05,d,X,.025,Z),bx(w,.05,d,X,.25,Z));for(let i=0;i<7;i++){const u=-.15+i*.05;q.push(w>d?bx(.014,.2,d,X+u,.14,Z):bx(w,.2,.014,X,.14,Z+u))}for(const h of [.11,.18])q.push(bx(w,.012,d,X,h,Z))}q.push(bx(.32,.012,.32,0,.01,0));put(prep(q),m,true,o);return o}
  const z=con.z+.98;crate(face-.2,F,z,0x1d5a3a,.1);crate(face-.2,F+.28,z,0x1d5a3a,-.06);const c=crate(face-.42,F,z+.38,0x4b3424,-.12);const blue=M(0x2a62a8,.4,.02,null);put(prep([cy(.035,.2,'y',-.07,.13,.05,14),cy(.012,.05,'y',-.07,.25,.05,8)]),blue,true,c);put(prep([cy(.04,.22,'y',.05,.14,-.04,14),cy(.013,.05,'y',.05,.27,-.04,8)]),M(0xe8e6dc,.4,.02,null),true,c);crate(face-.2,F,con.z+.56,0x17181a,.05)
  const x=b.x0+t,log=put(new T.PlaneGeometry(.23,.31).rotateY(pi/2).translate(x+.012,F+.78,b.z1-.55),new T.MeshStandardMaterial({roughness:.8,map:canvasTex(230,310,(c,w,h)=>{c.fillStyle='#f1efe6';c.fillRect(0,0,w,h);c.fillStyle='#222';c.font='bold 21px Arial';c.textAlign='center';c.fillText('KINGDA KA',w/2,34);c.font='13px Arial';c.fillText('LAUNCH LOG',w/2,54);c.strokeStyle='#9aa';for(let y=70;y<h-10;y+=19){c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke()}c.strokeStyle='#26418f';c.lineWidth=1.6;for(let y=85;y<220;y+=19){c.beginPath();for(let x=16;x<w-20;x+=6)c.lineTo(x,y+Math.sin(x*1.3+y)*4);c.stroke()}})}),false);put(bx(.008,.35,.26,x+.006,F+.78,b.z1-.55),trimM);put(bx(.02,.03,.1,x+.02,F+.945,b.z1-.55),zinc)
 }
 // One lamp at the ceiling and its switch by the door.
 const lamp=new T.MeshStandardMaterial({color:0xfff4e0,emissive:0xffecca,emissiveIntensity:1.1,roughness:.5});put(prep([cy(.16,.05,'y',(b.x0+b.x1)/2,top-.05,(b.z0+b.z1)/2,28)]),lamp,false);rb(beige,b.x1-.4,F+1.15,b.z0+t+.006,.07,.115,.01,.003);put(bx(.012,.03,.012,b.x1-.4,F+1.15,b.z0+t+.016),beige,false)
 const {shade}=indoors([glass,lamp,...panel.own]);shade(g,.42,.2)
 g.updateWorldMatrix(true,true);panel.settle()
 const p=V()
 function pick(nx,ny,cam){
  let best=null,bd=1
  for(const t of things){p.copy(t.at);const d=p.distanceTo(cam.position);if(d>3.2)continue;p.project(cam);if(p.z>1)continue;const r=t.r/d/Math.tan(cam.fov*pi/360),q=Math.hypot((p.x-nx)*cam.aspect,p.y-ny)/r;if(q<bd){bd=q;best=t.hit}}
  return best
 }
 return {g,pick,mic,micTop:mic.position.clone(),glass,
  // The metal in here and the panel's hardware.
  reflect(env){for(const m of [steel,zinc,black,grayM,red,beige])m.envMap=env;panel.reflect(env)}}
}
