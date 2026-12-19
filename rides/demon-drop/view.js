// Demon Drop in three.js: an Intamin first-generation Freefall. A braced steel
// tower holds the lift inside and the vertical drop track on its front face;
// the drop track bends through a 33 ft curve into an elevated runout lined with
// fin brakes; a swinging end section and a 45 degree ramp bring each car down
// to the lower track, which runs back under the runout to a three-car station
// and on into the foot of the tower. The sequence and the main dimensions follow
// published descriptions; member sizes, bracing pattern, colours and the
// station details are a reconstruction (see REALISM.md).
import * as T from 'three'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,walkPose,standPose,crewPose,lookFor,crewVariant} from '../../engine/people.js'
import {poseRider} from '../../engine/rider-pose.js'
import {geo,carPose,SEATS} from './sim.js'
import {path as queuePath} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const lerp=(a,b,t)=>a+(b-a)*t
export const seatZ=i=>(1.5-i)*.74
// Car frame: origin at the back of the floor on the centreline, +x the way the
// riders face, +y up. The main wheels ride rails RAIL metres behind the back.
const seatX=.36,RAIL=.45,W=1.66,CAR_D=1.7,CAR_H=2.42
const {slots,lowY,runY,liftX,dropX,R,fall,top,runEnd,rampFoot,brakeFrom,stopAt}=geo
const runStart=geo.runStart,Cx=dropX+R,Cy=runY+R
const front=k=>slots[k]+CAR_D
// Station layout, world metres.
const fenceZ=2.9,deckX0=slots[0]-1.5,deckX1=front(2)+2.6
const gateX=k=>front(k)+1.05
export const spots={queueHead:[12.6,-4.2],console:[21.55,3.0],exitWalk:4.95}
// Tower frame: rear and front column lines, side faces.
const TX0=-3.1,TX1=.68,TZ=2.4,deckY=top+3.05,houseH=2.75
const levels=[.45,3.6,6.8,10,13.2,16.4,19.6,22.8,26,29.2,32.15,deckY]

