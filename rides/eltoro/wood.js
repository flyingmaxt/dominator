// The shapes El Toro is made of, in three.js: planks and timbers drawn as
// instances with their grain at true size, cross-sections swept along the
// track, handrails, and the paints and textures they share.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {frame} from './track.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
export const prep=list=>mergeGeometries(list.map(g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);return o}))
export const bx=(w,h,d,x=0,y=0,z=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);return g.translate(x,y,z)}
export const cy=(r,l,axis='y',x=0,y=0,z=0,seg=16,r2=r)=>{const g=new T.CylinderGeometry(r,r2,l,seg);if(axis==='x')g.rotateZ(pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
export const extrude=(points,depth,o={})=>new T.ExtrudeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p))),{depth,bevelEnabled:false,...o})
export const tube=(points,r=.02,{seg=6,n=Math.max(8,points.length*5),closed=false}={})=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p),closed),n,r,seg,closed)

// Weathered wood, grain along v; gray: how far the sun has bleached it.
export function grain(canvasTex,rnd,{base=[150,140,126],dark=[96,86,74],knots=9,boards=0,edge='rgba(30,24,18,.8)'}={}){
 const t=canvasTex(256,1024,(g,w,h)=>{
  g.fillStyle=`rgb(${base})`;g.fillRect(0,0,w,h)
  for(let i=0;i<520;i++){const x=rnd()*w,k=rnd(),c=k<.6?dark:[base[0]+26,base[1]+24,base[2]+20];g.strokeStyle=`rgba(${c},${.05+rnd()*.2})`;g.lineWidth=.5+rnd()*2.4;g.beginPath();const y0=rnd()*h,l=120+rnd()*700,b=(rnd()-.5)*9;for(const o of [-h,0]){g.moveTo(x,y0+o);g.bezierCurveTo(x+b,y0+o+l*.3,x-b,y0+o+l*.6,x+b*.4,y0+o+l)}g.stroke()}
  for(let i=0;i<knots;i++){const x=rnd()*w,y=rnd()*h,r=3+rnd()*6,q=g.createRadialGradient(x,y,0,x,y,r*2);q.addColorStop(0,`rgba(${dark.map(v=>v*.55|0)},.85)`);q.addColorStop(.5,`rgba(${dark},.5)`);q.addColorStop(1,`rgba(${dark},0)`);g.fillStyle=q;g.save();g.translate(x,y);g.scale(1,1.8);g.translate(-x,-y);g.fillRect(x-r*2,y-r*2,r*4,r*4);g.restore()}
  // Checks: thin dark cracks along the grain.
  for(let i=0;i<34;i++){g.strokeStyle=`rgba(${dark.map(v=>v*.4|0)},${.35+rnd()*.4})`;g.lineWidth=.8+rnd();const x=rnd()*w,y=rnd()*h,l=30+rnd()*160;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*4,y+l);g.stroke()}
  if(boards){const d=w/boards;for(let i=0;i<boards;i++){const v=(rnd()-.5)*.24;g.fillStyle=v>0?`rgba(255,248,232,${v})`:`rgba(20,14,8,${-v})`;g.fillRect(i*d,0,d,h);g.fillStyle=edge;g.fillRect(i*d-1.4,0,2.8,h);for(const y of [60,h/2+40]){g.fillStyle='rgba(40,30,24,.8)';g.beginPath();g.arc(i*d+d*.25,y,2.2,0,7);g.arc(i*d+d*.75,y,2.2,0,7);g.fill()}}}
 },true)
 t.anisotropy=8;return t
}

