import {wardrobe} from '../../engine/appearance.js'
import {locate,nextTicket} from './passenger.js'
import {seatedAt,standingAt,markerSpot} from './platform.js'
// Demon Drop in three.js: an Intamin first-generation Freefall. A braced steel
// tower holds the lift inside and the vertical drop track on its front face;
// the drop track bends through a 33 ft curve into an elevated runout lined with
// fin brakes; end drive tyres and an inclined transfer bring each car down
// to the lower track, which runs back under the runout to a three-car station
// and on into the foot of the tower. The sequence and the main dimensions follow
// published descriptions; member sizes, bracing pattern, colours and the
// station details are a reconstruction (see REALISM.md).
import * as T from 'three'
import {brakeRun,fin} from './brakes.js'
import {guides} from './motion.js'
import {structure} from './structure.js'
import {surrounds} from './surrounds.js'
import {cabinKit,cabinHarness,riderBody} from './cabin.js'
import {logo} from './artwork.js'
import {createDesk,panelView} from './desk.js'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,preloadPeopleTextures,walkPose,standPose,crewPose,lookFor,crewVariant} from '../../engine/people.js'
import {poseRider} from '../../engine/rider-pose.js'
import {geo,carPose,seatZ,zonePoint,station as plan,sideSeats} from './sim.js'
import {operator,setLamp,setPressed} from '../../engine/ab800t.js'
import {path as queuePath} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const lerp=(a,b,t)=>a+(b-a)*t
export {seatZ}
// Car frame: origin at the back of the floor on the centreline, +x the way the
// riders face, +y up. The main wheels ride rails RAIL metres behind the back.
const seatX=.36,RAIL=guides.offset,W=1.66,CAR_D=geo.carDepth,CAR_H=2.42
const {slots,lowY,runY,liftX,dropX,R,fall,top,runEnd,rampFoot,brakeFrom,stopAt,overrun,tiltTop,tiltLength,tiltAngle}=geo
const runStart=geo.runStart,Cx=dropX+R,Cy=runY+R
const front=k=>slots[k]+CAR_D
// Station layout, world metres.
const fenceZ=plan.fence,pit=plan.pit,deckX0=slots[0]-1.5,deckX1=front(2)+3.2
// Everything outside the load-side fence (queue, marker) sits this much
// further out than in the first, narrow station.
const qz=fenceZ-2.9+1.6
// Height of the ground a guest stands on: the platform slab runs 0.4 m past
// each fence, with a step down outside every gate.
const groundY=(x,z)=>x<deckX0||x>deckX1?0:Math.abs(z)<fenceZ+.42?lowY-.06:Math.abs(z)<fenceZ+.82?(lowY-.06)/2:0
// Guests cross the car's floor in front of the seats (the cabin is open at
// both sides): they walk this far from the car's back, level with the gates.
const aisleX=plan.aisle,gateX=k=>slots[k]+aisleX
// The operator booth: in the back corner of the load-side platform, turned to
// face the track. Floor centre and the turn (local +x towards the track).
const boothAt=[deckX1-1.1,-(fenceZ-1.3)],boothYaw=-pi/2
export const spots={queueHead:[12.6,-4.2-qz],console:[boothAt[0]+.15*Math.cos(boothYaw),boothAt[1]-.15*Math.sin(boothYaw)],exitWalk:fenceZ+2.05}
// Tower frame: rear and front column lines, side faces.
const TX0=-2.2,TX1=.68,TZ=2.4,deckY=top+3.05
const levels=[.45,3.6,6.8,10,13.2,16.4,19.6,22.8,26,29.2,32.15,deckY]

