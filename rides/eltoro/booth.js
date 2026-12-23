// What stands in El Toro's operator booth, after the player's photographs of
// 2009: behind the half wall, planked inside in raw pine, the operator's panel
// tilted up on its gray square post (plate 6078) with a red Amerex
// extinguisher to its right, a gray control box with a gooseneck conduit
// between it and the sloped stainless desk to its left, and beyond that the
// CONTROL PANEL POWER DISCONNECT with its red handle on yellow. The handheld
// microphone is from a video of the ride's operator; the telephone, the log
// and the yellow mop bucket's exact places are estimates. The half wall, the
// floor and the steps are in station.js.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P} from './track.js'
import {station} from './platform.js'
import {op as opSize,desk as deskSize} from './desk.js'
import {prep,cy,tube} from './wood.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const {booth:b,console:con,desk}=station,F=b.floor,cap=P+b.wall
// The half wall's planked inner face.
const face=b.z1-.17
export const tilt={op:.62,desk:1.1}
export function makeBooth({S,world,panel}){
 const {M,B,beam,canvasTex}=S,g=new T.Group();world.add(g);g.userData.keep=true
 const gray=M(0x8f9694,.5,.25,null),steel=M(0xb7b9ba,.34,.75,null),dark=M(0x1b1d1f,.7,.1,null),black=M(0x141517,.5,.15,null),zinc=M(0x9ea3a6,.42,.7,null)
 const rb=(m,x,y,z,w,h,d,r=.008,p=g)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 // ---- Pine planks along the inside of the half wall, a doubled rail under
 // the cap and studs between.
 {
  let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  const grain=canvasTex(1024,512,(c,w,h)=>{for(let k=0;k<6;k++){const v=.9+rnd()*.16;c.fillStyle=`rgb(${168*v|0},${122*v|0},${76*v|0})`;c.fillRect(0,k*h/6,w,h/6-3);for(let i=0;i<34;i++){const y=k*h/6+rnd()*(h/6-4);c.strokeStyle=`rgba(96,58,26,${.1+rnd()*.24})`;c.lineWidth=.7+rnd()*1.8;c.beginPath();c.moveTo(0,y);const a=rnd()*9;for(let x=0;x<=w;x+=40)c.lineTo(x,y+Math.sin(x*.009+a)*4);c.stroke()}for(let i=0;i<3;i++){const x=rnd()*w,y=k*h/6+20+rnd()*(h/6-40);c.fillStyle='rgba(74,40,16,.75)';c.beginPath();c.ellipse(x,y,9,5,0,0,7);c.fill()}c.fillStyle='#2a1a0d';c.fillRect(0,k*h/6+h/6-3,w,3)}})
  const pine=new T.MeshStandardMaterial({map:grain,roughness:.82});grain.wrapS=grain.wrapT=T.RepeatWrapping
  const board=(y0,y1,z0,z1,x0=b.x0+.07,x1=b.x1)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),pine),uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/2.4,uv.getY(i)*(y1-y0)/1.1);o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);o.castShadow=o.receiveShadow=true;g.add(o)}
  board(F,cap-.02,face,b.z1-.1);board(cap-.1,cap-.005,face-.05,face);board(F+.5,F+.59,face-.04,face)
 }
 const label=(w,h,x,y,z,turn,draw,lift=0)=>{const t=canvasTex(Math.round(w*1400),Math.round(h*1400),draw),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(x,y,z);o.rotation.set(lift,turn,0,'YXZ');g.add(o);return o}
 // ---- The operator's panel on its post: the face looks up at whoever stands
 // before it, its upper edge level with the wall's cap.
 {
  const top=new T.Group();top.position.set(con.x,F+1.045,face-.2);top.rotation.set(-tilt.op,pi,0,'YXZ');g.add(top)
  const w=opSize.W/1000,h=opSize.H/1000,d=.152
  rb(steel,0,0,-d/2-.004,w-.004,h-.004,d,.006,top)
  top.add(panel.mount);panel.mount.scale.setScalar(.001)
  // A square post with its bolted plate and foot.
  rb(gray,con.x,F+.46,face-.12,.1,.92,.1,.004);rb(gray,con.x,F+.006,face-.12,.22,.012,.22,.003)
  rb(gray,con.x,F+.9,face-.13,.14,.014,.16,.003)
  label(.1,.055,con.x,F+.8,face-.1715,pi,(c,W,H)=>{c.fillStyle='#ecebe4';c.fillRect(0,0,W,H);c.fillStyle='#222';c.textAlign='center';c.font='bold 13px Georgia';c.fillText('COMMUNITY AFFAIRS',W/2,20,W-14);c.font='bold 30px Georgia';c.fillText('6078',W/2,54);for(const x of [9,W-9])for(const y of [9,H-9]){c.beginPath();c.arc(x,y,4,0,7);c.fill()}})
  const cord=new T.Mesh(tube([[con.x+.05,F+.97,face-.05],[con.x+.09,F+.7,face-.035],[con.x+.08,F+.1,face-.035]],.014,{n:20}),black);g.add(cord)
 }
 // ---- The gray box with the gooseneck, and its paper label.
 {
  const x=con.x+.36,z=face-.075;rb(gray,x,F+.9,z,.2,.26,.13,.006);rb(gray,x,F+.9,z-.068,.206,.266,.008,.003)
  label(.13,.07,x,F+.95,z-.0735,pi,(c,W,H)=>{c.fillStyle='#f4f3ee';c.fillRect(0,0,W,H);c.fillStyle='#222';c.font='italic bold 17px Georgia';c.fillText('El Toro –',10,22);c.fillStyle='#8b8b8b';for(let y=34;y<H-8;y+=9)c.fillRect(10,y,W-20-(y%4)*12,3)})
  g.add(new T.Mesh(prep([cy(.03,.02,'y',x+.02,F+1.04,z,18),cy(.02,.05,'y',x+.02,F+1.07,z,14)]),zinc));const hose=new T.Mesh(tube([[x+.02,F+1.09,z],[x+.025,F+1.2,z+.01],[x+.07,F+1.31,z+.05],[x+.17,F+1.33,z+.16]],.0135,{n:30}),zinc);hose.castShadow=true;g.add(hose)
  g.add(new T.Mesh(tube([[x-.04,F+.77,z],[x-.04,F+.62,z],[x-.01,F+.5,z+.03],[x+.2,F+.46,z+.04]],.017,{n:24}),black))
 }
 // ---- The extinguisher on the floor to the right.
 {
  const x=con.x-.27,z=face-.12,red=M(0xb3131a,.32,.12,null)
  const o=new T.Mesh(prep([cy(.082,.4,'y',x,F+.23,z,28),new T.SphereGeometry(.082,28,10,0,2*pi,0,pi/2).scale(1,.62,1).translate(x,F+.43,z)]),red);o.castShadow=true;g.add(o)
  g.add(new T.Mesh(prep([cy(.028,.05,'y',x,F+.5,z,14),cy(.05,.03,'y',x,F+.015,z,20)]),black));beam(g,zinc,[x,F+.53,z],[x,F+.55,z-.12],.02,.012);beam(g,zinc,[x,F+.545,z],[x,F+.585,z-.115],.02,.008);g.add(new T.Mesh(tube([[x+.03,F+.52,z],[x+.1,F+.45,z-.02],[x+.1,F+.25,z-.03],[x+.085,F+.12,z-.03]],.011,{n:20}),black))
  label(.13,.12,x,F+.3,z-.0835,pi,(c,W,H)=>{c.fillStyle='#b3131a';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.beginPath();c.moveTo(W/2,34);c.lineTo(W-6,72);c.lineTo(W/2,110);c.lineTo(6,72);c.fill();c.fillStyle='#b3131a';c.textAlign='center';c.font='bold 30px Arial';c.fillText('AMEREX',W/2,83,W-30);c.fillStyle='#fff';c.fillRect(20,122,W-40,34)})
 }
 // ---- The control desk: a deep stainless cabinet with a sloped lid.
 {
  const w=deskSize.W/1000,h=deskSize.H/1000,a=tilt.desk,half=h/2+.012,top=new T.Group(),my=F+.9,mz=face-.012-half*Math.sin(a)-.02;top.position.set(desk.x,my,mz);top.rotation.set(-a,pi,0,'YXZ');g.add(top)
  // Its side: v up the slope, w out of it.
  const on=(v,q)=>[mz+v*Math.sin(a)-q*Math.cos(a),my+v*Math.cos(a)+q*Math.sin(a)],lo=on(-half,-.004),hi=on(half,-.004)
  const side=new T.Shape([[hi[0],F+.09],[lo[0]+.035,F+.09],[lo[0]+.035,lo[1]-.1],[lo[0],lo[1]-.05],lo,hi].map(([z,y])=>new T.Vector2(z,y)))
  const body=new T.Mesh(new T.ExtrudeGeometry(side,{depth:w+.012,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelOffset:-.003,bevelSegments:2}).rotateY(-pi/2),steel);body.position.x=desk.x+(w+.012)/2;body.castShadow=body.receiveShadow=true;g.add(body)
  for(const x of [-1,1])for(const z of [lo[0]+.08,hi[0]-.06])rb(gray,desk.x+x*(w/2-.05),F+.045,z,.05,.09,.05,.004)
  top.add(panel.deskMount);panel.deskMount.scale.setScalar(.001)
  // The door's seams and latches on the operator's side, conduits behind.
  const fz=lo[0]+.0335;for(const x of [-.435,0,.435])B(g,dark,desk.x+x,F+.46,fz,.004,.66,.003,{shadow:false});for(const x of [-.05,.05])rb(zinc,desk.x+x,F+.6,fz-.006,.022,.07,.014,.004)
  for(const x of [.3,.37])g.add(new T.Mesh(cy(.02,.3,'y',desk.x+x,F-.05+.15,hi[0]-.05,14),zinc))
 }
 // ---- The power disconnect at the desk's far end: red handle on yellow.
 {
  const x=desk.x+.71,z=face-.09,y=F+.78;rb(gray,x,y,z,.24,.36,.16,.006);rb(gray,x,y,z-.083,.246,.366,.008,.003)
  label(.19,.07,x,y+.105,z-.0885,pi,(c,W,H)=>{c.fillStyle='#f4f3ee';c.fillRect(0,0,W,H);c.fillStyle='#1d2a6b';c.textAlign='center';c.font='bold 27px Arial';c.fillText('CONTROL PANEL',W/2,30);c.fillText('POWER DISCONNECT',W/2,62,W-14)})
  rb(M(0xf0b90c,.45,.05,null),x,y-.06,z-.089,.1,.1,.006,.018);const red=M(0xc0142a,.38,.05,null),h=new T.Mesh(prep([cy(.036,.02,'z',x,y-.06,z-.102,28)]),red);h.castShadow=true;g.add(h);rb(red,x,y-.06,z-.118,.024,.084,.03,.006);rb(dark,x,y-.045,z-.1345,.012,.03,.003,.001)
  g.add(new T.Mesh(cy(.02,.6,'y',x,F+.3,z,14),zinc))
 }
 // ---- The microphone on its hook, its coiled cord down to an amplifier; the
 // telephone and the log on the front wall.
 const things=[],hangs=V(con.x+.8,F+1.04,face-.062),mic=new T.Group();g.add(mic)
 {
  const {x,y,z}=hangs;mic.position.copy(hangs)
  const o=new T.Mesh(prep([cy(.02,.11,'y',0,-.055,0,18,.0155),new T.SphereGeometry(.0245,18,12).translate(0,.016,0)]),black);o.castShadow=true;mic.add(o);B(mic,zinc,0,-.06,-.018,.008,.02,.006,{shadow:false})
  rb(zinc,x,y-.03,z+.028,.05,.03,.02,.004)
  const pts=[],n=150;for(let i=0;i<=n;i++){const u=i/n,k=Math.min(1,u*9,(1-u)*9);pts.push([x+.03*u+Math.cos(i*.92)*.011*k,y-.11-.36*u-.04*Math.sin(u*pi),z+.012+Math.sin(i*.92)*.011*k])}
  g.add(new T.Mesh(tube(pts,.0032,{seg:5,n:420}),black));rb(black,x+.03,F+.53,face-.075,.24,.09,.15,.006);for(const k of [-.07,-.03,.01])g.add(new T.Mesh(cy(.009,.014,'z',x+.03+k,F+.535,face-.156,12),zinc))
  things.push({at:hangs,r:.13,hit:{kind:'mic',label:'Microphone'}})
 }
 {
  const x=b.x1-.03,z=-2.3,y=F+1.25,o=rb(black,x-.035,y,z,.07,.22,.11,.014);rb(black,x-.09,y+.005,z+.0,.036,.235,.05,.016)
  for(let r=0;r<4;r++)for(let k=0;k<3;k++)B(g,0xc9cbc8,x-.071,y+.02-r*.02,z+.033+k*.0,.002,.012,.01,{shadow:false})
  g.add(new T.Mesh(tube([[x-.09,y-.12,z],[x-.1,y-.28,z+.02],[x-.08,y-.34,z+.05],[x-.05,y-.2,z+.05],[x-.04,y-.11,z+.03]],.005,{n:40}),black));o.userData.keep=true
  things.push({at:V(x-.07,y,z),r:.18,hit:{kind:'phone',label:'Phone'}})
  const log=label(.22,.3,x-.022,F+1.22,-2.78,-pi/2,(c,w,h)=>{c.fillStyle='#f3f1e9';c.fillRect(0,0,w,h);c.fillStyle='#222';c.font='bold 26px Arial';c.textAlign='center';c.fillText('EL TORO',w/2,46);c.font='18px Arial';c.fillText('OPERATOR LOG',w/2,72);c.strokeStyle='#9aa';for(let y=92;y<h-12;y+=24){c.beginPath();c.moveTo(14,y);c.lineTo(w-14,y);c.stroke()}for(const x of [80,200]){c.beginPath();c.moveTo(x,84);c.lineTo(x,h-14);c.stroke()}c.strokeStyle='#26418f';c.lineWidth=2;for(let y=110;y<270;y+=24){c.beginPath();for(let x=20;x<w-30;x+=7)c.lineTo(x,y+Math.sin(x*1.3+y)*5);c.stroke()}})
  B(g,0x6b4a2c,x-.014,F+1.22,-2.78,.008,.35,.25);B(g,zinc,x-.03,F+1.385,-2.78,.02,.03,.1);log.userData.keep=true
 }
 // Orange bucket and the yellow lid of the cooler by the step.
 {const o=new T.Mesh(prep([cy(.15,.36,'y',b.x0+.36,F+.18,-2.98,26,.125)]),M(0xe0521a,.5,.02,null));o.castShadow=true;g.add(o)}
 g.updateWorldMatrix(true,true);panel.settle()
 // The nearest thing under the pointer.
 const p=V()
 function pick(nx,ny,cam){
  let best=null,bd=1
  for(const t of things){p.copy(t.at);const d=p.distanceTo(cam.position);if(d>3.2)continue;p.project(cam);if(p.z>1)continue;const r=t.r/d/Math.tan(cam.fov*pi/360),q=Math.hypot((p.x-nx)*cam.aspect,p.y-ny)/r;if(q<bd){bd=q;best=t.hit}}
  return best
 }
 return {g,pick,micTop:hangs,mic}
}
