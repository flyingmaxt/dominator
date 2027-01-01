// What Kingda Ka stands in, in three.js: the measured ground painted from
// above with lot, roads, walks and crushed stone, the trees and the bamboo
// where the laser scan has them, the parking lot under the return hill, the
// themed huts, the two coasters next door (all of it in scene.js) and the
// winch's hall (winch.js). The entrance, the fences and the walls along the
// walk follow photographs taken from there; the parked cars fill the lot.
import * as T from 'three'
import {frame,ground,L,landAt} from './course.js'
import {land} from './survey.js'
import * as at from './scene.js'
import {path as queuePath,yard} from './queue.js'
import {winch} from './winch.js'
import {fences,pieces} from './fences.js'
import {shop,house,room,stepladder} from './outside.js'
import {V} from '../../engine/stage.js'
import {prep,bx,cy} from '../../engine/along.js'
import {grassTexture,pavingTexture} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {many,placed,cars} from '../../engine/instances.js'

const pi=Math.PI,{sin,cos,hypot,floor,abs}=Math
const plan=[];for(let s=0;s<L;s+=1.5)for(const k of [1,-1]){const {p}=frame(s,k);plan.push([p[0],p[2]])}
export const nearTrack=(x,z)=>Math.sqrt(plan.reduce((n,p)=>Math.min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export const inside=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
// Where the line begins: a gate of logs and bamboo off the walk.
export const gate={x:-25.4,z:18.6}
export function grounds(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{concrete,dark,zinc}=S
 const works=new T.Group();world.add(works)
 // ---- What covers the ground: asphalt in red, paving in green, stone in
 // blue; mulch and the weed mats in a second picture; the rest is grass.
 const X0=-150,Z0=-135,X1=426,Z1=126,px=4
 const painter=g=>{const q=(x,z)=>[(x-X0)*px,(z-Z0)*px];g.lineCap=g.lineJoin='round';return {
  line:(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w*px;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...q(x,z)));g.stroke()},
  poly:(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...q(x,z)));g.closePath();g.fill()},
  dot:(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(...q(x,z),r*px,0,7);g.fill()}}}
 const size=[(X1-X0)*px,(Z1-Z0)*px]
 const mask=canvasTex(...size,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);const {line,poly}=painter(g)
  g.filter='blur(1.6px)';for(const p of at.stone)poly(p,'#00f')
  g.filter='blur(.6px)';poly(at.lot,'#f00');poly(at.paleLot,'#c00');poly(at.strip,'#000');for(const [n,p] of at.roads)line(p,'#f00',n)
  for(const [n,p] of at.walks)line(p,'#0f0',n);poly(at.plaza,'#0f0');line([[24.6,13.2],[30,14]],'#0f0',3);line([[-23.6,11.6],[-28,14],[-30,18]],'#0f0',3)
  poly([[yard.far-1.4,yard.top-1.2],[yard.near+2.6,yard.top-1.2],[yard.near+2.6,yard.top+yard.runs*yard.width+.4],[yard.far-1.4,yard.top+yard.runs*yard.width+.4]],'#0f0')
 },false),mask2=canvasTex(...size,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);const {poly,dot,line}=painter(g);g.filter='blur(2px)'
  for(const [x,z,q] of [...at.trees,...at.thicket])dot(x,z,1.5+q*.14,'rgba(255,0,0,.8)')
  g.filter='blur(.8px)';for(const p of at.mats)poly(p,'#0f0')
  g.globalCompositeOperation='destination-out';for(const [n,p] of [...at.walks,...at.roads])line(p,'#000',n);poly(at.lot,'#000');g.globalCompositeOperation='destination-over';g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'
 },false)
 for(const m of [mask,mask2]){m.colorSpace=T.NoColorSpace;m.flipY=false}
 const speckled=(base,n,f)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++)f(g,w,h)},true)
 const tarTex=speckled('#85837f',14000,(g,w,h)=>{const v=104+rnd()*62|0;g.fillStyle=`rgba(${v},${v-1},${v-4},.5)`;const r=1+rnd()*2.4;g.fillRect(rnd()*w,rnd()*h,r,r*.8)})
 const stoneTex=speckled('#8f8c86',11000,(g,w,h)=>{const v=96+rnd()*120|0,r=2+rnd()*6;g.fillStyle=`rgba(${v},${v-2},${v-8},.75)`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,r,r*.7,rnd()*3,0,7);g.fill()})
 const barkTex=speckled('#66503a',9000,(g,w,h)=>{const v=rnd();g.save();g.translate(rnd()*w,rnd()*h);g.rotate(rnd()*7);g.fillStyle=`rgba(${92+v*80|0},${70+v*62|0},${46+v*42|0},.85)`;g.fillRect(0,0,5+rnd()*16,2+rnd()*4);g.restore()})
 const paveTex=pavingTexture('#b9a386'),grassTex=grassTexture();for(const t of [paveTex,grassTex])t.wrapS=t.wrapT=T.RepeatWrapping
 const cover=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.5})
 cover.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uMask:{value:mask},uMask2:{value:mask2},uTar:{value:tarTex},uStone:{value:stoneTex},uPave:{value:paveTex},uGrass:{value:grassTex},uBark:{value:barkTex}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vAt;uniform sampler2D uMask,uMask2,uTar,uStone,uPave,uGrass,uBark;
  // The woods beyond the modeled trees, seen from the tower: crown by crown.
  vec2 jit(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
  vec3 crowns(vec2 at){
   vec2 p=at/7.4,b=floor(p);float d=9.,v=0.;
   for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=b+vec2(float(i),float(j)),w=jit(o);float l=length(p-o-.15-.7*w)/(.75+.5*w.y);if(l<d){d=l;v=w.x;}}
   return mix(vec3(.105,.15,.05),vec3(.2,.25,.085),v)*mix(1.,.22,smoothstep(.28,.86,d));
  }`).replace('#include <map_fragment>',`
  {vec2 at=vAt.xz,m=(at-vec2(${X0}.,${Z0}.))/vec2(${X1-X0}.,${Z1-Z0}.);
  vec3 tar=texture2D(uTar,at/3.4).rgb*.88,stone=texture2D(uStone,at/1.5).rgb,pave=texture2D(uPave,at/3.).rgb,grass=texture2D(uGrass,at/2.6).rgb*vec3(.94,.93,.64),bark=texture2D(uBark,at/1.4).rgb;
  float big=texture2D(uGrass,at/61.).g,mid=texture2D(uStone,at/27.).r;grass*=.74+.62*big;tar*=.72+.4*mid;stone*=.76+.36*mid;pave*=.8+.3*mid;
  bool on=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)));vec3 k=on?texture2D(uMask,m).rgb:(at.y<-135.&&at.y>-330.&&at.x<330.?vec3(1.,0.,0.):vec3(0.)),q=on?texture2D(uMask2,m).rgb:vec3(0.);
  float n=texture2D(uStone,at/6.).r-.55;k.b=smoothstep(.35,.7,k.b+n*.4);k.r=smoothstep(.35,.65,k.r+n*.12);k.g=smoothstep(.35,.65,k.g);
  vec3 c=mix(grass,bark,smoothstep(.3,.7,q.r+n*.8));c=mix(c,stone,k.b);c=mix(c,vec3(.052,.054,.056)+stone*.07,smoothstep(.4,.6,q.g));if(!on)c=crowns(at)*(.75+.5*n);c=mix(c,tar,k.r);c=mix(c,pave,k.g);diffuseColor.rgb*=c;}`)
 }
 cover.customProgramCacheKey=()=>'kingdaka-ground'
 {
  const grid=(a,n,d)=>[a-1100,a-420,a-150,a-60,...Array.from({length:n},(_,i)=>a+i*d),a+(n-1)*d+60,a+(n-1)*d+150,a+(n-1)*d+420,a+(n-1)*d+1100],xs=grid(land.x0,land.nx,land.step),zs=grid(land.z0,land.nz,land.step),pos=[],idx=[]
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries())pos.push(x,landAt(i-4,j-4),z)
  const w=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){const o=j*w+i;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,cover);o.receiveShadow=true;o.frustumCulled=false;world.add(o)
 }
 // ---- The parking lot: stalls, lamps, cars. Its rows run as in the scan.
 {
  const d=[.61,.79],r=[.79,-.61],lines=[],spots=[],turn=-Math.atan2(r[1],r[0]),old=[[-160,-140],[-82,-120],[-50,-88],[-26,-60],[-28,-30],[-160,60]]
  for(let i=-16;i<=12;i++)for(let j=-60;j<90;j++){const x=30+r[0]*i*17.4+d[0]*(j*2.75-80),z=-60+r[1]*i*17.4+d[1]*(j*2.75-80);if(!(inside(at.lot,x,z)||z<-134&&z>-236&&x>-60&&x<318)||z>-40||inside(old,x,z)||inside(at.strip,x,z)||nearTrack(x,z)<5)continue
   lines.push(placed(x,ground(x,z)+.012,z,turn));for(const k of [-1,1])if(rnd()<(z<-138?.8-(-138-z)*.0052:.8-(z+138)*.0036)){const a=x+r[0]*k*2.8+d[0]*1.37,b=z+r[1]*k*2.8+d[1]*1.37;if(b<-37)spots.push([a,ground(a,b),b,turn])}}
  many(world,new T.PlaneGeometry(10.6,.11).rotateX(-pi/2),new T.MeshStandardMaterial({color:0xdedcd4,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2}),lines,{shadow:false,tile:90});cars(world,st,spots)
  const pole=M(0x8d9194,.5,.5,null);for(const [x,z] of at.poles){const y=ground(x,z);beam(works,pole,[x,y,z],[x,y+15,z],.24,.24,{round:true});B(works,concrete,x,y+.4,z,.8,.9,.8);for(let k=0;k<4;k++)B(works,dark,x+cos(k*pi/2)*.9,y+15,z+sin(k*pi/2)*.9,.6,.26,.6)}
 }
 // ---- Buildings: walls, hipped or gabled roofs, doors.
 const lamps=new T.MeshStandardMaterial({color:0xe8dcb8,roughness:.5,emissive:0xffd9a0,emissiveIntensity:0})
 const metal=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#38745a';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle='#234c3a';g.fillRect(i*32,0,4,h);g.fillStyle='#5b9a7d';g.fillRect(i*32+4,0,2,h)}},true),planks=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#b9a27c';g.fillRect(0,0,w,h);for(let i=0;i<12;i++){const v=rnd();g.fillStyle=`rgba(${92+v*70|0},${72+v*58|0},${44+v*40|0},.3)`;g.fillRect(i*21.3,0,21,h);g.fillStyle='rgba(50,36,20,.55)';g.fillRect(i*21.3,0,1.6,h)}},true),thatch=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8b7346';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=90+rnd()*90|0;g.fillStyle=`rgba(${v+16},${v},${v*.6|0},.55)`;g.fillRect(rnd()*w,rnd()*h,1.4,8+rnd()*26)}},true)
 const wallM=new T.MeshStandardMaterial({map:planks,roughness:.9}),greenM=new T.MeshStandardMaterial({map:metal,roughness:.5,metalness:.2,side:T.DoubleSide}),thatchM=new T.MeshStandardMaterial({map:thatch,roughness:1,side:T.DoubleSide}),lookOf={tan:[wallM,greenM],hut:[wallM,thatchM],shop:[M(0xc2ab84,.9,.02),greenM],lantern:[M(0x39463f,.7,.1),M(0x2e8b4a,.5,.2)]}
 // The shed and the building beside the launch are walls with a door to walk in
 // by, the door in the end toward the station.
 function shell({x0,x1,z0,z1,y,z,w,h},base,eave,mat){
  const t=.1,lo=base-.6,hi=base+eave+.02,l=[[x0,x1,lo,hi,z0,z0+t],[x0,x1,lo,hi,z1-t,z1],[x1-t,x1,lo,hi,z0+t,z1-t],[x0,x0+t,lo,hi,z0+t,z-w/2],[x0,x0+t,lo,hi,z+w/2,z1-t],[x0,x0+t,y+h,hi,z-w/2,z+w/2],[x0,x0+t,lo,y-.02,z-w/2,z+w/2]]
  const g=prep(l.map(([a,b,c,d,e,f])=>new T.BoxGeometry(b-a,d-c,f-e).translate((a+b)/2,(c+d)/2,(e+f)/2))),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))/2.6,(p.getY(i)-base)/2.6)
  const o=new T.Mesh(g,mat);o.castShadow=o.receiveShadow=true;world.add(o)
 }
 for(const [x,z,w,d,turn,eave,ridge,look] of at.buildings){
  const g=new T.Group(),y0=ground(x,z),[wall,roof]=lookOf[look],over=look==='hut'?.7:.45,a=w/2,b=d/2;g.position.set(x,y0,z);g.rotation.y=-turn;world.add(g)
  const body=new T.Mesh(new T.BoxGeometry(w-2*over,eave+.6,d-2*over),wall),uv=body.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(floor(i/4)<2?d:w)/2.6,uv.getY(i)*eave/2.6);body.position.y=eave/2-.3;body.castShadow=body.receiveShadow=true;if(look==='tan')shell(look==='tan'&&x<80?{...shop,y:shop.low,...shop.door}:{...house,y:room.floor,z:(room.door.z0+room.door.z1)/2,w:room.door.z1-room.door.z0+.02,h:1.95},y0,eave,wall);else g.add(body)
  // Two long slopes, two short ones: hipped a little, the huts all the way.
  const long=w>d,k=long?[Math.max(.1,a-b*(look==='hut'?.95:.25)),.02]:[.02,Math.max(.1,b-a*(look==='hut'?.95:.25))],p=[[-a,-b],[a,-b],[a,b],[-a,b]],q=p.map(([u,v])=>[Math.sign(u)*k[0],Math.sign(v)*k[1]]),pos=[],tx=[],rise=hypot(ridge-eave,Math.min(a,b))
  for(let i=0;i<4;i++){const j=(i+1)%4,l=hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]),e=(l-hypot(q[j][0]-q[i][0],q[j][1]-q[i][1]))/2,Q=[[p[i][0],eave,p[i][1],0,0],[p[j][0],eave,p[j][1],l,0],[q[j][0],ridge,q[j][1],l-e,rise],[q[i][0],ridge,q[i][1],e,rise]];for(const n of [2,1,0,3,2,0]){pos.push(Q[n][0],Q[n][1],Q[n][2]);tx.push(Q[n][3]/2.4,Q[n][4]/2.4)}}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('uv',new T.Float32BufferAttribute(tx,2));m.computeVertexNormals();const o=new T.Mesh(m,roof);o.castShadow=o.receiveShadow=true;g.add(o)
  const darkM=M(0x241f1a,.6,.05),n=Math.max(1,Math.round(Math.max(w,d)/4.5));for(let i=0;i<n;i++)for(const s of [-1,1]){const u=((i+.5)/n-.5)*.84,h=look==='lantern'?4:2.1;if(long)B(g,darkM,u*w,h/2,s*(b-over+.01),1.2,h,.04,{shadow:false});else B(g,darkM,s*(a-over+.01),h/2,u*d,.04,h,1.2,{shadow:false})}
  batch(g)
 }
 // The silver ducts along the shed beside the storage tracks, two sheds.
 {
  const duct=M(0xb7bcbe,.34,.75),y=ground(51,-9);for(const [a,b,h] of [[44.4,58.6,1.3],[46,57,2.3]])B(works,duct,(a+b)/2,y+h,-9.45,b-a,.7,.75);for(let x=45;x<58.6;x+=1.4){B(works,zinc,x,y+1.3,-9.45,.05,.76,.81);if(x>46.3&&x<57)B(works,zinc,x,y+2.3,-9.45,.05,.76,.81)}for(const x of [44.7,57.6]){B(works,duct,x,y+2.7,-9.7,.8,1.7,.9);B(works,duct,x,y+.5,-9.45,.75,1.1,.75)}B(works,concrete,51,y+.06,-9.3,15,.2,1.6)
  for(const [x,z] of [[62.4,-12.8],[65.6,-12.6]]){const q=ground(x,z);B(works,wallM,x,q+1.1,z,2.4,2.4,2.4);const g=new T.Mesh(new T.CylinderGeometry(.05,2.05,.7,4,1).rotateY(pi/4),M(0x6a655c,.8,.1));g.position.set(x,q+2.62,z);g.castShadow=true;works.add(g);B(works,dark,x,q+1,z+1.21,.8,1.9,.03)}
  const [LX,LZ]=stepladder,LY=ground(LX,LZ);for(const e of [-.25,.25])for(const k of [-.45,.45])beam(works,S.yellow,[LX+k,LY,LZ+e*1.8],[LX+k*.6,LY+1.9,LZ+e*.3],.07,.03);for(let i=1;i<6;i++)B(works,S.yellow,LX,LY+i*.32,LZ+.45-.07*i,.85-.05*i,.03,.09)
 }
 // ---- Fences. Split stakes along the walk; a log wall and bamboo mats by the
 // storage; steel rails in the queue.
 const stakes=[],mats=[],posts=[],wood=M(0x9a7a48,.92,.01),pale=M(0xc09a5a,.9,.01),log=M(0x6b4f30,.95,.01)
 const run=(pts,step,f)=>{for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step));for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;f(x,z,-Math.atan2(b[1]-a[1],b[0]-a[0]),k)}}}
 for(const p of [[[30,10.8],[44,14.2],[62,15.4],[80,18.5]],[[-13.2,13.95],[14.7,13.95]],[[-64,17],[-50,8.4],[-40,9.6]]])run(p,.13,(x,z,t)=>stakes.push(placed(x,ground(x,z),z,t+rnd()*.3,V(1,.86+rnd()*.26,1))))
 const nets=[];for(const [id,f] of Object.entries(fences))if(f.kind==='mats'||f.kind==='net')for(const p of pieces(id))if(f.kind==='net')nets.push(p);else run(p,.09,(x,z,t)=>mats.push(placed(x,ground(x,z),z,t,V(1,.96+rnd()*.08,1))))
 for(const p of nets)run(p,2.6,(x,z)=>posts.push(placed(x,ground(x,z),z)))
 many(works,prep([cy(.045,1.35,'y',0,.62,0,6,.05)]),pale,stakes,{tile:60});many(works,cy(.032,2.3,'y',0,1.1,0,6),M(0xb39c63,.8,.02),mats,{tile:60})
 // The green net fence either side of the launch track.
 {
  const net=new T.MeshStandardMaterial({map:canvasTex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#2c4638';g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke()},true),transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.6,metalness:.3}),pos=[],uv=[],idx=[]
  for(const p of nets){let q=null;run(p,2.6,(x,z)=>{const y=ground(x,z),n=pos.length/3;if(q&&hypot(x-q[0],z-q[2])>.01&&hypot(x-q[0],z-q[2])<4){const l=hypot(x-q[0],z-q[2]);pos.push(q[0],q[1],q[2],x,y,z,x,y+1.8,z,q[0],q[1]+1.8,q[2]);uv.push(0,0,l*8,0,l*8,14,0,14);idx.push(n,n+1,n+2,n,n+2,n+3)}q=[x,y,z]})}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,net);o.receiveShadow=true;o.userData.keep=true;works.add(o)
  many(works,cy(.03,1.86,'y',0,.93,0,8),M(0x2c4638,.5,.4),posts,{tile:80})
 }
 {
  const {near,far,top,width,runs}=yard,rail=pts=>{const q=pts.map(([x,z])=>[x,ground(x,z),z]);for(let i=1;i<q.length;i++){const [a,b]=[q[i-1],q[i]];for(const h of [.5,1.04])beam(works,zinc,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.045,.045,{round:true});const l=hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(l/1.7));for(let k=0;k<=n;k++){const u=k/n,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,z=a[2]+(b[2]-a[2])*u;beam(works,zinc,[x,y-.05,z],[x,y+1.04,z],.045,.045,{round:true})}}}
  for(let i=0;i<=runs;i++){const z=top-width/2+i*width;rail([[i%2?far-.6:i?far+1.1:far-.6,z],[i%2||!i?near-1.1:near+.6,z]].map(([x,q])=>[i===runs?Math.max(far-.6,Math.min(near+.4,x)):x,q]))}
  rail([[far-.6,top-width/2],[far-.6,top+(runs-.5)*width]]);const q=[];for(let d=queuePath.total-.5;d>queuePath.total-6;d-=2.5)q.push(queuePath.at(d));for(const k of [-1,1])rail(q.map(p=>[p.x+cos(p.heading)*k*.8,p.z-sin(p.heading)*k*.8]))
 }
 // ---- The entrance: log posts, a board with the name, the tiger's claws.
 {
  const {x,z}=gate,y=ground(x,z),g=new T.Group();g.position.set(x,y,z);works.add(g);g.userData.keep=true
  for(const k of [-1,1]){beam(g,log,[k*2.1,-.2,0],[k*2,4.6,0],.42,.42,{round:true});for(const h of [.6,2,3.4,4.2])g.add(new T.Mesh(cy(.235,.12,'y',k*2.05,h,0,14),wood))}
  beam(g,log,[-3,3.95,0],[3,3.95,0],.26,.26,{round:true});beam(g,log,[-2.7,2.75,0],[2.7,2.75,0],.18,.18,{round:true})
  const t=canvasTex(1024,360,(c,w,h)=>{c.fillStyle='#4b2d18';c.fillRect(0,0,w,h);for(let i=0;i<130;i++){c.fillStyle=`rgba(${30+rnd()*70|0},${16+rnd()*40|0},8,.35)`;c.fillRect(0,rnd()*h,w,1+rnd()*3)}c.strokeStyle='#c98a32';c.lineWidth=12;c.strokeRect(14,14,w-28,h-28);c.strokeStyle='#e8701c';c.lineCap='round';for(const [a,b] of [[250,60],[420,30],[600,40],[770,64]]){c.lineWidth=16;c.beginPath();c.moveTo(a-110,h-b);c.quadraticCurveTo(a,h/2,a+120,b);c.stroke()}c.font='900 150px "Trebuchet MS",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle='#160b04';c.lineWidth=28;c.strokeText('KINGDA KA',w/2,h/2+8,900);c.fillStyle='#f3c548';c.fillText('KINGDA KA',w/2,h/2+8,900)})
  const face=new T.MeshStandardMaterial({map:t,roughness:.7});for(const e of [0,pi]){const o=new T.Mesh(new T.PlaneGeometry(3.6,1.05),face);o.rotation.y=e;o.position.set(0,3.36,e?-.13:.13);g.add(o)}B(g,log,0,3.36,0,3.6,1.05,.22);batch(g)
  // The height sign and the rules beside it.
  const rules=canvasTex(512,768,(c,w,h)=>{c.fillStyle='#ecebe6';c.fillRect(0,0,w,h);c.fillStyle='#c5202e';c.fillRect(0,0,w,110);c.fillStyle='#fff';c.textAlign='center';c.font='bold 38px Arial';c.fillText('SAFETY INFORMATION',w/2,68);c.fillStyle='#1c7a3c';c.fillRect(40,136,150,150);c.fillStyle='#fff';c.font='bold 58px Arial';c.fillText('54"',115,232);c.fillStyle='#222';c.font='bold 24px Arial';c.fillText('You must be at least',350,190);c.fillText('54 inches tall to ride',350,222);c.font='20px Arial';['Remain seated, head against the headrest.','Hold on with both hands.','No loose articles: hats, glasses, phones.','Lap bar and belt must close and lock.','Do not ride with heart, back or neck','conditions, high blood pressure or if','you are pregnant.','The train may not reach the top and','roll back. That is a normal function','of the ride.'].forEach((q,i)=>c.fillText(q,w/2,344+i*38))})
  const o=new T.Mesh(new T.PlaneGeometry(.96,1.44),new T.MeshStandardMaterial({map:rules,roughness:.5}));o.position.set(x+3.4,y+1.5,z+.1);works.add(o);o.userData.keep=true;B(works,log,x+3.4,y+1.5,z,1.1,1.58,.1);for(const k of [-.6,.6])B(works,log,x+3.4+k,y+1.1,z-.02,.12,2.4,.12)
 }
 // Lamps along the walk: posts with lanterns.
 for(const [x,z] of [[-40,19],[-12,10.4],[20,23],[44,16.6],[70,20],[-58,40],[-20,40],[8,94]]){const y=ground(x,z);beam(works,log,[x,y-.1,z],[x,y+3.6,z],.16,.16,{round:true});beam(works,log,[x,y+3.4,z],[x+.7,y+3.5,z],.08,.08);B(works,lamps,x+.68,y+3.16,z,.24,.38,.24);B(works,dark,x+.68,y+3.38,z,.32,.06,.32)}
 // Boulders and the round stones on posts beside the launch track.
 for(let i=0;i<24;i++){const x=28+i*2.4,z=11.8+(i*37%9)*.18,o=new T.Mesh(new T.IcosahedronGeometry(.3+(i*13%7)*.07,1),M(0x8f8676,.95,.01));o.position.set(x,ground(x,z)+.1,z);o.scale.set(1.2,.8,1);o.rotation.set(i,i*2,i*3);o.castShadow=true;works.add(o)}
 // ---- The coasters next door: rails on columns.
 {
  const g=new T.Group();world.add(g);const paint={lantern:[M(0x35b34a,.45,.15,null),M(0x3a3f45,.55,.2,null),.62,.4],mine:[M(0x7a3a26,.6,.1,null),M(0x5b4a38,.9,.02,null),.5,.16]}
  for(const {look,line} of at.neighbors){
   const [a0,b0,half,spine]=paint[look],c=new T.CatmullRomCurve3(line.map(([x,h,z])=>V(x,ground(x,z)+h,z)),false,'centripetal'),len=c.getLength(),n=Math.round(len/2.2);let last
   for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n),h=V(-t.z,0,t.x).normalize(),a=p.clone().addScaledVector(h,-half),b=p.clone().addScaledVector(h,half),d=p.clone().add(V(0,-.7,0))
    if(last){beam(g,a0,last.a,a,.13,.13,{round:true});beam(g,a0,last.b,b,.13,.13,{round:true});beam(g,a0,last.d,d,spine,spine,{round:true})}last={a,b,d};beam(g,a0,a,d,.08,.08);beam(g,a0,b,d,.08,.08)
    if(i%(look==='mine'?2:6)===0){const y=ground(p.x,p.z),up=p.y-y;if(up<1.4)continue;if(look==='mine')for(const s of [-1,1])beam(g,b0,d.clone().addScaledVector(h,s*.55),[p.x+h.x*s*(.6+up*.12),y-.2,p.z+h.z*s*(.6+up*.12)],.2,.2);else for(const s of up>12?[-1,1]:[0])beam(g,b0,d,[p.x+h.x*s*up*.2,y-.2,p.z+h.z*s*up*.2],.42,.42,{round:true})}}
  }
  batch(g)
 }
 // ---- Trees where the scan has them, woods beyond it; bamboo by the walks.
 const flora=foliage(),close=(x,z)=>x>-60&&x<130&&abs(z)<60
 at.trees.forEach(([x,z,h],i)=>{const y=ground(x,z);if(i%3===0&&h>9)flora.pine(x,y,z,h,close(x,z));else if(h<4.5)flora.bush(x,y+h*.42,z,h*.42,h*.5,h*.42,[.62,.78,.4]);else flora.tree(x,y,z,h,i%5)})
 const canes=[],bamboo=(x,z,h)=>{const y=ground(x,z);for(let i=0;i<9;i++){const a=rnd()*7,r=.2+rnd()*.9,t=(rnd()-.5)*.14,m=placed(x+cos(a)*r,y,z+sin(a)*r,rnd()*6,V(1,h*(.72+rnd()*.3)/4,1));m.multiply(new T.Matrix4().makeRotationZ(t));canes.push(m)}for(let k=0;k<4;k++)flora.crown(x+(rnd()-.5)*.9,y+h*(.36+.19*k),z+(rnd()-.5)*.9,.62+.1*k,h*.17,.62+.1*k,30,.62,[[1.45,1.5,.62],[1.6,1.55,.7],[1.3,1.4,.55]][k%3])}
 at.thicket.forEach(([x,z,h],i)=>{if(nearTrack(x,z)<2.6)return;if(h>9)flora.tree(x,ground(x,z),z,h,i%5);else bamboo(x,z,Math.max(4,h))})
 for(let i=0;i<27;i++){const x=28.5+i*2.1,z=11.2+(i%3)*.8+(x>44?1.8:0);bamboo(x,z,4.6+(i*7%5)*.7)}
 for(let i=0;i<16;i++)bamboo(-46+i*1.7,-21.6-(i%2)*.8,4.4+(i%4)*.6)
 for(let i=0;i<22;i++)bamboo(44+i*1.7,-19.4-(i%2)*.7,5+(i%4)*.6)
 many(world,cy(.024,4,'y',0,2,0,6,.012),M(0x9aa04e,.6,.02,null),canes,{tile:50})
 const seen=(x,z)=>x>-140&&x<390&&z>-118&&z<112
 for(let i=0;i<520;i++){const a=i*2.39996,r=130+Math.sqrt(i/520)*330,x=130+cos(a)*r*1.25,z=-10+sin(a)*r;if(seen(x,z)||z<-118&&z>-330&&x<330||inside(at.lot,x,z))continue;const y=ground(x,z);if(i%3)flora.pine(x,y,z,12+(i*29%9));else flora.tree(x,y,z,12+(i*29%7),i%5)}
 // Seen from the top the woods close up: crowns side by side.
 for(let i=0;i<620;i++){const a=i*2.39996+1,r=165+Math.sqrt(i/620)*330,x=130+cos(a)*r*1.25,z=-10+sin(a)*r;if(seen(x,z)||z<-112&&z>-336&&x<342||inside(at.lot,x,z))continue;flora.crown(x,ground(x,z)+7+i%4,z,13+i%5,7,13+i%7,64,5.5,[.5+.04*(i%4),.66,.4])}
 for(let i=0;i<190;i++){const t=i/190*pi*2;flora.crown(130+cos(t)*640,5,-10+sin(t)*470,60,18,50,220,17,[.46,.62,.4])}
 const wind=flora.build(world,{tile:60})
 batch(works)
 const hall=winch(world,st,S)
 return {wind,lamps,hall}
}