export function view(canvas){
 preloadPeopleTextures()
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
 const outfit=wardrobe(cam,post)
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
 // Turquoise steel, sampled from 2023-24 park videos and toned down for
 // their oversaturation.
 const towerC=0x1aa6aa,trackC=0x2e3133,galv=0x9aa3a7,yellow=0xf0c22e,concreteC=0xbab5ab,brakeC=0x737b82,rubber=0x18191b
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
 surrounds(world,{B,beam,slab,flora,concrete})
 for(let i=0;i<30;i++){const a=i*2.39,r=62+(i*37)%46;flora.tree(Math.cos(a)*r+22,0,Math.sin(a)*r,8+(i*13)%7,i%5)}
 for(let i=0;i<8;i++)flora.bush(27+i*4.2,.4,8.4,1.6,.7,1.1)
 for(let i=0;i<6;i++)flora.bush(-6,.4,-12+i*4,1.4,.7,1.2)
 for(let i=0;i<96;i++){const t=i/96*pi*2;flora.crown(Math.cos(t)*180+20,-14,Math.sin(t)*180,34,30,30,260,14,[.62,.8,.52])}
 const sway=flora.build(world)

 // ---- The tower.
 const tower=new T.Group();world.add(tower)
 const H=deckY
 const {crown,flange,nut,handrail}=structure({B,beam,wheel,M,towerC,trackC,galv,metal,concrete,canvasTex})
 const {grate}=crown(tower,{x0:TX0,x1:TX1,z0:TZ,deckY,H,levels,top,dropX,liftX})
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
 // Lift guide rails inside the rear of the tower, on brackets to the rear face.
 // Cradle runs behind the rear roller envelope, leaving the base open.
 const liftRailX=liftX-1.08
 for(const z of [-1.45,1.45]){
  B(tower,galv,liftRailX,(lowY+top+.6)/2,z,.22,top+.6-lowY,.28,{r:.35,m:.6,prof:metal})
  for(const y of levels.slice(0,-1))beam(tower,towerC,[TX0,y,Math.sign(z)*TZ],[liftRailX,y,z],.16,.16)
 }
 // Vertical drop track outside the front face: twin box rails, ties and brackets.
 const dropRailX=dropX-RAIL
 // The incoming cabin needs an open throat at the summit. The movable
 // entry guides are illustrative. Their actual mechanism is undocumented.
 const entryGuides=[]
 const throat=top-.19
 for(const z of [-1.45,1.45]){
  const direction=Math.sign(z),insert=new T.Group()
  insert.userData.keep=true;tower.add(insert)
  entryGuides.push({insert,direction})
  for(const [parent,base,end] of [[tower,Cy,throat],[insert,throat,top+2.38]]){
   B(parent,trackC,dropRailX,(base+end)/2,z,.196,end-base,.304)
   for(const a of [-1,1])B(parent,0x83817c,dropRailX+a*.113,(base+end)/2,z,.033,end-base,.32,{r:.32,m:.69,prof:metal})
  }
  for(let y=Cy+.52;y<throat-.05;y+=1.47){
   B(tower,trackC,dropRailX,y,z-direction*.239,.247,.086,.19)
   for(const f of [-1,1])nut(tower,dropRailX+f*.071,y,z-direction*.341,.021)
  }
  for(const y of levels)if(y>Cy&&y<throat)beam(tower,towerC,[TX1,y,z],[dropRailX-.13,y,z],.16,.18)
  // Carry the traverse above the roof so its beams don't cut across
  // the descending guides or the returning cradle.
  const side=direction*1.65
  beam(tower,galv,[liftX-.26,top+2.81,side],[dropX+.3,top+2.81,side],.14,.17,{r:.35,m:.6,prof:metal})
  B(insert,galv,dropRailX,top+2.56,z,.14,.37,.14)
  B(tower,trackC,dropRailX,top+2.81,direction*1.81,.21,.15,1.04)
 }
 B(tower,0x3a3f46,dropX-.2,top+2.7,0,.7,.4,1.1)
 B(tower,yellow,dropX-.2,top+2.48,0,.5,.12,.5)
 const deck=new T.Group();tower.add(deck)
 B(deck,grate,(TX0+TX1)/2+.35,deckY+.06,0,TX1-TX0+2.4,.06,TZ*2+1.6)
 const rx0=TX0-.85,rx1=TX1+1.55,rz=TZ+.8,hx=(TX0+TX1)/2
 for(const d of [-1,1]){
  handrail(deck,rx0,deckY,d*rz,rx1,deckY,d*rz)
  const x=d>0?rx1:rx0
  handrail(deck,x,deckY,-rz,x,deckY,rz)
  B(deck,towerC,x,deckY-.11,0,.16,.21,rz*2)
  B(deck,towerC,(rx0+rx1)/2,deckY-.11,d*rz,rx1-rx0,.21,.15)
 }
 // Aircraft warning beacon on a short mast.
 beam(tower,galv,[hx+.6,39.6,-.6],[hx+.6,39.8,-.6],.07,.07,{round:true,prof:metal})
 const beacon=new T.Mesh(new T.SphereGeometry(.16,16,10),new T.MeshStandardMaterial({color:0x661010,emissive:0xff1a10,emissiveIntensity:0}));beacon.position.set(hx+.6,39.92,-.6);beacon.userData.keep=true;tower.add(beacon)

 // Wind sensor on its own mast above the crown: a three-cup anemometer and a
 // vane. The PLC's wind reading (and the high-wind hold) comes from here.
 const anemo=new T.Group();anemo.position.set(hx-.6,39.71,.6);anemo.userData.keep=true;tower.add(anemo)
 beam(anemo,galv,[0,0,0],[0,1.45,0],.035,.035,{round:true,prof:metal})
 B(anemo,0xd8dcdc,0,1.5,0,.07,.12,.07)
 const cups=new T.Group();cups.position.y=1.6;anemo.add(cups)
 for(let i=0;i<3;i++){const a=i*2*pi/3,arm=B(cups,0xd8dcdc,Math.cos(a)*.11,0,Math.sin(a)*.11,.22,.012,.012);arm.rotation.y=-a
  const cup=new T.Mesh(new T.SphereGeometry(.045,12,8,0,2*pi,0,pi/2),new T.MeshStandardMaterial({color:0xeef0ee,roughness:.4,side:T.DoubleSide}))
  cup.position.set(Math.cos(a)*.22,0,Math.sin(a)*.22);cup.rotation.set(0,-a,pi/2);cups.add(cup)}
 const vane=new T.Group();vane.position.set(0,1.35,0);anemo.add(vane)
 B(vane,0xd8dcdc,.12,0,0,.32,.012,.012);B(vane,0xd8dcdc,.28,0,0,.12,.09,.006);B(vane,0x30343a,-.06,0,0,.06,.03,.03)
 // Lightning protection: air terminals on the crown corners, a bare copper
 // down conductor on one column to an earth rod at the footing.
 const crownL=TX1-TX0+1.42,crownW=2*TZ+.47,cmx=(TX0+TX1)/2
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const x=cmx+sx*(crownL/2-.12),z=sz*(crownW/2-.12)
  beam(tower,0xb87333,[x,39.71,z],[x,40.55,z],.012,.012,{round:true,shadow:false})
  B(tower,0x6d7275,x,39.73,z,.08,.04,.08)
 }
 beam(tower,0xb87333,[TX1+.16,.06,TZ+.16],[TX1+.16,39.71,TZ+.16],.009,.009,{round:true,shadow:false})
 B(tower,0x6d7275,TX1+.16,.08,TZ+.16,.18,.16,.18)
 // Power and control conduit up the opposite column, clamped every 1.5 m,
 // with a pull box at each landing level.
 for(const [dz,r] of [[0,.032],[.09,.024]])beam(tower,0x8c9396,[TX1+.2,.5,-TZ-.16-dz],[TX1+.2,deckY-.3,-TZ-.16-dz],r,r,{round:true,prof:metal,shadow:false})
 for(let y=1.2;y<deckY-.4;y+=1.5)B(tower,0x5d6468,TX1+.2,y,-TZ-.2,.09,.04,.2)
 for(const y of levels.slice(1,-1))B(tower,0x7d8589,TX1+.24,y-.45,-TZ-.22,.16,.3,.24,{r:.4,m:.5})
 B(tower,0x6a7276,TX1+.6,.75,-TZ-.6,.6,1.5,.4,{r:.4,m:.4})
 // The returning runs sit behind the tower, outside the lift envelope.
 const sheaves=[],drives=[],hoistX=liftX-1.16
 function pulley(parent,x,y,z,r,w,color){
  const g=new T.Group();g.position.set(x,y,z);g.userData.keep=true;parent.add(g)
  wheel(g,color,0,0,0,r,w)
  B(g,galv,0,0,0,.05,r*1.74,w+.009,{m:.55})
  wheel(g,trackC,0,0,0,r*.3,w+.03)
  return g
 }
 for(const z of [-.75,.75]){
  sheaves.push(pulley(tower,hoistX,deckY-.42,z,.42,.12,0x575e61))
  for(const d of [-1,1])B(tower,towerC,hoistX,deckY-.18,z+d*.13,.14,.58,.07)
  B(tower,trackC,hoistX-.42,deckY/2,z-.24,.09,deckY,.09)
 }
 const latch=new T.Group();latch.userData.keep=true;tower.add(latch)
 latch.position.set(dropX-.16,top+2.63,0)
 B(latch,trackC,.26,-.09,0,.62,.106,.21)
 B(latch,yellow,.55,-.19,0,.108,.2,.21)
 wheel(latch,galv,0,0,0,.112,.32)
 const shuttle=new T.Group();shuttle.userData.keep=true;tower.add(shuttle)
 B(shuttle,trackC,0,0,0,.22,.13,3.21)
 for(const sign of [-1,1]){
  B(shuttle,galv,.06,-.12,sign*1.54,.16,.22,.092)
  wheel(shuttle,trackC,.08,0,sign*1.65,.11,.12)
 }
 // Chain-link fence around the foot of the tower.
 const mesh=new T.MeshStandardMaterial({map:canvasTex(64,64,(g,w,h)=>{g.strokeStyle='#c4cacd';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke()}),transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6,metalness:.5})
 mesh.map.wrapS=mesh.map.wrapT=T.RepeatWrapping
 function chain(x0,z0,x1,z1,h=2){
  const len=Math.hypot(x1-x0,z1-z0),m=mesh.clone();m.map=mesh.map.clone();m.map.needsUpdate=true;m.map.repeat.set(len/.12,h/.12)
  const o=new T.Mesh(new T.PlaneGeometry(len,h),m);o.position.set((x0+x1)/2,h/2,(z0+z1)/2);o.rotation.y=-Math.atan2(z1-z0,x1-x0);o.userData.keep=true;world.add(o)
  for(let i=0;i<=Math.ceil(len/2.4);i++){const u=i/Math.ceil(len/2.4);beam(world,galv,[lerp(x0,x1,u),0,lerp(z0,z1,u)],[lerp(x0,x1,u),h+.05,lerp(z0,z1,u)],.05,.05,{round:true,prof:metal})}
  beam(world,galv,[x0,h,z0],[x1,h,z1],.035,.035,{round:true,prof:metal})
 }
 chain(-4.2,-fenceZ,-4.2,fenceZ);chain(-4.2,-fenceZ,deckX0-.2,-fenceZ);chain(-4.2,fenceZ,deckX0-.2,fenceZ)

 // ---- Curve: box rails on a radius 33 ft bend, ties, a spine girder with
 // lacing, propped by portal frames and struts to the tower.
 const track=new T.Group();world.add(track)
 const curveAt=(a,off)=>[Cx-(R+off)*Math.cos(a),Cy-(R+off)*Math.sin(a)]
 const deepRail=0x167478,N=60
 for(let i=0;i<N;i++){
  const a0=i/N*pi/2,a1=(i+1)/N*pi/2
  const [x0,y0]=curveAt(a0,RAIL),[x1,y1]=curveAt(a1,RAIL)
  for(const z of [-1.45,1.45]){
   beam(track,trackC,[x0,y0,z],[x1,y1,z],.235,.31)
   for(const d of [-.113,.113]){
    const [u,v]=curveAt(a0,RAIL+d),[U,F]=curveAt(a1,RAIL+d)
    beam(track,0x848683,[u,v,z],[U,F,z],.045,.317,{r:.35,m:.68,prof:metal})
   }
   if(i%5===0)for(const sign of [-1,1]){
    B(track,trackC,x0,y0,z+.219*sign,.196,.097,.17).rotation.z=a0
    nut(track,x0,y0,z+.319*sign,.021)
   }
  }
  const [s0,t0]=curveAt(a0,RAIL+.68),[s1,t1]=curveAt(a1,RAIL+.68)
  beam(track,deepRail,[s0,t0,0],[s1,t1,0],.25,.255)
  if(i%5===0){
   beam(track,deepRail,[x0-.18*Math.cos(a0),y0-.18*Math.sin(a0),-1.56],[x0-.18*Math.cos(a0),y0-.18*Math.sin(a0),1.56],.12,.145)
   for(const z of [-1.3,1.3])beam(track,trackC,[x0,y0,z],[s1,t1,z*.15],.07,.07)
  }
 }
 // Struts from the tower to the upper curve, portal frames under the lower curve.
 for(const a of [.18,.42]){
  const [x,y]=curveAt(a,RAIL+.75)
  for(const z of [-TZ,TZ])beam(track,towerC,[TX1,y,z],[x,y,z*.2],.2,.2)
 }
 function portal(x,y,half=x>=deckX0&&x<=deckX1?4.12:3.1){
  for(const z of [-half,half]){
   B(track,concrete,x,.25,z,.9,.5,.9,{shadow:false})
   flange(track,[x,.45,z],[x,y,z],.32,.31)
   B(track,0x486274,x,.53,z,.59,.06,.61)
   for(const m of [-.23,.23])for(const n of [-.22,.22])nut(track,x+m,.576,z+n,.031,'y')
   B(track,towerC,x,y-.385,z,.38,.69,.346)
   for(const n of [-.11,.11])for(const q of [.18,.43,.62])nut(track,x+n,y-q,z+Math.sign(z)*.18,.024)
   beam(track,towerC,[x,y-1.1,z],[x,y-.15,z*.55],.12,.12)
  }
  flange(track,[x,y,-half-.16],[x,y,half+.16],.36,.34,towerC,[1,0,0])
 }
 for(const a of [.72,.98,1.24]){
  const [x,y]=curveAt(a,RAIL+1.05),post=a===1.24?gateX(0)-1.35:x
  portal(post,y)
  const [sx,sy]=curveAt(a,RAIL+.68)
  beam(track,towerC,[post,y,0],[sx,sy,0],.26,.26)
 }
 {const [xa,ya]=curveAt(.72,RAIL+1.05),[xb,yb]=curveAt(.98,RAIL+1.05);for(const z of [-3.1,3.1]){beam(track,towerC,[xa,ya*.45,z],[xb,yb*.45,z],.14,.14);beam(track,towerC,[xa,.6,z],[xb,yb*.45,z],.08,.08)}}

 // ---- Runout: elevated twin rails over the lower track, on portal bents.
 const brakeEnd=tiltTop-tiltLength
 const railY=runY-RAIL
 for(const z of [-1.45,1.45]){
  B(track,trackC,(runStart+brakeEnd)/2,railY,z,brakeEnd-runStart,.215,.32)
  for(const d of [-1,1])B(track,0x888987,(runStart+brakeEnd)/2,railY+d*.116,z,brakeEnd-runStart,.034,.315,{r:.32,m:.67,prof:metal})
  flange(track,[runStart,railY-.46,z],[brakeEnd,railY-.46,z],.39,.32)
  for(let x=runStart+.3;x<brakeEnd;x+=.92){
   B(track,towerC,x,railY-.197,z,.225,.16,.328)
   nut(track,x,railY-.19,z+Math.sign(z)*.179,.025)
  }
 }
 B(track,trackC,(runStart+brakeEnd)/2,railY-.62,0,brakeEnd-runStart,.5,.42)
 for(let x=runStart+.5;x<brakeEnd;x+=1.2){
  beam(track,towerC,[x,railY-.27,-1.58],[x,railY-.27,1.58],.16,.17)
  if(Math.round((x-runStart)/1.2)%2===0)for(const z of [-1.3,1.3])beam(track,trackC,[x,railY-.05,z],[x+1.2,railY-.6,z*.15],.07,.07)
 }
 for(const x of [gateX(1)-1.35,gateX(2)-1.35,23.6,28,32.4,36.8,41.2,43.6])portal(x,railY-.9)
 // Tilt section: the last 6 m of the runout, hinged at its outer end on a
 // torque tube. With a car out on the end tyres its station end drops to a
 // 45 degree incline down to the pre-station track: black box girder and
 // rails on teal trusses, as in the park footage. Parts on it are built in
 // its own frame, origin at the hinge on the rail line, rails along -x.
 const tilt=new T.Group();tilt.position.set(tiltTop,railY,0);tilt.userData.keep=true;track.add(tilt)
 // Fin brakes: caliper pairs either side of each fin, with their air
 // cylinders. The last pairs ride on the tilt section.
 const calipers=[]
 for(const [pair,{x:bx}] of brakeRun(geo).entries())for(const z of [-fin.offset,fin.offset]){
  const on=bx>brakeEnd,p=on?tilt:track,x=on?bx-tiltTop:bx,y0=on?0:railY
  for(const side of [-1,1]){
   const jaw=B(p,brakeC,x,y0+.02,z+side*.11,1.1,.24,.1,{m:.5,prof:metal})
   jaw.userData.keep=true;calipers.push({jaw,z,side,pair})
  }
  B(p,yellow,x,y0-.16,z,1.0,.1,.34)
  beam(p,0x9aa0a6,[x,y0-.12,z+.2],[x,y0-.12,z+.42],.07,.07,{round:true,prof:metal,shadow:false})
 }
 const L=tiltLength
 for(const z of [-1.45,1.45]){
  B(tilt,trackC,-L/2,0,z,L,.215,.32)
  for(const d of [-1,1])B(tilt,0x888987,-L/2,d*.116,z,L,.034,.315,{m:.67,prof:metal})
  flange(tilt,[-L,-.46,z],[0,-.46,z],.39,.32)
  // Teal truss under each rail.
  // They stop short of the foot, which comes down into the track bed.
  beam(tilt,towerC,[-L+1.1,-.75,z*1.05],[-.2,-.75,z*1.05],.12,.12)
  for(let x=-L+1.2;x<0;x+=.9)beam(tilt,towerC,[x,-.2,z],[x+.45,-.75,z*1.05],.07,.07)
 }
 B(tilt,trackC,-(L-1.1)/2,-.62,0,L-1.1,.5,.42)
 for(let x=-L+.35;x<0;x+=1.2)beam(tilt,towerC,[x,-.27,-1.58],[x,-.27,1.58],.16,.17)
 // Cylinder brackets.
 for(const z of [-1.95,1.95])beam(tilt,towerC,[-4.6,-.62,z*.82],[-4.6,-.62,z],.14,.14)
 // Hinge: torque tube on bearing pedestals inside the side catwalks.
 beam(track,0x4a5054,[tiltTop,railY-.32,-2.1],[tiltTop,railY-.32,2.1],.3,.3,{round:true,m:.5,prof:metal})
 for(const z of [-2,2]){
  B(track,towerC,tiltTop,(railY-.32)/2,z,.26,railY-.32,.26)
  B(track,0x3b4148,tiltTop,railY-.32,z,.42,.36,.28,{m:.4})
  B(track,concrete,tiltTop,.2,z,.7,.4,.7,{shadow:false})
 }
 // Seat the free end lands on when the section is up.
 B(track,0x3b4148,brakeEnd-.08,railY-.45,0,.3,.2,3.2,{m:.4})
 // Hydraulic cylinders under the section, one each side.
 const cylBase=[-1,1].map(sg=>V(tiltTop-4.6,.42,sg*1.95))
 const piston=cylBase.flatMap(()=>[0x274258,0xb6c0c8].map(c=>{
  const o=beam(track,c,[0,0,0],[0,1,0],.14,.14,{round:true,m:.68,prof:metal});o.userData.keep=true;return o
 }))
 for(const b of cylBase)B(track,concrete,b.x,.2,b.z,.6,.4,.5)
 // Side catwalks along the end of the runout.
 const railEnd=runEnd+.29
 for(const d of [-1,1]){
  // Catwalk, receiver, pipe clamps and hanging cable loops.
  const y=railY-.36,end=runEnd+overrun+.5
  B(track,grate,(45.7+end)/2,y-.025,d*2.67,end-45.7,.05,.92)
  handrail(track,45.7,y,d*3.1,end,y,d*3.1)
  handrail(track,end,y,d*2.23,end,y,d*3.1)
  for(let x=45.8;x<end;x+=1.15)B(track,towerC,x,y-.14,d*2.67,.13,.18,1.07)
  const tank=railEnd+.8
  wheel(track,0x136c79,tank,y+.54,d*2.85,.206,1.52,'x')
  for(const f of [-1,1]){
   wheel(track,galv,tank+f*.54,y+.54,d*2.85,.214,.044,'x')
   B(track,trackC,tank+f*.54,y+.18,d*2.85,.097,.35,.22)
   wheel(track,towerC,tank+f*.76,y+.54,d*2.85,.174,.089,'x')
   const curve=new T.QuadraticBezierCurve3(V(tank+f*.79,y+.54,d*2.86),V(tank-1,y-1.92,d*3.24),V(tank-1.7,y+.33,d*2.96))
   track.add(new T.Mesh(new T.TubeGeometry(curve,16,.02,6,false),M(rubber)))
  }
  B(track,galv,tank-1.74,y+.47,d*2.94,.47,.57,.18)
  for(const dx of [-.22,.22])B(track,galv,45.86+dx,y/2,d*3.11,.049,y,.047)
  for(let h=.32;h<y;h+=.31)B(track,galv,45.86,h,d*3.11,.48,.033,.034)
 }
 function driveBox(parent,x,localX,y,r,width){
  const rotor=pulley(parent,localX,y,0,r,width,rubber)
  drives.push({rotor,r,x})
  beam(parent,galv,[localX,y,-.27],[localX,y,.32],.045,.045,{round:true,prof:metal})
  for(const side of [-1,1]){
   const z=side*(width*.5+.073)
   B(parent,trackC,localX,y-.16,z,.18,.42,.07)
   wheel(parent,galv,localX,y,z,.081,.09)
  }
  B(parent,0x455765,localX,y-.05,.3,.212,.26,.11)
  B(parent,trackC,localX,y-.38,.054,.44,.094,.61)
 }
 // The drive that takes over from the brakes rides on the tilt section.
 driveBox(tilt,stopAt-.08,stopAt-.08-tiltTop,runY-.45-railY,.24,.19)
 // End of the runout beyond the tilt section: fixed rails and the drive
 // tyres that take the car past the section and push it back, a portal and
 // an end stop.
 const e0=runEnd+.32,e1=runEnd+overrun+.5
 for(const z of [-1.45,1.45]){B(track,trackC,(e0+e1)/2,railY,z,e1-e0,.215,.32);B(track,0x888987,(e0+e1)/2,railY+.116,z,e1-e0,.034,.315,{m:.67,prof:metal})}
 B(track,trackC,(e0+e1)/2,railY-.62,0,e1-e0,.5,.42)
 for(let x=e0+.3;x<e1;x+=.75)driveBox(track,x,x,runY-.51,.3,.24)
 for(const x of [e0+.5,e1-.2]){
  for(const z of [-2.4,2.4]){B(track,towerC,x,(railY-.3)/2,z,.32,railY-.3,.32);B(track,concrete,x,.25,z,.85,.5,.85,{shadow:false})}
  B(track,towerC,x,railY-.36,0,.36,.36,5.1)
 }
 B(track,yellow,e1+.12,railY+.45,0,.24,.6,3.0)
 B(track,0x17191b,e1+.25,railY+.45,0,.05,.6,3.0)

 // ---- Lower track: a full-width steel track bed from the tilt section landing,
 // through the station and into the tower. Crossties on a concrete bed carry
 // two longitudinal stringers under the car floor and the centre running rail
 // for the floor wheels, with drive tyre units between the ties.
 const lowEnd=rampFoot+2.1,lowRailY=lowY-.36,tx0=liftX-.6,tl=lowEnd-tx0,tcx=tx0+tl/2
 const black=0x26292b
 // Gravel bed, teal crossbeams on base plates, two black stringers under the
 // car floor and a black centre box girder with the galvanised running plate
 // for the floor wheels.
 const gravel=new T.MeshStandardMaterial({color:0x6e6b65,map:speckle,roughness:1})
 B(track,gravel,tcx,.015,0,tl,.03,3.6,{shadow:false})
 for(let x=tx0+.3;x<lowEnd;x+=1.15){
  for(const side of [-1,1])B(track,towerC,x,.075,side*.695,.16,.11,1.11,{shadow:false})
  for(const z of [-1.15,1.15])B(track,0x4a5054,x,.035,z,.3,.02,.3,{m:.4,shadow:false})
 }
 for(const z of [-.95,.95])B(track,black,tcx,.17,z,tl,.08,.12,{m:.35,shadow:false})
 B(track,black,tcx,-.02,0,tl,.14,.26,{m:.35,shadow:false})
 B(track,galv,tcx,lowY-.188-.117-.01,0,tl,.02,.17,{m:.6,prof:metal})
 for(let x=liftX+.4;x<lowEnd;x+=2.3){
  drives.push({rotor:pulley(track,x,lowRailY+.078,.3,.22,.18,rubber),r:.22,x,low:true})
  B(track,0x3b4148,x,lowRailY-.02,.3,.42,.24,.24)
  B(track,0x2c3136,x,lowRailY+.02,.56,.3,.3,.22)
 }

 // ---- Station: deck with a slot for the guide rail, three load positions,
 // fences with an entry gate and an exit gate at each car, covered walkways.
 const station=new T.Group();world.add(station)
 const deckTop=lowY-.06
 // Teak decking, as in the station footage: boards across the platform,
 // staggered butt joints, weathered to a warm grey-brown.
 const planks=canvasTex(512,512,(g,w,h)=>{
  let n=11;const r=()=>(n=(n*16807)%2147483647)/2147483647
  const bw=32
  for(let i=0;i<w/bw;i++){
   let y=-Math.floor(r()*h)
   while(y<h){
    const len=150+r()*260,tone=r()
    g.fillStyle='rgb('+Math.round(176+tone*34)+','+Math.round(150+tone*28)+','+Math.round(118+tone*22)+')'
    g.fillRect(i*bw,y,bw,len)
    // Grain.
    for(let k=0;k<7;k++){g.fillStyle='rgba(70,52,36,'+(.05+r()*.08)+')';g.fillRect(i*bw+2+r()*(bw-5),y,1+r()*1.5,len)}
    g.fillStyle='rgba(30,22,16,.75)';g.fillRect(i*bw,y,bw,2)
    // Fasteners near each end.
    g.fillStyle='rgba(40,40,40,.6)';for(const dy of [7,len-9])for(const dx of [8,bw-10])g.fillRect(i*bw+dx,y+dy,3,3)
    y+=len
   }
   g.fillStyle='rgba(24,18,12,.85)';g.fillRect(i*bw+bw-3,0,3,h)
  }
 })
 planks.wrapS=planks.wrapT=T.RepeatWrapping
 const deckMat=weather(worldMapped(new T.MeshStandardMaterial({color:0xffffff,map:planks,roughness:.8}),2.24),{scale:.5,amount:.07,macro:.12,rough:.05,grime:[.36,.32,.27],seed:9})
 // Two platforms either side of the full-width track bed: the
 // guide rail and drive tyres stay visible the length of the station.
 const platW=fenceZ+.4-pit
 for(const z of [-1,1]){
  const o=B(station,deckMat,(deckX0+deckX1)/2,deckTop/2,z*(pit+platW/2),deckX1-deckX0,deckTop,platW,{shadow:false});o.userData.keep=true
  // Trench wall, steel nosing and the yellow edge line.
  B(station,0x8e908c,(deckX0+deckX1)/2,deckTop/2,z*(pit+.01),deckX1-deckX0,deckTop,.02,{shadow:false})
  B(station,galv,(deckX0+deckX1)/2,deckTop-.012,z*(pit+.03),deckX1-deckX0,.026,.06,{m:.6,prof:metal,shadow:false})
  B(station,yellow,(deckX0+deckX1)/2,deckTop+.004,z*(pit+.12),deckX1-deckX0,.01,.1,{shadow:false})
 }
 
 // Load position marks and numbers, on the platforms only.
 for(let k=0;k<3;k++){
  for(const z of [-1,1])B(station,yellow,front(k)+.03,deckTop+.004,z*(pit+(fenceZ-pit)/2),.08,.01,fenceZ-pit-.2,{shadow:false})
  const n=label(String(k+1),.55,.55,{bg:'#1b2130',fg:'#ffd23d',font:'Arial Black, sans-serif'});n.rotation.x=-pi/2;n.position.set(front(k)+.6,deckTop+.008,pit+.5);n.userData.keep=true;station.add(n)
 }
 for(const z of [-fenceZ+.08,fenceZ-.08])B(station,yellow,(deckX0+deckX1)/2,deckTop+.004,z,deckX1-deckX0,.01,.08,{shadow:false})
 // Fences.
 const rail=(x0,z0,x1,z1)=>{for(const h of [.5,1.07])beam(station,towerC,[x0,deckTop+h,z0],[x1,deckTop+h,z1],.045,.045,{round:true,prof:metal,shadow:false});beam(station,towerC,[x0,deckTop,z0],[x0,deckTop+1.1,z0],.055,.055,{round:true});beam(station,towerC,[x1,deckTop,z1],[x1,deckTop+1.1,z1],.055,.055,{round:true})}
 for(const z of [-fenceZ,fenceZ]){
  let x=deckX0
  for(let k=0;k<3;k++){const g0=gateX(k)-.7;for(let a=x;a<g0-.01;a+=Math.min(2.2,g0-a))rail(a,z,Math.min(g0,a+2.2),z);x=gateX(k)+.7}
  rail(x,z,deckX1,z)
 }
 // Safe zones at the tower end of each platform: a small pen with a gate on
 // its front and a pedestal with the attendant's ENABLE and ESTOP.
 const penIn=pit+.45,penOut=zonePoint(1).z+.75,penX1=deckX0+1.15,zones=[]
 for(const side of [0,1]){
  const sg=side?1:-1,zp=zonePoint(side)
  rail(deckX0+.05,sg*penIn,deckX0+.05,sg*penOut)
  for(const z of [penIn,penOut]){
   for(const h of [.5,1.07])beam(station,yellow,[deckX0+.05,deckTop+h,sg*z],[penX1,deckTop+h,sg*z],.045,.045,{round:true,shadow:false})
   beam(station,yellow,[penX1,deckTop,sg*z],[penX1,deckTop+1.1,sg*z],.055,.055,{round:true})
  }
  const gate=new T.Group();gate.position.set(penX1,deckTop,sg*penIn);station.add(gate)
  for(const h of [.15,.6,1.0])beam(gate,yellow,[0,h,0],[0,h,sg*(penOut-penIn-.08)],.04,.04,{round:true})
  beam(gate,yellow,[0,.1,sg*(penOut-penIn-.08)],[0,1.02,sg*(penOut-penIn-.08)],.045,.045,{round:true})
  gate.userData.keep=true
  const z0=sg*(penOut-.2)
  B(station,0x5f666b,zp.x,deckTop+.5,z0,.07,1,.07,{m:.5})
  B(station,yellow,zp.x,deckTop+1.08,z0,.3,.2,.12,{r:.5,m:.1})
  const panel=new T.Group();panel.position.set(zp.x,deckTop+1.08,z0-sg*.061);panel.rotation.y=side?pi:0;panel.scale.setScalar(.001);station.add(panel)
  const enable=operator(panel,{type:'green',x:-62,y:0,scale:1}),stop=operator(panel,{type:'stop',x:62,y:0,scale:.9})
  for(const [txt,x] of [['ENABLE',-.062],['E-STOP',.062]]){const l=label(txt,.09,.02,{bg:'#f0f0ea',fg:'#121318',font:'Arial'});l.position.set(zp.x+(side?-x:x),deckTop+1.165,z0-sg*.062);l.rotation.y=side?pi:0;l.userData.keep=true;station.add(l)}
  panel.traverse(o=>{o.userData.keep=true})
  zones.push({enable,stop,gate})
 }
 const gates=[]
 for(let k=0;k<3;k++)for(const [kind,z] of [['entry',-fenceZ],['exit',fenceZ]]){
  const g=new T.Group();g.position.set(gateX(k)-.7,deckTop,z);station.add(g)
  const c=towerC
  for(const h of [.12,.6])beam(g,galv,[0,h,0],[1.38,h,0],.04,.04,{round:true,prof:metal})
  beam(g,c,[0,1.07,0],[1.38,1.07,0],.05,.05,{round:true})
  for(const x of [.02,1.36])beam(g,galv,[x,.1,0],[x,1.07,0],.045,.045,{round:true,prof:metal})
  g.userData.keep=true
  for(let x=.12;x<1.34;x+=.108)B(g,towerC,x,.6,0,.024,.92,.024)
  B(g,0x244c62,.7,.68,0,.74,.302,.028)
  for(const d of [-1,1]){
   const sign=label((kind==='entry'?'LOAD ':'EXIT ')+(k+1),.703,.266,{bg:'#13435b',fg:'#fff6da',font:'Arial'})
   sign.position.set(.7,.68,d*.019);if(d<0)sign.rotation.y=pi;g.add(sign)
  }
  batch(g)
  gates.push({g,kind})
 }
 // Steps down outside every gate: the slab runs 0.4 m past the fence, then
 // one step to the walkway, each edge with a yellow nosing.
 for(let k=0;k<3;k++)for(const sg of [-1,1]){
  const x=gateX(k)
  B(station,deckMat,x,deckTop/4,sg*(fenceZ+.62),1.5,deckTop/2,.4,{shadow:false})
  B(station,yellow,x,deckTop+.004,sg*(fenceZ+.38),1.5,.01,.06,{shadow:false})
  B(station,yellow,x,deckTop/2+.004,sg*(fenceZ+.78),1.5,.01,.06,{shadow:false})
 }
 // Car-in-position sensors: an inductive prox on a bracket beside the track
 // at each load position, reading the steel target plate on the car's back.
 for(let k=0;k<3;k++){
  const x=slots[k]-.06
  B(station,0x2c3136,x,lowY+.42,-1.86+.06,.12,.5,.06,{m:.4})
  beam(station,0xf0c22e,[x,lowY+.62,-1.83],[x,lowY+.62,-1.76],.03,.03,{round:true,shadow:false})
  B(station,0x1b1d20,x,lowY+.62,-1.745,.04,.04,.03)
 }
 // Black rubber edge strip along both platform edges, and a WATCH YOUR STEP
 // stencil where guests step across onto each car's floor.
 for(const z of [-1,1]){
  B(station,0x161718,(deckX0+deckX1)/2,deckTop+.008,z*(pit+.045),deckX1-deckX0,.014,.08,{shadow:false})
  for(let k=0;k<3;k++){
   const w=label('WATCH YOUR STEP',1.1,.2,{bg:'#f0c22e',fg:'#141414',font:'Arial Black, sans-serif'})
   w.rotation.set(-pi/2,0,z<0?pi:0);w.position.set(gateX(k),deckTop+.01,z*(pit+.33));w.userData.keep=true;station.add(w)
  }
 }
 // Signs at both ends of the track bed, facing along the track and back
 // into the station.
 for(const [x,out] of [[deckX0+.12,-1],[deckX1-.12,1]])for(const z of [-1,1]){
  const zz=z*(pit+.2)
  beam(station,galv,[x,deckTop,zz],[x,deckTop+1.55,zz],.04,.04,{round:true,prof:metal})
  for(const face of [out,-out]){
   const t=label(face===out?'DANGER  KEEP OFF':'NO ENTRY  TRACK',.62,.2,{bg:'#c21f26',fg:'#ffffff',font:'Arial Black, sans-serif'})
   t.rotation.y=face*pi/2;t.position.set(x+face*.025,deckTop+1.42,zz);t.userData.keep=true;station.add(t)
  }
 }
 // Loose-article rack on the unload platform, between exit gates 1 and 2:
 // items taken at the check wait here until their owner walks off.
 const rackX=(gateX(0)+.7+gateX(1)-.7)/2,rackZ=fenceZ-.3,rackW=2.4,cols=6,rows=3
 for(const y of [0,.36,.72,1.08])B(station,0x4d565c,rackX,deckTop+.12+y,rackZ,rackW,.03,.42,{m:.5})
 for(let i=0;i<=cols;i++)B(station,0x4d565c,rackX-rackW/2+i*rackW/cols,deckTop+.66,rackZ,.03,1.1,.42,{m:.5})
 B(station,0x3a4146,rackX,deckTop+.66,rackZ+.2,rackW,1.1,.02,{m:.4})
 const rackSign=label('LOOSE ARTICLES',1.2,.22,{bg:'#13435b',fg:'#fff6da',font:'Arial'});rackSign.rotation.y=pi;rackSign.position.set(rackX,deckTop+1.38,rackZ-.02);rackSign.userData.keep=true;station.add(rackSign)
 const itemLook={phone:[0x15171a,.08,.015,.15],sunglasses:[0x1d1d22,.15,.04,.05],hat:[0xb3262b,.22,.1,.2],keys:[0xb9bdc0,.06,.02,.08],'water bottle':[0x3d8fd6,.07,.22,.07]}
 const binSlots=[]
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const m=new T.Mesh(box,new T.MeshStandardMaterial({roughness:.5}));m.visible=false;m.userData.keep=true
  m.userData.at=[rackX-rackW/2+(c+.5)*rackW/cols,deckTop+.135+r*.36,rackZ-.02];scene.add(m);binSlots.push(m)
 }
 // Guard pickets, non-slip surface strips and the load box boundary.
 for(const z of [-fenceZ,fenceZ]){
  for(let x=deckX0;x<deckX1;x+=.115)if(slots.every((_,k)=>Math.abs(x-gateX(k))>.76))
   B(station,0x17191b,x,deckTop+.58,z,.023,.985,.023)
 }
 // Maintenance catwalks along the lower track beyond each end of the station,
 // level with the platforms: grating on teal frames with an outer handrail
 // and a yellow toe edge on the track side, as in the park videos.
 const catwalk=(x0,x1)=>{
  for(const sg of [-1,1]){
   const zc=sg*(pit+.5),len=x1-x0
   B(station,grate,(x0+x1)/2,deckTop-.03,zc,len,.04,1.0)
   B(station,towerC,(x0+x1)/2,deckTop-.1,sg*(pit+1.02),len,.14,.06)
   B(station,towerC,(x0+x1)/2,deckTop-.1,sg*(pit+.02),len,.14,.06)
   B(station,yellow,(x0+x1)/2,deckTop-.005,sg*(pit+.05),len,.01,.05,{shadow:false})
   for(let x=x0+.1;x<=x1;x+=2.3)for(const z of [pit+.05,pit+.98])B(station,towerC,x,(deckTop-.15)/2,sg*z,.08,deckTop-.15,.08)
   handrail(station,x0,deckTop,sg*(pit+1.0),x1,deckTop,sg*(pit+1.0))
  }
 }
 catwalk(TX1+.8,deckX0)
 const stairX0=runEnd-(runY-lowY)-5.6
 catwalk(deckX1,stairX0)
 // Stairs from the lower catwalks up to the runout catwalks, beside the tilt section.
 const upY=runY-RAIL-.36,run=upY-deckTop,steps=Math.round(run/.19),sx1=stairX0+run*1.15
 for(const sg of [-1,1]){
  const zc=sg*(pit+.5)
  for(let i=0;i<steps;i++){const f=(i+.5)/steps;B(station,grate,stairX0+(sx1-stairX0)*f,deckTop+run*f,zc,.28,.035,.9)}
  for(const dz of [-.47,.47]){
   beam(station,towerC,[stairX0,deckTop-.1,zc+dz],[sx1,upY-.1,zc+dz],.06,.2)
   handrail(station,stairX0,deckTop,zc+dz,sx1,upY,zc+dz)
  }
  for(const f of [.35,.7])B(station,towerC,stairX0+(sx1-stairX0)*f,(deckTop+run*f)/2,zc+sg*.47,.12,deckTop+run*f,.12)
 }
 // Catwalks along both sides of the runout, on brackets from the crossbeams.
 {const y=upY,x0=runStart+.4,x1=runEnd-4.3
  for(const sg of [-1,1]){
   B(station,grate,(x0+x1)/2,y-.02,sg*2.12,x1-x0,.04,.8)
   B(station,towerC,(x0+x1)/2,y-.09,sg*2.52,x1-x0,.12,.05)
   handrail(station,x0,y,sg*2.5,x1,y,sg*2.5)
   for(let x=x0+.1;x<x1;x+=1.2)beam(station,towerC,[x,y-.1,sg*1.6],[x,y-.1,sg*2.52],.08,.1)
  }}

 // Covered walkways along both sides, as in the park photographs: a flat
 // blue canopy on blue posts with curved brackets, a deep fascia with a
 // white cornice and dentil course, a corner turret and a dome skylight.
 // Teal steel under a dark roof, as in the park videos.
 const stBlue=0x1aa6aa,stDark=0x137a7e,cornice=0x2b2f33
 const roof=new T.MeshStandardMaterial({color:0x34393d,roughness:.7,side:T.DoubleSide})
 const cx=(deckX0+deckX1)/2,cl=deckX1-deckX0+.6,cy=lowY+2.82
 // Outer posts on the fence line, inner posts near the platform edge; the
 // roof spans the platform between them and stops short of the track bed.
 const PO=fenceZ+.78,PI=pit+.35,RZ=(pit+.1+PO+.1)/2,RW=PO-pit
 const hazTape=new T.MeshStandardMaterial({roughness:.6,map:canvasTex(32,512,(g,w,h)=>{g.fillStyle='#f2c200';g.fillRect(0,0,w,h);g.fillStyle='#141414';for(let y=-32;y<h;y+=48){g.beginPath();g.moveTo(0,y);g.lineTo(w,y+20);g.lineTo(w,y+44);g.lineTo(0,y+24);g.fill()}})})
 for(const z of [-1,1]){
  B(station,roof,cx,cy,z*RZ,cl,.06,RW)
  // Fascia, cornice cap and dentils on the outer edge.
  B(station,stBlue,cx,cy-.06,z*(PO+.08),cl,.42,.06)
  B(station,cornice,cx,cy+.17,z*(PO+.12),cl+.1,.06,.14,{r:.5,m:0})
  B(station,cornice,cx,cy-.29,z*(PO+.11),cl,.04,.06,{r:.5,m:0})
  for(let x=cx-cl/2+.06;x<cx+cl/2;x+=.16)B(station,cornice,x,cy-.24,z*(PO+.12),.06,.06,.05,{r:.5,m:0,shadow:false})
  // A plain fascia on the track side.
  B(station,stBlue,cx,cy-.04,z*(pit+.1),cl,.3,.05)
  for(const x of [deckX0,gateX(0)+2.3,gateX(1)+2.3,deckX1]){
   // No inner post beside the booth or in the operator's line of sight across the track.
   const inner=Math.abs(x-boothAt[0])>1.6
   for(const pz of inner?[PO,PI]:[PO]){
    B(station,stBlue,x,(lowY+2.8)/2,z*pz,.13,lowY+2.8,.13)
    B(station,stDark,x,.18+deckTop,z*pz,.22,.36,.22)
    B(station,cornice,x,lowY+2.5,z*pz,.17,.05,.17,{r:.5,m:0})
   }
   // Yellow and black hazard tape up the track-side posts, as in the station footage.
   if(inner){const t=new T.Mesh(new T.PlaneGeometry(.1,1.9),hazTape);t.position.set(x,deckTop+1.15,z*(PI-.068));if(z>0)t.rotation.y=pi;t.userData.keep=true;station.add(t)}
   B(station,stBlue,x,lowY+2.73,z*RZ,.095,.128,RW)
   // Curved brackets each side of both posts: short struts approximating the arc.
   const a=[[0,2.05],[.25,2.36],[.55,2.56],[.94,2.73]]
   for(const [pz,dir] of [[PO,-1],[PI,1],[PI,-1]])if(pz===PO||inner)
    for(let i=0;i<3;i++){
     const r0=pz+dir*a[i][0],r1=pz+dir*a[i+1][0]
     if(Math.min(r0,r1)<pit+.08)continue
     beam(station,stBlue,[x,lowY+a[i][1],z*r0],[x,lowY+a[i+1][1],z*r1],.05,.05)
    }
  }
  for(let x=deckX0;x<deckX1;x+=.15)B(station,stDark,x,lowY+2.865,z*RZ,.052,.037,RW)
 }
 // Corner turret over the entrance end of the queue-side canopy.
 {const tx=deckX0+.2,tz=-(PO-.28),ty=cy+.2
  B(station,stBlue,tx,ty+.45,tz,1.1,.9,1.1)
  B(station,cornice,tx,ty+.93,tz,1.24,.07,1.24,{r:.5,m:0})
  for(const [dx,dz] of [[0,.56],[0,-.56],[.56,0],[-.56,0]])B(station,0x16384a,tx+dx,ty+.5,tz+dz,dx?.02:.5,.4,dz?.02:.5,{r:.3,m:.2})
  const cap=new T.Mesh(new T.ConeGeometry(.9,.85,4),new T.MeshStandardMaterial({color:stBlue,roughness:.55,flatShading:true}))
  cap.rotation.y=pi/4;cap.position.set(tx,ty+1.38,tz);cap.castShadow=true;cap.userData.keep=true;station.add(cap)
  B(station,cornice,tx,ty+1.9,tz,.05,.3,.05,{r:.4,m:.3})
  const fin=new T.Mesh(new T.SphereGeometry(.06,12,8),new T.MeshStandardMaterial({color:cornice,roughness:.4}));fin.position.set(tx,ty+2.07,tz);fin.userData.keep=true;station.add(fin)}
 // Station CCTV: white box cameras hung under the track-side fascia at the
 // entry end, looking down along the cars, as in the station footage.
 for(const z of [-1,1]){
  const at=V(deckX0+.5,cy-.42,z*(pit+.2)),aim=V(slots[2],lowY+1,z*.4)
  B(station,stDark,at.x,cy-.25,at.z,.05,.2,.05,{m:.3})
  const head=new T.Group();head.position.copy(at);head.lookAt(aim);head.userData.keep=true;station.add(head)
  B(head,0xe6e8e6,0,0,0,.16,.14,.3,{r:.4,m:.15})
  B(head,0xe6e8e6,0,.085,.04,.2,.02,.36,{r:.4,m:.15})
  const lens=new T.Mesh(new T.CircleGeometry(.045,16),new T.MeshStandardMaterial({color:0x15181b,roughness:.1,metalness:.5}));lens.position.z=.152;head.add(lens)
 }
 // White dome skylight on the exit-side canopy.
 {const d=new T.Mesh(new T.SphereGeometry(.75,24,12,0,2*pi,0,pi/2),new T.MeshStandardMaterial({color:0xf2f4f4,roughness:.35}));d.scale.y=.45;d.position.set(deckX0+2.2,cy+.03,RZ);d.castShadow=true;d.userData.keep=true;station.add(d)
  B(station,cornice,deckX0+2.2,cy+.05,RZ,1.7,.08,1.7,{r:.5,m:0})}
 const stationLights=[8,13,18].map(x=>{
  const l=new T.PointLight(0xffecc9,0,8,1.6);l.position.set(x+1.6,3.18,.26);scene.add(l);return l
 })
 const lightStrips=[]
 for(const z of [-RZ,RZ]){const l=new T.Mesh(box,new T.MeshStandardMaterial({color:0xf6f3ea,emissive:0xfff2d0,emissiveIntensity:0}));l.scale.set(deckX1-deckX0-1,.03,.12);l.position.set((deckX0+deckX1)/2,lowY+2.78,z);l.userData.keep=true;station.add(l);lightStrips.push(l)}
 // Operator booth in the back corner of the load-side platform, turned to face
 // the track: two steps up, blue clapboard half walls (as behind the desk in
 // the photograph) with plexiglass above on the front and both sides, open at
 // the back where the steps come up; no door.
 const stand=new T.Group();station.add(stand)
 const standY=deckTop+.36
 const booth=new T.Group();booth.position.set(boothAt[0],standY,boothAt[1]);booth.rotation.y=boothYaw;stand.add(booth)
 const clap=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#3f86a8';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=32){
   const grd=g.createLinearGradient(0,y,0,y+32);grd.addColorStop(0,'#5a9dbd');grd.addColorStop(.75,'#3f86a8');grd.addColorStop(.9,'#2b6a88');grd.addColorStop(1,'#1d4e66')
   g.fillStyle=grd;g.fillRect(0,y,w,32)
  }
  let n=5;for(let i=0;i<900;i++){n=(n*16807)%2147483647;g.fillStyle=i%2?'rgba(255,255,255,.05)':'rgba(10,30,40,.06)';g.fillRect(n%w,(n>>8)%h,1+(n%9),1)}
 })
 clap.wrapS=clap.wrapT=T.RepeatWrapping
 const siding=(w,h)=>{const m=new T.MeshStandardMaterial({map:clap.clone(),roughness:.78,bumpMap:clap,bumpScale:.6});m.map.repeat.set(w/1.4,h/1.25);m.map.needsUpdate=true;return m}
 const trim=0xf1efe6,alu=0xc4c9cc,BW=.8,BX0=-.55,BX1=.95,WH=1.06,RH=2.3
 // Raised floor.
 B(booth,deckMat,(BX0+BX1)/2,-standY/2,0,BX1-BX0,standY,BW*2,{shadow:false})
 // Half walls on the front and both sides.
 B(booth,siding(BW*2,WH),BX1,WH/2,0,.09,WH,BW*2+.09)
 for(const z of [-BW,BW])B(booth,siding(BX1-BX0,WH),(BX0+BX1)/2,WH/2,z,BX1-BX0,WH,.09)
 B(booth,trim,BX1,WH+.02,0,.16,.04,BW*2+.2,{r:.5,m:0})
 for(const z of [-BW,BW])B(booth,trim,(BX0+BX1)/2,WH+.02,z,BX1-BX0+.1,.04,.16,{r:.5,m:0})
 // Plexiglass in aluminium frames above the half walls.
 const plexi=new T.MeshStandardMaterial({color:0xe4f1f6,transparent:true,opacity:.12,roughness:.04,metalness:0,depthWrite:false,side:T.DoubleSide})
 const pane=(w,x,z,ry)=>{const m=new T.Mesh(new T.PlaneGeometry(w,RH-WH-.16),plexi);m.position.set(x,(WH+RH-.12)/2,z);m.rotation.y=ry;m.userData.keep=true;m.renderOrder=2;booth.add(m)}
 pane(BW*2,BX1,0,pi/2)
 for(const z of [-BW,BW])pane(BX1-BX0,(BX0+BX1)/2,z,0)
 for(const [x,z] of [[BX1,-BW],[BX1,BW],[BX0,-BW],[BX0,BW]])B(booth,alu,x,(WH+RH)/2,z,.045,RH-WH,.045,{r:.35,m:.7})
 B(booth,alu,BX1,RH-.08,0,.05,.05,BW*2,{r:.35,m:.7})
 for(const z of [-BW,BW])B(booth,alu,(BX0+BX1)/2,RH-.08,z,BX1-BX0,.05,.05,{r:.35,m:.7})
 // Flat roof with a white fascia, under the station canopy.
 B(booth,trim,(BX0+BX1)/2,RH+.04,0,BX1-BX0+.2,.1,BW*2+.2,{r:.5,m:0})
 B(booth,0xd9d6cc,(BX0+BX1)/2,RH-.02,0,BX1-BX0,.03,BW*2,{r:.7,m:0})
 // Up two 18 cm risers at the open back: one step, then the booth floor.
 // A handrail on one side.
 B(booth,deckMat,BX0-.15,-.27,0,.3,.18,1.0,{shadow:false})
 B(booth,yellow,BX0-.01,.004,0,.02,.008,1.0,{shadow:false})
 B(booth,yellow,BX0-.29,-.176,0,.02,.008,1.0,{shadow:false})
 beam(booth,alu,[BX0-.3,.54,.55],[BX0,.9,.55],.035,.035,{round:true,prof:metal})
 beam(booth,alu,[BX0-.3,-.36,.55],[BX0-.3,.54,.55],.035,.035,{round:true,prof:metal})
 // A lamp under the roof for night operation.
 const boothLamp=new T.Mesh(box,new T.MeshStandardMaterial({color:0xf6f3ea,emissive:0xfff2d0,emissiveIntensity:0}));boothLamp.scale.set(.5,.03,.12);boothLamp.position.set(.3,RH-.07,0);boothLamp.userData.keep=true;booth.add(boothLamp)
 // Maintenance phone on the side wall.
 B(booth,0x1d2a3a,0,1.32,-BW+.08,.2,.28,.08,{r:.4,m:.2})
 B(booth,0x10161d,0,1.38,-BW+.135,.07,.2,.05,{r:.4,m:.1})
 // The console: a white steel desk against the front wall, its top sloping up
 // toward the glass.
 const white=0xe8e6de
 B(booth,white,.62,.39,0,.66,.78,1.02,{r:.55,m:.05})
 B(booth,0xd4d1c8,.29,.39,0,.02,.72,.96,{r:.6,m:0})
 for(const z of [-.5,.5]){const c=B(booth,white,.61,.84,z,.72,.1,.02,{r:.55,m:.05});c.rotation.z=.2}
 const deskTop=new T.Group();deskTop.position.set(.61,.9,0);deskTop.rotation.z=.2;booth.add(deskTop)
 B(deskTop,white,0,-.012,0,.7,.024,1.02,{r:.5,m:.05})
 B(deskTop,white,-.352,.004,0,.016,.03,1.02,{r:.5,m:.05})
 // The 3D panel: modelled face, PanelView and 800T hardware, in millimetres.
 const desk3=createDesk(),panelFrame=desk3.frame
 panelFrame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)))
 panelFrame.scale.setScalar(.001);panelFrame.position.set(.02,.0005,0);panelFrame.userData.keep=true;deskTop.add(panelFrame)
 panelFrame.traverse(o=>o.layers.enable(1))
 lightStrips.push(boothLamp)
 // CCTV camera at the top of the tower: on an arm off the front crown column,
 // ahead of and above the car waiting to drop, looking back at the riders'
 // faces so the operator can watch them before each release.
 // As in the riders' videos: a white box housing with a dome lens on a teal
 // post and arm off the top landing, just ahead of the car's front-left
 // corner at about rider head height, the lens facing the seats.
 const camAt=V(dropX+2.35,top+1.4,-1.3),camAim=V(dropX+.6,top+1.3,.15)
 {const post=V(dropX+1.2,top-.1,-1.98)
  B(tower,towerC,post.x,(post.y+camAt.y+.1)/2,post.z,.1,camAt.y+.1-post.y,.1)
  beam(tower,towerC,[post.x,camAt.y-.14,post.z],[camAt.x,camAt.y-.14,camAt.z],.08,.08)
  B(tower,towerC,camAt.x,camAt.y-.07,camAt.z,.08,.14,.08)
  beam(tower,0x202326,[camAt.x,camAt.y-.2,camAt.z],[post.x+.06,camAt.y-.2,post.z+.06],.012,.012,{round:true,shadow:false})
  beam(tower,0x202326,[post.x+.06,camAt.y-.2,post.z+.06],[post.x+.06,top+.1,post.z+.06],.012,.012,{round:true,shadow:false})
  const head=new T.Group();head.position.copy(camAt);head.lookAt(camAim);head.userData.keep=true;tower.add(head)
  B(head,0xe6e8e6,0,0,0,.2,.2,.12,{r:.4,m:.15})
  for(const sx of [-1,1])for(const sy of [-1,1])B(head,0x9aa0a3,sx*.08,sy*.08,.062,.015,.015,.006)
  const dome=new T.Mesh(new T.SphereGeometry(.05,16,10,0,2*pi,0,pi/2),new T.MeshStandardMaterial({color:0x2a2d30,roughness:.1,metalness:.4}));dome.rotation.x=pi/2;dome.position.z=.06;head.add(dome)}
 // The booth monitor: a small screen on a stand at the right of the desk,
 // turned toward the operator, showing the tower-top feed with its caption.
 const feed=new T.WebGLRenderTarget(400,300,{depthBuffer:true});feed.texture.colorSpace=T.SRGBColorSpace
 const feedCam=new T.PerspectiveCamera(56,4/3,.05,300)
 const mon=new T.Group();mon.position.set(.78,1.18,.66);mon.rotation.y=-pi/2-.55;mon.rotation.x=-.12;booth.add(mon)
 B(booth,0x22262b,.84,.5,.66,.05,1.0,.05,{m:.4})
 B(mon,0x1b1e22,0,0,-.03,.36,.29,.06,{r:.5,m:.2})
 const screen=new T.Mesh(new T.PlaneGeometry(.32,.24),new T.MeshBasicMaterial({map:feed.texture}));screen.position.z=.002;screen.userData.keep=true;mon.add(screen)
 const osdCanvas=document.createElement('canvas');osdCanvas.width=512;osdCanvas.height=48
 const osdTex=new T.CanvasTexture(osdCanvas);osdTex.colorSpace=T.SRGBColorSpace
 const osd=new T.Mesh(new T.PlaneGeometry(.32,.03),new T.MeshBasicMaterial({map:osdTex,transparent:true}));osd.position.set(0,.105,.004);osd.userData.keep=true;mon.add(osd)
 mon.traverse(o=>{o.userData.keep=true})
 let feedAt=-1,osdStamp=''
 function cctv(s){
  const now=performance.now()
  if(now-feedAt<110)return
  feedAt=now
  // Caption: camera name and the clock only. The camera knows nothing else.
  const sec=Math.floor(((s.hour??11)*3600)%86400),two=n=>String(Math.floor(n)).padStart(2,'0')
  const stamp='CAM 03 TOWER TOP   '+two(sec/3600)+':'+two(sec/60%60)+':'+two(sec%60)
  if(stamp!==osdStamp){osdStamp=stamp;const g=osdCanvas.getContext('2d');g.clearRect(0,0,512,48);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,512,48);g.font='bold 30px monospace';g.fillStyle='#e8f4f6';g.fillText(stamp,12,34);osdTex.needsUpdate=true}
  feedCam.position.copy(camAt).addScaledVector(camAim.clone().sub(camAt).normalize(),.22);feedCam.lookAt(camAim)
  const vis=mon.visible;mon.visible=false
  const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false
  sky.position.copy(feedCam.position)
  renderer.setRenderTarget(feed);renderer.render(scene,feedCam);renderer.setRenderTarget(null)
  renderer.shadowMap.autoUpdate=auto;mon.visible=vis
 }
 // Height marker at the load area.
 const mark=markerSpot(fenceZ,[0,1,2].map(gateX)),marker=new T.Group();marker.position.set(mark[0]-.3,0,mark[1]);world.add(marker)
 B(marker,0xffffff,0,.65,0,.1,1.3,.1);B(marker,0xe3262b,0,48*.0254,.14,.06,.04,.34)
 const mk=label('48"',.3,.2,{bg:'#ffffff',fg:'#e3262b',font:'Arial Black'});mk.position.set(.06,1.18,0);mk.rotation.y=pi/2;mk.userData.keep=true;marker.add(mk)
 // Queue rails: black iron fence, top and bottom rails with square pickets,
 // blue posts with ball caps every few panels, as in the park photographs.
 const iron=0x17191b
 for(let d=.6;d<queuePath.total;d+=1.2){
  const p=queuePath.at(d),q=queuePath.at(Math.min(queuePath.total,d+1.2)),nx=Math.cos(p.heading)*.6,nz=-Math.sin(p.heading)*.6,mx=Math.cos(q.heading)*.6,mz=-Math.sin(q.heading)*.6
  for(const s of [-1,1]){
   const a=[p.x+nx*s,p.z+nz*s],b=[q.x+mx*s,q.z+mz*s],len=Math.hypot(b[0]-a[0],b[1]-a[1])
   for(const h of [.98,.12])beam(world,iron,[a[0],h,a[1]],[b[0],h,b[1]],.035,.035,{r:.45,m:.4,shadow:false})
   for(let t=.12;t<len-.05;t+=.13){const f=t/len;B(world,iron,a[0]+(b[0]-a[0])*f,.55,a[1]+(b[1]-a[1])*f,.016,.86,.016,{r:.45,m:.4,shadow:false})}
   if(Math.round(d/1.2)%2===0){B(world,stBlue,a[0],.52,a[1],.075,1.04,.075,{r:.5,m:.2});B(world,stBlue,a[0],1.08,a[1],.05,.05,.05)}
  }
 }
 // Globe lamp posts along the queue.
 const globeMat=()=>new T.MeshStandardMaterial({color:0xf8f6ee,emissive:0xfff2d0,emissiveIntensity:0,roughness:.3})
 for(const [x,z] of [[5.4,-5.4-qz],[5.4,-7.9-qz],[22.6,-4.85-qz],[22.6,-7.35-qz],[26.3,-10.6],[30,-13.85]]){
  B(world,stDark,x,.15,z,.24,.3,.24)
  beam(world,iron,[x,0,z],[x,3.1,z],.08,.08,{round:true,shadow:false})
  B(world,iron,x,3.12,z,.16,.06,.16)
  const g=new T.Mesh(new T.SphereGeometry(.22,18,12),globeMat());g.position.set(x,3.36,z);g.userData.keep=true;world.add(g);lightStrips.push(g)
 }
 const arch=canvasTex(1024,256,(g,w,h)=>{
  g.fillStyle='#111214';g.fillRect(0,0,w,h);logo(g,65,22,894,198)
 })
 // Entrance pavilion where the queue leaves the midway: teal posts and a
 // ribbed teal hip roof, as in the park footage, with the ride sign on the front.
 {const px=31,pz=-12.8,hw=1.75,hd=1.95,eave=3.05
  for(const dx of [-hw,hw])for(const dz of [-hd,hd]){
   B(world,stDark,px+dx,.12,pz+dz,.36,.24,.36)
   B(world,towerC,px+dx,eave/2,pz+dz,.2,eave,.2,{m:.3})
   beam(world,towerC,[px+dx,eave-.55,pz+dz],[px+dx+(dx>0?0:0),eave-.05,pz+dz-Math.sign(dz)*.55],.08,.08)
  }
  for(const dz of [-hd,hd])B(world,towerC,px,eave,pz+dz,2*hw+.2,.22,.14,{m:.3})
  for(const dx of [-hw,hw])B(world,towerC,px+dx,eave,pz,.14,.22,2*hd+.2,{m:.3})
  const ribs=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#1b9ea2';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='#27b9bc';g.fillRect(x,0,5,h);g.fillStyle='#137377';g.fillRect(x+5,0,2,h)}})
  ribs.wrapS=ribs.wrapT=T.RepeatWrapping;ribs.repeat.set(4,1)
  const tin=new T.MeshStandardMaterial({color:0xbfdcdc,map:ribs,roughness:.75,metalness:.15,side:T.DoubleSide,flatShading:true})
  const bx=hw+.45,bz=hd+.45,y0=eave+.13
  // Lower hip roof, a glazed lantern, then a small hip cap with finials, as
  // in the entrance footage.
  const lower=new T.Mesh(new T.CylinderGeometry(.42,1,1,4,1,true),tin)
  lower.rotation.y=pi/4;lower.scale.set(bx*Math.SQRT2,1,bz*Math.SQRT2);lower.position.set(px,y0+.5,pz);lower.castShadow=true;lower.userData.keep=true;world.add(lower)
  const lx=bx*.42,lz=bz*.42
  B(world,0x1d3a40,px,y0+1.22,pz,2*lx-.12,.44,2*lz-.12,{r:.1,m:.5})
  for(const sx of [-1,1])for(const sz of [-1,1])B(world,towerC,px+sx*(lx-.08),y0+1.22,pz+sz*(lz-.08),.07,.46,.07)
  for(const a of [-.5,0,.5]){B(world,towerC,px+(lx-.055),y0+1.22,pz+a*lz,.03,.44,.05);B(world,towerC,px-(lx-.055),y0+1.22,pz+a*lz,.03,.44,.05)}
  const cap=new T.Mesh(new T.ConeGeometry(1,1,4,1,true),tin)
  cap.rotation.y=pi/4;cap.scale.set((lx+.15)*Math.SQRT2,.62,(lz+.15)*Math.SQRT2);cap.position.set(px,y0+1.44+.31,pz);cap.castShadow=true;cap.userData.keep=true;world.add(cap)
  B(world,cornice,px,y0+1.45,pz,2*lx+.32,.05,2*lz+.32,{r:.5,m:.2})
  B(world,cornice,px,y0,pz,2*bx+.1,.06,2*bz+.1,{r:.5,m:.2})
  for(const [fx,fz,fy] of [[0,0,y0+2.06],[0,-lz,y0+1.5],[0,lz,y0+1.5]]){
   B(world,0x2a2e31,px+fx,fy+.2,pz+fz,.035,.4,.035,{m:.5})
   const f=new T.Mesh(new T.SphereGeometry(.045,10,8),new T.MeshStandardMaterial({color:0x2a2e31,metalness:.5,roughness:.4}));f.position.set(px+fx,fy+.42,pz+fz);f.userData.keep=true;world.add(f)
  }
  // Slatted teal frieze under the eaves.
  for(const dz of [-hd,hd])for(let x=px-hw+.12;x<px+hw;x+=.12)B(world,stDark,x,eave-.27,pz+dz,.04,.32,.03,{shadow:false})
  for(const dx of [-hw,hw])for(let z=pz-hd+.12;z<pz+hd;z+=.12)B(world,stDark,px+dx,eave-.27,z,.03,.32,.04,{shadow:false})
  for(const dz of [-hd,hd])B(world,towerC,px,eave-.45,pz+dz,2*hw,.06,.1)
  for(const dx of [-hw,hw])B(world,towerC,px+dx,eave-.45,pz,.1,.06,2*hd)
  // The ride sign stands on the front slope of the roof: black board, logo lettering.
  const sx=px+bx*.8,sy=y0+.88
  B(world,0x111214,sx-.06,sy,pz,.1,.95,3.5,{r:.4,m:.3})
  for(const dz of [-1.1,1.1])beam(world,0x2a2e31,[sx-.12,sy-.1,pz+dz],[px+bx*.45,y0+.62,pz+dz],.05,.05)
  const entrance=new T.Mesh(new T.PlaneGeometry(3.4,.85),new T.MeshStandardMaterial({map:arch,emissive:0xffffff,emissiveMap:arch,emissiveIntensity:.12}));entrance.position.set(sx-.005,sy,pz);entrance.rotation.y=pi/2;entrance.userData.keep=true;world.add(entrance)
  // Hazard-striped bollard at the pavilion corner, as at the park.
  const haz=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#f2c200';g.fillRect(0,0,w,h);g.fillStyle='#141414';for(let y=-64;y<h;y+=48){g.beginPath();g.moveTo(0,y);g.lineTo(w,y+40);g.lineTo(w,y+64);g.lineTo(0,y+24);g.fill()}})
  const bol=new T.Mesh(new T.CylinderGeometry(.08,.08,1.15,16),new T.MeshStandardMaterial({map:haz,roughness:.6}));bol.position.set(px+hw+.6,.575,pz-hd-.2);bol.castShadow=true;bol.userData.keep=true;world.add(bol)}
 const minSign=label('MUST BE 48" TO RIDE',1.6,.32,{bg:'#f5f1e6',fg:'#141414',font:'Arial Black'});minSign.position.set(32.87,1.5,-10.85);minSign.rotation.y=pi/2;minSign.userData.keep=true;world.add(minSign)

 batch(tower);batch(track);batch(station);batch(world)

 // ---- Lift carriage: cradle arms under the car sides, crosshead on the lift
 // rails, hoist ropes up to the sheaves.
 const carriage=new T.Group();world.add(carriage)
 for(const z of [-1.52,1.52]){
  B(carriage,0x3b4148,.4,-.14,z,2.5,.14,.14,{m:.4})
  B(carriage,0x3b4148,-.855,1.1,z,.135,2.5,.18,{m:.4})
 }
 B(carriage,0x3b4148,-.855,2.4,0,.22,.2,3.2,{m:.4})
 for(const z of [-1.45,1.45])for(const y of [.2,2.2])wheel(carriage,rubber,-.88,y,z,.09,.08)
 const ropes=[-.75,.75].map(z=>{const r=new T.Mesh(cyl8,M(0x2a2c2f,.5,.6,null));r.scale.set(.018,1,.018);r.position.z=z;world.add(r);return r})
 const counter=new T.Group();world.add(counter)
 const returns=ropes.map(r=>{
  const wire=r.clone();world.add(wire)
  for(let i=0;i<9;i++)B(counter,trackC,0,i*.102,r.position.z,.32,.095,.39)
  B(counter,yellow,0,.96,r.position.z,.34,.12,.42)
  B(carriage,galv,-.8,2.43,r.position.z,.33,.08,.11)
  return wire
 })
 let carriageY=lowY

 // ---- Cars: an enclosed back carrying the wheel sets and brake fins, side
 // panels, a roof over the shoulders, four seats with harnesses, and floor
 // wheels under the centreline for the lower track.
 const buildCabin=cabinKit({label,canvasTex,seatZ,seatX,W,CAR_H,CAR_D})
 function makeCar(id){
  const v=buildCabin(id);world.add(v.car);return v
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
 const crewFigs=[0,1].map(i=>{const f=new Person(crewVariant('crew')+i);world.add(f.root);return f})
 const techFig=new Person(crewVariant('maint'));world.add(techFig.root)
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Weather.
 const streaks=new Float32Array(2400*6)
 for(let i=0;i<streaks.length;i+=6){const x=60*Math.sin(137.26*i),y=(i*.179)%70,z=55*Math.cos(12.397*i);streaks.set([x,y,z,x+.038,y-.21,z+.016],i)}
 const drops=new T.BufferGeometry();drops.setAttribute('position',new T.BufferAttribute(streaks,3))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd7edf9,transparent:true,opacity:.36,depthWrite:false}))
 rain.frustumCulled=false;rain.visible=false;scene.add(rain)

 // ---- Camera.
 const look={yaw:0,pitch:0,dist:1}
 let lastScale=0,mode='post',rideCar=null,width=0,height=0,last=performance.now(),lastCam=0
 const att={x:zonePoint(0).x,z:zonePoint(0).z,yaw:pi/2,pitch:-.12}
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale()
  width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 let rideSeat=0,pinned=null,ticket=null,guest=null,previousView=null
 function seatedBlend(x){
  return x.leave>0?smooth(x.leave/standingAt):x.p?.rode?0:1-smooth((x.sit-seatedAt)/(1-seatedAt))
 }
 function camera(s,role){
  guest=null
  if(mode==='guest'){
   guest=locate(s,ticket)
   if(!guest){ticket=nextTicket(s);guest=locate(s,ticket)}
   rideCar=guest?.c||null
   if(guest?.c)rideSeat=guest.i
  }
  cam.up.set(0,1,0)
  if(mode==='guest'&&!rideCar){
   const at=guest?.at||{x:12.6,z:-7.5,heading:0}
   const bob=s.reducedMotion||!guest?0:.022*Math.min(1,guest.v)*Math.sin(guest.d*10.8)
   const h=at.heading+look.yaw
   cam.position.set(at.x,groundY(at.x,at.z)+1.64+bob,at.z)
   cam.lookAt(at.x+Math.sin(h),cam.position.y-.09+look.pitch,at.z+Math.cos(h))
   cam.fov=78*look.dist**.28
  }else if(mode==='summit'||mode==='runout'){
   const high=mode==='summit',x=high?dropX:47.9,y=high?top+1.34:2.82
   const a=(high?1.03:pi-.31)+look.yaw,r=(high?8.66:8.6)*look.dist
   cam.position.set(x+r*Math.sin(a),y+(high?1.38:-.85)+look.pitch*7,-r*Math.cos(a))
   cam.lookAt(x,y,0);cam.fov=high?43:49
  }else if(mode==='platform'&&role==='attendant'){
   const k=api.platform
   let at,eye
   if(k==='zone'){
    const p=zonePoint(0)
    at=V(p.x,deckTop+1.08,-penOut+.27);eye=V(p.x,deckTop+1.38,-penOut+.86)
   }else if(k==='gates'){
    eye=V(gateX(1)-1.56,deckTop+1.68,-2.19);at=V(gateX(1),deckTop+.79,-fenceZ)
   }else{
    const x=slots[Number(k)]
    eye=V(x+2.56,deckTop+1.7,-1.71);at=V(x+.63,deckTop+1.12,-.52)
   }
   const delta=eye.sub(at).applyAxisAngle(up,look.yaw).multiplyScalar(look.dist)
   cam.position.copy(at).add(delta);cam.lookAt(at.x,at.y+look.pitch*delta.length(),at.z)
   cam.fov=k==='zone'?39:67
  }else if(mode==='platform'){
   booth.updateWorldMatrix(true,false)
   cam.position.copy(booth.localToWorld(V(.24,1.67,.26)))
   cam.lookAt(8,1.32+look.pitch*7,1.5-look.yaw*8);cam.fov=Math.min(100,78*look.dist)
  }else if(mode==='free'&&api.free){
   // Debug camera: [x,y,z, target x,y,z, fov].
   const f=api.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]
  }else if(mode==='tower'){
   const a=-1.3+look.yaw,r=69*look.dist*Math.max(1,1.23/cam.aspect)
   cam.position.set(24+Math.cos(a)*r,9+r*.28+look.pitch*30,Math.sin(a)*r)
   cam.lookAt(24,15,0);cam.fov=48
  }else if(mode==='ride'||mode==='follow'||mode==='guest'){
   if(mode!=='guest'&&pinned!=null)rideCar=s.cars[pinned]
   if(!rideCar||!s.cars.includes(rideCar)){
    rideCar=['drop','top','lift','right'].map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)||s.waiting[0]||s.cars.find(c=>c.seats.some(x=>x.p))||s.stationCars.find(Boolean)||s.cars[0]
   }
   const cp=carPose(rideCar),axis=V(0,0,1)
   if(mode==='follow'){
    // Frame the cabin from inside the load fence, then pull out as
    // the car rises clear of the canopy.
    const high=smooth((cp.y-lowY)/5)
    const az=lerp(-.56,-.9,high)+look.yaw,r=lerp(4.52,7,high)*look.dist
    cam.position.set(cp.x+Math.cos(az)*r,cp.y+1.63+look.pitch*4,Math.sin(az)*r)
    cam.lookAt(cp.x+.45-1.5*Math.sin(cp.tilt),cp.y+1.16,0);cam.fov=55
   }else{
    const x=rideCar.seats[rideSeat]
    const w=mode==='guest'&&rideCar.mode==='held'?seatedBlend(x):0
    const angle=pi/2*smooth((w-.61)/.39)-look.yaw
    const local=V(lerp(seatX+.37+.05*smooth(-look.pitch),aisleX,smooth(w)),1.61+.12*Math.sin(pi*w)+w*.03,seatZ(rideSeat)).applyAxisAngle(axis,cp.tilt)
    cam.position.set(cp.x+local.x,cp.y+local.y,local.z)
    const rumble=s.reducedMotion?0:.0013*rideCar.v*Math.sin(rideCar.d*4.43)+.013*Math.min(4,(rideCar.loadG??1)-1)
    if(!s.reducedMotion)cam.position.add(V(-.0018*(rideCar.acceleration||0),-.008*((rideCar.loadG??1)-1),0).applyAxisAngle(axis,cp.tilt))
    const pitch=-.23+look.pitch+rumble*.25-.21*Math.sin(w*pi)
    const fwd=V(Math.cos(angle)*Math.cos(pitch),Math.sin(pitch),Math.sin(angle)*Math.cos(pitch)).applyAxisAngle(axis,cp.tilt)
    cam.up.applyAxisAngle(axis,cp.tilt)
    cam.lookAt(cam.position.clone().add(fwd));cam.fov=80*look.dist**.28
   }
  }else{
   // The operator looks down the station toward the tower, at the riders'
   // faces. The attendant stands in front of the car being checked.
   const op=role==='operator'
   let eye
   if(op){
    // Standing behind the desk: look down over the panel and out along the platform.
    booth.updateWorldMatrix(true,false)
    eye=booth.localToWorld(V(.015,1.6,0))
    const p=-.73+look.pitch,y=look.yaw-.12
    const dir=V(Math.cos(p)*Math.cos(y),Math.sin(p),-Math.cos(p)*Math.sin(y)).applyQuaternion(booth.getWorldQuaternion(new T.Quaternion()))
    cam.position.copy(eye);cam.lookAt(eye.clone().add(dir));cam.fov=Math.min(100,Math.max(66,2*Math.atan(Math.tan(.703)/cam.aspect)*180/pi)*look.dist);cam.updateProjectionMatrix()
    return
   }
   else{
    // Through the load attendant's eyes: at a seat, facing it; otherwise the
    // way they walk or, in the safe zone, toward the booth and the cars.
    const c=s.crew,k=Math.min(1,(performance.now()-lastCam)/300)
    const want=c.seat>=0&&!c.walking?-pi/2:c.walking?c.heading:pi/2
    att.yaw+=(((want-att.yaw+pi)%(2*pi)+2*pi)%(2*pi)-pi)*k
    att.x=lerp(att.x,c.x,k);att.z=lerp(att.z,c.z,k)
    att.pitch=lerp(att.pitch,c.seat>=0&&!c.walking?-.42:-.12,k)
    eye=V(att.x-.12*Math.sin(att.yaw),deckTop+1.64,att.z-.12*Math.cos(att.yaw))
   }
   lastCam=performance.now()
   cam.position.copy(eye)
   const yaw=(op?-1.22:att.yaw)+look.yaw,pitch=(op?-.2:att.pitch)+look.pitch
   cam.lookAt(eye.x+Math.sin(yaw)*Math.cos(pitch),eye.y+Math.sin(pitch),eye.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=Math.min(95,(cam.aspect<1?76:66)*look.dist)
  }
  cam.updateProjectionMatrix()
 }

 // ---- Draw a frame from the simulation state.
 function draw(s,role){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time
  ensureCars(s.cars.length)
  camera(s,role)
  // Sun, sky and weather.
  const day=s.daylight??1,storm=!!s.weatherHold||s.weather==='rain'||s.weather==='storm'&&!!s.storm&&t>s.storm.strikes[0]-200
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  // Approximate summer sun path. Keep the light and visible disk aligned.
  const solar=pi*((s.hour??11)-5.5)/15
  const sunlight=sky.material.uniforms.sun.value
  sunlight.set(-Math.cos(solar),Math.max(.06,.91*Math.sin(solar)),.43).normalize()
  sun.color.setRGB(1,.6+.32*day,.36+.47*day)
  sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.18+.25*day
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  scene.fog.density=storm?.006:.0028
  rain.visible=storm&&(s.weather==='rain'||!!s.weatherHold);rain.position.copy(cam.position)
  if(rain.visible){const a=drops.attributes.position;for(let i=1;i<a.array.length;i+=3)a.array[i]=((a.array[i]-ms*.022)%70+70)%70;a.needsUpdate=true}
  if(paving.roughness!==undefined)paving.roughness=s.wet?.39:.91
  plexi.opacity=(s.wet?.19:.095)*(.7+.3*day)
  const since=t-(s.flashAt??-99);flash.intensity=since<.35?6e4*(1-since/.35):0
  beacon.material.emissiveIntensity=(t%1.6<.5?3:0)*(day<.7||storm?1:.35)
  for(const l of stationLights)l.intensity=7*Math.max(0,1-day)+(storm?2:.35)
  for(const l of lightStrips)l.material.emissiveIntensity=day<.65?1.6:0

  sway(t)
  // Restore a full mesh before changing views or replacing a passenger.
  if(previousView){previousView.mesh.geometry=previousView.full;previousView=null}
  s.cars.forEach((c,k)=>{
   const v=cars[k],cp=carPose(c)
   // Running vibration: guide wheels on the drop, fin brakes on the runout,
   // drive tyres and floor wheels on the lower track. Rigid, small and fast.
   const runX=c.sec==='drop'?c.d-fall-geo.curve+geo.runStart:0
   const shake=s.reducedMotion?0:c.sec==='drop'?Math.min(.009,c.v*.00045)+(runX>brakeFrom&&runX<stopAt&&c.v>.5?.004:0):c.sec==='lift'?.0012:c.sec==='track'&&c.v>.05?.0025:c.sec==='right'?.0015:0
   const ph=t*31+k*7.3
   for(const hub of v.rollers)hub.rotation.z=(hub.position.z<0?-1:1)*(c.rolling||0)/.114
   v.car.position.set(cp.x+shake*Math.sin(ph*1.7),cp.y+shake*Math.sin(ph*2.3+1),shake*.8*Math.sin(ph*1.3+2))
   v.car.rotation.set(shake*1.6*Math.sin(ph*1.1),0,cp.tilt+shake*Math.sin(ph*.9+3))
   const atStation=c.mode==='held'&&c.sec==='track'
   c.seats.forEach((x,i)=>{
    const seat=v.seats[i]
    const check=t-(x.testAt??-5)
    const tug=check>0&&check<.72?.045*Math.sin(check*pi/.72)**2:0
    seat.arm.rotation.x=(x.bar-1)*1.34-tug
    const first=(mode==='ride'||mode==='guest')&&c===rideCar&&i===rideSeat
    // The seated mesh takes over when the walker reaches the footwell.
    const show=!!x.p&&(!atStation||(x.p.rode?x.leave<=standingAt:x.sit>=seatedAt))
    seat.fig.mesh.visible=show;seat.fig.root.visible=show
    if(!show)return
    const w=atStation?seatedBlend(x):0
    // Blend the platform walker into the seated rig over the step and grate.
    const yaw=-pi/2*smooth((w-.61)/.39)
    // Turn around the hips after stepping into the footwell, not the
    // seat hinge. At the handoff the walker and seated rig face +Z.
    seat.passenger.position.set(-.29*Math.sin(yaw),.036*Math.sin(pi*smooth((w-.24)/.76)),(aisleX-seatX-.29)*smooth(w)+.29*(1-Math.cos(yaw)))
    seat.passenger.rotation.y=yaw
    const g=c.loadG??1
    // Some guests rest their hands after the attendant checks them.
    // Others keep hold through the entire cycle.
    const settle=x.p.id%3===0&&x.checked&&c.sec==='track'?smooth((check-.8)/.65):0
    const grasp=smooth((x.bar-.18)/.48)*(1-settle)
    poseRider(seat.fig,{harness:cabinHarness,turn:seat.arm.rotation.x,walk:w,ticket:x.p.id,p:x.p,t,bar:x.bar,slot:{bar:x.bar*(1-settle),reach:grasp},g,lean:.012*Math.sin(t+i)+.015*Math.min(3,g-1),look:c.sec==='top'?-.18-.2*x.p.fear:c.waiting>30?(x.p.reassuredUntil>t?.08:.27)*Math.sin(t*.9+i):0,
     prop:x.p.item&&!x.p.stored&&atStation?x.p.item:null,hidden:false,moving:false})
    outfit(seat.fig,x.p,t,g)
    if(first){
     const mesh=seat.fig.mesh,full=mesh.geometry
     previousView={mesh,full}
     mesh.geometry=riderBody(seat.fig)
    }
   })
  })
  // Lift carriage follows the car in the lift, waits at the top while the car
  // moves out, then lowers empty.
  carriageY=s.cradle
  carriage.position.set(liftX,carriageY,0)
  const atTop=s.cars.find(c=>c.sec==='top'),falling=s.cars.find(c=>c.sec==='drop')
  const after=falling?t-falling.released:99
  const openThroat=atTop?1-smooth(atTop.hold/.48):smooth((after-.9)/.5)
  for(const {insert,direction} of entryGuides)insert.position.z=direction*.67*openThroat
  latch.rotation.z=1.18*(atTop?1-smooth((atTop.d-2.23)/.5):smooth(after/.09))
  shuttle.position.set(liftX+(atTop?atTop.d:falling?2.75*(1-smooth(after/3)):0),top+2.63,0)
  counter.position.set(hoistX-.42,top-carriageY+.7,0)
  for(const [i,r] of ropes.entries()){
   const y0=carriageY+2.46,y1=deckY-.42,y2=counter.position.y+1
   r.scale.y=Math.max(.01,y1-y0);r.position.set(hoistX+.42,(y0+y1)/2,r.position.z)
   sheaves[i].rotation.z=carriageY/.42
   returns[i].position.set(hoistX-.42,(y1+y2)/2,r.position.z);returns[i].scale.y=y1-y2
  }
  for(const pad of calipers){
   const n=s.pairs[pad.pair].contact
   pad.jaw.position.z=pad.z+pad.side*lerp(.11,.05+fin.thickness/2,smooth(n*3))
  }
  for(const drive of drives){
   const c=s.cars.find(c=>drive.low?c.sec==='track'&&Math.abs(c.x+.8-drive.x)<1.22:
    (c.sec==='drop'&&c.pickup||c.sec==='right'&&!s.tilt)&&Math.abs(carPose(c).x-1.15-drive.x)<1.55)
   const dt=Math.max(0,Math.min(.15,t-(drive.last??t)));drive.last=t
   const direction=drive.low||c?.sec==='right'&&c.d>geo.transfer.out?-1:1
   const slip=s.blocked('tyre')&&!drive.low&&s.rideRun?.52:0
   const speed=slip||(c?.v||0)*(s.wet?1.06:1)
   drive.rotor.rotation.z-=direction*dt*speed/drive.r
   drive.rotor.scale.y=1-Math.min(.034,speed*.035)
  }
  // The tilt section lowers its station end once the car is out on the end
  // tyres, and rises again once the car has rolled off the foot.
  const ta=tiltAngle*smooth(s.tilt)
  tilt.rotation.z=ta
  for(const [k,b] of cylBase.entries()){
   const mount=V(-4.6,-.62,0).applyAxisAngle(V(0,0,1),ta).add(tilt.position);mount.z=b.z
   const dir=mount.sub(b),len=dir.length();dir.normalize()
   for(let i=0;i<2;i++){
    const o=piston[k*2+i],l=i?Math.max(.05,len-1.55):1.6
    o.scale.set(i?.092:.166,l,i?.092:.166)
    o.position.copy(b).addScaledVector(dir,(i?1.55:0)+l/2)
    o.quaternion.setFromUnitVectors(up,dir)
   }
  }
  // Queue.
  used.clear()
  const line=s.line,all=[...line.people.map(p=>[p,line.path.at(p.d)]),...line.fast.map(p=>[p,line.fastSpot(p.d)])]
  for(const [p,at] of all){
   if(guest?.p===p)continue
   if(Math.hypot(at.x-cam.position.x,at.z-cam.position.z)>75)continue
   const fig=person('q'+p.id,lookFor(p.id,p))
   fig.root.scale.setScalar(1);fig.root.position.set(at.x,0,at.z);fig.root.rotation.y=at.heading
   fig.hold(null)
   outfit(fig,p,t)
   if(p.v>.15)walkPose(fig,-p.d*5.4,Math.min(1,p.v/1.2))
   else standPose(fig,t,p.id)
  }
  // Independent passing parties keep walking past the entrance even
  // when admissions stop. Limit the extra rigs in distant views.
  for(let k=0;k<Math.min(12,Math.ceil(8*(s.demand||.6)));k++){
   const side=k%2?1:-1,pace=1.17+(k%4)*.105
   const phase=(t*pace+17.6*k+Math.sin(k*5))%58
   const px=side>0?33+phase:91-phase,pz=-12.5+side*.84+Math.sin(k)*.28
   if(Math.hypot(px-cam.position.x,pz-cam.position.z)>40||px<34)continue
   const fig=person('mid'+k,lookFor(41+k))
   fig.root.scale.setScalar(1);fig.root.position.set(px,.035,pz);fig.root.rotation.y=side*pi/2
   outfit(fig,{id:41+k},t)
   fig.hold(null);walkPose(fig,phase*5.4,.92)
  }
  function platformGuest(p,at,r,item){
   if(guest?.p===p)return
   const fig=person('w'+p.id,lookFor(p.id,p))
   const measuring=s.marker?.p===p
   fig.root.scale.setScalar(measuring?p.heightIn*.0254/fig.height:1)
   fig.root.position.set(at.x,groundY(at.x,at.z),at.z)
   fig.root.rotation.y=at.heading
   outfit(fig,p,t)
   fig.hold(item||null)
   if(r?.v>.08)walkPose(fig,r.d*5.4,Math.min(1,r.v/1.15))
   else standPose(fig,t,p.id,{look:-.3})
  }
  for(const c of s.held)for(const x of c.seats){
   const p=x.p
   if(!p)continue
   const r=p.rode?x.leave>standingAt&&x.outbound:x.sit<seatedAt&&x.inbound
   if(r)platformGuest(p,r.at(r.d),r,!p.stored&&p.item)
  }
  // Groups standing at their car's entry gate, or walking down to it.
  for(const row of s.rows)if(row)for(const g of row.guests)platformGuest(g.p,g.r.at(g.r.d),g.r,!g.p.stored&&g.p.item)
  for(const r of s.departures)platformGuest(r.p,r.at(r.d),r,r.p.returned&&r.p.item)
  for(const f of pool)if(!used.has(f)){f.fig.root.visible=false;f.free=true;f.key=null}
  techFig.root.visible=!!s.tech
  if(s.tech){
   const job=s.tech,walking=job.phase==='Travel'
   const f=walking?smooth((t-job.start)/(job.until-job.start)):1
   const x=job.f.id==='lift'?1:job.f.id==='gate'||job.f.id==='prox'?11:46
   techFig.root.position.set(lerp(31,x,f),0,fenceZ+1.1)
   techFig.root.rotation.y=walking?Math.sign(x-31)*pi/2:pi
   outfit(techFig)
   if(walking)walkPose(techFig,t*4,.68)
   else standPose(techFig,t,3,{look:.22})
  }
  // Crew: the attendant on the platform, the operator at the console.
  // The two attendants. Thumbs up is held overhead while ENABLE is held.
  s.crews.forEach((crew,side)=>{
   const fig=crewFigs[side],car=crew.slot>=0&&s.stationCars[crew.slot],checking=crew.seat>=0&&car
   // Post looks through the load attendant's eyes in every role but the
   // operator's, so that body is hidden there (the camera would sit inside it).
   const eyes=side===0&&role!=='operator'
   fig.root.visible=!eyes||mode!=='post'&&!(role==='attendant'&&mode==='platform'&&api.platform==='zone')
   const age=checking?t-(car.seats[crew.seat].testAt??-9):9
   const reach=smooth(age/.17)*(1-smooth((age-.65)/.26))
   fig.root.position.set(crew.x,deckTop,crew.z)
   const held=crew.signal==='clear'&&crew.enable
   const sig=t-crew.signalAt<2.4||held?crew.signal:''
   fig.root.rotation.y=sig?Math.atan2(spots.console[0]-crew.x,spots.console[1]-crew.z):checking&&!crew.walking?-pi/2:crew.heading
   outfit(fig)
   crewPose(fig,{reach,barPull:age<.72?Math.sin(age*pi/.72)**2:0,
    stride:crew.walking?1:0,swing:crew.walking?Math.sin(crew.distance*4.9):0,
    signal:sig==='fist'?'lock':sig==='clear'?'clear':sig==='stop'?'stop':'',signalT:held?Math.min(1.2,t-crew.signalAt):t-crew.signalAt,seat:checking?crew.seat:-1},t)
   // Safe-zone panel: ENABLE flashes once this side is checked, steady while held.
   const zn=zones[side],ready=s.held.length>0&&s.checkedSide(side)
   setLamp(zn.enable,crew.enable||ready&&t%1<.55);setPressed(zn.enable,crew.enable,.4);setPressed(zn.stop,crew.stop,.4)
   const zp=zonePoint(side),near=crew.walking&&Math.hypot(crew.x-(deckX0+1.15),crew.z-zp.z)<.8
   zn.open=lerp(zn.open||0,near?1:0,.15);zn.gate.rotation.y=(side?1:-1)*1.2*zn.open
  })
  // Wind sensor: the cups turn with the wind the PLC reads; the vane swings.
 cups.rotation.y-=.68*(s.wind||0)*ms/1000
 vane.rotation.y=2.2+.25*Math.sin(t*.31)+.12*Math.sin(t*1.7)
 // Loose articles in the rack, one per cubby.
 binSlots.forEach((m,i)=>{
  const it=s.binItems.find(item=>item.slot===i),look=it&&itemLook[it.item]
  m.visible=!!look
  if(look){m.material.color.setHex(look[0]);m.scale.set(look[1],look[2],look[3]);m.position.set(m.userData.at[0],m.userData.at[1]+look[2]/2,m.userData.at[2])}
 })
 opFig.root.visible=role!=='operator'||mode!=='post'&&mode!=='platform'
  opFig.root.position.set(spots.console[0],standY,spots.console[1]);opFig.root.rotation.y=boothYaw+pi/2
  outfit(opFig)
  crewPose(opFig,{reach:t-s.commandAt<.6?.7:.25,seat:-1},t)
  // Gates swing in onto the platform when unlocked; console lamps.
  for(const {g,kind} of gates){g.rotation.y=(kind==='entry'?-1.25:1.25)*smooth(s.gates[kind])}
  // The booth CCTV feed, while someone can see the monitor.
  if(role==='operator'&&(mode==='post'||mode==='platform')||mode==='free')cctv(s)
  sky.position.copy(cam.position)
  const wide=mode==='tower'||mode==='free'
  followShadow(sun,wide?V(18,12,0):V(cam.position.x-3,cam.position.y,cam.position.z),wide?48:mode==='post'?18:23)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,140)
  post.render(ms,now/1000)
 }
 const panel=panelView(panelFrame),ray=new T.Raycaster()
 const api={
  draw,renderer,scene,cam,free:null,platform:'0',
  // Work directly at the load positions. Use the moving meshes for
  // buttons and gates, and a hand-sized target over each restraint.
  platformHit(nx,ny,s){
   if(mode!=='post'&&mode!=='platform')return null
   ray.setFromCamera(new T.Vector2(nx,ny),cam)
   const zone=zones[0],inPen=s.inZone(0)
   const hits=[]
   const offer=(distance,action,label,extra={})=>{
    if(distance!=null)hits.push({distance,action,label,...extra})
   }
   const mesh=o=>ray.intersectObject(o,true)[0]?.distance
   const box=(center,size)=>{
    const p=ray.ray.intersectBox(new T.Box3().setFromCenterAndSize(center,size),V())
    return p?.distanceTo(ray.ray.origin)
   }
   if(inPen){
    offer(mesh(zone.enable.base),'hold','Hold ENABLE · N')
    offer(mesh(zone.stop.base),'stop',s.crew.stop?'Pull out E-STOP':'E-STOP')
   }else{
    offer(mesh(zone.gate),'zone','Walk back to the safe zone')
    offer(box(V(zonePoint(0).x,deckTop+.97,-penOut+.2),V(.34,.49,.24)),'zone','Walk back to the safe zone')
   }
   for(const {g,kind} of gates)if(kind==='entry')offer(mesh(g),'entry',s.entry?'Close load gates':'Open load gates')
   s.stationCars.forEach((car,k)=>{
    if(!car||s.releasing(car))return
    for(const i of sideSeats[0]){
     const seat=car.seats[i]
     if(seat.p&&(seat.sit<1||seat.p.rode))continue
     const height=1.27+.72*(1-seat.bar)
     const dist=box(V(slots[k]+.81,lowY+.565+height/2,seatZ(i)),V(.34,height,.63))
     offer(dist,'check:'+k+':'+i+':'+car.id,'Check position '+(k+1)+' · seat '+(i+1),{k,i})
    }
   })
   return hits.sort((a,b)=>a.distance-b.distance)[0]||null
  },
  updateDesk(s,lights,keyed,pressed,page,ui){return desk3.update(s,lights,keyed,pressed,page,ui)},
  // What the pointer is over on the desk, in the operator's own view.
  pick(nx,ny){
   if(mode!=='post'&&mode!=='platform')return null
   ray.setFromCamera(new T.Vector2(nx,ny),cam)
   if(ray.intersectObject(screen)[0])return {action:'summit',label:'View summit'}
   return desk3.pick(ray)
  },
  // The same, on the angled render beside the station view.
  pickPanel(nx,ny){
   if(!panel.cam)return null
   ray.setFromCamera(new T.Vector2(nx,ny),panel.cam)
   if(ray.intersectObject(screen)[0])return {action:'summit',label:'View summit'}
   return desk3.pick(ray)
  },
  renderPanel:panel.render,
  setMode(m){
   if(!['follow','ride'].includes(m)||mode==='guest'){rideCar=null;pinned=null;rideSeat=0}
   if(m!=='guest'){ticket=guest=null}
   mode=m;look.yaw=look.pitch=0;look.dist=1
  },
  track(id,seat){if(id!==pinned)rideCar=null;pinned=id;rideSeat=seat},
  get guest(){return guest},
  get seat(){return rideSeat},
  get mode(){return mode},
  get tracked(){return ['ride','follow','guest'].includes(mode)?rideCar:null},
  drag(dx,dy){look.yaw-=dx*.004;look.pitch=Math.max(-.9,Math.min(.9,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.3,Math.min(2.2,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode}
 }
 return api
}
