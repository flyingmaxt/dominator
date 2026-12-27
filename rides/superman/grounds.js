// What Superman stands in, in three.js: the lawn, mulch beds, walks, service
// road and parking lot painted from above (layout.js), the queue's shelters
// and blue tunnels, picket fences, the wall, the entrance hut, the white tent
// next door, hedge, trees and lamps.
//
// Everything is where the aerial photo and the laser scan have it. How the
// queue's inside, the fences and the hut look is read off the player's videos
// and photos of the ride; the parked cars are only there to fill the lot.
import * as T from 'three'
import {frame,ground,L} from './track.js'
import {land,trees} from './survey.js'
import {supports} from './supports.js'
import * as at from './layout.js'
import {V} from '../../engine/stage.js'
import {prep,bx,cy,extrude} from '../../engine/along.js'
import {grassTexture,pavingTexture} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'

const pi=Math.PI,{sin,cos,hypot,min,max,floor,round,abs}=Math,one=V(1,1,1)
const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2]])}
const nearTrack=(x,z)=>Math.sqrt(plan.reduce((n,p)=>min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export const inside=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
export const lengthOf=pts=>pts.slice(1).reduce((n,p,i)=>n+hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0)
// A line of points moved sideways, mitered at its corners.
export const aside=(pts,d)=>pts.map((p,i)=>{const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],n=(u,v)=>{const l=hypot(v[0]-u[0],v[1]-u[1])||1;return [-(v[1]-u[1])/l,(v[0]-u[0])/l]},m=i?n(a,p):n(p,b),k=i<pts.length-1?n(p,b):m,q=[m[0]+k[0],m[1]+k[1]],l=hypot(...q)||1,c=max(.5,(m[0]*q[0]+m[1]*q[1])/l);return [p[0]+q[0]/l*d/c,p[1]+q[1]/l*d/c]})

export function grounds(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{blueM,blueS,redS,white,concrete,dark,zinc,alu,yellow,gableM}=S
 const works=new T.Group();world.add(works)
 // ---- What covers the ground. Asphalt in red, concrete in green, bare dirt
 // in blue; mulch and paint in a second picture; the rest is grass.
 const X0=-112,Z0=-112,X1=98,Z1=112,px=6,size=[(X1-X0)*px,(Z1-Z0)*px]
 const painter=(g,f=1)=>{const q=(x,z)=>[(x-X0)*px*f,(z-Z0)*px*f];g.lineCap=g.lineJoin='round';return {
  line:(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w*px*f;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...q(x,z)));g.stroke()},
  poly:(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...q(x,z)));g.closePath();g.fill()}}}
 const shelterPad=o=>{const k=1.1,c=cos(o.a),s=sin(o.a);return o.pad?[[o.pad[0],o.pad[2]],[o.pad[1],o.pad[2]],[o.pad[1],o.pad[3]],[o.pad[0],o.pad[3]]]:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const u=a*(o.w/2+k),v=b*(o.d/2+k*.4);return [o.x+u*c-v*s,o.z+u*s+v*c]})}
 const mask=canvasTex(...size,(g,w,h)=>{
  g.fillStyle='#f00';g.fillRect(0,0,w,h);const {line,poly}=painter(g)
  g.filter='blur(1px)';poly([...at.hedge,[X1+40,Z1],[X1+40,Z0],[X0,Z0],[X0,2]].slice(0,at.hedge.length).concat([...at.hedge].reverse().map(([x,z])=>[x-1.6,z+2.2])),'#000');line(at.hedge,'#000',4.6)
  g.filter='blur(5px)';for(const p of at.dirt)poly(p,'#00f')
  g.filter='blur(2px)';poly(at.plot,'#000');line([at.plot[0],...at.plot.slice(1,12)],'rgba(0,0,255,.6)',1.6);for(const p of at.gravel)poly(p,'#a00')
  g.filter='blur(.5px)';poly(at.pad,'#0f0');for(const [p,q] of [[at.queuePath,at.width.queue],[at.exitPath,at.width.exit],...at.sidePaths.map(p=>[p,at.width.side])])line(p,'#0f0',q+.3);for(const o of at.shelters)poly(shelterPad(o),'#0f0')
  // The lot next door and under the tent.
  const {a,u,l,near,far}=at.tent,n=[-u[1],u[0]],e=(k,v)=>[a[0]+u[0]*k+n[0]*v,a[1]+u[1]*k+n[1]*v];poly([e(-20,near-4),e(l+3,near-4),e(l+3,far+30),e(-20,far+30)],'#f00');poly([e(-20,near-1.2),e(l,near-1.2),e(l,far+1),e(-20,far+1)],'#0f0')
 }),mask2=canvasTex(...size,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);const {line,poly}=painter(g);g.filter='blur(.8px)'
  for(const p of at.beds)poly(p,'#f00');line(at.hedge,'#f00',4.2);line(at.hedge.map(([x,z],i)=>i>9?[x-.8,z+.6]:[x,z+1.4]),'#f00',3.4)
  g.globalCompositeOperation='multiply';g.filter='none';for(const p of [at.queuePath,at.exitPath,...at.sidePaths])line(p,'#000',2.2);g.globalCompositeOperation='source-over'
 })
 for(const m of [mask,mask2]){m.colorSpace=T.NoColorSpace;m.flipY=false}
 const speckled=(base,n,f)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++)f(g,w,h)},true)
 const tarTex=speckled('#85837f',14000,(g,w,h)=>{const v=104+rnd()*62|0;g.fillStyle=`rgba(${v},${v-1},${v-4},.5)`;const r=1+rnd()*2.4;g.fillRect(rnd()*w,rnd()*h,r,r*.8)})
 const dirtTex=speckled('#b09b78',14000,(g,w,h)=>{const v=120+rnd()*80|0;g.fillStyle=`rgba(${v+14},${v*.9|0},${v*.68|0},.5)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*2)})
 const barkTex=speckled('#6b3123',9000,(g,w,h)=>{const v=rnd();g.save();g.translate(rnd()*w,rnd()*h);g.rotate(rnd()*7);g.fillStyle=`rgba(${84+v*92|0},${34+v*42|0},${24+v*28|0},.85)`;g.fillRect(0,0,5+rnd()*16,2+rnd()*4);g.restore()})
 const paveTex=pavingTexture('#cfc9ba'),grassTex=grassTexture();for(const t of [paveTex,grassTex])t.wrapS=t.wrapT=T.RepeatWrapping
 const cover=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.5})
 cover.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uMask:{value:mask},uMask2:{value:mask2},uTar:{value:tarTex},uDirt:{value:dirtTex},uPave:{value:paveTex},uGrass:{value:grassTex},uBark:{value:barkTex}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;uniform sampler2D uMask,uMask2,uTar,uDirt,uPave,uGrass,uBark;').replace('#include <map_fragment>',`
  {vec2 at=vAt.xz,m=(at-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1-X0).toFixed(1)},${(Z1-Z0).toFixed(1)});
  vec3 tar=texture2D(uTar,at/3.4).rgb*.9,dirt=texture2D(uDirt,at/2.6).rgb,pave=texture2D(uPave,at/3.).rgb,grass=texture2D(uGrass,at/2.6).rgb*vec3(.98,.93,.66),bark=texture2D(uBark,at/1.3).rgb;
  float big=texture2D(uGrass,at/61.).g,mid=texture2D(uDirt,at/23.).r;grass*=.74+.62*big;tar*=.78+.34*mid;dirt*=.72+.45*mid;
  bool on=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)));vec3 k=on?texture2D(uMask,m).rgb:(at.y<-60.&&at.y>-230.||at.x>95.&&at.x<230.&&at.y<150.&&at.y>-230.?vec3(1.,0.,0.):vec3(0.,0.,.4)),q=on?texture2D(uMask2,m).rgb:vec3(0.);
  float n=texture2D(uDirt,at/7.).r-.66;k.b=smoothstep(.3,.75,k.b+n*.9);k.r=smoothstep(.35,.65,k.r+n*.3);k.g=smoothstep(.35,.65,k.g);
  grass=mix(grass,dirt*vec3(.86,.84,.7),smoothstep(.06,.2,n)*.3);
  vec3 c=mix(grass,tar,k.r);c=mix(c,dirt,k.b);c=mix(c,bark,smoothstep(.4,.6,q.r));c=mix(c,pave,k.g);diffuseColor.rgb*=c;}`)
 }
 cover.customProgramCacheKey=()=>'superman-ground'
 {
  // The measured ground, 3 m squares; flat beyond it.
  const nx=land.nx,nz=land.nz,pos=[],idx=[],x1=land.x0+(nx-1)*land.step,z1=land.z0+(nz-1)*land.step
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=land.x0+i*land.step,z=land.z0+j*land.step,e=min(1,min(i,j,nx-1-i,nz-1-j)/5);pos.push(x,ground(x,z)*e-.02,z)}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;idx.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,cover);o.receiveShadow=true;world.add(o)
  const F=1600;for(const [a,b,c,d] of [[-F,-F,F,land.z0],[-F,z1,F,F],[-F,land.z0,land.x0,z1],[x1,land.z0,F,z1]]){const o=new T.Mesh(new T.PlaneGeometry(c-a,d-b).rotateX(-pi/2),cover);o.position.set((a+c)/2,-.02,(b+d)/2);o.receiveShadow=true;world.add(o)}
 }
 function many(geometry,mat,list,{parent=world,shadow=true,tile=45,colors}={}){
  const tiles=new Map();list.forEach((m,i)=>{const k=floor(m.elements[12]/tile)+','+floor(m.elements[14]/tile);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(i)})
  for(const l of tiles.values()){const o=new T.InstancedMesh(geometry,mat,l.length);o.castShadow=shadow;o.receiveShadow=true;l.forEach((k,i)=>{o.setMatrixAt(i,list[k]);if(colors)o.setColorAt(i,colors[k])});o.computeBoundingSphere();o.userData.keep=true;parent.add(o)}
 }
 const put=(x,y,z,yaw=0,s=one)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw),s)
 // ---- The parking lot: stalls in rows, lamps, cars.
 {
  const d=[.19,-.98],r=[.98,.19],lines=[],spots=[],lot=(x,z)=>{for(let i=1;i<at.curb.length;i++){const [a,b]=at.curb[i-1],[c,e]=at.curb[i];const t=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));if(hypot(a+(c-a)*t-x,b+(e-b)*t-z)<7)return false}return !inside([...at.curb,[140,260],[-300,260],[-300,-10]],x,z)}
  for(let i=-9;i<=13;i++)for(let j=0;j<64;j++){const x=-20+r[0]*i*19.2+d[0]*(j*2.75-10),z=-30+r[1]*i*19.2+d[1]*(j*2.75-10);if(!lot(x,z)||x>150||x<-190)continue
   lines.push(put(x,ground(x,z)+.012,z,-Math.atan2(r[1],r[0])));for(const k of [-1,1])if(i<-1||rnd()<.35+.4*(j>20))if(rnd()<.86)spots.push([x+r[0]*k*2.8+d[0]*1.37,z+r[1]*k*2.8+d[1]*1.37,k])}
  const paint=new T.MeshStandardMaterial({color:0xdedcd4,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2});many(new T.PlaneGeometry(11,.11).rotateX(-pi/2),paint,lines,{shadow:false,tile:90})
  const side=[[-2.2,.3],[-2.24,.62],[-2.12,.86],[-1.3,.94],[-.78,1.38],[.62,1.43],[1.32,1.02],[2.05,.92],[2.24,.7],[2.26,.32]],g=[];
  {const b=extrude(side.map(([x,y])=>[x,y]),1.74);b.translate(0,0,-.87);g.push(b);for(const x of [-1.38,1.4])for(const z of [-.78,.78])g.push(cy(.32,.2,'z',x,.32,z,12))}
  const win=[extrude([[-1.16,.95],[-.74,1.33],[-.02,1.36],[-.02,.95]],1.76).translate(0,0,-.88),extrude([[.04,.95],[.04,1.36],[.58,1.38],[1.16,1.0]],1.76).translate(0,0,-.88),bx(.02,.5,1.5,-1.05,1.13,0).rotateZ(-.0)]
  const C=[0xf2f2f0,0x1c1d20,0x8d9296,0x5c6166,0xb8bcbf,0x7a1d1f,0x23395e,0x2f3336,0xd8d4c8,0x3c5a48].map(c=>new T.Color(c)),m=spots.map(([x,z,k])=>put(x,ground(x,z),z,-Math.atan2(r[1],r[0])+(rnd()<.5?0:pi),V(1+rnd()*.12,1+rnd()*.24,1))),col=spots.map(()=>C[floor(rnd()*rnd()*1.6*C.length)%C.length])
  many(prep(g),M(0xffffff,.32,.35,null),m,{colors:col,tile:70});many(prep(win),M(0x14181c,.12,.2,null),m,{shadow:false,tile:70})
  for(const [x,z] of [[-80,-33],[2.4,-88],[-3.6,-61],[72,-64],[68,-70],[-54,-72],[88,-14]]){const y=ground(x,z);beam(works,M(0x8d9194,.5,.5,null),[x,y,z],[x,y+17,z],.26,.26,{round:true});B(works,concrete,x,y+.4,z,.8,.9,.8);for(let k=0;k<6;k++)B(works,dark,x+cos(k*pi/3)*1.1,y+17,z+sin(k*pi/3)*1.1,.55,.3,.55)}
  // Curb with bollards along the drive.
  for(let i=1;i<at.curb.length;i++){const [a,b]=[at.curb[i-1],at.curb[i]];beam(works,concrete,[a[0],.02,a[1]],[b[0],.02,b[1]],.2,.26)}
 }
 // ---- Paths: blue picket fences either side.
 const picket=new T.MeshStandardMaterial({map:canvasTex(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#1f4f9f';for(let i=0;i<8;i++)g.fillRect(i*32+10,0,11,h);g.fillStyle='#2a63bb';for(let i=0;i<8;i++)g.fillRect(i*32+10,0,4,h);g.fillStyle='#1a438a';g.fillRect(0,10,w,13);g.fillRect(0,h-20,w,13)},true),transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.5,metalness:.2})
 const fence=(pts,{h=1.12,gap=()=>false}={})=>{
  const pos=[],uv=[],idx=[],posts=[];let n=0,run=0
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=hypot(b[0]-a[0],b[1]-a[1]),k=max(1,round(l/2.2));for(let j=0;j<k;j++){const p=[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],q=[a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k];if(gap(...p)||gap(...q)||gap((p[0]+q[0])/2,(p[1]+q[1])/2))continue
   const y=ground(...p),w=ground(...q),u=run/1,v=(run+l/k)/1;for(const [r,yy,uu,vv] of [[p,y+.06,u,0],[q,w+.06,v,0],[q,w+h,v,1],[p,y+h,u,1]]){pos.push(r[0],yy,r[1]);uv.push(uu,vv)}idx.push(n,n+1,n+2,n,n+2,n+3);n+=4;run+=l/k;posts.push(put(p[0],y,p[1]),put(q[0],w,q[1]))}}
  if(!n)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,picket);o.castShadow=true;o.receiveShadow=true;works.add(o)
  many(prep([bx(.065,h+.06,.065,0,(h+.06)/2,0),cy(.045,.05,'y',0,h+.08,0,8)]),blueS,posts,{tile:60})
 }
 const near=(pts,x,z)=>{let d=1e9;for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,e]=pts[i],t=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));d=min(d,hypot(a+(c-a)*t-x,b+(e-b)*t-z))}return d}
 const ways=[[at.queuePath,at.width.queue],[at.exitPath,at.width.exit],...at.sidePaths.map(p=>[p,at.width.side])]
 const roofed=(x,z)=>at.tunnels.some(t=>{const u=(x-t.x)*cos(t.a)+(z-t.z)*sin(t.a),v=-(x-t.x)*sin(t.a)+(z-t.z)*cos(t.a);return abs(u)<t.l/2&&abs(v)<1.55})
 const padded=at.shelters.map(shelterPad)
 for(const [p,w] of ways)for(const k of [-1,1])fence(aside(p,k*(w/2+.12)),{gap:(x,z)=>ways.some(([q,v])=>q!==p&&near(q,x,z)<v/2)||roofed(x,z)||padded.some(f=>inside(f,x,z))||inside(at.pad,x,z)||near([at.wall[0],at.wall[1]],x,z)<.5})
 // ---- The blue tunnels: corrugated half pipes on posts.
 {
  const wave=new T.MeshStandardMaterial({map:canvasTex(128,64,(g,w,h)=>{g.fillStyle='#2673bb';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){const q=g.createLinearGradient(i*16,0,i*16+16,0);q.addColorStop(0,'rgba(10,40,90,.55)');q.addColorStop(.5,'rgba(130,190,240,.5)');q.addColorStop(1,'rgba(10,40,90,.55)');g.fillStyle=q;g.fillRect(i*16,0,16,h)}},true),roughness:.4,metalness:.25,side:T.DoubleSide})
  for(const t of at.tunnels){const g=new T.Group(),y=ground(t.x,t.z);g.position.set(t.x,y,t.z);g.rotation.y=-t.a;works.add(g);const n=18,pos=[],uv=[],idx=[],R=1.55,up=2.42
   for(let i=0;i<=n;i++){const a=pi*i/n;for(const k of [0,1]){pos.push((k-.5)*t.l,up+sin(a)*R,-cos(a)*R);uv.push(k*t.l/1.2,a*R/1.2)}}for(let i=0;i<n;i++){const o=i*2;idx.push(o,o+2,o+1,o+1,o+2,o+3)}
   const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(uv,2));q.setIndex(idx);q.computeVertexNormals();const o=new T.Mesh(q,wave);o.castShadow=o.receiveShadow=true;g.add(o)
   for(let i=0;i<=4;i++){const x=(i/4-.5)*(t.l-.3);for(const k of [-1,1])B(g,redS,x,up/2,k*R,.1,up,.1);const rib=new T.Mesh(new T.TorusGeometry(R-.05,.035,6,40,pi).rotateY(pi/2),redS);rib.position.set(x,up,0);g.add(rib)}
   for(const k of [-1,1])for(const h of [.45,.95,up])B(g,h===up?redS:blueS,0,h,k*R,t.l,.06,.06)
  }
 }
 // ---- The shelters: two flat slopes of blue steel on posts, rows of rails.
 for(const [i,o] of at.shelters.entries()){
  const g=new T.Group(),y=ground(o.x,o.z);g.position.set(o.x,y,o.z);g.rotation.y=-o.a;works.add(g);const {w,d,lo,hi}=o
  const roof=new T.MeshStandardMaterial({map:canvasTex(256,64,(c,W,H)=>{c.fillStyle='#4f87a6';c.fillRect(0,0,W,H);for(let i=0;i<8;i++){c.fillStyle='rgba(20,50,74,.6)';c.fillRect(i*32,0,3,H);c.fillStyle='rgba(180,214,232,.5)';c.fillRect(i*32+4,0,3,H)}},true),roughness:.45,metalness:.3,side:T.DoubleSide})
  for(const k of [-1,1]){const l=hypot(d/2,hi-lo),q=new T.Mesh(new T.BoxGeometry(w,.09,l+.1),roof);const uv=q.geometry.attributes.uv,n=q.geometry.attributes.normal;for(let j=0;j<uv.count;j++)if(abs(n.getY(j))>.5)uv.setXY(j,uv.getX(j)*w/2.4,uv.getY(j)*l/2.4);q.position.set(0,(lo+hi)/2+.03,k*d/4);q.rotation.x=Math.atan2(k*(hi-lo),d/2);q.castShadow=q.receiveShadow=true;g.add(q)}
  for(const x of [-w/2+.3,0,w/2-.3]){for(const z of [-d/2+.3,0,d/2-.3])B(g,blueM,x,(z?lo:hi)/2,z,.2,z?lo:hi,.2);for(const k of [-1,1])beam(g,blueM,[x,lo-.12,k*(d/2-.1)],[x,hi-.12,0],.16,.24)}
  for(let z=-d/2;z<=d/2+.01;z+=d/6)B(g,blueS,0,hi-(hi-lo)*abs(z)/(d/2)-.12,z,w,.12,.1)
  // The line goes to and fro across the pad.
  const runs=i?7:8,a=w/2-.2+(i?0:.6),step=(d-1)/runs;for(let r=0;r<=runs;r++){const z=-d/2+.5+r*step,open=r===0||r===runs?0:r%2?1:-1;for(const h of [.42,.72,1.06])B(g,zinc,open*.6,h,z,2*a-1.2*abs(open),.045,.045);for(let x=-a+(open>0?1.2:0);x<=a-(open<0?1.2:0)+.01;x+=(2*a-1.2*abs(open))/6)B(g,zinc,x,.53,z,.05,1.06,.05)}
  for(const x of [-w/4,w/4])for(const z of [-d/4,d/4]){const f=new T.Group();f.position.set(x,lo-.12,z);g.add(f);B(f,white,0,0,0,1.2,.06,.14)}
 }
 // ---- The wall, the hut at the entrance, the tent.
 {
  const [a,b]=at.wall,l=hypot(b[0]-a[0],b[1]-a[1]),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),m=new T.MeshStandardMaterial({map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8b6f55';g.fillRect(0,0,w,h);for(let i=0;i<16;i++){const v=118+rnd()*26|0;g.fillStyle=`rgb(${v+14},${v-8},${v-34})`;g.fillRect(i*16+1,0,14,h)}for(let i=0;i<500;i++){g.fillStyle=`rgba(50,34,24,${rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,10+rnd()*50)}},true),roughness:.9})
  const o=new T.Mesh(new T.BoxGeometry(l,2.62,.1),m),uv=o.geometry.attributes.uv,n=o.geometry.attributes.normal;for(let i=0;i<uv.count;i++)if(abs(n.getZ(i))>.5)uv.setXY(i,uv.getX(i)*l/2.4,uv.getY(i));o.position.set((a[0]+b[0])/2,1.42,(a[1]+b[1])/2);o.rotation.y=yaw;o.castShadow=o.receiveShadow=true;works.add(o)
  const t=new T.Mesh(new T.BoxGeometry(l,.07,.18),white);t.position.set(o.position.x,2.75,o.position.z);t.rotation.y=yaw;works.add(t)
 }
 {
  const {x,z,a,w,d,h}=at.hut,g=new T.Group();g.position.set(x,ground(x,z),z);g.rotation.y=-a;works.add(g)
  const blue=M(0x1c4fa3,.55,.05),red=M(0xc3202b,.5,.05);B(g,blue,0,h/2-.2,0,w-.7,h-.5,d-.7);B(g,red,0,.45,0,w-.64,.9,d-.64);B(g,white,0,h-.1,0,w,.24,d);B(g,red,0,h-.32,0,w-.2,.2,d-.2);for(const k of [-1,1]){B(g,M(0x1a2430,.15,.3,null),k*1.1,1.65,-d/2+.33,1.5,1,.03);B(g,white,k*1.1,1.65,-d/2+.345,1.62,1.12,.02)}
  const sign=canvasTex(1024,320,(c,W,H)=>{c.fillStyle='#12397f';c.fillRect(0,0,W,H);c.strokeStyle='#f2c21c';c.lineWidth=14;c.strokeRect(10,10,W-20,H-20);c.textAlign='center';c.fillStyle='#d81f2a';c.strokeStyle='#f6d544';c.lineWidth=10;c.font='italic 900 150px Arial';c.strokeText('SUPERMAN',W/2,160);c.fillText('SUPERMAN',W/2,160);c.fillStyle='#fff';c.font='italic 800 74px Arial';c.fillText('ULTIMATE FLIGHT',W/2,262)})
  const s=new T.Mesh(new T.BoxGeometry(4.6,1.44,.1),[blue,blue,blue,blue,new T.MeshStandardMaterial({map:sign,roughness:.5}),new T.MeshStandardMaterial({map:sign,roughness:.5})]);s.position.set(0,h+.85,-d/2+.5);g.add(s);for(const k of [-1.8,1.8])B(g,zinc,k,h+.4,-d/2+.58,.08,.8,.08)
 }
 {
  const {a,u,l,near,far,ridge,top,eave}=at.tent,n=[-u[1],u[0]],pos=[],uv=[],idx=[],NU=64,NV=24,cloth=new T.MeshStandardMaterial({color:0xf3f4f4,roughness:.62,side:T.DoubleSide,emissive:0xaab4c0,emissiveIntensity:.12})
  // Seven bays: the edge is drawn in between the poles, the far end is a hip.
  for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){const t=i/NU,v=j/NV,bay=abs(sin(t*7*pi)),end=1-max(0,(t-.86)/.14)**2*.62,e0=near+1.4*bay,e1=far-1.1*bay,b=(e0+(e1-e0)*v-ridge)*end+ridge,k=b<ridge?(ridge-b)/(ridge-near):(b-ridge)/(far-ridge),y=eave+(top-eave)*(1-k**1.55)*(.35+.65*end)-.25*bay*k,s=t*l*(1+.04*(1-abs(2*v-1))*(t>.9?1:0));pos.push(a[0]+u[0]*s+n[0]*b,y,a[1]+u[1]*s+n[1]*b);uv.push(t*8,v*4)}
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const o=i*(NV+1)+j;idx.push(o,o+1,o+NV+1,o+1,o+NV+2,o+NV+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,cloth);o.castShadow=o.receiveShadow=true;world.add(o)
  for(let i=0;i<=7;i++)for(const b of [near,far]){const s=i/7*l*(i===7?.94:1),x=a[0]+u[0]*s+n[0]*b*.98,z=a[1]+u[1]*s+n[1]*b*.98;beam(works,white,[x,0,z],[x,eave,z],.16,.16,{round:true})}
 }
 // ---- Lamps on the lawn: red posts, a gooseneck and a shade.
 many(prep([cy(.055,3.6,'y',0,1.8,0,10),cy(.09,.3,'y',0,.15,0,10),cy(.03,.5,'x',.22,3.62,0,8),cy(.02,.18,'y',.46,3.52,0,8)]),redS,at.lamps.map(([x,z],i)=>put(x,ground(x,z),z,i*1.3)))
 {const shade=new T.LatheGeometry([[.03,.12],[.1,.1],[.24,-.06],[.25,-.08]].map(p=>new T.Vector2(...p)),18).translate(.46,3.36,0);many(shade,new T.MeshStandardMaterial({color:0xc4202a,roughness:.4,side:T.DoubleSide}),at.lamps.map(([x,z],i)=>put(x,ground(x,z),z,i*1.3)),{shadow:false})}
 // A white container behind the hedge, a rusty culvert by the turn.
 B(works,white,...[at.crew.box[0],1.25,at.crew.box[1]],3.6,2.4,2.1);
 // ---- Green: the hedge along the drive, trees where the scan has them, the
 // woods all round.
 const flora=foliage(),keep=(x,z,r)=>nearTrack(x,z)>r&&!supports.some(q=>q.legs.some(l=>hypot(l[3]-x,l[4]-z)<r))
 for(let i=1;i<at.hedge.length;i++){const [a,b]=[at.hedge[i-1],at.hedge[i]],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/1.25)),thin=i>10;for(let k=0;k<n;k++){if(thin&&rnd()<.62)continue;const x=a[0]+(b[0]-a[0])*k/n+(rnd()-.5)*.5,z=a[1]+(b[1]-a[1])*k/n+(rnd()-.5)*.5,h=1.5+rnd()*.7;flora.bush(x,ground(x,z)+h*.46,z,.66,h*.54,.66,[.44,.62,.4])}}
 for(const [x,z,h] of [[-26,-31,7],[-2.6,-30.4,6.5],[9.4,-28,6],[21.4,-24.4,6.4],[34,-19,6],[43,-12.6,6],[52.6,-3,5.6],[70,14,5.4],[80,24,6],[81,38,6],[76.6,70,6],[70,96,5.6],[8.6,-17,2.6],[23.4,-6,3]])flora.tree(x,ground(x,z),z,h,(x*3|0)&3)
 for(const [x,z,h] of [[-88,57,4.5],[-83.6,58.4,4],[-61,61.5,2.6],[-52,71.5,3.4],[-40.4,80.6,3],[3,71.4,3],[-2.6,78.8,3.4],[-41.4,46.6,2.4],[12.6,20.4,2.4]])flora.pine(x,ground(x,z),z,h,true)
 // Behind the wall and round the tent's end, where the scan saw them.
 for(const [x,z,h] of [[-50,86,8],[-47,90,9],[-52,96,10],[-44,95,8],[-58,101,8],[-41,90,7],[-72,100,9],[-84,99,7],[-96,82,7]])flora.tree(x,ground(x,z),z,h,(x*7|0)&3)
 trees.forEach(([x,z,h],i)=>{if(x<-112||z>112||z<-112)if(keep(x,z,3))(i%3?flora.pine(x,ground(x,z),z,h*.9):flora.tree(x,ground(x,z),z,h*.8,i%5))})
 for(let i=0;i<150;i++){const t=i/150*pi*2,r=250+((i*37)%5)*16,x=-10+cos(t)*r,z=sin(t)*r*.94;flora.crown(x,7,z,20,15,20,120,8,[.42+.12*((i*7)%3),.62,.4])}
 for(let i=0;i<26;i++){const t=.35*pi+i/26*pi*.9,x=-30+cos(t)*150,z=20+sin(t)*132;(i%2?flora.pine(x,0,z,15+((i*5)%6)):flora.tree(x,0,z,12+((i*3)%5),i%5))}
 const wind=flora.build(world,{tile:60});batch(works)
 return {works,fence,put,many,near,inside,wind}
}
