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
// station. Cars: black seats with red sculpted back shells, black vests with
// orange grips and a yellow lap piece, yellow floor trays and chassis.
// Dimensions not given by the published figures are estimates.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,preloadPeopleTextures,walkPose,standPose,crewPose,crewVariant,lookFor} from '../../engine/people.js'
import {dress,react} from '../../engine/appearance.js'
import {poseRider} from '../../engine/rider-pose.js'
import {at,L,P,RAIL,CARS,SEATS,seatZ,rowOffset,carS,marks,zones,brakeY,stationEnd,lipS,dropEndY} from './track.js'
import {station,sideSeats} from './platform.js'
import {path as queuePath,yard} from './queue.js'
import {makePanel} from './panel.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','platform','station','lift','hold','brakes','offride','pov','follow']
export const viewNames={booth:'Booth',platform:'Platform',station:'Station',lift:'Lift',hold:'Hold brake',brakes:'Brake run',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// Layout (metres; estimates placed on the reconstructed track).
export const building={x0:-14,x1:11.6,z:10.4,eave:P+5.5,ridge:P+9.2}
export const booth={x0:5.6,x1:9.2,z0:3.7,z1:7.4}
export const storageZ=5.4          // storage track beside the transfer table (exit side)
const gauge=.6,railR=.085           // running rails each side of centre; tube radius
const floorLocal=P-RAIL            // car floor above the rails
const seatY=floorLocal+.45-.88     // seat space origin in car space (pan top .45 above the floor)
const seatX=-.36                   // seat back in car space
const pit=2.45                     // half width of the open track channel through the station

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
   const v=90+rnd()*40|0
   g.fillStyle=`rgb(${v+18},${v+6},${v-8})`;g.fillRect(x,0,32,h)
   for(let i=0;i<70;i++){g.fillStyle=`rgba(${40+rnd()*40|0},${30+rnd()*30|0},20,.25)`;g.fillRect(x+rnd()*32,rnd()*h,1+rnd()*2,20+rnd()*90)}
   g.fillStyle='#1d140c';g.fillRect(x,0,2,h)
   for(let y=20;y<h;y+=128){g.fillStyle='#2a1d12';g.fillRect(x+8,y,3,3);g.fillRect(x+22,y,3,3)}
  }
 },true)
 const rustRoof=canvasTex(256,256,(g,w,h)=>{
  for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*8);const v=k*34;g.fillStyle=`rgb(${84+v|0},${60+v*.75|0},${48+v*.6|0})`;g.fillRect(x,0,1,h)}
  for(let i=0;i<900;i++){g.fillStyle=`rgba(${96+rnd()*50|0},${42+rnd()*22|0},${20},${.12+rnd()*.25})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*10,6+rnd()*40)}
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
  g.fillStyle='#2a2e30';g.fillRect(0,0,w,h)
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   const v=140+rnd()*50|0
   g.fillStyle=`rgb(${v-40},${v-20},${v-10})`;g.fillRect(8+x*61,8+y*61,53,53)
   g.fillStyle=`rgba(255,255,255,${.05+rnd()*.12})`;g.fillRect(10+x*61,10+y*61,20,48)
  }
 })
 const steelRed=M(0x6b1a16,.6,.4),charcoal=M(0x2f3133,.55,.45),orange=M(0xc2531c,.48,.3)
 const wood=weather(new T.MeshStandardMaterial({map:woodTex,roughness:.92}),{scale:.4,amount:.1,grime:[.3,.25,.2],seed:4})
 const roofM=new T.MeshStandardMaterial({map:rustRoof,roughness:.75,metalness:.35,side:T.DoubleSide})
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
 slab(-120,-14,-4,4,.02,gravel);slab(11,100,-6,6,.02,gravel)
 slab(yard.far-8,-14,-18,-9.2)                      // queue yard and the entry stairs
 slab(-34,-14,9.2,13)                               // exit path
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
 const tableA=zones.table[0],tableB=zones.table[0]+11.2
 for(const [a,b] of [[0,tableA],[tableB,L]]){
  for(const side of [-1,1])trackGroup.add(sweep(a,b,ring(railR,side*gauge,-railR),railM,{step:.6}))
  // The spine stops at the station's pit structure.
  for(const [p,q] of [[a,b]]){
   const cut=[[zones.station[0]-1.5,zones.station[1]-.2]]
   let from=p
   for(const [c0,c1] of cut){if(c1<from||c0>q)continue;if(c0>from)trackGroup.add(sweep(from,c0,spineShape,trackM));from=Math.max(from,c1)}
   if(from<q)trackGroup.add(sweep(from,q,spineShape,trackM))
  }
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

 // ---- The transfer table and the storage track (exit side).
 const table=new T.Group();world.add(table)
 {
  const len=tableB-tableA,x0=at(tableA).x
  const sec=(dn,dz)=>{const o=new T.Mesh(new T.CylinderGeometry(railR,railR,len,10),railM);o.rotation.z=pi/2;o.position.set(x0+len/2,RAIL-railR+dn,dz);o.castShadow=true;table.add(o)}
  for(const side of [-1,1])sec(0,side*gauge)
  B(table,trackM,x0+len/2,RAIL-.65,0,len,.8,.6)
  for(let x=x0+.6;x<x0+len;x+=1.2)for(const side of [-1,1])B(table,trackM,x,RAIL-.2,side*.42,.08,.12,.4)
  // The table frame and its wheels on cross rails.
  B(table,charcoal,x0+len/2,RAIL-1.15,0,len+.4,.3,3.2)
  for(const x of [x0+1,x0+len/2,x0+len-1])for(const side of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.22,.22,.18,16),M(0x45484a,.5,.6));w.rotation.x=pi/2;w.position.set(x,.25,side*1.3);table.add(w)}
  for(const z of [-1.3,1.3])B(world,charcoal,x0+len/2,.06,z+storageZ/2,len*.1+.2,.12,storageZ+3.6)
  for(const x of [x0+1,x0+len/2,x0+len-1])for(const z of [-1.3,1.3])B(world,0x55595c,x,.04,z+storageZ/2,.16,.08,storageZ+3.2)
  // The storage track and its shed.
  for(const side of [-1,1]){const o=new T.Mesh(new T.CylinderGeometry(railR,railR,15,10),railM);o.rotation.z=pi/2;o.position.set(x0-7.5,RAIL-railR,storageZ+side*gauge);world.add(o)}
  B(world,trackM,x0-7.5,RAIL-.65,storageZ,15,.8,.6)
  for(let x=x0-14;x<x0;x+=3)B(world,charcoal,x,(RAIL-1.05)/2,storageZ,.3,RAIL-1.05,.3)
  // A plain open shed over the storage track (estimate: not seen in the references).
  const shedX0=x0-15.5,shedX1=x0-.5
  for(const x of [shedX0,(shedX0+shedX1)/2,shedX1])for(const z of [storageZ-2.5,storageZ+2.9])B(world,charcoal,x,2.6,z,.22,5.2,.22)
  const shedRoof=new T.Mesh(new T.BoxGeometry(shedX1-shedX0+1.2,.08,6.2),roofM);shedRoof.position.set((shedX0+shedX1)/2,5.25,storageZ+.2);shedRoof.rotation.x=-.05;shedRoof.castShadow=true;world.add(shedRoof)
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
  if(q.x>-31.5)break
  column(q.x,0,q.y,.3)
 }
 // The approach: short stub columns.
 for(let x=-30;x<building.x0;x+=4)B(steel,charcoal,x,(RAIL-1.05)/2,0,.35,RAIL-1.05,.35)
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

 // ---- Walkways both sides of the brake run and the descent: grating on
 // brackets off the spine, pipe handrails (photographs of the approach).
 {
  const walk=new T.Group();world.add(walk)
  const railDark=M(0x232527,.5,.5,null)
  const a=1,b=zones.table[0]-.5
  for(const side of [-1,1]){
   const z0=side*1.75,w=.8
   walk.add(sweep(a,b,[[-.86,z0-w/2],[-.86,z0+w/2],[-.92,z0+w/2],[-.92,z0-w/2]],galv,{step:1}))
   for(const h of [.5,1.05])walk.add(sweep(a,b,ring(.024,z0+side*w/2,-.9+h,6),railDark,{step:2}))
   for(let s=a;s<b;s+=2.4){const q=offs(s,-.9);beam(walk,railDark,[q.x,q.y,z0+side*w/2],[q.x,q.y+1.05,z0+side*w/2],.045,.045,{round:true});beam(walk,charcoal,[q.x,q.y-.05,side*.3],[q.x,q.y-.05,z0+side*w/2],.08,.12)}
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

 // ---- Station.
 const stationGroup=new T.Group();world.add(stationGroup)
 const {x0:sx0,x1:sx1,z:sz,eave,ridge}=building
 {
  const g=stationGroup
  // Deck either side of the track channel, on a block plinth.
  const deckTop=P
  for(const side of [-1,1]){
   const o=new T.Mesh(new T.BoxGeometry(sx1-sx0,.3,sz-pit),painted)
   o.position.set((sx0+sx1)/2,deckTop-.15,side*(pit+sz)/2);o.receiveShadow=true;g.add(o)
   B(g,0x8b8579,(sx0+sx1)/2,(deckTop-.3)/2,side*(pit+sz)/2,sx1-sx0,deckTop-.3,sz-pit)
  }
  worldMapped(deck,1.2)
  // The platform edge: a yellow line and the fixed floor between gates.
  for(const side of [-1,1])B(g,yellow,(sx0+sx1)/2,deckTop+.004,side*(pit+.12),sx1-sx0,.01,.1,{shadow:false})
  // Pit floor and walls.
  B(g,0x55524c,(sx0+sx1)/2,.05,0,sx1-sx0,.1,pit*2)
  // Columns, eaves, the gable roof.
  for(let x=sx0;x<=sx1+.01;x+=(sx1-sx0)/6)for(const side of [-1,1])B(g,steelRed,x,(deckTop+eave)/2,side*(sz-.15),.3,eave-deckTop,.3)
  const span=sz+1.4,rise=ridge-eave,slope=Math.atan2(rise,span),len=Math.hypot(rise,span)
  for(const side of [-1,1]){
   const roof=new T.Mesh(new T.PlaneGeometry(sx1-sx0+2.4,len),roofM)
   rustRoof.repeat.set(8,4)
   roof.position.set((sx0+sx1)/2,(eave+ridge)/2,side*span/2)
   roof.rotation.x=-pi/2+side*slope;if(side<0)roof.rotation.x=-pi/2-slope
   roof.rotation.x=side>0?-(pi/2-slope):(pi/2-slope)
   roof.rotation.order='YXZ';roof.rotation.y=0
   roof.castShadow=true;roof.receiveShadow=true;g.add(roof)
   // Fascia.
   B(g,0x4a2a1a,(sx0+sx1)/2,eave-.15,side*(span+.05),sx1-sx0+2.4,.3,.08)
  }
  B(g,0x5a3020,(sx0+sx1)/2,ridge+.06,0,sx1-sx0+2.4,.16,.5)
  // Roof trusses: dark red king-post trusses at each bay.
  const truss=new T.Group();g.add(truss)
  for(let x=sx0+(sx1-sx0)/6;x<sx1-.1;x+=(sx1-sx0)/6){
   const bottom=eave-.1
   beam(truss,steelRed,[x,bottom,-sz],[x,bottom,sz],.18,.22)
   for(const side of [-1,1]){
    beam(truss,steelRed,[x,bottom,side*sz],[x,ridge-.3,0],.18,.22)
    for(const f of [.33,.66]){const z=side*sz*(1-f),y=bottom+(ridge-.3-bottom)*f;beam(truss,steelRed,[x,bottom,z],[x,y,z],.1,.1);beam(truss,steelRed,[x,bottom,z],[x,bottom+(ridge-.3-bottom)*(f+.33),side*sz*(1-f-.33)],.08,.08)}
   }
   beam(truss,steelRed,[x,bottom,0],[x,ridge-.3,0],.14,.14)
  }
  // Purlins.
  for(let k=1;k<6;k++)for(const side of [-1,1]){const z=side*sz*k/6,y=eave+(ridge-eave)*(1-k/6)-.25;beam(truss,steelRed,[sx0,y,z],[sx1,y,z],.12,.14)}
  batch(truss)
  // Load side wall: weathered boards below, factory sash windows above.
  const wallH=eave-deckTop
  const wallBoards=(x0,x1,z,y0,y1)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,.12),wood);o.position.set((x0+x1)/2,(y0+y1)/2,z);o.castShadow=o.receiveShadow=true;g.add(o);woodTex.repeat.set(1,1);return o}
  worldMapped(wood,3)
  wallBoards(sx0+2.2,sx1,-sz,deckTop,deckTop+1.1)
  wallBoards(sx0+2.2,sx1,-sz,deckTop+4.3,eave)
  for(let x=sx0+2.6;x<sx1-1;x+=2.6){
   const w=new T.Mesh(new T.PlaneGeometry(2.3,3),new T.MeshStandardMaterial({map:windowTex,roughness:.25,metalness:.2,emissive:0x405058,emissiveIntensity:.15}))
   w.position.set(x+1.15,deckTop+2.7,-sz+.07);g.add(w)
   const back=w.clone();back.rotation.y=pi;back.position.z=-sz-.07;g.add(back)
   B(g,0x2a2a28,x,deckTop+2.7,-sz,.12,3.2,.16)
  }
  wallBoards(sx0,sx1,-sz-.08,0,deckTop)  // plinth cladding outside
  // Exit side: green corrugated inside with dark red diagonal bracing; boards outside.
  const greenM=new T.MeshStandardMaterial({map:greenCorr,roughness:.6,metalness:.3});greenCorr.repeat.set(6,1)
  const exitWall=new T.Mesh(new T.PlaneGeometry(sx1-sx0-2.2,wallH),greenM);exitWall.position.set((sx0+2.2+sx1)/2,deckTop+wallH/2,sz-.08);exitWall.rotation.y=pi;g.add(exitWall)
  const outside=new T.Mesh(new T.BoxGeometry(sx1-sx0-2.2,wallH+deckTop,.1),wood);outside.position.set((sx0+2.2+sx1)/2,(wallH+deckTop)/2,sz+.02);outside.castShadow=true;g.add(outside)
  for(let x=sx0+2.4;x<sx1-2;x+=4.2){beam(g,steelRed,[x,deckTop+.2,sz-.18],[x+4,eave-.3,sz-.18],.12,.12);B(g,steelRed,x,(deckTop+eave)/2,sz-.18,.16,wallH,.14)}
  // Gable ends: boards with the track openings.
  for(const [x,open] of [[sx0,4.2],[sx1,6]]){
   for(const side of [-1,1])wallBoards(0,0,0,0,0).removeFromParent()
   for(const side of [-1,1]){
    const o=new T.Mesh(new T.BoxGeometry(.12,eave-deckTop-open+deckTop,sz-pit-1.6),wood)
    o.position.set(x,(eave+open)/2+0,side*(sz+pit+1.6)/2);g.add(o)
   }
   const gable=new T.Shape([new T.Vector2(-span+1.2,0),new T.Vector2(span-1.2,0),new T.Vector2(0,ridge-eave-.2)])
   const tri=new T.Mesh(new T.ShapeGeometry(gable),new T.MeshStandardMaterial({map:woodTex,roughness:.9,side:T.DoubleSide}))
   tri.position.set(x,eave,0);tri.rotation.y=pi/2;g.add(tri)
  }
  // Lights: Edison pendants over the platform, spot clusters on the trusses.
  const bulbM=new T.MeshStandardMaterial({color:0xffe2a8,emissive:0xffa940,emissiveIntensity:2.2,roughness:.3})
  const cage=M(0x1c1c1c,.5,.6,null)
  for(let x=sx0+1.4;x<sx1-1;x+=2.15)for(const z of [-5.2,5.4,-8.4]){
   if(z===-8.4&&x>sx1-3)continue
   beam(g,cage,[x,eave-.1,z],[x,deckTop+3.3,z],.012,.012)
   const b=new T.Mesh(new T.SphereGeometry(.07,10,8),bulbM);b.position.set(x,deckTop+3.22,z);b.scale.y=1.4;g.add(b)
   const sh=new T.Mesh(new T.ConeGeometry(.16,.18,12,1,true),cage);sh.position.set(x,deckTop+3.36,z);g.add(sh)
  }
  const spotM=new T.MeshStandardMaterial({color:0xff3a20,emissive:0xff2a10,emissiveIntensity:2.6})
  const amberM=new T.MeshStandardMaterial({color:0xffa030,emissive:0xff8a20,emissiveIntensity:2.2})
  for(let x=sx0+3;x<sx1-2;x+=4.3)for(const side of [-1,1])for(let k=0;k<4;k++){
   const o=new T.Mesh(new T.CylinderGeometry(.06,.07,.1,10),k%2?amberM:spotM);o.position.set(x+k*.22,eave-.35,side*(pit+.6));o.rotation.z=pi/2*.3;g.add(o)
  }
  // Ceiling fans.
  const fans=[]
  for(const x of [-8,-1,6])for(const z of [-6.2,6.6]){
   const fan=new T.Group();fan.position.set(x,eave-.7,z);g.add(fan)
   beam(fan,cage,[0,.7,0],[0,0,0],.04,.04)
   const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.16,12),cage);fan.add(hub)
   const blades=new T.Group();fan.add(blades)
   for(let k=0;k<5;k++){const b=new T.Mesh(box,M(0x3b2a1c,.7,.1,null));b.scale.set(.6,.012,.12);b.position.set(Math.cos(k/5*pi*2)*.36,-.04,Math.sin(k/5*pi*2)*.36);b.rotation.y=-k/5*pi*2;blades.add(b)}
   fans.push(blades)
  }
  g.userData.fans=fans
  // Platform lighting.
  for(const x of [-9,-2,5])for(const z of [-5,5]){const lamp=new T.PointLight(0xffc887,6,11,1.6);lamp.position.set(x,deckTop+3.1,z);g.add(lamp)}
 }
 const fans=stationGroup.userData.fans

 // ---- Corrals and gates (load side), dark red pipe rails.
 const gates=[]
 {
  const g=new T.Group();stationGroup.add(g)
  const rail=M(0x7a1712,.45,.4)
  const pipe=(a,b,r=.024)=>beam(g,rail,a,b,r*2,r*2,{round:true})
  const y=P
  for(let r=0;r<CARS;r++){
   const x=station.aisle(r),half=.48
   for(const sx of [-half,half]){
    for(const h of [.5,1.02])pipe([x+sx,y+h,station.gateZ-.05],[x+sx,y+h,station.cornerZ],.024)
    for(let z=station.gateZ;z>=station.cornerZ-.01;z-=1.11)pipe([x+sx,y,z],[x+sx,y+1.05,z],.026)
   }
   // Gate: a pipe-frame leaf hinged on the far post, opening toward the train.
   const gate=new T.Group();gate.position.set(x-half,y,station.gateZ);g.add(gate)
   const leaf=(a,b)=>{const o=beam(gate,rail,a,b,.05,.05,{round:true});o.userData.keep=true}
   leaf([0,.12,0],[half*2-.04,.12,0]);leaf([0,1.0,0],[half*2-.04,1.0,0]);leaf([0,.12,0],[0,1.0,0]);leaf([half*2-.04,.12,0],[half*2-.04,1.0,0])
   for(let k=1;k<5;k++)leaf([k*.19,.12,0],[k*.19,1.0,0])
   gates.push(gate)
  }
  // The fence along the platform between corrals.
  const xs=[...Array(CARS).keys()].map(r=>station.aisle(r)).sort((a,b)=>a-b)
  let last=station.rear+.4
  for(const x of [...xs,station.front+1.2]){
   const a=last,b=x-.48
   if(b-a>.2)for(const h of [.5,1.02])pipe([a,P+h,station.gateZ],[b,P+h,station.gateZ])
   last=x+.48
  }
  // The walkway's outer rail.
  for(const h of [.5,1.02])pipe([station.rear+2,P+h,station.cornerZ-.08],[station.front+.6,P+h,station.cornerZ-.08])
  batch(g)
 }

 // ---- Exit side: cubbies, the EXIT sign, the exit gate.
 const cubbySlots=[]
 {
  const g=new T.Group();stationGroup.add(g)
  const shelf=M(0x6e4a2c,.8,.05)
  for(let u=0;u<5;u++){
   const x0=-7.5+u*2.3,w=2.1,h=1.9,d=.5,z=station.binZ+.32
   B(g,shelf,x0+w/2,P+h/2,z+d/2-.02,w,h,.03)
   for(let k=0;k<=4;k++)B(g,shelf,x0+k*w/4,P+h/2,z,.04,h,d)
   for(let k=0;k<=4;k++)B(g,shelf,x0+w/2,P+.05+k*(h-.05)/4,z,w,.035,d)
   for(let c=0;c<4;c++)for(let r=0;r<4;r++)cubbySlots.push({x:x0+(c+.5)*w/4,y:P+.08+r*(h-.05)/4,z})
  }
  batch(g)
  const exitTex=canvasTex(512,160,(c,w,h)=>{c.fillStyle='#e3b21c';c.fillRect(0,0,w,h);c.strokeStyle='#5a3a10';c.lineWidth=10;c.strokeRect(5,5,w-10,h-10);c.fillStyle='#2a1b0c';c.font='bold 92px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',w/2+30,h/2+4);c.beginPath();c.moveTo(40,h/2);c.lineTo(110,h/2-45);c.lineTo(110,h/2+45);c.fill()})
  const sign=new T.Mesh(new T.PlaneGeometry(1.6,.5),new T.MeshStandardMaterial({map:exitTex,roughness:.6,emissive:0x302008,emissiveIntensity:.3}))
  sign.position.set(station.rear+1.6,P+2.85,sz-.2);sign.rotation.y=pi;g.add(sign)
  const danger=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#c8102e';c.fillRect(0,0,w,46);c.fillStyle='#fff';c.font='bold 34px Arial';c.textAlign='center';c.fillText('DANGER',w/2,35);c.fillStyle='#111';c.font='bold 20px Arial';c.fillText('AUTHORISED',w/2,78);c.fillText('PERSONNEL ONLY',w/2,104)})
  const d=new T.Mesh(new T.PlaneGeometry(.6,.3),new T.MeshStandardMaterial({map:danger,roughness:.6}));d.position.set(6.5,P+1.9,sz-.2);d.rotation.y=pi;g.add(d)
 }

 // ---- The booth: weathered boards, a big window onto the train, the glass door.
 const panel=makePanel()
 {
  const g=new T.Group();stationGroup.add(g)
  const {x0,x1,z0,z1}=booth,h=2.75
  const glass=new T.MeshStandardMaterial({color:0x9fb8c4,roughness:.08,metalness:.1,transparent:true,opacity:.22,depthWrite:false})
  // Walls: rear and lift end boarded, the platform side and rear end glazed.
  const board=(x,z,w,d,hh=h,y=P)=>{const o=new T.Mesh(new T.BoxGeometry(w,hh,d),wood);o.position.set(x,y+hh/2,z);o.castShadow=true;g.add(o)}
  board((x0+x1)/2,z1,x1-x0,.12)
  board(x1,(z0+z1)/2,.12,z1-z0)
  board((x0+x1)/2,z0,x1-x0,.12,1.0)
  board(x0,(z0+z1)/2+.9,.12,z1-z0-1.8,1.0)
  const pane=(x,z,w,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h-1.0,d),glass);o.position.set(x,P+1.0+(h-1)/2,z);g.add(o)}
  pane((x0+x1)/2,z0,x1-x0,.03)
  pane(x0,(z0+z1)/2+.9,.03,z1-z0-1.8)
  for(const x of [x0,x1])for(const z of [z0,z1])B(g,0x3a2a1c,x,P+h/2,z,.14,h,.14)
  B(g,0x3a2a1c,(x0+x1)/2,P+h+.05,(z0+z1)/2,x1-x0+.4,.12,z1-z0+.4)
  B(g,0x2f2f2f,(x0+x1)/2,P+h+.2,(z0+z1)/2,x1-x0+.6,.18,z1-z0+.6)
  // The glass door on the rear end, a green status light over it.
  const door=new T.Group();door.position.set(x0,P,z0+.35);g.add(door)
  const frameM=M(0x8c9093,.4,.7,null)
  for(const [a,b] of [[[0,0,0],[0,2.1,0]],[[0,2.1,0],[0,2.1,.9]],[[0,0,.9],[0,2.1,.9]],[[0,0,0],[0,0,.9]],[[0,1,0],[0,1,.9]]]){const o=beam(door,frameM,a,b,.05,.05);o.userData.keep=true}
  const dg=new T.Mesh(new T.BoxGeometry(.02,2.0,.84),glass);dg.position.set(0,1.05,.45);door.add(dg)
  const status=new T.Mesh(new T.SphereGeometry(.05,10,8),new T.MeshStandardMaterial({color:0x33ff66,emissive:0x22ff55,emissiveIntensity:2}));status.position.set(x0-.06,P+2.35,z0+.8);g.add(status)
  g.userData.door=door
  // The console: a light grey sloped cabinet along the window.
  const cab=M(0xd0d2d1,.5,.35,null)
  const cx=(x0+x1)/2+.1,cz=z0+.5
  B(g,cab,cx,P+.42,cz+.06,1.0,.84,.5)
  const top=new T.Group();top.position.set(cx,P+.98,cz+.02);g.add(top)
  top.rotation.x=-(pi/2-.43)
  top.add(panel.mount);panel.mount.scale.setScalar(.001)
  B(g,cab,cx,P+.86,cz-.24,1.0,.06,.12)
  g.userData.consoleTop=top
  // Interior light.
  const lamp=new T.PointLight(0xfff1d8,2.4,5,1.5);lamp.position.set(cx,P+2.5,(z0+z1)/2);g.add(lamp)
 }
 // The front floor: two hinged plates in front of the front row. They lie
 // flat when extended and hang into the channel when retracted.
 const flaps=[]
 {
  const x=station.aisle(0),w=1.55
  for(const side of [-1,1]){
   const hinge=new T.Group();hinge.position.set(x,P-.03,side*pit);stationGroup.add(hinge)
   const plate=new T.Mesh(new T.BoxGeometry(w,.05,pit-.02),deck);plate.position.set(0,0,-side*(pit-.02)/2);plate.castShadow=plate.receiveShadow=true;hinge.add(plate)
   B(hinge,yellow,0,.027,-side*(pit-.08),w,.006,.1,{shadow:false})
   flaps.push({hinge,side})
  }
 }
 // Stairs: up to the load side walkway, down from the exit.
 {
  const g=new T.Group();world.add(g)
  for(const [st,dz] of [[station.stairs.load,-1],[station.stairs.exit,1]]){
   const [tx,tz]=st.top,[fx]=st.foot,n=14
   for(let i=0;i<n;i++){const f=i/n,x=fx+(tx-fx)*f;B(g,deck,x+(tx-fx)/n/2,P*(i+1)/n-.04,tz,(tx-fx)/n,.08,1.3)}
   for(const side of [-.7,.7])beam(g,M(0x7a1712,.45,.4),[fx,1,tz+side],[tx,P+1,tz+side],.05,.05,{round:true})
  }
  // Approach walkways both sides, grating.
  for(const side of [-1,1]){const o=new T.Mesh(new T.BoxGeometry(building.x0+31,.05,1.1),galv);o.position.set((building.x0-31)/2,RAIL+.2,side*(pit+.5));g.add(o)}
 }

 // ---- Theming and the queue.
 {
  const g=new T.Group();world.add(g)
  // Black smokestack and the white air receiver beside the station.
  const stack=new T.Mesh(new T.CylinderGeometry(.85,1.05,24,24),M(0x1c1c1d,.7,.4));stack.position.set(-16.5,12,-13.4);stack.castShadow=true;g.add(stack)
  for(const y of [4,10,16,22]){const band=new T.Mesh(new T.CylinderGeometry(1.08-y*.008,1.08-y*.008,.18,24),M(0x2b2b2c,.6,.6));band.position.set(-16.5,y,-13.4);g.add(band)}
  B(g,0x8b4a33,-16.5,1,-13.4,2.8,2,2.8)
  const tank=new T.Mesh(new T.CapsuleGeometry(.75,3.2,8,20),M(0xe8e9e6,.4,.3));tank.position.set(-15.2,2.4,-10.9);tank.castShadow=true;g.add(tank)
  for(const a of [0,2.1,4.2])beam(g,charcoal,[-15.2+Math.cos(a)*.6,0,-10.9+Math.sin(a)*.6],[-15.2+Math.cos(a)*.5,.9,-10.9+Math.sin(a)*.5],.07,.07)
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

 // ---- The train: three cars a train, seven across.
 const seatGeo={
  pan:new RoundedBoxGeometry(.46,.09,.46,2,.03),back:new RoundedBoxGeometry(.48,.86,.1,2,.04),
  shell:shellGeometry(),head:new RoundedBoxGeometry(.3,.2,.07,2,.03),
  frame:new T.BoxGeometry(.1,.5,.3)
 }
 // The red back shell: narrow at the pan, broad across the shoulders, a
 // rounded head wing on top (seat space, extruded toward the rider).
 function shellGeometry(){
  const o=new T.Shape()
  o.moveTo(-.19,.74);o.lineTo(.19,.74)
  o.quadraticCurveTo(.27,1.0,.27,1.36);o.lineTo(.27,1.6)
  o.quadraticCurveTo(.27,1.7,.2,1.74);o.lineTo(.19,1.86)
  o.quadraticCurveTo(.18,2.0,0,2.01);o.quadraticCurveTo(-.18,2.0,-.19,1.86)
  o.lineTo(-.2,1.74);o.quadraticCurveTo(-.27,1.7,-.27,1.6);o.lineTo(-.27,1.36)
  o.quadraticCurveTo(-.27,1.0,-.19,.74)
  return new T.ExtrudeGeometry(o,{depth:.1,bevelEnabled:true,bevelThickness:.035,bevelSize:.03,bevelSegments:3,curveSegments:8})
 }
 const vestM=M(0x18191b,.65,.1,null),gripM=M(0xe8681a,.45,.1,null),lapM=M(0xf2c21a,.45,.15,null),shellM=M(0xc5161f,.38,.15,null)
 function buildVest(){
  // Hinged behind the shoulders (rider-pose's hinge). Down, the straps run
  // over the shoulders to a yellow lap piece; orange grips at the sides.
  const v=new T.Group()
  for(const d of [-1,1]){
   const strap=new T.Mesh(new RoundedBoxGeometry(.11,.46,.07,2,.03),vestM);strap.position.set(d*.13,-.2,.2);strap.rotation.x=.55;v.add(strap)
   const chest=new T.Mesh(new RoundedBoxGeometry(.12,.34,.08,2,.03),vestM);chest.position.set(d*.12,-.5,.35);chest.rotation.x=.1;v.add(chest)
   const grip=new T.Mesh(new T.CylinderGeometry(.022,.022,.3,8),gripM);grip.position.set(d*.208,-.36,.46);grip.rotation.x=.32;v.add(grip)
   const arm=new T.Mesh(new T.CylinderGeometry(.018,.018,.18,6),gripM);arm.position.set(d*.2,-.24,.42);arm.rotation.z=pi/2;v.add(arm)
  }
  const yoke=new T.Mesh(new RoundedBoxGeometry(.4,.1,.16,2,.04),vestM);yoke.position.set(0,-.02,.06);v.add(yoke)
  const lap=new T.Mesh(new RoundedBoxGeometry(.36,.1,.16,2,.04),lapM);lap.position.set(0,-.68,.38);v.add(lap)
  return v
 }
 const trains=[0,1].map(()=>{
  const cars=[]
  for(let k=0;k<CARS;k++){
   const car=new T.Group();world.add(car)
   car.matrixAutoUpdate=false
   // Chassis: yellow centre frame, wheel carriers on the rails, fins.
   B(car,yellow,-.4,.32,0,1.9,.3,.7)
   for(const x of [-1.05,.35])for(const side of [-1,1]){
    B(car,M(0x2c2d2f,.5,.6,null),x,.02,side*gauge,.42,.34,.2)
    const w=new T.Mesh(new T.CylinderGeometry(.13,.13,.1,14),M(0x222324,.7,.2,null));w.rotation.x=pi/2;w.position.set(x,.08,side*(gauge+.12));car.add(w)
   }
   B(car,M(0xb9bcbf,.35,.8,null),-.4,-.24,0,1.8,.36,.035)   // drive fin
   // Seat beam across the car and the yellow floor tray behind the seats.
   B(car,yellow,seatX+.05,floorLocal-.02,0,.42,.16,4.5)
   if(k<CARS-1)B(car,yellow,seatX-.95,floorLocal-.03,0,1.6,.05,4.55)
   else B(car,yellow,seatX-.4,floorLocal-.03,0,.55,.05,4.55)
   for(const side of [-1,1]){const tip=B(car,0xe46a1c,seatX-.2,floorLocal+.01,side*2.3,.36,.08,.1)}
   // Number plate.
   const seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group();seat.position.set(seatX,seatY,seatZ(i));seat.rotation.y=pi/2;car.add(seat)
    const pan=new T.Mesh(seatGeo.pan,black);pan.position.set(0,.86,.27);seat.add(pan)
    const back=new T.Mesh(seatGeo.back,black);back.position.set(0,1.32,.03);seat.add(back)
    const shell=new T.Mesh(seatGeo.shell,shellM);shell.position.set(0,0,-.17);shell.castShadow=true;seat.add(shell)
    const head=new T.Mesh(seatGeo.head,black);head.position.set(0,1.83,.0);seat.add(head)
    const fr=new T.Mesh(seatGeo.frame,black);fr.position.set(0,.6,.12);seat.add(fr)
    const vest=buildVest();vest.position.set(0,1.69,.105);vest.userData.keep=true;seat.add(vest)
    const belt=new T.Mesh(new T.BoxGeometry(.05,.3,.02),vestM);belt.position.set(0,.98,.42);belt.userData.keep=true;seat.add(belt)
    seats.push({seat,vest,belt})
   }
   cars.push({car,seats})
  }
  return cars
 })
 const plateTex=n=>canvasTex(128,64,(c,w,h)=>{c.fillStyle='#e8e8e2';c.fillRect(0,0,w,h);c.fillStyle='#111';c.font='bold 40px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,h/2+2)})
 trains.forEach((cars,ti)=>cars.forEach((c,k)=>{
  const m=new T.Mesh(new T.PlaneGeometry(.22,.11),new T.MeshStandardMaterial({map:plateTex((ti+1)+'.'+(k+1)),roughness:.5}))
  m.position.set(seatX+.02,floorLocal+.04,-2.36);m.rotation.y=pi;c.car.add(m)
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
 const crewFigs=[0,1].map(i=>{const f=new Person(crewVariant('crew')+i);world.add(f.root);return f})
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Camera.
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
 function trainOffset(s,t){
  if(t.phase==='table')return {z:storageZ*s.table.pos,x:0}
  if(t.phase==='storageIn'||t.phase==='storageOut'||t.phase==='storage')return {z:storageZ,x:-12*(t.st??1)}
  return {z:0,x:0}
 }
 function camera(s,role){
  cam.fov=60;cam.up.set(0,1,0)
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e)
   const y=yaw+look.yaw,p=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p))
   cam.fov=Math.min(100,fov*look.dist**.4)
  }
  if(mode==='booth'){
   const c=station.console
   aim(V(c.x,P+1.66,c.z+.06),pi+.4,-.36,74)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerSide)]
   aim(V(me.x,P+1.64,me.z),(me.side?pi:0)+(s.playerSide>=0?0:0),-.2,74)
  }else if(mode==='station'){
   aim(V(station.rear+1.2,P+3.2,-6.2),pi/2-.45,-.2,66)
  }else if(mode==='lift'){
   const q=at(zones.chain[0]+28)
   aim(V(q.x-1.5,q.y+1.2,3.1),-pi/2-.15,-.32,66)
  }else if(mode==='hold'){
   const q=at(marks.hold-7)
   aim(V(q.x-1,q.y+1.4,3.4),pi/2+.15,-.42,70)
  }else if(mode==='brakes'){
   aim(V(-60,brakeY+2.2,6.5),-pi/2-.4,-.1,62)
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
  // Floor flaps: flat when extended, hanging when retracted.
  for(const f of flaps)f.hinge.rotation.x=-f.side*(1-s.floor)*1.45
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
     // Vest: h 0 up, 1 down (rider-pose's open angle).
     const turn=(x.h-1)*1.34
     sc.vest.rotation.x=turn
     sc.belt.visible=!!x.buckled
     const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
     if(!p||far>110||p.state==='leave'||p.state==='board')return
     const f=riderFig(p.id,sc.seat)
     dress(f,p.id,far)
     const riding=p.state==='riding'&&tr.phase!=='station'
     const g=riding?1+Math.min(1.5,Math.abs(tr.v)*.05):1
     poseRider(f,{p,ticket:p.id,t,bar:x.h,turn,walk:0,g,look:riding?0:.12*Math.sin(t*.73+p.id),floorOffset:0,standTravel:0,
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
  const qy=(x,z)=>z<-9.15&&x>station.stairs.load.foot[0]?P*Math.max(0,Math.min(1,(x-station.stairs.load.foot[0])/(station.stairs.load.top[0]-station.stairs.load.foot[0]))):0
  for(const p of s.line?.people||[]){const q=queuePath.at(p.d);place(p,q.x,qy(q.x,q.z),q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))}
  for(const p of s.line?.fast||[]){const q=s.line.fastSpot(p.d);place(p,q.x,0,q.z,q.heading,p.v>.05,(p.d*3.1)%(2*pi))}
  const yAt=(x,z)=>{
   const st=station.stairs
   if(x<st.load.top[0]&&Math.abs(z)>9)return P*Math.max(0,Math.min(1,(x-st.load.foot[0])/(st.load.top[0]-st.load.foot[0])))
   return P
  }
  for(const lane of s.lanes)for(const p of lane)place(p,p.x,P,p.z,p.heading??0,!!p.path?.length,(t*4.4+p.id)%(2*pi))
  for(const p of s.walkers)place(p,p.x,yAt(p.x,p.z),p.z,p.heading??0,!!p.path?.length,(t*4.4+p.id)%(2*pi))
  for(const [k,f] of pool)if(!f.used){f.root.visible=false;pool.delete(k);freeFigs.push(f)}
  // Crew: the attendants and the operator at the console.
  s.crews.forEach((c,i)=>{
   const f=crewFigs[i]
   f.root.visible=!(Math.max(0,s.playerSide)===i&&mode==='platform')
   dress(f,undefined,cam.position.distanceTo(focus.set(c.x,P+1.3,c.z))*detail)
   f.root.position.set(c.x,P,c.z)
   const signalling=!!c.signal
   f.root.rotation.y=signalling?Math.atan2(station.console.x-c.x,station.console.z-c.z):c.heading
   const acting=!!c.action
   crewPose(f,{reach:acting?smooth(c.action.t/.25):0,seat:acting&&c.action.kind==='check'?0:-1,swing:c.path.length?Math.sin(t*7):0,stride:c.path.length?1:0,
    signal:signalling?(c.signal==='clear'?'clear':'stop'):'',signalT:1},t)
  })
  const op=station.console
  opFig.root.visible=mode!=='booth'
  dress(opFig,undefined,cam.position.distanceTo(focus.set(op.x,P+1.3,op.z))*detail)
  opFig.root.position.set(op.x,P,op.z+.08);opFig.root.rotation.y=pi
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
  const side=s.playerSide
  if(side<0||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z)
   if(proj.distanceTo(cam.position)>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect*1)
   if(d<bd){bd=d;best=hit}
  }
  if(side===0)for(let r=0;r<CARS;r++)tryAt(station.aisle(r),P+.9,station.gateZ,{kind:'gate',k:r})
  const st=s.stationTrain
  if(st)for(let r=0;r<CARS;r++)for(const i of sideSeats[side])tryAt(rowOffset(r)+seatX+.25,P+1.05,seatZ(i),{kind:'check',k:r*SEATS+i})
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
  debug:{trains,scene,world}
 }
}
