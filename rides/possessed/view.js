// Possessed in three.js: an Intamin Impulse (Twist & Spike) suspended U
// shuttle at Dorney Park. Yellow triangular track over aqua supports: the
// front spike twists a quarter turn about the rails on the way up and is
// held by an aqua tower; the rear spike is straight, beside an aqua lattice
// mast; inclined aqua legs at the foot of each spike and portal frames over
// the flat track. The station: the train under a yellow truss girder, a grey
// roof on aqua columns, silver row gates on the load side with a grey block
// building at the front, yellow railings and bins on the exit side, the
// operator booth (grey siding, a big window) at the front of the exit side.
// Seven cars with magenta frames, purple seats and orange harnesses.
// Colours and the layout follow the off-ride, station and POV videos;
// member sizes, support spacing and the queue are a reconstruction (see
// REALISM.md).
import * as T from 'three'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,preloadPeopleTextures,walkPose,standPose,crewPose,crewVariant,lookFor} from '../../engine/people.js'
import {poseRider} from '../../engine/rider-pose.js'
import {geo,frame,railY,floorY,CARS,carAt,pitch,height} from './track.js'
import {ROWS,rowX,seatZ,station} from './sim.js'
import {drawDesk,drawHMI,lamps,deskHit,screen as hmiRect} from './desk.js'
import {path as queuePath} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const H=geo.stationHalf
const gauge=.56          // rail centre to each running rail
const seatDrop=3.49      // rails down to the seat origin (feet ~0.3 m off the floor)
const yellow=0xf0bd1c,aqua=0x22a9a6,magenta=0xc8155f,purple=0x47265f,orange=0xee7417,greyC=0x9aa1a4
export const views=['booth','platform','pov','offride','follow','free']

