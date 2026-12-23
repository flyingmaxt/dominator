// Jersey Devil Coaster's operator booth in three.js, after the few seconds the
// player's videos show of it: a small dark cabin on the load side with light
// gray trim, a roof that falls away from the track, one big window toward the
// track over a dark lower wall, a window at its front end and the door at its
// rear end. Inside, the panel stands under the window. Everything else in it
// (telephone, microphone, monitor, log, lockout board, fan) is an estimate.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {station} from './platform.js'
import {face} from './desk.js'
import {prep,bx,cy,tube} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,b=station.booth,F=b.floor
export const tilt=.5,deskAt={x:station.console.x,y:F+1.02,z:b.z1-.36}
export function makeBooth({S,world,panel}){
 const {M,B,beam,canvasTex}=S,g=new T.Group();world.add(g)
 const wallM=S.paint(0x34383d,{roughness:.6,metalness:.15},{seed:12}),trim=M(0xc3c7c9,.5,.2,null),inner=M(0x9ba0a2,.75,.05,null),black=M(0x141517,.5,.15,null),zinc=S.zinc,frame=M(0x222528,.45,.4,null),steel=M(0xb4b8ba,.36,.7,null)
 const rb=(m,x,y,z,w,h,d,r=.008,p=g)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1)),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 const {x0,x1,z0,z1,door}=b,t=.07,sill=1,head=2.18,top=z=>b.low+(b.high-b.low)*(z-z0)/(z1-z0)
 const glassM=new T.MeshPhysicalMaterial({color:0x101a1c,roughness:.05,metalness:0,transparent:true,opacity:.09,envMapIntensity:.8,depthWrite:false,side:T.DoubleSide})
 const glass=(w,h,x,y,z,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),glassM);o.position.set(x,y,z);o.rotation.y=ry;o.userData.keep=true;g.add(o)}
 // ---- Walls: an outline with its openings, dark outside and gray inside.
 const wall=(pts,holes,place)=>{for(const [m,o0,d] of [[wallM,t*.45,t*.55],[inner,0,t*.45]]){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));s.holes=holes.map(([a,c,e,f])=>new T.Path([[a,e],[c,e],[c,f],[a,f]].map(p=>new T.Vector2(...p))));const q=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).translate(0,0,o0);place(q);const o=new T.Mesh(q,m);o.castShadow=o.receiveShadow=true;g.add(o)}}
 const win=[x0+.2,x1-.2,F+sill,F+head]
 wall([[x0,F],[x1,F],[x1,F+b.high],[x0,F+b.high]],[win],q=>q.translate(0,0,z1-t))                                     // toward the track
 wall([[-x1,F],[-x0,F],[-x0,F+b.low],[-x1,F+b.low]],[],q=>q.rotateY(pi).translate(0,0,z0+t))                               // the back
 const side=[[-z1,F],[-z0,F],[-z0,F+b.low],[-z1,F+b.high]]
 wall(side,[[-z1+.22,-z0-.35,F+sill,F+head]],q=>q.rotateY(pi/2).translate(x1-t,0,0))                                     // the front end
 wall(side.map(([z,y])=>[-z,y]).reverse(),[[door.z0,door.z1,F,F+2.08],[door.z1+.16,z1-.16,F+sill,F+head]],q=>q.rotateY(-pi/2).translate(x0+t,0,0))
 glass(win[1]-win[0],head-sill,(win[0]+win[1])/2,F+(sill+head)/2,z1-t/2,0);glass(z1-z0-.57,head-sill,x1-t/2,F+(sill+head)/2,(z1-.22+z0+.35)/2,pi/2);glass(z1-.32-door.z1,head-sill,x0+t/2,F+(sill+head)/2,(door.z1+z1)/2,pi/2)
 // Trim: corners, window frames, the kick board.
 for(const [x,z] of [[x0,z0],[x1,z0],[x0,z1],[x1,z1]])B(g,trim,x,F+top(z)/2,z,.09,top(z),.09)
 const framed=(a,c,z,along)=>{for(const y of [F+sill,F+head])along?B(g,trim,(a+c)/2,y,z,c-a+.1,.05,.1):B(g,trim,z,y,(a+c)/2,.1,.05,c-a+.1);for(const q of [a,c])along?B(g,trim,q,F+(sill+head)/2,z,.05,head-sill,.1):B(g,trim,z,F+(sill+head)/2,q,.1,head-sill,.05)}
 framed(win[0],win[1],z1-t/2,true);framed(z0+.35,z1-.22,x1-t/2,false);framed(door.z1+.16,z1-.16,x0+t/2,false)
 for(const [x,z,w,d] of [[(x0+x1)/2,z1,x1-x0,.02],[(x0+x1)/2,z0,x1-x0,.02]])B(g,trim,x,F+.06,z,w,.12,d+.04)
 B(g,M(0xf0c210,.45,.05,null),x1-.55,F+.62,z1+.012,.24,.3,.012);B(g,M(0x222222,.5,.05,null),x1-.55,F+.66,z1+.019,.17,.1,.004,{shadow:false})
 // The roof, with its overhang.
 {const w=x1-x0+.34,d=z1-z0+.36,a=Math.atan2(b.high-b.low,z1-z0),o=new T.Mesh(new T.BoxGeometry(w,.09,d/Math.cos(a)),frame);o.position.set((x0+x1)/2,F+(b.high+b.low)/2+.05,(z0+z1)/2);o.rotation.x=-a;o.castShadow=true;g.add(o);const c=new T.Mesh(new T.BoxGeometry(x1-x0-.1,.02,d/Math.cos(a)-.4),M(0xd3d6d6,.8,.02,null));c.position.set((x0+x1)/2,F+(b.high+b.low)/2-.03,(z0+z1)/2);c.rotation.x=-a;g.add(c)}
 // Floor mat; the door, standing open against the back wall's line.
 B(g,M(0x1c1e20,.95,0,null),(x0+x1)/2,F+.006,(z0+z1)/2,x1-x0-.16,.012,z1-z0-.16)
 for(const z of [door.z0,door.z1])B(g,trim,x0+t/2,F+1.04,z,.1,2.08,.05);B(g,trim,x0+t/2,F+2.1,(door.z0+door.z1)/2,.1,.05,door.z1-door.z0+.05)
 {const d=new T.Group();d.position.set(x0-.02,F+.02,door.z0+.02);d.rotation.y=pi/2+1.32;g.add(d);const w=door.z1-door.z0-.05;for(const [x,y,ww,h] of [[w/2,.5,w,1],[.06,1.5,.12,1.02],[w-.06,1.5,.12,1.02],[w/2,2.01,w,.09]])B(d,wallM,x,y,0,ww,h,.045);const p=new T.Mesh(new T.PlaneGeometry(w-.24,.96),glassM);p.position.set(w/2,1.48,0);p.userData.keep=true;d.add(p);for(const k of [-1,1])rb(steel,w-.08,.98,k*.045,.12,.02,.02,.006,d)}
 // ---- The panel on its sloped steel cabinet under the window.
 {
  const at=new T.Group();at.position.set(deskAt.x,deskAt.y,deskAt.z);at.rotation.set(-(pi/2-tilt),pi,0,'YXZ');g.add(at)
  at.add(panel.mount);panel.mount.scale.setScalar(.001);panel.mount.userData.keep=true
  const w=face.w+.05,h=face.h+.05,lo=[deskAt.z-h/2*Math.cos(tilt),deskAt.y-h/2*Math.sin(tilt)],hi=[deskAt.z+h/2*Math.cos(tilt),deskAt.y+h/2*Math.sin(tilt)],n=[Math.sin(tilt)*.012,-Math.cos(tilt)*.012]
  const s=new T.Shape([[hi[0]+n[0],F+.02],[lo[0]+.06,F+.02],[lo[0]+.06,lo[1]-.2],[lo[0]+n[0],lo[1]-.1],[lo[0]+n[0],lo[1]+n[1]],[hi[0]+n[0],hi[1]+n[1]]].map(p=>new T.Vector2(p[0],p[1])))
  const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelOffset:-.003,bevelSegments:1}).rotateY(-pi/2),steel);o.position.x=deskAt.x+w/2;o.castShadow=o.receiveShadow=true;g.add(o)
  const fz=lo[0]+.057;B(g,black,deskAt.x,F+.42,fz,.004,.7,.003,{shadow:false});for(const k of [-.05,.05])rb(zinc,deskAt.x+k,F+.56,fz-.006,.022,.08,.014,.004);B(g,black,deskAt.x,F+.06,fz,w-.02,.004,.003,{shadow:false})
 }
 // ---- A shelf either side: monitor and log to the left, microphone and
 // telephone to the right as the operator stands.
 const things=[],label=(w,h,x,y,z,ry,draw,rx=0)=>{const t=canvasTex(Math.round(w*1200),Math.round(h*1200),draw),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ');o.receiveShadow=true;g.add(o);return o}
 const xl=x1-t-.36,xr=x0+t+.33,sy=F+.92
 rb(M(0x5b4632,.6,.02,null),(deskAt.x+face.w/2+.03+x1-t)/2,sy,z1-t-.23,x1-t-deskAt.x-face.w/2-.03,.03,.46,.004);rb(M(0x5b4632,.6,.02,null),(x0+t+deskAt.x-face.w/2-.03)/2,sy,z1-t-.23,deskAt.x-face.w/2-.03-x0-t,.03,.46,.004)
 // The telephone and the microphone on the shelf to the operator's left hand.
 const hangs=V(xl-.04,sy+.12,z1-t-.3),mic=new T.Group();g.add(mic);mic.userData.keep=true
 {
  mic.position.copy(hangs);const o=new T.Mesh(prep([cy(.02,.11,'y',0,-.055,0,18,.0155),new T.SphereGeometry(.0245,18,12).translate(0,.016,0)]),black);o.castShadow=true;mic.add(o)
  rb(black,hangs.x,sy+.03,hangs.z+.03,.1,.03,.1,.01);rb(black,hangs.x+.2,sy+.055,z1-t-.14,.24,.08,.18,.008);for(const k of [-.07,-.02,.03])g.add(new T.Mesh(cy(.011,.014,'z',hangs.x+.2+k,sy+.06,z1-t-.237,12),zinc))
  g.add(new T.Mesh(tube([[hangs.x,sy+.04,hangs.z+.03],[hangs.x+.05,sy+.03,hangs.z-.03],[hangs.x+.12,sy+.03,hangs.z+.02],[hangs.x+.16,sy+.04,z1-t-.2]],.004,{n:30}),black));things.push({at:hangs,r:.13,hit:{kind:'mic',label:'Microphone'}})
 }
 {
  const x=x1-t-.03,y=F+1.36,z=z0+.62;rb(black,x-.02,y,z,.06,.22,.12,.014).userData.keep=true;rb(black,x-.075,y+.005,z,.036,.235,.05,.016);for(let r=0;r<4;r++)for(const k of [-.03,0,.03])B(g,0xc9cbc8,x-.052,y-.02-r*.02,z+k+.0,.002,.012,.012,{shadow:false})
  g.add(new T.Mesh(tube([[x-.075,y-.12,z],[x-.1,y-.3,z+.03],[x-.06,y-.36,z+.06],[x-.03,y-.12,z+.05]],.005,{n:40}),black));things.push({at:V(x-.06,y,z),r:.18,hit:{kind:'phone',label:'Phone'}})
 }
 // Log on a clipboard, lockout board with padlocks and tags on the back wall.
 label(.216,.28,xr+.02,sy+.019,z1-t-.24,pi,(c,w,h)=>{c.fillStyle='#f5f3ec';c.fillRect(0,0,w,h);c.fillStyle='#222';c.textAlign='center';c.font='bold 21px Arial';c.fillText('JERSEY DEVIL COASTER',w/2,38);c.font='16px Arial';c.fillText('OPERATOR LOG',w/2,60);c.strokeStyle='#9aa';for(let y=78;y<h-12;y+=21){c.beginPath();c.moveTo(12,y);c.lineTo(w-12,y);c.stroke()}c.strokeStyle='#26418f';c.lineWidth=2;for(let y=94;y<240;y+=21){c.beginPath();for(let x=18;x<w-30;x+=7)c.lineTo(x,y+Math.sin(x*1.3+y)*4);c.stroke()}},-pi/2);rb(M(0x6b4a2c,.7,.02,null),xr+.02,sy+.0165,z1-t-.24,.24,.004,.32,.001)
 rb(M(0xb3161b,.5,.02,null),x0+1.1,F+1.55,z0+t+.012,.5,.36,.016,.004);label(.44,.07,x0+1.1,F+1.67,z0+t+.0212,0,(c,w,h)=>{c.fillStyle='#b3161b';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.textAlign='center';c.font='bold 46px Arial';c.fillText('LOCKOUT STATION',w/2,60,w-20)})
 for(let i=0;i<4;i++){const x=x0+.94+i*.11;g.add(new T.Mesh(prep([cy(.006,.03,'z',x,F+1.6,z0+t+.035,8)]),zinc));rb(M([0xb3161b,0xb3161b,0x1c4fa0,0xe0b010][i],.4,.1,null),x,F+1.53,z0+t+.035,.045,.05,.02,.005);g.add(new T.Mesh(new T.TorusGeometry(.016,.004,6,14,pi).translate(x,F+1.556,z0+t+.035),zinc))}
 label(.3,.4,x0+1.75,F+1.55,z0+t+.006,0,(c,w,h)=>{c.fillStyle='#f4f3ee';c.fillRect(0,0,w,h);c.fillStyle='#1c4fa0';c.fillRect(0,0,w,64);c.fillStyle='#fff';c.textAlign='center';c.font='bold 28px Arial';c.fillText('HAND SIGNALS',w/2,43);c.fillStyle='#222';c.textAlign='left';c.font='21px Arial';['Thumb up: my cars are clear','Fist to the booth: lock','Hand open and shut: release','Arms crossed: stop','','No radio on the platform.','Phone: park operations,','ride maintenance.'].forEach((q,i)=>c.fillText(q,22,110+i*40))})
 // A small fan, a lamp under the roof, a stool folded away.
 {const x=x1-t-.2,z=z0+.3,y=F+2.2;rb(black,x,y-.02,z,.09,.12,.09,.02);const r=new T.Mesh(prep([new T.TorusGeometry(.14,.006,6,28),new T.TorusGeometry(.09,.004,6,24),new T.TorusGeometry(.04,.005,6,18),...Array.from({length:8},(_,i)=>bx(.27,.003,.003).rotateZ(i*pi/8))]).rotateY(-.9),zinc);r.position.set(x-.08,y+.05,z+.08);g.add(r)}
 const lampM=new T.MeshStandardMaterial({color:0xf2f3f0,emissive:0xfff3dd,emissiveIntensity:.5});B(g,lampM,(x0+x1)/2,F+2.88,(z0+z1)/2-.1,.9,.05,.2,{shadow:false})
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
