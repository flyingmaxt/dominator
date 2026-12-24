// What Jersey Devil Coaster stands in, in three.js: gravel road, dirt, beds and
// plaza painted from above (scene.js), the river and the woods to the horizon,
// the maintenance building behind the transfer table, the timber pavilions the
// line winds through, fences, the entrance with its sign and the red devil on
// its rock (statue.js), and Nitro in the distance.
import * as T from 'three'
import {makeBayDoors} from './baydoors.js'
import {frame,L,table,bay} from './track.js'
import {supports} from './supports.js'
import * as land from './scene.js'
import {turns} from './queue.js'
import {makeStatue} from './statue.js'
import {V} from '../../engine/stage.js'
import {prep,bx,cy,extrude} from '../../engine/along.js'
import {grassTexture,pavingTexture} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'

const pi=Math.PI,{sin,cos,hypot,min,max,floor,round}=Math
const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2],p[1]])}
export const nearTrack=(x,z)=>Math.sqrt(plan.reduce((n,p)=>min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export const inside=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
const water=[...land.river.north,...land.river.south]
// How far a place is from everything kept clear of the woods.
const open=(()=>{const o=plan.filter((_,i)=>i%4===0).map(p=>[p[0],p[1]]);for(const f of [...land.concrete,...land.gravel,...land.dirt])for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/6);for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
 for(let x=-46;x<=6;x+=7)for(let z=14;z<32;z+=7)o.push([x,z]);land.sand[0].slice(1).forEach((b,i)=>{const a=land.sand[0][i];for(let k=0;k<4;k++)o.push([a[0]+(b[0]-a[0])*k/4,a[1]+(b[1]-a[1])*k/4])});return o})()
const areas=[...land.concrete,...land.gravel,...land.dirt]
export const clear=(x,z)=>areas.some(f=>inside(f,x,z))?0:Math.sqrt(open.reduce((n,p)=>min(n,(p[0]-x)**2+(p[1]-z)**2),1e9))
export function grounds(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{railing,zinc,many,meshM,white,columnM,steelM,grey}=S
 // ---- What covers the ground: gravel in red, concrete in green, bare dirt in
 // blue, bark mulch in a second picture; the rest is grass.
 const X0=-75,Z0=-66,X1=205,Z1=66,px=5,size=[round((X1-X0)*px),round((Z1-Z0)*px)]
 const painter=g=>{const at=(x,z)=>[(x-X0)*px,(z-Z0)*px];g.lineCap=g.lineJoin='round';return {
  line:(pts,c,r)=>{g.strokeStyle=c;g.lineWidth=2*r*px;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.stroke()},
  poly:(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,z],i)=>g[i?'lineTo':'moveTo'](...at(x,z)));g.closePath();g.fill()},
  disc:(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(...at(x,z),r*px,0,7);g.fill()}}}
 const mask=canvasTex(...size,(g,w,h)=>{
  g.fillStyle='#000';g.fillRect(0,0,w,h);const {line,poly,disc}=painter(g)
  // The woods' floor: leaves and needles.
  g.filter='blur(6px)';for(let i=0;i<1500;i++){const x=X0+rnd()*(X1-X0),z=Z0+rnd()*(Z1-Z0);if(clear(x,z)>4&&!inside(water,x,z))disc(x,z,2.4+rnd()*2.4,'rgba(0,0,255,.5)')}
  g.filter='blur(4px)';for(const p of land.dirt)poly(p,'#00f');line(land.sand[0],'#00f',land.sand[1]/2)
  g.filter='blur(2.5px)';for(const p of land.gravel)poly(p,'#f00')
  g.filter='blur(.7px)';poly(land.pad,'#0f0');for(const p of land.concrete)poly(p,'#0f0');for(const [x,z,r] of land.rounds)disc(x,z,r+1.6,'#0f0');line(land.crewPath,'#0f0',.75)
 }),barkMask=canvasTex(size[0]/2|0,size[1]/2|0,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.scale(.5,.5);const {poly,disc}=painter(g);g.filter='blur(.5px)';for(const p of land.beds)poly(p,'#fff');disc(land.rounds[0][0],land.rounds[0][1],3.6,'#fff')})
 for(const m of [mask,barkMask]){m.colorSpace=T.NoColorSpace;m.flipY=false}
 const speckled=(base,n,f)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++)f(g,w,h)},true)
 const stoneTex=speckled('#8b8a86',15000,(g,w,h)=>{const v=96+rnd()*86|0;g.fillStyle=`rgba(${v},${v},${v+3},.7)`;const r=1+rnd()*2.6;g.fillRect(rnd()*w,rnd()*h,r,r*.8)})
 const dirtTex=speckled('#a48a63',14000,(g,w,h)=>{const v=112+rnd()*80|0;g.fillStyle=`rgba(${v+12},${v*.86|0},${v*.6|0},.5)`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*2)})
 const barkTex=speckled('#5a2616',9000,(g,w,h)=>{const v=rnd();g.save();g.translate(rnd()*w,rnd()*h);g.rotate(rnd()*7);g.fillStyle=`rgba(${70+v*92|0},${24+v*40|0},${14+v*22|0},.85)`;g.fillRect(0,0,5+rnd()*16,2+rnd()*4);g.restore()})
 const paveTex=pavingTexture('#cfc8b8'),grassTex=grassTexture();for(const t of [paveTex,grassTex])t.wrapS=t.wrapT=T.RepeatWrapping
 const cover=new T.MeshStandardMaterial({color:0xffffff,roughness:.96,envMapIntensity:.5})
 cover.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{uMask:{value:mask},uBarkMask:{value:barkMask},uStone:{value:stoneTex},uDirt:{value:dirtTex},uPave:{value:paveTex},uGrass:{value:grassTex},uBark:{value:barkTex}})
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>','#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;')
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;uniform sampler2D uMask,uBarkMask,uStone,uDirt,uPave,uGrass,uBark;').replace('#include <map_fragment>',`
  {vec2 at=vAt.xz,m=(at-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${(X1-X0).toFixed(1)},${(Z1-Z0).toFixed(1)});
  vec3 stone=texture2D(uStone,at/3.).rgb*vec3(.9,.92,.95),dirt=texture2D(uDirt,at/2.6).rgb*.92,pave=texture2D(uPave,at/3.).rgb*.98,grass=texture2D(uGrass,at/2.6).rgb*vec3(.78,.86,.6),bark=texture2D(uBark,at/1.3).rgb;
  float big=texture2D(uGrass,at/61.).g,mid=texture2D(uDirt,at/23.).r;grass*=.72+.7*big;stone*=.8+.34*mid;dirt*=.74+.5*mid;
  bool on=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)));vec3 k=on?texture2D(uMask,m).rgb:vec3(0.,0.,.7);float b=on?texture2D(uBarkMask,m).r:0.;
  float n=texture2D(uDirt,at/7.).r-.6;k.b=smoothstep(.3,.72,k.b+n*.8);k.r=smoothstep(.3,.7,k.r+n*.5);k.g=smoothstep(.35,.65,k.g);
  vec3 c=mix(grass,dirt,k.b);c=mix(c,stone,k.r);c=mix(c,bark,smoothstep(.4,.6,b));c=mix(c,pave,k.g);diffuseColor.rgb*=c;}`)
 }
 cover.customProgramCacheKey=()=>'jerseydevil-ground'
 {const o=new T.Mesh(new T.PlaneGeometry(3200,3200,24,24).rotateX(-pi/2),cover);o.receiveShadow=true;o.frustumCulled=false;world.add(o)}
 // ---- The river.
 const ripple=canvasTex(256,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const f=(a,b,p)=>cos((a*x+b*y)/w*2*pi+p),nx=f(3,5,1)*.3+f(7,-4,2)*.25+f(-11,9,.4)*.2+f(17,13,3)*.12,nz=f(-4,6,.2)*.3+f(8,5,1.1)*.25+f(12,-10,2.2)*.2+f(-15,19,.8)*.12,i=(y*w+x)*4;d.data[i]=128+nx*52;d.data[i+1]=128+nz*52;d.data[i+2]=246;d.data[i+3]=255}g.putImageData(d,0,0)},true)
 ripple.colorSpace=T.NoColorSpace
 {
  const m=new T.MeshStandardMaterial({color:0x2b3330,roughness:.12,metalness:0,normalMap:ripple,normalScale:new T.Vector2(.18,.18),envMapIntensity:1.1}),g=new T.ShapeGeometry(new T.Shape(water.map(([x,z])=>new T.Vector2(x,-z)))).rotateX(-pi/2),p=g.attributes.position,uv=g.attributes.uv
  for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/11,p.getZ(i)/11);const o=new T.Mesh(g,m);o.position.y=.12;o.receiveShadow=true;world.add(o)
 }
 const works=new T.Group();world.add(works)
 // ---- Fences.
 const board=(w,h,d,point)=>extrude([[-w/2,0],[w/2,0],[w/2,h-point],[w/2-point*.45,h-point*.3],[0,h],[-w/2+point*.45,h-point*.3],[-w/2,h-point]],d).translate(0,0,-d/2)
 const kinds={stockade:[board(.142,1.95,.022,.09),M(0x5f6468,.9,.02),M(0x4d5155,.9,.02),.147,1.95],cedar:[bx(.14,1.95,.02,0,.975,0),M(0x8d6b45,.92,.02),M(0x6f5236,.9,.02),.143,1.95],picket:[board(.085,.98,.02,.07).translate(0,.06,0),M(0xb79a70,.92,.02),M(0x9b8059,.9,.02),.145,1.04]}
 for(const [kind,lines] of Object.entries(land.fences)){
  const [g,mat,back,step,h]=kinds[kind],list=[],one=V(1,1,1),q=new T.Quaternion(),e=new T.Euler()
  for(const pts of lines)for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],l=hypot(b[0]-a[0],b[1]-a[1]),n=max(1,round(l/step)),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);q.setFromEuler(e.set(0,yaw,0))
   for(let k=0;k<n;k++){const u=(k+.5)/n;list.push(new T.Matrix4().compose(V(a[0]+(b[0]-a[0])*u,-.02+.012*((k*7)%4),a[1]+(b[1]-a[1])*u),q,one))}
   const o=V(sin(yaw)*.05,0,cos(yaw)*.05);for(const y of [.32,h-.35])beam(works,back,V(a[0],y,a[1]).add(o),V(b[0],y,b[1]).add(o),.09,.045)
   const m=max(1,round(l/2.4));for(let k=0;k<=m;k++){const p=V(a[0]+(b[0]-a[0])*k/m,-.1,a[1]+(b[1]-a[1])*k/m).add(o);beam(works,back,p,p.clone().setY(h-.12),.1,.1)}
  }
  many(g,mat,list,{parent:world,tile:40})
 }
 // Warning signs on the boards.
 {
  const t=canvasTex(384,256,(g,w,h)=>{g.fillStyle='#e8c21a';g.fillRect(0,0,w,h);g.fillStyle='#f3f1ea';g.fillRect(12,12,w-24,h-24);g.fillStyle='#c4161c';g.fillRect(12,12,w-24,78);g.fillStyle='#fff';g.textAlign='center';g.font='900 56px Arial';g.fillText('WARNING',w/2,72);g.fillStyle='#1b1b1b';g.font='bold 25px Arial';g.fillText('RESTRICTED AREA',w/2,128);g.font='bold 22px Arial';g.fillText('PLEASE',w/2,160);g.font='900 50px Arial';g.fillText('KEEP OUT',w/2,214)}),m=new T.MeshStandardMaterial({map:t,roughness:.5})
  for(const [x,z,y,a] of [[-18.6,11.84,1.32,0],[-27.4,11.84,1.32,0],[62,2.48,1.4,pi],[88,14.36,1.4,0],[90,2.66,1.4,pi]]){const o=new T.Mesh(new T.PlaneGeometry(.62,.42),m);o.position.set(x,y,z);o.rotation.y=a;works.add(o)}
 }
 // Chain link along the service road, out round the footings.
 {
  const feet=supports.flatMap(p=>p.feet),pts=[];for(let x=132;x>=-38;x-=4){let z=-13;for(const p of plan)if(Math.abs(p[0]-x)<5&&p[2]<9)z=min(z,p[1]-1.5);for(const f of feet)if(Math.abs(f[0]-x)<4.2)z=min(z,f[1]-1.1);pts.push([x,z])}
  const pos=[],uv=[],idx=[];let run=0;pts.forEach(([x,z],i)=>{if(i)run+=hypot(x-pts[i-1][0],z-pts[i-1][1]);pos.push(x,.05,z,x,1.86,z);uv.push(run/.42,0,run/.42,4.3);if(i){const o=2*i-2;idx.push(o,o+1,o+2,o+1,o+3,o+2)}
   beam(works,zinc,[x,-.1,z],[x,1.92,z],.06,.06,{round:true});if(i)beam(works,zinc,[pts[i-1][0],1.88,pts[i-1][1]],[x,1.88,z],.04,.04,{round:true})})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,meshM);world.add(o)
 }
 // ---- The queue: white rails either side of the way, one between two runs.
 {
  const up=turns.slice(6),inner=[],side=(from,to,k)=>{const o=[];for(let i=from;i<=to;i++){const p=up[i],a=up[max(from,i-1)],b=up[min(to,i+1)],d=(m,n)=>{const l=hypot(n[0]-m[0],n[1]-m[1])||1;return [(n[0]-m[0])/l,(n[1]-m[1])/l]},u=i>from?d(a,p):d(p,b),v=i<to?d(p,b):u,n=[-(u[1]+v[1]),u[0]+v[0]],s=hypot(...n),c=s/2;o.push([p[0]+n[0]/s*k/max(.5,c),.02,p[1]+n[1]/s*k/max(.5,c)])}return o}
  const rail=p=>railing(works,p,{mat:white,h:1.05,mid:[.72,.38],post:2.1,r:.042})
  const first=up.findIndex(p=>p[1]>9),last=up.findIndex((p,i)=>i>first&&p[0]===32.4);void inner
  // From the stairs to the pavilion; the runs in it; back out to the plaza.
  {const a=side(0,first-1,.72),b=side(0,first-1,-.72);rail(a.slice(0,-1).concat([[31.8,.02,a.at(-1)[2]]]));rail(b)}
  for(let i=first;i<last;i+=2){const z=up[i][1],odd=((i-first)/2)%2;for(const k of i===first?[-1,1]:[1])rail(k<0?[[33,.02,z-.575],[50.6,.02,z-.575]]:odd?[[33.1,.02,z+.575],[50.7,.02,z+.575]]:[[34.5,.02,z+.575],[52.1,.02,z+.575]])}
  rail([[52.1,.02,up[first][1]-1.7],[52.1,.02,up[last-1][1]+.575]]);rail([[31.75,.02,16.8],[31.75,.02,8.95],[19.45,.02,8.35],[19.45,.02,11.8]]);rail([[33.1,.02,16.2-.575],[33.1,.02,8.72]]);rail([[26.4,.02,7.25],[17.95,.02,6.85],[17.95,.02,11.8]])
  // On along the beds to the second pavilion, for the busiest days.
  rail([[53.2,.02,5.75],[82.6,.02,4.15]]);rail([[53.2,.02,8.05],[82.6,.02,6.45]])
 }
 // ---- The pavilions: honey-colored timber, king-post trusses, gray shingles
 // with a flatter skirt either side.
 const timber=M(0xa8692f,.72,.02),timberD=M(0x7d4d24,.78,.02),plate=M(0x1d1e20,.5,.4,null)
 const shingle=(()=>{const t=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#6d675f';g.fillRect(0,0,w,h);for(let y=0;y<16;y++)for(let x=-1;x<13;x++){const v=88+rnd()*42|0;g.fillStyle=`rgb(${v+6},${v},${v-8})`;g.fillRect(x*42+(y%2)*21,y*32,41,31)}g.fillStyle='rgba(20,18,16,.55)';for(let y=0;y<16;y++)g.fillRect(0,y*32,w,3);for(let i=0;i<5000;i++){const v=rnd();g.fillStyle=v<.5?'rgba(30,28,26,.35)':'rgba(190,184,174,.3)';g.fillRect(rnd()*w,rnd()*h,1.6,1.6)}},true);return new T.MeshStandardMaterial({map:t,roughness:.94})})()
 const slab=(x0,x1,[za,ya],[zb,yb],mat,th=.09)=>{const l=hypot(zb-za,yb-ya),o=new T.Mesh(new T.BoxGeometry(x1-x0,th,l),mat);o.position.set((x0+x1)/2,(ya+yb)/2+th/2,(za+zb)/2);o.rotation.x=Math.atan2(ya-yb,zb-za);const uv=o.geometry.attributes.uv,n=o.geometry.attributes.normal;for(let i=0;i<uv.count;i++)if(Math.abs(n.getY(i))>.5)uv.setXY(i,uv.getX(i)*(x1-x0)/3.2,uv.getY(i)*l/3.2);o.castShadow=o.receiveShadow=true;works.add(o);return o}
 for(const {x0,x1,z0,z1,posts,lines:[a,b]} of land.buildings.pavilions){
  const c=(a+b)/2,h=3.05,top=h+(b-a)*.31,ez=.55,drop=(top-h)/((b-a)/2)
  for(const k of [-1,1]){const e=k<0?a:b,out=k<0?z0:z1,mid=e+k*.15;slab(x0,x1,...(k>0?[[c,top+.34],[mid,h+.34-.15*drop]]:[[mid,h+.34-.15*drop],[c,top+.34]]),shingle);slab(x0+.5,x1-.5,...(k>0?[[mid-.1,h+.12],[out,h+.12-Math.abs(out-mid)*.26]]:[[out,h+.12-Math.abs(out-mid)*.26],[mid+.1,h+.12]]),shingle)
   beam(works,timber,[x0+.3,h,e],[x1-.3,h,e],.2,.3);for(let q=1;q<=4;q++){const z=c+(e-c)*q/4.4,y=top+.24-Math.abs(z-c)*drop;beam(works,timberD,[x0+.15,y,z],[x1-.15,y,z],.09,.16)}}
  void ez
  for(const x of posts){
   for(const e of [a,b]){beam(works,timber,[x,0,e],[x,h,e],.24,.24);B(works,plate,x,.1,e,.27,.2,.27);for(const k of [-1,1])beam(works,timber,[x,h-.75,e],[x+k*.7,h-.08,e],.12,.12)}
   beam(works,timber,[x,h+.05,a-.35],[x,h+.05,b+.35],.16,.24);beam(works,timber,[x,h,c],[x,top+.12,c],.16,.2)
   for(const e of [a,b]){beam(works,timber,[x,h+.06,e],[x,top+.14,c],.16,.22);beam(works,timber,[x,h+.12,c+(e-c)*.06],[x,(h+top)/2+.1,c+(e-c)*.5],.12,.16)}
   for(const [y,z] of [[h+.06,c],[top+.02,c],[h+.06,a],[h+.06,b]])B(works,plate,x,y,z,.19,.34,.34)
  }
 }
 // Ridge caps and what the line reads: the story of the Pine Barrens' devil.
 {
  const t=canvasTex(640,512,(g,w,h)=>{g.fillStyle='#26221e';g.fillRect(0,0,w,h);const q=g.createRadialGradient(w*.5,h*.34,20,w*.5,h*.4,w*.6);q.addColorStop(0,'#8a7f70');q.addColorStop(1,'#26221e');g.fillStyle=q;g.fillRect(0,0,w,h*.62);g.fillStyle='#15120f';for(let i=0;i<40;i++){const x=rnd()*w,b=h*.62,k=60+rnd()*150;g.beginPath();g.moveTo(x-12,b);g.lineTo(x,b-k);g.lineTo(x+12,b);g.fill()}g.fillStyle='#e9e1cf';g.textAlign='center';g.font='bold 44px Georgia';g.fillText('THE LEGEND OF THE',w/2,h*.71);g.fillText('JERSEY DEVIL',w/2,h*.81);g.font='22px Georgia';g.fillText('For close to three hundred years the people of the',w/2,h*.89);g.fillText('Pine Barrens have told of something in these woods.',w/2,h*.95)})
  const g=new T.Group();g.position.set(31.6,0,4.7);g.rotation.y=-pi/2-.35;works.add(g);B(g,timber,0,1.55,-.03,1.42,1.12,.05);const o=new T.Mesh(new T.PlaneGeometry(1.24,.95),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(0,1.55,.002);g.add(o);for(const k of [-.66,.66])B(g,timber,k,1.02,-.03,.12,2.1,.1)
 }
 // ---- The maintenance building behind the transfer table: a gable end of flat
 // gray panels toward the station with an opening for each of the four trains, a
 // rail in every one and a roll-up door in front (baydoors.js); ribbed
 // galvanized sheet down the sides, a pale roof with a white fascia.
 {
  const b=land.buildings.bay,an=land.buildings.annex,c=(b.z0+b.z1)/2,door=bay.door
  const rib=canvasTex(256,64,(g,w,h)=>{for(let x=0;x<w;x++){const v=168+58*sin(x/w*8*2*pi);g.fillStyle=`rgb(${v-6|0},${v|0},${v-2|0})`;g.fillRect(x,0,1,h)}for(let i=0;i<160;i++){g.fillStyle=`rgba(255,255,255,${rnd()*.08})`;g.fillRect(rnd()*w,rnd()*h,2,10)}},true),silver=new T.MeshStandardMaterial({map:rib,roughness:.34,metalness:.62}),roofM=new T.MeshStandardMaterial({map:rib,color:0xf4f7f8,roughness:.5,metalness:.3}),dark=M(0x15181b,.9,0,null),trim=M(0xdfe3e5,.5,.2,null)
  // The flat panels: joints every meter, a little weather below the roof.
  const flat=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8c8f85';g.fillRect(0,0,w,h);for(let i=0;i<700;i++){const v=rnd();g.fillStyle=v<.5?`rgba(70,72,64,${rnd()*.05})`:`rgba(198,200,190,${rnd()*.05})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*30,20+rnd()*160)}g.fillStyle='rgba(58,60,54,.75)';for(const x of [0,256])g.fillRect(x,0,2.5,h);g.fillStyle='rgba(214,216,206,.35)';for(const x of [3,259])g.fillRect(x,0,2,h)},true),panelM=new T.MeshStandardMaterial({map:flat,roughness:.62,metalness:.12})
  const wall=(w,h,x,y,z,ry,shape=null,mat=silver)=>{const g=shape?new T.ShapeGeometry(shape):new T.PlaneGeometry(w,h),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/(mat===silver?1.6:2),p.getY(i)/(mat===silver?2:3));const m=mat.clone();m.side=T.DoubleSide;const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;works.add(o);return o}
  const long=b.x1-b.x0;wall(long,b.eaves,(b.x0+b.x1)/2,b.eaves/2,b.z0,pi);wall(long,b.eaves,(b.x0+b.x1)/2,b.eaves/2,b.z1,0)
  const gable=holes=>{const s=new T.Shape([[b.z0,0],[b.z1,0],[b.z1,b.eaves],[c,b.ridge],[b.z0,b.eaves]].map(p=>new T.Vector2(-p[0],p[1])));for(const [z0,z1,y0,y1] of holes){const q=new T.Path([[z0,y0],[z1,y0],[z1,y1],[z0,y1]].map(p=>new T.Vector2(-p[0],p[1])));s.holes.push(q)}return s}
  const doors=table.lanes.map(z=>[z-door.w/2,z+door.w/2,door.y0,door.y1]);wall(0,0,b.x1,0,0,pi/2,gable(doors),panelM);wall(0,0,b.x0,0,0,pi/2,gable([]))
  // The openings go through a hand's depth of wall; corner and foot trims.
  for(const [z0,z1,y0,y1] of doors){for(const z of [z0-.02,z1+.02])B(works,dark,b.x1-.1,(y0+y1)/2,z,.2,y1-y0+.08,.04);for(const y of [y0-.02,y1+.02])B(works,dark,b.x1-.1,y,(z0+z1)/2,.2,.04,z1-z0+.04)}
  for(const z of [b.z0,b.z1])B(works,trim,b.x1+.01,b.eaves/2,z,.09,b.eaves,.09);B(works,M(0x6b6e66,.6,.2,null),b.x1+.02,.12,c,.05,.24,b.z1-b.z0)
  // A small lamp high on the south side of it.
  B(works,dark,b.x1+.1,4.62,b.z0+.62,.2,.17,.3);B(works,M(0xdfe6e8,.3,.1,null),b.x1+.11,4.525,b.z0+.62,.15,.02,.22)
  const roof=(z0,y0,z1,y1,x0,x1)=>{const l=hypot(z1-z0,y1-y0),o=new T.Mesh(new T.BoxGeometry(x1-x0,.06,l),roofM);o.position.set((x0+x1)/2,(y0+y1)/2+.05,(z0+z1)/2);o.rotation.x=Math.atan2(y0-y1,z1-z0);const uv=o.geometry.attributes.uv,n=o.geometry.attributes.normal;for(let i=0;i<uv.count;i++)if(Math.abs(n.getY(i))>.5)uv.setXY(i,uv.getX(i)*(x1-x0)/1.6,uv.getY(i));o.castShadow=o.receiveShadow=true;works.add(o)}
  const pitch=(b.ridge-b.eaves)/(b.z1-c);roof(b.z0-.42,b.eaves-.42*pitch,c,b.ridge,b.x0-.3,b.x1+.35);roof(c,b.ridge,b.z1+.42,b.eaves-.42*pitch,b.x0-.3,b.x1+.35);
  // White fascias round the roof's edge, a pale soffit under the overhang.
  for(const [z,k] of [[b.z0,-1],[b.z1,1]]){B(works,trim,(b.x0+b.x1)/2,b.eaves-.42*pitch,z+k*.43,long+.65,.2,.03);B(works,trim,(b.x0+b.x1)/2,b.eaves-.42*pitch-.08,z+k*.21,long+.6,.02,.44)}
  for(const x of [b.x0-.31,b.x1+.36])for(const k of [-1,1]){const h=(b.z1-b.z0)/2+.43,o=B(works,trim,x,(b.ridge+b.eaves-.42*pitch)/2,c+k*h/2,.03,.2,hypot(h,h*pitch));o.rotation.x=k*Math.atan(pitch)}
  B(works,trim,(b.x0+b.x1)/2,b.ridge+.1,c,long+.6,.05,.3)
  // Floor, racks and light inside.
  B(works,S.concrete,(b.x0+b.x1)/2,.03,c,long-.1,.06,b.z1-b.z0-.1);B(works,dark,b.x0+.1,b.eaves/2,c,.06,b.eaves,b.z1-b.z0-.1);for(let i=0;i<5;i++)B(works,M(0x3a5f86,.6,.2,null),-34-i*3.6,1.1,b.z1-.5,2.8,2.1,.6);B(works,M(0x9d2a22,.5,.3,null),-47,.55,b.z0+.6,1.6,1,.6);B(works,M(0x5a5f63,.6,.3,null),-41,.5,b.z0+.6,3,.95,.75)
  // The lean-to on its north side, with a door.
  wall(an.x1-an.x0,an.low,(an.x0+an.x1)/2,an.low/2,an.z1,0);for(const x of [an.x0,an.x1]){const s=new T.Shape([[b.z1,0],[an.z1,0],[an.z1,an.low],[b.z1,b.eaves-.25]].map(p=>new T.Vector2(-p[0],p[1])));wall(0,0,x,0,0,pi/2,s)}
  roof(b.z1,b.eaves-.2,an.z1+.3,an.low-.05,an.x0-.2,an.x1+.2);B(works,M(0x5f7886,.6,.15,null),an.x1+.03,1.05,13.4,.05,2.1,.95);B(works,trim,an.x1+.02,1.08,13.4,.04,2.2,1.1);B(works,dark,an.x1+.1,2.5,12.6,.2,.16,.3)
 }
 const doors=makeBayDoors(works,S)
 // The dark flat-roofed building past the pavilion.
 {const f=land.buildings.flat,x=(f.x0+f.x1)/2,z=(f.z0+f.z1)/2,w=f.x1-f.x0,d=f.z1-f.z0;B(works,M(0x4a3b30,.92,.02),x,f.h/2,z,w,f.h,d);B(works,M(0x7a7063,.95,.02),x,f.h+.06,z,w+.5,.16,d+.5);B(works,M(0xb9bcbc,.5,.4,null),x+2,f.h+.6,z+3,1.8,1,1.4);B(works,M(0x9a9d9d,.5,.4,null),x-3,f.h+.4,z-2,1.1,.6,1.1);for(const q of [-4,0,4])B(works,M(0x2c2723,.7,.05,null),x+q,1.1,f.z0-.02,1.1,2.2,.06)}
 const roofed=(x,z,w,d,turn,eave,ridge,wall,roof)=>{
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=-turn;works.add(g);B(g,wall,0,eave/2,0,w-1.2,eave,d-1.2)
  const pos=[],a=w/2,b=d/2,k=max(.1,a-b*.9);for(const s of [-1,1]){pos.push(-a,eave,s*b,a,eave,s*b,k,ridge,0,-a,eave,s*b,k,ridge,0,-k,ridge,0,s*a,eave,-b,s*a,eave,b,s*k,ridge,0)}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));m.computeVertexNormals();const o=new T.Mesh(m,roof);o.castShadow=true;g.add(o);for(let i=0;i<4;i++)B(g,M(0x2b2723,.6,.05,null),((i+.5)/4-.5)*w*.86,1.3,-(b-.59),1.6,1.9,.05,{shadow:false})}
 {const roof=M(0x6b4a33,.88,.02).clone();roof.side=T.DoubleSide;for(const [x,z,w,d,a,e,r] of land.buildings.shops)roofed(x,z,w,d,a,e,r,M(0x9c7a55,.9,.02),roof)}
 // ---- The entrance: stone-footed pillars, two iron towers and the sign.
 const lamps=new T.MeshStandardMaterial({color:0xe8ecee,roughness:.4,emissive:0xfff0d2,emissiveIntensity:0})
 {
  const iron=M(0x101114,.55,.35,null),stone=[M(0xb59d7f,.92,.02),M(0xa48c70,.92,.02),M(0xc4ae90,.92,.02)],cream=M(0xe6d9b4,.85,.02)
  for(const [x,label] of [[15.6,0],[21,1]]){
   const z=11.7;for(let y=0;y<5;y++)for(let i=0;i<4;i++){const w=.62-.05*y,a=i*pi/2;for(const k of [-1,1])B(works,stone[(y*3+i+k+4)%3],x+cos(a)*w/2+sin(a)*k*w*.26*(y%2?1.05:.95),.09+y*.18,z+sin(a)*w/2-cos(a)*k*w*.26,i%2?w*.5:.1,.17,i%2?.1:w*.5)}
   B(works,stone[1],x,.45,z,.5,.9,.5);B(works,cream,x,1.38,z,.44,.98,.44);B(works,cream,x,1.9,z,.52,.08,.52)
   const t=canvasTex(200,440,(g,w,h)=>{g.fillStyle='#e6d9b4';g.fillRect(0,0,w,h);if(label){g.fillStyle='#1f4f95';g.fillRect(14,60,w-28,290);g.fillStyle='#fff';g.textAlign='center';g.font='bold 27px Arial';g.fillText('Thrills Await!',w/2,104);g.fillRect(36,130,w-72,w-72);g.fillStyle='#111';let s=3;for(let y=0;y<15;y++)for(let x=0;x<15;x++){s=s*16807%2147483647;if(s%2||(x<4&&y<4)||(x>10&&y<4)||(x<4&&y>10))g.fillRect(41+x*7.9,135+y*7.9,7.9,7.9)}g.fillStyle='#fff';for(const [a,b] of [[1,1],[12,1],[1,12]])g.fillRect(41+a*7.9,135+b*7.9,8,8);g.font='16px Arial';g.fillText('Scan for wait times',w/2,300)}
    else{g.fillStyle='#6b4122';g.beginPath();g.ellipse(w/2,h*.5,52,172,0,0,7);g.fill();g.fillRect(56,80,88,280);g.fillStyle='#1f150e';g.textAlign='center';g.font='900 64px Georgia';['W','J','3','0','9'].forEach((c,i)=>g.fillText(c,w/2+(i%2?6:-6),140+i*56))}})
   const o=new T.Mesh(new T.PlaneGeometry(.42,.92),new T.MeshStandardMaterial({map:t,roughness:.7}));o.position.set(x,1.38,z+.222);works.add(o)
  }
  const Z=10.6,tower=(x,h,crest)=>{
   const w=.42;for(const a of [-1,1])for(const b of [-1,1])beam(works,iron,[x+a*w,0,Z+b*w],[x+a*w*.8,h,Z+b*w*.8],.09,.09)
   for(let y=.5;y<h;y+=.62){const k=w*(1-.2*y/h);for(const s of [-1,1]){beam(works,iron,[x-k,y,Z+s*k],[x+k,y,Z+s*k],.045,.045);beam(works,iron,[x+s*k,y,Z-k],[x+s*k,y,Z+k],.045,.045)}}
   const curl=(cx,cy,r,f,z)=>{const p=[];for(let i=0;i<=16;i++){const a=i/16*pi*2.6,q=r*(1-i/16*.8);p.push(V(cx+f*(cos(a)*q-r*.2),cy+sin(a)*q,z))}const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),22,.02,5),iron);works.add(o)}
   for(let y=1.6;y<h-.5;y+=1.5)for(const f of [-1,1])curl(x+f*(w+.18),y,.24,f,Z)
   if(crest){const ring=new T.Mesh(new T.TorusGeometry(.42,.07,8,28),iron);ring.position.set(x,h+.5,Z);works.add(ring);const t=canvasTex(256,256,(g)=>{g.fillStyle='#0d0d0f';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.fillStyle='#e01b22';g.font='900 128px Georgia';g.textAlign='center';g.fillText('JD',128,174)});for(const s of [1,-1]){const o=new T.Mesh(new T.CircleGeometry(.4,28),new T.MeshStandardMaterial({map:t,roughness:.45,emissive:0x330506}));o.position.set(x,h+.5,Z+s*.03);o.rotation.y=s>0?0:pi;works.add(o)}for(let i=0;i<9;i++){const a=(i/8-.5)*3.4+pi/2,c=new T.Mesh(new T.ConeGeometry(.06,.34,5),iron);c.position.set(x+cos(a)*.6,h+.5+sin(a)*.6,Z);c.rotation.z=a-pi/2;works.add(c)}for(let i=-2;i<=2;i++)beam(works,iron,[x+i*.17,h,Z],[x+i*.19,h+.2,Z],.03,.03)}
   else{const c=new T.Mesh(new T.ConeGeometry(.12,1.05,8),iron);c.position.set(x,h+.65,Z);works.add(c);for(const k of [-1,1])for(const q of [-1,1])beam(works,iron,[x+k*w*.8,h,Z+q*w*.8],[x,h+.35,Z],.05,.05)}
   }
  tower(15.5,5.6,false);tower(21.2,7.6,true)
  // The sign hangs between them on bars.
  for(const y of [4.35,5.15]){beam(works,iron,[15.5,y,Z],[21.2,y,Z],.06,.06);for(const x of [16.1,20.6]){const o=new T.Mesh(new T.SphereGeometry(.055,8,6),iron);o.position.set(x,y-.12,Z);works.add(o)}}
  const t=canvasTex(1024,840,(c,w,h)=>drawSign(c,w,h)),m=new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.42,side:T.DoubleSide,envMapIntensity:.7}),o=new T.Mesh(new T.PlaneGeometry(4.35,3.57),m);o.position.set(18.35,4.8,Z+.12);o.castShadow=true;world.add(o)
  const back=new T.Mesh(o.geometry,new T.MeshStandardMaterial({map:t,color:0x090a0c,alphaTest:.5,roughness:.6}));back.position.set(18.35,4.8,Z+.1);back.rotation.y=pi;back.scale.x=-1;back.material.side=T.DoubleSide;world.add(back)
  // Guest notice, single-rider board, wheelchair sign, parasol and cooler.
  const card=(x,z,a,w,h,y,draw,tw=360)=>{const t=canvasTex(tw,round(tw*h/w),draw),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(x,y,z);o.rotation.y=a;works.add(o);const p=new T.Group();p.position.set(x,0,z);p.rotation.y=a;works.add(p);for(const k of w>.5?[-w/2+.04,w/2-.04]:[0])B(p,white,k,y/2,-.03,.05,y,.04)}
  card(14.75,12.3,0,.72,1.24,1.1,(g,w,h)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,w,h);g.fillStyle='#d5202c';g.fillRect(6,6,w-12,70);g.fillStyle='#fff';g.textAlign='center';g.font='bold 17px Arial';g.fillText('ATTENTION ALL GUESTS',w/2,30);g.font='bold 12px Arial';g.fillText('READ IMPORTANT SAFETY INFORMATION',w/2,48);g.fillText('AND FOLLOW INSTRUCTIONS',w/2,64);g.fillStyle='#2ba14c';g.fillRect(80,96,50,40);g.fillStyle='#222';g.font='bold 13px Arial';g.fillText('Riders must be at least 48" tall.',w/2+38,120);g.strokeStyle='#d5202c';g.lineWidth=3;g.strokeRect(20,150,w-40,92);for(let i=0;i<6;i++){g.beginPath();g.arc(50+i*52,184,19,0,7);g.stroke();g.beginPath();g.moveTo(38+i*52,172);g.lineTo(62+i*52,196);g.stroke()}g.fillStyle='#d5202c';g.fillRect(20,212,w-40,30);g.fillStyle='#444';for(let y=266;y<h-40;y+=17)g.fillRect(30,y,(w-60)*(.6+.4*((y*7)%10)/10),4)})
  card(20.3,11.1,0,.62,.98,1,(g,w,h)=>{g.fillStyle='#c6262b';g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#fff';g.font='italic 26px Georgia';g.fillText('Six Flags',w/2,52);g.fillStyle='#f6c51f';g.font='900 74px Georgia';g.fillText('SINGLE',w/2,150);g.fillText('RIDER',w/2,226);g.fillStyle='#fff';g.font='bold 28px Arial';['Seats will be','assigned.','Parties will be','separated.','Wait times will vary.'].forEach((q,i)=>g.fillText(q,w/2,300+i*42))})
  card(16.9,11.4,0,.5,.6,1.1,(g,w,h)=>{g.fillStyle='#f2c50c';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.fillRect(0,0,w,90);g.fillStyle='#fff';g.textAlign='center';g.font='900 58px Arial';g.fillText('ENTRANCE',w/2,66);g.fillStyle='#111';g.beginPath();g.arc(w/2,260,110,0,7);g.fill();g.fillStyle='#f2c50c';g.font='900 170px Arial';g.fillText('→',w/2,318)})
  {const x=17.1,z=13,p=new T.Mesh(new T.ConeGeometry(1.05,.42,10,1,true),new T.MeshStandardMaterial({color:0xe9edf2,roughness:.8,side:T.DoubleSide}));p.position.set(x,2.42,z);p.castShadow=true;works.add(p);const v=new T.Mesh(new T.CylinderGeometry(1.05,1.03,.16,10,1,true),new T.MeshStandardMaterial({color:0x9db4cf,roughness:.8,side:T.DoubleSide}));v.position.set(x,2.13,z);works.add(v);beam(works,white,[x,0,z],[x,2.6,z],.05,.05,{round:true});B(works,M(0x17181a,.6,.05,null),x-.35,.38,z+.1,.8,.76,.5);const c=new T.Mesh(prep([cy(.2,.46,'y',0,0,0,18)]),M(0xf2b90f,.45,.02,null));c.position.set(x-.45,1,z+.1);works.add(c);const l=new T.Mesh(prep([cy(.21,.06,'y',0,.25,0,18)]),M(0xc4161c,.45,.02,null));l.position.copy(c.position);works.add(l)}
  // Floodlights on poles over the plaza, benches, bins.
  for(const [x,z] of [[9,15.4],[6.4,24],[34,22.6],[48,22.4],[6,36],[37.6,40]]){beam(works,iron,[x,0,z],[x,5.4,z],.13,.13);B(works,iron,x+.3,5.4,z,.7,.08,.28);B(works,lamps,x+.34,5.345,z,.5,.03,.22,{shadow:false})}
  for(const [x,z,a] of [[7.4,17.6,1.35],[6.9,21.6,1.45],[6.7,28.6,1.5],[37,27,-1.4],[37.4,32,-1.5]]){const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;works.add(g);for(let i=0;i<4;i++)B(g,timberD,0,.45,-.18+i*.12,1.7,.04,.1);for(let i=0;i<3;i++)B(g,timberD,0,.6+i*.13,-.27-i*.03,1.7,.1,.03);for(const k of [-.7,.7]){B(g,iron,k,.22,0,.06,.44,.4);B(g,iron,k,.66,-.26,.05,.5,.05)}}
  for(const [x,z] of [[11.2,14.8],[24.4,16.6],[33,25]]){const o=new T.Mesh(prep([cy(.27,.95,'y',0,.475,0,18),cy(.29,.1,'y',0,1,0,18)]),M(0x1b1c1e,.6,.1,null));o.position.set(x,0,z);o.castShadow=true;works.add(o)}
 }
 // ---- The devil on its rock.
 {const g=makeStatue(st);g.position.set(25.6,1.74,3.75);g.rotation.y=-.5;g.scale.setScalar(1.02);world.add(g)}
 // ---- The flat ride on the round pad: tubs on arms.
 {const [x,z,r]=land.rounds[1],g=new T.Group();g.position.set(x,0,z);works.add(g);const m=new T.Mesh(prep([cy(r-.8,.3,'y',0,.15,0,40)]),M(0x9ea59c,.8,.05,null));m.receiveShadow=true;g.add(m);const c=new T.Mesh(prep([cy(1.3,1.2,'y',0,.8,0,24),cy(.3,3,'y',0,2.4,0,14),new T.SphereGeometry(1.05,20,12).translate(0,4.2,0)]),M(0x6aa9d6,.45,.05,null));c.castShadow=true;g.add(c);for(let i=0;i<14;i++){const a=i/14*2*pi;beam(g,M(0xe7e3d2,.5,.1,null),[cos(a)*1.2,1.1,sin(a)*1.2],[cos(a)*(r-2),1,sin(a)*(r-2)],.16,.2);const o=new T.Mesh(new T.SphereGeometry(.85,12,8,0,2*pi,pi/2,pi/2),i%2?M(0x4f8f46,.5,.02,null).clone():M(0xc9cf52,.5,.02,null).clone());o.material.side=T.DoubleSide;o.position.set(cos(a)*(r-1.8),1.5,sin(a)*(r-1.8));o.castShadow=true;g.add(o)}}
 {const [x,z,r]=land.rounds[0],o=new T.Mesh(new T.TorusGeometry(3.7,.16,6,40).rotateX(pi/2),M(0xa39078,.9,.02));o.position.set(x,.2,z);works.add(o);void r}
 // ---- Cars and a trailer along the service road.
 const car=(x,z,a,color,van)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;works.add(g);const paint=M(color,.3,.25,null),glass=M(0x15191d,.12,.2,null),l=van?5.6:4.6,h=van?2.3:1.42
  const o=new T.Mesh(extrude(van?[[-2.8,.42],[2.75,.42],[2.8,1.05],[2.2,1.2],[1.7,2.05],[1.4,2.3],[-2.8,2.3]]:[[-2.3,.38],[2.28,.38],[2.3,.78],[1.35,.92],[.6,1.42],[-1.2,1.44],[-2,1],[-2.3,.95]],1.7,{bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:1}).translate(0,0,-.85),paint);o.castShadow=true;g.add(o)
  const w=new T.Mesh(extrude(van?[[1.98,1.28],[1.6,1.98],[.7,1.98],[.7,1.28]]:[[1.16,.96],[.56,1.36],[-1.14,1.37],[-1.72,1]],1.82).translate(0,0,-.91),glass);g.add(w);const f=new T.Mesh(prep([1,-1].flatMap(k=>[1,-1].map(q=>cy(.33,.22,'z',k*l*.31,.33,q*.8,18)))),M(0x141516,.85,.05,null));g.add(f);void h}
 car(41,-17.4,.1,0x2c3640);car(47.6,-18,-.04,0x8d9195);car(-44.6,-4.8,1.45,0xe4e6e7,true);car(-37,-20.4,.25,0x1d2127);car(12,-24.6,1.3,0xb9bdc0);car(-6,-30,1.7,0x50231f);car(2.6,-36,1.65,0xd8dadb,true)
 {const g=new T.Group();g.position.set(33.6,0,-18.6);g.rotation.y=.12;works.add(g);const t=canvasTex(640,256,(c,w,h)=>{c.fillStyle='#1b57a6';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='900 74px Arial';c.fillText('3-2-1',40,110);c.font='bold 40px Arial';c.fillText('for your safety',40,176);c.fillStyle='#f2c50c';c.fillRect(0,h-26,w,26)});B(g,M(0x1b57a6,.5,.1,null),0,1.75,0,6,2.3,2.3);const o=new T.Mesh(new T.PlaneGeometry(5.9,2.2),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(0,1.75,1.16);g.add(o);const f=new T.Mesh(prep([-1.9,-1.1].flatMap(x=>[-1,1].map(q=>cy(.42,.26,'z',x,.42,q*.95,18)))),M(0x141516,.85,.05,null));g.add(f)}
 // ---- Nitro: two yellow rails on a blue spine and columns.
 {
  const g=new T.Group();world.add(g);const y=M(0xe0ac1c,.45,.15,null),b=M(0x2356a8,.5,.15,null),c=new T.CatmullRomCurve3(land.nitro.map(p=>V(...p)),false,'centripetal'),n=round(c.getLength()/7);let last
  for(let i=0;i<=n;i++){const p=c.getPointAt(i/n),t=c.getTangentAt(i/n),h=V(-t.z,0,t.x).normalize(),a=p.clone().addScaledVector(h,-.6),d=p.clone().addScaledVector(h,.6),e=p.clone().add(V(0,-.8,0));if(last){beam(g,y,last[0],a,.2,.2,{shadow:false});beam(g,y,last[1],d,.2,.2,{shadow:false});beam(g,y,last[2],e,.55,.55,{shadow:false})}last=[a,d,e]
   if(i%3===0&&p.y>9)for(const s of p.y>24?[-1,1]:[0]){const q=p.clone().addScaledVector(h,s*p.y*.17);beam(g,b,e,[q.x,0,q.z],.9,.9,{round:true,shadow:false})}}
  batch(g)
 }
 // ---- Trees. Those by the ride one by one, then the woods: full trees along
 // their edge, crowns behind, and past those a roof of leaves to the horizon.
 const flora=foliage(),plum=[2.1,.3,1.15]
 for(const [x,z,h,k] of land.trees){
  if(k===1)flora.pine(x,0,z,h);else if(k===0)flora.tree(x,0,z,h,1)
  else if(k===2){beam(works,M(0x3c2a22,.95,0),[x,0,z],[x,h*.5,z],.09,.09,{round:true});for(let i=0;i<4;i++){const a=i*1.6;flora.crown(x+cos(a)*h*.13,h*(.48+.1*i),z+sin(a)*h*.13,h*.2,h*.17,h*.2,34,h*.12,plum)}}
  else for(let i=0;i<6;i++){const u=i/5,r=h*(.2-.17*u);flora.crown(x,h*(.12+.82*u),z,r,h*.12,r,30-3*i,h*.12+.12,[.42,.66,.42])}
 }
 {
  let edge=0,n=0;const spots=[]
  for(let i=0;i<9000&&n<470;i++){
   const x=-120+rnd()*340,z=-68+rnd()*150,d=clear(x,z);if(d<4.2||d>52||inside(water,x,z)||nearTrack(x,z)<6||x>-53&&x<13&&z>-3&&z<25||z>46&&x>-30&&x<62&&z<64)continue
   const gap=d<14?4.6:6.4;if(spots.some(p=>(p[0]-x)**2+(p[1]-z)**2<gap*gap))continue;spots.push([x,z]);n++
   const north=x<8&&z>13&&z<60,h=north?7+rnd()*5:10.5+rnd()*7
   if(d<13&&edge<190){edge++;if(rnd()<.3)flora.pine(x,0,z,h+1.5);else flora.tree(x,0,z,h,floor(rnd()*5))}
   else{const R=h*.36,t=[[.7,.92,.44],[.62,.84,.42],[.8,.96,.46],[.5,.7,.42]][i%4];beam(works,M(0x4f3d2f,.95,0),[x,0,z],[x,h*.6,z],.3,.3,{round:true});flora.crown(x,h*.66,z,R,R*.85,R,56,h*.25,t)}
  }
  // Undergrowth along the edge of the woods.
  for(let i=0,k=0;i<3000&&k<150;i++){const x=-60+rnd()*250,z=-60+rnd()*100,d=clear(x,z);if(d<2.4||d>11||nearTrack(x,z)<3.4||inside(water,x,z)||x<13&&z>-3)continue;k++;const r=.8+rnd()*1.1;flora.bush(x,r*.45,z,r,r*.7,r,[[.6,.86,.4],[.5,.72,.38],[.78,.94,.42]][k%3])}
 }
 // Beds: ornamental grasses, low shrubs, little conifers.
 for(const [i,bed] of land.beds.entries()){const xs=bed.map(p=>p[0]),zs=bed.map(p=>p[1]),a=min(...xs),b=max(...xs),c=min(...zs),d=max(...zs),want=min(46,round((b-a)*(d-c)/(i===4||i===5?3.6:5)));for(let k=0,t=0;k<want&&t<900;t++){const x=a+rnd()*(b-a),z=c+rnd()*(d-c);if(!inside(bed,x,z)||nearTrack(x,z)<1.6||(i===3&&hypot(x-25.6,z-3.75)<2.1))continue;k++;const q=rnd();if(q<.62){const r=.3+rnd()*.24;flora.crown(x,r*.9,z,r,r*.95,r,18,.34,q<.35?[.86,1,.42]:[.66,.88,.44])}else if(q<.86)flora.bush(x,.26,z,.38+rnd()*.2,.32,.38+rnd()*.2,q<.74?[2,.3,1.1]:[.56,.8,.4]);else{const h=1+rnd()*.7;for(let j=0;j<3;j++)flora.crown(x,h*(.25+.3*j),z,.3-.08*j,h*.2,.3-.08*j,14,.26,[.42,.62,.46])}}}
 {
  const leaf=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#24331a';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=rnd()*w,y=rnd()*h,r=16+rnd()*26,v=rnd(),c=[44+v*34,70+v*42,26+v*16];for(const [ox,oy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){const q=g.createRadialGradient(x+ox-r*.25,y+oy-r*.3,r*.1,x+ox,y+oy,r);q.addColorStop(0,`rgb(${c[0]*1.35|0},${c[1]*1.3|0},${c[2]*1.2|0})`);q.addColorStop(.7,`rgb(${c.map(k=>k*.8|0)})`);q.addColorStop(1,'rgba(20,30,14,0)');g.fillStyle=q;g.beginPath();g.arc(x+ox,y+oy,r,0,7);g.fill()}}for(let i=0;i<26000;i++){const v=rnd();g.fillStyle=v<.5?'rgba(14,22,10,.35)':'rgba(150,178,92,.22)';g.fillRect(rnd()*w,rnd()*h,2.4,2.4)}},true)
  const lines=(a,b,c,d)=>{const o=[];for(let x=a;x<b;x+=c)o.push(x);const lo=[],hi=[];for(let k=c*2,x=a;x>-1550;k*=1.28){x-=k;lo.unshift(x)}for(let k=c*2,x=b;x<1550;k*=1.28){hi.push(x);x+=k}void d;return [...lo,...o,...hi]},xs=lines(-170,520,9),zs=lines(-230,210,9),pos=[],uv=[],idx=[],w=xs.length
  const hump=(x,z)=>9.6+2.3*sin(x*.19+z*.07)+1.9*cos(z*.23-x*.05)+1.4*sin(x*.41+2)*cos(z*.37)
  // Low hills on the horizon.
  const far=(x,z)=>{const r=hypot(x,z);return r<600?0:min(1,(r-600)/700)*(16+14*sin(Math.atan2(z,x)*5+1)+9*sin(Math.atan2(z,x)*11))}
  for(const z of zs)for(const x of xs){const d=clear(x,z),wet=inside(water,x,z),y=wet||d<40?-3:hump(x,z)*min(1,(d-36)/14)+max(0,far(x,z));pos.push(x+(wet?0:1.6*sin(z)),y,z+1.6*cos(x));uv.push(x/46,z/46)}
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<w-1;i++){const o=j*w+i;if([o,o+1,o+w,o+w+1].every(k=>pos[3*k+1]<0))continue;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,new T.MeshStandardMaterial({map:leaf,roughness:.95,envMapIntensity:.4,side:T.DoubleSide}));o.receiveShadow=false;world.add(o)
  for(let i=0,k=0;i<4000&&k<420;i++){const a=rnd()*2*pi,r=70+rnd()**1.4*330,x=60+cos(a)*r*1.2,z=-10+sin(a)*r,d=clear(x,z);if(d<48||inside(water,x,z))continue;k++;const R=3.4+rnd()*2.2;flora.crown(x,hump(x,z)-.4+rnd()*1.6,z,R,R*.75,R,22,3.1,[[.6,.8,.4],[.5,.68,.38],[.7,.86,.42]][k%3])}
  // Banks of the river.
  for(const side of [land.river.north,land.river.south])for(let i=1;i<side.length;i++){const a=side[i-1],b=side[i],l=hypot(b[0]-a[0],b[1]-a[1]);if(max(Math.abs(a[0]),Math.abs(b[0]))>430)continue;for(let q=0;q<l;q+=8.5){const x=a[0]+(b[0]-a[0])*q/l+rnd()*3,z=a[1]+(b[1]-a[1])*q/l+(side===land.river.north?2:-2)+rnd()*2,h=8+rnd()*5;flora.crown(x,h*.55,z,3.6,h*.5,3.6,26,3,[.58,.78,.4])}}
 }
 const wind=flora.build(world,{tile:60})
 batch(works)
 return {wind,ripple,lamps,doors}
}
// The sign, 1024 x 840: a red-edged black shield in flames, the name in bone
// letters, the devil's face for the V.
export function drawSign(c,w,h){
 let s=7;const r=()=>(s=s*16807%2147483647)/2147483647
 const poly=(p,fill,stroke,lw=0)=>{c.beginPath();p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.closePath();if(stroke){c.lineJoin='miter';c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}if(fill){c.fillStyle=fill;c.fill()}}
 const flip=p=>[...p,...p.slice().reverse().map(([x,y])=>[1024-x,y])]
 c.clearRect(0,0,w,h)
 // Outline: wings of flame, the word's plate, the point below.
 const half=[[512,86],[330,84],[352,122],[238,118],[262,150],[208,178],[222,206],[156,192],[170,232],[118,270],[62,296],[30,344],[66,392],[52,462],[92,500],[112,610],[300,580],[448,572],[470,640],[512,806]]
 poly(flip(half),'#c81322','#c81322',22)
 const blaze=c.createLinearGradient(0,180,0,372);blaze.addColorStop(0,'#c21d16');blaze.addColorStop(.35,'#ee5a14');blaze.addColorStop(.7,'#fba01c');blaze.addColorStop(1,'#fce36a')
 for(const k of [0,1]){c.save();if(k){c.translate(1024,0);c.scale(-1,1)}c.beginPath();c.moveTo(70,356);for(let i=0;i<9;i++){const x=84+i*34,t=318-i*18-r()*26;c.quadraticCurveTo(x-10,t+46,x+4,t);c.quadraticCurveTo(x+14,t+56,x+30,t+58)}c.lineTo(400,330);c.closePath();c.fillStyle=blaze;c.fill();c.beginPath();c.moveTo(84,362);for(let i=0;i<9;i++){const x=96+i*33,t=344-i*13-r()*14;c.quadraticCurveTo(x-6,t+20,x+4,t);c.quadraticCurveTo(x+14,t+26,x+28,t+24)}c.lineTo(400,350);c.closePath();c.fillStyle='#fdd64a';c.fill();c.restore()}
 poly(flip([[512,96],[352,96],[376,134],[262,132],[318,196],[368,320],[512,330]]),'#0b0b0d');poly(flip([[512,190],[404,186],[420,320],[512,330]]),'#d81e1c');poly(flip([[512,196],[462,196],[470,330],[512,330]]),'#f6a21d')
 // The plate behind DEVIL, bowed up in the middle.
 c.beginPath();c.moveTo(66,356);c.quadraticCurveTo(512,280,958,356);c.lineTo(938,470);c.lineTo(958,500);c.lineTo(920,590);c.quadraticCurveTo(512,520,104,590);c.lineTo(66,500);c.lineTo(86,470);c.closePath();c.fillStyle='#0b0b0d';c.fill()
 poly(flip([[512,560],[462,560],[512,772]]),'#0b0b0d')
 const bone='#d9d2cb',word=(text,x,y,size,sx,curve=0)=>{c.fillStyle=bone;c.textAlign='center';c.textBaseline='alphabetic';[...text].forEach((t,i)=>{const q=i-(text.length-1)/2;c.save();c.translate(x+q*size*sx*.86,y+curve*q*q);c.rotate(curve*q*.012);c.scale(sx,1);c.font=`900 ${size}px "Rockwell Extra Bold","Rockwell Condensed","Rockwell",Georgia,serif`;c.fillText(t,0,0);c.restore()})}
 word('JERSEY',512,182,86,.72)
 c.save();c.fillStyle=bone;for(const [t,x,y,a] of [['D',172,556,.05],['E',326,540,.03],['I',724,540,-.03],['L',868,556,-.05]]){c.save();c.translate(x,y);c.rotate(-a);c.scale(.82,1.12);c.font='900 214px "Rockwell Extra Bold","Rockwell",Georgia,serif';c.textAlign='center';c.fillText(t,0,0);c.restore()}c.restore()
 c.beginPath();c.moveTo(270,616);c.quadraticCurveTo(512,556,754,616);c.lineTo(746,668);c.lineTo(758,722);c.quadraticCurveTo(512,668,266,722);c.lineTo(278,668);c.closePath();c.fillStyle='#0b0b0d';c.fill();c.lineWidth=15;c.strokeStyle='#c81322';c.stroke()
 word('COASTER',512,674,64,.86,2.6)
 // The face: flames round it, ears, horns, brow, eyes, nose, open mouth.
 c.save();c.translate(512,410)
 for(let i=0;i<26;i++){const a=i/26*6.283+r()*.1,q=150+r()*34;c.beginPath();c.moveTo(Math.cos(a-.14)*118,Math.sin(a-.14)*142);c.quadraticCurveTo(Math.cos(a-.05)*q,Math.sin(a-.05)*q*1.12,Math.cos(a+.1)*q,Math.sin(a+.1)*q*1.18);c.quadraticCurveTo(Math.cos(a+.12)*130,Math.sin(a+.12)*150,Math.cos(a+.2)*112,Math.sin(a+.2)*136);c.fillStyle=i%2?'#f58a1b':'#fbc02d';c.fill()}
 const both=f=>{f();c.save();c.scale(-1,1);f();c.restore()}
 both(()=>{c.beginPath();c.moveTo(96,-34);c.quadraticCurveTo(160,-96,150,-14);c.quadraticCurveTo(142,40,100,48);c.closePath();c.fillStyle='#5e0f14';c.fill();c.lineWidth=7;c.strokeStyle='#120507';c.stroke()})
 const skin=c.createLinearGradient(0,-150,0,160);skin.addColorStop(0,'#5a0d12');skin.addColorStop(.3,'#a5161a');skin.addColorStop(.62,'#dd3a1c');skin.addColorStop(1,'#f07a2a')
 c.beginPath();c.moveTo(0,-150);c.bezierCurveTo(74,-150,112,-94,110,-20);c.bezierCurveTo(108,46,84,104,34,168);c.quadraticCurveTo(0,186,-34,168);c.bezierCurveTo(-84,104,-108,46,-110,-20);c.bezierCurveTo(-112,-94,-74,-150,0,-150);c.fillStyle=skin;c.fill();c.lineWidth=8;c.strokeStyle='#120507';c.stroke()
 both(()=>{c.beginPath();c.moveTo(48,-86);c.bezierCurveTo(108,-96,128,-150,108,-186);c.bezierCurveTo(100,-140,74,-118,34,-112);c.closePath();c.fillStyle='#4b4d55';c.fill();c.lineWidth=6;c.strokeStyle='#0c0c0e';c.stroke()
  c.beginPath();c.moveTo(12,-22);c.quadraticCurveTo(50,-66,98,-56);c.quadraticCurveTo(62,-44,18,-4);c.closePath();c.fillStyle='#17060a';c.fill()
  c.beginPath();c.moveTo(20,-6);c.quadraticCurveTo(54,-36,84,-22);c.quadraticCurveTo(62,6,20,-6);c.fillStyle='#fcd65a';c.fill();c.lineWidth=4;c.stroke();c.beginPath();c.arc(50,-15,8,0,7);c.fillStyle='#7a1408';c.fill()
  c.beginPath();c.moveTo(16,8);c.quadraticCurveTo(34,34,16,44);c.quadraticCurveTo(8,40,6,30);c.fillStyle='#8c1414';c.fill();c.beginPath();c.moveTo(30,30);c.quadraticCurveTo(70,44,72,92);c.lineWidth=6;c.strokeStyle='#8c1414';c.stroke()})
 c.beginPath();c.moveTo(-54,62);c.quadraticCurveTo(0,40,54,62);c.quadraticCurveTo(48,132,0,146);c.quadraticCurveTo(-48,132,-54,62);c.fillStyle='#16060a';c.fill();c.fillStyle='#a82026';c.beginPath();c.ellipse(4,112,22,16,.2,0,7);c.fill()
 c.fillStyle='#f3ead2';for(let i=0;i<8;i++){const x=-46+i*13,k=i===1||i===6?26:14;c.beginPath();c.moveTo(x-6,58-Math.cos(x/40)*6);c.lineTo(x+6,58-Math.cos(x/40)*6);c.lineTo(x,58+k);c.fill()}for(let i=0;i<6;i++){const x=-32+i*12.8;c.beginPath();c.moveTo(x-6,134-Math.abs(x)*.3);c.lineTo(x+6,134-Math.abs(x)*.3);c.lineTo(x,116-Math.abs(x)*.2);c.fill()}
 c.restore()
}
