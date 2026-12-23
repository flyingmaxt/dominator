// One material for a whole car: its color, roughness, metalness and clear
// coat sit in the vertices, so that everything rigid is one draw. A kit
// collects shapes in their paints and melts them into one.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {indexed,addLevels} from '../../engine/lod.js'

// Color, roughness, metalness, clear coat. The colors are read off the
// player's photographs under the station roof and in the sun.
export const paints={
 lime:[0xcbe000,.36,.01,.55],pink:[0xff2f8a,.36,.01,.55],green:[0x35d42c,.38,.01,.5],teal:[0x049a90,.38,.01,.5],
 magenta:[0xd81a86,.42,.0,.3],plum:[0x9a1450,.38,.02,.4],pivot:[0x86c92e,.4,.06,.5],
 beam:[0x2aa845,.45,.08,.25],nose:[0x2fae35,.62,.03,.1],tail:[0x1f8f24,.5,.02,.2],
 seat:[0x17181a,.46,.02,.1],pad:[0x111214,.55,.02,0],rubber:[0x0e0f10,.85,0,0],hole:[0x040505,.95,0,0],groove:[0x8d9a08,.5,.02,0],
 chrome:[0xd6d9db,.18,1,0],steel:[0xaeb3b6,.36,.85,0],white:[0xe4e4de,.5,.02,.2],strap:[0x4d4a48,.9,0,0],
 rubbed:[0x6a4632,.62,.35,0],line:[0x3a2519,.8,.2,0],tread:[0xa3957c,.6,.01,0],carrier:[0x827a68,.6,.2,0],iron:[0x39342e,.6,.4,0],bolt:[0x8c9092,.4,.8,0],red:[0xa81c1c,.5,.1,.2]
}
const tableOf=paints=>new Map(Object.entries(paints).map(([k,[c,r,m,q]])=>[k,{c:new T.Color(c),s:[r,m,q]}]))
// kitOf(paints) gives another ride's kit in its own paints.
export const kitOf=paints=>{const table=tableOf(paints);return ()=>kitIn(table)}
export const kit=kitOf(paints)
function kitIn(table){
 const list=[]
 const add=(paint,g,matrix)=>{
  const o=g.index?g.toNonIndexed():g.clone(),n=o.attributes.position.count,p=table.get(paint);if(!p)throw new Error('paint '+paint)
  if(!o.attributes.normal)o.computeVertexNormals()
  for(const k of Object.keys(o.attributes))if(k!=='position'&&k!=='normal')o.deleteAttribute(k)
  if(matrix)o.applyMatrix4(matrix)
  const a=new Float32Array(3*n),b=new Float32Array(3*n);for(let i=0;i<n;i++){p.c.toArray(a,3*i);b.set(p.s,3*i)}
  o.setAttribute('color',new T.BufferAttribute(a,3));o.setAttribute('surf',new T.BufferAttribute(b,3))
  list.push(o);return o
 }
 // All of another kit, moved.
 const join=(other,matrix)=>{for(const g of other.list)list.push(matrix?g.clone().applyMatrix4(matrix):g)}
 const build=cells=>{const g=indexed(mergeGeometries(list));if(cells)addLevels(g,cells);g.computeBoundingSphere();return g}
 return {list,add,join,build}
}
export function paintwork(){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:1})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 surf;varying vec3 vSurf;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=surf;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSurf;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.y;')
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=vSurf.z;')
 }
 m.customProgramCacheKey=()=>'hydra-paintwork'
 return m
}
