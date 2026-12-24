// Jersey Devil Coaster's operator booth in three.js, after the few seconds the
// player's videos show of it, their 360 degree photograph and what they say: a
// small cabin of dark navy ribbed siding on the load side, gray corners, a flat
// roof with a deep bronze edge that falls away from the track, one big
// black-framed pane toward it over a gray sill. The door is at the front end,
// beside a narrow window; it stands open on a landing of boards a step up from
// the platform. The rear end has a window only. Inside, the panel stands under
// the big pane in the operator's right hand corner, its back edge just below the
// sill, a ledge of zinc runs round under the windows and an air conditioner
// hangs on the back wall: the player's photograph of the booth being built.
// Telephone, microphone, log and the finish of the walls are estimates.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {station,tilt,panelAt} from './platform.js'
import {points} from './lockout.js'
import {face} from './desk.js'
import {prep,bx,cy,tube} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,b=station.booth,F=b.floor
export {tilt}
export const deskAt=panelAt
export function makeBooth({S,world,panel}){
 const {M,B,canvasTex}=S,g=new T.Group();world.add(g)
 const D=b.floor-.15,inner=M(0x9ba0a2,.75,.05,null),black=M(0x141517,.5,.15,null),zinc=S.zinc,steel=M(0xb4b8ba,.36,.7,null),gray=M(0x9aa0a4,.5,.25,null),light=M(0xc9cccd,.5,.2,null),bronze=M(0x6e6a63,.5,.3,null)
 // Siding: upright ribs, one every ten centimeters.
 const siding=(()=>{const t=canvasTex(256,64,(c,w,h)=>{c.fillStyle='#262d3a';c.fillRect(0,0,w,h);for(let i=0;i<4;i++){const x=i*64,q=c.createLinearGradient(x,0,x+64,0);for(const [k,v] of [[0,'#12161e'],[.08,'#1a202b'],[.2,'#39435a'],[.3,'#2a3242'],[.82,'#262d3b'],[.94,'#161b25'],[1,'#12161e']])q.addColorStop(k,v);c.fillStyle=q;c.fillRect(x,0,64,h)}},true);t.repeat.set(2.5,1);return new T.MeshStandardMaterial({map:t,roughness:.52,metalness:.25})})()
 const rb=(m,x,y,z,w,h,d,r=.008,p=g)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 const {x0,x1,z0,z1,door}=b,t=b.wall,{sill,head}=b,top=z=>b.low+(b.high-b.low)*(z-z0)/(z1-z0)
 const glassM=new T.MeshPhysicalMaterial({color:0x101a1c,roughness:.05,metalness:0,transparent:true,opacity:.09,envMapIntensity:.8,depthWrite:false,side:T.DoubleSide})
 const glass=(w,h,x,y,z,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),glassM);o.position.set(x,y,z);o.rotation.y=ry;o.userData.keep=true;g.add(o)}
 // ---- Walls: an outline with its openings, siding outside and gray inside.
 // Heights are over the deck.
 const wall=(pts,holes,place)=>{for(const [m,o0,d] of [[siding,t*.45,t*.55],[inner,0,t*.45]]){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],D+p[1])));s.holes=holes.map(([a,c,e,f])=>new T.Path([[a,e],[c,e],[c,f],[a,f]].map(p=>new T.Vector2(p[0],D+p[1]))));const q=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,o0);place(q);const o=new T.Mesh(q,m);o.castShadow=o.receiveShadow=true;g.add(o)}}
 const win=[x0+.13,x1-.13],front=[-2.38,-2.16],back=[-3.2,-2.2],side=[[-z1,0],[-z0,0],[-z0,b.low],[-z1,b.high]],up=[.15,2.23]
 wall([[x0,0],[x1,0],[x1,b.high],[x0,b.high]],[[win[0],win[1],sill,head]],q=>q.translate(0,0,z1-t))                      // toward the track
 wall([[-x1,0],[-x0,0],[-x0,b.low],[-x1,b.low]],[],q=>q.rotateY(pi).translate(0,0,z0+t))                                 // the back
 wall(side,[[-front[1],-front[0],sill,head],[-door.z1,-door.z0,...up]],q=>q.rotateY(pi/2).translate(x1-t,0,0))           // the front end
 wall(side.map(([z,y])=>[-z,y]).reverse(),[[back[0],back[1],sill,head]],q=>q.rotateY(-pi/2).translate(x0+t,0,0))         // the rear end
 const mid=(sill+head)/2+D,tall=head-sill
 glass(win[1]-win[0],tall,(win[0]+win[1])/2,mid,z1-t/2,0);glass(front[1]-front[0],tall,x1-t/2,mid,(front[0]+front[1])/2,pi/2);glass(back[1]-back[0],tall,x0+t/2,mid,(back[0]+back[1])/2,pi/2)
 // Trim: gray corners, black at the front one toward the track; the gray sill
 // and head over the whole width, black frames in the openings.
 for(const [x,z,m] of [[x0,z0,gray],[x1,z0,gray],[x0,z1,gray],[x1,z1,black]])B(g,m,x,D+top(z)/2,z,.09,top(z),.09)
 B(g,black,x1+.004,D+top(-2.09)/2,-2.08,.08,top(-2.09),.09);B(g,gray,x1,D+1.2,(door.z1+front[0])/2,.09,2.4,.06)
 rb(gray,(x0+x1)/2,D+sill-.06,z1+.02,x1-x0+.02,.07,.17,.012);B(g,gray,(x0+x1)/2,D+head+.055,z1+.006,x1-x0,.075,.05)
 const framed=(a,c,lo,z,along,m,w=.05)=>{for(const y of [D+lo+w/2,D+head-w/2])along?B(g,m,(a+c)/2,y,z,c-a,w,.085):B(g,m,z,y,(a+c)/2,.085,w,c-a);for(const q of [a+w/2,c-w/2])along?B(g,m,q,D+(lo+head)/2,z,w,head-lo,.085):B(g,m,z,D+(lo+head)/2,q,.085,head-lo,w)}
 framed(win[0],win[1],sill,z1-t/2,true,black);framed(front[0],front[1],sill,x1-t/2,false,black,.035);framed(back[0]-.03,back[1]+.03,sill-.03,x0+t/2,false,light,.06)
 // Inside, a ledge of zinc under all of them.
 B(g,zinc,(x0+x1)/2,D+sill-.004,z1-t-.02,x1-x0-t*2,.012,.1);B(g,zinc,x1-t-.02,D+sill-.004,(front[0]+z1-t)/2,.1,.012,z1-t-front[0]);B(g,zinc,x0+t+.02,D+sill-.004,(back[0]+z1-t)/2,.1,.012,z1-t-back[0])
 for(const [x,z,w,d] of [[(x0+x1)/2,z1,x1-x0,.02],[(x0+x1)/2,z0,x1-x0,.02]])B(g,gray,x,D+.06,z,w,.12,d+.06);for(const z of [(z0+door.z0)/2,(door.z1+z1)/2])B(g,gray,x1,D+.06,z,.08,.12,z<-3?door.z0-z0:z1-door.z1);B(g,gray,x0,D+.06,(z0+z1)/2,.08,.12,z1-z0)
 // A small red box on the rear wall under its window.
 rb(M(0xc01a1e,.4,.05,null),x0-.05,D+.98,-2.42,.1,.26,.2,.012)
 // The roof: its deep edge hangs over all round.
 {const w=x1-x0+.5,d=z1-z0+.46,a=Math.atan2(b.high-b.low,z1-z0),y=D+(b.high+b.low)/2,o=new T.Mesh(new T.BoxGeometry(w,.27,d/Math.cos(a)),bronze);o.position.set((x0+x1)/2,y+.16,(z0+z1)/2);o.rotation.x=-a;o.castShadow=o.receiveShadow=true;g.add(o);const q=new T.Mesh(new T.BoxGeometry(w-.05,.03,d/Math.cos(a)-.05),M(0x8b867d,.6,.2,null));q.position.set((x0+x1)/2,y+.31,(z0+z1)/2);q.rotation.x=-a;g.add(q);const c=new T.Mesh(new T.BoxGeometry(x1-x0-.1,.02,(z1-z0)/Math.cos(a)-.1),M(0xd3d6d6,.8,.02,null));c.position.set((x0+x1)/2,y+.012,(z0+z1)/2);c.rotation.x=-a;g.add(c)}
 // The floor a step up, its mat; the frame of the door and the door, open
 // against its stop: navy with a brass knob, a dark jacket over it.
 B(g,M(0x4a4640,.85,.02,null),(x0+x1)/2,D+.07,(z0+z1)/2,x1-x0-.06,.15,z1-z0-.06);B(g,M(0x1c1e20,.95,0,null),(x0+x1)/2-.05,F+.006,(z0+z1)/2,x1-x0-.3,.012,z1-z0-.16)
 for(const z of [door.z0,door.z1])B(g,gray,x1-t/2,D+1.2,z,.1,2.1,.045);B(g,gray,x1-t/2,D+up[1]+.02,(door.z0+door.z1)/2,.1,.05,door.z1-door.z0+.05);B(g,steel,x1-t/2,F+.005,(door.z0+door.z1)/2,.12,.014,door.z1-door.z0)
 {
  const d=new T.Group();d.position.set(x1+.03,F+.015,door.z0-.012);d.rotation.y=.04;g.add(d);const w=door.z1-door.z0-.03,navy=M(0x232b3b,.45,.2,null),brass=M(0xc79a3a,.28,.85,null);rb(navy,w/2,1.02,0,w,2.03,.045,.004,d)
  for(const k of [-1,1]){const o=new T.Mesh(prep([cy(.026,.012,'z',w-.07,.96,k*.028,18),cy(.011,.04,'z',w-.07,.96,k*.045,12),new T.SphereGeometry(.028,18,12).scale(1,1,.8).translate(w-.07,.96,k*.07)]),brass);d.add(o)}for(const y of [.25,1.02,1.8])B(d,brass,0,y,.02,.02,.1,.02,{shadow:false})
  // The jacket: shoulders over the hook, sleeves hanging, a fold down the front.
  const cloth=M(0x14161b,.92,.02,null),J=new T.Group();J.position.set(w*.5,1.72,.045);d.add(J);const s=new T.Shape();[[0,.02],[.07,.0],[.2,-.06],[.235,-.16],[.2,-.24],[.215,-.72],[.1,-.76],[-.02,-.745],[-.13,-.765],[-.21,-.73],[-.195,-.24],[-.235,-.15],[-.2,-.06],[-.07,0]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:4,steps:1}),cloth);o.castShadow=true;J.add(o)
  for(const k of [-1,1]){const a=new T.Mesh(tube([[k*.2,-.1,.04],[k*.245,-.28,.05],[k*.235,-.5,.045],[k*.215,-.66,.055]],.042,{seg:10,n:18}),cloth);a.castShadow=true;J.add(a)}const c=new T.Mesh(tube([[-.075,.0,.05],[-.05,-.05,.085],[0,-.1,.095],[.05,-.05,.085],[.075,0,.05]],.018,{seg:8,n:18}),cloth);J.add(c);B(J,M(0x3a3d43,.5,.4,null),0,-.42,.064,.006,.6,.004,{shadow:false});B(J,steel,0,.03,.01,.012,.07,.012)
 }
 // The landing outside: boards along the platform on a frame, a white board
 // on its side toward the track.
 {
  const q=station.landing,w=q.x1-q.x0,n=9,l=(q.z1-q.z0-.02)/n,board=M(0x9a7a52,.85,.02),frame=M(0x5e4a33,.9,.02);for(let i=0;i<n;i++)rb(board,(q.x0+q.x1)/2+.01,D+.135,q.z0+l*(i+.5),w-.01,.03,l-.008,.004);for(const x of [q.x0+.05,q.x1-.03])B(g,frame,x,D+.06,(q.z0+q.z1)/2,.05,.12,q.z1-q.z0-.03);B(g,frame,(q.x0+q.x1)/2,D+.06,q.z0+.03,w-.04,.12,.05);B(g,M(0xe4e4de,.6,.02,null),(q.x0+q.x1)/2+.01,D+.07,q.z1-.008,w+.01,.14,.02)
 }
 // ---- The panel on its sloped steel cabinet under the window.
 {
  const at=new T.Group();at.position.set(deskAt.x,deskAt.y,deskAt.z);at.rotation.set(-(pi/2-tilt),pi,0,'YXZ');g.add(at)
  at.add(panel.mount);panel.mount.scale.setScalar(.001);panel.mount.userData.keep=true
  const w=face.w+.05,h=face.h+.02,lo=[deskAt.z-h/2*Math.cos(tilt),deskAt.y-h/2*Math.sin(tilt)],hi=[deskAt.z+h/2*Math.cos(tilt),deskAt.y+h/2*Math.sin(tilt)],n=[Math.sin(tilt)*.012,-Math.cos(tilt)*.012]
  const s=new T.Shape([[hi[0]+n[0],F+.02],[lo[0]+.06,F+.02],[lo[0]+.06,lo[1]-.2],[lo[0]+n[0],lo[1]-.1],[lo[0]+n[0],lo[1]+n[1]],[hi[0]+n[0],hi[1]+n[1]]].map(p=>new T.Vector2(p[0],p[1])))
  const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelOffset:-.003,bevelSegments:1}).rotateY(-pi/2),steel);o.position.x=deskAt.x+w/2;o.castShadow=o.receiveShadow=true;g.add(o)
  const fz=lo[0]+.057;B(g,black,deskAt.x,F+.42,fz,.004,.7,.003,{shadow:false});for(const k of [-.05,.05])rb(zinc,deskAt.x+k,F+.56,fz-.006,.022,.08,.014,.004);B(g,black,deskAt.x,F+.06,fz,w-.02,.004,.003,{shadow:false})
 }
 // ---- A shelf at the operator's left hand, by the door: the microphone.
 const things=[],label=(w,h,x,y,z,ry,draw,rx=0)=>{const t=canvasTex(Math.round(w*1200),Math.round(h*1200),draw),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');o.receiveShadow=true;g.add(o);return o}
 const pl=deskAt.x+face.w/2+.05,sy=F+.8
 rb(M(0x5b4632,.6,.02,null),(pl+x1-t)/2,sy,z1-t-.16,x1-t-pl,.03,.32,.004);for(const x of [pl+.05,x1-t-.05])B(g,steel,x,sy-.1,z1-t-.09,.025,.17,.16)
 // The air conditioner high on the back wall, its lines down in a duct.
 {
  const x=4.85,y=F+2.24,z=z0+t,white=M(0xe9eae8,.45,.02,null);rb(white,x,y,z+.1,.8,.28,.2,.035);B(g,black,x,y-.1,z+.196,.72,.035,.012,{shadow:false});B(g,M(0xd4d6d4,.5,.02,null),x,y+.02,z+.2005,.79,.004,.003,{shadow:false})
  B(g,new T.MeshStandardMaterial({color:0x1c2a1e,emissive:0x43d26a,emissiveIntensity:.8}),x+.3,y-.055,z+.201,.012,.006,.002,{shadow:false});rb(white,4.79,(F+y-.13)/2,z+.03,.07,y-.13-F,.06,.01)
 }
 // The telephone and the microphone on the shelf to the operator's left hand.
 const hangs=V(pl+.13,sy+.12,z1-t-.2),mic=new T.Group();g.add(mic);mic.userData.keep=true
 {
  mic.position.copy(hangs);const o=new T.Mesh(prep([cy(.02,.11,'y',0,-.055,0,18,.0155),new T.SphereGeometry(.0245,18,12).translate(0,.016,0)]),black);o.castShadow=true;mic.add(o)
  rb(black,hangs.x,sy+.03,hangs.z+.03,.1,.03,.1,.01);rb(black,hangs.x+.2,sy+.055,z1-t-.14,.24,.08,.18,.008);for(const k of [-.07,-.02,.03])g.add(new T.Mesh(cy(.011,.014,'z',hangs.x+.2+k,sy+.06,z1-t-.237,12),zinc))
  g.add(new T.Mesh(tube([[hangs.x,sy+.04,hangs.z+.03],[hangs.x+.05,sy+.03,hangs.z-.03],[hangs.x+.12,sy+.03,hangs.z+.02],[hangs.x+.16,sy+.04,z1-t-.2]],.004,{n:30}),black));things.push({at:hangs,r:.13,hit:{kind:'mic',label:'Microphone'}})
 }
 {
  const x=4.34,y=F+1.36,z=z0+t;rb(black,x,y,z+.03,.12,.22,.06,.014).userData.keep=true;rb(black,x,y+.005,z+.085,.05,.235,.036,.016);for(let r=0;r<4;r++)for(const k of [-1,1])B(g,0xc9cbc8,x+k*.042,y-.02-r*.02,z+.0615,.012,.012,.002,{shadow:false})
  g.add(new T.Mesh(tube([[x,y-.11,z+.085],[x+.03,y-.3,z+.1],[x+.06,y-.36,z+.06],[x+.045,y-.105,z+.03]],.005,{n:40}),black));things.push({at:V(x,y,z+.06),r:.18,hit:{kind:'phone',label:'Phone'}})
 }
 // Log on a clipboard; the hand signals on the back wall, beside the holder
 // with the hasp and the padlocks (lockgear.js).
 things.push({at:V(points.booth.holder.at.x,points.booth.holder.at.y,points.booth.holder.at.z),r:.17,hit:{kind:'holder',label:'Lockout station'}})
 label(.216,.28,4.58,F+1.27,z0+t+.01,0,(c,w,h)=>{c.fillStyle='#f5f3ec';c.fillRect(0,0,w,h);c.fillStyle='#222';c.textAlign='center';c.font='bold 21px Arial';c.fillText('JERSEY DEVIL COASTER',w/2,38);c.font='16px Arial';c.fillText('OPERATOR LOG',w/2,60);c.strokeStyle='#9aa';for(let y=78;y<h-12;y+=21){c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke()}c.strokeStyle='#26418f';c.lineWidth=2;for(let y=94;y<240;y+=21){c.beginPath();for(let x=18;x<w-30;x+=7)c.lineTo(x,y+Math.sin(x*1.3+y)*4);c.stroke()}});rb(M(0x6b4a2c,.7,.02,null),4.58,F+1.28,z0+t+.005,.24,.33,.006,.002);rb(steel,4.58,F+1.425,z0+t+.014,.1,.03,.014,.003)
 label(.3,.4,5.12,F+1.5,z0+t+.006,0,(c,w,h)=>{c.fillStyle='#f4f3ee';c.fillRect(0,0,w,h);c.fillStyle='#1c4fa0';c.fillRect(0,0,w,64);c.fillStyle='#fff';c.textAlign='center';c.font='bold 28px Arial';c.fillText('HAND SIGNALS',w/2,43);c.fillStyle='#222';c.textAlign='left';c.font='21px Arial';['Thumb up: my cars are clear','Fist to the booth: lock','Hand open and shut: release','Arms crossed: stop','','No radio on the platform.','Phone: park operations,','ride maintenance.'].forEach((q,i)=>c.fillText(q,22,110+i*40))})
 // A lamp under the roof.
 const lampM=new T.MeshStandardMaterial({color:0xf2f3f0,emissive:0xfff3dd,emissiveIntensity:.5});B(g,lampM,(x0+x1)/2,D+(b.high+b.low)/2-.04,(z0+z1)/2-.1,.9,.05,.2,{shadow:false}).rotation.x=-Math.atan2(b.high-b.low,z1-z0)
 S.batch(g);g.updateWorldMatrix(true,true);panel.settle()
 // The nearest thing under the pointer.
 const p=V()
 function pick(nx,ny,cam){
  let best=null,bd=1
  for(const t of things){p.copy(t.at);const d=p.distanceTo(cam.position);if(d>3.2)continue;p.project(cam);if(p.z>1)continue;const r=t.r/d/Math.tan(cam.fov*pi/360),q=Math.hypot((p.x-nx)*cam.aspect,p.y-ny)/r;if(q<bd){bd=q;best=t.hit}}
  return best
 }
 return {g,pick,micTop:hangs,mic,lampM}
}
