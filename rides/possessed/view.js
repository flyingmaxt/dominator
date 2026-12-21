// Possessed in three.js: an Intamin Impulse (Twist & Spike) suspended U
// shuttle at Dorney Park. Yellow triangular track over aqua supports: the
// front spike twists a quarter turn about the rails on the way up and is
// held by an aqua tower; the rear spike is straight, beside an aqua lattice
// mast; inclined aqua legs at the foot of each spike and portal frames over
// the flat track. The station: the train under a yellow truss girder, a grey
// roof on aqua columns, silver row gates on the load side with a grey block
// building at the front, orange railings and bins on the exit side, the
// operator booth (grey siding, a big window) at the front of the exit side.
// Seven cars with magenta frames, purple seats and orange harnesses.
// Colours and the layout follow the off-ride, station and POV videos;
// member sizes, support spacing and the queue are a reconstruction (see
// REALISM.md).
import * as T from 'three'
import {platform as buildPlatform,girderEnd} from './station.js'
import {restraintContacts} from './contacts.js'
import {seatKit,hinge,harnessPose,legX} from './seats.js'
import {controls} from './desk.js'
import {operator,setLamp,setPressed} from '../../engine/ab800t.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {swing} from './gates.js'
import {inDoor} from './walk.js'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,preloadPeopleTextures,walkPose,standPose,crewPose,crewVariant,lookFor} from '../../engine/people.js'
import {dress,react} from '../../engine/appearance.js'
import {poseRider} from '../../engine/rider-pose.js'
import {geo,frame,railY,floorY,CARS,carAt,pitch,rowOffset,height,ends,finLength} from './track.js'
import {ROWS,rowX,seatZ,station} from './sim.js'
import {makePanel} from './panel.js'
import {brakeRun} from './launch.js'
import {buildMotors} from './motors.js'
import {buildApproach} from './approach.js'
import {path as queuePath,queueY} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const H=geo.stationHalf
const gauge=.56          // rail centre to each running rail
const harnessOpen=2.45  // open: the lap end up above the rider's head (off-ride 100.6 s)
// How far a seated rider holds the hydraulic bar up off its empty-seat
// stop (radians): the yoke rests on the shoulders and the U on the lap.
function riderStop(f,p){
 const s=f.height/1.75,big=(p.kg??0)>=93||p.oversize
 return Math.min(.42,Math.max(.13,.24+.55*(s-1)+(big?.08:0)+.48*((p.torso??.23)-.23)))
}
const chord=gauge-.17     // the chord tubes, inboard of the rails (road wheels ride on top)
const seatDrop=3.49      // rails down to the seat origin (feet ~0.3 m off the floor)
const aqua=0x22a9a6,magenta=0xcd1a50
export const views=['booth','platform','cctv','queue','trackside','pov','offride','follow','free']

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
 // Reflected light from the open sides plus the under-canopy fixtures.
 const canopyLights=[-8,0,8].map(x=>{
  const lamp=new T.PointLight(0xfff4dc,0,8,1.6)
  lamp.position.set(x,4.52,-1.64);scene.add(lamp);return lamp
 })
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
 const asphalt=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#7b7d7d'),color:0x938f89,roughness:.93}),1.6),{scale:.3,amount:.12,macro:.2,rough:.05,grime:[.3,.3,.3],seed:9})
 const slab=(x0,x1,z0,z1,y=.012,mat=paving)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),mat);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 // Station floor, the walk under the track out to both spikes, the queue yard.
 const {front,rear}=station
 {const o=new T.Mesh(new T.BoxGeometry(front-rear,floorY,10.2),asphalt);o.position.set((front+rear)/2,floorY/2,-.55);o.receiveShadow=true;world.add(o)}
 // Gravel under the track outside the station, as in the POV.
 const gravelTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#6a6964';g.fillRect(0,0,256,256)
  let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647
  for(let i=0;i<11000;i++){const v=55+rnd()*115|0;g.fillStyle=`rgb(${v},${v-2},${v-6})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2.5,1+rnd()*2.5)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t})()
 const gravel=worldMapped(new T.MeshStandardMaterial({map:gravelTex,roughness:1}),1.4)
 slab(front,62,-2.7,2.7,.02,gravel);slab(-62,rear,-2.7,2.7,.02,gravel)
 slab(-41,6,13.76,16,.01)
 slab(-13.9,H+10,4.6,13.76,.01)
 const flora=foliage()
 for(let i=0;i<46;i++){const a=i*2.39,r=70+(i*37)%60;flora.tree(Math.cos(a)*r,0,Math.sin(a)*r*.8+18,8+(i*13)%7,i%5)}
 for(const [x,z] of [[14,-11],[20,-7],[-37,17],[30,10],[-13.3,10.9],[8,13]])flora.tree(x,0,z,7+Math.abs(x)%4,(x+40)%5)
 for(let i=0;i<10;i++)flora.bush(-40+i*8,.4,-9.95,1.5,.7,1.1)
 for(let i=0;i<110;i++){const t=i/110*pi*2;flora.crown(Math.cos(t)*230,-14,Math.sin(t)*200,34,30,30,260,14,[.62,.8,.52])}
 for(let i=0;i<19;i++)flora.bush(-15.2-i*.86,.28,3.94,.62,.65,.71)
 for(let i=0;i<13;i++){
  flora.bush(-43.5+i*1.74,.52,-8.37,.88,.75+(i%4)*.18,.84)
  flora.bush(-42+i*1.65,.46,4.51,.86,.63,.79)
 }
 for(const x of [-41,-30,-19])flora.tree(x,0,-14.7,7+(x+42)%3)
 for(let i=0;i<9;i++)flora.bush(-48.4-i*.25,.42,5.84-i*1.25,1.4,.76,1.03)
 flora.build(world)

 // ---- Track (off-ride close-ups): a box truss over the running rails,
 // yellow chords and Warren webs on both sides, a dark grey plate along the
 // spine face (the top on the flat, the station side on the spikes); every
 // part follows the twist of the front spike.
 const trackM=M(0xffb612,.42,.23)
 const seg=Math.round((ends[1]-ends[0])/.35)
 const tw=chord // truss half width at the chords
 for(const [du,db,r] of [[0,-gauge,.075],[0,gauge,.075],[.16,-tw,.085],[.16,tw,.085],[1.22,-tw,.085],[1.22,tw,.085]]){
  // Terminate the open truss at the solid station girder.
  for(const [a,b] of du===0?[[ends[0],ends[1]]]:[[ends[0],-girderEnd],[girderEnd,ends[1]]]){
   const path=new T.Curve()
   path.getPoint=(u,out=V())=>out.copy(P(a+u*(b-a),du,db))
   const m=new T.Mesh(new T.TubeGeometry(path,Math.ceil((b-a)/.32),r,10,false),du===0?M(0x9b8765,.32,.68):trackM);m.castShadow=true;m.receiveShadow=true;world.add(m)
  }
 }
 // The dark plate on the spine face, as a ribbon.
 {
  const n=seg,pos=[],idx=[]
  for(let i=0;i<=n;i++){const s=ends[0]+i/n*(ends[1]-ends[0]);for(const db of [-tw-.04,tw+.04])pos.push(...arr(P(s,1.3,db)))}
  for(let i=0;i<n;i++){if(Math.abs(ends[0]+(i+.5)/n*(ends[1]-ends[0]))<girderEnd)continue;const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({color:0x3a3e41,roughness:.7,metalness:.4,side:T.DoubleSide}));m.castShadow=true;m.receiveShadow=true;world.add(m)
 }
 {
  const truss=new T.Group();world.add(truss)
  const bay=1.25
  for(let s=ends[0]+.3,i=0;s<ends[1]-.2;s+=bay,i++){
   if(Math.abs(s+bay/2)<girderEnd)continue
   // Webs: a Warren diagonal each side, alternating; bottom and top cross
   // members; the rail brackets down from the bottom chords.
   for(const db of [-tw,tw]){
    beam(truss,trackM,arr(P(s,i%2?.16:1.22,db)),arr(P(s+bay,i%2?1.22:.16,db)),.07,.07,{round:true})
    beam(truss,trackM,arr(P(s,.16,db)),arr(P(s,1.22,db)),.06,.06,{round:true})
    beam(truss,trackM,arr(P(s,.16,db)),arr(P(s,0,db*gauge/tw)),.09,.07)
   }
   beam(truss,trackM,arr(P(s,.16,-tw)),arr(P(s,.16,tw)),.08,.08,{round:true})
   for(const side of [-1,1])beam(truss,trackM,arr(P(s,.16,tw*side)),arr(P(s+bay,.16,-tw*side)),.05,.05,{round:true})
  }
  // Each end of the open truss is picked up by a full-depth diaphragm.
  for(const end of [-girderEnd,girderEnd]){
   B(truss,trackM,end,railY+.73,0,.12,1.16,.82)
   for(const side of [-1,1])B(truss,trackM,end,railY+.205,side*tw,.18,.24,.17)
  }
  buildMotors(truss,{B,M,trackM})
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
  const x0=sg>0?front:-rear,x1=geo.flat+1
  const xs=Array.from({length:4},(_,i)=>sg*(x0+.15+i*(x1-x0-.15)/3))
  xs.forEach((x,i)=>{
   const left=!i&&sg<0?-1.48:-2.05,right=i?2.05:sg<0?1.48:1.3
   column(x,left,crossY);column(x,right,crossY)
   if(Math.abs(x)>girderEnd){
    beam(steel,darkSteel,[x,crossY+.15,-2.2],[x,crossY+.15,2.2],.3,.36)
    hang(x,crossY)
   }else for(const z of [left,right]){
    const end=Math.sign(z)*.61
    B(steel,darkSteel,x,crossY+.15,(z+end)/2,.31,.3,Math.abs(z-end)+.32)
   }
   if(i){
    B(steel,0x303337,x,.21,1.52,.07,.34,.058)
    B(steel,0x26272c,x,.385,1.52,.252,.186,.15).rotation.x=-.77
   }
  })
  for(const z of [-1.55,1.55]){
   const a=sg*x0,b=sg*x1
   B(steel,darkSteel,(a+b)/2,crossY+.36,z,Math.abs(b-a),.05,.9)
   B(steel,darkSteel,(a+b)/2,crossY+.13,z,Math.abs(b-a),.21,.098)
   for(let i=0;i<40;i++)B(steel,darkSteel,a+(b-a)*i/40,crossY+.25,z,.046,.112,1.02)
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
 const silver=M(0xc9cdd1,.39,.64,null)
 // Brake bodies flank the reaction plates beyond the platform.
 // Keep the shoes separate from the static batching pass.
 const shoes=[]
 for(let i=0;i<8;i++){
  const x=brakeRun.from+(i+.5)*(brakeRun.to-brakeRun.from)/8
  for(const d of [-1,1]){
   B(st,darkSteel,x,railY-.245,d*.237,.57,.061,.241)
   B(st,silver,x,railY-.238,d*.128,.41,.065,.087)
   for(const dx of [-.15,.15])B(st,darkSteel,x+dx,railY-.274,d*.174,.035,.014,.032)
   const pad=B(st,0x644e42,x,railY-.214,d*.065,.326,.044,.042)
   pad.userData.keep=true;shoes.push([pad,d])
  }
 }
 const contacts=restraintContacts(st,{B,M,beam,batch,silver})
 const {gates,exits,bags}=buildPlatform(st,{B,M,beam,canvasTex,trackM,aquaM,silver,paving,darkSteel})
 // The grey block building at the front of the load side, benches on its wall.
 const cmu=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b4b4ae';g.fillRect(0,0,w,h);g.strokeStyle='#9c9c96';g.lineWidth=3;for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y/32)%2*32;x<w;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}})
 cmu.wrapS=cmu.wrapT=T.RepeatWrapping
 const block=station.block
 {const m=worldMapped(new T.MeshStandardMaterial({map:cmu,roughness:.9}),1.6);B(st,m,(block.x0+block.x1)/2,2.2,(block.z0+block.z1)/2,block.x1-block.x0,4.4,block.z0-block.z1)}
 for(const x of [-H+1.5,-1,3.5])B(st,0x9ea3a6,x,floorY+.42,-4.85,1.8,.08,.4,{m:.5})
 // Carry the load-side wall through to the first portal.
 B(st,paving,(block.x0+block.x1)/2,4.59,-5.42,block.x1-block.x0+.25,.38,6.41)
 B(st,0xc3bbb0,(block.x0+block.x1)/2,.42,-2.295,block.x1-block.x0,.84,.019)
 for(const h of [.18,1.48])B(st,0x292830,29,h,-2.455,14.9,.044,.046)
 for(let i=0;i<=115;i++)B(st,0x292830,21.55+i*.13,.83,-2.455,.024,1.66,.024)
 slab(22,38,-2.35,2.35,.029,paving)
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
  // Matching warning at the rear threshold.
  const back=o.clone()
  back.rotation.set(-pi/2,0,-pi/2);back.position.set(rear+.27,floorY+.006,0);st.add(back)
  for(const d of [-1,1]){
   B(st,0xf2c21a,rear+.11,floorY+1.05,d*1.28,.074,1.7,.062)
   B(st,0x15171a,rear+.11,floorY+1.05,d*1.24,.042,1.55,.01)
  }

 }
 // Rear attendant stations. The swing leaves open away from the posts.
 const staffGates=[]
 let enableButton,loadStop
 station.areas.forEach((k,i)=>{
  const side=i?1:-1,outer=i?k.z1:k.z0,inner=i?k.z0:k.z1
  const paint=M(0xfa961c,.47,.2),w=k.x1-k.x0,l=k.z1-k.z0
  function rail(parent,x,z,dx,dz){
   const n=Math.ceil(Math.hypot(dx,dz)/.12)
   for(const h of [.13,1.03])beam(parent,paint,[x,floorY+h,z],[x+dx,floorY+h,z+dz],.05)
   for(let j=1;j<n;j++)B(parent,paint,x+dx*j/n,floorY+.58,z+dz*j/n,.024,.9,.024)
  }
  for(const x of [k.x0,k.x1])for(const z of [inner,outer]){
   B(st,paint,x,floorY+.53,z,.069,1.06,.069)
   B(st,silver,x,floorY+.014,z,.129,.028,.129)
  }
  rail(st,k.x0,k.z0,0,l)
  for(const z of [inner,outer])rail(st,k.x0,z,w,0)
  const g=new T.Group();g.userData.keep=true;g.position.set(k.x1,0,outer)
  st.add(g);staffGates.push(g)
  rail(g,0,-side*.045,0,-side*(l-.1))
  for(const z of [-side*.045,-side*(l-.055)])B(g,paint,0,floorY+.58,z,.049,.94,.048)
  for(const h of [.22,.94])B(st,silver,k.x1,floorY+h,outer,.084,.087,.116)
  // Magnet housing and keeper meet at the free end of each leaf.
  B(st,silver,k.x1,floorY+.93,inner,.093,.158,.076)
  B(g,0x383e42,0,floorY+.93,-side*(l-.083),.079,.154,.073)
  if(!i){
   const z=(inner+outer)/2
   B(st,silver,k.x0,floorY+.748,z,.056,1.496,.056)
   const panel=new T.Group()
   panel.position.set(k.x0+.097,floorY+1.30,z);panel.rotation.y=pi/2
   panel.userData.keep=true;st.add(panel)
   const cover=(w,h,d,r,y,depth,color)=>{
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),M(color,.43,.28,null))
    mesh.position.set(0,y,depth);mesh.castShadow=mesh.receiveShadow=true;panel.add(mesh)
   }
   cover(.157,.302,.081,.009,0,-.055,0x7d858b)
   cover(.16,.305,.005,.002,0,-.014,0x25292c)
   cover(.164,.309,.014,.006,0,-.007,0xb4babd)
   for(const x of [-.069,.069])for(const y of [-.141,.141]){
    const screw=new T.Mesh(new T.CylinderGeometry(.0045,.0045,.0028,16),silver)
    screw.rotation.x=pi/2;screw.position.set(x,y,.001);panel.add(screw)
    B(panel,0x47484a,x,y,.0025,.006,.001,.0005)
   }
   for(const [name,y] of [['E STOP',.119],['ENABLE',-.026]]){
    const label=canvasTex(384,90,(ctx,w,h)=>{
     ctx.fillStyle='#16191b';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff'
     ctx.font='bold 57px Arial';ctx.textAlign='center';ctx.fillText(name,w/2,65)
    })
    const strip=new T.Mesh(new T.PlaneGeometry(.094,.022),new T.MeshStandardMaterial({map:label}))
    strip.position.set(0,y,.001);panel.add(strip)
   }
   const ring=new T.Mesh(new T.CircleGeometry(.046,64),M(0xfec917,.56,.05,null))
   ring.position.set(0,.058,.001);panel.add(ring)
   loadStop=operator(panel,{type:'stop',y:.058,scale:.0012})
   enableButton=operator(panel,{type:'green',y:-.085,scale:.0012})
  }
 })
 buildApproach(st,{B,M,beam,paving,silver})
 batch(st)
 // Ride sign at the queue entrance.
 {
  const t=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#3d3a38';g.fillRect(0,0,w,h);g.fillStyle='#e9e2d6';g.font='bold 96px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.fillText('POSSESSED',w/2,h*.48);g.font='28px Arial';g.fillText('MINIMUM HEIGHT 52 IN',w/2,h*.82)})
  const stone=new T.Mesh(new T.BoxGeometry(3.2,2.2,.7),[M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),M(0x6f6b67,.9,0,null),new T.MeshStandardMaterial({map:t,roughness:.8}),M(0x6f6b67,.9,0,null)])
  const end=queuePath.at(queuePath.total);stone.position.set(end.x+2.57,1.1,end.z-.31);stone.castShadow=true;world.add(stone)
 }
 // ---- The booth: grey siding, teal corner posts, a big window over the
 // platform, the desk under it.
 const booth=new T.Group(),bo=station.booth;booth.position.set(bo.x,floorY+.105,bo.z)
 B(st,paving,bo.x,floorY+.05,bo.z,bo.w+.22,.109,bo.d+.2);world.add(booth)
 // Silver corrugated siding with horizontal ribs (POV), wrapping a rounded
 // corner where the platform wall meets the track wall.
 const siding=canvasTex(128,128,(g,w,h)=>{for(let y=0;y<h;y++){const v=Math.round(168+38*Math.sin(y/h*16*2*pi));g.fillStyle=`rgb(${v},${v+4},${v+6})`;g.fillRect(0,y,w,1)}})
 siding.wrapS=siding.wrapT=T.RepeatWrapping
 const sideM=worldMapped(new T.MeshStandardMaterial({map:siding,roughness:.42,metalness:.55}),1.2)
 const sideM2=worldMapped(new T.MeshStandardMaterial({map:siding,roughness:.42,metalness:.55,side:T.DoubleSide}),1.2)
 const bw=bo.w,bd=bo.d,bh=2.7,sill=1.0,head=2.15,cr=.25
 // Walls: windows in the -x wall (down the platform) and the -z wall (the
 // track); the corner between them is rounded.
 const wallX=(z0,z1,w0,w1)=>{const x=-bw/2,zc=(a,b)=>(a+b)/2
  B(booth,0xeeeae3,x,sill/2,zc(z0,z1),.12,sill,z1-z0);B(booth,0xeeeae3,x,(head+bh)/2,zc(z0,z1),.12,bh-head,z1-z0)
  B(booth,0xeeeae3,x,(sill+head)/2,zc(z0,w0),.12,head-sill,w0-z0);B(booth,0xeeeae3,x,(sill+head)/2,zc(w1,z1),.12,head-sill,z1-w1)}
 const wallZ=(x0,x1,w0,w1)=>{const z=-bd/2,xc=(a,b)=>(a+b)/2
  B(booth,sideM,xc(x0,x1),sill/2,z,x1-x0,sill,.12);B(booth,sideM,xc(x0,x1),(head+bh)/2,z,x1-x0,bh-head,.12)
  B(booth,sideM,xc(x0,w0),(sill+head)/2,z,w0-x0,head-sill,.12);B(booth,sideM,xc(w1,x1),(sill+head)/2,z,x1-w1,head-sill,.12)}
 const winX=[-bd/2+cr+.035,.44],winZ=[-bw/2+cr+.05,1.3]
 wallX(-bd/2+cr,.477,...winX);wallZ(-bw/2+cr,bw/2,...winZ)
 {const o=new T.Mesh(new T.CylinderGeometry(cr,cr,bh,14,1,true,pi,pi/2),sideM2);o.position.set(-bw/2+cr,bh/2,-bd/2+cr);o.castShadow=o.receiveShadow=true;booth.add(o)}
 B(booth,sideM,bw/2,bh/2,0,.12,bh,bd);B(booth,sideM,0,bh/2,bd/2,bw,bh,.12)
 B(booth,0xeeeae3,0,bh+.12,0,bw+.05,.27,bd+.055)
 for(const d of [-1,1])B(booth,0x787f81,0,bh+.23,d*.71,bw+.39,.096,1.5).rotation.x=d*.18
 B(booth,0xeeeae3,-bw/2,2.435,.885,.12,.53,.83)
 const door=new T.Group();booth.add(door);door.position.set(-bw/2-.067,0,1.213)
 door.userData.keep=true
 B(door,0xd5d7d4,0,1.085,-.368,.058,2.17,.736)
 B(door,0x425460,0,1.535,-.368,.078,.887,.54)
 B(door,silver,0,.976,-.625,.194,.043,.115)
 for(const [x,z] of [[1,-1],[1,1],[-1,1]])B(booth,aqua,x*bw/2,bh/2,z*bd/2,.16,bh+.05,.16)
 // Light window frames, the glass, a dome camera on the corner.
 const frameW=M(0xdadcdb,.5,.2,null)
 for(const [a,b] of [winX]){for(const y of [sill,head])B(booth,frameW,-bw/2-.07,y,(a+b)/2,.05,.07,b-a+.07);for(const z of [a,b])B(booth,frameW,-bw/2-.07,(sill+head)/2,z,.05,head-sill,.07)}
 for(const [a,b] of [winZ]){for(const y of [sill,head])B(booth,frameW,(a+b)/2,y,-bd/2-.07,b-a+.07,.07,.05);for(const x of [a,b])B(booth,frameW,x,(sill+head)/2,-bd/2-.07,.07,head-sill,.05)}
 const glass=new T.MeshStandardMaterial({color:0x9dc9df,roughness:.15,metalness:.36,transparent:true,opacity:.11,depthWrite:false})
 // Sliding window frames, sill and rubber glazing beads.
 for(const x of [winZ[0]+.058,winZ[1]-.058,.32]){
  B(booth,frameW,x,1.575,-bd/2-.014,.045,1.113,.076)
  B(booth,darkSteel,x+.024,1.575,-bd/2-.017,.008,1.113,.071)
 }
 B(booth,frameW,0,sill-.036,-bd/2-.026,2.77,.047,.215)
 for(const [x,z,w,d] of [[-bw/2,(winX[0]+winX[1])/2,.03,winX[1]-winX[0]],[(winZ[0]+winZ[1])/2,-bd/2,winZ[1]-winZ[0],.03]]){const o=B(booth,glass,x,(sill+head)/2,z,w,head-sill,d,{shadow:false});o.userData.noAO=true}
 {const d=new T.Mesh(new T.SphereGeometry(.075,12,8,0,2*pi,0,pi/2),M(0xf2f2ef,.3,.1,null));d.rotation.x=pi;d.position.set(-bw/2+cr-cr*.78,bh-.05,-bd/2+cr-cr*.78);booth.add(d)}
 B(booth,0x3e4246,0,.02,0,bw-.1,.04,bd-.1)
 // Sloped plate, with a single working model shared by both cameras.
 const panel=makePanel(),deskFace=panel.mount,deskTilt=.55
 const deskW=1.18,deskH=deskW*432/800
 deskFace.userData.keep=true
 deskFace.scale.setScalar(deskW/800)
 deskFace.position.set(0,.98,-bd/2+.44);deskFace.rotation.x=-pi/2+deskTilt
 booth.add(deskFace)
 // Housing: a sloped top under the face, on a cabinet.
 const lid=B(booth,0x5d6266,0,0,0,deskW+.06,deskH+.06,.05)
 lid.quaternion.copy(deskFace.quaternion);lid.position.copy(deskFace.position).add(V(0,0,-.03).applyQuaternion(deskFace.quaternion))
 const lowY=deskFace.position.y-Math.sin(deskTilt)*deskH/2
 B(booth,0x5d6266,0,lowY/2,deskFace.position.z,deskW+.06,lowY,Math.cos(deskTilt)*deskH+.04)
 // Triangular end cheeks close the gap between the cabinet and the slope.
 const cheekShape=new T.Shape()
 cheekShape.moveTo(-.251,0);cheekShape.lineTo(.251,0);cheekShape.lineTo(-.251,.306);cheekShape.closePath()
 const cheek=new T.ExtrudeGeometry(cheekShape,{depth:deskW+.03,bevelEnabled:false})
 const wedge=new T.Mesh(cheek,M(0x52585d,.6,.37))
 wedge.rotation.y=-pi/2;wedge.position.set((deskW+.03)/2,lowY-.025,deskFace.position.z);booth.add(wedge)
 // The camera looks down the load aisle from above the rear post. Mount
 // the LCD and bracket fully inside the booth, clear of the window frame.
 const feedCam=new T.PerspectiveCamera(45,16/9,.075,120)
 feedCam.position.set(station.areas[0].x1+.675,3.31,-1.34);feedCam.lookAt(feedCam.position.x+6.48,1.41,-1.66)
 const feed=new T.WebGLRenderTarget(640,360)
 const mount=new T.Group()
 mount.position.set(0,2.418,-bd/2+.165);mount.rotation.x=.245
 booth.add(mount)
 B(booth,0x24272a,0,2.419,-bd/2+.093,.31,.18,.065)
 B(mount,0x1d2024,0,0,0,.831,.487,.061)
 B(mount,0x080a0b,0,.005,.031,.793,.45,.009)
 const screen=new T.Mesh(new T.PlaneGeometry(.78,.439),new T.MeshBasicMaterial({map:feed.texture}))
 screen.position.set(0,.005,.037);screen.userData.keep=true;mount.add(screen)
 B(mount,new T.MeshBasicMaterial({color:0x63de87}),.363,-.228,.033,.017,.004,.004)
 const label=canvasTex(256,32,(g,w,h)=>{
  g.fillStyle='#0c1619';g.fillRect(0,0,w,h);g.fillStyle='#eff8f8'
  g.font='bold 24px monospace';g.fillText('CAM 01  LOAD SIDE',6,25)
 })
 const channel=new T.Mesh(new T.PlaneGeometry(.274,.034),new T.MeshBasicMaterial({map:label}))
 channel.position.set(-.245,.198,.038);mount.add(channel)
 let feedAt=-Infinity
 batch(booth)

 // ---- The train, as the off-ride close-ups show it: a magenta spine under
 // the rails with a portal leg behind each row (an arch between legs, a
 // rounded yellow-tipped foot), the two seats of a row on the front of its
 // leg, yellow row numbers on the spine, and a bogie of grey polyurethane
 // wheels at each car joint wrapping both rails.
 const cars=[],trucks=[]
 // Ambient shadow of the suspended train on the flat platform. Clip to
 // the slab as each row enters or leaves, including on reverse passes.
 const shadowMap=canvasTex(96,96,(g,w,h)=>{
  const grad=g.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#080604aa');grad.addColorStop(.57,'#09090765');grad.addColorStop(1,'#0c0a0900')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
 })
 const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false})
 const shadows=Array.from({length:ROWS},()=>{
  const o=new T.Mesh(new T.PlaneGeometry(2.05,2.44),shade)
  o.rotation.x=-pi/2;world.add(o);return o
 })
 const inkM=M(0x191316,.62,.1,null),frameM=M(magenta,.32,.19),kit=seatKit()
 const wheelM=M(0x9e998e,.75,0,null),hubM=M(0xc4c8cb,.35,.8,null),greyM=M(0xbcc0c3,.35,.7,null),finM=M(0xa9aeb2,.4,.7,null),footM=M(0xf2c21a,.5,.1)
 const spineTop=-.62,spineBot=-1.02,carLen=pitch-.16
 const legDepth=.255,legWidth=.43,fillet=.3,legLen=1.46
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
 const mesh=(p,geo,mat,x,y,z)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 // Reuse a single rotating bolt circle per wheel size. The smooth tread
 // and hub are symmetric, so only the fasteners have to turn.
 const boltCircles=new Map(),spinners=[]
 // Cast carriers and offset link, traced in side elevation from the
 // station shot at 12 s. Share the bevelled moulds across all eight trucks.
 function casting(points,depth,r){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return new T.ExtrudeGeometry(shape,{depth,bevelSize:r,bevelThickness:r,bevelSegments:3}).translate(0,0,-depth/2)
 }
 const upper=casting([[-.263,.159],[-.272,.22],[-.216,.267],[-.157,.239],[-.08,.196],[.08,.196],[.157,.239],[.216,.267],[.272,.22],[.263,.159],[.165,.116],[-.165,.116]],.052,.009)
 const lower=casting([[-.253,-.18],[-.245,-.125],[-.196,-.105],[.196,-.105],[.245,-.125],[.253,-.18],[.072,-.301],[-.072,-.301]],.059,.01)
 const link=casting([[-.04,.088],[.133,.079],[.63,.045],[.7,0],[.642,-.054],[.125,-.092],[-.04,-.087]],.096,.012)
 const tire=new T.CylinderGeometry(1,1,1,32),nut=new T.CylinderGeometry(1,1,1,6)
 const axle=(p,m,x,y,z,r,w,g=cyl)=>{
  const o=mesh(p,g,m,x,y,z);o.scale.set(r,w,r);o.rotation.x=pi/2;return o
 }
 const wheel=(p,x,y,z,r,w)=>{
  const side=Math.sign(z)
  axle(p,wheelM,x,y,z,r,w,tire)
  for(const d of [-1,1]){
   axle(p,greyM,x,y,z+d*w*.49,r*.85,.013,tire)
   axle(p,darkSteel,x,y,z+d*w*.535,r*.67,.012,tire)
  }
  // The axle through the carrier is fixed. Only the annular collar turns.
  axle(p,inkM,x,y,z+side*.148,.047,.035)
  axle(p,hubM,x,y,z+side*.17,.032,.021)
  axle(p,darkSteel,x,y,z+side*.184,.021,.012,nut)
  if(!boltCircles.has(r)){
   const bolts=new T.InstancedMesh(nut,hubM,6)
   for(let i=0;i<6;i++){
    const a=i*pi/3
    bolts.setMatrixAt(i,new T.Matrix4().makeRotationX(pi/2).scale(V(.006,.009,.006)).setPosition(.039*Math.cos(a),.039*Math.sin(a),0))
   }
   boltCircles.set(r,bolts)
  }
  const bolts=boltCircles.get(r).clone()
  bolts.position.set(x,y,z+side*.166);p.add(bolts)
  spinners.push({bolts,rate:-Math.sign(y)/r})
 }
 function bogie(car,x){
  for(const d of [-1,1]){
   const z=d*.676
   mesh(car,upper,frameM,x,0,z);mesh(car,lower,frameM,x,0,z)
   for(const dx of [-.2,.2]){
    wheel(car,x+dx,.195,d*gauge,.12,.1)
    wheel(car,x+dx,-.16,d*gauge,.085,.09)
    for(const y of [-.16,.195])axle(car,hubM,x+dx,y,d*.624,.034,.119)
    // Horizontal guide pair straddling the outside edge of the rail.
    for(const [y,r,w,m] of [[0,.073,.073,wheelM],[-.04,.058,.011,greyM],[-.059,.021,.033,hubM],[-.084,.019,.02,darkSteel]]){
     mesh(car,tire,m,x+dx*.72,y,d*(gauge+.148)).scale.set(r,w,r)
    }
    B(car,frameM,x+dx*.72,-.069,d*.7,.119,.019,.155)
   }
   for(const dx of [-.052,.052]){
    B(car,frameM,x+dx,-.033,d*.738,.032,.487,.124)
    for(const y of [-.108,.104])axle(car,hubM,x+dx,y,d*.804,.013,.018,nut)
   }
   B(car,frameM,x,-.243,d*.702,.113,.212,.12)
   axle(car,inkM,x,-.246,d*.773,.058,.029)
   axle(car,greyM,x,-.246,d*.795,.05,.02,nut)
   axle(car,darkSteel,x,-.246,d*.81,.012,.013)
   beam(car,frameM,[x,-.34,d*.67],[x,-.492,d*.19],.128,.092)
   for(const dx of [-.098,.098])for(const dz of [.18,.57])
    beam(car,hubM,[x+dx,-.418,d*dz],[x+dx,-.435,d*dz],.029,.029,{round:true})
  }
  B(car,frameM,x,-.36,0,.28,.132,1.48)
  B(car,frameM,x,-.48,0,.49,.16,.38)
  for(const [y,r,h,m] of [[-.786,.122,.492,greyM],[-.6,.174,.055,inkM],[-.701,.17,.15,frameM],[-.82,.167,.064,hubM],[-.905,.16,.09,frameM],[-.971,.155,.043,greyM]]){
   mesh(car,tire,m,x,y,0).scale.set(r,h,r)
  }
 }
 function numberTex(k,side){
  return canvasTex(512,96,(g,w,h)=>{
   g.fillStyle='#cd1a50';g.fillRect(0,0,w,h)
   g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,h*.06,w,3);g.fillRect(0,h*.9,w,3)
   g.fillStyle='rgba(255,255,255,.22)';for(let x=10;x<w;x+=22)g.fillRect(x,h*.03,3,3)
   g.fillStyle='#821637';g.fillRect(0,h*.94,w,2)
   g.fillStyle='#f2c21a';g.font='bold 32px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle'
   for(const row of [0,1]){const lx=rowOffset(row),u=(lx+carLen/2)/carLen;g.fillText(String(2*k+row+1),(side>0?u:1-u)*w,h*.72)}
  })
 }
 // Sample each joint separately from the car body. On the pull-ups
 // the wheel assemblies follow the rails while the body spans two pivots.
 for(let k=0;k<=CARS;k++){
  const truck=new T.Group();world.add(truck);bogie(truck,0);batch(truck)
  truck.matrixAutoUpdate=false;trucks.push(truck)
 }
 for(let k=0;k<CARS;k++){
  const car=new T.Group();world.add(car)
  contacts.fit(car,frameM)
  // Spine, its numbered sides, and the post up to the LIM reaction fin.
  B(car,frameM,0,(spineTop+spineBot)/2,0,carLen,spineTop-spineBot,.46)
  for(const side of [-1,1]){
   const o=new T.Mesh(new T.PlaneGeometry(carLen,spineTop-spineBot),new T.MeshStandardMaterial({map:numberTex(k,side),roughness:.42,metalness:.3}))
   o.position.set(0,(spineTop+spineBot)/2,side*.232);if(side<0)o.rotation.y=pi;o.receiveShadow=true;o.userData.keep=true;car.add(o)
   B(car,finM,0,-.643,side*.237,carLen,.056,.022)
   const intervals=Math.round((carLen-.18)/.16)
   for(let i=0;i<=intervals;i++){
    const bolt=mesh(car,cyl8,hubM,(carLen-.18)*(i/intervals-.5),-.643,side*.253)
    bolt.rotation.x=pi/2;bolt.scale.set(.032,.018,.032)
   }
   // Potted junction box, glands and clipped lead to each row.
   const z=side*.282
   B(car,frameM,-.32,-.778,z,.354,.169,.096)
   B(car,inkM,-.32,-.778,side*.334,.016,.17,.015)
   for(const dx of [-.15,.15])for(const dy of [-.06,.06])
    axle(car,hubM,-.32+dx,-.778,side*.335,.01,.015,nut)
   for(const d of [-1,1]){
    const from=d<0?-.5:-.14,to=d*.91
    for(let j=0;j<8;j++){
     const point=u=>[from+(to-from)*u,-.787-.032*Math.sin(pi*u),z]
     beam(car,inkM,point(j/8),point((j+1)/8),.026,.026,{round:true})
    }
    axle(car,inkM,to,-.787,z,.031,.063)
    B(car,greyM,(from+to)/2,-.81,z,.021,.055,.043)
   }
   for(const e of [-1,1]){
    const xx=e*(carLen/2-.126)
    B(car,frameM,xx,-.793,side*.246,.237,.217,.033)
    for(const dx of [-.076,.076])for(const y of [-.855,-.741])axle(car,hubM,xx+dx,y,side*.271,.025,.023,nut)
    if(e<0&&k<CARS-1)continue
    const arm=mesh(car,link,frameM,e*pitch/2,-.747,side*.339)
    if(e>0)arm.rotation.y=pi
    mesh(car,tire,frameM,e*pitch/2,-.743,side*.336).scale.set(.105,.19,.105)
    mesh(car,tire,greyM,e*pitch/2,-.861,side*.336).scale.set(.102,.048,.102)
    beam(car,frameM,[e*pitch/2,-.735,side*.338],[e*pitch/2,-.735,0],.136)
   }
  }
  B(car,frameM,0,-.42,0,.14,.4,.12);B(car,finM,0,-.08,0,finLength,.3,.03,{m:.7})
  // Ends of the train: an end plate and buffers.
  for(const e of k===0?[1]:k===CARS-1?[-1]:[]){
   B(car,frameM,e*(carLen/2+.03),(spineTop+spineBot)/2,0,.06,.44,.56)
   for(const z of [-.15,.15]){const o=mesh(car,cyl,greyM,e*(carLen/2+.13),-.82,z);o.scale.set(.08,.16,.08);o.rotation.z=pi/2}
  }
  const seats=[]
  for(let row=0;row<2;row++){
   const rx=rowOffset(row),lx=rx-.185
   mesh(car,legGeo,frameM,lx,spineBot,0);mesh(car,footGeo,footM,lx,spineBot-legLen,0)
   // Mounting plate behind the two seat backs.
   B(car,frameM,rx-.067,-seatDrop+1.42,0,.11,.28,1.22)
   for(let a=0;a<2;a++){
    const seat=new T.Group();seat.position.set(rx,-seatDrop,seatZ(a));seat.rotation.y=pi/2;car.add(seat)
    seat.add(kit.body.clone())
    const harness=kit.bar.clone()
    harness.position.copy(hinge);harness.userData.keep=true;seat.add(harness)
    const belt=kit.belt(a?-1:1,harness)
    seat.add(belt.root)
    seats.push({seat,harness,belt,row,a})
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
 const focus=V()
 const riderFigs=Array.from({length:ROWS*2},()=>new Person(0))
 riderFigs.forEach((f,i)=>{cars[Math.floor(i/4)].seats[i%4].seat.add(f.root)})
 const crewFigs=[0,1].map(i=>{const f=new Person(crewVariant('crew')+i);world.add(f.root);return f})
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Hands on the restraint.
 // Points on the harness (bar space, fully down) and the webbing, for the
 // simulated crew's hands and the player's arm.
 const barTop=a=>V((a?-1:1)*legX,.115,.22),barFront=a=>V((a?-1:1)*legX,-.1,.43)
 const tmpB=V()
 function grip(sc,part,a,out){
  sc.seat.updateWorldMatrix(true,true)
  if(part==='belt'||part==='buckle'){
   const b=sc.belt
   out.copy(part==='belt'?b.bend:b.end)
   return sc.seat.localToWorld(out)
  }
  return sc.harness.localToWorld(out.copy(part==='top'?barTop(a):barFront(a)))
 }
 function crewHands(f,c,i){
  const sc=cars[c.row>>1].seats[(c.row&1)*2+i],x=s0.seats[c.row][i],p=x.p
  f.root.updateMatrixWorld()
  // Facing the seat, the hand towards the seat front does the work.
  const front=Math.cos(c.heading)>0?'L':'R',back=front==='L'?'R':'L'
  const work=c.part==='item'&&p?f.root.worldToLocal(tmpB.set(0,0,0).applyMatrix4(sc.seat.matrixWorld).add(V(.45,1.02,0))):
   f.root.worldToLocal(grip(sc,c.part==='bar'?'front':c.part,i,tmpB))
  const hold=f.root.worldToLocal(grip(sc,'top',i,V()))
  return {[front]:work.clone(),[back]:hold}
 }
 let s0=null
 const inspector=new Person(crewVariant('crew')),hand=inspector.root
 dress(inspector);inspector.armOnly();scene.add(hand);hand.visible=false
 const enableTarget=()=>enableButton.head.localToWorld(V(0,0,28))
 function gateTarget(side,row,d){
  if(side)return exits[d>0?1:0].localToWorld(V(-d*.724,.962,0))
  return gates[row].localToWorld(V(-station.laneWidth/2-d*.18,1.02,0))
 }
 function handPose(s){
  const pl=s.pull,side=s.playerSide,c=s.crews[side]
  const gate=c?.action==='gates'&&!c.moving
  const press=side===0&&s.atPost(c)&&(s.enableHeld||s.enabled&&s.time-s.enabledAt<.43)
  hand.visible=!!(pl||gate||press)&&mode==='platform'&&side>=0
  if(!hand.visible)return
  const pos=pl?grip(cars[pl.r>>1].seats[(pl.r&1)*2+side],pl.part==='bar'?'front':pl.part,side,V()):
   press?enableTarget():gateTarget(side,c.row,-1)
  const v=pl?smooth((s.time-pl.start)/.16):gate?smooth(c.t/.22):1
  pos.y-=.35*(1-v)
  hand.position.copy(pos)
  hand.rotation.y=press?-pi/2:gate?(side?0:pi):side?pi:0
  const start=V(.26,-.46,.065).applyQuaternion(cam.quaternion).add(cam.position)
  inspector.inspectArm(hand.worldToLocal(start),pl?.part==='bar'||pl?.part==='lift',smooth((v-.38)/.62),gate||pl?.part==='bar')
 }
 // The harness or webbing under the pointer, on the player's side.
 const ray=new T.Raycaster()
 function pickSeat(s,nx,ny){
  const side=s.playerSide
  if(mode!=='platform'||side<0)return null
  ray.setFromCamera({x:nx,y:ny},cam);ray.far=2.6
  let best=null
  for(let r=0;r<ROWS;r++){
   const sc=cars[r>>1].seats[(r&1)*2+side]
   for(const [part,obj] of [['bar',sc.harness],['belt',sc.belt.root]]){
    const hit=ray.intersectObject(obj,true)[0]
    if(hit&&(!best||hit.distance<best.distance))best={r,part,distance:hit.distance}
   }
  }
  return best
 }

 // ---- Camera.
 const look={yaw:0,pitch:0,dist:1}
 let turn=null
 let mode='booth',width=0,height2=0,lastScale=0,last=performance.now(),seatPick=1,rowPick=0,steady=false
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
 // Span the wheel pivots with a rigid body. Average bank across the
 // wheelbase, keeping the track tangent and frame orthogonal on the twist.
 function bodyMatrix(tr,k){
  const s=carAt(tr.s,k),a=frame(s-pitch/2),b=frame(s+pitch/2)
  const rear=V(...a.p),front=V(...b.p),mid=rear.clone().lerp(front,.5)
  X.subVectors(front,rear).normalize()
  Y.set(...a.u).add(V(...b.u)).normalize()
  Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  if(!steady){
   const motion=Math.min(1,Math.abs(tr.v)/10)
   mid.addScaledVector(Y,motion*(.0017*Math.sin(s*5.9)+.0009*Math.sin(s*17)-.0025*Math.min(4,tr.loads[k]-1)))
   mid.addScaledVector(Z,motion*.0015*Math.sin(s*3.6+k))
  }
  return tmpM.makeBasis(X,Y,Z).setPosition(mid)
 }
 let fixed=null
 function camera(s,role){
  cam.fov=55;cam.up.set(0,1,0)
  if(fixed){cam.position.set(...fixed.from);cam.up.set(0,1,0);cam.lookAt(...fixed.at);cam.fov=fixed.fov||55;cam.updateProjectionMatrix();return}
  if(mode==='booth'||mode==='platform'||mode==='cctv'){
   const desk=mode==='booth',cctv=mode==='cctv',me=s.crews[s.playerSide]
   const op=role==='operator'?s.boothOp:{x:bo.x,z:bo.z+.39}
   const e=cctv?feedCam.position:desk?V(op.x,floorY+1.68+(op.x>bo.x-bw/2?.105:0),op.z)
    :me?V(me.x,floorY+1.64,me.z):V(front-.78,floorY+1.73,-1.33)
   cam.position.copy(e)
   // After walking to a seat, ease round to face it.
   if(turn&&mode==='platform'){
    const dy=Math.atan2(Math.sin(turn.yaw-look.yaw),Math.cos(turn.yaw-look.yaw))
    look.yaw+=dy*.16;look.pitch+=(turn.pitch-look.pitch)*.16
    if(Math.abs(dy)<.004&&Math.abs(turn.pitch-look.pitch)<.004)turn=null
   }
   const yaw=(cctv?Math.atan2(6.48,-.32):desk?pi:me?pi/2:-pi/2+.32)+look.yaw
   const pitch=Math.max(-1.5,Math.min(1.5,(cctv?-.285:desk?-.105:me?-.14:.018)+look.pitch))
   cam.lookAt(e.x+Math.sin(yaw)*Math.cos(pitch),e.y+Math.sin(pitch),e.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=Math.min(110,(cctv?45:desk?Math.max(82,2*Math.atan(.61/cam.aspect)*180/pi):74)*look.dist**.37)
  }else if(mode==='queue'){
   const yaw=2.04+look.yaw
   cam.position.set(-31.25,1.72,9.12)
   cam.lookAt(-31.25+Math.sin(yaw),1.84+look.pitch,9.12+Math.cos(yaw))
   cam.fov=63*look.dist**.43
  }else if(mode==='trackside'){
   // Look back across the outer lap ends from the row gates.
   const angle=-.49+look.yaw
   cam.position.set(rowX(3)+.39,1.78,-1.81)
   cam.lookAt(rowX(3)+.39+Math.sin(angle),1.615+look.pitch,-1.81+Math.cos(angle))
   cam.fov=69*look.dist**.43
  }else if(mode==='pov'){
   // Front row, chosen seat; riders' eyes, facing the way the cars face.
   const row=rowPick,a=seatPick,k=row>>1
   const m=bodyMatrix(s.train,k)
   const eye=V(rowOffset(row)+.57,-seatDrop+1.65,seatZ(a)).applyMatrix4(m)
   const fwd=X.clone(),upv=Y.clone()
   const dir=fwd.clone().applyAxisAngle(upv,look.yaw).applyAxisAngle(Z,look.pitch)
   if(!steady){
    const force=Math.max(0,s.train.loads[k]-1)
    eye.addScaledVector(upv,-.014*force+.002*Math.sin(s.train.s*4.1)*Math.min(1,Math.abs(s.train.v)/8))
    eye.addScaledVector(fwd,Math.max(-.035,Math.min(.035,-s.train.thrust*.006)))
   }
   cam.position.copy(eye);cam.up.copy(upv);cam.lookAt(eye.clone().add(dir));cam.fov=83*look.dist**.3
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
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time
  camera(s,role)
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-s.flashAt)*3)
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  const solar=pi*((s.hour??12)-5.5)/15,sunlight=sky.material.uniforms.sun.value
  sunlight.set(-Math.cos(solar),Math.max(.06,.91*Math.sin(solar)),.43).normalize()
  sun.color.setRGB(1,.6+.32*day,.36+.47*day)
  sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.29+.74*day+flash*1.9
  for(const lamp of canopyLights)lamp.intensity=5.8+3*day
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  // Train: each car at its own track address.
  const tr=s.train
  contacts.lift(smooth(s.contacts))
  for(const [pad,d] of shoes)pad.position.z=d*(tr.brake||!s.run?.036:.065)
  for(let k=0;k<CARS;k++){
   const c=cars[k],m=bodyMatrix(tr,k)
   c.car.matrixAutoUpdate=false;c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
  }
  trucks.forEach((truck,k)=>{
   truck.matrix.copy(carMatrix(carAt(tr.s,k)+pitch/2));truck.matrixWorldNeedsUpdate=true
  })
  for(const {bolts,rate} of spinners)bolts.rotation.z=tr.s*rate
  shadows.forEach((o,r)=>{
   const x=tr.s+rowX(r)+.22
   o.visible=x>rear&&x<front
   if(o.visible){o.position.set(x,floorY+.002,0);o.scale.x=Math.min(1,(front-x)*.96,(x-rear)*.96)}
  })

  // Reduce the number of full meshes on slower graphics settings. Keep
  // the same close-up for the people within reach of an attendant.
  const detailScale=[1,1.2,1.5,1.85][post.level]
  const distance=point=>point.distanceTo(cam.position)*detailScale
  // Seats and riders.
  s0=s
  for(let r=0;r<ROWS;r++)for(let a=0;a<2;a++){
   const x=s.seats[r][a],c=cars[r>>1].seats[(r&1)*2+a],f=riderFigs[r*2+a]
   const p=x.p
   const show=p&&(p.st==='seated'||p.st==='riding'||p.st==='sitting')
   // An empty seat lets the bar close to the pan; a rider stops it on the
   // lap. A push takes up a little slack; a pull up finds it solid.
   let stop=0
   if(show){
    f.setVariant(lookFor(p.id,p))
    focus.copy(c.seat.position);focus.y+=.6
    dress(f,p.id,distance(focus.applyMatrix4(cars[r>>1].car.matrix)))
    stop=riderStop(f,p)
   }
   const closed=stop?stop*(1-.07*x.snug)-.02*x.push+.006*x.tug:.006*x.tug
   const turn=-(closed+x.h*(harnessOpen-closed))
   c.harness.rotation.x=turn
   c.belt.set(x.belt,x.yank,p?.beltIssue)
   f.root.visible=!!show&&!(mode==='pov'&&r===rowPick&&a===seatPick)
   if(show){
    const riding=p.st==='riding',g=tr.loads[r>>1],fear=p.fear??.5,joy=p.excitement??.5
    const since=t-(x.lockedAt??t),fastening=p.st==='seated'&&!p.noBelt&&!p.rode&&x.locked
    const attach=fastening?smooth((since-p.beltDelay+.33)/.33)*smooth((p.beltDelay+.71-since)/.31):0
    const slot={thread:attach,hand:a?-1:1,target:c.belt.end,reach:x.stroke&&x.target<.2?smooth((.85-x.h)/.45):0}
    const light=riding?smooth(1-g):0,brace=riding?smooth((g-1)/2):0
    const swing=riding?Math.max(-.115,Math.min(.115,-tr.thrust*.017+.06*light)):.011*Math.sin(t*2.1+p.id)
    const rise=p.riseAt!=null?smooth((t-p.riseAt)/(p.assistance?1.5:.84)):0
    const sit=p.st==='sitting'?smooth((t-p.sitAt)/(p.assistance?1.65:.9)):1
    const walk=1-smooth((sit-.23)/.77)+smooth(rise/.81)
    f.root.rotation.y=(p.approach??0)-pi/2
    f.root.rotation.y=Math.atan2(Math.sin(f.root.rotation.y),Math.cos(f.root.rotation.y))*(1-smooth(sit/.36))-pi/2*smooth((rise-.68)/.32)
    const prop=p.item&&!p.itemTaken&&p.st==='seated'?p.item:undefined
    const chat=t-(p.chatAt??-10)
    const glance=smooth(chat/.45)*smooth((3.9-chat)/.65)*(a?1:-1)*.55
    react(f,p,t,Math.abs(glance)/.55,brace,light)
    const look=riding?light*.087*Math.sin(t*2+p.id):glance+.12*Math.sin(t*.73+p.id)
    const kick=(.012+joy*.048)*Math.sin(t*(2.9+joy)+p.id)*(riding?light:1-walk)
    poseRider(f,{p,slot,swing,kick,ticket:p.id,t,harness:harnessPose,bar:1-x.h,turn,walk,g,look,
     floorOffset:floorY-railY+seatDrop,standTravel:.13,
     lean:riding?Math.max(-.075,Math.min(.075,-tr.thrust*.011)):.18*Math.sin(pi*walk)+attach*.095,
     squint:Math.min(.93,brace*(.23+fear*.71)+light*fear*.43),moving:false,phase:0,prop,raise:!!p.phoneOut})
   }
  }
  // Guests off the train.
  for(const f of pool.values())f.used=false
  const place=(key,p,x,z,heading,moving,phase,y)=>{
   const f=fig(key,lookFor(p.id,p))
   dress(f,p.id,distance(focus.set(x,(y??floorY)+1.35,z)))
   react(f,p,t)
   const ramp=z>4.48?Math.min(1,Math.max(0,(x-6)/6.5)):0
   const lane=z<=station.gateZ&&x>=station.laneStart&&x<=station.laneEnd
   const level=z>2.5?.105-.3*ramp:lane?.06:0
   f.root.position.set(x,y??(floorY+level),z);f.root.rotation.y=heading
   const entry=p.st==='boarding'||p.st==='toBin',exit=p.st==='out'
   const gap=(entry?station.gateZ:station.exitGate[1])-z
   if(moving&&(entry||exit)&&gap<.72&&gap>-.51){
    // Put the palm forward as the rider reaches the free edge and
    // ease the arm down again as the panel swings past the shoulder.
    const side=exit&&p.exitX<station.exitGate[0]?1:-1
    const mix=smooth((.72-gap)/.34)*smooth((gap+.51)/.61)
    const hand=V(side*.21,1.02,.48).lerp(V(side*.25,.82,.04),1-mix)
    const arm={hand,palm:V(0,0,1),fdir:V(0,1,0),elbow:V(side*.58,-.8,-.4)}
    walkPose(f,phase,1,{lean:.055*mix,arms:{[side>0?'L':'R']:arm}})
   }else if(moving)walkPose(f,phase,p.assistance?.69:1,{look:.125*Math.sin(t*1.15+p.id)})
   else{
    const friend=p.st==='lane'&&s.lanes[p.row].find(q=>q!==p&&q.party===p.party)
    const u=(t+(p.party||0)*.91)%9,chat=friend?smooth(u/.7)*smooth((4-u)/.76):0
    if(chat){
     const dir=friend.pos[1]>p.pos[1]?1:-1
     react(f,p,t,chat)
     f.root.rotation.y+=chat*dir*.85
     standPose(f,t,p.id,{look:chat*dir*.68,nod:.08*Math.sin(t*5+p.id)})
    }else standPose(f,t,p.id)
   }
  }
  for(const p of s.line?.people||[]){
   const q=queuePath.at(p.d);if(Math.hypot(q.x-cam.position.x,q.z-cam.position.z)>70)continue
   place(p.id,p,q.x,q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi),queueY(q.x,q.z))
  }
  for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p.id,p,q.x,q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi),queueY(q.x,q.z))}
  for(const lane of s.lanes)for(const p of lane)place(p.id,p,p.pos[0],p.pos[1],0,false,0)
  for(const p of s.walkers){
   if(p.st==='sitting'||!p.pos)continue
   place(p.id,p,p.pos[0],p.pos[1],p.heading??0,!!p.moving,p.steps||0)
  }
  // Guests pass the concessions, paced by simulation time.
  if(cam.position.z>-12&&cam.position.y<30)for(let i=0;i<8;i++){
   const dir=i%2?-1:1,id=500+i,progress=(t*(1.14+.12*(i%3))+i*7.4)%55
   const x=dir*(progress-27.5)-11,z=dir>0?14.33:15.48
   if(x>5.8||Math.hypot(x-cam.position.x,z-cam.position.z)>42)continue
   place('mid'+i,{id},x,z,dir*pi/2,true,progress*4.55,.03)
  }
  for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
  gates.forEach((g,i)=>g.rotation.y=swing(s.gates.rows[i]))
  exits.forEach((g,i)=>g.rotation.y=(i?1:-1)*swing(s.gates.out[i]))
  // Crew.
  setLamp(enableButton,s.enableLamp)
  setPressed(enableButton,s.enableHeld||s.enabled&&t-s.enabledAt<.34)
  setPressed(loadStop,!!s.desk.estop[1])
  s.crews.forEach((c,i)=>{
   staffGates[i].rotation.y=(i?-1:1)*1.56*smooth(c.gate)
   const f=crewFigs[i],sg=s.signals[i]
   const relief=s.roster?.job?.post===i
   f.setVariant(crewVariant('crew')+(relief?1-i:i))
   f.root.visible=!(s.playerSide===i&&mode==='platform'||relief&&s.shortHanded)
   dress(f,undefined,distance(focus.set(c.x,floorY+1.35,c.z)))
   f.root.position.set(c.x,floorY,c.z)
   const signalling=sg.state!=='none'
   f.root.rotation.y=signalling?Math.atan2(station.booth.x-c.x,station.booth.z-c.z):c.heading
   const check=c.action==='checking'&&!c.moving&&!!c.part
   const pulling=c.action==='gates'&&!c.moving
   const hands=check?crewHands(f,c,i):pulling?{
    L:f.root.worldToLocal(gateTarget(i,c.row,1)),R:f.root.worldToLocal(gateTarget(i,c.row,-1))
   }:null
   const pressing=!i&&s.atPost(c)&&(s.enableHeld||s.enabled&&t-s.enabledAt<.46)
   if(pressing)f.root.rotation.y=-pi/2
   const pressAt=pressing?f.root.worldToLocal(enableTarget()):null
   crewPose(f,{reach:check?1:pulling?smooth(c.t/.21):0,seat:check?c.row:-1,hands,pressAt,
    barPull:check?s.seats[c.row][i].tug:0,beltPull:check&&c.part==='belt'?s.seats[c.row][i].yank:0,swing:c.moving?Math.sin(t*7):0,stride:c.moving?1:0,
    signal:signalling?(sg.state==='clear'?'clear':'stop'):'',signalT:t-sg.at},t)
  })
  const op=s.boothOp
  door.rotation.y=inDoor(op)?-1.57:0
  const relief=s.roster?.job?.post===2
  opFig.setVariant(crewVariant('crew')+(relief?0:1))
  opFig.root.visible=mode!=='booth'&&!(relief&&s.shortHanded)
  const at=controls.find(c=>ui.pressed?.has(c.id))||controls.find(c=>c.id===s.reachControl?.name&&t-s.reachControl.at<.55)
  const deskReach=at&&!op.moving&&Math.abs(op.x-bo.x)<.85&&Math.abs(op.z-bo.z)<.96
  const behind=op.x>bo.x-bw/2
  dress(opFig,undefined,distance(focus.set(op.x,floorY+1.35,op.z)))
  opFig.root.position.set(op.x,floorY+(behind?.145:0),op.z)
  if(behind&&!op.moving&&Math.abs(op.z-bo.z-.39)<.01)opFig.root.position.z=bo.z-.025
  opFig.root.rotation.y=deskReach?pi:op.heading
  const pressAt=deskReach?opFig.root.worldToLocal(deskFace.localToWorld(V((at.x-.5)*800,(.5-at.y)*432,25))):null
  crewPose(opFig,{reach:pressAt?.65:0,pressAt,seat:-1,swing:op.moving?Math.sin(t*7):0,stride:op.moving?1:0},t)
  bags.forEach((m,i)=>{
   const item=s.binItems.find(b=>b.slot===i)
   m.visible=!!item
   if(item){
    const large=item.contents?.includes('bag')
    m.scale.set(large?.18:.095,large?.19:.018,large?.29:.153)
    m.position.y=floorY+.105+.83+.32*(i%2)+m.scale.y/2
   }
  })
  handPose(s)
  panel.update(s,ui)
  sky.position.copy(cam.position)
  const wide=mode==='offride'||mode==='free'||mode==='follow'
  followShadow(sun,wide?V(0,10,0):V(cam.position.x-2,cam.position.y,cam.position.z),wide?70:22)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,160)
  if(mode==='booth'&&now-feedAt>100){
   const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate
   feedAt=now;screen.visible=false;renderer.shadowMap.autoUpdate=false
   renderer.setRenderTarget(feed);renderer.render(scene,feedCam)
   renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=shadows;screen.visible=true
  }
  post.render(ms,now/1000)
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1;turn=null},
  // Turn the first-person view to a world heading (0 faces +z) and pitch.
  face(yaw,pitch=0){turn={yaw:yaw-pi/2,pitch}},
  get mode(){return mode},
  get yaw(){return look.yaw+(mode==='booth'?pi:pi/2)},
  setSeat(a,r=0){seatPick=a;rowPick=r},
  set steady(on){steady=on},
  // A fixed camera for comparison shots (debug only); null to clear.
  aim(from,at,fov){fixed=from?{from,at,fov}:null},
  drag(dx,dy){turn=null;look.yaw-=dx*.004;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.3,Math.min(2.5,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  // A control on the booth desk under the pointer.
  pick(nx,ny){
   if(mode!=='booth')return null
   return panel.pick(nx,ny,cam)
  },
  // A harness or seatbelt under the pointer (attendants, platform view).
  pickSeat(s,nx,ny){return pickSeat(s,nx,ny)},
  pickPost(s,nx,ny){
   const side=s.playerSide
   if(side<0||mode!=='platform')return null
   ray.setFromCamera({x:nx,y:ny},cam);ray.far=2.1
   if(!side&&s.atPost(s.crews[0])){
    if(ray.intersectObject(loadStop.base,true).length)return {stop:true}
    if(ray.intersectObject(enableButton.base,true).length)return {enable:true}
   }
   const near=s.nearest()
   if(near?.kind!=='gates')return null
   const leaves=side?exits:[gates[near.r]]
   return ray.intersectObjects(leaves,true).length?near:null
  }
 }
}
