// A second, close-up surface for each existing MakeHuman rig. Decode on first
// approach and share both geometry and textures across tickets of the same build.
import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {unpackPerson,variants,bodyMaterial} from './people.js'
import {portraits} from '../people/portraits-data.js'

const models=[],shapes=[],outfits=new Map(),worn=new WeakMap()
const shape=k=>shapes[k]??=unpackPerson(portraits[k],gunzipSync(Uint8Array.from(atob(portraits[k].bin),c=>c.charCodeAt(0))),variants[k])
// Unpacking one close-up body takes a tenth of a second. Do them one by one
// while the start menu is up, not when the player first walks up to someone.
let warming=typeof document==='undefined'
function warm(){
 warming=true
 const next=[14,15,...portraits.keys()].find(k=>portraits[k]&&!shapes[k])
 if(next!=null){shape(next);setTimeout(warm,60)}
}
// The rest of them now, for a view that cannot do with a pause later on (a headset).
export async function everybody(){
 for(const k of portraits.keys())if(portraits[k]&&!shapes[k]){shape(k);await new Promise(r=>setTimeout(r))}
}
function model(k){
 if(models[k])return models[k]
 const v=portraits[k],geometry=shape(k)
 const map=new T.TextureLoader().load(v.atlas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return models[k]={geometry,material:bodyMaterial(map,true)}
}

// Shirt colors, commoner ones twice. None is close to the crew's blue or
// maintenance's orange, so uniforms stand out in a crowd.
const shirts=[[232,232,226],[232,232,226],[37,38,42],[37,38,42],[74,77,83],[146,149,155],[146,149,155],[40,49,82],[168,40,44],[104,30,42],
 [44,92,64],[98,103,66],[34,122,126],[136,178,208],[206,162,56],[222,142,160],[98,70,136],[192,170,138],[60,84,108],[150,78,58]]
// The color each body's own shirt was painted in (tools/people.py).
const painted=[[214,60,52],[36,36,40],[240,240,236],[232,186,60],[38,64,120],[70,140,90],[226,120,150],[96,76,140],[60,150,190],[150,150,150],[232,186,60],[60,150,190],[38,64,120],[214,60,52]]
const mixed=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return (n^n>>>15)>>>0}
export const shirtOf=(id,variant)=>painted[variant]?1+mixed(id*2654435761+11|0)%shirts.length:0
export function dress(f,id,distance=0){
 if(!warming){warming=true;setTimeout(warm,300)}
 const prev=worn.get(f.mesh)
 // Hysteresis avoids flickering between resolutions while walking the platform.
 const m=distance<(prev?.near?8:6.5)?model(f.variant):null
 // Keep the crowd surface until the WebP has decoded. The isolated
 // inspection arm is cut once during startup and needs its final mesh.
 const near=!!m&&(distance===0||!!m.material.map.image)
 const code=id==null?0:shirtOf(id,f.variant)
 if(prev?.near===near&&prev.code===code)return
 if(near){
  f.surface(m.geometry,m.material)
 }else f.surface()
 if(code){
  const key=(f.variant*32+code)*2+Number(near)
  if(!outfits.has(key)){
   const cloth=bodyMaterial(f.mesh.material.map,near,shader=>{
    // The folds, stripes and stitching were painted as lighter or darker
    // versions of the shirt's color, so they carry over to another one.
    const rgb=c=>new T.Vector3(...c.map(x=>x/255))
    shader.uniforms.shirtWas={value:rgb(painted[f.variant])};shader.uniforms.shirtNow={value:rgb(shirts[code-1])}
    shader.vertexShader='attribute float cloth; varying float fabric;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fabric=cloth;')
    shader.fragmentShader='uniform vec3 shirtWas,shirtNow; varying float fabric;\n'+shader.fragmentShader.replace('#include <map_fragment>',
     `#include <map_fragment>
      if(fabric>.01){
       vec3 luma=vec3(.299,.587,.114),was=shirtWas;float fold=(dot(pow(diffuseColor.rgb,vec3(1./2.2)),luma)-dot(was,luma))/dot(was*.75+.106,luma);
       diffuseColor.rgb=mix(diffuseColor.rgb,pow(clamp(shirtNow+fold*(shirtNow*.75+.106),0.,1.),vec3(2.2)),fabric);
      }`)
   },'shirt')
   outfits.set(key,cloth)
  }
  f.mesh.material=outfits.get(key)
 }
 worn.set(f.mesh,{near,code})
}

// The blink is driven by the shared pose. The other two shapes move the
// mouth corners, cheeks and brow independently on each instance.
export function react(f,p,time,chat=0,load=0,light=0){
 const face=f.mesh.morphTargetInfluences
 if(!face)return
 const joy=p.excitement??.5,fear=p.fear??.5
 const idle=.2+.12*Math.sin(time*1.25+(p.id??0))
 const worry=Math.min(1,fear*(.08+.88*load+.56*light))
 face[1]=Math.min(1,joy*(idle+light*.84+(p.rode?.43:0))+chat*.62)*(1-worry)
 face[2]=worry
}

// Measure in world space so moving cars, rotating cabins and translated
// station groups all use the same distance limits.
export function wardrobe(camera,post){
 const point=new T.Vector3()
 return (f,guest,t,g=1)=>{
  const root=f.root
  root.updateWorldMatrix(true,false)
  point.set(0,1.32,0).applyMatrix4(root.matrixWorld)
  dress(f,guest?.id,point.distanceTo(camera.position)*[1,1.2,1.5,1.85][post.level])
  if(guest)react(f,guest,t,0,Math.max(0,Math.min(1,(g-1)/2)),Math.max(0,Math.min(1,1-g)))
 }
}