export function view(canvas){
 preloadPeopleTextures()
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(55,1,.05,900)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0024)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.4);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(600,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality})
 const world=new T.Group();scene.add(world)

 // ---- Materials and primitives.
 const paint={scale:.9,amount:.05,streak:.18,rough:.12,grime:[.5,.46,.4]}
 const mats=new Map()
 function M(c,r=.55,m=.25,prof=paint){
  const k=c+'|'+r+'|'+m+'|'+!!prof
  if(!mats.has(k)){const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(prof)weather(mat,{...prof,seed:c%13});mats.set(k,mat)}
  return mats.get(k)
 }
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,14),cyl8=new T.CylinderGeometry(.5,.5,1,8)
 function B(p,c,x,y,z,w,h,d,{r=.55,m=.25,prof=paint,shadow=true}={}){
  const o=new T.Mesh(box,typeof c==='object'?c:M(c,r,m,prof));o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=shadow&&Math.min(w,h,d)>.06;o.receiveShadow=true;p.add(o);return o
 }
 const up=V(0,1,0),tA=V(),tB=V()
 function beam(p,c,a,b,w=.2,d=w,{r=.55,m=.25,prof=paint,round=false,shadow=true}={}){
  tA.set(...a);tB.set(...b)
  const dir=tB.clone().sub(tA),len=dir.length()
  const o=new T.Mesh(round?cyl8:box,typeof c==='object'?c:M(c,r,m,prof))
  o.scale.set(w,len,d);o.position.copy(tA).add(tB).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
  o.castShadow=shadow&&Math.min(w,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function batch(root){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert(),buckets=new Map()
  const visit=p=>{for(const m of [...p.children]){if(m.isInstancedMesh||m.userData.keep)continue;if(m.isMesh){const k=m.geometry.uuid+m.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)}else visit(m)}}
  visit(root)
  for(const list of buckets.values()){
   if(list.length<3)continue
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true
   list.forEach((o,i)=>{m.setMatrixAt(i,inverse.clone().multiply(o.matrixWorld));o.removeFromParent()})
   m.computeBoundingSphere();root.add(m)
  }
 }
 const arr=v=>[v.x,v.y,v.z],P=(s,du=0,db=0)=>{const f=frame(s);return V(...f.p).addScaledVector(V(...f.u),du).addScaledVector(V(...f.b),db)}

 // ---- Ground.
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 const ground=new T.Mesh(new T.PlaneGeometry(1200,1200),lawn);ground.rotation.x=-pi/2;ground.receiveShadow=true;world.add(ground)
 const paving=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#d9d4ca'),roughness:.9}),2.4),{scale:.22,amount:.09,macro:.14,rough:.08,grime:[.5,.46,.4],seed:5})
 const asphalt=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#7b7d7d'),roughness:.93}),1.6),{scale:.3,amount:.12,macro:.2,rough:.05,grime:[.3,.3,.3],seed:9})
 const slab=(x0,x1,z0,z1,y=.012,mat=paving)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),mat);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 // Station floor, the walk under the track out to both spikes, the queue yard.
 {const o=new T.Mesh(new T.BoxGeometry(2*H+6,floorY,10.2),asphalt);o.position.set(0,floorY/2,-.55);o.receiveShadow=true;world.add(o)}
 slab(-62,62,-1.6,1.6,.01,paving)
 slab(station.entry[0]-15,station.entry[0]+1,-15,-4.2,.01)
 slab(-H-12,H+10,4.6,9,.01)
 const flora=foliage()
 for(let i=0;i<46;i++){const a=i*2.39,r=70+(i*37)%60;flora.tree(Math.cos(a)*r,0,Math.sin(a)*r*.8+18,8+(i*13)%7,i%5)}
 for(const [x,z] of [[14,-11],[20,-7],[-30,9],[30,10],[-14,12],[8,13]])flora.tree(x,0,z,7+Math.abs(x)%4,(x+40)%5)
 for(let i=0;i<10;i++)flora.bush(-40+i*8,.4,-6.5,1.5,.7,1.1)
 for(let i=0;i<110;i++){const t=i/110*pi*2;flora.crown(Math.cos(t)*230,-14,Math.sin(t)*200,34,30,30,260,14,[.62,.8,.52])}
 flora.build(world)

 // ---- Track: two running rails, the spine above them and the triangular
 // truss between, every part following the twist of the front spike.
 const trackM=M(yellow,.45,.35)
 class Rail extends T.Curve{
  constructor(du,db){super();this.du=du;this.db=db}
  getPoint(u,out=V()){const s=-geo.half+u*2*geo.half;return out.copy(P(s,this.du,this.db))}
 }
 const seg=Math.round(geo.half*2/.35)
 for(const [du,db,r] of [[0,-gauge,.075],[0,gauge,.075],[1.25,0,.22],[.12,-gauge,.11],[.12,gauge,.11]]){
  const m=new T.Mesh(new T.TubeGeometry(new Rail(du,db),seg,r,10,false),trackM);m.castShadow=true;m.receiveShadow=true;world.add(m)
 }
 {
  const truss=new T.Group();world.add(truss)
  for(let s=-geo.half+.6;s<geo.half-.3;s+=1.5){
   const a=arr(P(s,.12,-gauge)),b=arr(P(s,.12,gauge)),c=arr(P(s+.75,1.25)),c0=arr(P(s-.75,1.25))
   beam(truss,trackM,a,b,.07,.07,{round:true})
   beam(truss,trackM,a,c,.09,.09,{round:true});beam(truss,trackM,b,c,.09,.09,{round:true})
   beam(truss,trackM,a,c0,.08,.08,{round:true});beam(truss,trackM,b,c0,.08,.08,{round:true})
  }
  // LIM stators between the rails along the flat track, and the brake fins
  // in the station.
  for(let s=geo.limFrom;s<geo.limTo;s+=1.2)B(truss,0x34383b,s,railY+.02,0,1.08,.16,.3,{r:.5,m:.5})
  batch(truss)
 }
 // The tops: a buffer end plate on each hook.
 for(const sg of [-1,1]){const e=P(sg*(geo.half-.05),.5);B(world,yellow,e.x,e.y,e.z,.9,.9,1.5)}

 // ---- Supports.
 const steel=new T.Group();world.add(steel)
 const aquaM=M(aqua,.48,.3)
 const hang=(s,top)=>{const q=P(s,1.25);beam(steel,aquaM,arr(q),[q.x,top,q.z],.32,.32,{round:true})}
 // Portal frames over the flat track outside the station: inclined legs to
 // a crosshead, a hanger down to the spine.
 for(const x of [-26,-17.5,17.5,26]){
  const top=railY+3.4
  beam(steel,aquaM,[x,0,-4.2],[x,top,-.9],.42,.42,{round:true});beam(steel,aquaM,[x,0,4.2],[x,top,.9],.42,.42,{round:true})
  beam(steel,aquaM,[x,top,-1.4],[x,top,1.4],.5,.5);hang(x,top)
  for(const z of [-4.2,4.2])B(steel,0xb9b4aa,x,.15,z,1.1,.3,1.1,{prof:null})
 }
 // Each spike: a mast on the station side of the vertical, arms out to the
 // spine, four inclined legs at its foot.
 for(const sg of [-1,1]){
  const xv=sg*frame(geo.verticalFrom).p[0]
  const mx=xv-sg*3.1,twisted=sg>0
  if(twisted){
   // Twisted spike: a big aqua tube with arms.
   beam(steel,aquaM,[mx,0,0],[mx,height(geo.half)-2.5,0],1.25,1.25,{round:true})
  }else{
   // Straight spike: a square lattice mast.
   const w=.75
   for(const [dx,dz] of [[-w,-w],[w,-w],[w,w],[-w,w]])beam(steel,aquaM,[mx+dx,0,dz],[mx+dx,height(geo.half)-1.5,dz],.22,.22,{round:true})
   for(let y=1.5;y<height(geo.half)-2;y+=2.4){
    beam(steel,aquaM,[mx-w,y,-w],[mx+w,y+2.4,-w],.08,.08,{round:true});beam(steel,aquaM,[mx-w,y,w],[mx+w,y+2.4,w],.08,.08,{round:true})
    beam(steel,aquaM,[mx-w,y,-w],[mx-w,y+2.4,w],.08,.08,{round:true});beam(steel,aquaM,[mx+w,y,w],[mx+w,y+2.4,-w],.08,.08,{round:true})
   }
  }
  for(let k=0;k<6;k++){
   const s=sg*(geo.verticalFrom+2+k*(geo.verticalTo-geo.verticalFrom)/6)
   const q=P(s,1.25),y=q.y
   beam(steel,aquaM,[mx,y,0],arr(q),.36,.36,{round:true})
  }
  // Legs from the corners to the mast, and from the outside to the curve.
  for(const [dx,dz] of [[-6,-6],[-6,6],[6,-6],[6,6]])beam(steel,aquaM,[mx+dx,0,dz],[mx,17,0],.5,.5,{round:true})
  const curveMid=P(sg*(geo.curveFrom+geo.curveLen*.45),1.25)
  beam(steel,aquaM,[curveMid.x-sg*3,0,-5],arr(curveMid),.45,.45,{round:true});beam(steel,aquaM,[curveMid.x-sg*3,0,5],arr(curveMid),.45,.45,{round:true})
  const low=P(sg*(geo.curveFrom+2),1.25);hang(low.x,low.y+3.5)
  beam(steel,aquaM,[low.x,0,-3.6],[low.x,low.y+3.5,-.8],.4,.4,{round:true});beam(steel,aquaM,[low.x,0,3.6],[low.x,low.y+3.5,.8],.4,.4,{round:true})
  beam(steel,aquaM,[low.x,low.y+3.5,-1.2],[low.x,low.y+3.5,1.2],.45,.45)
  for(const [dx,dz] of [[-6,-6],[-6,6],[6,-6],[6,6],[0,0]])B(steel,0xb9b4aa,mx+dx,.15,dz,1.5,.3,1.5,{prof:null})
 }
 batch(steel)

 // ---- Station.
 const st=new T.Group();world.add(st)
 const roofY=7.6,gx0=-H-2.4,gx1=H+2.4
 // The yellow truss girder over the track, the track hung from it.
 const gTop=roofY-.35,gBot=railY+1.6
 beam(st,trackM,[gx0,gTop,0],[gx1,gTop,0],.45,.5);beam(st,trackM,[gx0,gBot,0],[gx1,gBot,0],.55,.7)
 for(let x=gx0,i=0;x<gx1-.1;x+=1.6,i++){beam(st,trackM,[x,gBot,0],[x+1.6,gTop,0],.22,.22);beam(st,trackM,[x+1.6,gBot,0],[x+1.6,gTop,0],.16,.16)}
 for(let x=gx0+.8;x<gx1;x+=2.4)beam(st,trackM,[x,gBot,0],[x,railY+1.25,0],.24,.24)
 // Roof on aqua columns.
 const roofM=M(0x8c9196,.7,.3)
 B(st,roofM,0,roofY+.1,-.3,gx1-gx0+1,.16,10.6)
 for(let x=gx0;x<=gx1+.01;x+=(gx1-gx0)/5){
  for(const z of [-5.25,4.6]){B(st,aqua,x,roofY/2,z,.34,roofY,.34);B(st,0xb9b4aa,x,.1,z,.6,.2,.6,{prof:null})}
  beam(st,trackM,[x,roofY-.25,-5.25],[x,roofY-.25,4.6],.3,.45)
 }
 // Row gates: a silver gate per row, lane rails behind.
 const silver=M(0xc9cdd1,.32,.85,null)
 const gates=[]
 for(let r=0;r<ROWS;r++){
  const x=rowX(r)+.3
  const g=new T.Group();g.position.set(x+.42,floorY,station.gateZ);st.add(g)
  B(g,silver,-.42,.55,0,.84,.05,.04);B(g,silver,-.42,1.02,0,.84,.05,.04);B(g,silver,-.8,.55,0,.04,.9,.04)
  for(let k=1;k<5;k++)B(g,silver,-k*.17,.78,0,.025,.44,.025)
  gates.push(g)
  // Lane dividers.
  const xd=x-.58
  B(st,silver,xd,floorY+1.02,(station.gateZ+station.walkZ)/2+.2,.05,.05,1.5);B(st,silver,xd,floorY+.5,station.gateZ-.02,.06,1.0,.06)
  B(st,silver,xd,floorY+.5,station.walkZ+.45,.06,1.0,.06)
 }
 // The grey block building at the front of the load side, benches on its wall.
 const cmu=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b4b4ae';g.fillRect(0,0,w,h);g.strokeStyle='#9c9c96';g.lineWidth=3;for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y/32)%2*32;x<w;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}})
 cmu.wrapS=cmu.wrapT=T.RepeatWrapping
 const block=station.block
 {const m=worldMapped(new T.MeshStandardMaterial({map:cmu,roughness:.9}),1.6);B(st,m,(block.x0+block.x1)/2,2.2,(block.z0+block.z1)/2,block.x1-block.x0,4.4,block.z0-block.z1)}
 for(const x of [-H+1.5,-1,3.5])B(st,0x9ea3a6,x,floorY+.42,-4.85,1.8,.08,.4,{m:.5})
 // Exit side: yellow railing, the bin shelf, the exit gate.
 const railM=M(0xe8b21c,.45,.4)
 const rz=station.railZ
 beam(st,railM,[-H-.4,floorY+1.05,rz],[station.booth.x-station.booth.w/2,floorY+1.05,rz],.06,.06,{round:true})
 beam(st,railM,[-H-.4,floorY+.55,rz],[station.booth.x-station.booth.w/2,floorY+.55,rz],.05,.05,{round:true})
 for(let x=-H-.4;x<station.booth.x-station.booth.w/2;x+=1.4)B(st,railM,x,floorY+.55,rz,.06,1.1,.06)
 const binM=M(0x6d7377,.6,.1)
 for(let x=-H+1;x<H-1;x+=.62){B(st,0x8d9396,x,floorY+.78,station.binZ+.08,.6,.04,.42,{m:.4});B(st,binM,x,floorY+.9,station.binZ+.08,.5,.2,.36)}
 const exitGate=new T.Group();exitGate.position.set(station.exitGate[0]+.45,floorY,station.exitGate[1]+.8);st.add(exitGate)
 B(exitGate,railM,0,.55,-.45,.05,.05,.9);B(exitGate,railM,0,1.02,-.45,.05,.05,.9);B(exitGate,railM,0,.78,-.88,.05,.5,.05)
 // Yellow safety lines along both platform edges; a striped plate at the front.
 const lineM=M(0xf2d21b,.7,0,null)
 B(st,lineM,0,floorY+.003,station.gateZ+.25,2*H,.01,.1);B(st,lineM,0,floorY+.003,station.exitZ+.25,2*H,.01,.1)
 const stripes=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#16181a';g.fillRect(0,0,w,h);g.fillStyle='#f2c81b';for(let x=-h;x<w;x+=36){g.beginPath();g.moveTo(x,h);g.lineTo(x+18,h);g.lineTo(x+18+h,0);g.lineTo(x+h,0);g.fill()}})
 {const o=new T.Mesh(new T.PlaneGeometry(2.4,.6),new T.MeshStandardMaterial({map:stripes,roughness:.6}));o.rotation.x=-pi/2;o.position.set(H+.3,floorY+.006,-.9);st.add(o)}
 // Ride sign at the queue entrance.
 {
  const t=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#3d3a38';g.fillRect(0,0,w,h);g.fillStyle='#e9e2d6';g.font='bold 96px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.fillText('POSSESSED',w/2,h*.48);g.font='28px Arial';g.fillText('MINIMUM HEIGHT 52 IN',w/2,h*.82)})
  const stone=new T.Mesh(new T.BoxGeometry(3.2,2.2,.7),[M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),new T.MeshStandardMaterial({map:t,roughness:.8}),M(0x6f6b67,.9,0,null)])
  const end=queuePath.at(queuePath.total);stone.position.set(end.x+1.5,1.1,end.z-2.2);stone.castShadow=true;world.add(stone)
 }
 // Queue rails both sides of the route.
 {
  const q=new T.Group();world.add(q)
  for(let u=0;u<queuePath.total-1;u+=1.4){
   const a=queuePath.at(u),b=queuePath.at(Math.min(queuePath.total,u+1.4))
   for(const side of [-.55,.55]){
    const off=p=>[p.x+Math.cos(p.heading)*side,floorY+.95,p.z-Math.sin(p.heading)*side]
    const pa=off(a),pb=off(b)
    beam(q,silver,pa,pb,.045,.045,{round:true,shadow:false})
    B(q,silver,pa[0],.5,pa[2],.05,.95,.05,{shadow:false})
   }
  }
  batch(q)
 }
 // ---- The booth: grey siding, teal corner posts, a big window over the
 // platform, the desk under it.
 const booth=new T.Group(),bo=station.booth;booth.position.set(bo.x,floorY,bo.z);world.add(booth)
 const siding=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#a4abae';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){g.fillStyle='#8c9396';g.fillRect(0,y,w,2);g.fillStyle='#b9c0c2';g.fillRect(0,y+2,w,2)}})
 siding.wrapS=siding.wrapT=T.RepeatWrapping
 const sideM=worldMapped(new T.MeshStandardMaterial({map:siding,roughness:.6}),1.2)
 const bw=bo.w,bd=bo.d,bh=2.7,sill=1.05,head=2.25
 // Walls: the -x wall (facing down the platform) and the -z wall (facing
 // the track) have big windows.
 B(booth,sideM,-bw/2,sill/2,0,.12,sill,bd);B(booth,sideM,-bw/2,(head+bh)/2,0,.12,bh-head,bd)
 B(booth,sideM,0,sill/2,-bd/2,bw,sill,.12);B(booth,sideM,0,(head+bh)/2,-bd/2,bw,bh-head,.12)
 B(booth,sideM,bw/2,bh/2,0,.12,bh,bd);B(booth,sideM,0,bh/2,bd/2,bw,bh,.12)
 B(booth,0x6e7478,0,bh+.08,0,bw+.4,.16,bd+.4)
 for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])B(booth,aqua,x*bw/2,bh/2,z*bd/2,.16,bh+.05,.16)
 const glass=new T.MeshPhysicalMaterial({color:0xcfe0e8,roughness:.05,transmission:.9,transparent:true,opacity:.18,depthWrite:false})
 for(const [x,z,w,d] of [[-bw/2,0,.03,bd-.2],[0,-bd/2,bw-.2,.03]]){const o=B(booth,glass,x,(sill+head)/2,z,w,head-sill,d,{shadow:false});o.userData.noAO=true}
 B(booth,0x3e4246,0,.02,0,bw-.1,.04,bd-.1)
 // The desk: a sloped face under the -x window, drawn live from desk.js.
 const deskCanvas=document.createElement('canvas');deskCanvas.width=1110;deskCanvas.height=600
 const deskTex=new T.CanvasTexture(deskCanvas);deskTex.colorSpace=T.SRGBColorSpace;deskTex.anisotropy=8
 const deskW=1.2,deskH=deskW/1.85
 const deskFace=new T.Mesh(new T.PlaneGeometry(deskW,deskH),new T.MeshStandardMaterial({map:deskTex,roughness:.55,metalness:.1,emissive:0xffffff,emissiveMap:deskTex,emissiveIntensity:.12}))
 const deskTilt=.55
 deskFace.position.set(-bw/2+.48,.98,-.15);deskFace.rotation.set(0,pi/2,0);deskFace.rotateX(-pi/2+deskTilt)
 booth.add(deskFace)
 // Housing: a sloped top under the face, on a cabinet.
 const lid=B(booth,0x5d6266,0,0,0,deskW+.06,deskH+.06,.05)
 lid.quaternion.copy(deskFace.quaternion);lid.position.copy(deskFace.position).add(V(0,0,-.03).applyQuaternion(deskFace.quaternion))
 const lowY=deskFace.position.y-Math.cos(deskTilt)*deskH/2
 B(booth,0x5d6266,-bw/2+.48,lowY/2,-.15,Math.sin(deskTilt)*deskH+.04,lowY,deskW+.06)
 const opSpot=V(bo.x-bw/2+1.05,floorY,bo.z-.15)

 // ---- The train.
 const cars=[]
 const frameM=M(magenta,.42,.35),seatM=M(purple,.5,.1),harnM=M(orange,.5,.05),darkM=M(0x2a2d30,.6,.4),wheelM=M(0x3a3e40,.8,0,null)
 const hingeY=1.69
 for(let k=0;k<CARS;k++){
  const car=new T.Group();world.add(car)
  // Chassis on the rails, wheels on each rail.
  B(car,darkM,0,-.12,0,1.85,.34,.9)
  for(const x of [-.65,.65])for(const z of [-gauge,gauge]){const w=new T.Mesh(cyl,wheelM);w.scale.set(.16,.1,.16);w.rotation.x=pi/2;w.position.set(x,.08,z);car.add(w)}
  // Magenta frame: a crossbeam with arched legs to the seat beam.
  B(car,frameM,0,-.5,0,1.9,.26,.5)
  for(const x of [-.82,.82]){beam(car,frameM,[x,-.5,0],[x,-1.55,-.85],.18,.22);beam(car,frameM,[x,-.5,0],[x,-1.55,.85],.18,.22)}
  B(car,frameM,0,-1.62,0,2.0,.2,1.9)
  if(k===0)for(const z of [-.55,.55]){const l=new T.Mesh(cyl,new T.MeshStandardMaterial({color:0xfff6e0,emissive:0xfff2d0,emissiveIntensity:1.5}));l.scale.set(.07,.05,.07);l.rotation.z=pi/2;l.position.set(1.01,-.5,z);car.add(l)}
  const seats=[]
  for(let row=0;row<2;row++)for(let a=0;a<2;a++){
   const seat=new T.Group();seat.position.set(row?-.56:.56,-seatDrop,seatZ(a));seat.rotation.y=pi/2;car.add(seat)
   // Seat shell in seat space: pan, back, head bumpers.
   B(seat,seatM,0,.86,.22,.5,.1,.5);B(seat,seatM,0,1.35,-.04,.54,1.0,.1);B(seat,seatM,0,1.92,-.04,.32,.2,.12)
   for(const d of [-1,1])B(seat,M(0xb9bdc0,.4,.6),d*.3,1.72,.05,.08,.3,.22)
   B(seat,frameM,0,1.98,-.1,.3,.14,.25)
   const harness=new T.Group();harness.position.set(0,hingeY,.105);seat.add(harness)
   // Over-the-shoulder yoke: the hinge bar behind the head, a pad over
   // each shoulder, the grips and crossbar at the lap.
   for(const d of [-1,1]){beam(harness,harnM,[d*.19,.1,-.1],[d*.21,-.05,.17],.075,.11);beam(harness,harnM,[d*.21,-.05,.17],[d*.21,-.34,.52],.085,.13)}
   B(harness,harnM,0,.12,-.12,.44,.12,.12);B(harness,harnM,0,-.42,.5,.36,.12,.12)
   seats.push({seat,harness,row,a})
  }
  cars.push({car,seats})
 }
 // ---- People.
 const pool=new Map(),freeFigs=[]
 function fig(key,variant){
  let f=pool.get(key)
  if(!f){f=freeFigs.pop()||new Person(variant);world.add(f.root);pool.set(key,f)}
  f.setVariant(variant);f.root.visible=true;f.used=true
  return f
 }
 const riderFigs=Array.from({length:ROWS*2},()=>new Person(0))
 riderFigs.forEach((f,i)=>{cars[Math.floor(i/4)].seats[i%4].seat.add(f.root)})
 const crewFigs=[0,1].map(i=>{const f=new Person(crewVariant('crew')+2*i);world.add(f.root);return f})
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Camera.
 const look={yaw:0,pitch:0,dist:1}
 let mode='booth',width=0,height2=0,lastScale=0,last=performance.now(),seatPick=1
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height2&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height2=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V()
 function carMatrix(s){
  const f=frame(s)
  X.set(...f.t);Y.set(...f.u);Z.set(...f.b)
  tmpM.makeBasis(X,Y,Z).setPosition(...f.p)
  return tmpM
 }
 function camera(s,role){
  cam.fov=55
  if(mode==='booth'){
   // Standing back from the desk: the whole desk below, the platform
   // through the window above it.
   const e=V(opSpot.x+.38,floorY+1.68,opSpot.z)
   cam.position.copy(e)
   const yaw=-pi/2+look.yaw,pitch=-.5+look.pitch
   cam.lookAt(e.x+Math.sin(yaw)*Math.cos(pitch),e.y+Math.sin(pitch),e.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=Math.max(66,2*Math.atan(Math.tan(.5)/cam.aspect)*180/pi)*look.dist**.3
  }else if(mode==='platform'){
   // The attendant's own eyes; anyone else stands at the front of the
   // load side, a step behind the attendant's post.
   const c=s.crews[0],me=role==='attendant'
   const e=me?V(c.x,floorY+1.64,c.z):V(H+1.2,floorY+1.95,-1.25)
   cam.position.copy(e)
   const yaw=(me&&c.state==='checking'?pi/2:-pi/2-.06)+look.yaw,pitch=-.14+look.pitch
   cam.lookAt(e.x+Math.sin(yaw),e.y+Math.sin(pitch),e.z+Math.cos(yaw))
  }else if(mode==='pov'){
   // Front row, chosen seat; riders' eyes, facing the way the cars face.
   const row=0,a=seatPick,k=0
   const m=carMatrix(carAt(s.train.s,k))
   const eye=V(.56+.17,-seatDrop+1.57,seatZ(a)).applyMatrix4(m)
   const f=frame(carAt(s.train.s,k)),fwd=V(...f.t),upv=V(...f.u)
   const dir=fwd.clone().applyAxisAngle(upv,look.yaw).applyAxisAngle(V(...f.b),look.pitch)
   cam.position.copy(eye);cam.up.copy(upv);cam.lookAt(eye.clone().add(dir));cam.fov=88
   cam.updateProjectionMatrix();return
  }else if(mode==='offride'){
   // Far enough out on the exit side to see both spikes.
   cam.fov=50
   const half=Math.tan(cam.fov/2*pi/180),reach=Math.max(66/(half*cam.aspect),48/half)
   const e=V(-3+look.yaw*40,1.7,reach*look.dist)
   cam.position.copy(e);cam.lookAt(0,24+look.pitch*30,0)
  }else if(mode==='follow'){
   const s0=s.train.s,f=frame(s0),c=V(...f.p).addScaledVector(V(...f.u),-1.8)
   const back=V(-Math.cos(look.yaw)*16*look.dist,4+look.pitch*20,Math.sin(look.yaw)*16*look.dist+12*look.dist)
   cam.position.copy(c).add(back);cam.lookAt(c)
  }else{
   const r=70*look.dist,a=look.yaw+.6
   cam.position.set(Math.sin(a)*r,18+look.pitch*60,Math.cos(a)*r);cam.lookAt(0,16,0)
  }
  cam.up.set(0,1,0)
  cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let deskStamp='',deskAt=0
 function paintDesk(s,ui,t){
  const L=lamps(s,t),key=JSON.stringify([L,[...(ui.pressed||[])],s.desk,ui.page,Math.floor(t*2)])
  if(key===deskStamp&&t-deskAt<1)return
  deskStamp=key;deskAt=t
  const g=deskCanvas.getContext('2d'),w=deskCanvas.width,h=deskCanvas.height
  drawDesk(g,w,h,{lamps:L,pressed:ui.pressed,desk:s.desk})
  // PanelView 550 bezel, keypad and screen.
  const r=hmiRect
  g.fillStyle='#202426';g.fillRect(r.x*w,r.y*h,r.w*w,r.h*h)
  g.save();g.translate((r.x+.02)*w,(r.y+.05)*h)
  drawHMI(g,r.w*w*.6,r.h*h*.72,s,ui.page||0)
  g.restore()
  g.fillStyle='#3d78c8'
  for(let i=0;i<5;i++)g.fillRect((r.x+.02+i*.042)*w,(r.y+r.h*.82)*h,.035*w,.035*h)
  g.fillStyle='#454a4e'
  for(let i=0;i<12;i++)g.fillRect((r.x+r.w*.68+(i%3)*.032)*w,(r.y+.04+Math.floor(i/3)*.05)*h,.026*w,.038*h)
  deskTex.needsUpdate=true
 }
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time
  camera(s,role)
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  const solar=pi*((s.hour??12)-5.5)/15,sunlight=sky.material.uniforms.sun.value
  sunlight.set(-Math.cos(solar),Math.max(.06,.91*Math.sin(solar)),.43).normalize()
  sun.color.setRGB(1,.6+.32*day,.36+.47*day)
  sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.18+.25*day
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  // Train: each car at its own track address.
  const tr=s.train
  for(let k=0;k<CARS;k++){
   const c=cars[k],m=carMatrix(carAt(tr.s,k))
   c.car.matrixAutoUpdate=false;c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
  }
  const g=1+(tr.thrust?Math.abs(tr.thrust)/9.81*.5:0)
  // Seats and riders.
  for(let r=0;r<ROWS;r++)for(let a=0;a<2;a++){
   const x=s.seats[r][a],c=cars[r>>1].seats[(r&1)*2+a],f=riderFigs[r*2+a]
   c.harness.rotation.x=-x.h*1.34
   const p=x.p
   const show=p&&(p.st==='seated'||p.st==='riding'||p.st==='sitting')
   f.root.visible=!!show&&!(mode==='pov'&&r===0&&a===seatPick)
   if(show){
    const walk=p.st==='sitting'?1-smooth((t-p.sitAt)/.9):0
    poseRider(f,{p,ticket:p.id,t,bar:1-x.h,walk,g,lean:0,look:0,moving:false,phase:0})
   }
  }
  // Guests off the train.
  for(const f of pool.values())f.used=false
  const place=(key,p,x,z,heading,moving,phase)=>{
   const f=fig(key,lookFor(p.id,p));f.root.position.set(x,floorY,z);f.root.rotation.y=heading
   if(moving)walkPose(f,phase,1);else standPose(f,t,p.id)
  }
  for(const p of s.line?.people||[]){
   const q=queuePath.at(p.d);if(Math.hypot(q.x-cam.position.x,q.z-cam.position.z)>70)continue
   place(p.id,p,q.x,q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))
  }
  for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p.id,p,q.x,q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))}
  for(const lane of s.lanes)for(const p of lane)place(p.id,p,p.pos[0],p.pos[1],0,false,0)
  for(const p of s.walkers){
   if(p.st==='sitting'||!p.pos)continue
   place(p.id,p,p.pos[0],p.pos[1],p.heading??0,!!p.moving,(p.walked=(p.walked||0)+(p.moving?ms/1000*7.5:0)))
  }
  for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
  // Crew.
  s.crews.forEach((c,i)=>{
   const f=crewFigs[i],sg=s.signals[i]
   f.root.visible=!(role==='attendant'&&i===0&&mode==='platform')
   f.root.position.set(c.x,floorY,c.z)
   const signalling=c.state==='signal'&&sg.state!=='none'
   f.root.rotation.y=signalling?Math.atan2(station.booth.x-c.x,station.booth.z-c.z):c.state==='checking'&&!c.moving?(c.side?pi:0):c.heading||0
   crewPose(f,{reach:c.state==='checking'&&!c.moving?.8:0,seat:-1,swing:c.moving?Math.sin(t*7):0,stride:c.moving?1:0,
    signal:signalling?(sg.state==='clear'?'clear':'stop'):'',signalT:t-sg.at},t)
  })
  opFig.root.visible=mode!=='booth'
  opFig.root.position.copy(opSpot);opFig.root.rotation.y=-pi/2
  crewPose(opFig,{reach:.2,seat:-1},t)
  // Gates.
  gates.forEach(g=>g.rotation.y=-1.35*smooth(s.gates.entrance))
  exitGate.rotation.y=1.4*smooth(s.gates.exit)
  if(mode==='booth'||mode==='free'||mode==='platform')paintDesk(s,ui,t)
  sky.position.copy(cam.position)
  const wide=mode==='offride'||mode==='free'||mode==='follow'
  followShadow(sun,wide?V(0,10,0):V(cam.position.x-2,cam.position.y,cam.position.z),wide?70:22)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,160)
  post.render(ms,now/1000)
 }
 const ray=new T.Raycaster()
 return {
  draw,cam,renderer,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  setSeat(a){seatPick=a},
  drag(dx,dy){look.yaw-=dx*.004;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.3,Math.min(2.5,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  // A control on the booth desk under the pointer.
  pick(nx,ny){
   if(mode!=='booth')return null
   ray.setFromCamera(new T.Vector2(nx,ny),cam)
   const hit=ray.intersectObject(deskFace)[0]
   if(!hit?.uv)return null
   return deskHit(hit.uv.x,1-hit.uv.y)
  }
 }
}
