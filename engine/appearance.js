// A second, close-up surface for each existing MakeHuman rig. Decode on first
// approach and share both geometry and textures across tickets of the same build.
import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {unpackPerson,variants} from './people.js'
import {portraits} from '../people/portraits-data.js'

const models=[],outfits=new Map(),worn=new WeakMap()
function model(k){
 if(models[k])return models[k]
 const v=portraits[k],bytes=Uint8Array.from(atob(v.bin),c=>c.charCodeAt(0))
 const geometry=unpackPerson(v,gunzipSync(bytes),variants[k])
 const map=new T.TextureLoader().load(v.atlas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshStandardMaterial({map,roughness:.78,vertexColors:true,alphaTest:.41,side:T.DoubleSide})
 return models[k]={geometry,material}
}

const tints=[[1,1,1],[.73,.84,1.15],[1.1,.73,.62],[.63,1.04,.82],[.66,.61,.74]]
export function dress(f,id,distance=0){
 const prev=worn.get(f.mesh)
 // Hysteresis avoids flickering between resolutions while walking the platform.
 const m=distance<(prev?.near?8:6.5)?model(f.variant):null
 // Keep the crowd surface until the WebP has decoded. The isolated
 // inspection arm is cut once during startup and needs its final mesh.
 const near=!!m&&(distance===0||!!m.material.map.image)
 const code=id==null?0:(id*13+(id>>1))%5
 if(prev?.near===near&&prev.code===code)return
 if(near){
  f.surface(m.geometry,m.material)
 }else f.surface()
 if(code){
  const key=(f.variant*5+code)*2+Number(near)
  if(!outfits.has(key)){
   const cloth=f.mesh.material.clone(),h=f.hipHeight,neck=f.at('neck').y
   // The detailed version has an actual garment UV island. The far mesh
   // has its shirt baked on, so retain its bind-pose torso mask.
   const female=variants[f.variant].gender==='female'
   cloth.onBeforeCompile=shader=>{
    shader.uniforms.hem={value:new T.Vector2(h,neck)}
    shader.uniforms.tint={value:new T.Vector3(...tints[code])}
    shader.vertexShader='uniform vec2 hem; varying float fabric;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n fabric='+ (near?
      'float(uv.x>.5 && uv.y<.454 && (uv.y>.266 '+(female?'|| uv.x>.88':'')+'));':
      'smoothstep(hem.x-.04,hem.x+.045,position.y)*(1.-smoothstep(hem.y-.14,hem.y-.06,position.y))*(1.-smoothstep(.15,.24,abs(position.x)));'))
    shader.fragmentShader='uniform vec3 tint; varying float fabric;\n'+shader.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),tint,fabric);')
   }
   cloth.customProgramCacheKey=()=>near?'portrait-shirt-'+female:'crowd-shirt'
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
