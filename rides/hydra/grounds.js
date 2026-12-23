// What Hydra stands in, in three.js: the measured hillside with its broken
// rock, mulch, lawns and paving, retaining walls, the queue yard under its
// shade sails, trees, the buildings around and Steel Force along the far side.
//
// The ground's height, the trees and the buildings' heights are from the
// laser scan (survey.js); outlines of buildings, roads and Steel Force from
// OpenStreetMap (ODbL), turned into the ride's axes. What covers the ground,
// the walls, sails and lamps are placed by eye from the player's front-row
// video.
import * as T from 'three'
import {frame,ground,L,startX} from './track.js'
import {land,trees} from './survey.js'
import {landAt} from './course.js'
import {supports} from './supports.js'
import {yard} from './queue.js'
import {stairs} from './stairs.js'
import {steel,cy,tube,prep} from './steel.js'
import {V} from '../../engine/stage.js'
import {grassTexture,pavingTexture} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'

const pi=Math.PI
// True where something r wide would stand in the course's way.
const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2],p[1]-ground(p[0],p[2])])}
export const nearTrack=(x,z)=>Math.sqrt(plan.reduce((n,p)=>Math.min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export const onCourse=(x,z,r=4)=>nearTrack(x,z)<r+1.6||supports.some(q=>q.legs.some(l=>Math.hypot(l[3]-x,l[4]-z)<r))
// Buildings: [outline, eaves, top, wall, roof], heights above the station's ground.
const tan=0xb7a78c,brick=0x8c6a55,slate=0x4c4f52,maroon=0x5b3a33,cream=0xc9bea6
const buildings=[
 [[[-94.5,-20.6],[-82,-20],[-80.4,-55.2],[-118.6,-57],[-120.1,-22]],5,6.6,tan,slate],
 [[[-117.1,-61.8],[-79.6,-59.7],[-78.6,-78.4],[-116.1,-80.4]],4.4,6,tan,slate],
 [[[-52.8,-66.3],[-50.1,-66.2],[-49.8,-75.7],[-57.9,-76],[-58.2,-66.5]],3,4.4,cream,slate],
 [[[-72,-110.7],[-64.1,-87.7],[-51.4,-92.1],[-59.3,-115]],4.6,6,tan,slate],
 [[[-92,-85.8],[-76.8,-84.9],[-74.8,-118.9],[-112.1,-121.2],[-114.1,-86.9]],4.9,6.4,tan,slate],
 [[[1.3,-113.1],[-2.5,-116.8],[-11,-108],[-2.2,-99.5],[5.1,-106.9]],4.6,7,brick,maroon],
 [[[42.1,-52.8],[42.1,-65],[36.7,-67.2],[31.8,-67.1],[24.7,-65],[24.8,-52.8]],2.6,4.6,cream,maroon],
 [[[48.5,-93.2],[51.4,-104.4],[42.1,-106.9],[32.5,-107.2],[27.8,-100.4],[29,-85.1],[40.3,-83.4],[49.9,-82.5]],6.6,8.6,brick,slate],
 [[[36.6,-73.7],[38.1,-83.6],[26.1,-83.5],[27,-75.3]],3.4,5,cream,maroon],
 [[[65.3,-67.1],[76.1,-76.3],[70.2,-83.1],[59.3,-73.5]],4.6,6.1,0x9e4a3f,slate],
 [[[26.4,-37.3],[26.4,-41],[24.2,-41.1],[24.2,-37.4]],1.8,2.6,0x3f6fa0,slate],
 // The photo and gift shop under the course: plaster walls, maroon hip roof.
 [[[24.1,-24.5],[28.6,-14.5],[32,-16.1],[42.3,-20.5],[41.3,-23.5],[39,-29.1],[30.9,-26.2]],.9,2.5,cream,maroon],
 [[[43.5,-24.5],[45.8,-22.4],[51.6,-28.5],[50.7,-33],[46.8,-36.6],[43.5,-32.6],[41.8,-27.6]],.9,2.9,cream,maroon],
 [[[-14.4,-36],[-13.8,-38.1],[-15.7,-38],[-16,-36.4]],3.2,4.2,brick,maroon],
 [[[-24.6,-62.9],[-17.1,-70.1],[-26.4,-78.6],[-33,-72.3]],3,4.9,cream,maroon],
 [[[-69.6,-19.2],[-70.3,-12.9],[-62.9,-12],[-60.2,-25.5],[-71.6,-26.8]],3.9,5.6,cream,maroon],
 [[[86.1,94.3],[80.6,93.9],[82.3,99.8],[87,98.4]],-12,-11,slate,slate],
 [[[62.4,29.2],[60.5,28.4],[54.5,34.5],[50.1,44.8],[58.2,48.9],[66.3,28.1]],-8,-6.6,tan,slate],
 [[[82.1,9.6],[75.1,13.9],[79.5,21.2],[86.6,16.8]],-7.4,-5.6,tan,slate]
]
// Steel Force's low far turn as the scan saw it: [x, y, z].
const force=[[[-23.7,-8.3,88],[-32,-10.2,95.8],[-44,-11.5,101.2],[-60.3,-11.4,102.3],[-80.7,-9.8,91.8],[-87.2,-9.6,80.6],[-89.6,-8.8,70.3],[-86.8,-6.1,58.3],[-81.4,-4.1,49.4],[-72,-1.7,42.4],[-63.7,-.1,39.5],[-53.7,1.4,38.4],[-43.1,2.3,40.3],[-33.5,2.5,46],[-24.6,2.1,53.6],[-16.7,.2,65.3],[-10.9,-2.4,77.2],[-4.8,-5.5,89.4],[3.4,-8.9,102.7],[11.3,-10.4,111.8],[28.6,-9.1,119.2],[41.8,-.5,123.6],[62,9,130]],
 [[-90,16,99],[-76,16,84],[-72.1,14.9,60.3],[-69.2,14.7,52],[-62,13.5,42.4],[-56.1,12.3,39.6],[-50.3,10.6,36.9],[-39.4,8,36.9],[-29.6,5,40.1],[-23.1,2.7,46.4],[-19.3,.3,53.7],[-16.1,-2.4,64.5],[-17.3,-5.7,76.1],[-23.7,-8.3,88]]]
const roads=[[[-127.2,-6.8],[-124.6,-3.2],[-119.2,3],[-111.1,8.7],[-77.6,21.5],[-47.4,24.8],[-37.7,24.6],[-29.7,22.3],[-27.4,14],[-24,10.8],[-15,10.6]],[[-104.7,67],[-114.3,75.7],[-135.3,78],[-163.4,61],[-166.7,52.8],[-164.5,31.5],[-160.9,24.4],[-165.4,7.6],[-171.1,2.4],[-158.3,-1.7],[-127.2,-6.8],[-131,-33.6],[-133,-47.1],[-125.7,-71.9],[-117.2,-89.7]],[[41.5,24.1],[66.5,23.2],[70.5,18.5],[73.9,10.6],[79.9,5.7]]]

export function grounds(world,st,S=steel(st)){
 const {M,B,beam,canvasTex,batch,rnd}=st,{plateM,zinc,concrete,white,dark,cable,merged}=S
 // ---- What covers the ground, painted once from above: red rock, green
 // mulch, blue paving, grass where nothing is.
 const X0=land.x0,Z0=land.z0,X1=X0+land.step*(land.nx-1),Z1=Z0+land.step*(land.nz-1),px=3.2
 const mask=canvasTex(Math.round((X1-X0)*px),Math.round((Z1-Z0)*px),(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.lineCap=g.lineJoin='round'
  const at=(x,z)=>[(x-X0)*px,(z-Z0)*px],line=(pts,c,r)=>{g.strokeStyle=c;g.lineWidth=2*r*px;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.stroke()}
  const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.closePath();g.fill()}
  const along=(a,b,c,r)=>{const q=[];for(let s=a;s<=b;s+=2){const {p}=frame(s);q.push([p[0],p[2]])}line(q,c,r)}
  const rock='#f00',mulch='#0f0',pave='#00f'
  g.filter='blur(2.2px)'
  for(const [a,b,r] of [[112,160,7],[252,342,10],[352,412,9],[506,566,8],[640,700,8],[752,800,6],[806,952,9]])along(a,b,rock,r)
  for(const [a,b,r] of [[62,118,9],[162,212,7],[212,250,9],[412,500,8],[566,640,9],[700,750,7]])along(a,b,mulch,r)
  poly([[10.5,-7],[46,-9],[40,10],[10.5,10]],mulch);poly([[-22,11.6],[24,11.6],[24,21],[-22,21]],mulch);poly([[-60,3],[-29,3],[-29,17],[-60,17]],mulch)
  g.filter='blur(1px)'
  // The yard, the station, the plaza below the queue and the walk along it.
  const paved=[[[-52,-3.6],[-6,-3.6],[-6,-15.6],[-52,-15.6]],[[-30.5,-3],[-8,-3],[-8,12],[-30.5,12]],[[-9.5,-15],[14,-15],[14,12],[-9.5,12]],[[-62,-26],[-20,-24],[8,-27],[26,-38],[60,-40],[60,-52],[-14,-54],[-60,-34]],[[-60,-14],[-49,-14],[-46,-26],[-60,-26]],[[9,-24],[24,-11],[30,-10],[25,-14.5],[12,-24.5]]]
  g.globalCompositeOperation='source-over'
  for(const p of paved)poly(p,pave)
  for(const r of roads)line(r,pave,2.6)
  line([[-14,10.8],[-26,11],[-28.6,15]],pave,1.5);line([[-51,-15.4],[-56,-20]],pave,2.4);line([[38,14.9],[30,13],[13,11.4]],pave,.8)
 },false)
 mask.colorSpace=T.NoColorSpace;mask.flipY=false
 // Broken pale limestone, in 5 m to a tile: cells with a lit and a dark side.
 const rockTex=canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#55504a';g.fillRect(0,0,w,h)
  for(let i=0;i<2600;i++){
   const x=rnd()*w,y=rnd()*h,r=9+rnd()*rnd()*46,n=5+(rnd()*3|0),a0=rnd()*7,v=118+rnd()*92,warm=rnd()*18,pts=Array.from({length:n},(_,k)=>{const a=a0+k/n*pi*2+rnd()*.5;return [Math.cos(a)*r*(.7+rnd()*.4),Math.sin(a)*r*(.6+rnd()*.35)]})
   for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
    if(x+dx<-60||x+dx>w+60||y+dy<-60||y+dy>h+60)continue
    const draw=(ox,oy,k)=>{g.beginPath();pts.forEach(([p,q],j)=>g[j?'lineTo':'moveTo'](x+dx+ox+p*k,y+dy+oy+q*k));g.closePath();g.fill()}
    g.fillStyle='rgba(28,25,22,.55)';draw(3,4,1.08);g.fillStyle=`rgb(${v*.72|0},${v*.7|0},${v*.67-warm*.3|0})`;draw(0,0,1);g.fillStyle=`rgb(${v+warm*.4|0},${v|0},${v-warm*.6|0})`;draw(-r*.1,-r*.14,.74)
   }
  }
 },true)
 const mulchTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#3a2c24';g.fillRect(0,0,w,h);for(let i=0;i<16000;i++){const v=34+rnd()*62|0;g.save();g.translate(rnd()*w,rnd()*h);g.rotate(rnd()*7);g.fillStyle=`rgb(${v+12},${v*.82|0},${v*.64|0})`;g.fillRect(0,0,2+rnd()*8,1+rnd()*2);g.restore()}},true)
 const paveTex=pavingTexture('#c3bdb1'),grassTex=grassTexture()
 for(const t of [rockTex,mulchTex,paveTex,grassTex])t.wrapS=t.wrapT=T.RepeatWrapping
 const cover=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.5})
 cover.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uMask:{value:mask},uRock:{value:rockTex},uMulch:{value:mulchTex},uPave:{value:paveTex},uGrass:{value:grassTex}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;uniform sampler2D uMask,uRock,uMulch,uPave,uGrass;').replace('#include <map_fragment>',`
  {vec2 at=vAt.xz,m=(at-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1-X0).toFixed(1)},${(Z1-Z0).toFixed(1)});
  vec3 rock=texture2D(uRock,at/5.).rgb,mulch=texture2D(uMulch,at/2.2).rgb,pave=texture2D(uPave,at/3.).rgb*.92,grass=texture2D(uGrass,at/2.6).rgb*vec3(.74,.8,.6);
  float big=texture2D(uGrass,at/61.).g;grass*=.72+.7*big;rock*=.8+.4*texture2D(uRock,at/37.).g;
  vec3 k=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)))?texture2D(uMask,m).rgb:vec3(0.);
  // Rock and mulch end raggedly.
  float n=texture2D(uRock,at/9.).r-.5;k.r=smoothstep(.35,.6,k.r+n*.5);k.g=smoothstep(.35,.6,k.g+n*.4);k.b=smoothstep(.4,.6,k.b);
  vec3 c=mix(grass,mulch,k.g);c=mix(c,rock,k.r);c=mix(c,pave,k.b);diffuseColor.rgb*=c;}`)
 }
 cover.customProgramCacheKey=()=>'hydra-ground'
 {
  // The scan's grid, and rows further out falling away to the far country.
  const grid=(a,n,d)=>[a-520,a-200,a-70,...Array.from({length:n},(_,i)=>a+i*d),a+(n-1)*d+70,a+(n-1)*d+200,a+(n-1)*d+520],xs=grid(X0,land.nx,land.step),zs=grid(Z0,land.nz,land.step),pos=[],idx=[]
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){const y=landAt(i-3,j-3),out=Math.max(0,3-i,3-j,i-xs.length+4,j-zs.length+4);pos.push(x,y+(-13-y)*[0,.35,.8,1][Math.min(3,out)],z)}
  const w=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){const o=j*w+i;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const o=new T.Mesh(g,cover);o.receiveShadow=true;o.frustumCulled=false;world.add(o)
 }
 // Loose rock on the slopes, for real: boulders in squares, so that only
 // those in view are drawn.
 {
  const shape=new T.IcosahedronGeometry(1,1),p=shape.attributes.position,seen=new Map()
  for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();if(!seen.has(k))seen.set(k,.72+rnd()*.42);const f=seen.get(k);p.setXYZ(i,p.getX(i)*f,p.getY(i)*f*.72,p.getZ(i)*f)}
  shape.computeVertexNormals()
  const stone=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,map:rockTex}),tiles=new Map(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color()
  const spans=[[114,158,260],[256,340,620],[354,410,420],[508,564,360],[642,698,300],[808,950,620]]
  for(const [a,b,n] of spans)for(let i=0;i<n;i++){
   const f=frame(a+(b-a)*rnd()),r=(1.7+rnd()*7.2)*(rnd()<.5?-1:1),l=Math.hypot(f.t[0],f.t[2])||1,x=f.p[0]-f.t[2]/l*r,z=f.p[2]+f.t[0]/l*r,k=.16+rnd()*rnd()*.62,y=ground(x,z)
   if(nearTrack(x,z)<1.5+k&&frame(a).p[1]-y<4||supports.some(q=>q.legs.some(w=>Math.hypot(w[3]-x,w[4]-z)<k+.6)))continue
   const t=Math.floor(x/38)+','+Math.floor(z/38);if(!tiles.has(t))tiles.set(t,[]);tiles.get(t).push([x,y+k*.18,z,k])
  }
  for(const list of tiles.values()){
   const o=new T.InstancedMesh(shape,stone,list.length);o.castShadow=o.receiveShadow=true
   list.forEach(([x,y,z,k],i)=>{m.compose(V(x,y,z),q.setFromEuler(e.set(rnd()*.7,rnd()*7,rnd()*.7)),V(k*(1+rnd()*.6),k,k));o.setMatrixAt(i,m);const v=.78+rnd()*.5;o.setColorAt(i,c.setRGB(v,v*.97,v*.92))});o.computeBoundingSphere();world.add(o)
  }
 }
 const works=new T.Group();world.add(works)
 // ---- Walls of split-face block: along the storage track, beside the climb
 // out of the first turnaround.
 const blockTex=(a,b)=>canvasTex(512,256,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const v=(rnd()-.5)*30;g.fillStyle=`rgb(${a.map(k=>k+v|0)})`;const X=x*128+(y%2)*64;g.fillRect(X+3,y*64+3,122,58);for(let i=0;i<40;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,250,235'},${rnd()*.14})`;g.fillRect(X+4+rnd()*104,y*64+4+rnd()*46,4+rnd()*18,2+rnd()*12)}}},true)
 const creamBlock=new T.MeshStandardMaterial({map:blockTex([176,162,138],'#7d715e'),roughness:.95}),brownBlock=new T.MeshStandardMaterial({map:blockTex([112,96,84],'#40352d'),roughness:.95}),greyBlock=new T.MeshStandardMaterial({map:blockTex([150,144,134],'#5f5a52'),roughness:.95})
 // pts: [x,z,bottom,top]
 const wall=(pts,mat,cap=true)=>{
  const pos=[],uv=[],idx=[];let run=0
  pts.forEach(([x,z,lo,hi],i)=>{if(i)run+=Math.hypot(x-pts[i-1][0],z-pts[i-1][1]);pos.push(x,lo,z,x,hi,z);uv.push(run/1.6,lo/.8,run/1.6,hi/.8);if(i){const o=2*i;idx.push(o-2,o,o-1,o-1,o,o+1)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=mat.clone();m.side=T.DoubleSide;const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;works.add(o)
  if(cap)for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]];beam(works,concrete,[a[0],a[3]+.04,a[1]],[b[0],b[3]+.04,b[1]],.4,.1)}
 }
 {
  const p=[];for(let x=-61;x<=-28;x+=3)p.push([x,8.1,Math.min(ground(x,6.6),ground(x,8.1))-.6,Math.max(ground(x,9.4),ground(x,8.1))+.25]);wall(p,creamBlock)
  const q=[];for(let s=519;s<=540;s+=1.5){const f=frame(s),l=Math.hypot(f.t[0],f.t[2]),x=f.p[0]+f.t[2]/l*3.3,z=f.p[2]-f.t[0]/l*3.3,x2=f.p[0]+f.t[2]/l*5.2,z2=f.p[2]-f.t[0]/l*5.2;q.push([x,z,ground(x,z)-.8,Math.max(ground(x2,z2)+.5,ground(x,z)+1.7)])}wall(q,brownBlock)
 }
 // ---- The queue yard: silver pipe rails between the runs on the concrete.
 const {near,far,top,width,runs}=yard,pipe=(a,b,c,d,{h=[.5,1.02],post=2.4}={})=>{const l=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(l/post)),q=Array.from({length:n+1},(_,i)=>{const x=a+(c-a)*i/n,z=b+(d-b)*i/n;return [x,ground(x,z),z]});q.forEach(([x,y,z],i)=>{beam(works,zinc,[x,y,z],[x,y+h.at(-1),z],.048,.048,{round:true});if(i)for(const k of h)beam(works,zinc,[q[i-1][0],q[i-1][1]+k,q[i-1][2]],[x,y+k,z],.044,.044,{round:true})})}
 for(let i=0;i<=runs;i++){const z=top-width/2+i*width;const open=i===0||i===runs?null:i%2?'far':'near';pipe(open==='near'?near-1.1:near+.55,z,open==='far'?far+1.1:far-.55,z)}
 pipe(near+.55,top-width/2,near+.55,top+(runs-.5)*width);pipe(far-.55,top+width/2,far-.55,top+(runs-1.5)*width)
 pipe(-9.05,-13.5,-9.05,top+.55);pipe(-10.2,-12.3,-10.2,top-.55);pipe(-10.2,-12.3,near+.55,top-.6)
 // Tan sails over it, each a square pitched up to a white mast in its middle.
 {
  const cloth=new T.MeshStandardMaterial({color:0xb89c4e,roughness:.85,side:T.DoubleSide,emissive:0x5a4a1c,emissiveIntensity:.32}),mast=[-17.5,-26.2,-34.9,-43.6]
  for(const x of mast){
   const z=-7.3,y=ground(x,z),rx=4.3,rz=3.1,n=20,pos=[],idx=[],hi=y+4.5,lo=y+2.75
   for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){const a=i/n*pi*2+pi/4,k=.05+j/6*.95,c=Math.cos(a),s=Math.sin(a),sq=1/Math.max(Math.abs(c),Math.abs(s)),edge=1-.16*(1-Math.abs(Math.sin(2*a)))*k;pos.push(x+c*sq*rx*k*edge,hi-(hi-lo)*(1-(1-k)**1.9)+.0,z+s*sq*rz*k*edge);if(i<n&&j<6){const o=j*(n+1)+i;idx.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,cloth);o.castShadow=o.receiveShadow=true;works.add(o)
   beam(works,white,[x,y,z],[x,hi+.15,z],.16,.16,{round:true})
   for(const a of [-1,1])for(const b of [-1,1]){const cx=x+a*rx,cz=z+b*rz,g=ground(cx,cz);beam(works,white,[cx+a*.1,g,cz+b*.25],[cx,lo+.02,cz],.1,.1,{round:true})}
  }
 }
 // Black lamp posts with curved arms along the brake run's load side.
 for(const [x,z] of [[-52,-4.4],[-31.4,-4.2],[-11.2,-4.6]]){const y=ground(x,z);beam(works,dark,[x,y,z],[x,y+7.2,z],.15,.15);works.add(new T.Mesh(tube([[x,y+7.1,z],[x-.05,y+7.45,z],[x-.4,y+7.62,z],[x-.95,y+7.58,z]],.05,{seg:8,n:16}),dark));const o=new T.Mesh(cy(.34,.12,'y',x-1.35,y+7.5,z,20,.24),dark);works.add(o)}
 // The blue canopies: over the walk under the course, and the two wings
 // under the track in front of the station.
 {
  const blue=new T.MeshStandardMaterial({color:0x1b7f9c,roughness:.5,metalness:.2,side:T.DoubleSide}),S0=S.blueS
  for(const k of [-1,1])for(let i=0;i<3;i++){const x=15+i*1.05,g=new T.PlaneGeometry(1.03,3.9);const o=new T.Mesh(g,blue);o.position.set(x,1.72,k*2.75);o.rotation.set(-pi/2,0,0);o.rotation.x=-pi/2-k*-.36;o.castShadow=o.receiveShadow=true;works.add(o)}
  for(const k of [-1,1])for(const x of [14.5,16.05,17.6]){beam(works,S0,[x,1.05,k*.95],[x,2.42,k*4.58],.08,.1);beam(works,S0,[x,ground(x,k*2.9),k*2.9],[x,1.72,k*2.9],.09,.09)}
  const roof=[[23.9,-10.6],[29.6,-10.5],[24.5,-13.6],[16.4,-18.4],[13.3,-20.9],[10.7,-23],[9.7,-21.4],[13,-17.3],[15.8,-12.7],[19.2,-7.5]]
  const o=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(roof.map(([x,z])=>new T.Vector2(x,-z))),{depth:.06,bevelEnabled:false}).rotateX(-pi/2),blue);o.position.y=3.05;o.castShadow=o.receiveShadow=true;works.add(o)
  for(const [x,z] of [[27.6,-11],[22.8,-9.6],[19,-9.4],[23.2,-13.6],[16.8,-13.8],[18.4,-16.8],[14,-18],[13.6,-20.4],[11,-21.6]])if(!onCourse(x,z,.4))beam(works,S0,[x,ground(x,z),z],[x,3.05,z],.14,.14,{round:true})
 }
 // A black wire fence below the station's front and along the plaza.
 {
  const wire=(pts)=>{for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.4));let last;for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n,y=ground(x,z);beam(works,dark,[x,y,z],[x,y+1.45,z],.06,.06);if(last)for(const h of [.12,.42,.72,1.02,1.38])beam(works,dark,[last[0],last[1]+h,last[2]],[x,y+h,z],.018,.018,{shadow:false});last=[x,y,z]}}}
  wire([[13.2,-9.6],[13.2,8.8],[9.8,11.4]]);wire([[-58,-15.8],[-52.6,-15.9]]);wire([[-46,-16],[-8.6,-16],[-4,-15.2]]);wire([[-30.8,3.2],[-30.8,12.2]])
 }
 // ---- By the station's rear on the exit side: a white generator box and a
 // blue gabled shed; benches of the exit are left out.
 {
  const y=ground(-13,8);B(works,concrete,-13.2,y+.08,8,2.6,.2,1.5);B(works,white,-13.2,y+.95,8,2.3,1.55,1.15);for(const x of [-14.1,-13.6,-12.6])B(works,dark,x,y+.95,7.42,.34,1,.012);B(works,S.grey,-13.2,y+1.76,8,2.4,.08,1.25)
  const g=new T.Group(),h=ground(-17.6,8.6);g.position.set(-17.6,h,8.6);works.add(g);const wood=M(0x2b4a72,.8,.02);B(g,wood,0,1.15,0,2.4,2.3,2);B(g,white,0,1,-1.012,.9,1.9,.02);const r=new T.Mesh(new T.ExtrudeGeometry(new T.Shape([[-1.25,0],[1.25,0],[0,.95]].map(p=>new T.Vector2(...p))),{depth:2.6,bevelEnabled:false}).rotateY(pi/2).translate(-1.3,2.3,0),M(0x3c4045,.9,0));r.castShadow=true;g.add(r)
 }
 // ---- Buildings around.
 for(const [f,eave,ridge,wallC,roofC] of buildings){
  const cx=f.reduce((n,p)=>n+p[0],0)/f.length,cz=f.reduce((n,p)=>n+p[1],0)/f.length,base=Math.min(...f.map(([x,z])=>ground(x,z)))-1
  const shape=k=>new T.Shape(f.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz)||1;return new T.Vector2(x+(x-cx)/d*k,-(z+(z-cz)/d*k))}))
  const o=new T.Mesh(new T.ExtrudeGeometry(shape(0),{depth:eave-base,bevelEnabled:false}).rotateX(-pi/2),M(wallC,.85,.02));o.position.y=base;o.castShadow=o.receiveShadow=true;world.add(o)
  const over=.6,pts=f.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz)||1;return [x+(x-cx)/d*over,z+(z-cz)/d*over]}),pos=[],n=pts.length
  for(let i=0;i<n;i++){const [a,b]=[pts[i],pts[(i+1)%n]],k=.42,q=[[a[0],eave,a[1]],[b[0],eave,b[1]],[cx+(b[0]-cx)*k,ridge,cz+(b[1]-cz)*k],[cx+(a[0]-cx)*k,ridge,cz+(a[1]-cz)*k]];for(const j of [0,1,2,0,2,3])pos.push(...q[j]);pos.push(cx,ridge,cz,...q[3],...q[2])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.computeVertexNormals();const m=M(roofC,.88,.03,null).clone();m.side=T.DoubleSide;const r=new T.Mesh(g,m);r.castShadow=true;world.add(r)
 }
 // White Water Landing's lift turn: a dark horseshoe roof on a trestle 27 m up.
 {
  const g=new T.Group();world.add(g);const deck=M(0x23262a,.8,.1,null),post=M(0x565b60,.6,.4,null),pts=[[-39.5,-50],[-42.5,-40],[-46,-33.5],[-53,-29],[-61,-29.5],[-66.3,-35],[-67,-43],[-62.2,-48.5]],curve=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),false,'centripetal')
  const n=22;let last
  for(let i=0;i<=n;i++){const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n),q=V(-t.z,0,t.x);if(last){const a=last.p,b=p,l=a.distanceTo(b),yaw=-Math.atan2(b.z-a.z,b.x-a.x);for(const [y,h,w] of [[26.6,.35,7.4],[24.2,1,6.4],[22,.4,5]]){const o=B(g,deck,(a.x+b.x)/2,y,(a.z+b.z)/2,l+.9,h,w);o.rotation.y=yaw}}
   if(i%2===0)for(const k of [-2.6,2.6]){const y=ground(p.x+q.x*k,p.z+q.z*k),f=p.clone().addScaledVector(q,k*1.35).setY(y),h=p.clone().addScaledVector(q,k*.8).setY(26.4);beam(g,post,f,h,.26,.26);if(last?.f?.[k])for(let m=0;m<4;m++){const u=m/4,v=(m+1)/4;beam(g,post,last.f[k].clone().lerp(last.h[k],u),f.clone().lerp(h,v),.12,.12,{shadow:false});beam(g,post,last.f[k].clone().lerp(last.h[k],v),f.clone().lerp(h,v),.12,.12,{shadow:false})}last??={};(last.nf??={})[k]=f;(last.nh??={})[k]=h}
   last={p,f:i%2===0?last?.nf:last?.f,h:i%2===0?last?.nh:last?.h}}
  batch(g)
 }
 // ---- Steel Force: red rails and box track on white legs.
 {
  const g=new T.Group();world.add(g);const red=M(0xb23a26,.5,.2,null),leg=M(0xcfcfd4,.55,.2,null)
  for(const line of force){
   const c=new T.CatmullRomCurve3(line.map(p=>V(...p)),false,'centripetal'),len=c.getLength(),n=Math.round(len/2.2);let last
   for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n),q=V(-t.z,0,t.x).normalize();const a=p.clone().addScaledVector(q,-.55),b=p.clone().addScaledVector(q,.55),d=p.clone().add(V(0,-.75,0));if(last){beam(g,red,last.a,a,.12,.12,{round:true});beam(g,red,last.b,b,.12,.12,{round:true});beam(g,red,last.d,d,.2,.2,{round:true})}beam(g,red,a,d,.07,.07,{shadow:false});beam(g,red,b,d,.07,.07,{shadow:false});last={a,b,d}
    if(i%6===0&&p.y>ground(p.x,p.z)+1){const y=ground(p.x,p.z);for(const k of [-1,1])beam(g,leg,d,p.clone().addScaledVector(q,k*(.6+(p.y-y)*.2)).setY(y),.32,.32,{round:true})}}
  }
  batch(g)
 }
 // ---- Trees where the scan has them; woods along the edges, shrubs in the beds.
 const flora=foliage(),inside=(x,z,r)=>buildings.some(([f])=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j],t=Math.max(0,Math.min(1,((x-a)*(p-a)+(z-b)*(q-b))/((p-a)**2+(q-b)**2)));if(Math.hypot(a+(p-a)*t-x,b+(q-b)*t-z)<r)return true;if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c})
 const paved=(x,z)=>x>-54&&x<16&&z>-17&&z<13||x>-62&&x<60&&z<-24&&z>-54,clear=(x,z,r)=>!onCourse(x,z,r)&&!inside(x,z,2)&&!(Math.hypot(x+53,z+40)<17)
 trees.forEach(([x,z,h],i)=>{if(clear(x,z,1.8))flora.tree(x,ground(x,z),z,h,i%5)})
 for(let i=0;i<150;i++){const a=i*2.39996,r=62+((i*37)%100)*1.15,x=-15+Math.cos(a)*r*1.15,z=Math.sin(a)*r;if(clear(x,z,4.5)&&!paved(x,z)&&!trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<7)&&z<96)flora.tree(x,ground(x,z),z,7+((i*29)%11)*.7,i%5)}
 // The trees close to the lift's far side and behind the first turnaround.
 for(const [x,z,h] of [[34,24.5,8],[27,25,9.5],[19.5,24.6,8.6],[12,25.6,9],[3,26.5,8],[-6,25,7.6],[-14,27,9],[79,4,11],[80,14,10],[76,24,10.5],[66,30,10],[57,28,9],[48,29,8.5]])if(clear(x,z,2.6))flora.tree(x,ground(x,z),z,h,(x*7|0)%5+5)
 const bush=(x,z,r,h=.75,k=0)=>{if(!onCourse(x,z,.6))flora.bush(x,ground(x,z)+h*.5,z,r,h*.62,r,[[.7,.9,.36],[.5,.72,.4],[.86,.86,.34]][k%3])}
 for(let i=0;i<16;i++)bush(-44+i*2.35,-19.6-(i%3)*1.4,1,.95,i%3)
 for(let i=0;i<14;i++)bush(15+((i*17)%26),-6.5+((i*11)%15),.8+(i%3)*.25,.8,i%3)
 for(let i=0;i<10;i++)bush(-20+i*3.9,20.5+(i%3),1,.9,i%2)
 for(let i=0;i<9;i++)bush(-51+i*1.7,-17.2,.8,.8,1)
 for(let i=0;i<130;i++){const t=i/130*pi*2;flora.crown(-30+Math.cos(t)*300,-22,10+Math.sin(t)*250,40,34,34,250,15,[.6,.78,.5])}
 flora.build(world,{tile:50})
 batch(works)
 return {flora,mask,greyBlock,creamBlock}
}
