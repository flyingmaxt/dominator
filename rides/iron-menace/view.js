// Iron Menace in three.js: the station, the chain lift with its holding
// brake and the start of the 95° drop, the final brake run and the drop into
// the station, the transfer table and the two trains. The rest of the course
// is not modelled: trains leave through a marked transition at the foot of
// the drop and return through another at the start of the brake run.
//
// From photographs and video stills (sources in REALISM.md): rust-orange
// B&M box-spine track on dark charcoal tubular supports; galvanised catwalk
// stairs both sides of the lift with lantern lamp posts; a long, low gable
// station with a rusty corrugated roof and wide eaves, weathered wood
// siding and multi-pane factory windows; inside, dark red steel roof
// trusses, Edison pendant lamps, ceiling fans and red and amber spotlight
// clusters; dark red pipe-rail row corrals on the load side; green
// corrugated walls with dark red bracing, wooden cubbies and a yellow EXIT
// sign on the exit side; the booth with a glass door on the exit side at the
// lift end; a grey diamond-plate floor with hinged plates and drive tyres
// between the rails; a black smokestack and a white air receiver beside the
// station. The front of the platform: a two-leaf green perforated gate with
// rider instruction signs and caged lanterns on its posts, the floor in
// pieces that fold under the concrete (the player's photo and description).
// The booth's console under its canted window facing the lift, a grey 800T
// panel on the wall in each corner, the train check screen hung over the
// back unload panel. Cars: black seats with red sculpted back shells, black vests with
// orange grips and a yellow lap piece, yellow floor trays and chassis.
// Dimensions not given by the published figures are estimates.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {Person,preloadPeopleTextures,walkPose,standPose,crewPose,crewVariant,lookFor} from '../../engine/people.js'
import {dress,react} from '../../engine/appearance.js'
import {poseRider} from '../../engine/rider-pose.js'
import {at,sAt,L,P,RAIL,CAR,CARS,SEATS,seatZ,rowOffset,carS,marks,zones,brakeY,stationEnd,lipS,dropEndY} from './track.js'
import {station,crewSeats,levelAt} from './platform.js'
import {floorParts} from './sim.js'
import {path as queuePath,yard} from './queue.js'
import {makePanel} from './panel.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','platform','station','lift','hold','brakes','offride','pov','follow']
export const viewNames={booth:'Booth',platform:'Platform',station:'Station',lift:'Lift',hold:'Hold brake',brakes:'Brake run',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// Layout (metres). The station's footprint is OpenStreetMap's (way
// 1569938909, "Iron Menace"): about 8.4 m along the track where the train
// stands and 17 m across, with the maintenance bay on the exit side; the
// model runs it to 9.2 m so the whole train is under the roof. Heights are
// estimates from the stills against the train.
export const building={x0:-4.3,x1:4.9,z0:-10.6,z1:6.6,wall:5.4,head:P+2.75,eave:P+4,ridge:P+5.5}
export const bay={x0:-4.85,x1:9.9,z0:6.6,z1:16.6,eave:P+4.7,ridge:P+7.2}
export const booth={x0:4.95,x1:7.7,z0:2.75,z1:5.3}
export const storageZ=9.6          // storage track in the maintenance bay
const gauge=.6,railR=.085           // running rails each side of centre; tube radius
const floorLocal=P-RAIL            // car floor above the rails
const seatY=floorLocal+.57-.88     // seat space origin in car space (pan top about .59 above the floor)
const seatX=-.36                   // seat back in car space
// The row's crossbeam in car space: front and rear edges, half length, bottom and top.
const beamF=seatX+.7,beamR=seatX-.08,beamEnd=2.25,beamY0=floorLocal+.07,beamY1=floorLocal+.23
// Middle of the attendant panels over the deck, clear of the corral rails.
const panelY=1.42
const pit=station.edge             // the platform edges either side of the train

export function view(canvas){
 preloadPeopleTextures()
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.05,1200)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0021)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.45);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(700,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality})
 const world=new T.Group();scene.add(world)

 // ---- Materials and primitives.
 const paint={scale:.9,amount:.06,streak:.2,rough:.12,grime:[.45,.4,.34]}
 const mats=new Map()
 function M(c,r=.55,m=.25,prof=paint){
  const k=c+'|'+r+'|'+m+'|'+!!prof
  if(!mats.has(k)){const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(prof)weather(mat,{...prof,seed:c%13});mats.set(k,mat)}
  return mats.get(k)
 }
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),cyl8=new T.CylinderGeometry(.5,.5,1,8)
 function B(p,c,x,y,z,w,h,d,{shadow=true}={}){
  const o=new T.Mesh(box,typeof c==='object'?c:M(c));o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=shadow&&Math.min(w,h,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 const up=V(0,1,0),tA=V(),tB=V()
 function beam(p,c,a,b,w=.2,d=w,{round=false,shadow=true}={}){
  tA.set(...a);tB.set(...b)
  const dir=tB.clone().sub(tA),len=dir.length()
  const o=new T.Mesh(round?cyl:box,typeof c==='object'?c:M(c))
  o.scale.set(w,len,d);o.position.copy(tA).add(tB).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
  o.castShadow=shadow&&Math.min(w,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 function canvasTex(w,h,draw,repeat=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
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
 let seed=19
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 // Textures painted once.
 const woodTex=canvasTex(512,512,(g,w,h)=>{
  // Weathered vertical boards: grey-brown, uneven, nail lines.
  for(let x=0;x<w;x+=32){
   const v=104+rnd()*46|0
   g.fillStyle=`rgb(${v+8},${v+2},${v-8})`;g.fillRect(x,0,32,h)
   for(let i=0;i<70;i++){g.fillStyle=`rgba(${40+rnd()*40|0},${30+rnd()*30|0},20,.25)`;g.fillRect(x+rnd()*32,rnd()*h,1+rnd()*2,20+rnd()*90)}
   g.fillStyle='#1d140c';g.fillRect(x,0,2,h)
   for(let y=20;y<h;y+=128){g.fillStyle='#2a1d12';g.fillRect(x+8,y,3,3);g.fillRect(x+22,y,3,3)}
  }
 },true)
 const rustRoof=canvasTex(256,256,(g,w,h)=>{
  for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*8);const v=k*30;g.fillStyle=`rgb(${78+v|0},${64+v*.8|0},${56+v*.7|0})`;g.fillRect(x,0,1,h)}
  for(let i=0;i<700;i++){g.fillStyle=`rgba(${92+rnd()*40|0},${50+rnd()*20|0},${30},${.1+rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*10,6+rnd()*40)}
 },true)
 const greenCorr=canvasTex(256,256,(g,w,h)=>{
  for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*10);const v=k*30;g.fillStyle=`rgb(${78+v*.6|0},${128+v|0},${92+v*.7|0})`;g.fillRect(x,0,1,h)}
  for(let i=0;i<500;i++){g.fillStyle=`rgba(60,50,30,${.08+rnd()*.15})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,4+rnd()*40)}
 },true)
 const diamondTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#8a8d8f';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=16)for(let x=(y/16%2)*8;x<w;x+=16){g.save();g.translate(x,y);g.rotate(pi/4);g.fillStyle='#a6a9ab';g.fillRect(-1.5,-5,3,10);g.fillStyle='#6b6e70';g.fillRect(-1.5,4,3,1.5);g.restore()}
  for(let i=0;i<300;i++){g.fillStyle=`rgba(40,38,34,${.05+rnd()*.1})`;g.fillRect(rnd()*w,rnd()*h,4+rnd()*20,4+rnd()*20)}
 },true)
 const grating=canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#1b1d1e';g.fillRect(0,0,w,h)
  g.fillStyle='#a9aeb0';for(let x=0;x<w;x+=8)g.fillRect(x,0,3,h);for(let y=0;y<h;y+=32)g.fillRect(0,y,w,2)
 },true)
 const windowTex=canvasTex(256,256,(g,w,h)=>{
  // Multi-pane steel factory sash: dark frames, grimy glass.
  g.fillStyle='#d6d3c8';g.fillRect(0,0,w,h)
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   const v=110+rnd()*50|0
   g.fillStyle=`rgb(${v-50},${v-34},${v-24})`;g.fillRect(8+x*61,8+y*61,53,53)
   g.fillStyle=`rgba(255,255,255,${.05+rnd()*.12})`;g.fillRect(10+x*61,10+y*61,20,48)
  }
 })
 const chassisGrey=M(0x7d8183,.5,.6,null)
 const steelRed=M(0x6b1a16,.6,.4),charcoal=M(0x2f3133,.55,.45),orange=M(0xc2531c,.48,.3)
 const wood=weather(new T.MeshStandardMaterial({map:woodTex,roughness:.92}),{scale:.4,amount:.1,grime:[.3,.25,.2],seed:4})
 const deck=new T.MeshStandardMaterial({map:diamondTex,roughness:.55,metalness:.6})
 const floorTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#bdb5a6';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=150+rnd()*60|0;g.fillStyle=`rgba(${v},${v-6},${v-16},.22)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*6,1+rnd()*3)}for(let i=0;i<60;i++){g.fillStyle=`rgba(70,60,48,${.04+rnd()*.06})`;g.fillRect(rnd()*w,rnd()*h,10+rnd()*60,6+rnd()*30)}},true)
 const painted=worldMapped(new T.MeshStandardMaterial({map:floorTex,roughness:.82,metalness:.05}),2.2)
 const galv=new T.MeshStandardMaterial({map:grating,roughness:.6,metalness:.6,transparent:true,alphaTest:.1})
 const yellow=M(0xf0b61c,.45,.2),black=M(0x141518,.6,.1,null),red=M(0xc8121d,.42,.1,null)

 // ---- Ground: grass, paths, the queue yard and gravel under the track.
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 const ground=new T.Mesh(new T.PlaneGeometry(1600,1600),lawn);ground.rotation.x=-pi/2;ground.receiveShadow=true;world.add(ground)
 const paving=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#c9c2b4'),roughness:.9}),2.4),{scale:.22,amount:.1,macro:.14,rough:.08,grime:[.5,.46,.4],seed:5})
 const gravelTex=canvasTex(256,256,(g)=>{g.fillStyle='#6a6964';g.fillRect(0,0,256,256);for(let i=0;i<11000;i++){const v=55+rnd()*115|0;g.fillStyle=`rgb(${v},${v-3},${v-8})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2.5,1+rnd()*2.5)}},true)
 const gravel=worldMapped(new T.MeshStandardMaterial({map:gravelTex,roughness:1}),1.4)
 const slab=(x0,x1,z0,z1,y=.012,mat=paving)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),mat);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 {const mulchTex=canvasTex(256,256,(g)=>{g.fillStyle='#4a3424';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const v=40+rnd()*70|0;g.fillStyle=`rgb(${v+18|0},${v*.72|0},${v*.5|0})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*5,1+rnd()*2)}},true)
  const mulch=worldMapped(new T.MeshStandardMaterial({map:mulchTex,roughness:1}),2)
  slab(-112,16,-20,22,.008,mulch)}
 slab(-120,-14,-4,4,.02,gravel);slab(11,100,-6,6,.02,gravel)
 slab(yard.far-8,building.x0,-18,-9.4)              // queue yard and the entry stairs
 slab(11.3,14.4,5.2,24)                             // exit path from the exit stairs
 slab(-60,-34,-18,13)                               // plaza in front of the entrance
 // The lava mosaic disc under the drop.
 {
  const tex=canvasTex(512,512,(g,w,h)=>{
   g.fillStyle='#2a1c18';g.fillRect(0,0,w,h)
   for(let i=0;i<5200;i++){
    const a=rnd()*pi*2,r=Math.sqrt(rnd())*250,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r
    const heat=Math.max(0,1-r/250)*.7+.3*Math.sin(a*3+r*.05)
    g.fillStyle=`hsl(${12+heat*30},${80+rnd()*15}%,${28+heat*30+rnd()*10}%)`;g.fillRect(x-4,y-4,7,7)
   }
  })
  const disc=new T.Mesh(new T.CircleGeometry(7,64),new T.MeshStandardMaterial({map:tex,roughness:.6}))
  disc.rotation.x=-pi/2;disc.position.set(at(L).x-3,.03,0);disc.receiveShadow=true;world.add(disc)
 }
 const flora=foliage()
 for(let i=0;i<60;i++){const a=i*2.39,r=95+(i*37)%80;flora.tree(Math.cos(a)*r-10,0,Math.sin(a)*r*.8,8+(i*13)%7,i%5)}
 for(const [x,z] of [[-50,22],[-44,-26],[-8,-24],[18,-16],[24,18],[40,-14],[52,16],[-70,18],[-86,-14],[-100,12]])flora.tree(x,0,z,7+Math.abs(x)%5,(x+90)%5)
 for(let i=0;i<120;i++){const t=i/120*pi*2;flora.crown(Math.cos(t)*260,-14,Math.sin(t)*220,34,30,30,260,14,[.62,.8,.52])}
 for(let i=0;i<12;i++)flora.bush(-50+i*2.2,.5,-19.5,1.4,.8,1)
 flora.build(world)

 // ---- Track: two running rails over a box spine, rust orange, with ties
 // every bay. Frames from the reconstructed centreline (top of rail).
 const frameAt=s=>{const p=at(s);return {p:V(p.x,p.y,0),t:V(Math.cos(p.a),Math.sin(p.a),0),n:V(-Math.sin(p.a),Math.cos(p.a),0),a:p.a}}
 const offs=(s,dn,dz=0)=>{const f=frameAt(s);return f.p.addScaledVector(f.n,dn).setZ(dz)}
 const trackM=weather(new T.MeshStandardMaterial({color:0xb4481d,roughness:.5,metalness:.35}),{scale:.6,amount:.1,streak:.25,rough:.1,grime:[.35,.22,.15],seed:7})
 const railM=new T.MeshStandardMaterial({color:0xa6512a,roughness:.35,metalness:.55})
 function sweep(a,b,shape,mat,{step=.5}={}){
  // Extrude a cross-section (points in the n-z plane) along the track.
  const n=Math.max(2,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[],k=shape.length
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=frameAt(s);shape.forEach(([dn,dz],j)=>{const q=f.p.clone().addScaledVector(f.n,dn);pos.push(q.x,q.y,dz);uv.push(j/(k-1),s-a)})}
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a0=i*k+j,a1=i*k+(j+1)%k,b0=a0+k,b1=a1+k;idx.push(a0,b0,a1,a1,b0,b1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m
 }
 const ring=(r,cz,dn,seg=10)=>Array.from({length:seg},(_,i)=>{const a=i/seg*pi*2;return [dn+Math.sin(a)*r,cz+Math.cos(a)*r]})
 const spineShape=[[-.25,-.3],[-.25,.3],[-1.05,.3],[-1.05,-.3]]
 const trackGroup=new T.Group();world.add(trackGroup)
 // The table's track moves with it, so the fixed track breaks either side.
 const tableA=zones.table[0],tableB=zones.table[1]
 for(const [a,b] of [[0,tableA],[tableB,L]]){
  for(const side of [-1,1])trackGroup.add(sweep(a,b,ring(railR,side*gauge,-railR),railM,{step:.6}))
  trackGroup.add(sweep(a,b,spineShape,trackM))
 }
 // Ties: a plate from each rail to the spine every 1.2 m.
 const ties=new T.Group();trackGroup.add(ties)
 for(let s=.6;s<L;s+=1.2){
  if(s>tableA&&s<tableB)continue
  for(const side of [-1,1])beam(ties,trackM,offs(s,-railR,side*gauge).toArray(),offs(s,-.3,side*.25).toArray(),.07,.12)
 }
 batch(ties)
 // Brake calipers along the brake zones and the hold; drive tyres from the
 // final brake to the lift.
 const calipers=new T.Group();trackGroup.add(calipers)
 for(const [a,b] of [zones.br1,zones.br2,[marks.hold-6,marks.hold+1.5]])for(let s=a;s<b;s+=1.6)for(const side of [-1,1]){
  const q=offs(s,-.7,side*.38),f=frameAt(s)
  const o=B(calipers,0x3a3d40,q.x,q.y,q.z,.9,.36,.14);o.rotation.z=f.a
 }
 batch(calipers)
 // Drive tyres in pairs lying flat either side of the fin under the cars
 // (the station photographs show their faces from above).
 const tyres=[],tyreGeo=new T.CylinderGeometry(.2,.2,.15,22),hubGeo=new T.CylinderGeometry(.09,.09,.02,14)
 const tyreM=new T.MeshStandardMaterial({color:0x121314,roughness:.85}),hubM=M(0x8c8f92,.4,.7,null)
 for(let s=zones.br2[1];s<zones.chain[0]+1;s+=1.35){
  if(s>tableA-.5&&s<tableB+.5)continue
  const f=frameAt(s)
  for(const side of [-1,1]){
   const q=f.p.clone().addScaledVector(f.n,-.3).setZ(side*.22)
   const tyre=new T.Mesh(tyreGeo,tyreM);tyre.position.copy(q);tyre.rotation.order='ZYX';tyre.rotation.z=f.a;tyre.castShadow=true;trackGroup.add(tyre)
   const hub=new T.Mesh(hubGeo,hubM);hub.position.set(0,.085,0);tyre.add(hub)
   tyres.push({mesh:tyre,s,side})
  }
 }
 // The lift chain: a dark trough on the spine with the moving chain.
 const chainTex=canvasTex(64,256,(g,w,h)=>{g.fillStyle='#1a1a1a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){g.fillStyle='#6b6d6f';g.fillRect(10,y,44,10);g.fillStyle='#2a2b2c';g.fillRect(24,y+3,16,4)}},true)
 const chainM=new T.MeshStandardMaterial({map:chainTex,roughness:.5,metalness:.8})
 {
  const [a,b]=zones.chain,n=Math.ceil((b-a)/.5),pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=frameAt(s);for(const dz of [-.07,.07]){const q=f.p.clone().addScaledVector(f.n,-.2);pos.push(q.x,q.y,dz);uv.push(dz>0?1:0,(s-a)/1.0)}}
  for(let i=0;i<n;i++){const a0=2*i;idx.push(a0,a0+2,a0+1,a0+1,a0+2,a0+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const chain=new T.Mesh(g,chainM);trackGroup.add(chain)
  trackGroup.add(sweep(a,b,[[-.18,-.13],[-.18,.13],[-.26,.13],[-.26,-.13]],M(0x262829,.6,.5)))
 }
 // Anti-rollback ratchet teeth along the lift.
 {
  const dogs=new T.Group();trackGroup.add(dogs)
  for(let s=zones.chain[0]+2;s<zones.chain[1];s+=.45){const q=offs(s,-.24,.2),f=frameAt(s);const o=B(dogs,0x55585a,q.x,q.y,q.z,.3,.05,.06);o.rotation.z=f.a+.25}
  batch(dogs)
 }

 // ---- The transfer table, and the storage track forward into the
 // maintenance bay beside the station (exit side).
 const table=new T.Group();world.add(table)
 {
  const len=tableB-tableA,x0=at(tableA).x
  const sec=(dn,dz)=>{const o=new T.Mesh(new T.CylinderGeometry(railR,railR,len,10),railM);o.rotation.z=pi/2;o.position.set(x0+len/2,RAIL-railR+dn,dz);o.castShadow=true;table.add(o)}
  for(const side of [-1,1])sec(0,side*gauge)
  B(table,trackM,x0+len/2,RAIL-.65,0,len,.8,.6)
  for(let x=x0+.6;x<x0+len;x+=1.2)for(const side of [-1,1])B(table,trackM,x,RAIL-.2,side*.42,.08,.12,.4)
  // The table frame and its wheels on cross rails.
  B(table,charcoal,x0+len/2,RAIL-1.15,0,len+.4,.3,3.2)
  const wheelX=[x0+1,x0+len/2,x0+len-1]
  for(const x of wheelX)for(const side of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.22,.22,.18,16),M(0x45484a,.5,.6));w.rotation.x=pi/2;w.position.set(x,.25,side*1.3);table.add(w)}
  for(const x of wheelX){B(world,charcoal,x,.06,storageZ/2,.3,.12,storageZ+3.6);B(world,0x55595c,x,.13,storageZ/2,.12,.04,storageZ+3.4)}
  // The storage track: from the table forward through the bay's rear door.
  const s0=x0+len,s1=bay.x1-.8,sl=s1-s0
  for(const side of [-1,1]){const o=new T.Mesh(new T.CylinderGeometry(railR,railR,sl,10),railM);o.rotation.z=pi/2;o.position.set(s0+sl/2,RAIL-railR,storageZ+side*gauge);world.add(o)}
  B(world,trackM,s0+sl/2,RAIL-.65,storageZ,sl,.8,.6)
  for(let x=s0+1;x<s1;x+=3.2)B(world,charcoal,x,(RAIL-1.05)/2,storageZ,.3,RAIL-1.05,.3)
 }

 // ---- Supports: dark charcoal tubes on concrete footings.
 const steel=new T.Group();world.add(steel)
 const concrete=M(0xb9b4aa,.85,0,null)
 function column(x,z,top,r=.32){
  beam(steel,charcoal,[x,0,z],[x,top,z],r*2,r*2,{round:true})
  B(steel,concrete,x,.2,z,r*3.2,.4,r*3.2)
  B(steel,charcoal,x,top-.06,z,r*2.4,.12,r*2.4)
 }
 // Brake run and descent: single columns under the spine.
 for(let s=2;s<zones.descent[1]-4;s+=7.5){
  const q=offs(s,-1.05)
  if(q.x>at(tableA).x-1)break
  column(q.x,0,q.y,.3)
 }
 // The approach, the station pit and the lift entrance: short stub columns.
 for(let x=at(tableB).x+.8;x<stationEnd;x+=3.6)B(steel,charcoal,x,(RAIL-1.05)/2,0,.35,RAIL-1.05,.35)
 // The lift: a big column every 8 m with a crossbeam carrying both catwalks.
 const liftS=[]
 for(let s=zones.chain[0]+5;s<marks.hold-4;s+=8)liftS.push(s)
 for(const s of liftS){
  const q=offs(s,-1.05)
  column(q.x,0,q.y,.42)
  beam(steel,charcoal,[q.x,q.y-.3,-3.6],[q.x,q.y-.3,3.6],.3,.3)
  for(const side of [-1,1])beam(steel,charcoal,[q.x,q.y-.3,side*3.4],[q.x+.8,q.y*.55,side*.4],.16,.16,{round:true})
 }
 // The drop tower: two legs astride the drop, braced, with a head frame
 // under the crest and the hold.
 const tower={x:at(lipS).x-1.8}
 {
  const top=at(marks.hold-8).y-1.2
  for(const side of [-1,1]){column(tower.x,side*4.2,top,.55);column(tower.x-9,side*4.2,top-2.2,.48)}
  for(const y of [8,18,28,38])for(const x of [tower.x,tower.x-9]){beam(steel,charcoal,[x,y,-4.2],[x,y+9.5,4.2],.22,.22,{round:true});beam(steel,charcoal,[x,y,4.2],[x,y+9.5,-4.2],.22,.22,{round:true})}
  for(const side of [-1,1])for(const y of [12,24,36,top-1])beam(steel,charcoal,[tower.x,y,side*4.2],[tower.x-9,y,side*4.2],.3,.3,{round:true})
  for(const side of [-1,1])B(steel,charcoal,tower.x-4.5,top,side*2.2,10.4,.55,.4)
  for(const x of [tower.x,tower.x-9])B(steel,charcoal,x,top,0,.45,.55,8.8)
  // Hangers to the spine through the hold and over the edge.
  for(let s=marks.hold-10;s<lipS+5;s+=2.5){const q=offs(s,-1.05);beam(steel,charcoal,[q.x,top,0],q.toArray(),.25,.25)}
 }
 batch(steel)

 // ---- Walkways both sides of the brake run and the descent, down to the
 // station's rear: wide grey decks just under the cars' wings, a wall down
 // into the track trough and a pipe handrail outside (HEYCHtg8K3o sd3,
 // J1QJ0syxH4E sd3). The exit-side deck stops either side of the transfer
 // table, which slides that way.
 {
  const walk=new T.Group();world.add(walk)
  const railDark=M(0x2a2523,.5,.5,null),deckM=M(0x8b8c88,.82,.12,null);deckM.side=T.DoubleSide
  const end=sAt(building.x0+.05),dn=.47,zi=.95,zo=2.95
  for(const side of [-1,1]){
   const runs=side<0?[[1,end]]:[[1,tableA-.4],[tableB+.4,end]]
   for(const [a,b] of runs){
    walk.add(sweep(a,b,[[dn,side*zi],[dn,side*zo],[dn-.1,side*zo],[dn-.1,side*zi]],deckM,{step:1}))
    walk.add(sweep(a,b,[[dn,side*zi],[dn,side*(zi+.04)],[-.32,side*(zi+.04)],[-.32,side*zi]],deckM,{step:1}))
    for(const h of [.5,1.05])walk.add(sweep(a,b,ring(.024,side*(zo-.03),dn+h,6),railDark,{step:2}))
    const n=Math.max(1,Math.round((b-a)/2.4))
    for(let i=0;i<=n;i++){const q=offs(a+(b-a)*i/n,dn,side*(zo-.03));beam(walk,railDark,q.toArray(),[q.x,q.y+1.05,q.z],.045,.045,{round:true})}
    for(let t=a+.8;t<b;t+=3.6){const q=offs(t,-.32,side*.3),r=offs(t,dn-.1,side*(zo-.1));beam(walk,charcoal,q.toArray(),r.toArray(),.1,.14)}
    if(side>0)for(const t of [a,b]){const q=offs(t,dn,0),r=offs(t,dn,side*zo);for(const h of [.5,1.05])beam(walk,railDark,[q.x,q.y+h,side*zi],[r.x,r.y+h,r.z],.045,.045,{round:true})}
   }
  }
  batch(walk)
 }
 // ---- Lift catwalks: galvanised stair runs both sides, dark rails,
 // lantern lamp posts.
 const lanterns=[]
 {
  const walk=new T.Group();world.add(walk)
  const railDark=M(0x232527,.5,.5,null)
  const a=zones.chain[0]+2,b=marks.hold-2
  const steps=[]
  for(let s=a;s<b;s+=.32)steps.push(s)
  for(const side of [-1,1]){
   const z0=side*3.05,w=.9
   // Treads on the slope, stringers and handrails.
   for(const s of steps){const q=offs(s,-.9);const o=new T.Mesh(box,galv);o.scale.set(.3,.04,w);o.position.set(q.x,q.y,z0);walk.add(o)}
   for(const dz of [-w/2,w/2]){
    walk.add(sweep(a,b,[[-.85,z0+dz-.03],[-.85,z0+dz+.03],[-1.05,z0+dz+.03],[-1.05,z0+dz-.03]],railDark,{step:2}))
    const outer=Math.sign(dz)===side
    for(const h of outer?[.15,.6]:[.6])walk.add(sweep(a,b,ring(.025,z0+dz,-.9+h,6),railDark,{step:2}))
   }
   for(let s=a;s<b;s+=1.8){const q=offs(s,-.9);beam(walk,railDark,[q.x,q.y,z0+side*w/2],[q.x,q.y+1.05,z0+side*w/2],.04,.04,{round:true})}
   // Lantern posts every 7 m on the outer rail.
   for(let s=a+3;s<b;s+=7){
    const q=offs(s,-.9),x=q.x,y=q.y,z=z0+side*(w/2+.12)
    beam(walk,railDark,[x,y,z],[x,y+2.1,z],.07,.07,{round:true})
    const lamp=new T.Group();lamp.position.set(x,y+2.25,z);walk.add(lamp)
    B(lamp,railDark,0,.2,0,.26,.05,.26);B(lamp,railDark,0,-.17,0,.22,.04,.22)
    const glass=new T.Mesh(new T.CylinderGeometry(.1,.08,.32,8),new T.MeshStandardMaterial({color:0xffe6b0,emissive:0xffb85a,emissiveIntensity:0,roughness:.3}));glass.userData.keep=true;lamp.add(glass)
    lanterns.push(glass.material)
   }
  }
  batch(walk)
 }

 // ---- Station: a low shed across the track. Its size is the OpenStreetMap
 // footprint; the stills give the rest: the ridge across the track with the
 // eaves over the brake-run and lift faces, weathered boards and multi-pane
 // windows either side of the track openings and a rusty corrugated roof;
 // inside, a black roof underside on dark red steel, Edison pendants, red
 // and amber spot clusters over the track, ceiling fans, the row corrals on
 // the load side and the green corrugated exit wall with red bracing, the
 // maintenance bay behind it.
 const stationGroup=new T.Group();world.add(stationGroup)
 const {x0:sx0,x1:sx1,z0:sz0,z1:sz1,wall:wz,head,eave,ridge}=building,slen=sx1-sx0,mx=(sx0+sx1)/2,half=slen/2
 const openZ=2.75                      // half width of the track openings
 const ceilM=M(0x141414,.9,.1,null),fascia=M(0x3a2418,.8,.2,null),sash=M(0xd2cfc4,.6,.1,null),plinth=M(0x8b8579,.9,0,null)
 const greenBoard=worldMapped(new T.MeshStandardMaterial({map:woodTex,color:0x9cc29c,roughness:.9}),3)
 worldMapped(wood,3)
 const winM=new T.MeshStandardMaterial({map:windowTex,roughness:.25,metalness:.2,emissive:0x405058,emissiveIntensity:.15})
 const greenM=new T.MeshStandardMaterial({map:greenCorr,roughness:.6,metalness:.3,side:T.DoubleSide})
 // Wall builders: a wall in the plane x=const (along z) or z=const (along
 // x), filled round its openings; an opening with win set gets a
 // multi-pane steel sash.
 function wallPart(g,m,cx,cy,cz,w,h,d){const o=new T.Mesh(box,m);o.position.set(cx,cy,cz);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 function windowPanes(g,alongX,c,a0,a1,y0,y1){
  const n=Math.max(1,Math.round((a1-a0)/1.05)),w=(a1-a0)/n
  for(let i=0;i<n;i++)for(const s of [-1,1]){
   const p=new T.Mesh(new T.PlaneGeometry(w,y1-y0),winM),m=a0+(i+.5)*w
   if(alongX){p.position.set(m,(y0+y1)/2,c+s*.065);if(s<0)p.rotation.y=pi}
   else{p.position.set(c+s*.065,(y0+y1)/2,m);p.rotation.y=s*pi/2}
   g.add(p)
  }
  const bar=(m,y,l,vert)=>alongX?B(g,sash,m,y,c,vert?.06:l,vert?l:.06,.16):B(g,sash,c,y,m,.16,vert?l:.06,vert?.06:l)
  bar((a0+a1)/2,y0,a1-a0+.08);bar((a0+a1)/2,y1,a1-a0+.08)
  for(let i=0;i<=n;i++)bar(a0+i*w,(y0+y1)/2,y1-y0,true)
 }
 function wall(g,alongX,c,a0,a1,y0,y1,holes=[],m=wood,t=.12){
  const part=(p,q,u,v)=>alongX?wallPart(g,m,(p+q)/2,(u+v)/2,c,q-p,v-u,t):wallPart(g,m,c,(u+v)/2,(p+q)/2,t,v-u,q-p)
  let a=a0
  for(const h of [...holes].sort((p,q)=>p.a0-q.a0)){
   if(h.a0>a+.01)part(a,h.a0,y0,y1)
   if(h.y0>y0+.01)part(h.a0,h.a1,y0,h.y0)
   if(h.y1<y1-.01)part(h.a0,h.a1,h.y1,y1)
   if(h.win)windowPanes(g,alongX,c,h.a0,h.a1,h.y0,h.y1)
   a=h.a1
  }
  if(a1>a+.01)part(a,a1,y0,y1)
 }
 // A gable triangle in the plane z=const.
 function gable(g,m,z,x0,x1,y0,y1){
  const s=new T.Shape([new T.Vector2(x0,0),new T.Vector2(x1,0),new T.Vector2((x0+x1)/2,y1-y0)])
  const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false}),m);o.position.set(0,y0,z-.05);o.castShadow=o.receiveShadow=true;g.add(o);return o
 }
 {
  const g=stationGroup,deckTop=P
  // Platforms either side of the track channel on a block plinth. The
  // platform edges are .92 m from the centre, so the two outer seats each
  // side stand over the concrete and the middle three over the channel.
  const slabAt=(x0,x1,z0,z1)=>{
   const o=new T.Mesh(new T.BoxGeometry(x1-x0,.3,z1-z0),painted);o.position.set((x0+x1)/2,deckTop-.15,(z0+z1)/2);o.receiveShadow=true;g.add(o)
   B(g,plinth,(x0+x1)/2,(deckTop-.3)/2,(z0+z1)/2,x1-x0,deckTop-.3,z1-z0)
  }
  slabAt(sx0,sx1,sz0,-pit);slabAt(sx0,sx1,pit,sz1)
  // In front on the exit side: the booth's floor and the exit landing.
  slabAt(sx1,station.stairs.exit.top[0],booth.z0,sz1)
  worldMapped(deck,1.2)
  // Yellow along the edges beside the train; in front of it, where the
  // floor moves, a bare steel angle (the player's front-row photo), and dark
  // joints across the concrete.
  const yx=rowOffset(0)+beamF
  for(const side of [-1,1]){
   B(g,yellow,(sx0+yx)/2,deckTop+.004,side*(pit+.06),yx-sx0,.01,.08,{shadow:false})
   B(g,chassisGrey,(yx+sx1)/2,deckTop+.003,side*(pit+.035),sx1-yx,.012,.07,{shadow:false});B(g,chassisGrey,(yx+sx1)/2,deckTop-.05,side*(pit-.003),sx1-yx,.1,.008,{shadow:false})
   for(const x of [yx+.55,yx+1.4])B(g,0x3a2f28,x,deckTop+.002,side*(pit+.07+.8),.03,.006,1.6,{shadow:false})
  }
  B(g,0x4a4844,mx,.05,0,slen,.1,pit*2)
  // Steel: dark red I-section columns at the openings and along the walls,
  // girders across the track over both faces and the middle, rafters up
  // to the ridge, beams along the track carrying the lights, and diagonal
  // ties over the track (WCkLjKc522o).
  const frame=new T.Group();g.add(frame)
  const tieY=P+3.45
  for(const x of [sx0+.1,sx1-.1])for(const z of [-openZ,openZ,sz0+.1,-6.75,wz,sz1-.1])B(frame,steelRed,x,(deckTop+head)/2+.08,z,.2,head-deckTop+.16,.2)
  for(const z of [sz0+.1,wz,sz1-.1])B(frame,steelRed,mx,(deckTop+tieY)/2,z,.2,tieY-deckTop,.2)
  for(const x of [sx0+.1,sx1-.1])B(frame,steelRed,x,head+.15,(sz0+sz1)/2,.16,.3,sz1-sz0)
  B(frame,steelRed,mx,tieY,(sz0+sz1)/2,.16,.3,sz1-sz0)
  for(const z of [sz0+.1,-8.6,-6.4,-4.2,-1.4,1.4,3.6,wz,sz1-.1])for(const x of [sx0,sx1])beam(frame,steelRed,[x,eave-.06,z],[mx,ridge-.14,z],.22,.1)
  for(const z of [-pit-.6,0,pit+.6,-4.6,-8.7,3.7])beam(frame,steelRed,[sx0,tieY-.08,z],[sx1,tieY-.08,z],.22,.1)
  for(const x of [sx0+.1,sx1-.1])for(const z of [-openZ,openZ])beam(frame,steelRed,[x,tieY+.02,z],[mx,tieY+.02,0],.08,.08)
  // Lattice trusses across the track under the roof at the middle and the
  // quarter points (WCkLjKc522o sd3).
  for(const x of [mx-2.3,mx,mx+2.3]){
   const top=ridge-.28-(ridge-eave)*Math.abs(x-mx)/half,bot=tieY+.12
   beam(frame,steelRed,[x,top,sz0+.2],[x,top,sz1-.2],.1,.12)
   if(x!==mx)beam(frame,steelRed,[x,bot,sz0+.2],[x,bot,sz1-.2],.1,.12)
   const n=Math.round((sz1-sz0-.4)/1.15)
   for(let i=0;i<=n;i++){
    const z=sz0+.2+i*(sz1-sz0-.4)/n
    beam(frame,steelRed,[x,bot,z],[x,top,z],.06,.06)
    if(i<n){const z2=sz0+.2+(i+1)*(sz1-sz0-.4)/n;beam(frame,steelRed,i%2?[x,bot,z]:[x,top,z],i%2?[x,top,z2]:[x,bot,z2],.05,.05)}
   }
  }
  batch(frame)

  // The roof: rusty corrugated over a black underside, wide eaves over the
  // faces, the ribs running down the slope; the load gable overhangs.
  // The station's ridge runs into the bay's roof slope (HEYCHtg8K3o).
  const over=1.1,rise=ridge-eave,zr0=sz0-.6,zr1=sz1+(ridge+.2-bay.eave)*(bay.z1-bay.z0)/2/(bay.ridge-bay.eave)
  const rustAcross=rustRoof.clone();rustAcross.center.set(.5,.5);rustAcross.rotation=pi/2;rustAcross.repeat.set(10,2);rustAcross.needsUpdate=true
  const roofTop=new T.MeshStandardMaterial({map:rustAcross,roughness:.75,metalness:.35})
  for(const side of [-1,1]){
   const run=half+over,drop=rise*run/half,l=Math.hypot(run,drop)
   const roof=new T.Mesh(new T.BoxGeometry(l,.07,zr1-zr0),[fascia,fascia,roofTop,ceilM,fascia,fascia])
   roof.position.set(mx+side*run/2,ridge+.06-drop/2,(zr0+zr1)/2);roof.rotation.z=-side*Math.atan2(rise,half)
   roof.castShadow=true;roof.receiveShadow=true;g.add(roof)
   B(g,fascia,mx+side*(run+.02),ridge+.02-drop-.06,(zr0+zr1)/2,.05,.22,zr1-zr0)
  }
  B(g,0x5a3020,mx,ridge+.13,(zr0+zr1)/2,.42,.1,zr1-zr0)

  // The brake-run face: the track opening, multi-pane windows either side
  // (HEYCHtg8K3o), the queue's way in at the load corner.
  // The load corner is open under the eave, posts and rails round the top
  // of the queue's stairs (HEYCHtg8K3o sd3, J1QJ0syxH4E sd3).
  wall(g,false,sx0,sz0,sz1,deckTop,eave,[
   {a0:-openZ,a1:openZ,y0:deckTop,y1:head},
   {a0:sz0+.1,a1:-6.75,y0:deckTop,y1:head},
   {a0:-6.3,a1:-3.3,y0:deckTop+1.05,y1:deckTop+2.45,win:true},
   {a0:3.2,a1:5.35,y0:deckTop+.95,y1:deckTop+2.45,win:true}])
  for(const z of [sz0+.1,-9.2,-7.95,-6.75])B(g,fascia,sx0,(deckTop+head)/2,z,.16,head-deckTop,.16)
  {const rl=M(0x6b4a30,.8,.05,null);for(const h of [.5,1.02])beam(g,rl,[sx0,deckTop+h,-9.68],[sx0,deckTop+h,-6.8],.06,.08)}
  // The lift face: green boards and a window by the load corrals (J1QJ0syxH4E),
  // the queue lanes open behind posts and rails, the booth and the exit
  // passage on the exit side.
  wall(g,false,sx1,sz0,-openZ,deckTop,eave,[
   {a0:-4.9,a1:-3.15,y0:deckTop+1,y1:deckTop+2.45,win:true},
   {a0:sz0+.15,a1:-5.25,y0:deckTop+.35,y1:deckTop+2.5}],greenBoard)
  for(const z of [-6.75,-8.3,-9.75])B(g,fascia,sx1,deckTop+1.42,z,.14,2.16,.14)
  wall(g,false,sx1,openZ,sz1,deckTop,eave,[
   {a0:openZ,a1:booth.z1,y0:deckTop,y1:head},
   {a0:wz,a1:sz1-.06,y0:deckTop,y1:deckTop+2.4}])
  wall(g,false,sx1,-openZ,openZ,head,eave)
  // Under the deck, boards to the ground either side of the channel.
  for(const x of [sx0,sx1])for(const [a,b] of [[sz0,-pit],[pit,sz1]])wall(g,false,x,a,b,0,deckTop)
  // The load side's outer wall: boards to rail height, open above to the
  // header, the gable over it.
  wall(g,true,sz0,sx0,sx1,0,eave,[{a0:sx0+.25,a1:sx1-.25,y0:deckTop+1.05,y1:deckTop+2.5}])
  for(let x=sx0+2.3;x<sx1-1;x+=2.3)B(g,fascia,x,deckTop+1.78,sz0,.14,1.46,.14)
  gable(g,wood,sz0,sx0-over,sx1+over,eave,ridge)
  // The green wall between the platform and the maintenance bay: green
  // corrugated on the platform side with red diagonal bracing, boards
  // behind, the exit gate.
  const gateX=station.stairs.exit.door[0],gw=1.1
  wall(g,true,wz+.06,sx0,sx1,deckTop,eave,[{a0:gateX-gw/2,a1:gateX+gw/2,y0:deckTop,y1:deckTop+2.3}],wood,.1)
  gable(g,wood,wz+.06,sx0,sx1,eave,ridge)
  for(const [a,b] of [[sx0,gateX-gw/2],[gateX+gw/2,sx1]]){
   const w=new T.Mesh(new T.PlaneGeometry(b-a,eave-deckTop),greenM);w.position.set((a+b)/2,(deckTop+eave)/2,wz-.005);w.rotation.y=pi;g.add(w)
   greenM.map.repeat.set(4,1)
  }
  {const w=new T.Mesh(new T.PlaneGeometry(gw,eave-deckTop-2.3),greenM);w.position.set(gateX,deckTop+2.3+(eave-deckTop-2.3)/2,wz-.005);w.rotation.y=pi;g.add(w)}
  beam(g,steelRed,[sx1-.35,eave-.1,wz-.06],[gateX+gw/2+.15,deckTop+.12,wz-.06],.12,.08)
  beam(g,steelRed,[sx0+.35,eave-.1,wz-.06],[gateX-gw/2-2.2,deckTop+.12,wz-.06],.12,.08)
  for(const dx of [-gw/2,gw/2])B(g,sash,gateX+dx,deckTop+1.15,wz,.1,2.3,.2)
  B(g,sash,gateX,deckTop+2.33,wz,gw+.1,.1,.2)
  // The far wall of the exit passage, shared with the maintenance bay, up to
  // the bay's eave; behind the gate the passage is shut off.
  wall(g,true,sz1,bay.x0,bay.x1,0,bay.eave,[],wood,.16)
  gable(g,wood,sz1,sx0-over,sx1+over,eave-.1,ridge+.05)
  wall(g,false,gateX-gw/2-.08,wz,sz1,deckTop,eave,[],wood,.08)
 }
 const fans=[]
 {
  // Lights: Edison pendants over the platforms and the queue, red and amber
  // spot clusters over the platform edges, ceiling fans, a monitor over the
  // exit platform facing back along the train (WCkLjKc522o).
  const g=stationGroup,deckTop=P
  const bulbM=new T.MeshStandardMaterial({color:0xffe2a8,emissive:0xffa940,emissiveIntensity:2.2,roughness:.3})
  const cage=M(0x1c1c1c,.5,.6,null)
  const shadeM=M(0x8f918c,.45,.7,null);shadeM.side=T.DoubleSide
  for(const x of [sx0+1.2,sx0+3.5,sx1-3.5,sx1-1.2])for(const z of [-4.6,-8.7,2.3,4.1]){
   const top=eave+(ridge-eave)*(1-Math.abs(x-mx)/half)
   beam(g,cage,[x,top,z],[x,deckTop+2.62,z],.012,.012)
   const b=new T.Mesh(new T.SphereGeometry(.06,10,8),bulbM);b.position.set(x,deckTop+2.5,z);b.scale.y=1.4;g.add(b)
   const sh=new T.Mesh(new T.ConeGeometry(.2,.16,14,1,true),shadeM);sh.position.set(x,deckTop+2.6,z);g.add(sh)
  }
  const spotM=new T.MeshStandardMaterial({color:0xff3a20,emissive:0xff2a10,emissiveIntensity:2.6})
  const amberM=new T.MeshStandardMaterial({color:0xffa030,emissive:0xff8a20,emissiveIntensity:2.2})
  for(const x0 of [sx0+.7,mx+.4])for(const side of [-1,1])for(let k=0;k<5;k++){
   const o=new T.Mesh(new T.CylinderGeometry(.06,.07,.1,10),k%2?amberM:spotM);o.position.set(x0+k*.36,P+3.25,side*(pit+.6));o.rotation.z=pi/2*.3;g.add(o)
  }
  for(const [x,z] of [[sx0+2.2,-6.2],[sx1-2.2,-6.2],[mx,3.4]]){
   const fan=new T.Group();fan.position.set(x,P+2.7,z);g.add(fan)
   beam(fan,cage,[0,.68,0],[0,0,0],.04,.04)
   const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.16,12),cage);fan.add(hub)
   const blades=new T.Group();fan.add(blades)
   for(let k=0;k<5;k++){const b=new T.Mesh(box,M(0x3b2a1c,.7,.1,null));b.scale.set(.6,.012,.12);b.position.set(Math.cos(k/5*pi*2)*.36,-.04,Math.sin(k/5*pi*2)*.36);b.rotation.y=-k/5*pi*2;blades.add(b)}
   fans.push(blades)
  }
  for(const x of [sx0+2.2,sx1-2.2])for(const z of [-5.6,3.4]){const lamp=new T.PointLight(0xffc887,4.5,8,1.6);lamp.position.set(x,deckTop+2.4,z);g.add(lamp)}
 }

 // ---- Corrals and gates (load side), dark red pipe rails, and the last
 // of the queue behind them in three lanes.
 const gates=[]
 {
  const g=new T.Group();stationGroup.add(g)
  const rail=M(0x7a1712,.45,.4)
  const pipe=(a,b,r=.024)=>beam(g,rail,a,b,r*2,r*2,{round:true})
  const fence=(x0,z0,x1,z1,step=1.3)=>{
   for(const h of [.5,1.02])pipe([x0,P+h,z0],[x1,P+h,z1])
   const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/step))
   for(let i=0;i<=n;i++){const f=i/n;pipe([x0+(x1-x0)*f,P,z0+(z1-z0)*f],[x0+(x1-x0)*f,P+1.05,z0+(z1-z0)*f],.026)}
  }
  const y=P
  for(let r=0;r<CARS;r++){
   const x=station.aisle(r),half=.48
   for(const sx of [-half,half])fence(x+sx,station.gateZ-.05,x+sx,station.cornerZ,1.11)
   // Gate: a pipe-frame leaf hinged on the far post, opening toward the train.
   const gate=new T.Group();gate.position.set(x-half,y,station.gateZ);g.add(gate)
   const leaf=(a,b)=>{const o=beam(gate,rail,a,b,.05,.05,{round:true});o.userData.keep=true}
   leaf([0,.12,0],[half*2-.04,.12,0]);leaf([0,1.0,0],[half*2-.04,1.0,0]);leaf([0,.12,0],[0,1.0,0]);leaf([half*2-.04,.12,0],[half*2-.04,1.0,0])
   for(let k=1;k<5;k++)leaf([k*.19,.12,0],[k*.19,1.0,0])
   gates.push(gate)
   // Air gate: a pneumatic rotary actuator on the hinge post, its air line
   // down the post.
   beam(g,M(0x9a9da0,.4,.6,null),[x-half,P+1.05,station.gateZ],[x-half,P+1.24,station.gateZ],.075,.075,{round:true})
   B(g,0x1a1a1a,x-half,P+1.255,station.gateZ,.09,.02,.09)
   beam(g,M(0x1f3f8a,.6,.1,null),[x-half+.05,P+1.12,station.gateZ+.03],[x-half+.05,P,station.gateZ+.03],.012,.012,{round:true})
  }
  // The fence along the platform between corrals.
  const xs=[...Array(CARS).keys()].map(r=>station.aisle(r)).sort((a,b)=>a-b)
  let last=station.rear+.15
  for(const x of [...xs,station.front+.48-.15]){
   const a=last,b=x-.48
   if(b-a>.2)for(const h of [.5,1.02])pipe([a,P+h,station.gateZ],[b,P+h,station.gateZ])
   last=x+.48
  }
  // The walkway behind the corrals and the three queue lanes: the head is
  // at the front end of the first lane.
  const [l0,l1,l2]=station.lanes,[qr,qf]=station.laneX
  fence(sx0+.15,station.walkZ-.5,qf-.45,station.walkZ-.5)
  fence(qr+.45,(l0+l1)/2,sx1-.15,(l0+l1)/2)
  fence(sx0+.15,(l1+l2)/2,qf-.45,(l1+l2)/2)
  fence(sx1-.12,station.gateZ,sx1-.12,sz0+.15,1.5)
  batch(g)
 }

 // ---- Exit side: cubbies along the green wall, shelves of props over
 // them, the EXIT arrow, the exit gate with its placard, a DANGER sign and a
 // fire alarm (f60X7NhdKTY).
 const cubbySlots=[]
 const exitGate=new T.Group()
 {
  const g=new T.Group();stationGroup.add(g)
  const shelf=M(0x6e4a2c,.8,.05)
  const h=1.9,d=.5,z=station.binZ+.2
  for(const [x0,x1] of [[-4.05,-3.15],[-1.85,-.8],[.5,1.6],[3.0,4.1]]){
   const w=x1-x0,n=Math.max(2,Math.round(w/.45))
   B(g,shelf,x0+w/2,P+h/2,z+d/2-.02,w,h,.03)
   for(let k=0;k<=n;k++)B(g,shelf,x0+k*w/n,P+h/2,z,.04,h,d)
   for(let k=0;k<=4;k++)B(g,shelf,x0+w/2,P+.05+k*(h-.05)/4,z,w,.035,d)
   for(let c=0;c<n;c++)for(let r=0;r<4;r++)cubbySlots.push({x:x0+(c+.5)*w/n,y:P+.08+r*(h-.05)/4,z})
  }
  // Shelves high on the wall with crates, lanterns and jugs.
  for(const [x0,x1,y] of [[-4,1.55,P+2.32],[2.95,4.7,P+2.08]]){
   B(g,shelf,(x0+x1)/2,y,wz-.17,x1-x0,.05,.3)
   for(let x=x0+.25;x<x1-.2;x+=.62){
    const k=Math.round(x*7)%3
    if(k===0)B(g,M(0x5b4128,.85,.05,null),x,y+.14,wz-.18,.38,.24,.26)
    else if(k===1){const j=new T.Mesh(new T.CylinderGeometry(.08,.1,.26,12),M(0x8a6a3a,.4,.1,null));j.position.set(x,y+.16,wz-.18);g.add(j)}
    else{const l=new T.Mesh(new T.CylinderGeometry(.07,.07,.22,8),M(0x2b2b2b,.4,.6,null));l.position.set(x,y+.14,wz-.18);g.add(l)}
   }
  }
  batch(g)
  const exitTex=canvasTex(512,160,(c,w,h)=>{c.fillStyle='#e3b21c';c.fillRect(0,0,w,h);c.strokeStyle='#5a3a10';c.lineWidth=10;c.strokeRect(5,5,w-10,h-10);c.fillStyle='#2a1b0c';c.font='bold 92px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',w/2+30,h/2+4);c.beginPath();c.moveTo(40,h/2);c.lineTo(110,h/2-45);c.lineTo(110,h/2+45);c.fill()})
  const sign=new T.Mesh(new T.PlaneGeometry(1.5,.47),new T.MeshStandardMaterial({map:exitTex,roughness:.6,emissive:0x302008,emissiveIntensity:.3}))
  const gateX=station.stairs.exit.door[0],gw=1.1
  sign.position.set(gateX+1.05,P+2.72,wz-.03);sign.rotation.y=pi;g.add(sign)
  const alarm=B(g,M(0xb3121a,.4,.2,null),gateX+.05,P+2.5,wz-.04,.13,.18,.06)
  const danger=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#c8102e';c.fillRect(0,0,w,46);c.fillStyle='#fff';c.font='bold 34px Arial';c.textAlign='center';c.fillText('DANGER',w/2,35);c.fillStyle='#111';c.font='bold 20px Arial';c.fillText('AUTHORIZED',w/2,78);c.fillText('PERSONNEL ONLY',w/2,104)})
  const dm=new T.Mesh(new T.PlaneGeometry(.56,.28),new T.MeshStandardMaterial({map:danger,roughness:.6}));dm.position.set(sx0+.9,P+2.76,wz-.03);dm.rotation.y=pi;g.add(dm)
  // The exit gate: a dark red pipe leaf with a small black EXIT placard.
  exitGate.position.set(gateX+gw/2-.05,P,wz-.02);g.add(exitGate)
  const rail=M(0x7a1712,.45,.4)
  const leaf=(a,b,r=.045)=>beam(exitGate,rail,a,b,r,r,{round:true})
  leaf([0,.1,0],[-(gw-.1),.1,0]);leaf([0,1.55,0],[-(gw-.1),1.55,0]);leaf([0,.1,0],[0,1.55,0]);leaf([-(gw-.1),.1,0],[-(gw-.1),1.55,0])
  for(let k=1;k<7;k++)leaf([-k*(gw-.1)/7,.1,0],[-k*(gw-.1)/7,1.55,0],.025)
  const plate=canvasTex(256,96,(c,w,h)=>{c.fillStyle='#151515';c.fillRect(0,0,w,h);c.strokeStyle='#888';c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);c.fillStyle='#eee';c.font='bold 60px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',w/2,h/2+3)})
  const pm=new T.Mesh(new T.PlaneGeometry(.4,.15),new T.MeshStandardMaterial({map:plate,roughness:.5}));pm.position.set(-(gw-.1)/2,1.32,-.03);pm.rotation.y=pi;exitGate.add(pm)
 }

 // ---- The booth, in front of the exit platform beside the lift entrance:
 // pale green corrugated steel below and above a tall clear window, a light
 // metal sill ledge and a silver strip at the window head, thin dark
 // mullions, caged amber lanterns under the sill and a yellow CONDEMNED sign
 // low in the glass (the player's front-row photo, f60X7NhdKTY sd3); the
 // grey framed glass door at the track end of the platform side
 // (R41mXtTJV4E). The big window faces the lift track, its glass straight
 // up and down (the player). The console stands under that window (the
 // player), so the operator faces the track and the lift and turns to see
 // the platform through the door.
 const panel=makePanel()
 {
  const g=new T.Group();stationGroup.add(g)
  const {x0,x1,z0,z1}=booth,h=2.55
  const glass=new T.MeshStandardMaterial({color:0x9fb8c4,roughness:.08,metalness:.1,transparent:true,opacity:.22,depthWrite:false})
  const pane=(x,z,w,d,y0,y1)=>{const o=new T.Mesh(new T.BoxGeometry(w,y1-y0,d),glass);o.position.set(x,(y0+y1)/2,z);g.add(o)}
  const dz0=z0+.05,dz1=z0+.95                // the door
  // Paler than the shed's walls: weathered mint, streaked with rust.
  const mint=canvasTex(256,256,(c,w,h)=>{
   for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*10),v=k*62;c.fillStyle=`rgb(${100+v|0},${134+v|0},${104+v|0})`;c.fillRect(x,0,1,h)}
   for(let i=0;i<260;i++){c.fillStyle=`rgba(112,84,52,${.04+rnd()*.09})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,8+rnd()*50)}
  },true)
  const winTop=2.3
  const clad=worldMapped(new T.MeshStandardMaterial({map:mint,roughness:.6,metalness:.1}),.95)
  const silver=M(0xc9ccca,.4,.55,null),brown=M(0x4a2f22,.75,.1,null)
  // Platform side: the door at the track end, then cladding to the sill and
  // glass; track side the same; lift end clad with a small window.
  wall(g,false,x0,z0,z1,P,P+h,[{a0:dz0,a1:dz1,y0:P,y1:P+2.2},{a0:dz1+.1,a1:z1-.1,y0:P+1,y1:P+2.4}],clad)
  pane(x0,(dz1+z1)/2,.03,z1-dz1-.2,P+1,P+2.4)
  wall(g,true,z0,x0,x1,P,P+h,[{a0:x0+.12,a1:x1-.12,y0:P+1,y1:P+winTop}],clad)
  {
   pane((x0+x1)/2,z0,x1-x0-.24,.02,P+1,P+winTop)
   const mull=M(0x2a2622,.6,.3,null)
   for(const x of [x0+.12,x0+.12+(x1-x0-.24)/3,x1-.12-(x1-x0-.24)/3,x1-.12])beam(g,mull,[x,P+1,z0],[x,P+winTop,z0],.03,.05)
   // A silver strip along the window head and the sill ledge.
   B(g,silver,(x0+x1)/2,P+winTop+.02,z0-.04,x1-x0+.14,.06,.14)
   B(g,silver,(x0+x1)/2,P+.965,z0-.07,x1-x0+.16,.07,.24)
   // Caged amber lanterns on wall brackets under the sill at the corners.
   for(const x of [x0+.22,x1-.22]){
    const l=new T.Group();l.position.set(x,P+.62,z0-.2);g.add(l)
    B(l,charcoal,0,.16,.09,.12,.12,.05);beam(l,charcoal,[0,.19,.09],[0,.19,0],.035,.035,{round:true})
    const hood=new T.Mesh(new T.CylinderGeometry(.045,.085,.07,14),charcoal);hood.position.y=.15;l.add(hood)
    for(let k=0;k<6;k++){const a=k*pi/3;beam(l,charcoal,[.07*Math.cos(a),.12,.07*Math.sin(a)],[.055*Math.cos(a),-.1,.055*Math.sin(a)],.009,.009)}
    const ring=new T.Mesh(new T.TorusGeometry(.064,.006,6,18),charcoal);ring.rotation.x=pi/2;l.add(ring)
    const glow=new T.Mesh(new T.CapsuleGeometry(.045,.1,4,12),new T.MeshStandardMaterial({color:0xffdc9a,emissive:0xffa030,emissiveIntensity:0,roughness:.3}));glow.position.y=.02;l.add(glow);lanterns.push(glow.material)
   }
  }
  wall(g,false,x1,z0,z1,P,P+h,[{a0:z0+.25,a1:z0+1.25,y0:P+1.2,y1:P+2.2}],clad)
  pane(x1,z0+.75,.03,1,P+1.2,P+2.2)
  wall(g,true,z1,x0,x1,P,P+h,[],clad)
  for(const x of [x0,x1])B(g,steelRed,x,P+h/2,z1,.14,h,.14)
  for(const x of [x0,x1])B(g,clad,x,P+.5,z0,.15,1,.15)
  // The platform side's sill ledge.
  B(g,silver,x0-.05,P+.965,(dz1+z1)/2+.02,.2,.07,z1-dz1-.04)
  // A roof over the booth and the exit landing beside it.
  B(g,brown,(x0+station.stairs.exit.top[0])/2+.05,P+h+.06,(z0+sz1)/2-.25,station.stairs.exit.top[0]-x0+.5,.12,sz1-z0+.7)
  B(g,0x2f2f2f,(x0+station.stairs.exit.top[0])/2+.05,P+h+.2,(z0+sz1)/2-.25,station.stairs.exit.top[0]-x0+.6,.16,sz1-z0+.8)
  // Low in the track window at the platform end, facing out: the yellow
  // hazard-striped THIS PROPERTY IS CONDEMNED sign; inside, caged amber
  // lamps on the back wall (both in the player's photo).
  {
   const cond=canvasTex(320,200,(c,w,h)=>{
    c.fillStyle='#e6bb1e';c.fillRect(0,0,w,h);c.fillStyle='#1d1908'
    for(const y of [8,h-34])for(let x=-10;x<w;x+=30){c.beginPath();c.moveTo(x,y+26);c.lineTo(x+14,y+26);c.lineTo(x+30,y);c.lineTo(x+16,y);c.fill()}
    c.textAlign='center';c.textBaseline='middle';c.font='bold 25px Arial';c.fillText('THIS PROPERTY IS',w/2,h/2-32);c.font='bold 47px Arial';c.fillText('CONDEMNED',w/2,h/2+6);c.font='bold 15px Arial';c.fillText('BY ORDER OF THE COUNTY',w/2,h/2+40)
   })
   const pm=new T.Mesh(new T.PlaneGeometry(.5,.31),new T.MeshStandardMaterial({map:cond,roughness:.6}));pm.position.set(x0+.52,P+1.2,z0-.02);pm.rotation.y=pi;g.add(pm)
   const amber=new T.MeshStandardMaterial({color:0xffe6b0,emissive:0xffb040,emissiveIntensity:1.7})
   for(const x of [x0+.5,(x0+x1)/2,x1-.5]){const l=new T.Mesh(new T.CapsuleGeometry(.045,.1,4,10),amber);l.position.set(x,P+2.1,z1-.14);g.add(l);B(g,charcoal,x,P+2.22,z1-.12,.12,.04,.14)}
  }
  // The glass door, hinged at the track end, with a green light over it.
  const door=new T.Group();door.position.set(x0,P,dz0);g.add(door)
  const frameM=M(0x8c9093,.4,.7,null)
  for(const [a,b] of [[[0,0,0],[0,2.1,0]],[[0,2.1,0],[0,2.1,.9]],[[0,0,.9],[0,2.1,.9]],[[0,0,0],[0,0,.9]],[[0,1,0],[0,1,.9]]]){const o=beam(door,frameM,a,b,.05,.05);o.userData.keep=true}
  const dg=new T.Mesh(new T.BoxGeometry(.02,2.0,.84),glass);dg.position.set(0,1.05,.45);door.add(dg)
  const status=new T.Mesh(new T.SphereGeometry(.05,10,8),new T.MeshStandardMaterial({color:0x33ff66,emissive:0x22ff55,emissiveIntensity:2}));status.position.set(x0-.07,P+2.3,(dz0+dz1)/2);g.add(status)
  g.userData.door=door
  // The console: a light grey sloped cabinet under the track window, built
  // facing local -z, the operator standing on its +z side.
  const desk=new T.Group();desk.position.set(station.console.x,0,station.console.z-.58);g.add(desk)
  const cab=M(0xd0d2d1,.5,.35,null)
  B(desk,cab,0,P+.42,.06,1.0,.84,.5)
  // Two doors with a latch on the operator's side (the photo).
  B(desk,0x202224,0,P+.42,.311,.006,.8,.004);B(desk,0xb9bcbc,.03,P+.7,.315,.03,.05,.012)
  const top=new T.Group();top.position.set(0,P+.98,.02);desk.add(top)
  top.rotation.x=-(pi/2-.43)
  top.add(panel.mount);panel.mount.scale.setScalar(.001);top.updateWorldMatrix(true,true);panel.settle()
  B(desk,cab,0,P+.86,-.24,1.0,.06,.12)
  g.userData.consoleTop=top
  const lamp=new T.PointLight(0xfff1d8,2.4,5,1.5);lamp.position.set((x0+x1)/2,P+2.5,(z0+z1)/2);g.add(lamp)
 }
 // ---- The front of the platform (the player; Wikipedia, Dive Coaster): a
 // two-leaf gate across the track in front of the front row, and between
 // them the moving floor: one bare diamond-plate leaf from each side. Up,
 // the leaves meet over the middle of the track, level with the concrete,
 // so the whole track is covered to walk on. Retracting, each leaf's outer
 // edge folds down below the concrete, its inner edge staying up beside the
 // track spine (the player's front-row photo catches them there); then the
 // leaf slides out under the concrete and the gate opens. Each gate leaf
 // swings forward toward the lift on a hinge at its outer end and lies along
 // the track (open in WCkLjKc522o sd1, shut in the player's photo). They are
 // dark green perforated sheet between heavy rusted round rails, with the
 // rider instruction sign at the outer end. Rows 2 and 3 stand on the trays
 // behind the car in front, so this is the only floor that moves. Hinge
 // positions, sizes and the leaf's drop are estimates.
 const leaves=[],gateLeaves=[]
 const gateX=station.aisle(0)+.8,hingeZ=2.42
 const leafD=pit-.01,leafY=P-.0225,leafDrop=.4
 // Where a leaf is: fold 1 level, 0 outer edge down; slide 1 in, 0 under
 // the concrete. It keeps its folded angle the whole way out (the player),
 // sliding along its own plane, so it always crosses the platform edge at
 // the same height, under the slab (.3 thick) and over the rails.
 const leafTilt=Math.asin(leafDrop/leafD),leafOut=(pit+.03)/Math.cos(leafTilt)
 function placeLeaf(f,fold,slide){
  const out=smooth(1-slide)*leafOut
  f.leaf.position.set(f.x,leafY-out*Math.sin(leafTilt),f.side*(.0015+out*Math.cos(leafTilt)))
  f.leaf.rotation.x=f.side*Math.asin(leafDrop*(1-smooth(fold))/leafD)
 }
 {
  const x0=rowOffset(0)+beamF+.03,x1=gateX+.05,w=x1-x0,d=leafD
  const g=new T.Group();stationGroup.add(g)
  // Bare galvanised diamond plate, brighter than the shed's deck.
  const leafM=worldMapped(new T.MeshStandardMaterial({map:diamondTex,color:new T.Color(1.7,1.62,1.5),roughness:.6,metalness:.2,envMapIntensity:.5}),.7)
  const recess=M(0x0c0c0d,.95,0,null)
  for(const side of [-1,1]){
   // Origin at the inner edge, on the middle of the track.
   const leaf=new T.Group();leaf.userData.keep=true;stationGroup.add(leaf)
   const plate=new T.Mesh(new T.BoxGeometry(w,.045,d),leafM);plate.position.set(0,0,side*d/2);plate.castShadow=plate.receiveShadow=true;leaf.add(plate)
   // Its frame, underneath: angles along the edges and two cross bearers.
   for(const z of [.05,d-.05])B(leaf,chassisGrey,0,-.045,side*z,w-.04,.05,.04)
   for(const x of [-w/2+.05,0,w/2-.05])B(leaf,chassisGrey,x,-.045,side*d/2,.04,.05,d-.06)
   leaves.push({leaf,side,x:(x0+x1)/2})
   // The slot it slides into under the slab, and the arms' grey brackets.
   B(g,recess,(x0+x1)/2,P-.415,side*(pit-.004),w+.06,.2,.02,{shadow:false})
   for(const x of [x0+.12,x1-.12]){B(g,chassisGrey,x,P-.62,side*(pit-.03),.09,.2,.06);B(g,chassisGrey,x,P-.545,side*(pit-.05),.05,.05,.1)}
  }
 }
 {
  const g=new T.Group();stationGroup.add(g)
  // Perforated sheet: a staggered pattern .118 m across and .053 m up
  // (scaled off the player's photo); hole is the diameter in metres.
  const perf=hole=>canvasTex(256,230,(c,w,h)=>{
   c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
   c.fillStyle='#000000'
   const r=hole/2/.118*w
   for(const [x,y] of [[0,0],[1,0],[0,1],[1,1],[.5,.5]]){c.beginPath();c.arc(x*w,y*h,r,0,pi*2);c.fill()}
  },true)
  const sheet=hole=>new T.MeshStandardMaterial({color:0x3c4c33,alphaMap:perf(hole),alphaTest:.5,side:T.DoubleSide,roughness:.65,metalness:.3})
  const upperM=sheet(.03),lowerM=sheet(.022)
  const tube=M(0x3a2c20,.62,.4,null),green=M(0x3f5238,.55,.4,null)
  const sign=canvasTex(512,240,(c,w,h)=>{
   c.fillStyle='#f4f1ea';c.fillRect(0,0,w,h)
   for(const y of [10,h-34]){c.fillStyle='#ffffff';c.fillRect(8,y,w-16,24);c.fillStyle='#c8141c';for(let x=4;x<w;x+=30){c.beginPath();c.moveTo(x,y+24);c.lineTo(x+14,y+24);c.lineTo(x+26,y);c.lineTo(x+12,y);c.fill()}}
   c.fillStyle='#161616';c.font='italic bold 18.5px Georgia'
   const lines=['• Remain seated facing forward in an upright position with','your back and shoulders against the seat back and your','head against the head rest. Hold on until the ride comes','to a complete stop.','• Keep all parts of your body inside the train at all times.']
   lines.forEach((t,i)=>c.fillText(t,18,58+i*24))
   c.strokeStyle='#161616';c.lineWidth=2;c.beginPath();c.arc(w/2,h-51,14,0,pi*2);c.stroke()
   c.beginPath();for(let k=0;k<10;k++){const a=-pi/2+k*pi/5,r=k%2?5:12;c.lineTo(w/2+Math.cos(a)*r,h-51+Math.sin(a)*r)}c.closePath();c.fill()
  })
  const signM=new T.MeshStandardMaterial({map:sign,roughness:.55})
  for(const side of [-1,1]){
   // The hinge post with a caged lantern on top (the player's photo).
   beam(g,green,[gateX,P,side*(hingeZ+.04)],[gateX,P+1.5,side*(hingeZ+.04)],.07,.07,{round:true})
   const lamp=new T.Group();lamp.position.set(gateX,P+1.62,side*(hingeZ+.04));g.add(lamp)
   B(lamp,charcoal,0,.13,0,.18,.04,.18);B(lamp,charcoal,0,-.12,0,.14,.03,.14)
   for(const [dx,dz] of [[.06,.06],[-.06,.06],[.06,-.06],[-.06,-.06]])beam(lamp,charcoal,[dx,-.12,dz],[dx,.13,dz],.012,.012)
   const glow=new T.Mesh(new T.CylinderGeometry(.055,.055,.2,10),new T.MeshStandardMaterial({color:0xffe6b0,emissive:0xffb85a,emissiveIntensity:0,roughness:.3}));lamp.add(glow);lanterns.push(glow.material)
   // The leaf, built from its hinge toward the middle of the track.
   const leaf=new T.Group();leaf.position.set(gateX,P,side*hingeZ);g.add(leaf)
   const L1=hingeZ-.025,dz=-side
   const z=f=>dz*f
   const pipe=(a,b,r=.022)=>{const o=beam(leaf,tube,a,b,r*2,r*2,{round:true});o.userData.keep=true}
   pipe([0,.08,z(.03)],[0,.08,z(L1)]);pipe([0,.4,z(.03)],[0,.4,z(L1)],.036);pipe([0,1.06,z(.03)],[0,1.06,z(L1)],.045)
   pipe([0,.05,z(.03)],[0,1.12,z(.03)]);pipe([0,.05,z(L1)],[0,1.12,z(L1)])
   const panelAt=(m,y0,y1)=>{const o=new T.Mesh(new T.PlaneGeometry(L1-.06,y1-y0),m);o.position.set(0,(y0+y1)/2,z((L1+.03)/2));o.rotation.y=pi/2;o.userData.keep=true;m.alphaMap.repeat.set((L1-.06)/.118,(y1-y0)/.106);leaf.add(o)}
   panelAt(upperM,.44,.985);panelAt(lowerM,.1,.36)
   // The short stand-offs that carry the sheet off the rails.
   for(let k=0;k<5;k++){const f=.2+k*(L1-.35)/4;pipe([0,.98,z(f)],[0,1.03,z(f)],.016);pipe([0,.36,z(f)],[0,.45,z(f)],.012)}
   const sg=new T.Mesh(new T.PlaneGeometry(.92,.43),signM);sg.position.set(-.012,.715,z(.62));sg.rotation.y=-pi/2;leaf.add(sg)
   gateLeaves.push({leaf,side})
  }
  // Deck either side beyond the station front for the leaves to swing over,
  // a rail along the load side's outer edge.
  B(g,painted,gateX+1.3,P-.15,-(hingeZ+.45),2.9,.3,.95);B(g,plinth,gateX+1.3,(P-.3)/2,-(hingeZ+.45),2.9,P-.3,.95)
  B(g,painted,gateX+1.3,P-.15,(hingeZ+booth.z0)/2-.04,2.9,.3,booth.z0-hingeZ+.08)
  B(g,plinth,gateX+1.3,(P-.3)/2,(hingeZ+booth.z0)/2-.04,2.9,P-.3,booth.z0-hingeZ+.08)
  for(const h of [.55,1.05])beam(g,tube,[gateX+.1,P+h,-(hingeZ+.9)],[gateX+2.7,P+h,-(hingeZ+.9)],.045,.045,{round:true})
  for(const x of [gateX+.1,gateX+1.4,gateX+2.7])beam(g,tube,[x,P,-(hingeZ+.9)],[x,P+1.08,-(hingeZ+.9)],.05,.05,{round:true})
 }

 // ---- The attendant panels, one on the wall in each corner (the player):
 // a grey enclosure with real-size Allen-Bradley 800T operators (engine/
 // ab800t.js): a red mushroom E-stop on its round yellow legend over a green
 // illuminated jumbo mushroom ENABLE; the back load panel also has the AIR
 // GATES selector. Box size and legends are estimates.
 const panelParts={}
 {
  const g=new T.Group();stationGroup.add(g)
  const boxM=M(0x9a9da0,.42,.45,null),lidM=M(0xa9acaf,.4,.45,null),screwM=M(0xd4d6d8,.3,.8,null),conduit=M(0x8b8e90,.4,.7,null)
  const label=(w,h,draw)=>new T.MeshStandardMaterial({map:canvasTex(w,h,draw),roughness:.5})
  const text=(c,t,x,y,size,color='#f2f2ee',font='Arial')=>{c.fillStyle=color;c.font='bold '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y)}
  // 800T legend plates: engraved square plates standing behind the ring.
  const legend=(words,bg='#17181a',fg='#f2f2ee')=>label(256,300,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(6,6,w-12,h-12);text(c,words,w/2,34,words.length>8?33:44,fg)})
  const stopRing=label(256,256,(c,w,h)=>{
   c.fillStyle='#f5c518';c.fillRect(0,0,w,h);c.fillStyle='#161616';c.font='bold 27px Arial';c.textAlign='center';c.textBaseline='middle'
   const arc=(t,a0,step,r,flip)=>[...t].forEach((ch,i)=>{const a=a0+i*step;c.save();c.translate(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);c.rotate(a+(flip?-pi/2:pi/2));c.fillText(ch,0,0);c.restore()})
   arc('EMERGENCY',-pi/2-4*.24,.24,108,false);arc('STOP',pi/2+1.5*.24,-.24,108,true)
  })
  const enableM=legend('ENABLE'),airM=legend('AIR GATES')
  const lid=new RoundedBoxGeometry(1,1,1,2,.03),discG=new T.CircleGeometry(.046,40)
  for(const id of Object.keys(station.panels)){
   const P0=station.panels[id],front=id.startsWith('front'),air=!!P0.airGates
   const box=new T.Group();box.position.set(P0.at.x,P+panelY,P0.at.z);box.rotation.y=front?-pi/2:pi/2;g.add(box)
   const hgt=air?.5:.36,cy=air?-.07:0
   B(box,boxM,0,cy,-.06,.166,hgt-.01,.1)
   const face=new T.Mesh(lid,lidM);face.position.set(0,cy,-.0075);face.scale.set(.178,hgt,.015);face.castShadow=true;box.add(face)
   for(const x of [-.077,.077])for(const y of [cy-hgt/2+.014,cy+hgt/2-.014]){const s=new T.Mesh(new T.CylinderGeometry(.0055,.0055,.004,12),screwM);s.rotation.x=pi/2;s.position.set(x,y,.0015);box.add(s)}
   // Conduit up the wall to the roof steel.
   beam(box,conduit,[0,cy+hgt/2,-.06],[0,1.5,-.06],.027,.027,{round:true})
   const hub=new T.Mesh(new T.CylinderGeometry(.024,.024,.03,8),conduit);hub.position.set(0,cy+hgt/2+.012,-.06);box.add(hub)
   const name=new T.Mesh(new T.PlaneGeometry(.12,.019),label(320,50,(c,w,h)=>{c.fillStyle='#17181a';c.fillRect(0,0,w,h);text(c,P0.name,w/2,h/2+2,32)}));name.position.set(0,.163,.001);box.add(name)
   const disc=new T.Mesh(discG,stopRing);disc.position.set(0,.09,.0015);box.add(disc)
   const plate=(m,y)=>{const o=new T.Mesh(new T.PlaneGeometry(.062,.073),m);o.position.set(0,y+.0085,.0012);box.add(o)}
   plate(enableM,-.06)
   const estop=operator(box,{type:'stop',y:.09,scale:.001}),enable=operator(box,{type:'dome',y:-.06,scale:.001})
   let knob=null
   if(air){
    plate(airM,-.228)
    const pos=new T.Mesh(new T.PlaneGeometry(.13,.017),label(300,40,(c,w,h)=>{c.fillStyle='#17181a';c.fillRect(0,0,w,h);text(c,'CLOSE',w*.24,h/2+1,27);text(c,'OPEN',w*.76,h/2+1,27)}));pos.position.set(0,-.287,.001);box.add(pos)
    knob=operator(box,{type:'selector',y:-.228,scale:.001})
   }
   panelParts[id]={estop,enable,knob}
  }
 }
 // ---- The train check screen, high on the back wall of the exit side above
 // its panel (the player; WCkLjKc522o sd3 shows it from the platform): the
 // dispatch interval and each seat, a white outline when unlocked, filled
 // green once locked past minimum verify. The layout is an estimate.
 const checkScreen={canvas:document.createElement('canvas'),next:0}
 {
  checkScreen.canvas.width=512;checkScreen.canvas.height=300
  checkScreen.tex=new T.CanvasTexture(checkScreen.canvas);checkScreen.tex.colorSpace=T.SRGBColorSpace
  const P0=station.panels.backUnload
  // Hung from the roof steel on a pole, clear of the window below.
  const tv=new T.Group();tv.position.set(P0.at.x+.3,P+2.4,P0.at.z+.2);tv.rotation.set(0,pi/2,0);stationGroup.add(tv)
  const tilt=new T.Group();tilt.rotation.x=.22;tv.add(tilt)
  B(tilt,M(0x101113,.5,.4,null),0,0,-.03,.74,.46,.05)
  const scr=new T.Mesh(new T.PlaneGeometry(.68,.4),new T.MeshBasicMaterial({map:checkScreen.tex,toneMapped:false}));scr.position.z=-.004;tilt.add(scr)
  const poleM=M(0x2a2b2d,.5,.5,null)
  beam(tv,poleM,[0,.2,-.07],[0,1.12,-.07],.05,.05,{round:true})
  B(tilt,poleM,0,.12,-.07,.18,.1,.04)
 }
 function paintCheck(s){
  const c=checkScreen.canvas.getContext('2d'),W=512,H=300,st=s.stationTrain
  c.fillStyle='#05080b';c.fillRect(0,0,W,H)
  c.fillStyle='#9fb3c8';c.font='bold 22px Arial';c.textAlign='left';c.fillText('TRAIN CHECK',16,32)
  if(st){c.textAlign='right';c.fillText('TRAIN '+(st.id+1),W-16,32)}
  const iv=s.lastDispatch>0?s.time-s.lastDispatch:null
  c.textAlign='left';c.fillStyle='#e8eef4';c.font='bold 20px Arial';c.fillText('INTERVAL',16,72)
  c.font='bold 40px Arial';c.fillText(iv==null?'--:--':Math.floor(iv/60)+':'+String(Math.floor(iv%60)).padStart(2,'0'),130,76)
  if(!st){c.font='bold 22px Arial';c.fillStyle='#9fb3c8';c.fillText('NO TRAIN IN STATION',16,170);return}
  const sz=48,gap=14,left=(W-(SEATS*sz+(SEATS-1)*gap))/2+20
  for(let r=0;r<CARS;r++){
   const y=100+r*(sz+16)
   c.fillStyle='#9fb3c8';c.font='bold 16px Arial';c.textAlign='left';c.fillText('ROW '+(r+1),10,y+sz/2+6)
   for(let i=0;i<SEATS;i++){
    const x=left+i*(sz+gap),ok=st.seats[r*SEATS+i].sensed
    if(ok){c.fillStyle='#22c24a';c.fillRect(x,y,sz,sz)}
    c.strokeStyle=ok?'#22c24a':'#ffffff';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,sz-3,sz-3)
   }
  }
  checkScreen.tex.needsUpdate=true
 }
 // Stairs: the queue up the rear load corner, the exit down from the
 // landing at the lift end.
 {
  const g=new T.Group();world.add(g)
  const railM=M(0x7a1712,.45,.4),woodRail=M(0x86684a,.85,.02,null)
  const stringBulb=new T.SphereGeometry(.035,8,6),stringM=new T.MeshStandardMaterial({color:0xfff0c8,emissive:0xffc060,emissiveIntensity:2.4})
  for(const st of [station.stairs.load,station.stairs.exit]){
   const [tx,tz]=st.top,[fx]=st.foot,n=13,w=st===station.stairs.load?.92:1.1
   for(let i=0;i<n;i++){const f=i/n,x=fx+(tx-fx)*f;B(g,deck,x+(tx-fx)/n/2,P*(i+1)/n-.04,tz,Math.abs(tx-fx)/n+.02,.08,w)}
   const load=st===station.stairs.load
   // The queue stairs have wooden rails hung with string lights (J1QJ0syxH4E sd3).
   if(load)for(const side of [-1,1]){
    const z=tz+side*(w/2+.06)
    for(let k=0;k<=6;k++){const f=k/6,x=fx+(tx-fx)*f;beam(g,woodRail,[x,P*f,z],[x,P*f+1.15,z],.09,.09)}
    const n2=24
    for(let k=0;k<=n2;k++){const f=k/n2,sag=.12*Math.sin((f*6%1)*pi);const b=new T.Mesh(stringBulb,stringM);b.position.set(fx+(tx-fx)*f,P*f+1.3-sag,z);g.add(b)}
   }
   for(const side of [-1,1]){
    beam(g,load?woodRail:railM,[fx,1,tz+side*(w/2+.04)],[tx,P+1,tz+side*(w/2+.04)],load?.08:.05,load?.1:.05,{round:!load})
    beam(g,charcoal,[fx,.1,tz+side*(w/2-.05)],[tx,P-.05,tz+side*(w/2-.05)],.08,.22)
    for(const f of [.33,.66])beam(g,charcoal,[fx+(tx-fx)*f,0,tz+side*(w/2-.05)],[fx+(tx-fx)*f,P*f-.1,tz+side*(w/2-.05)],.1,.1)
   }
  }
 }

 // ---- The maintenance bay beside the station on the exit side (the larger
 // part of the footprint): a taller gabled shed, ridge along the track,
 // rusty corrugated gables, boards and big windows, the storage track in
 // through a door in the brake-run end. Its inside is not in the
 // references and is left plain.
 {
  const g=new T.Group();world.add(g)
  const {x0,x1,z0,z1,eave:be,ridge:br}=bay,zc=(z0+z1)/2,hw=(z1-z0)/2
  const rustM=new T.MeshStandardMaterial({map:rustRoof,roughness:.7,metalness:.35,side:T.DoubleSide})
  B(g,M(0xa9a59c,.9,0,null),(x0+x1)/2,.03,zc,x1-x0,.06,z1-z0)
  wall(g,false,x0,z0+.1,z1,0,be,[{a0:storageZ-2.4,a1:storageZ+2.4,y0:0,y1:P+2.9},{a0:12.6,a1:15.9,y0:P+.6,y1:P+3.9,win:true}])
  wall(g,false,x1,z0+.1,z1,0,be,[{a0:8,a1:15.6,y0:P+.6,y1:P+3.9,win:true}])
  wall(g,true,z1,x0,x1,0,be,[{a0:x0+1,a1:x1-1,y0:P+.6,y1:P+3.9,win:true}])
  for(const x of [x0,x1]){
   const s=new T.Shape([new T.Vector2(z0,0),new T.Vector2(z1,0),new T.Vector2(zc,br-be)])
   const tri=new T.Mesh(new T.ShapeGeometry(s),rustM);tri.position.set(x,be,0);tri.rotation.y=-pi/2;tri.castShadow=true;g.add(tri)
  }
  const across=rustRoof.clone();across.center.set(.5,.5);across.rotation=pi/2;across.repeat.set(8,2);across.needsUpdate=true
  const topM=new T.MeshStandardMaterial({map:across,roughness:.75,metalness:.35})
  for(const side of [-1,1]){
   const run=hw+.5,drop=(br-be)*run/hw,l=Math.hypot(run,drop)
   const roof=new T.Mesh(new T.BoxGeometry(x1-x0+1,.07,l),[fascia,fascia,topM,ceilM,fascia,fascia])
   roof.position.set((x0+x1)/2,br+.06-drop/2,zc+side*run/2);roof.rotation.x=side*Math.atan2(br-be,hw)
   roof.castShadow=roof.receiveShadow=true;g.add(roof)
  }
  B(g,0x5a3020,(x0+x1)/2,br+.13,zc,x1-x0+1,.1,.42)
  // Inside: a work platform at deck height along the storage track.
  B(g,deck,(x0+x1)/2,P-.04,storageZ+2.7,x1-x0-1.2,.08,1.6)
  for(let x=x0+1;x<x1-.6;x+=2.6)B(g,charcoal,x,(P-.08)/2,storageZ+3.4,.12,P-.08,.12)
  B(g,steelRed,(x0+x1)/2,be-.2,zc,x1-x0-.2,.3,.2)
  const lamp=new T.PointLight(0xfff4e0,3,14,1.4);lamp.position.set((x0+x1)/2,be-.5,zc);g.add(lamp)
 }

 // ---- Theming and the queue.
 {
  const g=new T.Group();world.add(g)
  // The black smokestack in front of the load side by the lift (seen over
  // the roof from the brake run and in front of the station from the lift),
  // and the white air receiver at the rear load corner (HEYCHtg8K3o).
  const sk=[8.4,-10.2]
  const stack=new T.Mesh(new T.CylinderGeometry(.36,.46,17,20),M(0x1c1c1d,.7,.4));stack.position.set(sk[0],8.5,sk[1]);stack.castShadow=true;g.add(stack)
  for(const y of [3,7,11,15]){const band=new T.Mesh(new T.CylinderGeometry(.49-y*.0065,.49-y*.0065,.14,20),M(0x2b2b2c,.6,.6));band.position.set(sk[0],y,sk[1]);g.add(band)}
  B(g,0x5b3a2c,sk[0],.6,sk[1],1.4,1.2,1.4)
  const tk=[-9.2,-5.7]
  const tank=new T.Mesh(new T.CapsuleGeometry(.75,3.2,8,20),M(0xe8e9e6,.4,.3));tank.position.set(tk[0],2.4,tk[1]);tank.castShadow=true;g.add(tank)
  for(const a of [0,2.1,4.2])beam(g,charcoal,[tk[0]+Math.cos(a)*.6,0,tk[1]+Math.sin(a)*.6],[tk[0]+Math.cos(a)*.5,.9,tk[1]+Math.sin(a)*.5],.07,.07)
  // Queue switchbacks: dark pipe rails either side of each run.
  const rail=M(0x2a2523,.5,.5,null),{near,far,top,width,runs}=yard
  for(let i=0;i<=runs;i++){
   const z=top+width/2-i*width
   for(const h of [.45,.95])beam(g,rail,[far-.6,h,z],[near+.6,h,z],.045,.045,{round:true})
   for(let x=far;x<=near;x+=2.4)beam(g,rail,[x,0,z],[x,1,z],.06,.06,{round:true})
  }
  // The brick entrance sign and the McTavish Steel arch over the entry.
  const brick=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#5b2a1e';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=16)for(let x=(y/16%2)*16;x<w;x+=32){const v=120+rnd()*60|0;c.fillStyle=`rgb(${v},${v*.42|0},${v*.3|0})`;c.fillRect(x+1,y+1,30,14)}},true)
  const brickM=new T.MeshStandardMaterial({map:brick,roughness:.85});brick.repeat.set(2,1)
  const sign=new T.Group();sign.position.set(-44,0,-20.6);g.add(sign)
  const wall=new T.Mesh(new T.BoxGeometry(7,2.4,.8),brickM);wall.position.y=1.2;wall.castShadow=true;sign.add(wall)
  const letters=canvasTex(1024,200,(c,w,h)=>{c.fillStyle='#0000';c.clearRect(0,0,w,h);c.font='bold 150px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#b44a1d';c.strokeStyle='#2a1208';c.lineWidth=10;c.strokeText('IRON MENACE',w/2,h/2);c.fillText('IRON MENACE',w/2,h/2)})
  const lm=new T.Mesh(new T.PlaneGeometry(6.6,1.3),new T.MeshStandardMaterial({map:letters,transparent:true,roughness:.4,metalness:.6}));lm.position.set(0,2.95,.05);sign.add(lm)
  const lm2=lm.clone();lm2.rotation.y=pi;lm2.position.z=-.05;sign.add(lm2)
  const archTex=canvasTex(1024,160,(c,w,h)=>{c.fillStyle='#1d1b1a';c.fillRect(0,0,w,h);c.fillStyle='#d8d0c0';c.font='bold 110px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('McTAVISH STEEL',w/2,h/2+6)})
  const arch=new T.Group();arch.position.set(yard.far-5,0,-12.6);g.add(arch)
  for(const z of [-2.6,2.6])beam(arch,M(0x2a2523,.5,.5),[0,0,z],[0,4.6,z],.3,.3)
  const bar=new T.Mesh(new T.BoxGeometry(.25,.9,6),[charcoal,charcoal,charcoal,charcoal,new T.MeshStandardMaterial({map:archTex}),new T.MeshStandardMaterial({map:archTex})]);bar.position.y=4.5;bar.rotation.y=pi/2*0;arch.add(bar)
  bar.material[4].map.center.set(.5,.5)
  batch(g)
 }

 // ---- Transition markers for the omitted course.
 const ghostM=new T.MeshBasicMaterial({color:0xff7a3a,transparent:true,opacity:.28,depthWrite:false})
 {
  // A short dashed continuation past each end, fading, and a plain sign.
  const g=new T.Group();world.add(g)
  const end=at(L)
  for(let i=0;i<10;i++){
   const a=end.a-i*.16,r=7,f=(1-i/10)
   const x=end.x+Math.sin(-a)*0-Math.cos(a)*0+(-Math.sin(end.a)+Math.sin(a))*r*0
   const p=V(end.x,end.y,0).add(V(Math.cos(a),Math.sin(a),0).multiplyScalar(i*.9))
   const m=new T.Mesh(new T.BoxGeometry(.75,.2,1.4),ghostM.clone());m.material.opacity=.32*f;m.position.copy(p);m.rotation.z=a;g.add(m)
  }
  const start=at(0)
  for(let i=1;i<10;i++){const m=new T.Mesh(new T.BoxGeometry(.75,.2,1.4),ghostM.clone());m.material.opacity=.32*(1-i/10);m.position.set(start.x-i*.9,start.y,0);g.add(m)}
  const sign=(text,x,y,z,rot)=>{
   const tex=canvasTex(1024,256,(c,w,h)=>{c.fillStyle='#101418e6';c.fillRect(0,0,w,h);c.strokeStyle='#ff7a3a';c.lineWidth=10;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#fff';c.font='bold 64px Arial';c.textAlign='center';c.textBaseline='middle';const [a,b]=text.split('\n');c.fillText(a,w/2,h*.36);c.font='44px Arial';c.fillStyle='#ffc9a8';c.fillText(b,w/2,h*.7)})
   const m=new T.Mesh(new T.PlaneGeometry(5,1.25),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.rotation.y=rot;g.add(m)
  }
  sign('COURSE NOT MODELLED\nthe train continues off the model here',end.x-3,6,4.6,-pi/2)
  sign('COURSE NOT MODELLED\ntrains return onto the brake run here',start.x-2,brakeY+2.6,0,pi/2)
 }

 // ---- The train: three cars a train, seven across (B&M dive). Each row
 // is a dark crossbeam with black seat frames and a yellow footrest in
 // front. Seat space: x across, y up, z forward; the seated figures' backs
 // are at z of about .17, their chests reach .42 to .5 and their shoulders
 // are about 1.5 up, so the seat and restraint are built round that.
 //
 // Moulded parts are lofted: a skin through sections of the same point
 // count, capped at both ends. A section that is one surface out and back
 // (a C-shaped pad) is capped by joining its two halves (fold), otherwise
 // by a fan. Sides face away from the section's centre, caps away from the
 // next section.
 const cen=r=>{const c=V();for(const p of r)c.add(V(...p));return c.divideScalar(r.length)}
 function loft(rings,{fold=false}={}){
  const n=rings[0].length,pos=[],idx=[],P=i=>V(pos[3*i],pos[3*i+1],pos[3*i+2])
  const face=(tri,out)=>{const [a,b,c]=tri.map(P);if(b.clone().sub(a).cross(c.clone().sub(a)).dot(out)<0)tri.reverse();idx.push(...tri)}
  for(const r of rings)for(const p of r)pos.push(p[0],p[1],p[2])
  // The sides face out when the sections run anticlockwise about the
  // direction of the loft (from the first section's vector area).
  const mid=rings[Math.floor(rings.length/2)],c0=cen(mid),axis=cen(rings[Math.min(rings.length-1,Math.floor(rings.length/2)+1)]).sub(cen(rings[Math.max(0,Math.floor(rings.length/2)-1)])),area=V()
  mid.forEach((p,j)=>area.add(V(...p).sub(c0).cross(V(...mid[(j+1)%n]).sub(c0))))
  const flip=area.dot(axis)<0
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;if(flip)idx.push(a,a+n,b,b,a+n,b+n);else idx.push(a,b,a+n,b,b+n,a+n)}
  for(const [ri,nb] of [[0,1],[rings.length-1,rings.length-2]]){
   const r=rings[ri],out=cen(r).sub(cen(rings[nb])),base=pos.length/3
   for(const p of r)pos.push(...p)
   if(fold)for(let j=0;j<n/2-1;j++){const a=base+j,b=base+j+1,c=base+n-1-j,d=base+n-2-j;face([a,b,c],out);face([b,d,c],out)}
   else{const c=cen(r);pos.push(c.x,c.y,c.z);for(let j=0;j<n;j++)face([base+n,base+j,base+(j+1)%n],out)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
 }
 // Round off a closed polygon's corners (Chaikin, twice).
 const chaikin=(pts,times=2)=>{for(let k=0;k<times;k++){const o=[];pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];o.push(p.map((v,j)=>.75*v+.25*q[j]),p.map((v,j)=>.25*v+.75*q[j]))});pts=o}return pts}
 // A padded tube along a curve with radius r(t), its ends closed.
 function pipe(pts,r,seg=32,rs=10){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p))),fr=curve.computeFrenetFrames(seg,false),rings=[]
  for(let i=0;i<=seg;i++){
   const t=i/seg,p=curve.getPointAt(t),N=fr.normals[i],B=fr.binormals[i],rad=typeof r==='function'?r(t):r,ring=[]
   for(let j=0;j<rs;j++){const a=2*pi*j/rs;ring.push([p.x+rad*(Math.cos(a)*N.x+Math.sin(a)*B.x),p.y+rad*(Math.cos(a)*N.y+Math.sin(a)*B.y),p.z+rad*(Math.cos(a)*N.z+Math.sin(a)*B.z)])}
   rings.push(ring)
  }
  return loft(rings)
 }
 // The red shell, from the close-ups of the seat backs on the lift and in
 // the station (bkBCe42T1CA, R41mXtTJV4E, EvNW9FCkSYI): a glossy hood like a
 // helmet, domed across and over the top, wrapping forward round the
 // headrest with a dark rim at its edge; broad shoulder wings under the
 // hoop, flat-topped with rounded outer corners; a raised spine that
 // narrows from the hood down to two holes; side facets, then a chamfer
 // along each side edge; below a shallow chevron waist line a recessed
 // apron tucking forward to a blunt shield point at the foot. The hoop
 // leaves through a black bearing block with a bolt either side of the
 // hood. Built as horizontal sections lofted from the foot to the top; the
 // columns follow the spine edge and the chamfer so those creases stay
 // sharp (duplicated columns split the normals).
 const shellF=.1,shellY0=1.02,shellSH=1.67,shellTop=1.945,hoodW=.118
 const shellWidth=y=>{
  if(y<=shellY0+.13)return .03+.15*Math.pow(Math.max(0,(y-shellY0)/.13),.7)
  if(y<=shellSH-.035)return .18+.07*smooth((y-shellY0-.13)/(shellSH-.035-shellY0-.13))
  // Rounded outer corner, then the flat top of the wing to the hood's side.
  if(y<shellSH){const t=(y-(shellSH-.035))/.035;return .215+.035*Math.sqrt(Math.max(0,1-t*t))}
  if(y<=shellTop-hoodW)return hoodW
  const t=(y-(shellTop-hoodW))/hoodW;return hoodW*Math.sqrt(Math.max(0,1-t*t))
 }
 const spineW=y=>y<1.29?0:Math.min(shellWidth(y),.045+.07*smooth((y-1.29)/(shellSH-1.29)))
 // Across each half: a in 0..1, region 0 the spine or hood, 1 the facet, 2 the chamfer.
 const shellX=(a,y,region)=>{
  const w=shellWidth(y),sp=spineW(y),xc=sp+.78*(w-sp)
  return region===0?3*a*sp:region===1?sp+(a-1/3)/(.8-1/3)*(xc-sp):xc+(a-.8)/.2*(w-xc)
 }
 function shellDepth(a,y,region){
  const sp=spineW(y),x=shellX(a,y,region),waist=1.3+.13*Math.min(1,x/.25)
  // Above the wings the hood is one dome, round across and over the top.
  if(y>shellSH){
   const u=Math.min(1,x/Math.max(shellWidth(y),1e-4)),k=y>shellTop-hoodW?(y-(shellTop-hoodW))/hoodW:0
   return .03+(.172*(.3+.7*Math.sqrt(Math.max(0,1-k*k)))-.03)*Math.max(0,1-u*u)**.35
  }
  // Above the waist the facets lean back toward the shoulders, so they face up and back.
  const facet=t=>y>=waist?.062+.05*smooth((y-waist)/(shellSH-waist))-.025*t:Math.max(.02,.062-.026*t-.04*(waist-y)/(waist-shellY0))+(x<.07?.012*(1-x/.07):0)
  if(region===0){
   if(sp<.002)return facet(0)
   let d=.096+.054*smooth((y-1.29)/(shellSH-1.34))+.022*(1-(3*a)**2)
   if(y>shellTop-hoodW){const k=(y-(shellTop-hoodW))/hoodW;d*=.3+.7*Math.sqrt(Math.max(0,1-k*k))}
   return d
  }
  if(region===1)return facet((a-1/3)/(.8-1/3))
  const t=(a-.8)/.2,dF=facet(1);return dF-(dF-.026)*t**1.4
 }
 // How far the front edge stands forward of the seat back: the hood wraps
 // round the headrest's sides and top, the wings round the seat's sides.
 const shellFront=(x,y,a)=>{
  if(y<=shellSH)return .05*a**4
  const r=y>1.9?.05*((y-1.9)/.045)**2:0
  return (y>1.931?.072:.072*smooth((Math.abs(x)-.106)/.008))-r
 }
 function shellGeometry(){
  const ys=[]
  for(let y=shellY0;y<shellY0+.13;y+=.02)ys.push(y)
  for(let y=shellY0+.13;y<shellSH-.035;y+=.04)ys.push(y)
  for(let y=shellSH-.035;y<shellSH-.002;y+=.008)ys.push(y)
  ys.push(shellSH-.001)
  for(let y=shellSH+.001;y<shellTop-hoodW;y+=.04)ys.push(y)
  for(let y=shellTop-hoodW;y<shellTop-.004;y+=.014)ys.push(y)
  ys.push(shellTop-.002)
  const half=[[.08,0],[.17,0],[.25,0],[1/3,0],[1/3,1],[.43,1],[.53,1],[.63,1],[.72,1],[.8,1],[.8,2],[.87,2],[.94,2],[1,2]]
  const cols=[...[...half].reverse().map(([a,r])=>[-1,a,r]),[1,0,0],...half.map(([a,r])=>[1,a,r])]
  return loft(ys.map(y=>{
   const back=cols.map(([d,a,r])=>[d*shellX(a,y,r),y,shellF-shellDepth(a,y,r)])
   const front=[...cols].reverse().map(([d,a,r])=>{const x=d*shellX(a,y,r);return [x,y,shellF+shellFront(x,y,a)]})
   return [...back,...front]
  }))
 }
 // The dark rim along the hood's front edge.
 function shellRim(){
  const pts=[],add=(x,y)=>pts.push([x,y,shellF+shellFront(x,y,1)-.004])
  for(let y=shellSH+.02;y<shellTop-hoodW;y+=.05)add(-shellWidth(y),y)
  for(let k=0;k<=12;k++){const th=pi-pi*k/12,y=shellTop-hoodW+hoodW*Math.sin(th)-.002;add(hoodW*Math.cos(th)*.995,y)}
  for(let y=shellTop-hoodW-.05;y>shellSH+.01;y-=.05)add(shellWidth(y),y)
  return pipe(pts,.008,48,6)
 }
 // The seat, from the factory photograph of the train without its shells:
 // one black moulding with a contoured back whose shoulder wings stand
 // forward, narrowing into a tall rounded headrest, and a deep pan with
 // high hip wings and a front edge that curls up under the knees.
 function seatBack(){
  // y, half width, front z, thickness, how far the side wings stand forward
  const rows=[[.86,.22,.21,.1,.02],[.95,.225,.2,.1,.04],[1.1,.225,.188,.1,.05],[1.26,.235,.18,.1,.058],[1.4,.245,.175,.1,.06],[1.48,.245,.172,.1,.05],[1.53,.225,.17,.1,.03],[1.57,.17,.168,.105,.008],[1.61,.112,.167,.11,0],[1.7,.104,.166,.115,0],[1.8,.108,.164,.115,0],[1.86,.106,.162,.112,0],[1.895,.094,.16,.106,0],[1.915,.07,.157,.097,0],[1.928,.034,.153,.082,0]]
  return loft(rows.map(([y,w,f,t,b])=>chaikin([[-w,f-t],[w,f-t],[w,f+b],[w*.8,f+b*.95],[w*.56,f-.004],[-w*.56,f-.004],[-w*.8,f+b*.95],[-w,f+b]]).map(([x,z])=>[x,y,z])))
 }
 function seatPan(){
  // z, half width, top of the pan, top of the side wings, underside
  const rows=[[.1,.22,.9,.96,.8],[.18,.24,.9,1.04,.8],[.3,.25,.9,1.075,.8],[.4,.245,.9,1.02,.805],[.5,.235,.903,.965,.815],[.58,.225,.912,.955,.83],[.635,.21,.93,.952,.85],[.66,.18,.935,.945,.875]]
  return loft(rows.map(([z,w,top,side,bot])=>chaikin([[-w,bot],[w,bot],[w,side],[w*.83,side],[w*.62,top+.012],[-w*.62,top+.012],[-w*.83,side],[-w,side]]).map(([x,y])=>[x,y,z])))
 }
 // Side plate of the seat frame, drawn in z (forward) and y.
 const seatFoot=beamY1-seatY-.01
 function sidePlate(){
  const at=pts=>pts.map(([z,y])=>new T.Vector2(-z,y)),f=seatFoot
  const s=new T.Shape(at([[-.05,f],[.34,f],[.36,f+.03],[.5,.8],[.5,.84],[.08,.84],[-.03,.7]]))
  s.holes.push(new T.Path(at([[.02,f+.05],[.17,f+.05],[.1,.77],[.055,.72]])),new T.Path(at([[.23,f+.06],[.3,f+.06],[.4,.79],[.17,.79]])))
  return new T.ExtrudeGeometry(s,{depth:.018,bevelEnabled:false}).rotateY(pi/2)
 }
 const seatGeo={back:seatBack(),pan:seatPan(),shell:shellGeometry(),
  // The black frame that stands the seat clear of the crossbeam (the
  // factory photograph, f60X7NhdKTY sd3): each side a plate with cut-outs
  // from the beam to the pan, sloping forward, and a rail up the back into
  // the shell; a cross tube between them.
  frame:sidePlate(),
  rail:pipe([[0,seatFoot,-.03],[0,.74,.0],[0,1.06,.075]],.02,6,8),
  cross:new T.CylinderGeometry(.02,.02,.26,10),
  bearing:new RoundedBoxGeometry(.055,.06,.085,2,.012),bolt:new T.CylinderGeometry(.014,.014,.012,12),rim:shellRim()}
 // The two holes at the foot of the spine.
 const holeGeo=new T.CylinderGeometry(.017,.017,.02,12),holeY=1.33,holeZ=shellF-shellDepth(.024/spineW(1.33)/3,holeY,0)-.004
 const seatM=M(0x17181a,.58,.08,null),hornM=M(0x141517,.5,.06,null),vestFabM=M(0x3b3e43,.86,.02,null),pipingM=M(0x7a7e84,.7,.05,null),gripM=M(0xe8681a,.36,.35,null),lapM=M(0xeeaa10,.5,.05,null),shellM=new T.MeshPhysicalMaterial({color:0xd8301a,roughness:.36,metalness:0,clearcoat:.5,clearcoatRoughness:.2}),metalM=M(0xb8bcc0,.3,.9,null)
 // The restraint, from the factory photograph and the on-ride stills
 // (ZDuOJEw0tTU, wIQmsd4EAXk, EvNW9FCkSYI): it pivots behind the headrest
 // inside the shell (hinge). An orange horseshoe runs round behind the
 // headrest and out of the shell's sides to the black padded horns, which
 // rise over the shoulders (the riders' grips) and run down the front of
 // the chest; short orange tubes take them down into a yellow lap moulding
 // with the black buckle housing on top, black pads over each thigh and a
 // strap down to the seat. Between the horns a dark grey padded vest with a
 // deep V neck covers the chest down to the lap moulding.
 const hinge=V(0,1.722,.02)
 const hl=([x,y,z])=>[x,y-hinge.y,z-hinge.z]
 const vestRows=[[1.555,.1,.215,.398],[1.5,.096,.222,.422],[1.44,.08,.222,.442],[1.38,.054,.21,.456],[1.33,.022,.192,.463],[1.3,0,.18,.465],[1.25,0,.165,.466],[1.2,0,.15,.464],[1.15,0,.135,.462]]
 function vestHalf(d){
  // Rows: y, inner (the V neck) and outer half width, the face against the
  // rider; the panel wraps round the chest and is slightly puffed.
  const th=.028
  return loft(vestRows.map(([y,xi,xo,z])=>{
   const zf=x=>z-.5*x*x,a=d*Math.max(xi,.004),b=d*xo,m1=a+(b-a)*.33,m2=a+(b-a)*.67
   return chaikin([[a,zf(a)],[m1,zf(m1)],[m2,zf(m2)],[b,zf(b)],[b,zf(b)+th],[m2,zf(m2)+th+.01],[m1,zf(m1)+th+.01],[a,zf(a)+th]]).map(([x,zz])=>hl([x,y,zz]))
  }))
 }
 function lapMoulding(){
  // Across the lap: the top rises in a hump where each orange tube enters
  // and dips to the buckle; underneath, two lobes over the thighs and a
  // notch in the middle; the lobes stand forward. Rounded off at the ends.
  const hump=x=>Math.exp(-(((Math.abs(x)-.125)/.055)**2)),xs=[-.25,-.244,-.232,-.21,-.19,-.17,-.15,-.13,-.11,-.08,-.05,-.02,0,.02,.05,.08,.11,.13,.15,.17,.19,.21,.232,.244,.25]
  return loft(xs.map(x=>{
   const u=Math.abs(x),top=1.15+.024*hump(x)-.026*smooth((u-.18)/.07),bot=1.072-.042*Math.exp(-(((u-.13)/.06)**2))+.02*smooth((u-.2)/.05)
   const zb=.448,zf=.56+.03*Math.exp(-(((u-.12)/.075)**2))-.045*smooth((u-.17)/.08),h=top-bot,dz=zf-zb
   const s=u>.245?.35:u>.238?.75:1,cy=(top+bot)/2,cz=(zb+zf)/2
   return chaikin([[zb,bot+.12*h],[zb+.7*dz,bot],[zf,bot+.22*h],[zf,top-.3*h],[zb+.7*dz,top-.12*h],[zb+.25*dz,top],[zb,top-.08*h],[zb,cy]],1).map(([z,y])=>hl([x,cy+(y-cy)*s,cz+(z-cz)*s]))
  }))
 }
 function thighPad(d){
  // A black pad over the top and sides of each thigh, its front rounded.
  const cx=d*.145,cy=.965,ri=.086,ro=.114,ang=[-.25,.2,.7,1.2,1.57,1.94,2.44,2.94,3.39]
  return loft([.42,.47,.53,.58,.615,.64,.655].map((z,i,a)=>{
   const s=i<a.length-2?1:i===a.length-2?.8:.45,ring=[]
   for(const t of ang)ring.push([cx+ro*Math.cos(t)*s,cy+ro*Math.sin(t)*s,z])
   for(const t of [...ang].reverse())ring.push([cx+ri*Math.cos(t)*s,cy+ri*Math.sin(t)*s,z])
   return chaikin(ring,1).map(hl)
  }),{fold:true})
 }
 const hornPts=d=>[[d*.207,1.668,.25],[d*.215,1.674,.33],[d*.225,1.648,.4],[d*.235,1.578,.452],[d*.237,1.49,.474],[d*.222,1.39,.48],[d*.192,1.3,.477],[d*.165,1.24,.47]].map(hl)
 const vestGeo={
  hoop:pipe([[-.207,1.668,.27],[-.222,1.695,.19],[-.235,1.722,.11],[-.19,1.736,.045],[-.13,1.726,.015],[-.06,1.724,0],[0,1.724,-.003],[.06,1.724,0],[.13,1.726,.015],[.19,1.736,.045],[.235,1.722,.11],[.222,1.695,.19],[.207,1.668,.27]].map(hl),.024,48,10),
  // About 7 cm through the padding, slimmer where the riders hold it.
  horn:[-1,1].map(d=>pipe(hornPts(d),t=>.029+.008*smooth(t/.1)*smooth((1-t)/.1)-.006*Math.exp(-(((t-.36)/.1)**2)),40,12)),
  collar:[-1,1].map(d=>pipe([[d*.207,1.667,.235],[d*.208,1.669,.285]].map(hl),.033,2,12)),
  low:[-1,1].map(d=>pipe([[d*.162,1.25,.47],[d*.152,1.19,.478],[d*.132,1.13,.487]].map(hl),.021,10,10)),
  vest:[-1,1].map(vestHalf),
  // Light grey piping down each side of the V neck (factory photograph).
  piping:[-1,1].map(d=>pipe(vestRows.filter(r=>r[1]>0).concat([vestRows.find(r=>!r[1])]).map(([y,xi,,z])=>hl([d*(xi+.004),y,z-.5*xi*xi+.034])),.0055,16,6)),
  lap:lapMoulding(),
  pad:[-1,1].map(thighPad),
  buckle:new RoundedBoxGeometry(.075,.036,.062,2,.012),
  latch:new T.BoxGeometry(.04,.004,.022),
  // The belt as it runs from the buckle down over the front of the moulding.
  strap:loft([[0,1.142,.51],[0,1.14,.548],[0,1.12,.574],[0,1.09,.583],[0,1.062,.58]].map(([,y,z],i,a)=>{const n=a[Math.min(i+1,a.length-1)],p=a[Math.max(i-1,0)],dy=n[1]-p[1],dz=n[2]-p[2],l=Math.hypot(dy,dz),ny=dz/l*.005,nz=-dy/l*.005;return [[-.023,y-ny,z-nz],[.023,y-ny,z-nz],[.023,y+ny,z+nz],[-.023,y+ny,z+nz]].map(hl)}))
 }
 function buildVest(){
  const v=new T.Group()
  v.add(new T.Mesh(vestGeo.hoop,gripM),new T.Mesh(vestGeo.lap,lapM))
  for(const k of [0,1])v.add(new T.Mesh(vestGeo.horn[k],hornM),new T.Mesh(vestGeo.collar[k],hornM),new T.Mesh(vestGeo.low[k],gripM),new T.Mesh(vestGeo.vest[k],vestFabM),new T.Mesh(vestGeo.piping[k],pipingM),new T.Mesh(vestGeo.pad[k],hornM))
  const buckle=new T.Mesh(vestGeo.buckle,hornM);buckle.position.set(...hl([0,1.152,.5]));buckle.rotation.x=.3;v.add(buckle)
  const latch=new T.Mesh(vestGeo.latch,metalM);latch.position.set(...hl([0,1.171,.508]));latch.rotation.x=.3;v.add(latch)
  const strap=new T.Mesh(vestGeo.strap,hornM);v.add(strap)
  v.traverse(o=>{if(o.isMesh)o.castShadow=true})
  return {v,strap}
 }
 // Where riders hold on: the front of each horn just above the shoulder.
 // Fully open the restraint stands about 97 degrees up from closed: the
 // horns rise straight up from the shoulder hoop and the lap moulding sits
 // on top, a little higher than the hood. Measured against open restraints
 // on an empty train in the station of Yukon Striker, a B&M dive coaster
 // with the same vest restraint (5EGYibfCYCw); no clear still of Iron
 // Menace's own open restraints was found, so the angle is an estimate.
 const vestOpen=1.7
 const imHarness={hinge,gripCentre:d=>V(...hl([d*.235,1.565,.457])),gripAxis:()=>V(0,-.86,.5)}
 // The belt's lower run, from the moulding to the seat's front edge, drawn
 // between the two each frame; when unbuckled its tongue lies on the seat.
 const beltLow=V(...hl([0,1.062,.58])),beltSeat=V(0,.935,.64),beltGeo=new T.BoxGeometry(.046,1,.01),axisX=V(1,0,0),beltA=V(),beltD=V()
 function placeBelt(m,turn){
  beltA.copy(beltLow).applyAxisAngle(axisX,turn).add(hinge)
  beltD.subVectors(beltA,beltSeat);const len=beltD.length()
  m.position.copy(beltSeat).addScaledVector(beltD,.5);m.scale.set(1,len,1);m.quaternion.setFromUnitVectors(up,beltD.divideScalar(len))
 }
 const frameM=M(0x1d1e20,.55,.35,null),stripeM=M(0xe46a1c,.45,.2,null)
 const casterM=M(0xd8d8d2,.4,.2,null),casterGeo=new T.CylinderGeometry(.05,.05,.04,14)
  // The tray (f60X7NhdKTY, J1QJ0syxH4E, R41mXtTJV4E): a yellow moulding
 // across the row behind the seats, steep against the seat frames and flat
 // toward the next row, with an orange cap on each end over the black beam
 // end and its caster. With the dark plate behind it, which rides with the
 // car (f60X7NhdKTY sd3 shows it in place with the front floor open), it is
 // the floor the next row stands on to board: only the front row needs the
 // station's moving floor. Profile x runs back from the crossbeam.
 const restProfile=new T.Shape([[0,-.06],[.7,-.06],[.72,-.025],[.69,.012],[.34,.012],[.1,.13],[0,.145]].map(([x,y])=>new T.Vector2(-x,y)))
 const restGeo=new T.ExtrudeGeometry(restProfile,{depth:4.24,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2})
 const tipGeo=new T.ExtrudeGeometry(new T.Shape([[.3,-.07],[.74,-.07],[.745,-.02],[.7,.03],[.42,.04],[.3,.02]].map(([x,y])=>new T.Vector2(-x,y))),{depth:.1,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2})
 // That plate: from the tray to just short of the next row's seats, over
 // the track channel only (the wing seats stand over the platform).
 const aisleA=seatX-.08-.74,aisleB=beamF-CAR+.03
 const aisleGeo=new T.BoxGeometry(aisleA-aisleB,.035,2*station.edge-.06)
 const aisleM=new T.MeshStandardMaterial({map:diamondTex,color:0x55504c,roughness:.6,metalness:.55})
 // Rider instruction decals on the slope near each end; the wording cannot
 // be read in the footage, so only the layout is drawn.
 const decalTex=canvasTex(128,96,(c,w,h)=>{c.fillStyle='#f4f1ea';c.fillRect(0,0,w,h);c.fillStyle='#c8141c';c.fillRect(0,0,w,22);c.fillStyle='#1a1a1a';for(let i=0;i<3;i++){c.fillRect(8+i*40,32,30,30);c.fillRect(8+i*40,68,30,4);c.fillRect(8+i*40,76,24,4)}})
 const decalM=new T.MeshStandardMaterial({map:decalTex,roughness:.6}),decalGeo=new T.PlaneGeometry(.16,.12)
 // Under each row (the factory photograph, IV1eA1UZgDc sd1, zhYsaonrPFs
 // sd3, f60X7NhdKTY sd3): a box beam the width of the car carries the
 // seats, dark maroon, its front corners cut back, the car plate on its
 // load-side end and a caster under each end. Below it a keel narrows down
 // and back to the black chassis on the spine, inside the station's track
 // channel. The front car's beam carries red stripes and the ride name.
 function skewBox(f){
  const g=new T.BoxGeometry(1,1,1),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...f(Math.sign(p.getX(i)),Math.sign(p.getY(i)),Math.sign(p.getZ(i))))
  g.computeVertexNormals();return g
 }
  const rowBeamGeo=(()=>{
  const sh=new T.Shape([[beamR,-beamEnd],[seatX+.3,-beamEnd],[beamF,-1.85],[beamF,1.85],[seatX+.3,beamEnd],[beamR,beamEnd]].map(([x,z])=>new T.Vector2(x,z)))
  const g=new T.ExtrudeGeometry(sh,{depth:beamY1-beamY0-.03,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2})
  g.rotateX(-pi/2);g.translate(0,beamY0+.015,0);return g
 })()
 const keelGeo=skewBox((sx,sy,sz)=>sy>0?[sx>0?beamF-.04:beamR+.04,beamY0+.02,sz*.86]:[sx>0?seatX+.36:seatX-.02,.44,sz*.4])
 const spineGeo=skewBox((sx,sy,sz)=>[sx>0?.58:-1.32,sy>0?.5:.3,sz*(sy>0?.32:.26)])
 const rowBeamM=new T.MeshPhysicalMaterial({color:0x4a171c,roughness:.45,metalness:.1,clearcoat:.35,clearcoatRoughness:.4,envMapIntensity:.6})
 const chassisM=M(0x1b1c1f,.5,.5,null),wHubM=M(0x8d9196,.35,.8,null),polyM=M(0x8f8b80,.6,.02,null)
 const roadGeo=new T.CylinderGeometry(.12,.12,.085,18),stopGeo=new T.CylinderGeometry(.08,.08,.07,16),guideGeo=new T.CylinderGeometry(.08,.08,.065,16),wHubGeo=new T.CylinderGeometry(.05,.05,.1,10)
 const noseTex=canvasTex(1024,64,(c,w,h)=>{
  c.fillStyle='#4a171c';c.fillRect(0,0,w,h)
  c.fillStyle='#b3151d'
  for(const x0 of [70,300,w-300-150,w-70-150])for(let i=0;i<6;i++){const x=x0+i*26;c.beginPath();c.moveTo(x,h);c.lineTo(x+12,h);c.lineTo(x+40,0);c.lineTo(x+28,0);c.fill()}
  c.font='bold 40px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#7d2326';c.fillText('IRON  MENACE',w/2,h/2+2)
 })
 const noseM=new T.MeshPhysicalMaterial({map:noseTex,roughness:.45,metalness:.1,clearcoat:.35,clearcoatRoughness:.4,envMapIntensity:.6})
 const trains=[0,1].map(()=>{
  const cars=[]
  for(let k=0;k<CARS;k++){
   const car=new T.Group();world.add(car)
   car.matrixAutoUpdate=false
   // Chassis: a black frame on the spine with a wheel carrier at each
   // corner (road wheel on the rail, a guide wheel outside it and an
   // up-stop under it), the drive fin under it, and the coupling back to
   // the next car.
   {const sp=new T.Mesh(spineGeo,chassisM);sp.castShadow=true;car.add(sp)}
   for(const x of [-1.05,.35])for(const side of [-1,1]){
    const z=side*gauge
    B(car,chassisM,x,.37,side*.56,.34,.1,.52)
    B(car,chassisM,x,.05,side*(gauge+.27),.3,.64,.05)
    B(car,chassisM,x,-.27,side*(gauge+.1),.26,.06,.38)
    const rw=new T.Mesh(roadGeo,polyM);rw.rotation.x=pi/2;rw.position.set(x,railR+.12,z);car.add(rw)
    const us=new T.Mesh(stopGeo,polyM);us.rotation.x=pi/2;us.position.set(x,-railR-.08,z);car.add(us)
    const gw=new T.Mesh(guideGeo,polyM);gw.position.set(x,0,side*(gauge+railR+.08));car.add(gw)
    for(const y of [railR+.12,-railR-.08]){const h=new T.Mesh(wHubGeo,wHubM);h.rotation.x=pi/2;h.position.set(x,y,z);car.add(h)}
   }
   B(car,M(0xb9bcbf,.35,.8,null),-.4,-.24,0,1.8,.36,.035)   // drive fin
   if(k<CARS-1)beam(car,chassisM,[-1.32,.4,0],[-1.9,.4,0],.12,.12,{round:true})
   // The row: the box beam and keel, a caster under each end, and the
   // sloped yellow tray behind the seats with orange tips.
   {const rb=new T.Mesh(rowBeamGeo,rowBeamM),kl=new T.Mesh(keelGeo,rowBeamM);rb.castShadow=kl.castShadow=true;rb.receiveShadow=true;car.add(rb,kl)}
   if(k===0){const n=new T.Mesh(new T.PlaneGeometry(3.7,beamY1-beamY0-.02),noseM);n.position.set(beamF+.016,(beamY0+beamY1)/2,0);n.rotation.y=pi/2;car.add(n)}
   const trayX=seatX-.08,trayY=floorLocal+.075
   for(const side of [-1,1]){
    B(car,chassisM,seatX-.05,floorLocal+.06,side*2.12,.08,.05,.06)
    const c=new T.Mesh(casterGeo,casterM);c.rotation.x=pi/2;c.position.set(seatX-.05,floorLocal+.045,side*2.12);car.add(c)
    const tip=new T.Mesh(tipGeo,stripeM);tip.position.set(trayX,trayY,side>0?2.13:-2.23);car.add(tip)
    const dc=new T.Mesh(decalGeo,decalM);dc.position.set(trayX-.22,trayY+.083,side*1.75);dc.rotation.order='YXZ';dc.rotation.set(-(pi/2-Math.atan2(.24,.118)),-pi/2,0);car.add(dc)
   }
   const rest=new T.Mesh(restGeo,yellow);rest.position.set(trayX,trayY,-2.12);rest.castShadow=true;car.add(rest)
   if(k<CARS-1){const pl=new T.Mesh(aisleGeo,aisleM);pl.position.set((aisleA+aisleB)/2,floorLocal+.02,0);pl.receiveShadow=true;car.add(pl)
    for(const side of [-1,1])B(car,chassisM,(aisleA+aisleB)/2,floorLocal-.03,side*(station.edge-.12),aisleA-aisleB,.07,.08)}
   const seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group();seat.position.set(seatX,seatY,seatZ(i));seat.rotation.y=pi/2;car.add(seat)
    for(const g of [seatGeo.back,seatGeo.pan]){const m=new T.Mesh(g,seatM);m.castShadow=true;seat.add(m)}
    for(const d of [-1,1]){
     const pl=new T.Mesh(seatGeo.frame,frameM),rl=new T.Mesh(seatGeo.rail,frameM);pl.position.x=d*.13-.009;rl.position.x=d*.13;pl.castShadow=true;seat.add(pl,rl)
    }
    for(const [y,z] of [[.77,.4],[.72,.03]]){const c=new T.Mesh(seatGeo.cross,frameM);c.rotation.z=pi/2;c.position.set(0,y,z);seat.add(c)}
    const sh=new T.Mesh(seatGeo.shell,shellM);sh.castShadow=true;seat.add(sh,new T.Mesh(seatGeo.rim,hornM))
    for(const d of [-1,1]){
     const h=new T.Mesh(holeGeo,black);h.rotation.x=pi/2;h.position.set(d*.026,holeY,holeZ);seat.add(h)
     const brg=new T.Mesh(seatGeo.bearing,hornM);brg.position.set(d*.135,1.722,shellF-.075);seat.add(brg)
     const bolt=new T.Mesh(seatGeo.bolt,metalM);bolt.rotation.z=pi/2;bolt.position.set(d*.165,1.722,shellF-.075);seat.add(bolt)
    }
    const {v:vest,strap}=buildVest();vest.position.copy(hinge);vest.userData.keep=true;seat.add(vest)
    const belt=new T.Mesh(beltGeo,seatM);belt.userData.keep=true;seat.add(belt)
    const tongue=new T.Group();tongue.userData.keep=true;seat.add(tongue)
    B(tongue,seatM,0,.938,.6,.046,.008,.09);B(tongue,metalM,0,.94,.548,.036,.006,.03)
    seats.push({seat,vest,belt,strap,tongue})
   }
   cars.push({car,seats})
  }
  return cars
 })
 const plateTex=n=>canvasTex(128,64,(c,w,h)=>{c.fillStyle='#e8e8e2';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='bold 40px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,h/2+2)})
 trains.forEach((cars,ti)=>cars.forEach((c,k)=>{
  const m=new T.Mesh(new T.PlaneGeometry(.22,.11),new T.MeshStandardMaterial({map:plateTex((ti+1)+'.'+(k+1)),roughness:.5}))
  m.position.set(seatX+.12,(beamY0+beamY1)/2,-beamEnd-.018);m.rotation.y=pi;c.car.add(m)
 }))

 // ---- People.
 const pool=new Map(),freeFigs=[]
 function fig(key,variant){
  let f=pool.get(key)
  if(!f){f=freeFigs.pop()||new Person(variant);world.add(f.root);pool.set(key,f)}
  f.setVariant(variant);f.root.visible=true;f.used=true
  return f
 }
 const riderPool=new Map(),freeRiders=[]
 function riderFig(key,seat){
  let f=riderPool.get(key)
  if(!f){f=freeRiders.pop()||new Person(0);riderPool.set(key,f)}
  if(f.root.parent!==seat)seat.add(f.root)
  f.root.visible=true;f.used=true
  return f
 }
 const crewFigs=station.crew.map((_,i)=>{const f=new Person(crewVariant('crew')+i%2);world.add(f.root);return f})
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Camera.
 const debugCam={free:null}
 const look={yaw:0,pitch:0,dist:1}
 let mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=3,steady=false,followTrain=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1)
 function carMatrix(t,k){
  const s=carS(t.s)[k],a=at(s-1),b=at(s+1)
  X.set(b.x-a.x,b.y-a.y,0).normalize();Y.set(-X.y,X.x,0)
  const p=at(s)
  return tmpM.makeBasis(X,Y,Z).setPosition(p.x,p.y,0)
 }
 // Where a train is drawn: on the table and the storage track it moves
 // sideways and back off the ride.
 const storeRun=2.4-at(marks.table).x   // from the table to the middle of the bay
 function trainOffset(s,t){
  if(t.phase==='table')return {z:storageZ*s.table.pos,x:0}
  if(t.phase==='storageIn'||t.phase==='storageOut'||t.phase==='storage')return {z:storageZ,x:storeRun*(t.st??1)}
  return {z:0,x:0}
 }
 function camera(s,role){
  cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e)
   const y=yaw+look.yaw,p=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p))
   cam.fov=Math.min(100,fov*look.dist**.4)
  }
  if(mode==='booth'){
   const c=station.console
   aim(V(c.x,P+1.66,c.z+.06),pi+.3,-.34,76)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)]
   aim(V(me.x,P+1.64,me.z),me.side?pi:0,-.2,74)
  }else if(mode==='station'){
   aim(V(station.rear+.5,P+2.35,-7.3),pi/2-.62,-.16,70)
  }else if(mode==='lift'){
   const q=at(zones.chain[0]+28)
   aim(V(q.x-1.5,q.y+1.2,3.1),-pi/2-.15,-.32,66)
  }else if(mode==='hold'){
   const q=at(marks.hold-7)
   aim(V(q.x-1,q.y+1.4,3.4),pi/2+.15,-.42,70)
  }else if(mode==='brakes'){
   aim(V(-47,brakeY+2.6,7.5),-pi/2-.36,-.14,60)
  }else if(mode==='offride'){
   cam.fov=50
   const r=128*look.dist,a=.42+look.yaw
   cam.position.set(Math.sin(a)*r+22,30+look.pitch*60,Math.cos(a)*r)
   cam.lookAt(27,21,0)
  }else if(mode==='pov'){
   const t=s.trains[followTrain]
   const m=carMatrix(t,0).clone(),off=trainOffset(s,t)
   m.elements[12]+=off.x;m.elements[14]+=off.z
   const eye=V(seatX+.26,seatY+1.7,seatZ(seatPick)).applyMatrix4(m)
   const fwd=X.clone(),upv=Y.clone()
   const dir=fwd.clone().applyAxisAngle(upv,look.yaw).applyAxisAngle(Z,look.pitch)
   cam.position.copy(eye);cam.up.copy(upv);cam.lookAt(eye.clone().add(dir));cam.fov=84*look.dist**.3
   cam.updateProjectionMatrix();return
  }else{
   const t=s.trains[followTrain],course=t.phase==='course'
   const q=course?at(L):at(carS(t.s)[1]),off=trainOffset(s,t)
   const back=V(-Math.cos(look.yaw)*22*look.dist,6+look.pitch*25,Math.sin(look.yaw)*22*look.dist+14*look.dist)
   const c=V(q.x+off.x,q.y,off.z)
   cam.position.copy(c).add(back);cam.lookAt(c)
  }
  cam.up.set(0,1,0)
  cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 const focus=V()
 let chainShift=0
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time
  camera(s,role)
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-(s.flashAt??-9))*3)
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  const solar=pi*((s.hour??12)-5.5)/15,sunlight=sky.material.uniforms.sun.value
  sunlight.set(-Math.cos(solar),Math.max(.06,.91*Math.sin(solar)),.43).normalize()
  sun.color.setRGB(1,.6+.32*day,.36+.47*day)
  sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.3+.74*day+flash*1.9
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  for(const l of lanterns)l.emissiveIntensity=day<.6?2.4:.15
  // Moving machinery.
  if(s.chainOn)chainShift-=ms/1000*3.2/1.0
  chainM.map.offset.y=chainShift
  for(const f of fans)f.rotation.y+=ms/1000*3
  for(const ty of tyres){
   const near=s.trains.find(x=>x.v>.05&&Math.abs(x.s-ty.s)<4)
   if(near)ty.mesh.rotation.y+=ty.side*near.v*ms/1000/.2
  }
  // The front platform: each leaf's outer edge folds down, the leaf slides
  // under the concrete, then the gate leaves swing forward.
  {
   const part=floorParts(s.floor)
   for(const f of leaves)placeLeaf(f,part.fold,part.slide)
   for(const g of gateLeaves)g.leaf.rotation.y=g.side*(1-smooth(part.gate))*pi/2*-1
  }
  // The attendant panels: E-stops in or out, ENABLE lamps, the air gate switch.
  {
   const blink=Math.floor(t*2.5)%2===0,lit=s.enables
   for(const [id,pp] of Object.entries(panelParts)){
    // ENABLE flashes once every restraint is verified, steady while held.
    const q=s.panels[id],mix=1-Math.exp(-ms/45)
    setPressed(pp.estop,q.estop,mix);setPressed(pp.enable,q.enable,mix)
    setLamp(pp.enable,lit[id]||s.enableWanted(id)&&blink)
    if(pp.knob)setTurn(pp.knob,q.airGates?-pi/4:pi/4,mix)
   }
   if(now>checkScreen.next){checkScreen.next=now+250;paintCheck(s)}
  }
  // Gates.
  gates.forEach((g,i)=>g.rotation.y=-smooth(s.gates[i])*1.5)
  table.position.z=storageZ*s.table.pos
  const door=stationGroup.children.find(c=>c.userData.door)?.userData.door
  // Trains.
  const detail=[1,1.2,1.5,1.85][post.level]
  for(const f of riderPool.values())f.used=false
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],off=trainOffset(s,tr),hidden=tr.phase==='course'
   cars.forEach((c,k)=>{
    c.car.visible=!hidden
    if(hidden)return
    const m=carMatrix(tr,k)
    m.elements[12]+=off.x;m.elements[14]+=off.z
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
    c.seats.forEach((sc,i)=>{
     const x=tr.seats[k*SEATS+i],p=x.p
     // Vest: h 0 up, 1 down.
     const turn=(x.h-1)*vestOpen
     sc.vest.rotation.x=turn
     // The belt is drawn buckled only while the restraint is down.
     const belted=!!x.buckled&&x.h>.8
     sc.belt.visible=sc.strap.visible=belted;sc.tongue.visible=!belted
     if(belted)placeBelt(sc.belt,turn)
     const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
     if(!p||far>110||p.state==='leave'||p.state==='board')return
     const f=riderFig(p.id,sc.seat)
     dress(f,p.id,far)
     const riding=p.state==='riding'&&tr.phase!=='station'
     const g=riding?1+Math.min(1.5,Math.abs(tr.v)*.05):1
     poseRider(f,{p,ticket:p.id,t,bar:x.h,turn,harness:imHarness,walk:0,g,look:riding?0:.12*Math.sin(t*.73+p.id),floorOffset:0,standTravel:0,
      lean:0,squint:riding&&tr.phase==='drop'?.8:0,moving:false,phase:0,swing:riding?.03*Math.sin(t*3+i):0,kick:.02})
     react(f,p,t,0,riding&&tr.phase==='drop'?1:0,0)
     f.root.visible=!(mode==='pov'&&ti===followTrain&&k===0&&i===seatPick)
    })
   })
  })
  for(const [k,f] of riderPool)if(!f.used){f.root.visible=false;f.root.removeFromParent();riderPool.delete(k);freeRiders.push(f)}
  // Guests off the train.
  for(const f of pool.values())f.used=false
  const place=(p,x,y,z,heading,moving,phase)=>{
   if(Math.hypot(x-cam.position.x,z-cam.position.z)>80)return
   const f=fig(p.id,lookFor(p.id,p))
   dress(f,p.id,cam.position.distanceTo(focus.set(x,y+1.3,z))*detail)
   react(f,p,t)
   f.root.position.set(x,y,z);f.root.rotation.y=heading
   if(moving)walkPose(f,phase,p.assistance?.7:1,{look:.1*Math.sin(t*1.1+p.id)})
   else standPose(f,t,p.id)
  }
  for(const p of s.line?.people||[]){const q=queuePath.at(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))}
  for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p,q.x,levelAt(q.x,q.z),q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))}
  const yAt=levelAt
  for(const lane of s.lanes)for(const p of lane)place(p,p.x,P,p.z,p.heading??0,!!p.path?.length,(t*4.4+p.id)%(2*pi))
  for(const p of s.walkers)place(p,p.x,yAt(p.x,p.z),p.z,p.heading??0,!!p.path?.length,(t*4.4+p.id)%(2*pi))
  for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
  // Crew: the attendants and the operator at the console.
  crewFigs.forEach((f,i)=>{if(i>=s.crews.length)f.root.visible=false})
  s.crews.forEach((c,i)=>{
   const f=crewFigs[i]
   f.root.visible=!(Math.max(0,s.playerCrew)===i&&mode==='platform')
   dress(f,undefined,cam.position.distanceTo(focus.set(c.x,P+1.3,c.z))*detail)
   f.root.position.set(c.x,P,c.z)
   const signalling=!!c.signal,acting=!!c.action
   // A hand on a wall panel's button, in the attendant's own space; holding
   // ENABLE they face the panel, the other arm still up for the booth.
   const on=c.holding?{id:c.holding,button:'enable'}:acting&&c.action.kind==='panel'?c.action:null
   const turnTo=on||c.path.length?c.heading:signalling?Math.atan2(station.console.x-c.x,station.console.z-c.z):c.heading
   f.root.rotation.y=turnTo
   let pressAt
   if(on){
    const a=station.panels[on.id].at,out=on.id.startsWith('front')?-.04:.04,dx=a.x+out-c.x,dz=a.z-c.z,sn=Math.sin(turnTo),cs=Math.cos(turnTo)
    pressAt=V(dx*cs-dz*sn,on.button==='estop'?panelY+.09:on.button==='enable'?panelY-.06:panelY-.228,dx*sn+dz*cs)
   }
   crewPose(f,{pressAt,reach:acting&&!on?smooth(c.action.t/.25):0,seat:acting&&c.action.kind==='check'?0:-1,swing:c.path.length?Math.sin(t*7):0,stride:c.path.length?1:0,
    signal:signalling?(c.signal==='clear'?'clear':'stop'):'',signalT:t-(c.signalAt??0)},t)
  })
  const op=station.console
  opFig.root.visible=mode!=='booth'
  dress(opFig,undefined,cam.position.distanceTo(focus.set(op.x,P+1.3,op.z))*detail)
  opFig.root.position.set(op.x,P,op.z+.06);opFig.root.rotation.y=pi
  crewPose(opFig,{reach:.4,seat:-1},t)
  // Cubbies: guests' bags.
  bags.forEach((m,i)=>{m.visible=i<s.binItems.length})
  panel.update(s,ui)
  sky.position.copy(cam.position)
  const wide=mode==='offride'||mode==='follow'||mode==='hold'||mode==='lift'
  followShadow(sun,wide?V(cam.position.x*.3,10,0):V(cam.position.x-2,cam.position.y,cam.position.z),wide?90:26)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,160)
  post.render(ms,now/1000)
 }
 // Bags in the cubbies, one per stored item.
 const bags=cubbySlots.map((q,i)=>{
  const m=new T.Mesh(new RoundedBoxGeometry(.26,.18,.22,2,.04),M([0x283a5a,0x5a2830,0x2f4a2a,0x4a3a28,0x222222][i%5],.8,.05,null))
  m.position.set(q.x,q.y+.1,q.z);m.visible=false;stationGroup.add(m);return m
 })
 // Pointer picking for the attendant: the nearest gate or seat on screen.
 const proj=V()
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew]
  if(!me||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z)
   if(proj.distanceTo(cam.position)>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect*1)
   if(d<bd){bd=d;best=hit}
  }
  for(const [id,P0] of Object.entries(station.panels)){
   const out=id.startsWith('front')?-.03:.03
   tryAt(P0.at.x+out,P+panelY+.09,P0.at.z,{kind:'panel',k:{id,button:'estop'}})
   if(id===me.panel)tryAt(P0.at.x+out,P+panelY-.06,P0.at.z,{kind:'panel',k:{id,button:'enable'}})
   if(P0.airGates&&id===me.panel)tryAt(P0.at.x+out,P+panelY-.228,P0.at.z,{kind:'panel',k:{id,button:'airGates'}})
  }
  const st=s.stationTrain
  if(st)for(const k of crewSeats(me))tryAt(rowOffset(Math.floor(k/SEATS))+seatX+.25,P+1.17,seatZ(k%SEATS),{kind:'check',k})
  return best
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  get yaw(){return look.yaw},
  setSeat(i){seatPick=i},
  setTrain(i){followTrain=i},
  set steady(on){steady=on},
  drag(dx,dy){look.yaw-=dx*.004;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.3,Math.min(2.5,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  // The desk under the pointer (operator, booth view).
  pick(nx,ny,page){if(mode!=='booth')return null;return panel.pick(nx,ny,cam,page)},
  pickPlatform,
  debug:{trains,scene,world,cam:debugCam}
 }
}