export function wood(st){
 const {M,B,beam,canvasTex,rnd,diamond,link}=st
 // ---- Timber as instances: a board from a to b, w wide and d deep, its grain
 // along it. The boards of a stretch of ground share a draw.
 const timberTex=grain(canvasTex,rnd),freshTex=grain(canvasTex,rnd,{base:[140,96,66],dark:[78,46,30],knots:6})
 const timber=(map,key,o={})=>{
  const m=new T.MeshStandardMaterial({map,roughness:.9,metalness:0,envMapIntensity:.55,...o})
  m.onBeforeCompile=sh=>{
   sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   #ifdef USE_INSTANCING
   {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),lp=position*sc,an=abs(normal);
    float off=fract(sin(dot(instanceMatrix[3].xyz,vec3(12.99,78.23,37.72)))*4375.5);
    vMapUv=an.y>.5?lp.xz/.5+off:vec2((an.x>.5?lp.z:lp.x)/.42+off*7.,lp.y/2.2+off*3.);}
   #endif`)
  }
  m.customProgramCacheKey=()=>'timber'+key;return m
 }
 const grayM=timber(timberTex,'g'),brownM=timber(freshTex,'g')
 const cube=new T.BoxGeometry(1,1,1),up=V(0,1,0),dir=V(),mid=V(),q=new T.Quaternion(),size=V(),m4=new T.Matrix4(),ax=V(),az=V(),col=new T.Color()
 // Boards of one kind. face: the direction its wide side looks at.
 function lumber({mat=grayM,tile=40,shadow=true,tint=[.74,.7,.65],vary=.28}={}){
  const tiles=new Map();let count=0
  const put=(matrix,x,z,k=1)=>{const key=Math.floor(x/tile)+','+Math.floor(z/tile);if(!tiles.has(key))tiles.set(key,[]);const v=1-vary*.6+vary*rnd();tiles.get(key).push([matrix,v*k]);count++}
  const board=(a,b,w,d,face=null,k=1)=>{
   dir.subVectors(b,a);const len=dir.length();if(len<.02)return;dir.divideScalar(len);mid.addVectors(a,b).multiplyScalar(.5)
   if(face){az.copy(face).addScaledVector(dir,-face.dot(dir)).normalize();ax.crossVectors(dir,az);m4.makeBasis(ax,dir,az)}else m4.makeRotationFromQuaternion(q.setFromUnitVectors(up,dir))
   m4.scale(size.set(w,len,d)).setPosition(mid);put(m4.clone(),mid.x,mid.z,k)
  }
  const build=(parent,{noAO=false}={})=>{
   const out=[]
   for(const list of tiles.values()){
    const o=new T.InstancedMesh(cube,mat,list.length);o.castShadow=shadow;o.receiveShadow=true;if(noAO)o.userData.noAO=true
    list.forEach(([m,v],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,col.setRGB(tint[0]*v,tint[1]*v,tint[2]*v))});o.computeBoundingSphere();o.userData.keep=true;parent.add(o);out.push(o)
   }
   return out
  }
  return {board,put,build,get count(){return count}}
 }
 // ---- Paints and textures.
 const paint=(color,o={},w={})=>st.weather(new T.MeshStandardMaterial({color,roughness:.5,metalness:.2,...o}),{scale:.6,amount:.08,streak:.2,rough:.12,grime:[.34,.27,.2],seed:7,...w})
 // The rails from above: brown planks either side of the steel strap, bolt
 // heads along both edges. u from the inside to the outside.
 const railTex=canvasTex(256,1024,(g,w,h)=>{
  g.fillStyle='#634631';g.fillRect(0,0,w,h)
  for(let i=0;i<500;i++){g.strokeStyle=rnd()<.5?`rgba(150,84,40,${.1+rnd()*.25})`:`rgba(38,20,14,${.1+rnd()*.3})`;g.lineWidth=.6+rnd()*2;const x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+(rnd()-.5)*6,y+60+rnd()*260);g.stroke()}
  // Toward the inside a brown plank with the bolts, outside it the strap:
  // rusty edges, gray where the wheels run.
  const e0=.47*w,s0=.545*w,s1=.87*w,rust=(x0,x1)=>{const q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'#8a4f22');q.addColorStop(.5,'#b0702f');q.addColorStop(1,'#8d5126');g.fillStyle=q;g.fillRect(x0,0,x1-x0,h)}
  rust(e0,s0);rust(s1,w)
  for(let i=0;i<220;i++){const inner=rnd()<.4,x=inner?e0+rnd()*(s0-e0):s1+rnd()*(w-s1);g.fillStyle=`rgba(${rnd()<.45?'66,34,20':'206,150,84'},${.08+rnd()*.26})`;g.fillRect(x,rnd()*h,1+rnd()*3,14+rnd()*140)}
  const r=g.createLinearGradient(s0,0,s1,0);for(const [k,c] of [[0,'#6b4c3c'],[.1,'#6d6262'],[.3,'#74737a'],[.55,'#80828b'],[.85,'#716d72'],[1,'#70503e']])r.addColorStop(k,c);g.fillStyle=r;g.fillRect(s0,0,s1-s0,h)
  for(let i=0;i<260;i++){g.fillStyle=`rgba(${rnd()<.45?'104,62,42':'172,176,186'},${.04+rnd()*.11})`;g.fillRect(s0+rnd()*(s1-s0),rnd()*h,1+rnd()*3,30+rnd()*220)}
  g.fillStyle='rgba(24,14,10,.85)';g.fillRect(e0-2,0,3,h);g.fillRect(e0,h*.31,w-e0,3);g.fillRect(0,h*.72,e0,2.5)
  for(let i=0;i<4;i++)for(const [u,o] of [[.17+i%2*.12,0],[.505,.13],[.935,.13]]){const x=u*w,y=(i+.5+o)*h/4;g.fillStyle='rgba(24,12,8,.6)';g.beginPath();g.arc(x+1.5,y+2,8,0,7);g.fill();g.fillStyle='#94745a';g.beginPath();g.arc(x,y,6.5,0,7);g.fill();g.fillStyle='#b99f86';g.beginPath();g.arc(x-1.6,y-1.8,2.6,0,7);g.fill()}
 },true);railTex.anisotropy=8
 // Their sides: the layers of plank the stack is glued up from.
 const stackTex=canvasTex(256,512,(g,w,h)=>{const n=8,d=w/n;for(let i=0;i<n;i++){const v=.8+rnd()*.4;g.fillStyle=`rgb(${90*v|0},${64*v|0},${47*v|0})`;g.fillRect(i*d,0,d,h);for(let j=0;j<26;j++){g.fillStyle=`rgba(${rnd()<.5?'30,16,10':'160,104,70'},${rnd()*.2})`;g.fillRect(i*d+rnd()*d,rnd()*h,1+rnd()*2,30+rnd()*200)}g.fillStyle='rgba(18,10,6,.75)';g.fillRect(i*d-1,0,2.5,h)}},true)
 const railM=new T.MeshStandardMaterial({map:railTex,roughness:.52,metalness:.1,envMapIntensity:.5}),stackM=new T.MeshStandardMaterial({map:stackTex,roughness:.82,metalness:0})
 const deckM=new T.MeshStandardMaterial({map:grain(canvasTex,rnd,{base:[116,98,82],dark:[58,46,36],boards:5}),roughness:.92,envMapIntensity:.5}),capM=new T.MeshStandardMaterial({map:timberTex,color:0x968c80,roughness:.9,envMapIntensity:.55}),floorM=new T.MeshStandardMaterial({map:grain(canvasTex,rnd,{base:[150,110,82],dark:[84,54,38],boards:4}),roughness:.86,envMapIntensity:.55})
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xb4b2ac,.42,.5,null),grey=M(0x8f959a,.45,.35,null),conduit=M(0xa9adae,.45,.6,null),rubber=M(0x141516,.9,.02,null),cable=M(0x3a3d40,.5,.6,null),dark=M(0x26292b,.55,.4,null),concrete=M(0xb7b2a7,.92,0),white=M(0xe6e8e7,.45,.1,null),yellow=paint(0xe0a010,{roughness:.55,metalness:.05}),redSteel=paint(0x8e4a3a,{roughness:.55},{amount:.14,seed:3}),beamRed=paint(0xc05e36,{roughness:.5},{amount:.1,seed:5}),motorY=paint(0xdcb878,{roughness:.45}),green=M(0x1fae8a,.42,.05,null),blue=M(0x2a5c8f,.5,.2,null),galv=paint(0xa4a8a8,{metalness:.6,roughness:.42},{seed:9})
 const meshM=link('#8d9294','#2a2e30')
 const plateS=new T.MeshStandardMaterial({map:diamond('#8b8e90','#5f6264','#c4c8ca'),roughness:.4,metalness:.55,envMapIntensity:.8})
 const grateTex=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<16;i++){g.fillStyle='#4b5053';g.fillRect(0,i*16,w,6);g.fillStyle='#7d8285';g.fillRect(0,i*16,w,2)}for(let i=0;i<4;i++){g.fillStyle='#63686b';g.fillRect(i*64,0,5,h)}},true)
 const grateM=new T.MeshStandardMaterial({map:grateTex,transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.6,metalness:.4})

 // ---- Frames along the track: p between the rails' tops, t forward, n up
 // from the rails, b to a rider's right; h: b laid level.
 const frameAt=s=>{const f=frame(s),t=V(...f.t),n=V(...f.u),b=t.clone().cross(n);return {p:V(...f.p),t,n,b,h:V(-t.z,0,t.x).normalize()}}
 const offs=(s,dn,dz=0)=>{const f=frameAt(s);return f.p.addScaledVector(f.n,dn).addScaledVector(f.b,dz)}
 const turnTo=new T.Matrix4(),facing=(o,f)=>o.quaternion.setFromRotationMatrix(turnTo.makeBasis(f.t,f.n,f.b))
 // A group that sits on the track at s: x forward, y up, z right.
 const seat=(s,p)=>{const f=frameAt(s),g=new T.Group();g.position.copy(f.p);facing(g,f);p.add(g);return g}
 const merged=(list,mat,parent,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
 // A band between two lines that run along the track, e0 and e1 giving a point
 // for each s; u across and v along at real size.
 function ribbon(a,b,e0,e1,mat,{step=1,across=1,along=2.2,shadow=true}={}){
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,p=e0(s),r=e1(s);pos.push(p.x,p.y,p.z,r.x,r.y,r.z);uv.push(0,(s-a)/along,across===1?1:p.distanceTo(r)/across,(s-a)/along)}
  for(let i=0;i<n;i++){const o=2*i;idx.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=true;m.userData.keep=true;return m
 }
 // A closed cross-section [up, across] swept along the track, each side flat;
 // shape may depend on s.
 function sweep(a,b,shape,mat,{step=.75,path=frameAt,along=2.2,across=.42,shadow=true}={}){
  const fn=typeof shape==='function'?shape:()=>shape,n=Math.max(1,Math.ceil((b-a)/step)),k=fn(a).length,pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){
   const s=a+(b-a)*i/n,f=path(s),q=fn(s);let run=0
   for(let j=0;j<k;j++)for(const e of [j,(j+1)%k]){const [dn,dz]=q[e];pos.push(f.p.x+f.n.x*dn+f.b.x*dz,f.p.y+f.n.y*dn+f.b.y*dz,f.p.z+f.n.z*dn+f.b.z*dz);if(e!==j||k===1)run+=Math.hypot(q[j][0]-dn,q[j][1]-dz);uv.push(run/across,(s-a)/along)}
  }
  const w=2*k;for(let i=0;i<n;i++)for(let j=0;j<w;j+=2){const o=i*w+j;idx.push(o,o+w,o+1,o+1,o+w,o+w+1)}
  const o0=pos.length/3;for(const i of [0,n]){const o=pos.length/3;for(let j=0;j<k;j++){const t=3*(i*w+2*j);pos.push(pos[t],pos[t+1],pos[t+2]);uv.push(j/k,0)}for(let j=1;j<k-1;j++)idx.push(...(i?[o,o+j+1,o+j]:[o,o+j,o+j+1]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=true;m.userData.keep=true;return m
 }
 const rect=(n0,n1,z0,z1)=>[[n1,z0],[n1,z1],[n0,z1],[n0,z0]]
 // A pipe railing along points on the floor: posts, a top and a middle rail,
 // pickets between when asked.
 function railing(p,pts,{h=1.07,mat=zinc,post=1.6,mid=[.12],pickets=0,r=.045}={}){
  for(let i=1;i<pts.length;i++){
   const a=V(...pts[i-1]),b=V(...pts[i]),l=a.distanceTo(b),n=Math.max(1,Math.round(l/post)),at=k=>a.clone().lerp(b,k)
   for(const y of [h,...mid])beam(p,mat,at(0).setY(a.y+y),at(1).setY(b.y+y),y===h?r:r*.75,y===h?r:r*.75,{round:true})
   for(let k=i===1?0:1;k<=n;k++){const q=at(k/n);beam(p,mat,q,q.clone().setY(q.y+h),r,r,{round:true})}
   if(pickets){const m=Math.floor(l/pickets);for(let k=1;k<m;k++){const q=at(k/m);beam(p,mat,q.clone().setY(q.y+mid[0]),q.clone().setY(q.y+h),.016,.016,{round:true,shadow:false})}}
  }
 }
 return {...st,lumber,grayM,brownM,railM,stackM,deckM,capM,floorM,timberTex,freshTex,paint,chrome,zinc,grey,conduit,rubber,cable,dark,concrete,white,yellow,redSteel,beamRed,motorY,green,blue,galv,meshM,plateS,grateM,frameAt,offs,facing,seat,merged,ribbon,sweep,rect,railing}
}
