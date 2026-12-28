// What maintenance sees at any ride in three.js: a flashlight's beam, the ring on
// what the hands are at, the damage itself, drawn on the part that has it, and
// wheels turned by hand. The tools and the hands are ownhands.js. How damage
// looks is drawn, not measured (REALISM.md).
import * as T from 'three'
import {cy} from './along.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
// placeOf(s, line, item, kind): where a thing is in the world. inRoom(p): in the
// electrical room, where the beam is weaker and the marks smaller. shown(s,
// train): whether somebody could be looking at that train up close. wheels: how
// many a train turns by hand; wheelR: how big a wheel's marks are.
export function makeMarks({world,cam,S,placeOf,pointById,inRoom,shown:here,trains=2,wheels=12}){
 const {M,B,beam}=S,zinc=M(0x9da3a5,.42,.7,null),tag=M(0xf0efe9,.7,.02,null)
 // ---- Light: the flashlight in the hand, from where the eyes are.
 const lamp=new T.SpotLight(0xffeed2,0,18,.4,.6,1.1);lamp.castShadow=false;lamp.visible=false;const aim=new T.Object3D();world.add(lamp,aim);lamp.target=aim

 // ---- The ring on what the hands are at.
 const ringM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthTest:false,fog:false}),ring=new T.Mesh(new T.RingGeometry(.86,1,40),ringM),arcM=new T.MeshBasicMaterial({color:0x59d07a,transparent:true,depthTest:false,fog:false})
 ring.renderOrder=20;ring.visible=false;ring.userData.keep=true;world.add(ring);const arcs=Array.from({length:21},(_,i)=>new T.RingGeometry(1.06,1.3,40,1,pi/2-2*pi*i/20,Math.max(.001,2*pi*i/20))),arc=new T.Mesh(arcs[0],arcM);arc.renderOrder=20;arc.visible=false;arc.userData.keep=true;world.add(arc)

 // ---- Damage. Each kind of look once, copied where it is needed: x to the
 // side, y up, z toward whoever looks.
 const rust=M(0x552810,.95,.05,null),soot=M(0x0b0a09,.95,.02,null),copper=M(0xc4743a,.35,.8,null),steel=M(0xa9adae,.35,.75,null),oil=new T.MeshStandardMaterial({color:0x1a1208,roughness:.08,metalness:.2}),water=new T.MeshPhysicalMaterial({color:0xcfe3ee,roughness:.04,transmission:0,transparent:true,opacity:.55}),straw=M(0x9b7b45,.95,.02,null),leaf=M(0x6b5a23,.9,.02,null),red=new T.MeshStandardMaterial({color:0x551010,emissive:0xff2015,emissiveIntensity:2.2,roughness:.4}),deadLamp=M(0x33302c,.6,.05,null),rubber=M(0x121314,.9,.02,null),paintM=M(0xf0c21a,.6,.05,null),glow=new T.MeshStandardMaterial({color:0x4a1206,emissive:0xff4a10,emissiveIntensity:.7,roughness:.6})
 const disc=(r,n=14)=>new T.CircleGeometry(r,n),noise=i=>{const x=Math.sin(i*127.1)*43758.5;return x-Math.floor(x)}
 const looks={
  dirt(g){for(let i=0;i<26;i++){const o=new T.Mesh(new T.BoxGeometry(.004+.012*noise(i),.003,.003+.008*noise(i+40)),i%3?steel:soot);o.position.set((noise(i+3)-.5)*.13,(noise(i+9)-.5)*.1,.03+.02*noise(i+5));o.rotation.set(noise(i)*6,noise(i+1)*6,noise(i+2)*6);g.add(o)}},
  crack(g){let x=-.07,y=.05;for(let i=0;i<7;i++){const nx=x+.02,ny=y-.014+(noise(i+4)-.5)*.024;beam(g,soot,[x,y,.034],[nx,ny,.034],.0032,.0032,{shadow:false});if(i%3===1)beam(g,soot,[x,y,.034],[x+.012,y+.022,.034],.002,.002,{shadow:false});x=nx;y=ny}},
  rust(g){for(let i=0;i<5;i++){const o=new T.Mesh(disc(.018+.022*noise(i)),rust);o.position.set((noise(i+2)-.5)*.1,.04-.02*i,.031+.001*i);o.scale.y=1.5+noise(i);g.add(o)}B(g,rust,.01,-.09,.031,.012,.16,.002,{shadow:false})},
  bolt(g){const o=new T.Group();o.position.set(.03,0,.05);o.rotation.set(.35,.3,0);g.add(o);o.add(new T.Mesh(cy(.017,.014,'z',0,0,.02,6,.017),steel),new T.Mesh(cy(.008,.05,'z',0,0,-.01,10,.008),steel));const h=new T.Mesh(disc(.011),soot);h.position.set(-.045,-.02,.034);g.add(h);B(g,paintM,.03,.028,.036,.004,.022,.002,{shadow:false});B(g,paintM,.048,.03,.052,.004,.014,.002,{shadow:false})},
  cable(g){for(const [z,m] of [[0,rubber],[.012,copper],[-.012,copper]])beam(g,m,[-.09,.02,.04+z],[.02,-.01+z,.04+z],.012,.012,{round:true,shadow:false});for(let i=0;i<5;i++)beam(g,copper,[.02,-.01,.04],[.05+.01*noise(i),-.03+.04*noise(i+7),.04+.03*(noise(i+3)-.5)],.0022,.0022,{shadow:false})},
  water(g){for(let i=0;i<7;i++){const o=new T.Mesh(new T.SphereGeometry(.005+.006*noise(i),8,6),water);o.position.set((noise(i+1)-.5)*.09,.03-.09*noise(i+6),.035);o.scale.y=1.6;g.add(o)}},
  oil(g){const o=new T.Mesh(disc(.05,20),oil);o.position.set(0,-.01,.034);o.scale.y=1.5;g.add(o);for(let i=0;i<3;i++){const d=new T.Mesh(new T.SphereGeometry(.008,8,6),oil);d.position.set((i-1)*.03,-.1-.03*noise(i),.034);d.scale.y=2;g.add(d)}},
  spray(g){for(let i=0;i<24;i++){const o=new T.Mesh(new T.SphereGeometry(.004+.007*noise(i),7,5),water);const a=noise(i+2)*6.3,r=.05*noise(i+8);o.position.set(Math.cos(a)*r,Math.sin(a)*r,.035+.012*noise(i));g.add(o)}},
  burn(g){for(let i=0;i<4;i++){const o=new T.Mesh(disc(.03+.025*noise(i),12),soot);o.position.set((noise(i+2)-.5)*.07,(noise(i+5)-.5)*.07,.032+.001*i);g.add(o)}},
  hot(g){for(const [r,m] of [[.045,soot],[.028,glow]]){const o=new T.Mesh(disc(r,18),m);o.position.z=.034-(r>.03?.002:0);g.add(o)}},
  gap(g){beam(g,steel,[-.05,0,.03],[-.05,0,.085],.026,.026,{round:true,shadow:false});B(g,paintM,.0,.0,.04,.004,.05,.004,{shadow:false});B(g,paintM,.03,.0,.04,.004,.05,.004,{shadow:false})},
  worn(g){B(g,steel,0,0,.034,.12,.05,.004,{shadow:false});for(let i=0;i<8;i++)B(g,soot,(noise(i)-.5)*.1,(i-4)*.006,.037,.06+.05*noise(i+2),.0016,.001,{shadow:false})},
  pad(g){B(g,steel,0,-.02,.034,.11,.02,.006,{shadow:false});B(g,soot,0,.0,.034,.11,.005,.006,{shadow:false})},
  flat(g){const o=new T.Mesh(disc(.035,18),rubber);o.position.z=.05;o.scale.x=1.5;g.add(o);for(let i=0;i<9;i++){const c=new T.Mesh(new T.BoxGeometry(.012+.02*noise(i),.004,.012),rubber);c.position.set((noise(i+3)-.5)*.16,-.05-.06*noise(i+1),.05);c.rotation.z=noise(i)*3;g.add(c)}},
  bent(g){const o=B(g,steel,0,0,.045,.12,.007,.05,{shadow:false});o.rotation.z=.28},
  slack(g){for(let i=0;i<7;i++){const x=(i-3)*.028,o=new T.Mesh(cy(.009,.016,'z',x,-.045+.045*((i-3)/3)**2,.04,10,.009),steel);g.add(o)}},
  spring(g){const p=[];for(let i=0;i<40;i++)p.push(V(-.06+.003*i,.018*Math.cos(i),.05+.018*Math.sin(i)));g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),90,.0028,5),steel))},
  nest(g){for(let i=0;i<60;i++){const a=noise(i)*6.3,r=.05+.05*noise(i+2),y=.05*noise(i+4)-.02,o=B(g,straw,Math.cos(a)*r,y,.05+Math.sin(a)*r,.07+.05*noise(i+6),.004,.004,{shadow:false});o.rotation.set(noise(i+7)-.5,-a+pi/2+noise(i+8)-.5,noise(i+9)-.5)}},
  debris(g){for(let i=0;i<9;i++){const o=B(g,i%2?leaf:straw,(noise(i)-.5)*.3,(noise(i+4)-.5)*.05,.05+.1*noise(i+2),.05+.08*noise(i+5),.01,.03,{shadow:false});o.rotation.y=noise(i+1)*6}},
  leaves(g){for(let i=0;i<22;i++){const o=new T.Mesh(disc(.022,6),leaf);o.position.set((noise(i)-.5)*.2,(noise(i+4)-.5)*.14,.04+.03*noise(i+3));o.rotation.set(noise(i)*2-1,noise(i+2)*2-1,noise(i+1)*6);g.add(o)}},
  branch(g){beam(g,straw,[-.35,.05,.05],[.38,-.04,.12],.03,.03,{round:true});beam(g,straw,[.05,0,.08],[.22,.16,.1],.016,.016,{round:true,shadow:false});looks.leaves(g)},
  red(g){const o=new T.Mesh(cy(.007,.006,'z',0,0,.04,10,.007),red);g.add(o);B(g,deadLamp,0,0,.034,.05,.03,.006,{shadow:false})},
  dark(g){const o=new T.Mesh(cy(.02,.012,'z',0,0,.04,18,.02),deadLamp);g.add(o)},
  trip(g){B(g,rubber,0,0,.04,.045,.08,.03,{shadow:false});const o=B(g,red,0,-.008,.062,.016,.014,.02,{shadow:false});o.rotation.x=.6},
  valve(g){B(g,steel,0,0,.04,.05,.07,.03,{shadow:false});beam(g,copper,[0,.05,.045],[0,.075,.045],.014,.014,{round:true,shadow:false});B(g,red,.014,.02,.057,.008,.008,.004,{shadow:false})},
  chainoff(g){looks.slack(g);g.children.forEach((o,i)=>{o.position.y-=.05*(i%2);o.position.x+=.02})},
  belt(g){beam(g,rubber,[-.09,.04,.04],[.02,.0,.05],.018,.006,{shadow:false});for(let i=0;i<5;i++)beam(g,rubber,[.02,0,.05],[.05+.02*noise(i),.03-.05*noise(i+3),.05],.002,.002,{shadow:false})},
  clip(g){const o=B(g,zinc,.02,0,.05,.05,.006,.03,{shadow:false});o.rotation.z=.5},
  crumbs(g){for(let i=0;i<14;i++)B(g,straw,(noise(i)-.5)*.12,-.02,.03+.08*noise(i+4),.008,.005,.007,{shadow:false})},
  nail(g){beam(g,steel,[-.01,.02,.03],[.012,.01,.075],.006,.006,{round:true,shadow:false});const o=new T.Mesh(disc(.009,10),steel);o.position.set(.013,.01,.077);g.add(o)},
  screw(g){looks.nail(g)},
  net(g){for(let i=0;i<4;i++)beam(g,tag,[-.1,.09-.05*i,.04],[.02+.05*noise(i),.09-.05*i-.04*noise(i+2),.05],.005,.005,{shadow:false});for(let i=0;i<3;i++)beam(g,tag,[-.09+.05*i,.1,.04],[-.08+.05*i,-.09,.045],.005,.005,{shadow:false})},
  tear(g){B(g,straw,0,0,.034,.09,.018,.004,{shadow:false});for(let i=0;i<6;i++)B(g,soot,-.04+.016*i,(noise(i)-.5)*.02,.037,.01,.012+.01*noise(i+3),.002,{shadow:false})}
 }
 const shown=new Map(),eye=V(),at=V()
 // On a wheel: 164 mm across, its middle here.
 const wheelLooks={
  rust(g){const o=new T.Mesh(new T.RingGeometry(.018,.042,22),rust);o.position.z=.008;g.add(o);for(let i=0;i<6;i++){const a=noise(i)*6.3,q=beam(g,rust,[Math.cos(a)*.03,Math.sin(a)*.03,.009],[Math.cos(a)*(.05+.02*noise(i+3)),Math.sin(a)*(.05+.02*noise(i+3)),.009],.008,.001,{shadow:false})}B(g,rust,.004,-.1,.009,.008,.05,.001,{shadow:false})},
  flat(g){B(g,soot,0,.08,-.02,.07,.006,.05,{shadow:false});const o=new T.Mesh(new T.RingGeometry(.062,.081,18,1,pi/2-.55,1.1),soot);o.position.z=.006;g.add(o)},
  worn(g){const p=[];for(let i=0;i<16;i++){const a=-.3+i*.12,r=.084+.0016*i*i*.3;p.push(V(Math.cos(a)*r,Math.sin(a)*r,-.018))}const c=new T.CatmullRomCurve3(p),o=new T.Mesh(new T.TubeGeometry(c,30,.007,6),tag);o.scale.z=1;g.add(o);const q=new T.Mesh(new T.RingGeometry(.064,.083,20,1,-.3,1.8),soot);q.position.z=.006;g.add(q)},
  gap(g){for(const y of [.012,-.012])B(g,paintM,.05,y,.004,.05,.003,.002,{shadow:false});looks.bolt(g)}
 }
 function damage(s,on){
  const live=on?s.defects.filter(d=>!d.done&&d.kind.show&&(d.train==null||here(s,d.train))):[]
  for(const [d,g] of shown)if(!live.includes(d)){g.removeFromParent();g.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose()});shown.delete(d)}
  for(const d of live){
   let g=shown.get(d);const p=pointById[d.p],i=p.items.find(i=>i.id===d.item),q=placeOf(s,p,i,d.kind.id)
   if(!g){g=new T.Group();g.userData.keep=true;((i.type==='wheel'&&wheelLooks[d.kind.show])||looks[d.kind.show]||looks.dirt)(g);world.add(g);shown.set(d,g)
    const c=s.mech;at.set(c.x,q.y,c.z)}
   const near=Math.hypot(cam.position.x-q.x,cam.position.z-q.z)<9;g.visible=near;if(!near)continue
   const a=Math.atan2(cam.position.x-q.x,cam.position.z-q.z);if(g.userData.a==null||Math.hypot(s.mech.x-q.x,s.mech.z-q.z)>2.6)g.userData.a=a
   const off=p.train!=null?0:p.zone==='room'?0:.1;g.position.set(q.x+Math.sin(g.userData.a)*off,q.y,q.z+Math.cos(g.userData.a)*off);g.rotation.y=g.userData.a;g.scale.setScalar(p.zone==='room'?.7:p.train!=null?i.type==='wheel'?1:.55:1.15)
  }
 }

 // ---- Wheels spun by hand: how far each has turned on its own, by train.
 const spun=Array.from({length:trains},()=>new Float32Array(wheels));let live=null
 function spin(s,dt){
  const q=s.spun;if(!q||s.time-q.at>9)return live=null
  const t=s.time-q.at,v=q.bad?Math.max(0,9*(1-t/2.2)):9*Math.max(0,1-t/8.5);spun[q.train][q.car]+=v*dt;live=q;return q.train
 }
 let was=0,on=false,dim=1
 const fwd=V(),side=V()
 return {
  // The light is part of the scene only while somebody does maintenance.
  update(s,{ms,mode,torch,lit}){
   const mine=s.wrench&&(mode==='mech'||mode==='booth'&&s.role==='operator');lamp.visible=!!s.wrench
   if(!s.wrench&&!on){return}on=s.wrench
   const dt=Math.min(.1,Math.max(0,s.time-was));was=s.time
   damage(s,s.wrench)
   const lamps=torch||lit;lamp.intensity=mine&&lamps?(inRoom(cam.position)?8:15)*dim:0;if(lamps){
    // Held beside the head, a little behind the eyes, so that what is close
    // does not wash out.
    fwd.set(0,0,-1).applyQuaternion(cam.quaternion);side.set(1,0,0).applyQuaternion(cam.quaternion);lamp.position.copy(cam.position).addScaledVector(side,-.24).addScaledVector(fwd,-.55);lamp.position.y+=.1;aim.position.copy(cam.position).addScaledVector(fwd,6);aim.updateMatrixWorld()}
   // The ring: the next thing to look at, or what is being mended.
   const g=mine?s.gauge:null;let p=null,i=null,share=0
   if(g?.kind==='check'){p=g.p;i=g.item??s.nextItem(p);share=g.share}else if(g?.kind==='fix'&&!['part','cab'].includes(g.q.k)){p=pointById[g.d.p];i=p.items.find(i=>i.id===g.d.item);share=g.q.k==='hold'||g.q.k==='test'?g.share:0}
   ring.visible=!!i;arc.visible=!!i&&share>.02
   let near=s.near?.type==='stores'?.3:1
   const close=q=>Math.max(.3,Math.min(1,(eye.set(q.x,q.y,q.z).distanceTo(cam.position)/1.7)**2))
   // On the way to a part or a cabinet the damage may still be right in front.
   if(g?.kind==='fix'&&!i){const p=pointById[g.d.p];near=Math.min(near,close(placeOf(s,p,p.items.find(i=>i.id===g.d.item))))}
   if(i){const q=placeOf(s,p,i),far=eye.set(q.x,q.y,q.z).distanceTo(cam.position),r=.085*Math.max(.42,Math.min(1.6,far/1.6));for(const o of [ring,arc]){o.position.copy(eye);o.quaternion.copy(cam.quaternion);o.scale.setScalar(r)}ringM.color.setHex(g.kind==='fix'?0xffa53c:0xffffff);ringM.opacity=.55+.25*Math.sin(s.time*4);if(arc.visible)arc.geometry=arcs[Math.min(20,Math.round(share*20))];near=close(q)}
   // Turned down for what is right in front of it.
   dim+=(near-dim)*(1-Math.exp(-dt*7))
   spin(s,dt)
  },
  // Turned by hand on top of what the train's way has turned them.
  spin(train){return live?.train===train?spun[train]:null},
  damage:shown,looks:Object.keys(looks)
 }
}
