// Shapes for things that are built rather than bought: skins lofted through
// sections, tubes, patches of a surface, and many pieces melted into one.
import * as T from 'three'
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI

// The middle of a ring of points.
const cen=r=>{const c=V();for(const p of r)c.add(V(...p));return c.divideScalar(r.length)}
// A skin through sections of the same point count, capped at both ends.
export function loft(rings){
 const n=rings[0].length,pos=[],idx=[],at=i=>V(pos[3*i],pos[3*i+1],pos[3*i+2])
 const face=(tri,out)=>{const [a,b,c]=tri.map(at);if(b.clone().sub(a).cross(c.clone().sub(a)).dot(out)<0)tri.reverse();idx.push(...tri)}
 for(const r of rings)for(const p of r)pos.push(p[0],p[1],p[2])
 const h=Math.floor(rings.length/2),mid=rings[h],c0=cen(mid),axis=cen(rings[Math.min(rings.length-1,h+1)]).sub(cen(rings[Math.max(0,h-1)])),area=V()
 mid.forEach((p,j)=>area.add(V(...p).sub(c0).cross(V(...mid[(j+1)%n]).sub(c0))))
 const flip=area.dot(axis)<0
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;if(flip)idx.push(a,a+n,b,b,a+n,b+n);else idx.push(a,b,a+n,b,b+n,a+n)}
 for(const [ri,nb] of [[0,1],[rings.length-1,rings.length-2]]){
  const r=rings[ri],out=cen(r).sub(cen(rings[nb])),base=pos.length/3
  for(const p of r)pos.push(...p)
  const c=cen(r);pos.push(c.x,c.y,c.z);for(let j=0;j<n;j++)face([base+n,base+j,base+(j+1)%n],out)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// Round off a closed polygon's corners.
export const chaikin=(pts,times=2)=>{for(let k=0;k<times;k++){const o=[];pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];o.push(p.map((v,j)=>.75*v+.25*q[j]),p.map((v,j)=>.25*v+.75*q[j]))});pts=o}return pts}
// A tube along a curve with radius r(t), its ends closed.
export function pipe(pts,r,seg=32,rs=10){
 const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),fr=curve.computeFrenetFrames(seg,false),rings=[]
 for(let i=0;i<=seg;i++){
  const t=i/seg,p=curve.getPointAt(t),N=fr.normals[i],B=fr.binormals[i],rad=typeof r==='function'?r(t):r,ring=[]
  for(let j=0;j<rs;j++){const a=2*pi*j/rs;ring.push([p.x+rad*(Math.cos(a)*N.x+Math.sin(a)*B.x),p.y+rad*(Math.cos(a)*N.y+Math.sin(a)*B.y),p.z+rad*(Math.cos(a)*N.z+Math.sin(a)*B.z)])}
  rings.push(ring)
 }
 return loft(rings)
}
// A surface patch: f(u,v) for u and v from 0 to 1.
export function patch(f,nu,nv){
 const pos=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...f(i/nu,j/nv))
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// One geometry out of many: [geometry, matrix].
export function merged(parts){
 return mergeGeometries(parts.map(([g,m])=>{
  const q=g.index?g.toNonIndexed():g.clone()
  for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k)
  if(m)q.applyMatrix4(m)
  return q
 }))
}
export const crisp=(g,deg=34)=>toCreasedNormals(g,deg*pi/180)
export const place=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz))
// A smooth way through keys [t, a, b, ...]: returns f(t) -> [a, b, ...].
export function through(keys){
 const n=keys.length,w=keys[0].length-1,slope=(i,k)=>{const a=keys[Math.max(0,i-1)],b=keys[Math.min(n-1,i+1)];return (b[k]-a[k])/(b[0]-a[0])}
 const rising=keys[n-1][0]>keys[0][0]
 return t=>{
  let i=0;while(i<n-2&&(rising?t>keys[i+1][0]:t<keys[i+1][0]))i++
  const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(t-a[0])/h)),u2=u*u,u3=u2*u
  return Array.from({length:w},(_,k)=>(2*u3-3*u2+1)*a[k+1]+(u3-2*u2+u)*h*slope(i,k+1)+(3*u2-2*u3)*b[k+1]+(u3-u2)*h*slope(i+1,k+1))
 }
}
// The same shape seen in a mirror across z.
export function mirrored(g){
 const o=g.index?g.toNonIndexed():g.clone()
 for(const [k,s] of [['position',1],['normal',1]]){const a=o.attributes[k];if(a)for(let i=0;i<a.count;i++)a.setZ(i,-s*a.getZ(i))}
 for(const k of Object.keys(o.attributes)){const a=o.attributes[k],w=a.itemSize;for(let i=0;i<a.count;i+=3)for(let c=0;c<w;c++){const q=a.getComponent(i+1,c);a.setComponent(i+1,c,a.getComponent(i+2,c));a.setComponent(i+2,c,q)}}
 return o
}
// Turn an open skin so that it faces away from a point or along a direction.
export function facing(g,out,from=null){
 const p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,at=i=>V().fromBufferAttribute(p,ix?ix.getX(i):i);let sum=0
 for(let i=0;i<n;i+=3){const a=at(i),b=at(i+1),c=at(i+2),m=b.clone().sub(a).cross(c.clone().sub(a));sum+=m.dot(from?a.clone().add(b).add(c).divideScalar(3).sub(V(...from)):V(...out))}
 if(sum<0){
  if(ix)for(let i=0;i<n;i+=3){const q=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,q)}
  else for(let i=0;i<n;i+=3){const q=at(i),r=at(i+1);p.setXYZ(i,r.x,r.y,r.z);p.setXYZ(i+1,q.x,q.y,q.z)}
  g.computeVertexNormals()
 }
 return g
}
