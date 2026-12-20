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
import {geo,frame,railY,floorY,CARS,carAt,pitch,height,ends} from './track.js'
import {ROWS,rowX,seatZ,station} from './sim.js'
import {drawDesk,drawHMI,lamps,deskHit,screen as hmiRect} from './desk.js'
import {path as queuePath} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const H=geo.stationHalf
const gauge=.56          // rail centre to each running rail
const harnessOpen=2.2   // open harnesses stand almost straight up (off-ride close-ups)
const chord=gauge-.17     // the chord tubes, inboard of the rails (road wheels ride on top)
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
 const front=station.front
 {const o=new T.Mesh(new T.BoxGeometry(front+H+3,floorY,10.2),asphalt);o.position.set((front-H-3)/2,floorY/2,-.55);o.receiveShadow=true;world.add(o)}
 // Gravel under the track outside the station, as in the POV.
 const gravelTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#6a6964';g.fillRect(0,0,256,256)
  let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647
  for(let i=0;i<11000;i++){const v=55+rnd()*115|0;g.fillStyle=`rgb(${v},${v-2},${v-6})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2.5,1+rnd()*2.5)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t})()
 const gravel=worldMapped(new T.MeshStandardMaterial({map:gravelTex,roughness:1}),1.4)
 slab(front,62,-2.7,2.7,.02,gravel);slab(-62,-H-3,-2.7,2.7,.02,gravel)
 slab(station.entry[0]-15,station.entry[0]+1,-15,-4.2,.01)
 slab(-H-12,H+10,4.6,9,.01)
 const flora=foliage()
 for(let i=0;i<46;i++){const a=i*2.39,r=70+(i*37)%60;flora.tree(Math.cos(a)*r,0,Math.sin(a)*r*.8+18,8+(i*13)%7,i%5)}
 for(const [x,z] of [[14,-11],[20,-7],[-30,9],[30,10],[-14,12],[8,13]])flora.tree(x,0,z,7+Math.abs(x)%4,(x+40)%5)
 for(let i=0;i<10;i++)flora.bush(-40+i*8,.4,-6.5,1.5,.7,1.1)
 for(let i=0;i<110;i++){const t=i/110*pi*2;flora.crown(Math.cos(t)*230,-14,Math.sin(t)*200,34,30,30,260,14,[.62,.8,.52])}
 flora.build(world)

 // ---- Track (off-ride close-ups): a box truss over the running rails,
 // yellow chords and Warren webs on both sides, a dark grey plate along the
 // spine face (the top on the flat, the station side on the spikes); every
 // part follows the twist of the front spike.
 const trackM=M(yellow,.45,.35),deckM=M(0x3a3e41,.7,.4)
 class Rail extends T.Curve{
  constructor(du,db){super();this.du=du;this.db=db}
  getPoint(u,out=V()){const s=ends[0]+u*(ends[1]-ends[0]);return out.copy(P(s,this.du,this.db))}
 }
 const seg=Math.round((ends[1]-ends[0])/.35)
 const tw=.62 // truss half width at the chords
 for(const [du,db,r] of [[0,-gauge,.075],[0,gauge,.075],[.16,-tw,.085],[.16,tw,.085],[1.22,-tw,.085],[1.22,tw,.085]]){
  const m=new T.Mesh(new T.TubeGeometry(new Rail(du,db),seg,r,8,false),trackM);m.castShadow=true;m.receiveShadow=true;world.add(m)
 }
 // The dark plate on the spine face, as a ribbon.
 {
  const n=seg,pos=[],idx=[]
  for(let i=0;i<=n;i++){const s=ends[0]+i/n*(ends[1]-ends[0]);for(const db of [-tw-.04,tw+.04])pos.push(...arr(P(s,1.3,db)))}
  for(let i=0;i<n;i++){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x3a3e41,roughness:.7,metalness:.4,side:T.DoubleSide}));m.castShadow=true;m.receiveShadow=true;world.add(m)
 }
 {
  const truss=new T.Group();world.add(truss)
  const bay=1.25
  for(let s=ends[0]+.3,i=0;s<ends[1]-.2;s+=bay,i++){
   // Webs: a Warren diagonal each side, alternating; bottom and top cross
   // members; the rail brackets down from the bottom chords.
   const z=i%2?1:-1
   for(const db of [-tw,tw]){
    beam(truss,trackM,arr(P(s,.16,db)),arr(P(s+bay,1.22,db)),.07,.07,{round:true})
    beam(truss,trackM,arr(P(s,.16,db)),arr(P(s,1.22,db)),.06,.06,{round:true})
    beam(truss,trackM,arr(P(s,.16,db)),arr(P(s,0,db*gauge/tw)),.09,.07)
   }
   beam(truss,trackM,arr(P(s,.16,-tw)),arr(P(s,.16,tw)),.08,.08,{round:true})
   if(i%2)beam(truss,trackM,arr(P(s,.16,-tw*z)),arr(P(s+bay,.16,tw*z)),.05,.05,{round:true})
  }
  // LIM stators between the rails along the flat track.
  for(let s=geo.limFrom;s<geo.limTo;s+=1.2)for(const z of [-.09,.09])B(truss,0x34383b,s,railY+.04,z,1.08,.16,.12,{r:.5,m:.5})
  batch(truss)
 }
 // Each top ends square: an end frame and a plate over the truss end.
 for(const e of ends){
  const f=frame(e),c=P(e,.6),dir=V(...f.t).multiplyScalar(Math.sign(e))
  const cap=new T.Mesh(box,trackM);cap.scale.set(1.45,1.5,.14)
  cap.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(...f.b),V(...f.u),dir))
  cap.position.copy(c).addScaledVector(dir,.05);cap.castShadow=true;world.add(cap)
 }

 // ---- Supports (off-ride video): aqua steel tube, flanged at the joints.
 const steel=new T.Group();world.add(steel)
 const aquaM=M(aqua,.42,.3),darkSteel=M(0x3b4044,.6,.45),concrete=M(0xb9b4aa,.85,0,null)
 const cyl20=new T.CylinderGeometry(.5,.5,1,22),ring=new T.CylinderGeometry(.5,.5,1,22)
 function tube(a,b,d,flanges=[]){
  tA.set(...a);tB.set(...b)
  const dir=tB.clone().sub(tA),len=dir.length();dir.normalize()
  const o=new T.Mesh(cyl20,aquaM);o.scale.set(d,len,d);o.position.copy(tA).add(tB).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(up,dir);o.castShadow=o.receiveShadow=true;steel.add(o)
  for(const f of flanges){const r=new T.Mesh(ring,aquaM);r.scale.set(d*1.22,.08,d*1.22);r.quaternion.copy(o.quaternion);r.position.copy(tA).addScaledVector(dir,len*f);r.castShadow=true;steel.add(r)}
  return o
 }
 const footing=(x,z,w=1.8)=>B(steel,concrete,x,.18,z,w,.36,w,{prof:null})
 // The space the train sweeps: rails, truss, cars and riders' legs, sampled.
 const swept=[]
 for(let s=ends[0];s<=ends[1];s+=.5)for(let du=-3.9;du<=1.5;du+=.45)for(let db=-1.35;db<=1.36;db+=.45)swept.push(P(s,du,db))
 const cell=2,grid=new Map(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell)
 for(const p of swept){const k=key(p.x,p.y,p.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(p)}
 // Does a member from a to b (diameter d) come within 0.4 m of the train?
 function blocked(a,b,d){
  const A=V(...a),Bv=V(...b),n=Math.ceil(A.distanceTo(Bv)/.3),q=V()
  for(let i=0;i<=n;i++){
   q.lerpVectors(A,Bv,i/n)
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    const list=grid.get(key(q.x+dx*cell,q.y+dy*cell,q.z+dz*cell));if(!list)continue
    for(const p of list)if(p.distanceTo(q)<d/2+.4)return true
   }
  }
  return false
 }
 // Along the flat track outside the station (POV): vertical aqua I-columns
 // both sides, a dark crossbeam over the track, the track hung from it, a
 // grating catwalk each side.
 const hang=(s,top)=>{const q=P(s,1.3);beam(steel,aquaM,arr(q),[q.x,top,q.z],.3,.3,{round:true})}
 const column=(x,z,top)=>{
  for(const f of [-.15,.15])B(steel,aquaM,x,top/2,z+f,.36,top,.03)
  B(steel,aquaM,x,top/2,z,.03,top,.3);B(steel,concrete,x,.07,z,.7,.14,.7,{prof:null})
 }
 const crossY=railY+1.95
 for(const sg of [-1,1]){
  const x0=station.front,x1=geo.flat+1
  const xs=[];for(let x=x0+.15;x<=x1;x+=(x1-x0)/3)xs.push(sg*x)
  xs.forEach((x,i)=>{
   column(x,-2.05,crossY);column(x,i||sg<0?2.05:1.3,crossY)
   beam(steel,darkSteel,[x,crossY+.15,-2.2],[x,crossY+.15,2.2],.3,.36);hang(x,crossY)
  })
  for(const z of [-1.55,1.55]){
   const a=sg*x0,b=sg*x1
   B(steel,darkSteel,(a+b)/2,crossY+.36,z,Math.abs(b-a),.05,.9)
   beam(steel,darkSteel,[a,crossY+1.4,z+Math.sign(z)*.43],[b,crossY+1.4,z+Math.sign(z)*.43],.05,.05,{round:true})
   for(let x=Math.min(a,b);x<=Math.max(a,b);x+=1.8)B(steel,darkSteel,x,crossY+.9,z+Math.sign(z)*.43,.05,1.05,.05)
  }
 }
 // A portal over the lower pull-up: inclined legs from both sides to a
 // crosshead above the truss, a hanger down to the spine.
 function portal(s){
  const q=P(s,1.3),top=q.y+2.2,x=q.x
  for(const z of [-1,1]){tube([x,0,z*4.2],[x,top,z*1.1],.62,[.5]);footing(x,z*4.2,1.4)}
  tube([x,top,-1.4],[x,top,1.4],.7);hang(s,top)
 }
 // Spike towers on the station side of each vertical. A column to the
 // tower top with arms to the truss; below where the pull-up crosses under
 // it the column splits into two legs that straddle the train.
 function arms(sg,xc,y0,y1){
  for(let y=y0;y<=y1+.01;y+=(y1-y0)/3){
   // The point on the spine face at this height.
   const side=sg>0?geo.front:geo.rear
   const s=sg*(side.verticalFrom+(y-(railY+side.rise)))
   const q=P(s,1.3)
   tube([xc,y,0],[q.x,q.y,0],.5);tube([xc,y-.6,0],[q.x,q.y,0],.3)
  }
 }
 function platform(xc,y,w){
  B(steel,darkSteel,xc,y,0,w,.08,w,{m:.5})
  for(const [dx,dz,l,a] of [[0,-w/2,w,0],[0,w/2,w,0],[-w/2,0,w,1],[w/2,0,w,1]]){
   const ax=a?0:l/2,az=a?l/2:0
   beam(steel,M(0xd8dadb,.5,.6,null),[xc+dx-ax,y+1.1,dz-az],[xc+dx+ax,y+1.1,dz+az],.05,.05,{round:true})
   beam(steel,M(0xd8dadb,.5,.6,null),[xc+dx-ax,y+.55,dz-az],[xc+dx+ax,y+.55,dz+az],.04,.04,{round:true})
  }
 }
 for(const sg of [-1,1]){
  const side=sg>0?geo.front:geo.rear,twisted=sg>0
  const xv=frame(sg*side.verticalFrom).p[0]
  const xc=xv-sg*(1.3+1.05)  // column centre, clear of the spine plate
  const top=twisted?33.5:36,merge=twisted?21:19.5,d=twisted?1.0:1.1
  // Column to the top, flanged every few metres, a cap on top.
  const fl=[];for(let y=merge+3;y<top;y+=4.2)fl.push((y-merge)/(top-merge))
  tube([xc,merge,0],[xc,top,0],d,fl);B(steel,aquaM,xc,top+.05,0,d*1.15,.1,d*1.15)
  arms(sg,xc,merge+4,top-.5)
  if(twisted){
   // Twisted spike (off-ride): a ladder of two legs closing in to the
   // column, joined by tube rungs; a platform where they meet.
   const w=4.8
   for(const z of [-1,1]){tube([xc,0,z*w],[xc,merge,z*.35],.85,[.25,.5,.75]);footing(xc,z*w)}
   for(const y of [3.5,8,12.5,16.5]){
    const k=1-y/merge,z=w*k+.35*(1-k)
    if(!blocked([xc,y,-z],[xc,y,z],.6))tube([xc,y,-z],[xc,y,z],.6,[.15,.85])
   }
   platform(xc,merge+.4,3.2)
  }else{
   // Straight spike: two great inclined legs from the station side up to
   // the column, a cross tube between them.
   const run=11,w=5.2
   for(const z of [-1,1]){tube([xc-sg*run,0,z*w],[xc,merge,z*.4],1.25,[.3,.62]);footing(xc-sg*run,z*w,2.2)}
   for(const y of [5,9.5,14]){
    const k=y/merge,x=xc-sg*run*(1-k),z=w*(1-k)+.4*k
    if(!blocked([x,y,-z],[x,y,z],.8)){tube([x,y,-z],[x,y,z],.8,[.12,.88]);break}
   }
   platform(xc,merge+.4,3.4)
  }
  // Caged ladder up the tower face away from the train.
  const lz=-.95
  beam(steel,M(0xd8dadb,.5,.6,null),[xc-sg*.7,merge+.5,lz-.2],[xc-sg*.7,top,lz-.2],.05,.05,{round:true})
  beam(steel,M(0xd8dadb,.5,.6,null),[xc-sg*.7,merge+.5,lz+.2],[xc-sg*.7,top,lz+.2],.05,.05,{round:true})
  // Portals over the lower pull-up.
  for(const f of [.12,.3])portal(sg*(side.curveFrom+side.curveLen*f))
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
 // The front edge (POV, off-ride): a CAUTION DROP OFF mat across the end
 // of the platform, a curb and the step down to gravel, a yellow light
 // curtain post on each front column.
 {
  const mat=canvasTex(512,64,(g,w,h)=>{g.fillStyle='#141516';g.fillRect(0,0,w,h);g.fillStyle='#f2c81b';g.font='bold 26px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
   g.fillText('DROP OFF   CAUTION   DROP OFF',w/2,h*.36);for(let x=12;x<w;x+=44)g.fillRect(x,h*.68,26,8)})
  const o=new T.Mesh(new T.PlaneGeometry(2.95,.42),new T.MeshStandardMaterial({map:mat,roughness:.8}));o.rotation.set(-pi/2,0,pi/2);o.position.set(station.front-.27,floorY+.006,-.38);st.add(o)
  B(st,M(0xc6c1b7,.85,0,null),station.front-.04,floorY/2+.004,-.55,.08,floorY+.01,10.2,{prof:null})
  for(const z of [-1.82,1.08]){B(st,M(0xf2c21a,.5,.1,null),station.front-.06,floorY+1.05,z,.07,1.7,.07);B(st,0x15171a,station.front-.06,floorY+1.05,z-Math.sign(z)*.04,.035,1.55,.012)}
  B(st,0x1d2022,station.front-.08,floorY+3.3,1.3,.16,.28,.2)
  // Grey metal bench on the block wall by the front row.
  const bx=H+.95
  B(st,0x9ea3a6,bx,floorY+.44,-2.12,1.5,.06,.32,{m:.5})
  for(let k=0;k<10;k++)B(st,0x9ea3a6,bx-.66+k*.147,floorY+.21,-2.12,.025,.42,.025,{m:.5,shadow:false})
 }
 // The attendants' cages at the back of the platform (the player): mesh
 // on three sides, open towards the booth; the ENABLE push station on the
 // load-side cage.
 {
  const mesh=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#d9d6cf';g.lineWidth=3;for(let i=0;i<=w;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}})
  mesh.wrapS=mesh.wrapT=T.RepeatWrapping
  const meshM=worldMapped(new T.MeshStandardMaterial({map:mesh,transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.5,metalness:.6}),.5)
  const postM=M(0xe8b21c,.45,.4),ch=2.15
  station.cages.forEach((k,i)=>{
   const y0=floorY
   for(const [x,z] of [[k.x0,k.z0],[k.x1,k.z0],[k.x0,k.z1],[k.x1,k.z1]])B(st,postM,x,y0+ch/2,z,.06,ch,.06)
   for(const y of [y0+.06,y0+1.1,y0+ch])for(const [a,b] of [[[k.x0,k.z0],[k.x0,k.z1]],[[k.x0,k.z0],[k.x1,k.z0]],[[k.x0,k.z1],[k.x1,k.z1]]])beam(st,postM,[a[0],y,a[1]],[b[0],y,b[1]],.045,.045)
   // Mesh on the back and both long sides; the +x side is the way in.
   const panel=(x,z,w,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,ch-.1,d),meshM);o.position.set(x,y0+ch/2,z);o.castShadow=true;st.add(o)}
   panel(k.x0,(k.z0+k.z1)/2,.01,k.z1-k.z0);panel((k.x0+k.x1)/2,k.z0,k.x1-k.x0,.01);panel((k.x0+k.x1)/2,k.z1,k.x1-k.x0,.01)
   if(i===0){
    // ENABLE: a yellow push station on the inner post, green button.
    const zx=k.x1-.05,zz=k.z1-.02
    B(st,0xf2c21a,zx,y0+1.18,zz-.02,.12,.2,.1,{prof:null})
    const b=new T.Mesh(cyl,M(0x2fbf4f,.35,.1,null));b.scale.set(.032,.035,.032);b.rotation.x=pi/2;b.position.set(zx,y0+1.2,zz+.045);st.add(b)
    const lbl=canvasTex(128,48,(g,w,h)=>{g.fillStyle='#f2c21a';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font='bold 30px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('ENABLE',w/2,h/2)})
    const t=new T.Mesh(new T.PlaneGeometry(.11,.04),new T.MeshStandardMaterial({map:lbl,roughness:.7}));t.position.set(zx,y0+1.11,zz+.031);st.add(t)
   }
  })
 }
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
 // Silver corrugated siding with horizontal ribs (POV), wrapping a rounded
 // corner where the platform wall meets the track wall.
 const siding=canvasTex(128,128,(g,w,h)=>{for(let y=0;y<h;y++){const v=Math.round(168+38*Math.sin(y/h*16*2*pi));g.fillStyle=`rgb(${v},${v+4},${v+6})`;g.fillRect(0,y,w,1)}})
 siding.wrapS=siding.wrapT=T.RepeatWrapping
 const sideM=worldMapped(new T.MeshStandardMaterial({map:siding,roughness:.42,metalness:.55}),1.2)
 const sideM2=worldMapped(new T.MeshStandardMaterial({map:siding,roughness:.42,metalness:.55,side:T.DoubleSide}),1.2)
 const bw=bo.w,bd=bo.d,bh=2.7,sill=1.0,head=2.15,cr=.4
 // Walls: windows in the -x wall (down the platform) and the -z wall (the
 // track); the corner between them is rounded.
 const wallX=(z0,z1,w0,w1)=>{const x=-bw/2,zc=(a,b)=>(a+b)/2
  B(booth,sideM,x,sill/2,zc(z0,z1),.12,sill,z1-z0);B(booth,sideM,x,(head+bh)/2,zc(z0,z1),.12,bh-head,z1-z0)
  B(booth,sideM,x,(sill+head)/2,zc(z0,w0),.12,head-sill,w0-z0);B(booth,sideM,x,(sill+head)/2,zc(w1,z1),.12,head-sill,z1-w1)}
 const wallZ=(x0,x1,w0,w1)=>{const z=-bd/2,xc=(a,b)=>(a+b)/2
  B(booth,sideM,xc(x0,x1),sill/2,z,x1-x0,sill,.12);B(booth,sideM,xc(x0,x1),(head+bh)/2,z,x1-x0,bh-head,.12)
  B(booth,sideM,xc(x0,w0),(sill+head)/2,z,w0-x0,head-sill,.12);B(booth,sideM,xc(w1,x1),(sill+head)/2,z,x1-w1,head-sill,.12)}
 const winX=[-bd/2+cr+.05,1.05],winZ=[-bw/2+cr+.05,1.3]
 wallX(-bd/2+cr,bd/2,...winX);wallZ(-bw/2+cr,bw/2,...winZ)
 {const o=new T.Mesh(new T.CylinderGeometry(cr,cr,bh,14,1,true,pi,pi/2),sideM2);o.position.set(-bw/2+cr,bh/2,-bd/2+cr);o.castShadow=o.receiveShadow=true;booth.add(o)}
 B(booth,sideM,bw/2,bh/2,0,.12,bh,bd);B(booth,sideM,0,bh/2,bd/2,bw,bh,.12)
 B(booth,0x8a9094,0,bh+.06,0,bw+.16,.12,bd+.16)
 for(const [x,z] of [[1,-1],[1,1],[-1,1]])B(booth,aqua,x*bw/2,bh/2,z*bd/2,.16,bh+.05,.16)
 // Light window frames, the glass, a dome camera on the corner.
 const frameW=M(0xdadcdb,.5,.2,null)
 for(const [a,b] of [winX]){for(const y of [sill,head])B(booth,frameW,-bw/2-.07,y,(a+b)/2,.05,.07,b-a+.07);for(const z of [a,b])B(booth,frameW,-bw/2-.07,(sill+head)/2,z,.05,head-sill,.07)}
 for(const [a,b] of [winZ]){for(const y of [sill,head])B(booth,frameW,(a+b)/2,y,-bd/2-.07,b-a+.07,.07,.05);for(const x of [a,b])B(booth,frameW,x,(sill+head)/2,-bd/2-.07,.07,head-sill,.05)}
 const glass=new T.MeshPhysicalMaterial({color:0xcfe0e8,roughness:.05,transmission:.9,transparent:true,opacity:.18,depthWrite:false})
 for(const [x,z,w,d] of [[-bw/2,(winX[0]+winX[1])/2,.03,winX[1]-winX[0]],[(winZ[0]+winZ[1])/2,-bd/2,winZ[1]-winZ[0],.03]]){const o=B(booth,glass,x,(sill+head)/2,z,w,head-sill,d,{shadow:false});o.userData.noAO=true}
 {const d=new T.Mesh(new T.SphereGeometry(.075,12,8,0,2*pi,0,pi/2),M(0xf2f2ef,.3,.1,null));d.rotation.x=pi;d.position.set(-bw/2+cr-cr*.78,bh-.05,-bd/2+cr-cr*.78);booth.add(d)}
 B(booth,0x3e4246,0,.02,0,bw-.1,.04,bd-.1)
 // The desk: a sloped face under the -x window, drawn live from desk.js.
 const deskCanvas=document.createElement('canvas');deskCanvas.width=1110;deskCanvas.height=600
 const deskTex=new T.CanvasTexture(deskCanvas);deskTex.colorSpace=T.SRGBColorSpace;deskTex.anisotropy=8
 const deskW=1.2,deskH=deskW/1.85
 const deskFace=new T.Mesh(new T.PlaneGeometry(deskW,deskH),new T.MeshStandardMaterial({map:deskTex,roughness:.55,metalness:.1,emissive:0xffffff,emissiveMap:deskTex,emissiveIntensity:.12}))
 const deskTilt=.55
 deskFace.position.set(-bw/2+.48,.98,-.3);deskFace.rotation.set(0,pi/2,0);deskFace.rotateX(-pi/2+deskTilt)
 booth.add(deskFace)
 // Housing: a sloped top under the face, on a cabinet.
 const lid=B(booth,0x5d6266,0,0,0,deskW+.06,deskH+.06,.05)
 lid.quaternion.copy(deskFace.quaternion);lid.position.copy(deskFace.position).add(V(0,0,-.03).applyQuaternion(deskFace.quaternion))
 const lowY=deskFace.position.y-Math.cos(deskTilt)*deskH/2
 B(booth,0x5d6266,-bw/2+.48,lowY/2,-.3,Math.sin(deskTilt)*deskH+.04,lowY,deskW+.06)
 const opSpot=V(bo.x-bw/2+1.05,floorY,bo.z-.3)

 // ---- The train, as the off-ride close-ups show it: a magenta spine under
 // the rails with a portal leg behind each row (an arch between legs, a
 // rounded yellow-tipped foot), the two seats of a row on the front of its
 // leg, yellow row numbers on the spine, and a bogie of grey polyurethane
 // wheels at each car joint wrapping both rails.
 const cars=[]
 const frameM=M(magenta,.42,.35),seatM=M(purple,.5,.1),loopM=M(0x6b3a96,.45,.1),shellM=M(0x2e1940,.55,.1),harnM=M(orange,.5,.05)
 const wheelM=M(0x9e998e,.75,0,null),hubM=M(0xc4c8cb,.35,.8,null),greyM=M(0xbcc0c3,.35,.7,null),finM=M(0xa9aeb2,.4,.7,null),footM=M(0xf2c21a,.5,.1)
 const hingeY=1.69,spineTop=-.62,spineBot=-1.02,carLen=pitch-.06
 const legDepth=.26,legWidth=.36,fillet=.3,legLen=1.62
 const legGeo=(()=>{
  const d=legDepth/2,sh=new T.Shape()
  sh.moveTo(-d-fillet,0);sh.quadraticCurveTo(-d,0,-d,-fillet);sh.lineTo(-d,-legLen);sh.lineTo(d,-legLen);sh.lineTo(d,-fillet);sh.quadraticCurveTo(d,0,d+fillet,0);sh.lineTo(-d-fillet,0)
  const g=new T.ExtrudeGeometry(sh,{depth:legWidth,bevelEnabled:false,curveSegments:8});g.translate(0,0,-legWidth/2);return g
 })()
 const footGeo=(()=>{
  const d=legDepth/2,sh=new T.Shape()
  sh.moveTo(-d,0);sh.lineTo(d,0);sh.lineTo(d,-.06);sh.absarc(0,-.06,d,0,-pi,true);sh.lineTo(-d,0)
  const g=new T.ExtrudeGeometry(sh,{depth:legWidth,bevelEnabled:false,curveSegments:10});g.translate(0,0,-legWidth/2);return g
 })()
 // The orange yoke: each arm a padded curve from the hinge bar over the
 // shoulder, flaring at the shoulder, down the chest to the grip and the lap
 // crossbar (the grips stay where the rider pose puts the hands).
 const yokeGeo=[-1,1].map(d=>{
  const c=new T.CatmullRomCurve3([V(d*.18,.11,-.13),V(d*.22,.03,.04),V(d*.24,-.1,.22),V(d*.215,-.27,.42),V(d*.19,-.42,.53)])
  const g=new T.TubeGeometry(c,16,.07,8,false),p=g.attributes.position,n=V()
  // Squash the round tube into a wide flat pad, widest at the shoulder.
  for(let i=0;i<p.count;i++){const t=Math.floor(i/9)/16,q=c.getPoint(t);n.set(p.getX(i)-q.x,p.getY(i)-q.y,p.getZ(i)-q.z);p.setXYZ(i,q.x+n.x*(1.25+.5*Math.sin(pi*t)),q.y+n.y*.85,q.z+n.z*.85)}
  g.computeVertexNormals();return g
 })
 const mesh=(p,geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 const wheel=(p,x,y,z,r,w,axis='z')=>{
  const o=mesh(p,cyl,wheelM,x,y,z);o.scale.set(r,w,r);if(axis==='z')o.rotation.x=pi/2
  const h=mesh(p,cyl,hubM,x,y,z+(axis==='z'?Math.sign(z)*w*.3:0));h.scale.set(r*.45,w*.5,r*.45);if(axis==='z')h.rotation.x=pi/2
 }
 // A bogie centred at x: road wheels on top of each rail, upstop wheels
 // under it, guide wheels outside, side plates, a crossbar under the rails
 // and the saddle down to the spine.
 function bogie(car,x){
  for(const sz of [-1,1]){
   for(const dx of [-.2,.2]){wheel(car,x+dx,.075+.12,sz*gauge,.12,.1);wheel(car,x+dx,-.075-.085,sz*gauge,.085,.09)}
   wheel(car,x,0,sz*(gauge+.145),.07,.07,'y')
   for(const dx of [-.2,.2])B(car,frameM,x+dx,0,sz*(gauge+.21),.12,.52,.05)
   B(car,frameM,x,-.2,sz*(gauge+.21),.52,.1,.05)
   beam(car,hubM,[x-.2,.195,sz*gauge],[x-.2,.195,sz*(gauge+.2)],.04,.04,{round:true});beam(car,hubM,[x+.2,.195,sz*gauge],[x+.2,.195,sz*(gauge+.2)],.04,.04,{round:true})
  }
  B(car,frameM,x,-.36,0,.5,.14,2*(gauge+.23))
  B(car,frameM,x,-.48,0,.92,.16,.38)
  const pv=mesh(car,cyl,greyM,x,-.585,0);pv.scale.set(.17,.07,.17)
 }
 function numberTex(k,side){
  return canvasTex(512,96,(g,w,h)=>{
   g.fillStyle='#c8155f';g.fillRect(0,0,w,h)
   g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,h*.06,w,3);g.fillRect(0,h*.9,w,3)
   g.fillStyle='rgba(255,255,255,.22)';for(let x=10;x<w;x+=22)g.fillRect(x,h*.03,3,3)
   g.strokeStyle='#202224';g.lineWidth=4;g.beginPath();g.moveTo(w*.12,h*.42);g.bezierCurveTo(w*.3,h*.55,w*.6,h*.3,w*.88,h*.42);g.stroke()
   g.fillStyle='#f2c21a';g.font='bold 40px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
   for(const row of [0,1]){const lx=row?-.56:.56,u=(lx+carLen/2)/carLen;g.fillText(String(2*k+row+1),(side>0?u:1-u)*w,h*.72)}
  })
 }
 for(let k=0;k<CARS;k++){
  const car=new T.Group();world.add(car)
  // Bogie at the front of every car, and at the back of the last.
  bogie(car,pitch/2-.03);if(k===CARS-1)bogie(car,-pitch/2+.03)
  // Spine, its numbered sides, and the post up to the LIM reaction fin.
  B(car,frameM,0,(spineTop+spineBot)/2,0,carLen,spineTop-spineBot,.46)
  for(const side of [-1,1]){
   const o=new T.Mesh(new T.PlaneGeometry(carLen,spineTop-spineBot),new T.MeshStandardMaterial({map:numberTex(k,side),roughness:.42,metalness:.3}))
   o.position.set(0,(spineTop+spineBot)/2,side*.232);if(side<0)o.rotation.y=pi;o.receiveShadow=true;o.userData.keep=true;car.add(o)
   B(car,frameM,-.15,-.78,side*.27,.34,.2,.08);B(car,frameM,.95,-.8,side*.25,.2,.16,.05)
  }
  B(car,frameM,0,-.42,0,.14,.4,.12);B(car,finM,0,-.08,0,1.5,.3,.03,{m:.7})
  // Ends of the train: an end plate and buffers.
  for(const e of k===0?[1]:k===CARS-1?[-1]:[]){
   B(car,frameM,e*(carLen/2+.03),(spineTop+spineBot)/2,0,.06,.44,.56)
   for(const z of [-.15,.15]){const o=mesh(car,cyl,greyM,e*(carLen/2+.13),-.82,z);o.scale.set(.08,.16,.08);o.rotation.z=pi/2}
  }
  const seats=[]
  for(let row=0;row<2;row++){
   const rx=row?-.56:.56,lx=rx-.12
   mesh(car,legGeo,frameM,lx,spineBot,0);mesh(car,footGeo,footM,lx,spineBot-legLen,0)
   // Mounting plate behind the two seat backs.
   B(car,frameM,rx+.035,-seatDrop+1.42,0,.05,.4,1.22)
   for(let a=0;a<2;a++){
    const seat=new T.Group();seat.position.set(rx,-seatDrop,seatZ(a));seat.rotation.y=pi/2;car.add(seat)
    // Seat in seat space: shell under the pan, pan, back, head bumper; the
    // bright purple loop and pan frame at each side; a magenta block and
    // grey dome either side of the head.
    B(seat,shellM,0,.72,.29,.46,.18,.44);B(seat,seatM,0,.86,.37,.5,.1,.5);B(seat,seatM,0,1.35,.11,.54,1.0,.1);B(seat,seatM,0,1.92,.11,.32,.2,.12)
    for(const d of [-1,1]){
     beam(seat,loopM,[d*.27,.84,.59],[d*.27,1.2,.27],.05,.07);beam(seat,loopM,[d*.27,1.2,.27],[d*.27,1.55,.13],.05,.07)
     B(seat,loopM,d*.26,.76,.43,.04,.13,.44)
     B(seat,frameM,d*.31,1.52,.15,.12,.2,.24)
     const dome=mesh(seat,cyl,greyM,d*.33,1.75,.15);dome.scale.set(.1,.12,.1);dome.rotation.z=pi/2
    }
    const harness=new T.Group();harness.position.set(0,hingeY,.105);harness.userData.keep=true;seat.add(harness)
    // Over-the-shoulder yoke: the hinge bar behind the head, a pad over
    // each shoulder, the grips and crossbar at the lap.
    for(const d of [-1,1]){mesh(harness,yokeGeo[d>0?1:0],harnM,0,0,0);B(harness,greyM,d*.255,-.36,.5,.04,.12,.05)}
    B(harness,harnM,0,.11,-.13,.46,.13,.13);B(harness,harnM,0,-.43,.53,.36,.12,.13)
    seats.push({seat,harness,row,a})
   }
  }
  batch(car)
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
 let fixed=null
 function camera(s,role){
  cam.fov=55
  if(fixed){cam.position.set(...fixed.from);cam.up.set(0,1,0);cam.lookAt(...fixed.at);cam.fov=fixed.fov||55;cam.updateProjectionMatrix();return}
  if(mode==='booth'){
   // Standing back from the desk: the whole desk below, the platform
   // through the window above it.
   const e=V(opSpot.x+.34,floorY+1.72,opSpot.z-.06)
   cam.position.copy(e)
   const yaw=-pi/2-.09+look.yaw,pitch=-.48+look.pitch
   cam.lookAt(e.x+Math.sin(yaw)*Math.cos(pitch),e.y+Math.sin(pitch),e.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=Math.max(66,2*Math.atan(Math.tan(.5)/cam.aspect)*180/pi)*look.dist**.3
  }else if(mode==='platform'){
   // The attendant's own eyes; anyone else stands at the front of the
   // load side, a step behind the attendant's post.
   const c=s.crews[0],me=role==='attendant'
   const e=me?V(c.x,floorY+1.64,c.z):V(H+1.2,floorY+1.95,-1.25)
   cam.position.copy(e)
   // At the cage the attendant faces down the platform to the booth; at a
   // row, the harness.
   const yaw=(me?(c.state==='checking'&&!c.moving?0:pi/2):-pi/2-.06)+look.yaw,pitch=-.14+look.pitch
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
   c.harness.rotation.x=-x.h*harnessOpen
   const p=x.p
   const show=p&&(p.st==='seated'||p.st==='riding'||p.st==='sitting')
   f.root.visible=!!show&&!(mode==='pov'&&r===0&&a===seatPick)
   if(show){
    const walk=p.st==='sitting'?1-smooth((t-p.sitAt)/.9):0
    poseRider(f,{p,ticket:p.id,t,bar:1-x.h,turn:-x.h*harnessOpen,walk,g,lean:0,look:0,moving:false,phase:0})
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
  // A fixed camera for comparison shots (debug only); null to clear.
  aim(from,at,fov){fixed=from?{from,at,fov}:null},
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
