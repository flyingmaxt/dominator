// Building along a track, in three.js: cross-sections swept along a ride's
// curve, bands, groups that sit on the rail, handrails, and small solids to
// melt into one. along(st,frame) gives the set for a ride: st is its stage
// (stage.js), frame(s) its curve as {p,t,u}.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V} from './stage.js'

const pi=Math.PI
export const prep=list=>mergeGeometries(list.map(g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);return o}))
export const bx=(w,h,d,x=0,y=0,z=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);return g.translate(x,y,z)}
export const cy=(r,l,axis='y',x=0,y=0,z=0,seg=16,r2=r)=>{const g=new T.CylinderGeometry(r,r2,l,seg);if(axis==='x')g.rotateZ(pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
export const extrude=(points,depth,o={})=>new T.ExtrudeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p))),{depth,bevelEnabled:false,...o})
export const tube=(points,r=.02,{seg=6,n=Math.max(8,points.length*5),closed=false}={})=>new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p),closed),n,r,seg,closed)
export const rect=(n0,n1,z0,z1)=>[[n1,z0],[n1,z1],[n0,z1],[n0,z0]]

export function along(st,frame){
 const {beam}=st
 // Frames along the track: p on the rail, t forward, n up from it, b to a
 // rider's right; h: b laid level.
 const frameAt=s=>{const f=frame(s),t=V(...f.t),n=V(...f.u);return {p:V(...f.p),t,n,b:t.clone().cross(n),h:V(-t.z,0,t.x).normalize()}}
 const offs=(s,dn,dz=0)=>{const f=frameAt(s);return f.p.addScaledVector(f.n,dn).addScaledVector(f.b,dz)}
 const turnTo=new T.Matrix4(),facing=(o,f)=>o.quaternion.setFromRotationMatrix(turnTo.makeBasis(f.t,f.n,f.b))
 // A group that sits on the track at s: x forward, y up, z right.
 const seat=(s,p)=>{const f=frameAt(s),g=new T.Group();g.position.copy(f.p);facing(g,f);p.add(g);return g}
 const merged=(list,mat,parent,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
 const geometry=(pos,uv,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
 const kept=(g,mat,shadow)=>{const m=new T.Mesh(g,mat);m.castShadow=shadow;m.receiveShadow=true;m.userData.keep=true;return m}
 // A band between two lines that run along the track, e0 and e1 giving a point
 // for each s; u across and v along at real size.
 function ribbon(a,b,e0,e1,mat,{step=1,across=1,along=2.2,shadow=true}={}){
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,p=e0(s),r=e1(s);pos.push(p.x,p.y,p.z,r.x,r.y,r.z);uv.push(0,(s-a)/along,p.distanceTo(r)/across,(s-a)/along)}
  for(let i=0;i<n;i++){const o=2*i;idx.push(o,o+1,o+2,o+1,o+3,o+2)}
  return kept(geometry(pos,uv,idx),mat,shadow)
 }
 // A closed cross-section [up, across] swept along the track, each side flat;
 // shape may depend on s; at: the places to cut it at instead of even steps.
 function sweep(a,b,shape,mat,{step=.75,at=null,path=frameAt,along=2.2,across=.42,shadow=true}={}){
  const fn=typeof shape==='function'?shape:()=>shape,n=at?at.length-1:Math.max(1,Math.ceil((b-a)/step)),k=fn(a).length,pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){
   const s=at?at[i]:a+(b-a)*i/n,f=path(s),q=fn(s);let run=0
   for(let j=0;j<k;j++)for(const e of [j,(j+1)%k]){const [dn,dz]=q[e];pos.push(f.p.x+f.n.x*dn+f.b.x*dz,f.p.y+f.n.y*dn+f.b.y*dz,f.p.z+f.n.z*dn+f.b.z*dz);if(e!==j||k===1)run+=Math.hypot(q[j][0]-dn,q[j][1]-dz);uv.push(run/across,(s-a)/along)}
  }
  const w=2*k;for(let i=0;i<n;i++)for(let j=0;j<w;j+=2){const o=i*w+j;idx.push(o,o+1,o+w,o+1,o+w+1,o+w)}
  for(const i of [0,n]){const o=pos.length/3,t=path(at?at[i]:a+(b-a)*i/n).t;for(let j=0;j<k;j++){const t=3*(i*w+2*j);pos.push(pos[t],pos[t+1],pos[t+2]);uv.push(j/k,0)}const v=k=>V(pos[3*(o+k)],pos[3*(o+k)+1],pos[3*(o+k)+2])
   for(const [p,q,r] of T.ShapeUtils.triangulateShape(fn(a).map(([y,x])=>new T.Vector2(x,y)),[])){const out=v(q).sub(v(p)).cross(v(r).sub(v(p))).dot(t)*(i?1:-1)>0;idx.push(...(out?[o+p,o+q,o+r]:[o+p,o+r,o+q]))}}
  return kept(geometry(pos,uv,idx),mat,shadow)
 }
 // A round bar along the track, dn up and dz across from the middle.
 function bar(a,b,r,dn,dz,mat,{step=.5,seg=10,twist=0}={}){
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],nor=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=frameAt(s),z=typeof dz==='function'?dz(s):dz,y=typeof dn==='function'?dn(s):dn
   for(let j=0;j<=seg;j++){const q=j/seg*pi*2+twist,c=Math.cos(q),e=Math.sin(q),nx=f.b.x*c+f.n.x*e,ny=f.b.y*c+f.n.y*e,nz=f.b.z*c+f.n.z*e;pos.push(f.p.x+f.n.x*y+f.b.x*z+nx*r,f.p.y+f.n.y*y+f.b.y*z+ny*r,f.p.z+f.n.z*y+f.b.z*z+nz*r);nor.push(nx,ny,nz);uv.push(j/seg,(s-a)/2)}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const o=i*(seg+1)+j,q=o+seg+1;idx.push(o,q,o+1,o+1,q,q+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.userData.keep=true;return m
 }
 // A pipe railing along points on the floor: posts, a top and a middle rail,
 // pickets between when asked.
 function railing(p,pts,{h=1.07,mat,post=1.6,mid=[.12],pickets=0,r=.045,pr=.016}={}){
  for(let i=1;i<pts.length;i++){
   const a=V(...pts[i-1]),b=V(...pts[i]),l=a.distanceTo(b),n=Math.max(1,Math.round(l/post)),at=k=>a.clone().lerp(b,k)
   for(const y of [h,...mid])beam(p,mat,at(0).setY(a.y+y),at(1).setY(b.y+y),y===h?r:r*.75,y===h?r:r*.75,{round:true})
   for(let k=i===1?0:1;k<=n;k++){const q=at(k/n);beam(p,mat,q,q.clone().setY(q.y+h),r,r,{round:true})}
   if(pickets){const m=Math.floor(l/pickets);for(let k=1;k<m;k++){const q=at(k/m);beam(p,mat,q.clone().setY(q.y+mid[0]),q.clone().setY(q.y+h),pr,pr,{round:true,shadow:false})}}
  }
 }
 return {...st,frameAt,offs,facing,seat,merged,ribbon,sweep,bar,rect,railing}
}
