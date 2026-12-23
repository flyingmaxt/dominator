// The shapes Hydra's steel is made of, in three.js: cross-sections swept
// along the track, crossties, plates, handrails, and the paints and textures
// they share. Sizes are read off the player's front-row video with its lens
// fitted to the rails.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {frame} from './track.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
// From the middle to a rail's own: the frame behind the last car and the
// brake run in the video put them 1.39 m apart.
export const gauge=.695,railR=.085
export const spineTop=-.36,spineLow=-1.02           // the box spine, from the rails' tops
export const prep=list=>mergeGeometries(list.map(g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);return o}))
export const bx=(w,h,d,x=0,y=0,z=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);return g.translate(x,y,z)}
export const cy=(r,l,axis='y',x=0,y=0,z=0,seg=16,r2=r)=>{const g=new T.CylinderGeometry(r,r2,l,seg);if(axis==='x')g.rotateZ(pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
export const extrude=(points,depth,o={})=>new T.ExtrudeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p))),{depth,bevelEnabled:false,...o})
// A round bar through points.
export const tube=(points,r=.02,{seg=6,n=Math.max(8,points.length*5),closed=false}={})=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p),closed),n,r,seg,closed)

export function steel(st){
 const {M,B,beam,canvasTex,diamond,link,weather}=st
 // ---- Paints. Emerald track, blue-green columns, plum station steel.
 const greenC=0x34a058
 const paint=(color,o={},w={})=>weather(new T.MeshStandardMaterial({color,roughness:.42,metalness:.15,...o}),{scale:.6,amount:.06,streak:.16,rough:.1,grime:[.3,.32,.24],seed:7,...w})
 const spineM=paint(greenC),greenM=new T.MeshStandardMaterial({color:greenC,roughness:.45,metalness:.12}),greenL=new T.MeshStandardMaterial({color:0x42b066,roughness:.42,metalness:.12})
 const blueM=paint(0x1b91a6,{roughness:.46},{seed:4}),blueS=new T.MeshStandardMaterial({color:0x1b91a6,roughness:.46,metalness:.15})
 // The rails: green tubes, run bare and dark where the wheels go: on top,
 // outside and underneath.
 const railTex=canvasTex(256,4,(g,w,h)=>{
  g.fillStyle='#2f8f60';g.fillRect(0,0,w,h)
  // u from the inside round over the top, the outside and underneath.
  for(const [u,d] of [[.25,.13],[.5,.1],[.75,.1]]){const q=g.createLinearGradient((u-d)*w,0,(u+d)*w,0);for(const [k,c] of [[0,'rgba(40,44,43,0)'],[.18,'rgba(40,44,43,1)'],[.4,'rgba(66,70,70,1)'],[.5,'rgba(118,124,124,1)'],[.6,'rgba(66,70,70,1)'],[.82,'rgba(40,44,43,1)'],[1,'rgba(40,44,43,0)']])q.addColorStop(k,c);g.fillStyle=q;g.fillRect((u-d)*w,0,2*d*w,h)}
 })
 const railM=new T.MeshStandardMaterial({map:railTex,roughness:.34,metalness:.4})
 const plateM=new T.MeshStandardMaterial({map:diamond('#2b8a5a','#1f6d46','#4bb584'),roughness:.5,metalness:.1,envMapIntensity:.7})
 const plateY=new T.MeshStandardMaterial({map:diamond('#c2982f','#96731f','#dcb75a'),roughness:.55,metalness:.05,envMapIntensity:.5})
 const plateS=new T.MeshStandardMaterial({map:diamond('#8b8e90','#5f6264','#c4c8ca'),roughness:.4,metalness:.55,envMapIntensity:.8})
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xb1b5b7,.38,.75,null),grey=M(0x8f959a,.45,.35,null),conduit=M(0xa9adae,.45,.6,null),rubber=M(0x17181a,.88,.02,null),rust=M(0x7a4326,.75,.15,null),teal=M(0x18a9bd,.45,.05,null),cable=M(0x121314,.6,.1,null),dark=M(0x26292b,.55,.4,null),concrete=M(0xb7b2a7,.92,0),white=M(0xe6e8e7,.45,.1,null),orange=M(0xd96a1c,.5,.05,null),red=M(0xb81a1c,.45,.1,null)
 const meshM=link('#575c5e','#1d2021')
 // Bar grating, seen through: bearing bars across, twisted rods along.
 const grateTex=canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<16;i++){g.fillStyle='#33373a';g.fillRect(0,i*16,w,6);g.fillStyle='#565b5e';g.fillRect(0,i*16,w,2)}for(let i=0;i<4;i++){g.fillStyle='#45494c';g.fillRect(i*64,0,5,h)}},true)
 const grateM=new T.MeshStandardMaterial({map:grateTex,transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.6,metalness:.4})

 // ---- Frames along the track: p between the rails' tops, t forward, n up
 // from the rails, b to a rider's right.
 const frameAt=s=>{const f=frame(s),t=V(...f.t),n=V(...f.u);return {p:V(...f.p),t,n,b:t.clone().cross(n)}}
 const offs=(s,dn,dz=0)=>{const f=frameAt(s);return f.p.addScaledVector(f.n,dn).addScaledVector(f.b,dz)}
 const turnTo=new T.Matrix4(),facing=(o,f)=>o.quaternion.setFromRotationMatrix(turnTo.makeBasis(f.t,f.n,f.b))
 // A group that sits on the track at s: x forward, y up, z right.
 const seat=(s,p)=>{const f=frameAt(s),g=new T.Group();g.position.copy(f.p);facing(g,f);p.add(g);return g}
 const merged=(list,mat,parent,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
 // Extrude a closed cross-section (points as [up, across]) along the track;
 // flat gives each side its own normals and closes the ends.
 function sweep(a,b,shape,mat,{step=.5,flat=false,path=frameAt,u=1}={}){
  if(flat)shape=shape.flatMap((p,i)=>[p,shape[(i+1)%shape.length]])
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[],k=shape.length
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=path(s);shape.forEach(([dn,dz],j)=>{pos.push(f.p.x+f.n.x*dn+f.b.x*dz,f.p.y+f.n.y*dn+f.b.y*dz,f.p.z+f.n.z*dn+f.b.z*dz);uv.push(j/(k-1),(s-a)*u)})}
  for(let i=0;i<n;i++)for(let j=0;j<k;j+=flat?2:1){const a0=i*k+j,a1=i*k+(j+1)%k,b0=a0+k,b1=a1+k;idx.push(a0,b0,a1,a1,b0,b1)}
  if(flat)for(const i of [0,n]){const o=pos.length/3;for(let j=0;j<k;j+=2){const q=3*(i*k+j);pos.push(pos[q],pos[q+1],pos[q+2]);uv.push(0,0)}for(let j=1;j<k/2-1;j++)idx.push(...(i?[o,o+j+1,o+j]:[o,o+j,o+j+1]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m
 }
 // A flat band along the track between two edges, its texture at real size.
 function strip(p,a,b,e0,e1,mat=meshM,{scale=.4,step=1.2}={}){
  const edge=e=>typeof e==='function'?e:s=>offs(s,e[0],e[1]),q0=edge(e0),q1=edge(e1)
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,q=q0(s),r=q1(s);pos.push(q.x,q.y,q.z,r.x,r.y,r.z);uv.push(0,(s-a)/scale,q.distanceTo(r)/scale,(s-a)/scale)}
  for(let i=0;i<n;i++){const o=2*i;idx.push(o,o+2,o+1,o+1,o+2,o+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.receiveShadow=true;p.add(m);return m
 }
 const ring=(r,cz,dn,seg=12)=>Array.from({length:seg},(_,i)=>{const a=i/seg*pi*2;return [dn+Math.sin(a)*r,cz+Math.cos(a)*r]})
 // A rail's: from the inside over the top, outside and underneath, closed.
 const railRing=(side,seg=12)=>Array.from({length:seg+1},(_,i)=>{const a=i/seg*pi*2;return [-railR+Math.sin(a)*railR,side*(gauge-Math.cos(a)*railR)]})
 const rect=(n0,n1,z0,z1)=>[[n1,z0],[n1,z1],[n0,z1],[n0,z0]]
 const spineShape=[[spineTop,-.37],[spineTop,.37],[spineLow,.3],[spineLow,-.3]]
 // A left rail is wound the other way round.
 const rails=(p,a,b,step,mat=railM)=>{for(const side of [-1,1])p.add(sweep(a,b,side>0?railRing(1).reverse().map((q,i,l)=>q):railRing(-1),mat,{step}))}
 // Diamond plate with its pattern at real size, level.
 function plate(p,x0,x1,z0,z1,top,t=.05,mat=plateM,tile=.4){
  const w=x1-x0,d=z1-z0,g=new T.BoxGeometry(w,t,d),uv=g.attributes.uv,n=g.attributes.normal
  for(let i=0;i<uv.count;i++){const sx=Math.abs(n.getX(i))>.5?d:w,sy=Math.abs(n.getY(i))>.5?d:t;uv.setXY(i,uv.getX(i)*sx/tile,uv.getY(i)*sy/tile)}
  const o=new T.Mesh(g,mat);o.position.set((x0+x1)/2,top-t/2,(z0+z1)/2);o.castShadow=o.receiveShadow=true;p.add(o);return o
 }
 // Crossties: one plate over the spine's top, flat in the middle and straight
 // up to both rails.
 const g0=gauge-.03
 const wing=[[-g0,-.045],[-.13,-.215],[.13,-.215],[g0,-.045],[g0,-.17],[.42,-.36],[.37,-.42],[-.37,-.42],[-.42,-.36],[-g0,-.17]]
 const tieG=extrude(wing,.026).rotateY(pi/2).translate(-.013,0,0)
 // On the lift each half stands beside the chain's channel, wider at the rail.
 const half=[[.13,-.36],[.13,-.13],[.26,-.2],[.42,-.13],[g0,-.03],[g0,-.2],[.37,-.42],[.13,-.42]]
 const liftTieG=prep([extrude(half,.026),extrude(half.map(([x,y])=>[-x,y]).reverse(),.026)]).rotateY(pi/2).translate(-.013,0,0)
 const tie=(s,p,m=spineM,g=tieG)=>{const f=frameAt(s),o=new T.Mesh(g,m);o.position.copy(f.p);facing(o,f);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 // Two lengths of track bolted together: end plates, their ties, the bolts.
 const spliceG=prep([bx(.028,.8,.86,-.016,-.69),bx(.028,.8,.86,.016,-.69)]),boltG=prep([-1,1].flatMap(k=>[-.44,-.6,-.78,-.94].map(y=>cy(.022,.12,'x',0,y,k*.395,6))))
 function splice(s,p,m=spineM){const j=seat(s,p);for(const [g,mm] of [[spliceG,m],[boltG,zinc]]){const o=new T.Mesh(g,mm);o.castShadow=o.receiveShadow=true;j.add(o)}tie(s-.045,p,m);tie(s+.045,p,m)}
 // A handrail of three round rails along points, posts at every so many.
 const hs=[.38,.74,1.1]
 function handrail(p,x0,x1,y,z,{post=1.5,mat=greenL,toe=0,heights=hs}={}){
  for(const h of heights)beam(p,mat,[x0,y+h,z],[x1,y+h,z],h>1?.05:.042,h>1?.05:.042,{round:true})
  const n=Math.max(1,Math.round((x1-x0)/post)),top=Math.max(...heights)
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;beam(p,mat,[x,y-.1,z],[x,y+top,z],.05,.05,{round:true})}
  if(toe)B(p,mat,(x0+x1)/2,y+.05,z+toe*.03,x1-x0,.11,.012)
 }
 function cross(p,x,y,z0,z1,{mat=greenL,heights=hs}={}){for(const h of heights)beam(p,mat,[x,y+h,z0],[x,y+h,z1],.045,.045,{round:true})}
 // An I-beam from a to b, web upright.
 function ibeam(p,mat,a,b,h=.3,w=.2,t=.02){
  a=Array.isArray(a)?V(...a):a;b=Array.isArray(b)?V(...b):b
  const l=a.distanceTo(b),x=b.clone().sub(a).normalize(),g=new T.Group();g.position.copy(a).add(b).multiplyScalar(.5)
  const side=Math.abs(x.y)>.95?V(0,0,1):V(0,1,0).cross(x).normalize(),y=x.clone().cross(side).negate()
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)));p.add(g)
  B(g,mat,0,0,0,l,h-2*t,t);B(g,mat,0,h/2-t/2,0,l,t,w);B(g,mat,0,-h/2+t/2,0,l,t,w);return g
 }
 return {...st,greenC,paint,spineM,greenM,greenL,blueM,blueS,railM,plateM,plateY,plateS,chrome,zinc,grey,conduit,rubber,rust,teal,cable,dark,concrete,white,orange,red,meshM,grateM,frameAt,offs,facing,seat,merged,sweep,strip,ring,rect,rails,spineShape,plate,tie,tieG,liftTieG,splice,handrail,cross,ibeam,heights:hs}
}
