// What every ride's scene is put together from: materials looked up by color,
// boxes and beams, painted textures, and packing it all into few draw calls.
// stage(prefix) gives one set; its materials are shared within it.
import * as T from 'three'
import {weather} from './look.js'
import {fuse} from './lod.js'

export const V=(...a)=>new T.Vector3(...a)
const pi=Math.PI
export function stage({paint={scale:.9,amount:.06,streak:.2,rough:.12,grime:[.45,.4,.34]}}={}){
 const mats=new Map()
 // A material by color, roughness and metalness; prof null: clean.
 function M(c,r=.55,m=.25,prof=paint){
  const k=c+'|'+r+'|'+m+'|'+!!prof
  if(!mats.has(k)){const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(prof)weather(mat,{...prof,seed:c%13});mats.set(k,mat)}
  return mats.get(k)
 }
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14)
 // A box w x h x d with its middle at x,y,z.
 function B(p,c,x,y,z,w,h,d,{shadow=true}={}){
  const o=new T.Mesh(box,typeof c==='object'?c:M(c));o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=shadow&&Math.min(w,h,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 const up=V(0,1,0),tA=V(),tB=V()
 // A bar from a to b.
 function beam(p,c,a,b,w=.2,d=w,{round=false,shadow=true}={}){
  Array.isArray(a)?tA.set(...a):tA.copy(a);Array.isArray(b)?tB.set(...b):tB.copy(b)
  const dir=tB.clone().sub(tA),len=dir.length(),o=new T.Mesh(round?cyl:box,typeof c==='object'?c:M(c))
  o.scale.set(w,len,d);o.position.copy(tA).add(tB).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,dir.normalize())
  o.castShadow=shadow&&Math.min(w,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 function canvasTex(w,h,draw,repeat=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 // Everything under root in as few draws as it takes: like shapes as
 // instances, the rest melted together by material. userData.keep leaves a
 // part alone.
 function batch(root){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert(),buckets=new Map()
  const visit=p=>{for(const m of [...p.children]){if(m.isInstancedMesh||m.userData.keep)continue;if(m.isMesh){const k=m.geometry.uuid+m.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)}else visit(m)}}
  visit(root)
  for(const list of buckets.values()){
   if(list.length<3)continue
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true
   list.forEach((o,i)=>{m.setMatrixAt(i,inverse.clone().multiply(o.matrixWorld));o.removeFromParent()})
   m.computeBoundingSphere();root.add(m)
  }
  fuse(root)
 }
 let seed=19
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 // Diamond plate in any paint, .4 m to a tile.
 const plates=new Map()
 function diamond(base,lo,hi){
  const k=base+lo+hi
  if(!plates.has(k))plates.set(k,canvasTex(256,256,(g,w,h)=>{
   g.fillStyle=base;g.fillRect(0,0,w,h);const n=10,d=w/n
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.save();g.translate((x+.5)*d,(y+.5)*d);g.rotate((x+y)%2?pi/4:-pi/4);g.fillStyle=lo;g.fillRect(-8,-1.2,17,4.4);g.fillStyle=hi;g.fillRect(-8,-2.6,16,4);g.restore()}
  },true))
  return plates.get(k)
 }
 // Chain link, six diamonds to a tile; wire: its color, back: the edge's.
 function link(wire='#6d7274',back='#1f2223',thin=1){
  const map=canvasTex(512,512,(g,w,h)=>{
   g.clearRect(0,0,w,h);const n=6,d=w/n
   for(const [c,o,l] of [[back,3,10*thin],[wire,0,7*thin]]){g.strokeStyle=c;g.lineWidth=l;for(let k=-n;k<=n;k++){g.beginPath();g.moveTo(k*d+o,o-4);g.lineTo(k*d+w+o,h+o-4);g.stroke();g.beginPath();g.moveTo(k*d+w+o,o-4);g.lineTo(k*d+o,h+o-4);g.stroke()}}
  },true)
  return new T.MeshStandardMaterial({map,transparent:true,alphaTest:.2,side:T.DoubleSide,roughness:.5,metalness:.6})
 }
 return {M,B,beam,canvasTex,batch,rnd,diamond,link,weather}
}