export function view(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.05,800)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0028)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.4);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(520,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality})
 const flash=new T.PointLight(0xdfe8ff,0,0,0);flash.position.set(-40,120,-60);scene.add(flash)

 // ---- Materials: painted and galvanised steel weathered so nothing reads as plastic.
 const paint={scale:.9,amount:.05,streak:.18,rough:.12,grime:[.5,.46,.4]}
 const metal={scale:1.6,amount:.09,streak:.08,rough:.2,grime:[.4,.37,.33]}
 const mats=new Map()
 function M(c,r=.55,m=.25,prof=paint){
  const k=c+'|'+r+'|'+m
  if(!mats.has(k)){const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(prof)weather(mat,{...prof,seed:c%13});mats.set(k,mat)}
  return mats.get(k)
 }
 const towerC=0x1f97a1,trackC=0x37332f,liftC=0x8b7254,galv=0x9aa3a7,yellow=0xf0c22e,carC=0x17707b,carDark=0x1c1f25,silverC=0xc6cacc,blackC=0x151618,concreteC=0xbab5ab,brakeC=0x737b82,rubber=0x18191b
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,16),cyl8=new T.CylinderGeometry(1,1,1,8)
 function B(p,c,x,y,z,w,h,d,{r=.55,m=.25,prof=paint,shadow=true}={}){
  const o=new T.Mesh(box,typeof c==='object'?c:M(c,r,m,prof));o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=shadow&&Math.min(w,h,d)>.06;o.receiveShadow=true;p.add(o);return o
 }
 // A straight member of rectangular section w by d between two points.
 const up=V(0,1,0),tmpA=V(),tmpB=V()
 function beam(p,c,a,b,w=.2,d=w,{r=.55,m=.25,prof=paint,round=false,shadow=true}={}){
  tmpA.set(...a);tmpB.set(...b)
  const dir=tmpB.clone().sub(tmpA),len=dir.length()
  const o=new T.Mesh(round?cyl8:box,typeof c==='object'?c:M(c,r,m,prof))
  o.scale.set(w,len,d);o.position.copy(tmpA).add(tmpB).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
  o.castShadow=shadow&&Math.min(w,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 function wheel(p,c,x,y,z,r,w,axis='z'){
  const o=new T.Mesh(cyl,M(c,.8,0,null));o.scale.set(r,w,r)
  if(axis==='z')o.rotation.x=pi/2;else if(axis==='x')o.rotation.z=pi/2
  o.position.set(x,y,z);o.castShadow=r>.1;p.add(o);return o
 }
 function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function label(text,w,h,{bg='#121318',fg='#e3262b',font='Impact, Arial Black, sans-serif',edge=null}={}){
  const t=canvasTex(1024,Math.round(1024*h/w),(g,cw,ch)=>{
   g.fillStyle=bg;g.fillRect(0,0,cw,ch)
   if(edge){g.strokeStyle=edge;g.lineWidth=ch*.06;g.strokeRect(ch*.05,ch*.05,cw-ch*.1,ch*.9)}
   let size=Math.round(ch*.6);g.font='bold '+size+'px '+font
   const room=cw-ch*.5,wide=g.measureText(text).width
   if(wide>room){size=Math.floor(size*room/wide);g.font='bold '+size+'px '+font}
   g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle'
   g.fillText(text,cw/2,ch*.54)
  })
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.55}))
 }
 // Static steel and concrete are instanced per shape and material after they are built.
 function batch(root){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert(),buckets=new Map()
  const visit=p=>{for(const m of [...p.children]){if(m.isInstancedMesh||m.userData.keep)continue;if(m.isMesh&&!m.userData.keep){const k=m.geometry.uuid+m.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)}else if(!m.isMesh)visit(m)}}
  visit(root)
  for(const list of buckets.values()){
   if(list.length<3)continue
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true
   list.forEach((o,i)=>{m.setMatrixAt(i,inverse.clone().multiply(o.matrixWorld));o.removeFromParent()})
   m.computeBoundingSphere();root.add(m)
  }
 }
 const world=new T.Group();scene.add(world)

 // ---- Ground, paving and planting.
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 const ground=new T.Mesh(new T.PlaneGeometry(1000,1000),lawn);ground.rotation.x=-pi/2;ground.receiveShadow=true;world.add(ground)
 const paving=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#efebe3'),roughness:.9}),2.4),{scale:.22,amount:.09,macro:.14,rough:.08,grime:[.5,.46,.4],seed:5})
 // Board-formed concrete speckle, sampled in world space.
 const speckle=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d8d4cc';g.fillRect(0,0,w,h);let n=7;for(let i=0;i<5000;i++){n=(n*16807)%2147483647;const x=n%w;n=(n*16807)%2147483647;const y=n%h,v=190+(n%50);g.fillStyle='rgba('+v+','+(v-4)+','+(v-12)+',.5)';g.fillRect(x,y,2,2)}})
 speckle.wrapS=speckle.wrapT=T.RepeatWrapping
 const concrete=weather(worldMapped(new T.MeshStandardMaterial({color:concreteC,map:speckle,roughness:.92}),3),{scale:.4,amount:.1,macro:.18,rough:.06,grime:[.48,.45,.4],seed:8})
 const slab=(x0,x1,z0,z1,y=.012,mat=paving)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),mat);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 slab(-7,58,-4,4,.008,concrete)
 slab(4,27,-14,-2.9);slab(19,60,-14.5,-11);slab(4,40,2.9,7)
 const flora=foliage()
 for(let i=0;i<30;i++){const a=i*2.39,r=62+(i*37)%46;flora.tree(Math.cos(a)*r+22,0,Math.sin(a)*r,8+(i*13)%7,i%5)}
 for(let i=0;i<8;i++)flora.bush(27+i*4.2,.4,8.4,1.6,.7,1.1)
 for(let i=0;i<6;i++)flora.bush(-6,.4,-12+i*4,1.4,.7,1.2)
 for(let i=0;i<96;i++){const t=i/96*pi*2;flora.crown(Math.cos(t)*180+20,-14,Math.sin(t)*180,34,30,30,260,14,[.62,.8,.52])}
 const sway=flora.build(world)

 // ---- The tower.
 const tower=new T.Group();world.add(tower)
 const capY=deckY+2.1,capTop=deckY+3.8,H=capTop
 // Footings with anchor bolts.
 for(const x of [TX0,TX1])for(const z of [-TZ,TZ]){
  B(tower,concrete,x,.2,z,1.3,.4,1.3,{shadow:false})
  B(tower,0x3a3f45,x,.42,z,.62,.04,.62,{m:.5})
  for(const a of [-.22,.22])for(const b of [-.22,.22])B(tower,0x6d7378,x+a,.48,z+b,.05,.1,.05,{m:.7,prof:metal,shadow:false})
 }
 // Main columns: wide-flange sections.
 for(const x of [TX0,TX1])for(const z of [-TZ,TZ]){
  for(const s of [-1,1])B(tower,towerC,x+s*.17,H/2+.22,z,.035,H-.4,.34)
  B(tower,towerC,x,H/2+.22,z,.34,H-.4,.03)
 }
 // Horizontals on every level; the front face stays open where the car enters
 // at the foot and where it moves out onto the drop track at the top.
 for(const y of levels){
  for(const z of [-TZ,TZ])beam(tower,towerC,[TX0,y,z],[TX1,y,z],.24,.2)
  beam(tower,towerC,[TX0,y,-TZ],[TX0,y,TZ],.24,.2)
  if(y>3)beam(tower,towerC,[TX1,y,-TZ],[TX1,y,TZ],.24,.2)
 }
 // Face bracing: crossed angles on the sides and rear in every bay, plan
 // bracing every third level.
 for(let i=0;i<levels.length-1;i++){
  const y0=levels[i]+.12,y1=levels[i+1]-.12
  for(const z of [-TZ,TZ]){beam(tower,towerC,[TX0,y0,z],[TX1,y1,z],.13,.13);beam(tower,towerC,[TX1,y0,z],[TX0,y1,z],.13,.13)}
  beam(tower,towerC,[TX0,y0,-TZ],[TX0,y1,TZ],.13,.13);beam(tower,towerC,[TX0,y0,TZ],[TX0,y1,-TZ],.13,.13)
  if(i>=1&&levels[i+1]<=32.2){beam(tower,towerC,[TX1,y0,-TZ],[TX1,y1,TZ],.11,.11);beam(tower,towerC,[TX1,y0,TZ],[TX1,y1,-TZ],.11,.11)}
  if(i%3===1){const y=levels[i];beam(tower,towerC,[TX0,y,-TZ],[TX0+.9,y,-TZ+.9],.1,.1);beam(tower,towerC,[TX0,y,TZ],[TX0+.9,y,TZ-.9],.1,.1);beam(tower,towerC,[TX1,y,-TZ],[TX1-.9,y,-TZ+.9],.1,.1);beam(tower,towerC,[TX1,y,TZ],[TX1-.9,y,TZ-.9],.1,.1)}
 }
 // Lift guide rails inside the rear of the tower, on brackets to the rear face.
 const liftRailX=liftX-RAIL
 for(const z of [-1.45,1.45]){
  B(tower,liftC,liftRailX,(lowY+top+.6)/2,z,.24,top+.6-lowY,.3,{r:.5,m:.35,prof:metal})
  for(const y of levels.slice(0,-1))beam(tower,towerC,[TX0,y,z],[liftRailX-.11,y,z],.16,.16)
 }
 // Vertical drop track outside the front face: twin box rails, ties and brackets.
 const dropRailX=dropX-RAIL
 for(const z of [-1.45,1.45]){
  B(tower,trackC,dropRailX,(top+.3+Cy)/2,z,.26,top+.3-Cy,.32,{r:.5,m:.45,prof:metal})
  for(const y of levels)if(y>Cy&&y<deckY)beam(tower,towerC,[TX1,y,z],[dropRailX-.13,y,z],.16,.18)
 }
 for(let y=Cy+.8;y<top;y+=1.6)beam(tower,trackC,[dropRailX-.1,y,-1.45],[dropRailX-.1,y,1.45],.12,.14)
 // Top transfer: short horizontal rails from the lift to the drop track, the
 // hold-and-release hook, and the walkway deck with handrails.
 for(const z of [-1.45,1.45])beam(tower,galv,[liftRailX,top-.1,z],[dropRailX,top-.1,z],.2,.26,{r:.35,m:.6,prof:metal})
 B(tower,0x3a3f46,dropX-.2,top+2.7,0,.7,.4,1.1)
 B(tower,yellow,dropX-.2,top+2.48,0,.5,.12,.5)

 // Top deck: grating round the tower head with teal handrails.
 const grate=new T.MeshStandardMaterial({map:canvasTex(128,128,(g,w,h)=>{g.fillStyle='#8f989c';g.fillRect(0,0,w,h);g.fillStyle='#2b3034';for(let i=0;i<w;i+=8)for(let j=0;j<h;j+=24)g.fillRect(i+1,j+1,6,22)}),roughness:.7,metalness:.5,transparent:true,alphaTest:.5})
 grate.map.wrapS=grate.map.wrapT=T.RepeatWrapping;grate.map.repeat.set(10,8)
 const deck=new T.Group();tower.add(deck)
 const rx0=TX0-1.1,rx1=TX1+.5,rz=TZ+.8
 B(deck,grate,(rx0+rx1)/2,deckY+.06,0,rx1-rx0,.06,rz*2,{shadow:true})
 for(const h of [.55,1.08]){
  beam(deck,towerC,[rx0,deckY+h,-rz],[rx1,deckY+h,-rz],.05,.05,{round:true});beam(deck,towerC,[rx0,deckY+h,rz],[rx1,deckY+h,rz],.05,.05,{round:true})
  beam(deck,towerC,[rx0,deckY+h,-rz],[rx0,deckY+h,rz],.05,.05,{round:true})
 }
 for(let x=rx0;x<=rx1+.01;x+=(rx1-rx0)/4)for(const z of [-rz,rz])beam(deck,towerC,[x,deckY,z],[x,deckY+1.1,z],.05,.05,{round:true})
 for(let z=-rz;z<=rz+.01;z+=rz/2)beam(deck,towerC,[rx0,deckY,z],[rx0,deckY+1.1,z],.05,.05,{round:true})
 // Machine level, open between the deck and the sign cap: hoist drum, motor,
 // gearbox, and the sheaves over the lift.
 for(const z of [-TZ,TZ])beam(tower,towerC,[TX0,capY,z],[TX1,capY,z],.24,.2)
 for(const x of [TX0,TX1])beam(tower,towerC,[x,capY,-TZ],[x,capY,TZ],.24,.2)
 {const d=wheel(tower,0x60666b,liftX-.5,deckY+.85,0,.5,1.7,'z');d.material=M(0x60666b,.45,.6,metal)}
 B(tower,0x2d5c86,liftX-.5,deckY+.7,1.45,.8,.75,.9,{m:.3})
 B(tower,0x40464c,liftX-.5,deckY+.6,-1.2,.9,.6,.6,{m:.4})
 B(tower,0x3a3f45,liftX-.5,deckY+.2,0,1.6,.3,3.6,{m:.4})
 for(const z of [-.75,.75]){const s=wheel(tower,0x6b7178,liftRailX+.25,deckY-.55,z,.42,.12,'z');s.material=M(0x6b7178,.4,.7,metal);s.userData.keep=true}
 // Sign cap: teal standing-seam cladding with the Demon Drop lettering.
 const clad=canvasTex(256,64,(g,w,h)=>{for(let i=0;i<w;i++){const v=170+50*Math.sin(i/w*pi*32);g.fillStyle='rgb('+(v|0)+','+(v|0)+','+(v|0)+')';g.fillRect(i,0,1,h)}})
 clad.wrapS=clad.wrapT=T.RepeatWrapping;clad.repeat.set(5,1)
 const cladMat=weather(new T.MeshStandardMaterial({color:0x2a9aa3,map:clad,bumpMap:clad,bumpScale:.8,roughness:.5,metalness:.3}),{...paint,seed:4})
 const hx=(TX0+TX1)/2,hw=TX1-TX0+.7,hd=TZ*2+.7,hh=capTop-capY
 B(tower,cladMat,hx,capY+hh/2,0,hw,hh,hd)
 B(tower,0x1a7f88,hx,capTop+.05,0,hw+.12,.1,hd+.12,{m:.3})
 B(tower,0x1a7f88,hx,capY-.04,0,hw+.08,.08,hd+.08,{m:.3})
 const logoTex=(w,h,lines,size)=>canvasTex(w,h,(g,cw,ch)=>{
  g.translate(cw/2,ch/2);g.rotate(-.07);g.textAlign='center';g.textBaseline='middle'
  lines.forEach(([t,dx,dy,k])=>{
   g.font='italic 900 '+Math.round(size*k)+'px Impact, "Arial Black", sans-serif'
   const gr=g.createLinearGradient(0,dy-size*.4,0,dy+size*.4);gr.addColorStop(0,'#ffe24a');gr.addColorStop(.55,'#ff9a1a');gr.addColorStop(1,'#e8331c')
   g.lineJoin='round';g.strokeStyle='#0b2a5c';g.lineWidth=size*.16;g.strokeText(t,dx,dy)
   g.strokeStyle='#5fd3ff';g.lineWidth=size*.05;g.strokeText(t,dx,dy)
   g.fillStyle=gr;g.fillText(t,dx,dy)
  })
 })
 const decal=(tex,w,h)=>new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.3,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}))
 const capLogo=logoTex(1024,256,[['DEMON DROP',0,0,1]],150)
 for(const [x,z,ry,w] of [[hx+hw/2+.02,0,pi/2,hd*.92],[hx,-hd/2-.02,pi,hw*.95],[hx,hd/2+.02,0,hw*.95]]){
  const sg=decal(capLogo,w,w/4);sg.position.set(x,capY+hh/2,z);sg.rotation.y=ry;sg.userData.keep=true;tower.add(sg)
 }
 // Aircraft warning beacon on a short mast.
 beam(tower,galv,[hx+.6,capTop,-.6],[hx+.6,capTop+.7,-.6],.07,.07,{round:true,prof:metal})
 const beacon=new T.Mesh(new T.SphereGeometry(.16,16,10),new T.MeshStandardMaterial({color:0x661010,emissive:0xff1a10,emissiveIntensity:0}));beacon.position.set(hx+.6,capTop+.85,-.6);beacon.userData.keep=true;tower.add(beacon)
 // Switchback stair on the queue side: a flight per bay, landings alternating
 // between the front corner and a cantilever past the rear face, the rear
 // landings screened with blue perforated mesh.
 const perf=new T.MeshStandardMaterial({color:0x2a64b4,map:canvasTex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(8+i*16,8+j*16,5,0,7);g.fill()}}),transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6,metalness:.3})
 perf.map.wrapS=perf.map.wrapT=T.RepeatWrapping;perf.map.repeat.set(14,9)
 const sz0=-TZ-.12,sz1=-TZ-1.12,szm=(sz0+sz1)/2,sxA=TX0-1.35,sxB=TX1+.15
 const stairs=new T.Group();tower.add(stairs)
 const ys=[0,...levels.slice(1)]
 const landing=(x,y,rear)=>{
  B(stairs,grate,x,y,szm,1.0,.06,1.0)
  B(stairs,towerC,x,y-.1,sz1,1.0,.14,.1);B(stairs,towerC,x+(rear?-.5:.5),y-.1,szm,.1,.14,1.0)
  const ex=x+(rear?-.5:.5)
  for(const h of [.55,1.08]){beam(stairs,towerC,[x-.5,y+h,sz1],[x+.5,y+h,sz1],.045,.045,{round:true});beam(stairs,towerC,[ex,y+h,sz1],[ex,y+h,sz0],.045,.045,{round:true})}
  for(const [px,pz] of [[x-.5,sz1],[x+.5,sz1],[ex,sz0]])beam(stairs,towerC,[px,y,pz],[px,y+1.1,pz],.05,.05,{round:true})
  if(rear){
   beam(stairs,towerC,[TX0,y-.1,-TZ],[x-.5,y-.1,sz0],.14,.14);beam(stairs,towerC,[TX0,y-1.3,-TZ],[x-.5,y-.12,sz1],.1,.1)
   const a=new T.Mesh(new T.PlaneGeometry(1.0,1.05),perf);a.position.set(x,y+.58,sz1-.02);a.userData.keep=true;stairs.add(a)
   const b2=new T.Mesh(new T.PlaneGeometry(1.0,1.05),perf);b2.position.set(ex-.02,y+.58,szm);b2.rotation.y=pi/2;b2.userData.keep=true;stairs.add(b2)
  }else beam(stairs,towerC,[TX1,y-.1,-TZ],[x+.5,y-.1,sz1],.12,.12)
 }
 for(let i=0;i<ys.length-1;i++){
  const y0=ys[i],y1=ys[i+1],fromA=i%2===1
  const xs=fromA?sxA+.5:sxB-.5,xe=fromA?sxB-.5:sxA+.5
  for(const z of [sz0,sz1]){beam(stairs,towerC,[xs,y0-.12,z],[xe,y1-.12,z],.07,.26);beam(stairs,towerC,[xs,y0+.95,z],[xe,y1+.95,z],.045,.045,{round:true})}
  const n=Math.round((y1-y0)/.2)
  for(let j=1;j<n;j++){const t=j/n;B(stairs,galv,lerp(xs,xe,t),lerp(y0,y1,t)-.02,szm,.26,.035,.94,{m:.5,prof:metal,shadow:false})}
  if(i>0)landing(fromA?sxA:sxB,y0,fromA)
 }
 landing(sxB,0,false)
 // Lamps on the rear landings, lit at dusk.
 const lightStrips=[]
 for(let i=1;i<ys.length-1;i+=2){const l=new T.Mesh(box,new T.MeshStandardMaterial({color:0xf6f3ea,emissive:0xfff2d0,emissiveIntensity:0}));l.scale.set(.14,.1,.1);l.position.set(sxA-.45,ys[i]+1.15,sz1);l.userData.keep=true;stairs.add(l);lightStrips.push(l)}
 // Maintenance cage on the face of the drop track below the top, galvanised grating.
 {const cy=top-2.2,cx0=dropX+1.95,cx1=cx0+1.3
  const cage=new T.MeshStandardMaterial({color:0xc2c8cb,map:perf.map,transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.5,metalness:.6})
  B(tower,grate,(cx0+cx1)/2,cy,0,cx1-cx0,.06,2.2)
  for(const z of [-1.1,1.1]){B(tower,cage,(cx0+cx1)/2,cy+.6,z,cx1-cx0,1.15,.04);beam(tower,galv,[cx0,cy,z],[dropRailX+.13,cy+.9,z*1.3],.09,.09,{prof:metal})}
  B(tower,cage,cx1,cy+.6,0,.04,1.15,2.2)
  for(const x of [cx0,cx1])for(const z of [-1.1,1.1])beam(tower,galv,[x,cy-.05,z],[x,cy+1.2,z],.06,.06,{prof:metal})
  for(const z of [-1.1,1.1])beam(tower,galv,[cx0,cy-.05,z],[dropRailX+.13,cy-1.2,z*1.3],.08,.08,{prof:metal})}
 // Chain-link fence around the foot of the tower.
 const mesh=new T.MeshStandardMaterial({map:canvasTex(64,64,(g,w,h)=>{g.strokeStyle='#c4cacd';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke()}),transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6,metalness:.5})
 mesh.map.wrapS=mesh.map.wrapT=T.RepeatWrapping
 function chain(x0,z0,x1,z1,h=2){
  const len=Math.hypot(x1-x0,z1-z0),m=mesh.clone();m.map=mesh.map.clone();m.map.needsUpdate=true;m.map.repeat.set(len/.12,h/.12)
  const o=new T.Mesh(new T.PlaneGeometry(len,h),m);o.position.set((x0+x1)/2,h/2,(z0+z1)/2);o.rotation.y=-Math.atan2(z1-z0,x1-x0);o.userData.keep=true;world.add(o)
  for(let i=0;i<=Math.ceil(len/2.4);i++){const u=i/Math.ceil(len/2.4);beam(world,galv,[lerp(x0,x1,u),0,lerp(z0,z1,u)],[lerp(x0,x1,u),h+.05,lerp(z0,z1,u)],.05,.05,{round:true,prof:metal})}
  beam(world,galv,[x0,h,z0],[x1,h,z1],.035,.035,{round:true,prof:metal})
 }
 chain(-4.2,-3.3,-4.2,3.3);chain(-4.2,-3.3,deckX0-.2,-3.3);chain(-4.2,3.3,deckX0-.2,3.3)

 // Blue clapboard building with a slate hip roof behind the tower base.
 {const clap=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#5f93b4';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=12){g.fillStyle='#4a7a98';g.fillRect(0,y+9,w,3);g.fillStyle='#78a8c6';g.fillRect(0,y,w,2)}})
  clap.wrapS=clap.wrapT=T.RepeatWrapping;clap.repeat.set(5,2)
  const wall=new T.MeshStandardMaterial({map:clap,roughness:.8})
  const bx=-9.2,bz=0,bw=7.4,bd=6.4,bh=3.1
  B(world,wall,bx,bh/2,bz,bw,bh,bd)
  B(world,0xe8eef0,bx,bh-.08,bz,bw+.1,.16,bd+.1,{r:.6,m:0})
  const sl=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#4e565d';g.fillRect(0,0,w,h);for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=20){const v=64+((i*7+j*11)%34);g.fillStyle='rgb('+v+','+(v+5)+','+(v+10)+')';g.fillRect(i+((j/16)%2)*10,j,19,15)}});sl.wrapS=sl.wrapT=T.RepeatWrapping;sl.repeat.set(6,3)
  const hip=new T.Mesh(new T.ConeGeometry(1,1,4,1),new T.MeshStandardMaterial({map:sl,roughness:.9,flatShading:true}))
  hip.rotation.y=pi/4;hip.scale.set((bw+.8)/Math.SQRT2,1.6,(bd+.8)/Math.SQRT2);hip.position.set(bx,bh+.8,bz);hip.castShadow=true;hip.receiveShadow=true;hip.userData.keep=true;world.add(hip)
  B(world,0x2b4f66,bx+bw/2+.01,1.05,1.6,.04,2.1,1.0)
  B(world,0xf2f0e8,bx+bw/2+.02,2.3,-1.4,.03,.04,.04)}

 // ---- Curve: box rails on a radius 33 ft bend, ties, a spine girder with
 // lacing, propped by portal frames and struts to the tower.
 const track=new T.Group();world.add(track)
 const curveAt=(a,off)=>[Cx-(R+off)*Math.cos(a),Cy-(R+off)*Math.sin(a)]
 const N=36
 for(let i=0;i<N;i++){
  const a0=i/N*pi/2,a1=(i+1)/N*pi/2
  const [x0,y0]=curveAt(a0,RAIL),[x1,y1]=curveAt(a1,RAIL)
  for(const z of [-1.45,1.45])beam(track,trackC,[x0,y0,z],[x1,y1,z],.32,.26,{r:.5,m:.45,prof:metal})
  const [s0,t0]=curveAt(a0,RAIL+.75),[s1,t1]=curveAt(a1,RAIL+.75)
  beam(track,trackC,[s0,t0,0],[s1,t1,0],.42,.5)
  if(i%2===0){
   beam(track,trackC,[x0,y0,-1.45],[x0,y0,1.45],.14,.16)
   for(const z of [-1.3,1.3])beam(track,trackC,[x0,y0,z],[s1,t1,z*.15],.07,.07)
  }
 }
 // Struts from the tower to the upper curve, portal frames under the lower curve.
 for(const a of [.18,.42]){
  const [x,y]=curveAt(a,RAIL+.75)
  for(const z of [-TZ,TZ])beam(track,towerC,[TX1,y,z],[x,y,z*.2],.2,.2)
 }
 function portal(x,y,half=3.1){
  for(const z of [-half,half]){
   B(track,concrete,x,.25,z,.9,.5,.9,{shadow:false})
   B(track,towerC,x,y/2+.25,z,.32,y-.5,.32)
   beam(track,towerC,[x,y-1.1,z],[x,y-.15,z*.55],.12,.12)
  }
  B(track,towerC,x,y,0,.34,.36,half*2+.32)
 }
 for(const a of [.72,.98,1.24]){const [x,y]=curveAt(a,RAIL+1.05);portal(x,y)}
 {const [xa,ya]=curveAt(.72,RAIL+1.05),[xb,yb]=curveAt(.98,RAIL+1.05);for(const z of [-3.1,3.1]){beam(track,towerC,[xa,ya*.45,z],[xb,yb*.45,z],.14,.14);beam(track,towerC,[xa,.6,z],[xb,yb*.45,z],.08,.08)}}

 // ---- Runout: elevated twin rails over the lower track, on portal bents.
 const brakeEnd=runEnd-4
 const railY=runY-RAIL
 for(const z of [-1.45,1.45])B(track,trackC,(runStart+brakeEnd)/2,railY,z,brakeEnd-runStart,.26,.32,{r:.5,m:.45,prof:metal})
 B(track,trackC,(runStart+brakeEnd)/2,railY-.62,0,brakeEnd-runStart,.5,.42)
 for(let x=runStart+.5;x<brakeEnd;x+=1.2){
  beam(track,trackC,[x,railY,-1.45],[x,railY,1.45],.14,.16)
  if(Math.round((x-runStart)/1.2)%2===0)for(const z of [-1.3,1.3])beam(track,trackC,[x,railY-.05,z],[x+1.2,railY-.6,z*.15],.07,.07)
 }
 for(const x of [12.2,16.8,23.6,28,32.4,36.8,41.2,45.4])portal(x,railY-.9)
 // Fin brakes: caliper pairs either side of each fin, with their air cylinders.
 for(let x=Math.max(runStart+.6,brakeFrom);x<stopAt;x+=1.6)for(const z of [-.45,.45]){
  for(const s of [-1,1])B(track,brakeC,x,railY+.02,z+s*.11,1.1,.24,.1,{m:.5,prof:metal})
  B(track,yellow,x,railY-.16,z,1.0,.1,.34)
  beam(track,0x9aa0a6,[x,railY-.12,z+.2],[x,railY-.12,z+.42],.07,.07,{round:true,prof:metal,shadow:false})
 }
 // The swinging end section: rails, drive tyres and a pivot frame.
 const swing=new T.Group();swing.position.set(runEnd,runY,0);swing.userData.keep=true;track.add(swing)
 for(const z of [-1.45,1.45])B(swing,trackC,-2.1,-RAIL,z,4.2,.26,.32)
 B(swing,trackC,-2.1,-RAIL-.62,0,4.2,.5,.42)
 for(let x=-3.9;x<0;x+=1)beam(swing,trackC,[x,-RAIL,-1.45],[x,-RAIL,1.45],.14,.16)
 for(const x of [-3.3,-1.9,-.6]){const w=wheel(swing,rubber,x,-RAIL+.08,0,.3,.24,'z');w.userData.keep=true;B(swing,0x3b4148,x,-RAIL-.22,.32,.4,.3,.25)}
 for(const z of [-2.3,2.3]){B(track,towerC,runEnd+.2,(runY-.4)/2,z,.34,runY-.4,.34);B(track,concrete,runEnd+.2,.25,z,.9,.5,.9,{shadow:false})}
 B(track,towerC,runEnd+.2,runY-.3,0,.4,.4,4.94)
 B(track,0x6b7178,runEnd,runY-.3,0,.36,.36,3.4,{m:.6,prof:metal})
 // Hydraulic cylinder that swings the section.
 beam(track,0x2e3238,[runEnd-4.6,.3,0],[runEnd-3.2,runY-1.2,0],.22,.22,{round:true})
 beam(track,0xc7ccd0,[runEnd-3.2,runY-1.2,0],[runEnd-2.6,runY-.75,0],.1,.1,{round:true,m:.8,prof:metal})
 // 45 degree ramp down to the lower track: a centre rail for the floor wheels.
 const rampOff=[.3/Math.SQRT2,-.3/Math.SQRT2]
 beam(track,galv,[rampFoot+rampOff[0],lowY+rampOff[1],0],[runEnd+rampOff[0]-.4,runY+rampOff[1]-.4,0],.2,.24,{m:.6,prof:metal})
 for(const t of [.35,.75]){const x=lerp(rampFoot,runEnd,t)+rampOff[0],y=lerp(lowY,runY,t)+rampOff[1];beam(track,towerC,[x,0,0],[x,y-.1,0],.24,.24);B(track,concrete,x,.2,0,.7,.4,.7,{shadow:false})}

 // ---- Lower track: a centre guide rail on a concrete plinth with drive tyres,
 // from the foot of the ramp, through the station and into the tower.
 const lowRailY=lowY-.36
 B(track,concrete,(liftX-.6+rampFoot)/2,lowRailY/2-.05,0,rampFoot-liftX+.6,lowRailY-.1,.6,{shadow:false})
 B(track,galv,(liftX-.6+rampFoot)/2,lowRailY+.04,0,rampFoot-liftX+.6,.12,.16,{m:.6,prof:metal})
 for(let x=liftX+.4;x<rampFoot;x+=2.3)if(x<deckX0-.4||x>deckX1+.3||true){
  const w=wheel(track,rubber,x,lowRailY+.13,0,.22,.18,'z');w.userData.keep=false
  B(track,0x3b4148,x,lowRailY-.06,.34,.42,.3,.24)
 }

 // ---- Station: deck with a slot for the guide rail, three load positions,
 // fences with an entry gate and an exit gate at each car, covered walkways.
 const station=new T.Group();world.add(station)
 const deckTop=lowY-.06
 const deckMat=weather(worldMapped(new T.MeshStandardMaterial({color:0x9c9f9e,map:speckle,roughness:.85}),2),{scale:.5,amount:.08,macro:.1,rough:.06,grime:[.4,.38,.34],seed:9})
 for(const z of [-1,1]){const o=B(station,deckMat,(deckX0+deckX1)/2,deckTop/2,z*(fenceZ+.4)/2+z*.11,deckX1-deckX0,deckTop,fenceZ+.4-.22,{shadow:false});o.userData.keep=true}
 B(station,0x16181b,(deckX0+deckX1)/2,deckTop-.01,0,deckX1-deckX0,.02,.22,{shadow:false})
 // Load position marks and numbers.
 for(let k=0;k<3;k++){
  B(station,yellow,front(k)+.03,deckTop+.004,0,.08,.01,3.4,{shadow:false})
  const n=label(String(k+1),.55,.55,{bg:'#1b2130',fg:'#ffd23d',font:'Arial Black, sans-serif'});n.rotation.x=-pi/2;n.position.set(front(k)+.6,deckTop+.008,2.15);n.userData.keep=true;station.add(n)
 }
 for(const z of [-fenceZ+.08,fenceZ-.08])B(station,yellow,(deckX0+deckX1)/2,deckTop+.004,z,deckX1-deckX0,.01,.08,{shadow:false})
 // Fences.
 const rail=(x0,z0,x1,z1)=>{for(const h of [.5,1.07])beam(station,towerC,[x0,deckTop+h,z0],[x1,deckTop+h,z1],.05,.05,{round:true,shadow:false});beam(station,towerC,[x0,deckTop,z0],[x0,deckTop+1.1,z0],.06,.06,{round:true});beam(station,towerC,[x1,deckTop,z1],[x1,deckTop+1.1,z1],.06,.06,{round:true})}
 for(const z of [-fenceZ,fenceZ]){
  let x=deckX0
  for(let k=0;k<3;k++){const g0=gateX(k)-.7;for(let a=x;a<g0-.01;a+=Math.min(2.2,g0-a))rail(a,z,Math.min(g0,a+2.2),z);x=gateX(k)+.7}
  rail(x,z,deckX1,z)
 }
 rail(deckX0,-fenceZ,deckX0,-1.2);rail(deckX0,1.2,deckX0,fenceZ)
 const gates=[]
 for(let k=0;k<3;k++)for(const [kind,z] of [['entry',-fenceZ],['exit',fenceZ]]){
  const g=new T.Group();g.position.set(gateX(k)-.7,deckTop,z);station.add(g)
  for(const h of [.12,.6,1.07])beam(g,towerC,[0,h,0],[1.38,h,0],.045,.045,{round:true})
  for(const x of [.02,1.36])beam(g,towerC,[x,.1,0],[x,1.07,0],.05,.05,{round:true})
  for(let x=.17;x<1.3;x+=.15)beam(g,towerC,[x,.12,0],[x,1.07,0],.018,.018,{round:true,shadow:false})
  gates.push({g,kind})
 }
 // Covered walkways along both sides, posts outside the fence.
 const shingle=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#5c646b';g.fillRect(0,0,w,h);for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=20){const v=80+((i*7+j*13)%40);g.fillStyle='rgb('+v+','+(v+6)+','+(v+12)+')';g.fillRect(i+((j/16)%2)*10,j,19,15)}});shingle.wrapS=shingle.wrapT=T.RepeatWrapping;shingle.repeat.set(8,2)
 const roof=new T.MeshStandardMaterial({color:0xbfc6cc,map:shingle,roughness:.85,side:T.DoubleSide})
 for(const z of [-1,1]){
  B(station,roof,(deckX0+deckX1)/2,lowY+2.82,z*2.75,deckX1-deckX0+.6,.06,2.0)
  B(station,towerC,(deckX0+deckX1)/2,lowY+2.76,z*3.73,deckX1-deckX0+.6,.22,.08)
  for(let x=deckX0;x<=deckX1+.01;x+=(deckX1-deckX0)/4)B(station,towerC,x,(lowY+2.8)/2,z*3.68,.14,lowY+2.8,.14)
 }
 for(const z of [-2.2,2.2]){const l=new T.Mesh(box,new T.MeshStandardMaterial({color:0xf6f3ea,emissive:0xfff2d0,emissiveIntensity:0}));l.scale.set(deckX1-deckX0-1,.03,.12);l.position.set((deckX0+deckX1)/2,lowY+2.78,z);l.userData.keep=true;station.add(l);lightStrips.push(l)}
 // Operator stand at the far end: a raised deck, a console facing down the station.
 const stand=new T.Group();station.add(stand)
 // Raised half a metre past the end of the platform on the exit side, so the
 // operator looks back along all three cars and the walkway.
 const standY=deckTop+.45
 B(stand,deckMat,21.6,standY/2,3.0,1.7,standY,1.6,{shadow:false})
 B(stand,0x8d9196,22.65,standY*.5,3.4,.4,standY,.8,{shadow:false})
 const srail=(x0,z0,x1,z1)=>{for(const h of [.5,1.07])beam(stand,galv,[x0,standY+h,z0],[x1,standY+h,z1],.045,.045,{round:true,prof:metal,shadow:false});for(const [x,z] of [[x0,z0],[x1,z1]])beam(stand,galv,[x,standY,z],[x,standY+1.1,z],.055,.055,{round:true,prof:metal})}
 srail(20.75,3.8,22.45,3.8);srail(22.45,2.2,22.45,3.8);srail(20.75,2.2,22.45,2.2)
 const desk=new T.Group();desk.position.set(20.95,standY,2.85);desk.rotation.y=pi*.92;stand.add(desk)
 // The console: a white desk with the green control sheet, as photographed.
 B(desk,0xe6e3da,0,.5,0,.62,1,1.15,{r:.6,m:.05})
 const deskTop=new T.Group();deskTop.position.set(-.02,1.03,0);deskTop.rotation.z=.18;desk.add(deskTop)
 B(deskTop,0xe9e7df,0,-.02,0,.7,.05,1.2,{r:.6,m:.05})
 const sheet=canvasTex(1050,620,(g,w,h)=>{
  g.fillStyle='#e9e7df';g.fillRect(0,0,w,h)
  const rr=(x,y,ww,hh,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x*w,y*h,ww*w,hh*h,18);g.fill()}
  rr(.01,.04,.98,.92,'#3f9a4c');rr(.03,.06,.24,.3,'#d23a2c');rr(.73,.06,.24,.3,'#f2d43a')
  rr(.31,.08,.38,.6,'#efede6');g.fillStyle='#161616';g.fillRect(.325*w,.14*h,.015*w,.48*h);g.fillRect(.66*w,.14*h,.015*w,.48*h)
  rr(.35,.11,.3,.54,'#c9cbcd');g.fillStyle='#2b5aa7';g.fillRect(.36*w,.13*h,.28*w,.035*h)
  g.fillStyle='#0d1015';g.fillRect(.385*w,.2*h,.23*w,.4*h)
  g.fillStyle='#e3262b';g.font='italic bold 52px Georgia, serif';g.textAlign='center';g.fillText('Demon',.49*w,.36*h);g.fillText('DROP',.52*w,.47*h)
  g.fillStyle='#111';g.font='bold 15px Arial';
  const t=(txt,x,y)=>txt.split('\n').forEach((l,i)=>g.fillText(l,x*w,(y+i*.03)*h))
  t('OPERATION\nMODE',.09,.1);t('PARK RIDE\nENABLE',.2,.1);t('ACKNOWLEDGE',.09,.48);t('EMERGENCY\nRESET',.2,.45)
  t('E-STOP\nLOCKOUT',.8,.1);t('ESTOP',.92,.1);t('RIDE START',.8,.34);t('RIDE STOP',.92,.34);t('STATION\nSTART',.8,.52);t('STATION\nSTOP',.92,.52)
  ;[['DISPATCH\nCAR 3',.07],['DISPATCH\nCAR 2',.18],['DISPATCH\nCAR 1',.29],['PANELVIEW\nENABLE',.5],['CAR 3\nRELEASE',.7],['CAR 2\nRELEASE',.81],['CAR 1\nRELEASE',.92]].forEach(([l,x])=>t(l,x,.75))
  // Chrome bezels.
  const bez=(x,y,r,c)=>{g.fillStyle='#b9bdc1';g.beginPath();g.arc(x*w,y*h,r,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x*w,y*h,r*.68,0,7);g.fill()}
  bez(.09,.22,22,'#c8cbce');bez(.2,.22,22,'#c8cbce');bez(.09,.6,24,'#1d6b31');bez(.2,.6,24,'#1d6b31')
  bez(.8,.43,24,'#1d6b31');bez(.92,.43,24,'#6b1612');bez(.8,.64,24,'#1d6b31');bez(.92,.64,24,'#6b1612')
  for(const x of [.07,.18,.29])bez(x,.88,32,'#1d6b31');bez(.5,.88,22,'#151515');for(const x of [.7,.81,.92])bez(x,.88,24,'#7a4210')
  g.fillStyle='#f0c419';g.fillRect(.77*w,.17*h,.06*w,.1*h);bez(.8,.22,20,'#c22a1e');bez(.92,.22,24,'#c8201c')
 })
 const sheetMesh=new T.Mesh(new T.PlaneGeometry(1.05,.62),new T.MeshStandardMaterial({map:sheet,roughness:.5}))
 sheetMesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)))
 sheetMesh.position.y=.007;sheetMesh.userData.keep=true;deskTop.add(sheetMesh)
 // Lamp lenses over the illuminated buttons: [state index, x, y] on the sheet.
 const lampAt=[[0,.09,.6],[1,.2,.6],[2,.8,.43],[3,.92,.43],[4,.8,.64],[5,.92,.64],[6,.07,.88],[6,.18,.88],[6,.29,.88],[7,.7,.88],[7,.81,.88],[7,.92,.88]]
 const lampColor=[0x30ff60,0x30ff60,0x30ff60,0xff3020,0x30ff60,0xff3020,0x30ff60,0xffa030]
 const lamps=lampAt.map(([k,u,v])=>{
  const l=new T.Mesh(new T.CylinderGeometry(k===6?.026:.018,k===6?.026:.018,.012,14),new T.MeshStandardMaterial({color:0x333333,emissive:0x000000}))
  l.position.set((.5-v)*.62,.012,(u-.5)*1.05);l.userData.keep=true;l.userData.k=k;deskTop.add(l);return l
 })
 // Height marker at the load area.
 const marker=new T.Group();marker.position.set(12.0,0,-3.25);world.add(marker)
 B(marker,0xffffff,0,.65,0,.1,1.3,.1);B(marker,0xe3262b,0,48*.0254,.14,.06,.04,.34)
 const mk=label('48"',.3,.2,{bg:'#ffffff',fg:'#e3262b',font:'Arial Black'});mk.position.set(.06,1.18,0);mk.rotation.y=pi/2;mk.userData.keep=true;marker.add(mk)
 // Queue rails along the route and the entrance sign.
 for(let d=.6;d<queuePath.total;d+=1.2){
  const p=queuePath.at(d),q=queuePath.at(Math.min(queuePath.total,d+1.2)),nx=Math.cos(p.heading)*.6,nz=-Math.sin(p.heading)*.6,mx=Math.cos(q.heading)*.6,mz=-Math.sin(q.heading)*.6
  for(const s of [-1,1]){beam(world,0x1c1e21,[p.x+nx*s,.95,p.z+nz*s],[q.x+mx*s,.95,q.z+mz*s],.045,.045,{round:true,prof:metal,shadow:false})
   if(Math.round(d/1.2)%2===0)beam(world,0x1c1e21,[p.x+nx*s,0,p.z+nz*s],[p.x+nx*s,.97,p.z+nz*s],.05,.05,{round:true,prof:metal,shadow:false})}
 }
 const entrance=decal(logoTex(1024,256,[['DEMON DROP',0,0,1]],150),4.4,1.1);B(world,0x15565d,31,3.2,-12.8,.08,1.2,4.6);entrance.position.set(30.95,3.2,-12.8);entrance.rotation.y=-pi/2;entrance.userData.keep=true;world.add(entrance)
 for(const z of [-14.5,-11.1]){B(world,towerC,31,1.6,z,.22,3.2,.22)}
 B(world,towerC,31,3.8,-12.8,.3,.25,3.8)
 const minSign=label('MUST BE 48" TO RIDE',1.6,.32,{bg:'#f5f1e6',fg:'#141414',font:'Arial Black'});minSign.position.set(30.85,1.5,-11.6);minSign.rotation.y=-pi/2;minSign.userData.keep=true;world.add(minSign)

 batch(tower);batch(track);batch(station);batch(world)

 // ---- Lift carriage: cradle arms under the car sides, crosshead on the lift
 // rails, hoist ropes up to the sheaves.
 const carriage=new T.Group();world.add(carriage)
 for(const z of [-1.52,1.52]){B(carriage,0x3b4148,.7,-.14,z,1.9,.14,.14,{m:.4});B(carriage,0x3b4148,-.18,1.1,z,.2,2.5,.18,{m:.4})}
 B(carriage,0x3b4148,-.18,2.4,0,.22,.2,3.2,{m:.4})
 for(const z of [-1.45,1.45])for(const y of [.2,2.2])wheel(carriage,rubber,-.3,y,z,.12,.08,'x')
 const ropes=[-.75,.75].map(z=>{const r=new T.Mesh(cyl8,M(0x2a2c2f,.5,.6,null));r.scale.set(.018,1,.018);r.position.z=z;world.add(r);return r})
 let carriageY=lowY

 // ---- Cars: an enclosed back carrying the wheel sets and brake fins, side
 // panels, a roof over the shoulders, four seats with harnesses, and floor
 // wheels under the centreline for the lower track.
 // Side panel: tall at the back, stepping down to the footrest, with the
 // rounded window opening of the Intamin car.
 const sideShape=new T.Shape([[0,-.05],[CAR_D,-.05],[CAR_D,.3],[1.25,.75],[.95,1.3],[.55,2.05],[.2,CAR_H],[-.32,CAR_H],[-.32,-.05]].map(([x,y])=>new T.Vector2(x,y)))
 {const h=new T.Path();const x0=.04,x1=.5,y0=1.02,y1=1.92,r=.2
  h.moveTo(x0+r,y0);h.lineTo(x1-r,y0);h.quadraticCurveTo(x1,y0,x1+.02,y0+r);h.lineTo(x1-.05,y1-.3);h.quadraticCurveTo(x1-.12,y1,x1-.38,y1);h.lineTo(x0+r,y1);h.quadraticCurveTo(x0,y1,x0,y1-r);h.lineTo(x0,y0+r);h.quadraticCurveTo(x0,y0,x0+r,y0)
  sideShape.holes.push(h)}
 const sideGeo=new T.ExtrudeGeometry(sideShape,{depth:.05,bevelEnabled:true,bevelThickness:.012,bevelSize:.018,bevelSegments:2}).translate(0,0,-.025)
 // Bare aluminium with rivet lines at the panel seams.
 const rivets=canvasTex(256,512,(g,w,h)=>{
  g.fillStyle='#d2d5d7';g.fillRect(0,0,w,h)
  let n=11;for(let i=0;i<2600;i++){n=(n*16807)%2147483647;const x=n%w;n=(n*16807)%2147483647;const v=196+(n%30);g.fillStyle='rgba('+v+','+v+','+(v+3)+',.55)';g.fillRect(x,n%h,1,18)}
  g.fillStyle='#9a9fa3';for(const y of [4,170,340,508])g.fillRect(0,y-2,w,3);for(const x of [3,253])g.fillRect(x-2,0,3,h)
  g.fillStyle='#7d8286';for(const y of [12,162,178,332,348,500])for(let x=10;x<w;x+=16){g.beginPath();g.arc(x,y,2.4,0,7);g.fill()}
  for(const x of [11,245])for(let y=10;y<h;y+=16){g.beginPath();g.arc(x,y,2.4,0,7);g.fill()}
 })
 const silver=new T.MeshStandardMaterial({color:silverC,map:rivets,roughness:.38,metalness:.75})
 const harnessGeo=(()=>{
  const parts=[]
  for(const x of [-.208,.208]){
   const path=new T.CatmullRomCurve3([[x,0,0],[x,.024,.235],[x,-.08,.365],[x,-.35,.427],[x*.8,-.595,.46],[x*.43,-.625,.474]].map(v=>V(...v)))
   parts.push(new T.TubeGeometry(path,16,.07,10,false))
  }
  return parts
 })()
 const carLogo=logoTex(1024,440,[['DEMON',-60,-70,1],['DROP',120,95,1.05]],170)
 const plateTex=n=>canvasTex(128,128,(g,w,h)=>{g.fillStyle='#f2f0ea';g.fillRect(0,0,w,h);g.fillStyle='#8a5a32';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillStyle='#5a3a20';for(const x of [10,w-10])for(const y of [7,h-7]){g.beginPath();g.arc(x,y,4,0,7);g.fill()}g.fillStyle='#111';g.font='italic bold 84px "Comic Sans MS", "Segoe Print", cursive';g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,h/2+4)})
 const lensTex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#dcd8cf';g.fillRect(0,0,w,h);g.strokeStyle='#8b877f';g.lineWidth=2;for(let r=4;r<32;r+=5){g.beginPath();g.arc(32,32,r,0,7);g.stroke()}})
 const lensMat=new T.MeshStandardMaterial({map:lensTex,roughness:.35,metalness:.2})
 const shellGeo=new T.CylinderGeometry(.3,.3,1.28,16,1,true,-pi/2.4,pi/1.2).rotateY(pi)
 function makeCar(id){
  const car=new T.Group(),body=new T.Group();car.add(body)
  const paintMat=M(carC,.42,.3),dark=M(carDark,.6,.3)
  // Back: the aluminium box that carries the main wheels, wider than the
  // side panels so its edges stand proud as pillars.
  B(body,silver,-.16,CAR_H/2,0,.32,CAR_H,3.62)
  B(body,paintMat,.005,1.55,0,.02,1.7,3.26,{shadow:false})
  for(const z of [-1.45,1.45])for(const y of [.32,CAR_H-.32]){
   B(body,0x3b4148,-.36,y,z,.22,.36,.34,{m:.5})
   wheel(body,rubber,-.24,y,z,.13,.1,'z')
   wheel(body,rubber,-.45,y,z+(z>0?.21:-.21),.1,.08,'x')
   wheel(body,rubber,-.74,y,z,.08,.08,'z')
  }
  // Brake fins behind the back.
  for(const z of [-.45,.45])B(body,0xc3c8cc,-.47,CAR_H/2,z,.3,CAR_H-.4,.03,{r:.3,m:.8,prof:metal})
  // Grated floor, the angled grating footrest, side panels and the roof.
  B(body,grate,CAR_D/2-.1,.0,0,CAR_D-.2,.05,3.25)
  B(body,dark,CAR_D/2,-.06,0,CAR_D,.04,3.3)
  {const f=B(body,grate,CAR_D-.16,.17,0,.36,.04,3.2);f.rotation.z=.75}
  B(body,silver,CAR_D-.02,.12,0,.05,.3,3.32)
  for(const z of [-W,W]){const sd=new T.Mesh(sideGeo,paintMat);sd.position.z=z;sd.castShadow=true;body.add(sd)
   const lg=decal(carLogo,1.2,.52);lg.position.set(.72,.43,z+(z>0?.046:-.046));if(z<0)lg.rotation.y=pi;lg.userData.keep=true;body.add(lg)}
  B(body,silver,.24,CAR_H-.04,0,1.12,.08,3.4)
  B(body,silver,.8,CAR_H-.13,0,.04,.2,3.4)
  // Back pillars: hand-numbered plate in a rusty bracket and the round lens above it.
  const plate=new T.MeshStandardMaterial({map:plateTex(String(id+1)),roughness:.6})
  for(const z of [-1.81,1.81]){
   const pl=new T.Mesh(new T.PlaneGeometry(.28,.28),plate);pl.position.set(-.16,1.92,z+(z>0?.002:-.002));if(z<0)pl.rotation.y=pi;pl.userData.keep=true;body.add(pl)
   const ln=new T.Mesh(new T.CylinderGeometry(.12,.12,.06,20),[M(0x9a9fa3,.4,.7,metal),lensMat,lensMat]);ln.rotation.x=pi/2;ln.position.set(-.16,2.24,z+(z>0?.03:-.03));ln.userData.keep=true;body.add(ln)
  }
  // Floor wheels: two trucks on the centreline.
  for(const x of [.35,1.35]){B(body,0x3b4148,x,-.14,0,.36,.12,.3,{m:.5});wheel(body,rubber,x,-.2,.0,.12,.12,'z')}
  const seats=[]
  for(let i=0;i<SEATS;i++){
   const s=new T.Group();s.position.set(seatX,0,seatZ(i));s.rotation.y=pi/2;body.add(s)
   const shell=new T.Mesh(shellGeo,M(blackC,.62,.1));shell.position.set(0,1.2,.22);s.add(shell)
   B(s,blackC,0,1.22,0,.58,1.3,.08,{r:.7,m:.1})
   B(s,0x101820,0,.78,.27,.56,.12,.52,{r:.75,m:0})
   B(s,0x101820,0,1.72,.16,.38,.34,.14,{r:.75,m:0})
   B(s,0x3b4148,0,.42,.62,.56,.05,.3,{m:.4})
   const arm=new T.Group();arm.position.set(0,1.69,.105);s.add(arm)
   for(const g of harnessGeo){const m=new T.Mesh(g,M(0x1b1c1f,.45,.15));m.castShadow=true;arm.add(m)}
   B(arm,0x1b1c1f,0,-.624,.476,.34,.15,.15)
   B(arm,yellow,0,-.56,.52,.12,.06,.04,{shadow:false})
   const fig=new Person(lookFor(id*4+i));fig.root.position.z=.29;s.add(fig.root);fig.mesh.visible=false
   seats.push({group:s,arm,fig})
  }
  world.add(car)
  return {car,seats}
 }
 const cars=[]
 const ensureCars=n=>{while(cars.length<n)cars.push(makeCar(cars.length))}

 // ---- People off the ride: the queue, guests walking to and from seats, crew.
 const pool=[],used=new Set()
 function person(key,variant){
  let f=pool.find(x=>x.key===key)
  if(!f){f=pool.find(x=>!used.has(x)&&x.free);if(!f){f={fig:new Person(variant)};world.add(f.fig.root);pool.push(f)}f.key=key;f.free=false}
  used.add(f);f.fig.setVariant(variant);f.fig.root.visible=true
  return f.fig
 }
 const crewFig=new Person(crewVariant('crew'));world.add(crewFig.root)
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Weather.
 const streaks=new Float32Array(2400*6)
 for(let i=0;i<streaks.length;i+=6){const x=60*Math.sin(137.26*i),y=(i*.179)%70,z=55*Math.cos(12.397*i);streaks.set([x,y,z,x+.038,y-.21,z+.016],i)}
 const drops=new T.BufferGeometry();drops.setAttribute('position',new T.BufferAttribute(streaks,3))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd7edf9,transparent:true,opacity:.36,depthWrite:false}))
 rain.frustumCulled=false;rain.visible=false;scene.add(rain)

 // ---- Camera.
 const look={yaw:0,pitch:0,dist:1}
 let mode='post',rideCar=null,width=0,height=0,last=performance.now(),attX=front(0)+2.05,lastCam=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height)return
  width=w;height=h
  const ratio=Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 function camera(s,role){
  if(mode==='free'&&api.free){
   // Debug camera: [x,y,z, target x,y,z, fov].
   const f=api.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]
  }else if(mode==='tower'){
   const a=-1.05+look.yaw,r=66*look.dist
   cam.position.set(20+Math.cos(a)*r,9+r*.28+look.pitch*30,Math.sin(a)*r)
   cam.lookAt(18,12,0);cam.fov=45
  }else if(mode==='ride'){
   // From the outside seat of the car furthest along its ride.
   const order=['drop','top','lift']
   const c=order.map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)||s.waiting[0]||s.stationCars.find(Boolean)||s.cars[0]
   rideCar=c
   const cp=carPose(c)
   const local=V(seatX+.3,1.62,seatZ(0)-.05).applyAxisAngle(V(0,0,1),cp.tilt)
   cam.position.set(cp.x+local.x,cp.y+local.y,local.z)
   const fwd=V(1,-.12+look.pitch,-look.yaw).normalize().applyAxisAngle(V(0,0,1),cp.tilt)
   cam.lookAt(cam.position.clone().add(fwd));cam.fov=68
  }else{
   // The operator looks down the station toward the tower, at the riders'
   // faces. The attendant stands in front of the car being checked.
   const op=role==='operator'
   let eye
   if(op)eye=V(spots.console[0],standY+1.62,spots.console[1])
   else{
    const k=s.crew.slot>=0&&s.stationCars[s.crew.slot]?s.crew.slot:Math.max(0,[0,1,2].findIndex(k=>s.stationCars[k]?.seats.some(x=>x.p&&!x.p.rode)))
    attX=lerp(attX,front(k)+2.05,Math.min(1,(performance.now()-lastCam)/400))
    eye=V(attX,deckTop+1.66,-1.25)
   }
   lastCam=performance.now()
   cam.position.copy(eye)
   const yaw=(op?-1.88:-1.22)+look.yaw,pitch=(op?-.12:-.2)+look.pitch
   cam.lookAt(eye.x+Math.sin(yaw)*Math.cos(pitch),eye.y+Math.sin(pitch),eye.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=cam.aspect<1?78:60
  }
  cam.updateProjectionMatrix()
 }

 // Where a guest walks between the load area and a seat, and out the exit.
 function walkTo(k,i,u,out){
  const gx=gateX(k),fx=front(k)+.45,z=seatZ(i)
  const pts=out?[[fx,z],[gx,fenceZ-.4],[gx,fenceZ+.6],[gx+1.5,spots.exitWalk],[30,spots.exitWalk]]
   :[[...spots.queueHead],[gx,-3.3],[gx,-fenceZ+.4],[fx,z]]
  const lens=pts.slice(1).map((p,j)=>Math.hypot(p[0]-pts[j][0],p[1]-pts[j][1])),total=lens.reduce((a,b)=>a+b,0)
  let d=u*total,j=0
  while(j<lens.length-1&&d>lens[j]){d-=lens[j];j++}
  const a=pts[j],b=pts[j+1],t=Math.min(1,d/lens[j])
  return {x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),heading:Math.atan2(b[0]-a[0],b[1]-a[1])}
 }

 // ---- Draw a frame from the simulation state.
 let swingAngle=0
 function draw(s,role){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time,dt=Math.min(.1,ms/1000)
  ensureCars(s.cars.length)
  // Sun, sky and weather.
  const day=s.daylight??1,storm=!!s.weatherHold||s.weather==='rain'||s.weather==='storm'&&!!s.storm&&t>s.storm.strikes[0]-200
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  sun.intensity=3.4*day*(storm?.25:1);fill.intensity=.18+.25*day
  scene.fog.density=storm?.006:.0028
  rain.visible=storm&&(s.weather==='rain'||!!s.weatherHold);rain.position.copy(cam.position)
  if(rain.visible){const a=drops.attributes.position;for(let i=1;i<a.array.length;i+=3)a.array[i]=((a.array[i]-ms*.022)%70+70)%70;a.needsUpdate=true}
  const since=t-(s.flashAt??-99);flash.intensity=since<.35?6e4*(1-since/.35):0
  beacon.material.emissiveIntensity=(t%1.6<.5?3:0)*(day<.7||storm?1:.35)
  for(const l of lightStrips)l.material.emissiveIntensity=day<.65?1.6:0
  followShadow(sun,mode==='tower'?V(18,8,0):V(cam.position.x,4,cam.position.z),mode==='tower'?50:34)
  sway(t)
  // Cars.
  s.cars.forEach((c,k)=>{
   const v=cars[k],cp=carPose(c)
   v.car.position.set(cp.x,cp.y,0);v.car.rotation.z=cp.tilt
   const atStation=c.mode==='held'&&c.sec==='track'
   c.seats.forEach((x,i)=>{
    const seat=v.seats[i]
    seat.arm.rotation.x=(x.bar-1)*1.34
    seat.arm.visible=!(mode==='ride'&&c===rideCar&&i===0)
    // In the Ride view you are the guest in seat 1 of the car you follow.
    const show=!!x.p&&(!atStation||x.p.rode?x.leave<.32:x.sit>.72)&&!(mode==='ride'&&c===rideCar&&i===0)
    seat.fig.mesh.visible=show;seat.fig.root.visible=show
    if(!show)return
    const w=atStation?(x.leave>0?smooth(x.leave/.32):x.p.rode?0:1-smooth((x.sit-.72)/.28)):0
    const g=c.sec==='drop'&&c.d<fall?0:1
    poseRider(seat.fig,{walk:w,ticket:x.p.id,p:x.p,t,bar:x.bar,slot:{bar:x.bar,reach:0,thread:0,belt:1},g,lean:0,look:c.sec==='top'?-.35:0,
     prop:x.p.item&&!x.p.stored&&atStation?x.p.item:null,hidden:false,moving:false})
   })
  })
  // Lift carriage follows the car in the lift, waits at the top while the car
  // moves out, then lowers empty.
  const lifted=s.cars.find(c=>c.sec==='lift'),atTop=s.cars.find(c=>c.sec==='top'&&c.d<.1)
  if(lifted)carriageY=lowY+lifted.d
  else if(atTop)carriageY=top
  else carriageY=Math.max(lowY,carriageY-4.5*dt)
  carriage.position.set(liftX,carriageY,0)
  for(const r of ropes){const y0=carriageY+2.5,y1=deckY-.55;r.scale.y=Math.max(.01,y1-y0);r.position.set(liftRailX+.25-.42,(y0+y1)/2,r.position.z)}
  // The end section swings with the car on it, and back when the car has rolled off.
  const sw=s.cars.find(c=>c.sec==='right')
  const want=sw?(sw.d<.3?-pi/4*smooth(sw.d/.3):sw.d<.6?-pi/4:-pi/4*(1-smooth((sw.d-.6)/.2))):0
  swingAngle+=(want-swingAngle)*Math.min(1,dt*12)
  swing.rotation.z=swingAngle
  // Queue.
  used.clear()
  const line=s.line,all=[...line.people.map(p=>[p,line.path.at(p.d)]),...line.fast.map(p=>[p,line.fastSpot(p.d)])]
  for(const [p,at] of all){
   if(Math.hypot(at.x-cam.position.x,at.z-cam.position.z)>75)continue
   const fig=person('q'+p.id,lookFor(p.id,p))
   fig.root.position.set(at.x,0,at.z);fig.root.rotation.y=at.heading
   fig.hold(null)
   if(p.v>.15)walkPose(fig,(p.walk=(p.walk||0)+ms*.001*p.v*5.4),Math.min(1,p.v/1.2))
   else standPose(fig,t,p.id)
  }
  // Guests walking from the load area to a seat, and from a seat to the exit.
  s.stationCars.forEach((c,k)=>{
   if(!c)return
   c.seats.forEach((x,i)=>{
    if(!x.p)return
    let at,u,moving
    if(!x.p.rode&&x.sit<.72){
     if(s.marker?.p===x.p){at={x:12.25,z:-3.25,heading:-pi/2};moving=false}
     else{u=x.sit/.72;at=walkTo(k,i,u,false);moving=u>0&&u<1}
    }else if(x.p.rode&&x.leave>.32){u=(x.leave-.32)/.68;at=walkTo(k,i,u,true);moving=u<1}
    else return
    const fig=person('w'+x.p.id,lookFor(x.p.id,x.p))
    const onDeck=Math.abs(at.z)<fenceZ+.05&&at.x>deckX0&&at.x<deckX1
    fig.root.position.set(at.x,onDeck?deckTop:0,at.z)
    fig.root.rotation.y=at.heading
    fig.hold(x.p.item&&!x.p.stored?x.p.item:null)
    if(moving)walkPose(fig,(u||0)*9*5.4,.8)
    else standPose(fig,t,x.p.id,{look:-.3})
   })
  })
  for(const f of pool)if(!used.has(f)){f.fig.root.visible=false;f.free=true;f.key=null}
  // Crew: the attendant on the platform, the operator at the console.
  const crew=s.crew,checking=crew.seat>=0&&crew.slot>=0&&s.stationCars[crew.slot]
  const cx=checking?front(crew.slot)+.42:front(1)+1.6,cz=checking?seatZ(crew.seat):-2.2
  crewFig.root.visible=role!=='attendant'||mode!=='post'
  crewFig.root.position.set(cx,deckTop,cz);crewFig.root.rotation.y=checking?-pi/2:pi/2+.5
  const sig=t-s.signalAt<2.4?s.signal:''
  crewPose(crewFig,{x:cx,z:cz,angle:0,reach:checking?.8:0,signal:sig==='fist'?'lock':sig==='clear'?'clear':sig==='stop'?'stop':'',signalT:t-s.signalAt,seat:-1},t)
  opFig.root.visible=role!=='operator'||mode!=='post'
  opFig.root.position.set(spots.console[0]+.1,standY,spots.console[1]);opFig.root.rotation.y=-pi/2-.3
  crewPose(opFig,{reach:t-s.commandAt<.6?.7:.25,seat:-1},t)
  // Gates swing in onto the platform when unlocked; console lamps.
  for(const {g,kind} of gates){const open=kind==='entry'?s.entry:s.exit;g.rotation.y=lerp(g.rotation.y,open?(kind==='entry'?-1.25:1.25):0,Math.min(1,dt*6))}
  const lit=s.lampStates||[]
  const blink=t%1<.5
  lamps.forEach(l=>{const k=l.userData.k,on=k===0||k===1||k===6?lit[k]&&blink:lit[k];l.material.emissive.setHex(on?lampColor[k]:0);l.material.emissiveIntensity=on?2.2:0})
  camera(s,role)
  post.render(ms,now/1000)
 }
 const api={
  draw,renderer,scene,cam,free:null,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  drag(dx,dy){look.yaw-=dx*.004;look.pitch=Math.max(-.9,Math.min(.9,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.3,Math.min(2.2,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode}
 }
 return api
}
