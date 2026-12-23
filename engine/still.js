// Where everything is, worked out once a picture and only for what has moved.
// three.js works out all of it again every time a scene is drawn: a park has
// some six thousand parts, most of them the joints of people standing about.
// Call refresh(scene) once before drawing, with scene.matrixWorldAutoUpdate
// off. Whoever asks for a part's place in between (three.js's own
// updateMatrixWorld and updateWorldMatrix) may do so at any time; what they
// touched counts as moved.
import * as T from 'three'

const P=T.Object3D.prototype,world=P.updateMatrixWorld,chain=P.updateWorldMatrix
let tick=1
P.updateMatrixWorld=function(force){this._was=null;world.call(this,force)}
P.updateWorldMatrix=function(up,down){this._was=null;chain.call(this,up,down)}
const plain=P.updateMatrixWorld,attached=T.SkinnedMesh.prototype.updateMatrixWorld

function place(o,force){
 // Cameras and helpers have a way of their own.
 if(o.updateMatrixWorld!==plain&&o.updateMatrixWorld!==attached){o.updateMatrixWorld(force);return}
 let a=o._was
 if(a===null||a===undefined){a=o._was=o._mem??=new Float64Array(10);a[0]=NaN}
 if(o.matrixAutoUpdate){
  const p=o.position,q=o.quaternion,s=o.scale
  if(a[0]!==p.x||a[1]!==p.y||a[2]!==p.z||a[3]!==q.x||a[4]!==q.y||a[5]!==q.z||a[6]!==q.w||a[7]!==s.x||a[8]!==s.y||a[9]!==s.z){
   a[0]=p.x;a[1]=p.y;a[2]=p.z;a[3]=q.x;a[4]=q.y;a[5]=q.z;a[6]=q.w;a[7]=s.x;a[8]=s.y;a[9]=s.z
   o.matrix.compose(p,q,s);o.matrixWorldNeedsUpdate=true
  }
 }else o.matrixWorldNeedsUpdate=true   // set by hand: nobody says when
 if(o._under!==o.parent){o._under=o.parent;force=true}
 if(o.matrixWorldNeedsUpdate||force){
  if(o.parent===null)o.matrixWorld.copy(o.matrix);else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld,o.matrix)
  o.matrixWorldNeedsUpdate=false;force=true;o._moved=tick
  if(o.isSkinnedMesh)o.bindMatrixInverse.copy(o.bindMode==='detached'?o.bindMatrix:o.matrixWorld).invert()
 }
 const kids=o.children
 for(let i=0,n=kids.length;i<n;i++)if(force||kids[i].matrixWorldAutoUpdate)place(kids[i],force)
}
export function refresh(scene){tick++;place(scene,false)}

// A body whose joints have not moved keeps what the graphics card has.
const bend=T.Skeleton.prototype.update
T.Skeleton.prototype.update=function(){
 const done=this._bent
 if(done!==undefined&&this.boneTexture){const b=this.bones;let i=0;while(i<b.length&&b[i]&&b[i]._was&&b[i]._moved<=done)i++;if(i===b.length)return}
 this._bent=tick;bend.call(this)
}

// three.js keeps one kind of shader ready for each material and has to look up
// the other every time a material goes from single things to instanced ones and
// back. The instanced ones get a twin that is the same material in all else:
// whatever is changed on the one shows on the other.
export function untangle(scene){
 const single=new Set(),twins=new Map()
 scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)for(const m of [o.material].flat())single.add(m)})
 scene.traverse(o=>{
  const m=o.material;if(!o.isInstancedMesh||Array.isArray(m)||m.isShaderMaterial||!single.has(m))return
  if(!twins.has(m)){const t=Object.create(m);Object.defineProperty(t,'id',{value:new T.Material().id});t.uuid=T.MathUtils.generateUUID();twins.set(m,t)}
  o.material=twins.get(m)
 })
}
