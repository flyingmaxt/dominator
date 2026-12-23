// What El Toro stands in, in three.js: the measured ground and the lake, the
// roads and the plaza as the laser scan's light shows them, every tree where
// the scan has one, the buildings and the neighboring coasters (scene.js), and
// what the player's two front-row videos show close by: the flaming EL TORO
// arch, the red plank fences and their safety sign, the gray plank fence
// inside the first turn, sails and parasols on the plaza.
import * as T from 'three'
import {frame,ground,L,FT} from './track.js'
import {land} from './survey.js'
import {landAt} from './course.js'
import {trees,lake,buildings,towers,steel,asphalt,asphaltArea,gravel,concrete} from './scene.js'
import {path as queuePath,yard} from './queue.js'
import {stairs} from './stairs.js'
import {station} from './platform.js'
import {V} from '../../engine/stage.js'
import {grassTexture,pavingTexture} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'

const pi=Math.PI
const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2]])}
export const nearTrack=(x,z)=>Math.sqrt(plan.reduce((n,p)=>Math.min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export const inside=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
// The entrance: where the queue begins, off the plaza.
export const arch={x:39.4,z:10.6,wide:7.4,turn:1.16}
export function grounds(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{railing,zinc,sign}=S
 // ---- What covers the ground, painted once from above: asphalt in red,
 // concrete in green, bare earth and pine needles in blue, else grass.
 const X0=land.x0,Z0=land.z0,X1=X0+land.step*(land.nx-1),Z1=Z0+land.step*(land.nz-1),px=2.6
 const mask=canvasTex(Math.round((X1-X0)*px),Math.round((Z1-Z0)*px),(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);g.lineCap=g.lineJoin='round'
  const at=(x,z)=>[(x-X0)*px,(z-Z0)*px],line=(pts,c,r)=>{g.strokeStyle=c;g.lineWidth=2*r*px;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.stroke()}
  const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.closePath();g.fill()}
  g.filter='blur(3px)'
  for(const [x,z,q] of trees){g.fillStyle='rgba(0,0,255,.8)';g.beginPath();g.arc(...at(x,z),(1.6+q*.16)*px,0,7);g.fill()}
  // Under the ride itself nothing much grows.
  for(let s=0;s<L;s+=30){const q=[];for(let k=0;k<=32;k+=4){const {p}=frame(s+k);q.push([p[0],p[2]])}line(q,'rgba(0,0,255,.85)',2.3)}
  poly([[-34,-9],[24,-9],[24,9],[-34,9]],'rgba(0,0,255,.9)')
  g.filter='blur(.8px)'
  for(const p of concrete)poly(p,'#0f0')
  for(const [w,p] of gravel)line(p,'#00f',w/2)
  for(const p of asphaltArea)poly(p,'#f00');for(const [w,p] of asphalt)line(p,'#f00',w/2)
  line([[-30.5,4.95],[-25.5,4.95]],'#0f0',1.4);line([[-7,-4.45],[15.8,-4.45],[17.6,-1.2],[17.6,6],[27,15.5]],'#0f0',.9);line([[26,14],[39,11]],'#0f0',2.4)
 },false)
 mask.colorSpace=T.NoColorSpace;mask.flipY=false
 const tarTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#6d6c69';g.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const v=82+rnd()*70|0;g.fillStyle=`rgba(${v},${v},${v-4},.55)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}g.strokeStyle='#46454388';for(let i=0;i<5;i++){g.lineWidth=1.4+rnd()*1.4;g.beginPath();let x=rnd()*w,y=rnd()*h;g.moveTo(x,y);for(let k=0;k<14;k++){x+=(rnd()-.4)*36;y+=(rnd()-.5)*36;g.lineTo(x,y)}g.stroke()}},true)
 const earthTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8d7a5c';g.fillRect(0,0,w,h);for(let i=0;i<17000;i++){const v=92+rnd()*74|0;g.save();g.translate(rnd()*w,rnd()*h);g.rotate(rnd()*7);g.fillStyle=`rgba(${v+14},${v*.86|0},${v*.62|0},.6)`;g.fillRect(0,0,1+rnd()*7,1+rnd()*1.6);g.restore()}},true)
 const paveTex=pavingTexture('#c9b99c'),grassTex=grassTexture()
 for(const t of [tarTex,earthTex,paveTex,grassTex])t.wrapS=t.wrapT=T.RepeatWrapping
 const cover=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.5})
 cover.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uMask:{value:mask},uTar:{value:tarTex},uEarth:{value:earthTex},uPave:{value:paveTex},uGrass:{value:grassTex}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;uniform sampler2D uMask,uTar,uEarth,uPave,uGrass;').replace('#include <map_fragment>',`
  {vec2 at=vAt.xz,m=(at-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1-X0).toFixed(1)},${(Z1-Z0).toFixed(1)});
  vec3 tar=texture2D(uTar,at/4.).rgb,earth=texture2D(uEarth,at/2.6).rgb*vec3(.86,.84,.8),pave=texture2D(uPave,at/3.).rgb*.95,grass=texture2D(uGrass,at/2.6).rgb*vec3(.8,.84,.62);
  float big=texture2D(uGrass,at/61.).g;grass*=.72+.7*big;tar*=.86+.3*texture2D(uEarth,at/31.).g;
  vec3 k=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)))?texture2D(uMask,m).rgb:vec3(0.);
  float n=texture2D(uEarth,at/7.).r-.45;k.b=smoothstep(.3,.72,k.b+n*.7);k.rg=smoothstep(.35,.65,k.rg);
  vec3 c=mix(grass,earth,k.b);c=mix(c,pave,k.g);c=mix(c,tar,k.r);diffuseColor.rgb*=c;}`)
 }
 cover.customProgramCacheKey=()=>'eltoro-ground'
 {
  const grid=(a,n,d)=>[a-620,a-240,a-80,...Array.from({length:n},(_,i)=>a+i*d),a+(n-1)*d+80,a+(n-1)*d+240,a+(n-1)*d+620],xs=grid(X0,land.nx,land.step),zs=grid(Z0,land.nz,land.step),pos=[],idx=[]
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){let y=landAt(i-3,j-3);if(inside(lake.shore,x,z))y=Math.min(y,lake.level-.9);pos.push(x,y,z)}
  const w=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){const o=j*w+i;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const o=new T.Mesh(g,cover);o.receiveShadow=true;o.frustumCulled=false;world.add(o)
 }
 // ---- The lake: brown-green water with a light chop.
 const ripple=canvasTex(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=(a,b,p)=>Math.cos((a*x+b*y)/w*2*pi+p),nx=f(3,5,1)*.3+f(7,-4,2)*.25+f(-11,9,.4)*.2+f(17,13,3)*.12,nz=f(-4,6,.2)*.3+f(8,5,1.1)*.25+f(12,-10,2.2)*.2+f(-15,19,.8)*.12,i=(y*w+x)*4;d.data[i]=128+nx*52;d.data[i+1]=128+nz*52;d.data[i+2]=246;d.data[i+3]=255}g.putImageData(d,0,0)},true)
 ripple.colorSpace=T.NoColorSpace
 const water=new T.MeshStandardMaterial({color:0x2a3526,roughness:.09,metalness:0,normalMap:ripple,normalScale:new T.Vector2(.22,.22),envMapIntensity:1.15})
 {
  const g=new T.ShapeGeometry(new T.Shape(lake.shore.map(([x,z])=>{const c=[90,-45],l=Math.hypot(x-c[0],z-c[1])||1;return new T.Vector2(x+(x-c[0])/l*4,-(z+(z-c[1])/l*4))}))).rotateX(-pi/2),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/9,p.getZ(i)/9)
  const o=new T.Mesh(g,water);o.position.y=lake.level;o.receiveShadow=true;world.add(o)
 }
 const works=new T.Group();world.add(works)
 // The footbridge across it, on timber piles.
 {
  const wood=M(0x7a6a55,.9,.02),deck=M(0x8d7d66,.92,.02);B(works,deck,33.7,-1.55,-75,5.6,.16,52)
  for(let z=-100;z<=-50;z+=5)for(const k of [-2.6,2.6]){beam(works,wood,[33.7+k,-5,z],[33.7+k,-.4,z],.24,.24)}
  for(const k of [-2.7,2.7])for(const y of [-.95,-.45])B(works,wood,33.7+k,y,-75,.07,.13,52)
 }
 // ---- Fences. red: tall planks with a cap; gray: weathered pickets.
 const red=M(0x7c2f22,.85,.02),redDark=M(0x5b2018,.85,.02),gray=M(0x8f8a80,.92,.02),post=M(0x6f695f,.9,.02)
 const plankFence=(pts,mat,h,{step=.155,gap=.012,rail=post}={})=>{for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/(step*4))),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);for(let k=0;k<n;k++){const u=(k+.5)/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,y=ground(x,z);B(works,mat,x,y+h/2,z,l/n-gap,h*(1+.012*((k*7)%3)),.024).rotation.y=yaw}
  const m=Math.max(1,Math.round(l/2.4));for(let k=0;k<=m;k++){const x=a[0]+(b[0]-a[0])*k/m,z=a[1]+(b[1]-a[1])*k/m;beam(works,rail,[x,ground(x,z)-.1,z],[x,ground(x,z)+h+.06,z],.1,.1)}
  for(const y of [.35,h-.3])beam(works,rail,[a[0],ground(...a)+y,a[1]],[b[0],ground(...b)+y,b[1]],.09,.045)}}
 // Inside the first turn, round the lawn; the plaza's edge toward the ride.
 plankFence([[21,-6.3],[29,-7.6],[33,-12],[31.6,-18],[26,-20.6]],gray,1.25)
 plankFence([[42,-.5],[60,.4],[80,2.2],[100,4]],red,1.9,{rail:redDark});plankFence([[41.2,7],[42,-.5]],red,1.9,{rail:redDark});plankFence([[37.6,14.4],[33,15.4],[21,14.2]],red,1.9,{rail:redDark})
 plankFence([[-37.5,8.2],[-37.5,18],[-13,18.8],[0,20.5]],gray,1.25)
 // ---- The arch over the entrance: rust-red posts, two curved chords with
 // pickets and the name in riveted black letters and flames.
 {
  const g=new T.Group(),{x,z,wide,turn}=arch,y=ground(x,z);g.position.set(x,y,z);g.rotation.y=turn;works.add(g);g.userData.keep=true
  const rust=M(0x5a2a20,.7,.1),h=u=>3.7+1.05*(1-(2*u-1)**2),at=(u,k)=>V((u-.5)*wide,h(u)+k,0)
  for(const k of [-1,1]){beam(g,M(0x7d4430,.85,.02),[k*(wide/2+.1),-.2,0],[k*(wide/2+.1),5,0],.36,.36,{round:true});const cap=new T.Mesh(new T.SphereGeometry(.18,16,10,0,2*pi,0,pi/2),M(0x7d4430,.85,.02));cap.position.set(k*(wide/2+.1),5,0);cap.scale.y=1.4;g.add(cap)}
  const n=26;for(const k of [0,.82])for(let i=0;i<n;i++)beam(g,rust,at(i/n,k),at((i+1)/n,k),.09,.12)
  for(let i=1;i<44;i++)beam(g,rust,at(i/44,0),at(i/44,.82),.028,.028)
  const t=canvasTex(1024,560,(c,w,hh)=>{
   c.clearRect(0,0,w,hh);let s=5;const r=()=>(s=s*16807%2147483647)/2147483647
   const flame=(grow,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(20,430);for(let i=0;i<=15;i++){const x=30+i*64,top=150-(i%2?95:20)-60*Math.sin(i/15*pi)*(i%3?1:.6);c.quadraticCurveTo(x-34,top+110,x-8,top-grow);c.quadraticCurveTo(x+18,top+90,x+30,210)}c.lineTo(1004,430);c.quadraticCurveTo(512,470+grow,20,430);c.fill()}
   s=5;flame(12,'#1c0d08');flame(0,'#d6281a');c.save();c.translate(20,44);c.scale(.96,.9);flame(-10,'#f07a1c');c.translate(24,44);c.scale(.95,.88);flame(-18,'#f9c43a');c.restore()
   c.textAlign='center';c.textBaseline='alphabetic';c.lineJoin='round'
   const word=(t,x,y,size,sx)=>{c.save();c.translate(x,y);c.scale(sx,1);c.font=`900 ${size}px "Rockwell Extra Bold","Rockwell","Georgia",serif`;c.lineWidth=34;c.strokeStyle='#f1851f';c.strokeText(t,0,0);c.lineWidth=20;c.strokeStyle='#160d0b';c.strokeText(t,0,0);c.fillStyle='#20262b';c.fillText(t,0,0);c.restore()}
   word('EL',205,392,190,.98);word('TORO',640,392,250,.92)
   c.fillStyle='#8f9ba1';for(let i=0;i<46;i++){const x=110+((i*89)%820),y=255+((i*53)%120);c.beginPath();c.arc(x,y,5.5,0,7);c.fill()}
  })
  const m=new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.5,side:T.DoubleSide}),o=new T.Mesh(new T.PlaneGeometry(3.9,2.13),m);o.position.set(0,h(.5)+.62,.1);o.castShadow=true;g.add(o)
  const back=o.clone();back.rotation.y=pi;back.position.z=-.1;g.add(back)
 }
 // The safety sign on the red fence, just inside the arch.
 {
  const t=canvasTex(620,900,(g,w,h)=>{g.fillStyle='#ecebe6';g.fillRect(0,0,w,h);g.fillStyle='#c5202e';g.fillRect(8,8,w-16,118);g.fillStyle='#fff';g.textAlign='center';g.font='bold 30px Arial';['ATTENTION ALL GUESTS','READ IMPORTANT SAFETY INFORMATION','AND FOLLOW INSTRUCTIONS OF ATTENDANTS'].forEach((q,i)=>{g.font=`bold ${i?24:30}px Arial`;g.fillText(q,w/2,46+i*30)})
   g.fillStyle='#45c463';g.fillRect(130,150,86,68);g.fillStyle='#fff';g.font='bold 26px Arial';g.fillText('48"',160,182);g.fillRect(190,166,9,38);g.fillStyle='#222';g.font='bold 18px Arial';g.fillText('RIDE DESCRIPTION: High Thrill',400,170);g.font='15px Arial';g.fillText('A high speed ride with sudden acceleration,',405,192);g.fillText('steep drops and sudden stops.',405,212);g.fillText('Riders must be at least 48" tall to ride.',w/2,246)
   g.strokeStyle='#c5202e';g.lineWidth=5;g.strokeRect(46,262,w-92,210);g.font='bold 27px Arial';g.fillText('El Toro',w/2,294);g.font='15px Arial';g.fillText('Do not ride if you have any of the following conditions:',w/2,316);for(let i=0;i<6;i++){g.beginPath();g.arc(92+i*87,362,31,0,7);g.stroke();g.fillRect(84+i*87,344,16,38);g.beginPath();g.moveTo(70+i*87,340);g.lineTo(114+i*87,384);g.stroke()}
   g.fillStyle='#c5202e';g.fillRect(48,408,w-96,62);g.fillStyle='#fff';g.fillText('For your safety, you should be in good health to ride.',w/2,432);g.fillText('If you suspect your health could be at risk, DO NOT RIDE!',w/2,454)
   g.fillStyle='#222';g.font='bold 18px Arial';g.fillText('No alcoholic beverages can be consumed in queue lines.',w/2,504);g.textAlign='left';g.font='bold 22px Arial';g.fillText('RIDE RULES',60,540);g.font='14.5px Arial';['All passenger restraints including lap bars and seat belts must be','positioned and fastened properly to allow guest to ride. Guests of','certain body proportions may not be able to ride.','Loose articles of any kind (glasses, cell phones, hats, wallets, keys)','are not permitted on this ride.','Camera and video equipment are not permitted on the ride.','Smoking is not permitted in the queue line or on the ride.','Stay seated, face forward, keep head, hands, arms, legs and','feet inside the ride at all times.','Riders must have upper body control and be able to sit upright.'].forEach((q,i)=>{if(![1,2,4,8].includes(i)){g.fillStyle='#c5202e';g.fillRect(62,563+i*27,7,7);g.fillStyle='#222'}g.fillText(q,82,572+i*27)});g.fillStyle='#1c5fa8';g.fillRect(60,838,34,34);g.fillStyle='#222';g.fillText('Entrance located at ambulatory ramp.',108,860)})
  const o=new T.Mesh(new T.PlaneGeometry(1.05,1.52),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(35.2,ground(35.2,14.9)+1.24,14.82);o.rotation.y=pi-.21;works.add(o);o.userData.keep=true
 }
 // ---- The queue: steel rails between the runs, a gray railing on to the arch.
 {
  const {near,far,top,width,runs}=yard,rail=pts=>railing(works,pts.map(([x,z])=>[x,ground(x,z)+.02,z]),{h:1.02,mid:[.5]})
  for(let i=0;i<=runs;i++){const z=top-width/2+i*width;rail([[(i===0||i===runs||i%2)?near+.55:near-1.1,z],[(i===0||i===runs||!(i%2))?far-.55:far+1.1,z]])}
  rail([[near+.55,top+.55],[near+.55,top+(runs-1.6)*width]]);rail([[far-.55,top-width/2],[far-.55,top+(runs-.5)*width]])
  const q=[];for(let d=queuePath.total-1.5;d>queuePath.total-46;d-=5)q.push(queuePath.at(d));for(const k of [-1,1])rail(q.map(p=>[p.x+Math.cos(p.heading)*k*.95,p.z-Math.sin(p.heading)*k*.95]))
 }
 // ---- The plaza: sails, parasols and a red tent, lamps and planters.
 const lamps=new T.MeshStandardMaterial({color:0xe8dcb8,roughness:.5,emissive:0xffd9a0,emissiveIntensity:0})
 {
  const cloth=c=>new T.MeshStandardMaterial({color:c,roughness:.85,side:T.DoubleSide,emissive:c,emissiveIntensity:.12}),pole=M(0x4a3428,.7,.1),cols=[0xe6ac1e,0x2a7fb8,0xc8301f,0xe6ac1e]
  for(const [i,[x,z,w]] of [[50,8.5,7],[59,12,7],[69,15,7],[79,11,7],[89,17,7]].entries()){const y=ground(x,z)+3.6,n=10,pos=[],ix=[],c=[[-w/2,.7,-w/2],[w/2,0,-w/2],[w/2,.9,w/2],[-w/2,.1,w/2]];for(let a=0;a<=n;a++)for(let b=0;b<=n;b++){const u=a/n,v=b/n,p=k=>(c[0][k]*(1-u)+c[1][k]*u)*(1-v)+(c[3][k]*(1-u)+c[2][k]*u)*v;pos.push(x+p(0)*(1-.16*Math.sin(v*pi)),y+p(1)-.55*Math.sin(u*pi)*Math.sin(v*pi),z+p(2)*(1-.16*Math.sin(u*pi)));if(a<n&&b<n){const o=a*(n+1)+b;ix.push(o,o+1,o+n+1,o+1,o+n+2,o+n+1)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const o=new T.Mesh(g,cloth(cols[i%4]));o.castShadow=o.receiveShadow=true;o.userData.keep=true;works.add(o);for(const q of c)beam(works,pole,[x+q[0]*1.05,ground(x+q[0],z+q[2]),z+q[2]*1.05],[x+q[0]*1.02,y+q[1]+.15,z+q[2]*1.02],.16,.16,{round:true})}
  const cone=new T.ConeGeometry(1.35,.6,8,1,true),reds=[cloth(0xb8221c),cloth(0xe0b21c)]
  for(let i=0;i<14;i++){const x=52+(i%7)*7.2+(i%3),z=21+(i>6?8:0)+(i%2)*2.6;if(nearTrack(x,z)<5)continue;const y=ground(x,z),o=new T.Mesh(cone,reds[i%2]);o.position.set(x,y+2.5,z);o.castShadow=true;works.add(o);beam(works,pole,[x,y,z],[x,y+2.7,z],.05,.05);B(works,M(0x6d5a45,.85,.02),x,y+.74,z,1.1,.05,1.1);for(const k of [-1,1])B(works,M(0x6d5a45,.85,.02),x+k*.85,y+.44,z,.3,.05,1.1)}
  {const x=45,z=-4,y=ground(x,z),o=new T.Mesh(new T.CylinderGeometry(.05,2.9,1.15,24,1,true),reds[0]);o.position.set(x,y+3,z);o.castShadow=true;works.add(o);const v=new T.Mesh(new T.CylinderGeometry(2.9,2.9,.35,24,1,true),reds[0]);v.position.set(x,y+2.26,z);works.add(v);for(let i=0;i<6;i++){const a=i/6*2*pi;beam(works,pole,[x+Math.cos(a)*2.8,y,z+Math.sin(a)*2.8],[x+Math.cos(a)*2.8,y+2.3,z+Math.sin(a)*2.8],.08,.08)}}
  for(const [x,z] of [[44,16],[62,5],[82,24],[100,10],[30,-34],[60,-34],[88,-15]]){const y=ground(x,z);beam(works,M(0x2a2624,.6,.3),[x,y,z],[x,y+4.6,z],.12,.12,{round:true});for(const k of [-.45,.45]){beam(works,M(0x2a2624,.6,.3),[x,y+4.2,z],[x+k,y+4.35,z],.05,.05);B(works,lamps,x+k,y+4.55,z,.24,.36,.24)}}
 }
 // The road's far edge: a wood guard rail along the bend beside the last turn.
 for(let i=0;i<9;i++){const x=22+i*4.4,z=18+i*2.1;if(nearTrack(x,z)>3){const y=ground(x,z);beam(works,post,[x,y-.1,z],[x,y+.75,z],.18,.18);if(i<8)beam(works,post,[x,y+.6,z],[x+4.4,ground(x+4.4,z+2.1)+.6,z+2.1],.08,.24)}}
 // ---- Buildings around.
 const looks={shop:[0xb8a17c,0xa8552a],red:[0xb99f78,0x8a3b26],tan:[0xb4a588,0x6e4a34],grey:[0xa9a69c,0x77787a],fort:[0xb7a88c,0x6a6358]}
 const roofed=(x,z,w,d,turn,eave,ridge,wall,roof,over=.6)=>{
  const g=new T.Group(),base=Math.min(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>ground(x+(a*w*Math.cos(turn)-b*d*Math.sin(turn))/2,z+(a*w*Math.sin(turn)+b*d*Math.cos(turn))/2))),y0=ground(x,z);g.position.set(x,0,z);g.rotation.y=-turn;world.add(g)
  B(g,wall,0,(base-.4+y0+eave)/2,0,w-2*over,y0+eave-base+.4,d-2*over)
  const long=w>d,a=w/2,b=d/2,k=long?[Math.max(.1,a-b*.9),.05]:[.05,Math.max(.1,b-a*.9)],p=[[-a,-b],[a,-b],[a,b],[-a,b]],q=p.map(([u,v])=>[Math.sign(u)*k[0],Math.sign(v)*k[1]]),pos=[],e=y0+eave,t=y0+ridge
  for(let i=0;i<4;i++){const j=(i+1)%4,Q=[[p[i][0],e,p[i][1]],[p[j][0],e,p[j][1]],[q[j][0],t,q[j][1]],[q[i][0],t,q[i][1]]];for(const n of [2,1,0,3,2,0])pos.push(...Q[n])}
  for(const n of [2,1,0,3,2,0])pos.push(q[n][0],t,q[n][1])
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));m.computeVertexNormals();const o=new T.Mesh(m,roof);o.castShadow=o.receiveShadow=true;g.add(o)
  // Dark doors and windows along the long sides.
  const dark=M(0x2b2723,.6,.05,null),n=Math.max(2,Math.round(Math.max(w,d)/4));for(let i=0;i<n;i++)for(const s of [-1,1]){const u=(i+.5)/n-.5,v=eave<3?.5:.55;if(long)B(g,dark,u*w*.86,y0+eave*.42,s*(b-over+.01),1.3,eave*v,.03,{shadow:false});else B(g,dark,s*(a-over+.01),y0+eave*.42,u*d*.86,.03,eave*v,1.3,{shadow:false})}
 }
 const roofM=new Map(),roofOf=c=>{if(!roofM.has(c)){const m=M(c,.85,.03).clone();m.side=T.DoubleSide;roofM.set(c,m)}return roofM.get(c)}
 for(const [x,z,w,d,a,e,r,k] of buildings)roofed(x,z,w,d,a,e,r,M(looks[k][0],.9,.02),roofOf(looks[k][1]))
 for(const [x,z,r,e,t] of towers)roofed(x,z,2*r+1.6,2*r+1.6,.611,e,t,M(0xb7a88c,.9,.02),roofOf(0x5f4a3a),1)
 // ---- The coasters next door: tubular rails and spine on steel columns.
 {
  const g=new T.Group();world.add(g);const paint={green:[M(0x1f8f5c,.45,.2,null),M(0xc7682a,.55,.15,null)],yellow:[M(0xd8a51f,.45,.2,null),M(0x5d5f66,.55,.2,null)]}
  for(const {color,line} of steel){
   const c=new T.CatmullRomCurve3(line.map(p=>V(...p)),false,'centripetal'),len=c.getLength(),n=Math.round(len/2.4),[a0,b0]=paint[color];let last
   for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n),h=V(-t.z,0,t.x).normalize(),a=p.clone().addScaledVector(h,-.6),b=p.clone().addScaledVector(h,.6),d=p.clone().add(V(0,-.85,0))
    if(last){beam(g,a0,last.a,a,.15,.15,{round:true});beam(g,a0,last.b,b,.15,.15,{round:true});beam(g,a0,last.d,d,.42,.42,{round:true})}last={a,b,d};beam(g,a0,a,d,.09,.09);beam(g,a0,b,d,.09,.09)
    if(i%5===0&&p.y>ground(p.x,p.z)+1.4){const k=p.y>14?[-1,1]:[0];for(const s of k){const w=(p.y-ground(p.x,p.z))*.2*s;const q=p.clone().addScaledVector(h,w);beam(g,b0,d,[q.x,ground(q.x,q.z)-.2,q.z],.45,.45,{round:true})}}
   }
  }
  batch(g)
 }
 // ---- Trees: pines and oaks as the scan has them, woods beyond its edge.
 const flora=foliage(),near=(x,z)=>x>-45&&x<120&&z>-60&&z<70
 trees.forEach(([x,z,h],i)=>{const y=ground(x,z);if((i*7)%5<2||h<6)flora.pine(x,y,z,h,h<9||near(x,z));else flora.tree(x,y,z,h,i%5)})
 {const [x,z]=[27,1.5];flora.pine(x,ground(x,z),z,7.2,true)}
 const scanned=(x,z)=>{const u=x*.77+z*.64,v=-x*.64+z*.77;return u>-172&&u<232&&v>-172&&v<150}
 for(let i=0;i<420;i++){const a=i*2.39996,r=60+Math.sqrt(i/420)*250,x=20+Math.cos(a)*r*1.1,z=-10+Math.sin(a)*r;if(scanned(x,z)||inside(lake.shore,x,z)||nearTrack(x,z)<9)continue;const y=ground(x,z);if(i%3)flora.pine(x,y,z,11+((i*29)%9));else flora.tree(x,y,z,11+((i*29)%7),i%5)}
 for(let i=0;i<150;i++){const t=i/150*pi*2;flora.crown(20+Math.cos(t)*390,6,-10+Math.sin(t)*340,46,17,46,230,15,[.46,.62,.4])}
 const bush=(x,z,r,h=.75,k=0)=>{if(nearTrack(x,z)>2.6)flora.bush(x,ground(x,z)+h*.5,z,r,h*.62,r,[[.7,.9,.4],[.5,.7,.4],[.8,.8,.36]][k%3])}
 for(let i=0;i<16;i++)bush(22+((i*13)%8),-8-((i*7)%9),.7+(i%3)*.2,.8,i%3)
 for(let i=0;i<18;i++)bush(44+i*3.1,2.6+(i%2)*.7,.7,.75,i%3)
 for(let i=0;i<12;i++)bush(2+i*1.9,17.6+(i%2)*.8,.65,.7,i%3)
 const wind=flora.build(world,{tile:50})
 batch(works)
 return {wind,water,ripple,mask,lamps}
}
