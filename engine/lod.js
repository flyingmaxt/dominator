// Coarser versions of a shape, for far away and for shadows, and static parts
// joined into fewer draws. The coarse versions reuse the same vertices: their
// triangles are appended to the index, and each draw picks its stretch of it
// from the distance to whichever camera is drawing.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Numbers to small ids, without strings.
function numbering(n,words){
 let size=1;while(size<n*2)size*=2
 const table=new Int32Array(size).fill(-1),keys=new Int32Array(n*words)
 let count=0
 return {
  get count(){return count},
  id(key){
   let h=2166136261
   for(let i=0;i<words;i++)h=Math.imul(h^key[i],16777619)
   h^=h>>>15
   for(let slot=h&(size-1);;slot=(slot+1)&(size-1)){
    const at=table[slot]
    if(at<0){table[slot]=count;for(let i=0;i<words;i++)keys[count*words+i]=key[i];return count++}
    let same=true
    for(let i=0;i<words&&same;i++)same=keys[at*words+i]===key[i]
    if(same)return at
   }
  }
 }
}

// Share equal vertices of a shape without an index.
export function indexed(g){
 if(g.index)return g
 const names=Object.keys(g.attributes),attrs=names.map(k=>g.attributes[k]),n=g.attributes.position.count
 const words=attrs.reduce((s,a)=>s+a.itemSize,0),ids=numbering(n,words),key=new Int32Array(words),index=new Uint32Array(n),first=[]
 const fine=names.map(k=>k==='position'?1e5:k==='normal'?250:1e4)
 for(let i=0;i<n;i++){
  let w=0
  for(let a=0;a<attrs.length;a++)for(let c=0;c<attrs[a].itemSize;c++)key[w++]=Math.round(attrs[a].getComponent(i,c)*fine[a])
  const k=ids.id(key);if(k===first.length)first.push(i);index[i]=k
 }
 const out=new T.BufferGeometry()
 attrs.forEach((a,j)=>{
  const b=new a.array.constructor(first.length*a.itemSize)
  first.forEach((i,k)=>{for(let c=0;c<a.itemSize;c++)b[k*a.itemSize+c]=a.array[i*a.itemSize+c]})
  out.setAttribute(names[j],new T.BufferAttribute(b,a.itemSize,a.normalized))
 })
 out.setIndex(new T.BufferAttribute(first.length>65535?index:Uint16Array.from(index),1))
 return out
}

// Triangles over a grid of the given size: every cell keeps one vertex for
// each connected piece of surface in it. Where a texture seam splits the
// surface, both sides keep the vertex they have in common, so no gap opens.
function coarse(position,index,cell){
 const n=position.count,piece=new Int32Array(n).map((_,i)=>i)
 const root=i=>{while(piece[i]!==i)i=piece[i]=piece[piece[i]];return i}
 for(let i=0;i<index.length;i+=3){const a=root(index[i]);piece[root(index[i+1])]=a;piece[root(index[i+2])]=a}
 const key=new Int32Array(4),places=numbering(n,3),place=new Int32Array(n),sides=[]
 const cells=numbering(n,4),mine=new Int32Array(n),grid=numbering(n,3),square=new Int32Array(n)
 for(let i=0;i<n;i++){
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  key[0]=Math.round(x*2e4);key[1]=Math.round(y*2e4);key[2]=Math.round(z*2e4)
  const p=place[i]=places.id(key);sides[p]=(sides[p]||0)+1
  key[0]=Math.floor(x/cell);key[1]=Math.floor(y/cell);key[2]=Math.floor(z/cell);square[i]=grid.id(key)
  key[3]=root(i);mine[i]=cells.id(key)
 }
 const mean=new Float32Array(cells.count*4),keep=new Int32Array(cells.count).fill(-1),score=new Float32Array(cells.count),seam=new Int32Array(grid.count).fill(-1)
 for(let i=0;i<n;i++){
  const c=mine[i]*4;mean[c]+=position.getX(i);mean[c+1]+=position.getY(i);mean[c+2]+=position.getZ(i);mean[c+3]++
  if(sides[place[i]]>1&&(seam[square[i]]<0||sides[place[i]]>sides[seam[square[i]]]))seam[square[i]]=place[i]
 }
 for(let i=0;i<n;i++){
  const k=mine[i],c=k*4,m=mean[c+3],d=Math.hypot(position.getX(i)-mean[c]/m,position.getY(i)-mean[c+1]/m,position.getZ(i)-mean[c+2]/m)-(place[i]===seam[square[i]]?1e3:0)
  if(keep[k]<0||d<score[k]){keep[k]=i;score[k]=d}
 }
 const out=[],seen=new Set(),count=cells.count
 for(let i=0;i<index.length;i+=3){
  const a=mine[index[i]],b=mine[index[i+1]],c=mine[index[i+2]]
  if(a===b||b===c||a===c)continue
  const [p,q,r]=a<b&&a<c?[a,b,c]:b<c?[b,c,a]:[c,a,b],id=(p*count+q)*count+r
  if(seen.has(id))continue
  seen.add(id);out.push(keep[a],keep[b],keep[c])
 }
 return out
}

// Append coarse versions with the given grid sizes, in metres.
export function addLevels(g,cells){
 if(g.userData.levels)return g
 const base=g.index.array,parts=[base,...cells.map(c=>coarse(g.attributes.position,base,c))]
 const all=new (g.attributes.position.count>65535?Uint32Array:Uint16Array)(parts.reduce((n,p)=>n+p.length,0)),levels=[]
 let at=0
 for(const p of parts){all.set(p,at);levels.push([at,p.length]);at+=p.length}
 g.setIndex(new T.BufferAttribute(all,1));g.userData.levels=levels
 g.setDrawRange(0,base.length)
 return g
}
// The full shape's own triangles.
export const finest=g=>g.userData.levels?g.index.array.subarray(0,g.userData.levels[0][1]):g.index.array
const eye=new T.Vector3(),spot=new T.Vector3()
// Draw with the level for the distance; a wider lens counts as farther, and so
// does a small picture (camera.userData.far). far:
// distances at which each coarser level takes over; shade: level for shadows,
// one finer close to the camera.
export function levelled(mesh,far,shade=far.length){
 const use=(g,k)=>{const l=g.userData.levels;if(l){const [a,n]=l[Math.min(k,l.length-1)];g.setDrawRange(a,n)}}
 const reset=g=>use(g,0)
 const away=cam=>{
  const e=mesh.matrixWorld.elements,c=cam.matrixWorld.elements
  return spot.set(e[12],e[13],e[14]).distanceTo(eye.set(c[12],c[13],c[14]))*(cam.isPerspectiveCamera?Math.tan(cam.fov*Math.PI/360)/.577:1)*(cam.userData.far||1)
 }
 mesh.onBeforeRender=(r,s,cam,g)=>{if(!g.userData.levels)return;const d=away(cam);let k=0;while(k<far.length&&d>far[k])k++;use(g,k)}
 mesh.onAfterRender=(r,s,cam,g)=>reset(g)
 mesh.onBeforeShadow=(r,o,cam,light,g)=>use(g,away(cam)<far[0]*.6?Math.max(0,shade-1):shade)
 mesh.onAfterShadow=(r,o,cam,light,g)=>reset(g)
 return mesh
}

// While least is not 0, whatever would cover less than that of the view (its
// radius over its distance from the eye) is not drawn at all: a point or so.
// In a sun's shadow (frustum.least, metres) small things do not count either.
// 0 puts three.js's own test back.
const seen=T.Frustum.prototype.intersectsObject,from=new T.Vector3(),mid=new T.Vector3()
let least=0
function covers(o){
 if(!seen.call(this,o))return false
 // A body, or many of a kind: by the whole of it.
 const s=o.boundingSphere===undefined?o.geometry.boundingSphere:o.boundingSphere;if(!s)return true
 const r=s.radius*o.matrixWorld.getMaxScaleOnAxis()
 if(this.least&&r<this.least)return false
 return r>(this.least?.012:least)*mid.copy(s.center).applyMatrix4(o.matrixWorld).distanceTo(from)
}
export function smallest(k,camera){
 least=k;if(!k){T.Frustum.prototype.intersectsObject=seen;return}
 from.setFromMatrixPosition(camera.matrixWorld);T.Frustum.prototype.intersectsObject=covers
}

// Join the still meshes under a root that share a material and shadow flags.
// Leaves alone anything marked keep, instanced, hidden, or with several
// materials; deep=false joins only the root's own meshes,
// all=true takes the marked ones too (for a leaf that moves as a whole).
export function fuse(root,{deep=true,all=false}={}){
 root.updateWorldMatrix(true,true)
 const inverse=root.matrixWorld.clone().invert(),buckets=new Map()
 const visit=p=>{for(const m of p.children){
  if(m.isInstancedMesh||m.userData.keep&&!all||!m.visible)continue
  if(!m.isMesh){if(deep)visit(m);continue}
  if(m.children.length||m.isSkinnedMesh||Array.isArray(m.material)||m.material.transparent||m.customDepthMaterial||m.renderOrder||!m.frustumCulled)continue
  const k=[m.material.uuid,m.castShadow,m.receiveShadow,m.userData.noAO].join()
  if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)
 }}
 visit(root)
 const at=new T.Matrix4()
 for(const list of buckets.values()){
  if(list.length<2)continue
  const m=list[0],mapped=['map','normalMap','roughnessMap','emissiveMap','alphaMap','bumpMap','aoMap','metalnessMap'].some(k=>m.material[k]),names=mapped?['position','normal','uv']:['position','normal']
  if(m.material.vertexColors)names.push('color')
  if(list.some(o=>names.some(k=>!o.geometry.attributes[k]||o.geometry.attributes[k].isInterleavedBufferAttribute)))continue
  const joined=mergeGeometries(list.map(o=>{
   const g=new T.BufferGeometry(),src=o.geometry
   for(const k of names){const a=src.attributes[k];g.setAttribute(k,new T.Float32BufferAttribute(a.normalized||!(a.array instanceof Float32Array)?Array.from({length:a.count*a.itemSize},(_,i)=>a.getComponent(i/a.itemSize|0,i%a.itemSize)):a.array.slice(),a.itemSize))}
   const n=src.attributes.position.count
   g.setIndex(src.index?Array.from(src.index.array):Array.from({length:n},(_,i)=>i))
   at.multiplyMatrices(inverse,o.matrixWorld);g.applyMatrix4(at)
   if(at.determinant()<0){const x=g.index.array;for(let i=0;i<x.length;i+=3){const q=x[i];x[i]=x[i+1];x[i+1]=q}}
   return g
  }))
  if(!joined)continue
  const one=new T.Mesh(joined,m.material);one.castShadow=m.castShadow;one.receiveShadow=m.receiveShadow;Object.assign(one.userData,m.userData)
  for(const o of list)o.removeFromParent()
  root.add(one)
 }
 return root
}
