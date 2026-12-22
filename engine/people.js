// Realistic guests and crew, built offline by tools/people.py from CC0 MakeHuman data.
// Each person is one skinned mesh (body with clothing baked into its texture, plus
// hair, eyes and brows) on a 49-bone skeleton with two forearm twist helpers. Poses are set every frame from angles
// and two-bone IK targets, so the existing walk, seat and check logic drives them.
import * as T from 'three'
import {sound} from './finite.js'
import {info,bin,atlases} from '../people/data.js'
import {addLevels,levelled,finest} from './lod.js'
import {solveGrip,solveFist,palmPad} from './grip.js'

const raw=Uint8Array.from(atob(bin),c=>c.charCodeAt(0))
const names=info.bones,parents=info.parents
const index=Object.fromEntries(names.map((n,i)=>[n,i]))
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const geometries=[],materials=[],lidFrames=new WeakMap()
// How far the lids hang over the eyes at rest.
const restingLid=.16
// Grid sizes of the coarse bodies, and the distances from which they serve.
const crowdCells=[.02,.045],crowdFar=[8,17]
// Carry pronation down the radius instead of twisting the elbow along with
// the wrist. Split the existing forearm weight between the elbow and a second
// bone on the same axis, retaining four influences per vertex.
function distributeTwist(v,pos,bi,bw){
 for(const [k,side] of ['L','R'].entries()){
  const f=index['forearm.'+side],elbow=V(...v.heads[f])
  const line=V(...v.heads[index['hand.'+side]]).sub(elbow)
  line.divideScalar(line.lengthSq())
  const delta=V()
  for(let i=0;i<pos.length/3;i++){
   const base=i*4
   for(let j=base;j<base+4;j++)if(bi[j]===f&&bw[j]){
    const u=delta.fromArray(pos,i*3).sub(elbow).dot(line)
    const w=Math.round(bw[j]*smooth((u-.08)/.85))
    if(w===bw[j]||bw[base+3]){
     if(w*2>=bw[j])bi[j]=names.length+k
    }else if(w){
     bi[base+3]=names.length+k;bw[base+3]=w;bw[j]-=w
    }
    break
   }
  }
 }
}
// The eyes occupy a separate atlas tile. Derive each face's lid line from
// its fitted eye proxy and pull both lids together over the recessed eye.
function eyelids(g,pos){
 const uv=g.attributes.uv,eye=i=>uv.getX(i)>.8125&&uv.getX(i)<.875&&uv.getY(i)>.875
 const box=new T.Box3(),pt=V(),delta=new Float32Array(pos.length)
 for(let i=0;i<uv.count;i++)if(eye(i)&&pos[i*3]>0)box.expandByPoint(pt.fromArray(pos,i*3))
 if(box.isEmpty())return
 const mid=box.getCenter(V()),r=box.max.x-mid.x
 for(let i=0;i<uv.count;i++){
  const j=i*3,x=Math.abs(pos[j]),y=pos[j+1],z=pos[j+2]
  if(eye(i)){delta[j+1]=(mid.y-y)*.8;delta[j+2]=-r*.8;continue}
  const lash=uv.getX(i)>.877&&uv.getY(i)>.875
  if((uv.getX(i)>.5&&!lash)||z<mid.z-.003)continue
  const u=(x-mid.x)/r,h=(y-mid.y)/r
  const fade=smooth((1.24-Math.abs(u))/.59)*smooth((.96-Math.abs(h))/.51)
  delta[j+1]=(-.105+.06*u-h)*r*fade
  delta[j+2]=.0016*fade
 }
 if(g.morphAttributes.position){
  g.morphAttributes.position.unshift(new T.BufferAttribute(delta,3))
  return
 }
 // A blink lasts under 200 ms. Bake five in-between positions per body
 // once and share the other attributes. The whole crowd can then use the
 // standard skinning shader without a morph texture per draw.
 const frames=[g];lidFrames.set(g,frames)
 for(let step=1;step<=5;step++){
  const lid=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(g.attributes))lid.setAttribute(key,attr)
  lid.setAttribute('position',new T.BufferAttribute(pos.map((x,i)=>x+step*delta[i]/5),3))
  lid.setIndex(g.index);lid.userData=g.userData;lid.setDrawRange(g.drawRange.start,g.drawRange.count)
  frames.push(lid)
 }
}
function variantGeometry(k){
 if(geometries[k])return geometries[k]
 return geometries[k]=unpackPerson(info.variants[k],raw)
}
// Raising an arm bends the shirt and the skin under it differently, and skin
// showed through at the shoulder. Drop what lies well under the shirt; near
// the hems, where one can see in, keep it but set it a little deeper and let
// it bend exactly as the cloth over it does.
function tuck(pos,normal,cloth,index,bi,bw,loose,heads){
 const n=cloth.length,cell=.05,grid=new Map(),at=v=>Math.floor(v/cell),key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+z+512
 for(let i=0;i<index.length;i+=3){
  const q=[index[i],index[i+1],index[i+2]]
  if(!cloth[q[0]]||!cloth[q[1]]||!cloth[q[2]])continue
  const [x,y,z]=[0,1,2].map(c=>[at(Math.min(...q.map(v=>pos[3*v+c]))),at(Math.max(...q.map(v=>pos[3*v+c])))])
  for(let a=x[0];a<=x[1];a++)for(let b=y[0];b<=y[1];b++)for(let c=z[0];c<=z[1];c++){const k=key(a,b,c);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i)}
 }
 // Covered: looking out from the skin, straight and slanted four ways, the
 // shirt is in the way within 9 cm more often than not (straight out alone
 // slips past it at the armpit), or the skin stands out through it a little.
 const o=V(),d=V(),e=V(),f=V(),h=V(),s=V(),deep=new Float32Array(n)
 let over=0,gap=0
 const up=V(),t1=V(),t2=V()
 const out=new Float32Array(n)
 const hits=i=>{
  const a=index[i]*3
  s.fromArray(pos,a);e.fromArray(pos,index[i+1]*3).sub(s);f.fromArray(pos,index[i+2]*3).sub(s)
  h.crossVectors(d,f);const det=e.dot(h);if(Math.abs(det)<1e-12)return false
  s.subVectors(o,s);const u=s.dot(h)/det;if(u<0||u>1)return false
  s.cross(e);const v=d.dot(s)/det,l=f.dot(s)/det
  if(v<0||u+v>1||l<-.025||l>.09)return false
  gap=l;over=index[u>v?u>1-u-v?i+1:i:v>1-u-v?i+2:i];return true
 }
 for(let i=0;i<n;i++){
  if(cloth[i]||loose(i))continue
  o.fromArray(pos,3*i);up.fromArray(normal,3*i).normalize()
  t1.set(up.y,up.z,up.x).cross(up).normalize();t2.crossVectors(up,t1)
  let seen=0,by=-1,straight=0
  for(let way=0;way<5&&seen<3&&way-seen<3;way++){
   d.copy(up);if(way)d.addScaledVector(way<3?t1:t2,way%2?.8:-.8).normalize()
   let last=NaN,found=false
   for(let l=-.02;l<=.09&&!found;l+=.02){
    const k=key(at(o.x+d.x*l),at(o.y+d.y*l),at(o.z+d.z*l))
    found=k!==last&&!!grid.get(last=k)?.some(hits)
   }
   if(found){seen++;if(by<0)by=over;if(!way)straight=Math.max(0,.006-gap)}
  }
  if(seen<3)continue
  deep[i]=1;out[i]=straight;for(let c=0;c<4;c++){bi[4*i+c]=bi[4*by+c];bw[4*i+c]=bw[4*by+c]}
 }
 // An arm is covered as far as its sleeve goes, however the folds lie. The
 // skin's faces are long there: what is left of them ends a little inside the
 // sleeve and moves with the arm alone, clear of the cloth however it folds.
 const stubs=[]
 for(const s of ['L','R']){
  const arm=names.indexOf('upperarm.'+s),a=V(...heads[arm]),dir=V(...heads[names.indexOf('forearm.'+s)]).sub(a).normalize(),along=i=>o.fromArray(pos,3*i).sub(a).dot(dir)
  const on=i=>{let w=0;for(let c=0;c<4;c++)if(bi[4*i+c]===arm)w+=bw[4*i+c];return w},ends=[]
  for(let i=0;i<n;i++)if(cloth[i]&&on(i)>127)ends.push(along(i))
  if(ends.length<40)continue
  const hem=ends.sort((p,q)=>q-p)[Math.floor(ends.length*.1)]-.03
  for(let i=0;i<n;i++)if(!cloth[i]&&!loose(i)&&on(i)>75&&along(i)<hem){deep[i]=1;stubs.push([i,arm,a,dir,hem])}
 }
 // In the fold of the armpit the look out misses the shirt. A patch smaller
 // than a hand with covered skin all round it is covered too.
 const one=new Map(),same=new Int32Array(n),up1=new Int32Array(n),find=i=>{while(up1[i]!==i)i=up1[i]=up1[up1[i]];return i}
 for(let i=0;i<n;i++){const k=Math.round(pos[3*i]*1e4)+','+Math.round(pos[3*i+1]*1e4)+','+Math.round(pos[3*i+2]*1e4)+(cloth[i]?'c':'');if(!one.has(k))one.set(k,i);same[i]=up1[i]=one.get(k)}
 const bare=i=>!cloth[i]&&!deep[i]&&!loose(i),rim=new Set()
 for(let i=0;i<index.length;i+=3)for(let e=0;e<3;e++){
  const p=index[i+e],q=index[i+(e+1)%3]
  if(bare(p)&&bare(q))up1[find(same[p])]=find(same[q])
 }
 for(let i=0;i<index.length;i+=3)for(let e=0;e<6;e++){const p=index[i+e%3],q=index[i+(e+(e<3?1:2))%3];if(bare(p)&&deep[q])rim.add(find(same[p]))}
 const box=new Map()
 for(let i=0;i<n;i++)if(bare(i)){const r=find(same[i]);if(!rim.has(r))continue
  const b=box.get(r)||[9,9,9,-9,-9,-9];for(let c=0;c<3;c++){b[c]=Math.min(b[c],pos[3*i+c]);b[c+3]=Math.max(b[c+3],pos[3*i+c])}box.set(r,b)}
 const patch=[];for(let i=0;i<n;i++)if(bare(i)){const b=box.get(find(same[i]));if(b&&Math.hypot(b[3]-b[0],b[4]-b[1],b[5]-b[2])<.14)patch.push(i)}
 for(const i of patch)deep[i]=1
 // Past the hem the skin takes up its own bend again over a few centimetres.
 const past=new Float32Array(n).fill(1),from=new Int32Array(n).fill(-1)
 for(let i=0;i<n;i++)if(deep[i]){past[i]=0;from[i]=i}
 for(let pass=0,more=true;more&&pass<8;pass++){
  more=false
  for(let i=0;i<index.length;i+=3)for(let e=0;e<6;e++){
   const p=index[i+e%3],q=index[i+(e+(e<3?1:2))%3];if(cloth[p]||cloth[q]||past[p]>.055)continue
   const l=past[p]+Math.hypot(pos[3*p]-pos[3*q],pos[3*p+1]-pos[3*q+1],pos[3*p+2]-pos[3*q+2])
   if(l<past[q]-1e-6){past[q]=l;from[q]=from[p];more=true}
  }
 }
 const share=new Float32Array(names.length+2)
 for(let i=0;i<n;i++)if(from[i]>=0&&from[i]!==i&&past[i]<.055){
  const k=1-smooth(past[i]/.055),j=4*from[i],b=4*i;share.fill(0)
  for(let c=0;c<4;c++){share[bi[b+c]]+=(1-k)*bw[b+c];share[bi[j+c]]+=k*bw[j+c]}
  let sum=0;const top=[];for(let c=0;c<4;c++){let m=0;for(let x=1;x<share.length;x++)if(share[x]>share[m])m=x;top.push([m,share[m]]);sum+=share[m];share[m]=0}
  let left=255;top.forEach(([m,w],c)=>{const v=c<3?Math.min(left,Math.round(w/sum*255)):0;bi[b+c]=m;bw[b+c]=v;left-=v});bw[b]+=left
 }
 // How far under: along the skin to the nearest place that is not covered.
 for(let pass=0,more=true;more&&pass<24;pass++){
  more=false
  for(let i=0;i<index.length;i+=3)for(let e=0;e<3;e++){
   const p=index[i+e],q=index[i+(e+1)%3],l=Math.hypot(pos[3*p]-pos[3*q],pos[3*p+1]-pos[3*q+1],pos[3*p+2]-pos[3*q+2])
   if(deep[p]>deep[q]+l+1e-6){deep[p]=deep[q]+l;more=true}
   if(deep[q]>deep[p]+l+1e-6){deep[q]=deep[p]+l;more=true}
  }
 }
 const keep=[]
 for(let i=0;i<index.length;i+=3)if(Math.min(deep[index[i]],deep[index[i+1]],deep[index[i+2]])<.008)keep.push(index[i],index[i+1],index[i+2])
 for(const [i,arm,a,dir,hem] of stubs){
  deep[i]=0;o.fromArray(pos,3*i).sub(a);o.addScaledVector(dir,-o.dot(dir)).clampLength(0,.038).addScaledVector(dir,hem).add(a).toArray(pos,3*i)
  for(let c=0;c<4;c++){bi[4*i+c]=arm;bw[4*i+c]=c?0:255}
 }
 for(let i=0;i<n;i++)if(deep[i]){const k=Math.max(out[i],.01*smooth(deep[i]/.02))/127;for(let c=0;c<3;c++)pos[3*i+c]-=k*normal[3*i+c]}
 return keep
}
// A higher resolution shell may use the same bind rig and animated joints.
export function unpackPerson(v,raw,rig=v){
 const n=v.vertices,buf=raw.buffer
 let off=v.offset??0
 const take=(Type,count)=>{const a=new Type(buf,raw.byteOffset+off,count);off+=Math.ceil(a.byteLength/4)*4;return a}
 const q=take(Uint16Array,n*3),nq=take(Int8Array,n*3),uv=take(Uint16Array,n*2),bi=take(Uint8Array,n*4).slice(),bw=take(Uint8Array,n*4).slice(),idx=take(Uint16Array,v.indices)
 const pos=new Float32Array(n*3)
 for(let i=0;i<n*3;i++){const a=i%3;pos[i]=v.lo[a]+q[i]/65535*(v.hi[a]-v.lo[a])}
 distributeTwist(rig,pos,bi,bw)
 const g=new T.BufferGeometry()
 // Contact shade, and which vertices are the shirt.
 const ao=take(Uint8Array,n),rgb=new Uint8Array(n*3)
 for(let i=0;i<n;i++)rgb.fill(ao[i],3*i,3*i+3)
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 const cloth=take(Uint8Array,n).slice()
 g.setAttribute('cloth',new T.BufferAttribute(cloth,1))
 if(v.expressions){
  g.morphTargetsRelative=true
  g.morphAttributes.position=Array.from({length:v.expressions},()=>{
   const motion=take(Int8Array,n*3)
   return new T.BufferAttribute(Float32Array.from(motion,x=>x*.0001),3)
  })
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(nq,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 g.setAttribute('skinIndex',new T.BufferAttribute(bi,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(bw,4,true))
 // Hair, eyes, brows and lashes are not under the shirt, however near it they are.
 const loose=i=>uv[2*i]>32767&&uv[2*i+1]>29700&&!(uv[2*i]>53200&&uv[2*i+1]<44600)
 g.setIndex(tuck(pos,nq,cloth,idx,bi,bw,loose,rig.heads));addLevels(g,crowdCells)
 eyelids(g,pos)
 g.computeBoundingSphere();g.boundingSphere.radius*=1.35
 return g
}
function variantMaterial(k){
 if(materials[k])return materials[k]
 const map=new T.TextureLoader().load(atlases[k])
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return materials[k]=bodyMaterial(map)
}
// One material for a whole person. Which part a pixel belongs to follows from
// its place in the atlas (tools/portraits.py): skin lets light through, so its
// shaded edge is soft and red; eyes are wet; hair shines along the strands and
// its edges fade over the picture's four samples instead of ending in steps.
// near adds the relief of pores, lips and strands. more: a further change to
// the shader, with a key of its own.
export function bodyMaterial(map,near=false,more=null,key=''){
 const m=new T.MeshStandardMaterial({map,roughness:.8,metalness:0,vertexColors:true,alphaTest:.43,side:T.DoubleSide,alphaToCoverage:true})
 m.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader
   .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment
    .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
     vec3 lit=irradiance;
     if(flesh>0.){vec3 through=vec3(.2,.09,.06);lit=max(vec3(0.),(dot(geometryNormal,directLight.direction)+through)/(1.+through))*directLight.color;}
     reflectedLight.directDiffuse += lit * BRDF_Lambert( material.diffuseColor );`))
   .replace('#include <common>','#include <common>\nfloat flesh=0.,strands=0.,wet=0.,fine=0.;')
   .replace('#include <map_fragment>',`{float u=vMapUv.x,v=1.-vMapUv.y;
     if(u<.2735||(u<.5&&v<.547)||(u>.8125&&v>.321&&v<.539))flesh=1.;
     else if(u>.5&&u<.8095&&v<.54)strands=1.;
     else if(u>.8125&&u<.875&&v<.125)wet=1.;
     else if(u>.8125&&v<.321)fine=1.;}
     #include <map_fragment>`)
   .replace('#include <alphatest_fragment>',`float edge=diffuseColor.a;
     diffuseColor.a=fine>0.?smoothstep(.04,.7,edge):clamp((edge-alphaTest)/max(fwidth(edge)*1.4,strands*.45+.0001)+.5,0.,1.);
     if(diffuseColor.a<.03)discard;`)
   // The picture's samples need the coverage, which three.js overwrites with 1.
   .replace('#include <opaque_fragment>',sound('outgoingLight','diffuseColor.rgb*.3')+'gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=flesh>0.?.56:strands>0.?.66:wet>0.?.09:fine>0.?.95:roughnessFactor;`)
  // Dark hair must not turn grey on the crown under an open sky.
  sh.fragmentShader=sh.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nif(strands>0.){float dark=smoothstep(.12,.02,dot(diffuseColor.rgb,vec3(.3333)));material.specularColor*=mix(.45,.16,dark);material.specularF90*=mix(.3,.12,dark);material.roughness=mix(material.roughness,.8,dark);}')
  if(near)sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(flesh+strands>0.){
    vec2 dx=dFdx(vMapUv),dy=dFdy(vMapUv);float deep=flesh>0.?.002:.0016,h=texture2D(map,vMapUv).g;
    vec2 rise=deep*vec2(texture2D(map,vMapUv+dx).g-h,texture2D(map,vMapUv+dy).g-h);
    vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),a=cross(-py,normal),b=cross(normal,-px);float det=dot(-px,a);
    // Seen exactly edge-on there is nothing to tilt.
    vec3 tilt=abs(det)*normal-sign(det)*(rise.x*a+rise.y*b);if(dot(tilt,tilt)>1e-30)normal=normalize(tilt);
   }`)
  more?.(sh)
 }
 m.customProgramCacheKey=()=>'body'+(near?'n':'')+key
 return m
}
export const variants=info.variants
export const guestVariants=info.variants.map((v,i)=>v.role==='guest'&&!v.big?i:-1).filter(i=>i>=0)
export const bigVariants=info.variants.map((v,i)=>v.big?i:-1).filter(i=>i>=0)
export const crewVariant=role=>info.variants.findIndex(v=>v.role===role)

const propMats={}
const mat=(c,r=.5,m=0)=>propMats[c+'_'+r]??=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})
function prop(kind){
 const g=new T.Group(),add=(geo,c,x=0,y=0,z=0,r)=>{const m=new T.Mesh(geo,mat(c,r));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m}
 if(kind==='phone'||kind==='pocket phone'){
  const shell=new T.Shape(),w=.036,h=.073,r=.009
  shell.moveTo(-w+r,-h)
  shell.lineTo(w-r,-h);shell.quadraticCurveTo(w,-h,w,-h+r)
  shell.lineTo(w,h-r);shell.quadraticCurveTo(w,h,w-r,h)
  shell.lineTo(-w+r,h);shell.quadraticCurveTo(-w,h,-w,h-r)
  shell.lineTo(-w,-h+r);shell.quadraticCurveTo(-w,-h,-w+r,-h)
  add(new T.ExtrudeGeometry(shell,{depth:.007,bevelThickness:.001,bevelSize:.001,bevelSegments:2,curveSegments:3}),0x1a2029,0,0,-.0035,.34)
  add(new T.BoxGeometry(.066,.135,.001),0x345775,0,0,.0047,.16)
  for(const y of [.056,.038]){
   add(new T.CylinderGeometry(.008,.008,.003,12),0x525865,-.022,y,-.005).rotation.x=Math.PI/2
   add(new T.CylinderGeometry(.006,.006,.004,12),0x090e19,-.022,y,-.005,.17).rotation.x=Math.PI/2
  }
 }else if(kind==='water bottle'){
  add(new T.CylinderGeometry(.031,.03,.166,16),0x98c7dc,0,0,0,.22)
  add(new T.CylinderGeometry(.014,.031,.03,16),0x98c7dc,0,.098,0,.22)
  add(new T.CylinderGeometry(.015,.015,.016,16),0x1a4d91,0,.12)
  add(new T.CylinderGeometry(.032,.032,.044,16),0xf5f7ed,0,.023)
 }
 else if(kind==='hat'){add(new T.SphereGeometry(.1,10,6,0,Math.PI*2,0,Math.PI/2),0x2a3e7a,0,0,.03,.8).scale.set(1,.7,1.08);add(new T.CylinderGeometry(.07,.07,.008,10),0x2a3e7a,0,0,.12,.8).scale.set(1,1,.7)}
 else if(kind==='drawstring bag')add(new T.BoxGeometry(.22,.3,.04),0x1d1d24,0,-.17,.02,.9)
 else if(kind==='sunglasses')add(new T.BoxGeometry(.14,.045,.02),0x0b0b0b,0,-.02,.03,.2)
 else if(kind==='keys')add(new T.TorusGeometry(.018,.004,5,10),0xb8b8b0,0,-.03,.02,.3)
 else if(kind==='vape')add(new T.BoxGeometry(.025,.1,.015),0x6a6a74,0,-.02,.025,.3)
 else if(kind==='flip-flops')add(new T.BoxGeometry(.09,.02,.25),0x2f7a46,0,-.04,.04,.9)
 else add(new T.BoxGeometry(.06,.06,.06),0x777777,0,-.02,.03)
 return g
}
const tmpQ=new T.Quaternion(),tmpQ2=new T.Quaternion(),tmpQ3=new T.Quaternion(),tmpE=new T.Euler(),tmpW=V()
const grips=new Map(),fists=new Map(),pads=new Map(),thighs=[]
// The rotation that takes direction a to c, and b as near d as that allows.
const frame=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize();return new T.Matrix4().makeBasis(x,y,x.clone().cross(y))}
const turnBasis=(a,b,c,d)=>new T.Quaternion().setFromRotationMatrix(frame(c,d).multiply(frame(a,b).transpose()))
const fingerTurns=Array.from({length:3},()=>new T.Quaternion())
export class Person{
 constructor(k){
  this.root=new T.Group()
  this.q=names.map(()=>new T.Quaternion())
  this.setVariant(k)
 }
 // Swap body, clothing and proportions in place (a new ticket in the same seat).
 setVariant(k){
  if(k===this.variant)return
  const v=info.variants[k],props=this.props
  if(props)this.hold(null)
  if(this.mesh){this.mesh.skeleton.dispose();this.root.remove(this.mesh)}
  this.transition=null
  if(this.bones)this.root.remove(this.bones[0])
  this.variant=k;this.info=v
  this.bones=names.map(()=>new T.Bone())
  this.rest=v.heads.map(h=>V(...h))
  this.bones.forEach((b,i)=>{
   b.name=names[i]
   const p=parents[i]
   b.position.copy(this.rest[i]).sub(p<0?V():this.rest[p])
   ;(p<0?this.root:this.bones[p]).add(b)
  })
  const tip=n=>V(...v.tips[n])
  // Rest directions of each limb segment, in character space.
  this.dir={};this.len={}
  for(const s of ['L','R']){
   for(const [a,b] of [['upperarm','forearm'],['forearm','hand'],['thigh','shin'],['shin','foot']]){
    this.dir[a+'.'+s]=this.at(b+'.'+s).sub(this.at(a+'.'+s)).normalize()
    this.len[a+'.'+s]=this.at(b+'.'+s).distanceTo(this.at(a+'.'+s))
   }
  }
  this.height=v.hi[1]
  // Rest frame of each hand, for the finger curl and for placing the palm:
  // fingers point along fdir, curl about the knuckle axis toward the palm
  // normal, and a held bar sits just inside the knuckle row.
  this.palm={}
  for(const s of ['L','R']){
   const knuckle=tip('palm.'+s),curl=V(...v.tips['curl.'+s]),fdir=tip('hand.'+s).sub(knuckle).normalize()
   const normal=curl.clone().cross(fdir).normalize()
   this.palm[s]={curl,thumb:V(...v.tips['thumbcurl.'+s]),fdir,normal,pinky:s==='L'?curl.clone():curl.clone().negate(),
    thumbDir:tip('thumbtip.'+s).sub(this.at('thumb.'+s)).normalize(),thumbTip:tip('thumbtip.'+s),knuckle,size:v.hi[1]/1.75,
    grip:knuckle.clone().addScaledVector(normal,.034).addScaledVector(fdir,-.009).sub(this.at('hand.'+s))}
   // Thumbs-up: the thumb swung out along the hand's thumb-side edge.
   const P=this.palm[s],up=P.pinky.clone().negate().addScaledVector(fdir,.15).normalize()
   P.thumbUp=new T.Quaternion().setFromUnitVectors(P.thumbDir,up)
   const across=fdir.clone().multiplyScalar(.52).addScaledVector(normal,.63).addScaledVector(P.pinky,.56)
   P.opposed=new T.Quaternion().setFromUnitVectors(P.thumbDir,across.normalize())
   // Per finger: its own knuckle axis, and the swing about the palm normal that
   // lays it alongside the middle finger.
   const mid=V(...v.tips['fdir3.'+s])
   const flat=d=>d.clone().addScaledVector(normal,-d.dot(normal)).normalize()
   P.finger=['2','3','4','5'].map(n=>{
    const d=flat(V(...v.tips['fdir'+n+'.'+s])),m=flat(mid)
    return {ax:V(...v.tips['fax'+n+'.'+s]),close:Math.atan2(d.clone().cross(m).dot(normal),d.dot(m))}
   })
  }
  this.hipHeight=v.heads[0][1]
  // MakeHuman's rest stance is wide. Bring the feet in under the hips.
  const th=this.at('thigh.L'),ft=this.at('foot.L')
  this.stance=-Math.atan2(ft.x-th.x-.03,th.y-ft.y)
  this.mesh=new T.SkinnedMesh(variantGeometry(k),variantMaterial(k))
  this.lids=lidFrames.get(this.mesh.geometry)
  this.mesh.castShadow=this.mesh.receiveShadow=true;levelled(this.mesh,crowdFar)
  this.root.add(this.mesh)
  const rootPos=this.root.position.clone(),rootQ=this.root.quaternion.clone(),parent=this.root.parent
  parent?.remove(this.root)
  this.root.position.set(0,0,0);this.root.quaternion.identity()
  this.root.updateMatrixWorld(true)
  this.twistBones=['L','R'].map(s=>{
   const b=new T.Bone();b.name='radius.'+s;this.bone('forearm.'+s).add(b);return b
  })
  this.root.updateMatrixWorld(true)
  this.mesh.bind(new T.Skeleton([...this.bones,...this.twistBones]))
  this.root.position.copy(rootPos);this.root.quaternion.copy(rootQ);parent?.add(this.root)
  // Skinned bounds are computed from the posed vertices on demand. Use a fixed,
  // generous sphere instead: cheap for culling and never clips a pose.
  this.mesh.boundingSphere=new T.Sphere(V(0,this.hipHeight,.1),this.height*.75)
  this.props=null
  if(props)this.hold(props.kind)
 }
 // Change only the surface. Never rebind a posed skeleton or detach held props.
 surface(geometry=variantGeometry(this.variant),material=variantMaterial(this.variant)){
  this.mesh.geometry=geometry
  this.mesh.material=material
  this.mesh.morphTargetInfluences=undefined
  this.mesh.morphTargetDictionary=undefined
  this.mesh.updateMorphTargets()
  this.lids=lidFrames.get(geometry)
 }
 // First-person inspection uses the same uniform, skin, wrist and fingers.
 // Share vertex data but draw just the right arm, cutting inside the sleeve.
 armOnly(){
  const src=this.mesh.geometry,g=new T.BufferGeometry(),ix=finest(src)
  for(const [key,value] of Object.entries(src.attributes))g.setAttribute(key,value)
  const keep=[],skin=src.attributes.skinIndex,x=src.attributes.position
  const arm=i=>{
   const b=skin.getX(i)
   return b===index['forearm.R']||b===names.length+1||b===index['hand.R']||
    b>=index['f2.R']&&b<names.length||b===index['upperarm.R']&&x.getX(i)<-.22
  }
  for(let i=0;i<ix.length;i+=3)if(arm(ix[i])&&arm(ix[i+1])&&arm(ix[i+2]))keep.push(ix[i],ix[i+1],ix[i+2])
  g.setIndex(keep)
  this.surface(g,this.mesh.material)
  this.mesh.castShadow=false
  this.mesh.frustumCulled=false
 }
 // The player's camera can be farther from the seat than an arm length.
 // Keep fingers and wrist at real scale on the hardware and fit only the
 // sleeve and forearm along the sight line, ending below the camera.
 inspectArm(camera,vertical,curl,bar){
  const pinky=vertical?V(0,-1,0):bar?V(-1,0,.06):V(-1,.17,0)
  const normal=vertical?V(.94,0,.26):bar?V(0,-.82,.57):V(0,-.63,.77)
  const q=this.handTurn('R',pinky,normal)
  const wrist=this.palm.R.grip.clone().applyQuaternion(q).negate()
  const elbow=wrist.clone().lerp(camera,.4).add(V(-.09,-.08,0))
  const shoulder=elbow.clone().lerp(camera,1.65)
  const upper='upperarm.R',lower='forearm.R',pole=V(-.48,-.85,-.18)
  this.aim(upper,elbow.clone().sub(shoulder),pole)
  this.aim(lower,wrist.clone().sub(elbow),pole)
  this.turnHand('R',q)
  this.fingers('R',blendHands('open',bar?'grip':'phone',curl))
  // Build the transforms about the bones' long axes. The child receives
  // the inverse parent scale so the hand cannot stretch with the sleeve.
  const segment=(name,start,end,parent)=>{
   const basis=new T.Matrix4().makeRotationFromQuaternion(this.q[index[name]])
   if(end){
    const {x,y,z}=this.dir[name],k=start.distanceTo(end)/this.len[name]-1
    basis.multiply(new T.Matrix4().set(
     1+k*x*x,k*x*y,k*x*z,0, k*y*x,1+k*y*y,k*y*z,0,
     k*z*x,k*z*y,1+k*z*z,0, 0,0,0,1))
   }
   basis.setPosition(start)
   const b=this.bone(name)
   b.matrixAutoUpdate=false
   b.matrix.copy(parent).invert().multiply(basis)
   b.matrixWorldNeedsUpdate=true
   return basis
  }
  const base=new T.Matrix4().setPosition(this.at('shoulder.R'))
  const sleeve=segment(upper,shoulder,elbow,base)
  const fore=segment(lower,elbow,wrist,sleeve)
  segment('hand.R',wrist,null,fore)
 }
 // Measure the rendered grip, including any transition and view-model scale.
 gripPoint(s){
  return this.root.worldToLocal(this.bone('hand.'+s).localToWorld((this.holding?.[s]?.centre??this.palm[s].grip).clone()))
 }
 // A small object in the right hand: a phone, bottle, hat or bag.
 hold(kind){
  if(this.props?.kind===kind)return
  if(this.props){
   this.props.obj.removeFromParent()
   this.props.obj.children.forEach(mesh=>mesh.geometry.dispose())
   this.props=null
  }
  if(!kind)return
  const obj=prop(kind),hand=this.bone('hand.R')
  const P=this.palm.R,phone=kind.includes('phone')
  // Seat the prop in the palm, with the screen towards the guest and the
  // bottle axis running through the curled fingers.
  const up=phone?P.fdir:P.pinky.clone().negate()
  const across=up.clone().cross(P.normal).normalize()
  obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,across.clone().cross(up)))
  obj.position.copy(P.grip)
  if(phone)obj.position.addScaledVector(P.normal,-.01).addScaledVector(up,.023)
  else if(kind!=='water bottle')obj.position.addScaledVector(P.normal,-.02)
  hand.add(obj)
  this.props={kind,obj}
 }
 at(name){return this.rest[index[name]].clone()}
 bone(name){return this.bones[index[name]]}
 // Character-space position of a bone's head under the current pose.
 joint(name,out=V()){
  // Local forward kinematics only. Avoid walking the entire 51-bone tree
  // (and its ancestors) several times per limb, per guest, every frame.
  let i=index[name]
  out.copy(this.bones[i].position)
  while((i=parents[i])>=0)out.applyQuaternion(this.bones[i].quaternion).add(this.bones[i].position)
  return out
 }
 // Set one bone's character-space rotation, converting to the parent's frame.
 world(i,q){
  const p=parents[i]
  this.q[i].copy(q)
  this.bones[i].quaternion.copy(p<0?q:tmpQ.copy(this.q[p]).invert().multiply(q))
 }
 local(i,x=0,y=0,z=0,order='YXZ'){
  const p=parents[i]
  this.bones[i].quaternion.setFromEuler(tmpE.set(x,y,z,order))
  this.q[i].copy(p<0?this.bones[i].quaternion:tmpQ.copy(this.q[p]).multiply(this.bones[i].quaternion))
 }
 // Curl one hand. Each finger bends at its knuckle (f), middle joint (t) and
 // last joint (d), about its own knuckle axis, and with ad>0 swings in beside
 // the middle finger so a closed hand has no gaps. The thumb bends at its base
 // (th), knuckle (tt) and tip (td); up>0 stands it straight up for a thumbs-up.
 // The little finger closes a touch further than the index, as real hands do.
 fingers(s,c,held,close=1){
  const P=this.palm[s],h=this.q[index['hand.'+s]],ad=c.ad??Math.min(1,Math.max(0,c.f/1.3))
  // Closing into a fist ends on this very hand's own (grip.js).
  const shut=c.shut>0?this.fistOf(s):null
  const chain=(names,qs)=>{
   let parent=h
   names.forEach((n,j)=>{
    const i=index[n+'.'+s]
    this.bones[i].quaternion.copy(qs[j])
    if(shut?.[n])this.bones[i].quaternion.slerp(shut[n],c.shut)
    if(held)this.bones[i].quaternion.slerp(held.joints[n],close)
    qs[j].copy(this.bones[i].quaternion)
    this.q[i].copy(parent).multiply(qs[j]);parent=this.q[i]
   })
  }
  const [q1,q2,q3]=fingerTurns
  for(const [k,f] of ['f2','f3','f4','f5'].entries()){
   const F=P.finger[k],more=1+(.045-.029*ad)*k*Math.sign(c.f)
   q1.setFromAxisAngle(F.ax,c.f*more).premultiply(tmpQ.setFromAxisAngle(P.normal,F.close*ad))
   q2.setFromAxisAngle(F.ax,(c.t??0)*more)
   q3.setFromAxisAngle(F.ax,(c.d??(c.t??0)*.6)*more)
   chain([f,f+'t',f+'d'],[q1,q2,q3])
  }
  // The handles have a fixed radius. Smaller hands abduct the thumb
  // further to pass behind the tube without poking out through the front.
  const spread=(c.handle||0)*(.33-.2*smooth((P.grip.length()-.075)/.021))
  q1.setFromAxisAngle(P.thumb,c.th-spread)
  if(c.oppose)q1.slerp(P.opposed,c.oppose)
  if(c.up)q1.slerp(P.thumbUp,c.up)
  q2.setFromAxisAngle(P.thumb,(c.tt??0)*(1-(c.up||0)))
  q3.setFromAxisAngle(P.thumb,(c.td??(c.tt??0)*.8)*(1-(c.up||0)))
  chain(['thumb','thumbtip','thumbd'],[q1,q2,q3])
 }
 padOf(s){
  const key=this.variant+s
  if(!pads.has(key))pads.set(key,palmPad(variantGeometry(this.variant),names,this.rest,this.palm[s],s))
  return pads.get(key)
 }
 fistOf(s){
  const key=this.variant+s
  if(!fists.has(key))fists.set(key,solveFist(variantGeometry(this.variant),names,this.rest,this.palm[s],s))
  return fists.get(key)
 }
 // The solved grip of one hand round a bar of radius r (this body's metres).
 // slant: how far the bar lies askew in the palm.
 gripOn(s,r,slant=0){
  const step=Math.round(r*1000),key=this.variant+s+step+'/'+Math.round(slant*50)
  if(!grips.has(key))grips.set(key,solveGrip(variantGeometry(this.variant),names,this.rest,this.palm[s],s,step/1000,slant))
  return grips.get(key)
 }
 // Turn and place a hand round a bar: at a point on it, along (towards the
 // little finger), the palm facing palm. free: how far the hand may roll
 // round the bar towards the forearm, as it does to spare the wrist.
 gripBar(s,arm,out){
  const G=this.gripOn(s,arm.bar.r/(arm.bar.scale||1),arm.bar.slant||0),q=out,P=this.palm[s]
  q.copy(turnBasis(G.axis,P.normal,arm.pinky,arm.palm))
  const wrist=()=>arm.hand.clone().sub(G.centre.clone().applyQuaternion(q)),pole=arm.elbow||V((s==='L'?.6:-.6),-.3,-1)
  let at=wrist()
  if(arm.bar.free)for(let i=0;i<2;i++){
   this.reach('upperarm.'+s,'forearm.'+s,at,pole)
   const a=G.axis.clone().applyQuaternion(q),fore=this.dir['forearm.'+s].clone().applyQuaternion(this.q[index['forearm.'+s]]),f=P.fdir.clone().applyQuaternion(q)
   fore.addScaledVector(a,-fore.dot(a));f.addScaledVector(a,-f.dot(a))
   if(fore.lengthSq()<.02)break
   const want=turnBasis(G.axis,P.normal,arm.pinky,arm.palm),f0=P.fdir.clone().applyQuaternion(want);f0.addScaledVector(a,-f0.dot(a))
   const turn=Math.atan2(f0.clone().cross(fore).dot(a),f0.dot(fore)),free=arm.bar.free
   q.copy(want).premultiply(tmpQ2.setFromAxisAngle(a,free*Math.tanh(turn/free)));at=wrist()
  }
  return {G,at}
 }
 // Character-space rotation that turns the hand's rest pinky edge and palm
 // normal onto the given directions.
 // The first direction may instead set the fingers (fdir) or the thumb.
 handTurn(s,dir,palm,out=new T.Quaternion(),key='pinky'){
  const P=this.palm[s]
  const basis=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize();return new T.Matrix4().makeBasis(x,y,x.clone().cross(y))}
  const from=basis(P[key],P.normal),to=basis(dir,palm)
  return out.setFromRotationMatrix(to.multiply(from.transpose()))
 }
 // Set the hand's character-space rotation and roll the forearm about its own
 // axis to share the turn, as the radius does, so the wrist never wrings.
 turnHand(s,q){
  const f=index['forearm.'+s],h=index['hand.'+s]
  const rel=tmpQ.copy(this.q[f]).invert().multiply(q)
  const axis=this.dir['forearm.'+s]
  // Swing-twist split of rel about the forearm's rest axis.
  const d=rel.x*axis.x+rel.y*axis.y+rel.z*axis.z
  const twist=tmpQ2.set(axis.x*d,axis.y*d,axis.z*d,rel.w)
  if(twist.lengthSq()<1e-9)twist.identity();else twist.normalize()
  this.twistBones[s==='L'?0:1].quaternion.copy(twist)
  this.world(h,q)
 }
 // A hanging hand: fingers carry on from the forearm, palm toward the thigh and
 // a little back.
 relaxHand(s,palm){
  const side=s==='L'?1:-1
  const fore=this.dir['forearm.'+s].clone().applyQuaternion(this.q[index['forearm.'+s]])
  const fdir=fore.clone().add(V(-side*.12,0,.1)).normalize()
  const q=this.handTurn(s,fdir,palm||V(-side,0,-.35),tmpQ3,'fdir')
  this.turnHand(s,q)
 }
 // Point a limb segment along dir (character space), keeping the bend plane facing pole.
 // Knees bend forward, so a leg's front faces its pole; elbows point back, so an
 // arm's back faces its pole.
 aim(name,dir,pole){
  const i=index[name],rest=this.dir[name]
  tmpQ2.setFromUnitVectors(rest,tmpW.copy(dir).normalize())
  if(pole){
   // Twist about the new direction so the rest front (or back) maps toward the pole.
   const fwd=V(0,0,name.endsWith('arm.L')||name.endsWith('arm.R')?-1:1).applyQuaternion(tmpQ2),d=tmpW
   const a=fwd.clone().addScaledVector(d,-fwd.dot(d)).normalize(),b=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
   if(a.lengthSq()>1e-6&&b.lengthSq()>1e-6){
    const ang=Math.atan2(a.clone().cross(b).dot(d),a.dot(b))
    tmpQ2.premultiply(tmpQ.setFromAxisAngle(d,ang))
   }
  }
  this.world(i,tmpQ2)
 }
 // Two-bone IK from the upper joint (already placed) to target, bending toward pole.
 reach(upper,lower,target,pole){
  const s=this.joint(upper,V()),a=this.len[upper],b=this.len[lower]
  const d=target.clone().sub(s),length=Math.max(d.length(),Math.abs(a-b)+1e-3)
  // Ease through the last few centimetres of extension. Hard clamping
  // makes an almost straight elbow pop as the target crosses full reach.
  const soft=upper.startsWith('upperarm')?.032:0,limit=a+b-1e-4
  const dist=soft&&length>limit-soft?limit-soft*Math.exp((limit-soft-length)/soft):Math.min(length,limit)
  d.normalize()
  const x=(a*a-b*b+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,a*a-x*x))
  const up=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
  const elbow=s.clone().addScaledVector(d,x).addScaledVector(up,h)
  const end=s.clone().addScaledVector(d,dist)
  this.aim(upper,elbow.clone().sub(s),up)
  this.aim(lower,end.clone().sub(elbow),up)
  return end
 }
 // Crossfade only at changes of action. Continuous targets (e.g. a bar
 // in motion) stay exact once contact has been made. Never blend across
 // tickets, time jumps, or a restarted shift.
 transitionTo(action,t,id,duration=.24){
  const prev=this.transition
  if(!prev||id!==prev.id||t<prev.t||t-prev.t>.45){
   this.transition={action,t,id}
  }else{
   if(prev.action!==action){
    prev.action=action;prev.start=t;prev.duration=duration
    prev.from=this.mesh.skeleton.bones.map(b=>b.quaternion.clone())
    prev.hips=this.bones[0].position.clone()
   }
   prev.t=t
  }
 }
 // Full pose. Angles in radians; targets in character space (feet on y=0, facing +Z).
 // A hand laid on its own thigh, near the knee or as far down as the arm
 // reaches, fingers forward and a little inward. Returns the wrist and sets q
 // to the hand's turn.
 lapHand(s,q){
  const d=s==='L'?1:-1,P=this.palm[s],hip=this.joint('thigh.'+s,V()),leg=this.joint('shin.'+s,V()).sub(hip),along=leg.clone().normalize(),up=V(.42*d,1,0)
  up.addScaledVector(along,-up.dot(along)).normalize()
  const inward=V().crossVectors(up,along).normalize();if(inward.x*d>0)inward.negate()
  // The heel of the hand rides higher than the fingers, which follow the
  // slope of the thigh (fitted on ten bodies, lap in hands below).
  const point=along.clone().multiplyScalar(.8).addScaledVector(inward,.6),face=up.clone().negate()
  point.addScaledVector(up,-.668);face.addScaledVector(along,-.534).addScaledVector(inward,-.131)
  this.handTurn(s,point,face,q,'fdir')
  // The grip's centre is 3.4 cm from the knuckles, the skin of the palm half that.
  const wrist=P.grip.clone().applyQuaternion(q).negate().addScaledVector(up,this.thighRadius()+.008*P.size).add(hip)
  const from=this.joint('upperarm.'+s,V()),long=.985*(this.len['upperarm.'+s]+this.len['forearm.'+s])
  let u=.76;while(u>.4&&from.distanceTo(tmpW.copy(wrist).addScaledVector(leg,u))>long)u-=.02
  return wrist.addScaledVector(leg,u)
 }
 // From the thigh bone to the cloth or skin over it, near the knee.
 thighRadius(){
  const k=this.variant;if(thighs[k])return thighs[k]
  const g=variantGeometry(k),P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,a=this.at('thigh.L'),line=this.at('shin.L').sub(a),l=line.length(),v=V(),out=V(.42,0,1);line.normalize();out.addScaledVector(line,-out.dot(line)).normalize()
  const far=[]
  for(let i=0;i<P.count;i++){
   if(I.getX(i)!==index['thigh.L']||W.getX(i)<.5)continue
   v.fromBufferAttribute(P,i).sub(a);const u=v.dot(line);if(u<.6*l||u>.92*l)continue
   v.addScaledVector(line,-u);const r=v.length();if(v.dot(out)>.85*r)far.push(r)
  }
  far.sort((x,y)=>x-y)
  return thighs[k]=far[Math.floor(far.length*.8)]??.07
 }
 pose(p){
  if(this.lids)this.mesh.geometry=this.lids[Math.round(Math.max(p.blink||0,restingLid)*5)]
  else if(this.mesh.morphTargetInfluences)this.mesh.morphTargetInfluences[0]=Math.max(p.blink||0,restingLid)
  const hips=p.hips||this.rest[0]
  this.bones[0].position.copy(hips)
  this.local(0,p.pitch||0,p.yaw||0,p.roll||0)
  const lean=p.lean||0,twist=p.twist||0
  this.local(index.spine,lean*.45,twist*.4,(p.sway||0)*.5)
  this.local(index.chest,lean*.4+(p.chest||0),twist*.4,(p.sway||0)*.5)
  this.local(index.neck,(p.neck||0)-lean*.35,(p.look||0)*.4,0)
  this.local(index.head,(p.nod||0)-lean*.25,(p.look||0)*.6,p.tilt||0)
  for(const s of ['L','R']){
   const side=s==='L'?1:-1
   const arm=p.arms?.[s]
   this.local(index['shoulder.'+s],0,-side*(arm?.forward||0),side*((p.shrug||0)+(arm?.lift||0)))
   const leg=p.legs?.[s]
   if(leg?.foot){
    this.reach('thigh.'+s,'shin.'+s,leg.foot,leg.knee||V(0,0,1))
    // sole: [pitch, yaw] sets the foot itself on the ground.
    if(leg.sole)this.world(index['foot.'+s],tmpQ3.setFromEuler(tmpE.set(leg.sole[0],leg.sole[1],0,'YXZ')))
    else this.local(index['foot.'+s],leg.toe||0,0,0)
   }else{
    const l=leg||{}
    this.local(index['thigh.'+s],l.thigh||0,0,side*(l.spread||0))
    this.local(index['shin.'+s],l.knee||0,0,0)
    this.local(index['foot.'+s],l.ankle||0,0,0)
   }
   if(arm?.lap){
    // At rest on the thigh, wherever the leg is.
    const q=new T.Quaternion(),at=this.lapHand(s,q)
    arm.from=arm.from?arm.from.lerp(at,arm.lap):at
    arm.restTurn=this.handTurn(s,arm.rest?.fdir??V(-side*.1,-1,.22),arm.rest?.palm??V(-side,0,-.3),new T.Quaternion(),'fdir').slerp(q,arm.lap)
   }
   let held=null
   if(arm?.hand&&arm.bar){
    const q=new T.Quaternion(),{G,at}=this.gripBar(s,arm,q),mix=arm.from?arm.mix:1
    held=G
    if(arm.from){
     at.lerp(arm.from,1-mix)
     q.slerp(arm.restTurn??this.handTurn(s,arm.rest?.fdir??V(-side*.1,-1,.22),arm.rest?.palm??V(-side,0,-.3),new T.Quaternion(),'fdir'),1-mix)
    }
    this.reach('upperarm.'+s,'forearm.'+s,at,arm.elbow||V(side*.6,-.3,-1));this.turnHand(s,q)
   }else if(arm?.hand&&arm.palm&&(arm.pinky||arm.fdir||arm.thumbDir)){
    // Hand turned to a set direction. With grip, the target is the centre of
    // the bar inside the curled fingers, not the wrist.
    const key=arm.thumbDir?'thumbDir':arm.fdir?'fdir':'pinky'
    const q=this.handTurn(s,arm[key],arm.palm,tmpQ3,key)
    const wrist=arm.grip?arm.hand.clone().sub(this.palm[s].grip.clone().applyQuaternion(q)):arm.hand
    if(arm.from){
     wrist.lerp(arm.from,1-arm.mix)
     if(!arm.follow)q.slerp(this.handTurn(s,arm.rest?.fdir??V(-side*.1,-1,.22),arm.rest?.palm??V(-side,0,-.3),new T.Quaternion(),'fdir'),1-arm.mix)
    }
    this.reach('upperarm.'+s,'forearm.'+s,wrist,arm.elbow||V(side*.6,-.3,-1))
    if(arm.follow){
     const fore=this.dir['forearm.'+s].clone().applyQuaternion(this.q[index['forearm.'+s]])
     q.slerp(this.handTurn(s,fore,V(-side,0,-.2),new T.Quaternion(),'fdir'),1-arm.mix)
    }
    this.turnHand(s,q)
   }else if(arm?.hand){
    this.reach('upperarm.'+s,'forearm.'+s,arm.hand,arm.elbow||V(side*.6,-.3,-1))
    this.relaxHand(s,arm.palm||V(-side*.5,-.85,-.1))
   }else{
    // Relaxed: hang the arm at the side from the shoulder.
    const sh=this.joint('upperarm.'+s,V()),a=arm||{}
    const target=sh.clone().add(V(side*(.035+(a.out||0)),(a.up||0)-(this.len['upperarm.'+s]+this.len['forearm.'+s])*.96,(a.swing||0)+.03))
    this.reach('upperarm.'+s,'forearm.'+s,target,V(side*.05,0,-1))
    this.relaxHand(s,a.palm)
   }
   const c=arm?.fingers
   ;(this.holding??={})[s]=held
   this.fingers(s,typeof c==='string'?hands[c]:c||hands.relaxed,held,arm?.close??1)
  }
  const tr=this.transition
  if(tr?.from){
   const k=1-smooth((tr.t-tr.start)/tr.duration)
   if(k){
    this.bones[0].position.lerp(tr.hips,k)
    this.mesh.skeleton.bones.forEach((b,i)=>b.quaternion.slerp(tr.from[i],k))
   }else tr.from=null
  }
 }
}
// Finger curls: knuckles, middle joints, thumb base, thumb tip (radians).
const hands={
 relaxed:{f:.3,t:.38,d:.22,th:.12,tt:.15,td:.12,ad:.2},
 lap:{f:.067,t:.11,d:.088,th:.255,tt:.1,td:.05,ad:.4},
 open:{f:-.06,t:0,d:0,th:-.15,tt:0,td:0,ad:0},
 grip:{f:.58,t:1.02,d:.72,th:0,tt:.12,td:.06,ad:.88,handle:1},
 fist:{f:1.28,t:1.44,d:.83,th:.32,tt:.68,td:.64,ad:1,oppose:1,shut:1},
 thumbsup:{f:1.28,t:1.44,d:.83,th:0,tt:0,td:0,ad:1,up:1,shut:1},
 phone:{f:.43,t:.62,d:.35,th:.21,tt:.16,td:.14,ad:.54},
}
const fingerKeys=['f','t','d','th','tt','td','ad','up','oppose','handle','shut']
export function blendHands(a,b,k){
 a=typeof a==='string'?hands[a]:a;b=typeof b==='string'?hands[b]:b
 const val=(h,key)=>h[key]??(key==='d'?(h.t||0)*.6:key==='td'?(h.tt||0)*.8:key==='ad'?Math.min(1,Math.max(0,(h.f||0)/1.3)):0)
 return Object.fromEntries(fingerKeys.map(key=>[key,val(a,key)+(val(b,key)-val(a,key))*k]))
}
// Short asymmetric blinks and a slow breathing cycle, staggered per guest.
// All motion is sampled in simulation time, including during replay and pause.
export function idle(t,id){
 const phase=t*(1.45+.09*(id%6))+id*1.73,breath=Math.sin(phase)
 const u=(t+id*.731)%(3.1+.33*(id%7))
 return {blink:smooth(u/.066)*smooth((.19-u)/.105),chest:.009*breath,shrug:.019*breath,
  tilt:.022*Math.sin(phase*.38),twist:.038*Math.sin(phase*.49)}
}
// Walking pose at a stride phase (radians) and speed fraction 0..1.
export function walkPose(person,phase,speed=1,extra={}){
 const a=Math.sin(phase)*speed,b=Math.cos(phase)*speed,arm=Math.sin(phase-.32)*speed
 const lift=Math.abs(Math.sin(phase))*.025*speed
 const hips=person.rest[0].clone();hips.y+=lift-.015*speed
 person.pose({hips,pitch:.04*speed,yaw:.08*a,twist:-.17*a,sway:.028*b,lean:.06*speed+(extra.lean||0),look:extra.look||0,nod:extra.nod||0,
  legs:{L:{thigh:-.42*a,knee:.2*speed+.55*Math.max(0,-b)*speed,ankle:.12*a,spread:person.stance},R:{thigh:.42*a,knee:.2*speed+.55*Math.max(0,b)*speed,ankle:-.12*a,spread:person.stance}},
  arms:extra.arms||{L:{swing:-.18*arm,out:.025},R:{swing:.18*arm,out:.025}}})
}
export function standPose(person,t,id=0,extra={}){
 const hips=person.rest[0].clone(),w=Math.sin(t*.7+id)
 hips.x+=.02*w;hips.y-=.004
 person.pose({...idle(t,id),hips,roll:.025*w,sway:-.03*w,look:extra.look??.25*Math.sin(t*.31+id*2.1),nod:extra.nod??.04*Math.sin(t*.5+id),lean:extra.lean||0,
  legs:{L:{thigh:-.02,knee:.03+.03*Math.max(0,w),spread:person.stance+.02},R:{thigh:.01,knee:.03+.03*Math.max(0,-w),spread:person.stance-.02}},
  arms:extra.arms||{L:{swing:.03,out:.02},R:{swing:-.02,out:.02}}})
}
// ---- People who move on their own: feet planted on the ground, a stride that
// matches the distance walked, looks that jump and rest, and small gestures.
const noise=(a,b)=>{const q=Math.sin(a*127.1+b*311.7+7.3)*43758.5453;return q-Math.floor(q)}
// Where someone looks: a quick turn of the head, then a rest.
export function gaze(t,id,{range=.6,rest=0,down=0}={}){
 const len=2+noise(id,1)*2.2,c=t/len+noise(id,2)*9,n=Math.floor(c),u=(c-n)*len
 const at=n=>noise(id,n*3+5)<.42?[rest,down]:[rest+(noise(id,n*3+6)-.5)*2*range,down+(noise(id,n*3+7)-.42)*.24]
 const k=smooth(u/.38),a=at(n-1),b=at(n)
 return {look:a[0]+(b[0]-a[0])*k,nod:a[1]+(b[1]-a[1])*k}
}
// Walking. d adds metres walked since the last frame to the person's own
// stride, v is the speed in m/s (both on the ground).
export function gaitPose(person,d,v,extra={}){
 person.hold(null)
 const k=person.root.scale.y||1,s=person.height/1.75,sp=Math.min(2.4,v/k/s),C=s*(.52+.62*Math.min(1.75,sp)),amp=Math.min(1,sp/1.1)
 const u0=person.gait=((person.gait??noise(person.variant,3))+d/k/C)%1
 const share=.62,front=share*C*.44,back=-share*C*.56,ball=.13*s
 const legs={},arms={}
 for(const [side,q] of [['L',1],['R',-1]]){
  const u=(u0+(q>0?0:.5))%1,r=person.at('foot.'+side)
  let z,y=0,p
  if(u<share){
   z=front+(back-front)*u/share
   p=u<.07?-.3*amp*(1-u/.07):.8*amp*smooth((u-.36)/(share-.36+.05))
   if(p>0){y=ball*Math.sin(p);z+=ball*(1-Math.cos(p))}
  }else{
   const w=(u-share)/(1-share),p0=.8*amp*smooth((share-.36)/(share-.31)),e=w*w*(3-2*w)
   p=p0+(-.3*amp-p0)*smooth(w*1.15)
   z=back+ball*(1-Math.cos(p0))*(1-w)+(front-back)*e;y=ball*Math.sin(p0)*(1-w)**2+.055*amp*Math.sin(Math.PI*w)
  }
  legs[side]={foot:V(r.x*.72,r.y+y,r.z+z),knee:V(q*.06,0,1),sole:[p,q*.1]}
  const a=-Math.cos((u0-.03)*2*Math.PI)*q
  arms[side]={swing:(.05+.17*amp)*a+(a<0?.02:.03),up:.05*amp*Math.max(0,a),out:.03}
 }
 const mid=2*Math.PI*(u0-.31),c=Math.cos(2*Math.PI*u0),hips=person.rest[0].clone()
 hips.y+=s*(-.034*amp-.008+.014*amp*Math.cos(2*mid));hips.x+=.022*Math.cos(mid);hips.z+=.01
 person.pose({hips,pitch:.03*amp,yaw:-.075*amp*c,twist:.2*amp*c,sway:.018*Math.cos(mid),roll:.02*amp*Math.cos(mid),lean:.03+.03*amp+(extra.lean||0),
  look:(extra.look||0),nod:extra.nod||0,blink:extra.blink||0,legs,arms:{...arms,...extra.arms}})
}
// What a hand does while its owner stands about. d is 1 for the left.
function gestureArm(person,g,d,t,id){
 const s=person.height/1.75,Y=person.rest[6].y,H=person.rest[0].y,X=Math.abs(person.rest[6].x),sway=.006*Math.sin(t*1.3+id+d)
 if(g==='hip')return {hand:V(d*(X+.105*s),H+.115*s,-.02*s),fdir:V(-d*.62,-.42,.66),palm:V(-d*.72,-.1,-.68),elbow:V(d*1,.05,-.55),fingers:{f:.25,t:.35,d:.2,th:-.1,tt:.1,ad:.5}}
 if(g==='pocket')return {hand:V(d*(X+.03*s),H+.02*s,.085*s),fdir:V(-d*.22,-.95,.18),palm:V(-d*.85,0,-.5),elbow:V(d*.75,0,-.9),fingers:{f:.45,t:.5,d:.3,th:.2,tt:.2,ad:.8}}
 if(g==='clasp')return {hand:V(d*.062*s,H+.045*s+sway-(d<0?.012:0),(.185+(d<0?.035:0))*s),fdir:V(-d*.86,-.45,.12),palm:V(0,.25,-1),elbow:V(d*.8,-.4,-.7),fingers:{f:.42,t:.5,d:.25,th:.15,tt:.15,ad:.8}}
 if(g==='cross')return d>0?{hand:V(-.075*s,Y-.255*s+sway,.215*s),fdir:V(-.96,.12,-.2),palm:V(0,-.2,-1),elbow:V(.45,-1,.12),forward:.12,fingers:{f:.2,t:.3,d:.2,th:.1,tt:.1,ad:.7}}
  :{hand:V(.085*s,Y-.225*s+sway,.255*s),fdir:V(.93,.05,-.32),palm:V(.1,-.1,-1),elbow:V(-.45,-1,.12),forward:.14,fingers:{f:.4,t:.5,d:.3,th:.1,tt:.1,ad:.7}}
 if(g==='phone')return {hand:V(-.075*s,Y-.29*s+sway,.3*s),fdir:V(.3,.78,.5),palm:V(.35,.45,-.95),elbow:V(-.42,-.95,-.25),fingers:'phone'}
 if(g==='hair')return {hand:V(d*(.115+.012*Math.sin(t*2.1))*s,Y+.2*s,.055*s),fdir:V(-d*.35,.8,-.35),palm:V(-d*.9,0,-.3),elbow:V(d*1,-.35,.35),lift:.12,fingers:{f:.2,t:.3,d:.2,th:.1,tt:.1,ad:.2}}
 if(g==='point')return {hand:V(d*(X+.06*s),Y+.1*s,.47*s),fdir:V(d*.05,.35,1),palm:V(-d*.4,-1,0),elbow:V(d*.6,-1,-.2),lift:.08,forward:.15,fingers:{f:.55,t:.7,d:.4,th:.2,tt:.2,ad:.9}}
 return null
}
const gestures=[['',''],['',''],['pocket',''],['pocket','pocket'],['hip',''],['','hip'],['clasp','clasp'],['cross','cross'],['','phone'],['hair',''],['','']]
// Standing about: weight on one leg, feet flat, now and then something else
// to do with the hands. extra.arms or extra.gesture ([left, right]) fixes them.
export function idlePose(person,t,id=0,extra={}){
 const s=person.height/1.75,L=8+7*noise(id,11),c=t/L+noise(id,12)*7,n=Math.floor(c),g=extra.gesture??gestures[Math.floor(noise(id,n+20)*gestures.length)]
 if(!extra.arms)person.transitionTo('idle:'+g,t,id,.75)
 person.hold(!extra.arms&&g[1]==='phone'?'phone':null)
 const W=6+6*noise(id,13),cw=t/W+noise(id,14)*5,m=Math.floor(cw),wt=q=>(noise(id,q+60)<.5?-1:1)*(.45+.55*noise(id,q+90)),w=wt(m-1)+(wt(m)-wt(m-1))*smooth((cw-m)*W/1.1)
 const hips=person.rest[0].clone();hips.x+=.042*s*w;hips.y-=(.012+.012*Math.abs(w))*s;hips.z-=.006
 const life=idle(t,id),eye=g[1]==='phone'?{look:.06,nod:.3}:gaze(t,id,{rest:extra.look||0}),legs={},arms={}
 for(const [side,d] of [['L',1],['R',-1]]){
  const r=person.at('foot.'+side),free=Math.max(0,-w*d)
  // About a hip's width between the feet, a little more on the free side.
  legs[side]={foot:V(d*(.1*s+.012+.03*free+.025*noise(id,30)),r.y,r.z+.055*free*(noise(id,31)<.7?1:-.6)),knee:V(d*(.12+.12*free),0,1),sole:[0,d*(.13+.16*free)]}
  arms[side]=gestureArm(person,g[d>0?0:1],d,t,id)||{swing:.025*(d*w>0?1:-.3),out:.018+.012*noise(id,33+d),fingers:'relaxed'}
 }
 person.pose({...life,hips,roll:.05*w,sway:-.055*w,yaw:.07*w,twist:life.twist-.05*w,look:eye.look,nod:eye.nod+(extra.nod||0),tilt:life.tilt-.02*w,lean:extra.lean||0,legs,arms:extra.arms||arms})
}
// A guest of a given height: the body nearest in build, and how much to scale
// it, wider for a heavier build. p.tall in metres, p.kg.
const guestHeights=[...guestVariants,...bigVariants].map(k=>[k,info.variants[k].hi[1]])
export function lookSized(id,p){
 if(!p?.tall)return {variant:lookFor(id,p),scale:[1,1,1]}
 const heavy=p.oversize||p.kg>=93,list=guestHeights.filter(([k])=>bigVariants.includes(k)===heavy).sort((a,b)=>Math.abs(a[1]-p.tall)-Math.abs(b[1]-p.tall)||a[0]-b[0])
 // One of the five nearest; people who came in together never share one.
 const [variant,h]=list[(id*3+Math.floor(id/5))%Math.min(list.length,5)],k=Math.max(.78,Math.min(1.2,p.tall/h))
 const bmi=p.kg/p.tall**2,w=Math.max(.95,Math.min(1.12,1+(bmi-(heavy?34:22.5))*.011))
 return {variant,scale:[k*w,k,k*(1+(w-1)*1.2)]}
}
// Which body a guest gets. Heavier guests use the large builds; a guest who
// doesn't fit the harness always does.
export function lookFor(id,p){
 if(p?.oversize||(p?.kg??0)>=93)return bigVariants[id%bigVariants.length]
 return guestVariants[(id*7+(id>>2))%guestVariants.length]
}
// Crew posing from the simulator's crew fields: walking swing, reach toward a
// seat, bar and belt pulls, holding the ENABLE button, and the Dorney hand
// signals the booth reads through the glass (the crew faces the booth for these):
//  lock     a closed fist held up
//  clear    thumbs up
//  release  a raised fist opening and closing
//  stop     both arms crossed overhead
export function crewPose(person,p,t){
 const {reach=0,swing=0,stride=0,sideways=0,signal='',signalT=1}=p
 const s=person.height/1.75,side={L:1,R:-1},atSeat=p.seat>=0
 const bar=p.barPull||0,belt=p.beltPull||0
 const press=p.pressSide||(p.pressAt&&(p.pressAt.x>=0?'L':'R'))
 person.transitionTo(signal||press||(atSeat?'check':stride?'walk':reach?'work':'stand'),t,person.variant,signal?.14:.32)
 // As far forward from the hips as it takes for both arms to get there.
 let bend=0
 if(p.hands&&atSeat)for(const k of ['L','R'])if(p.hands[k]){
  const from=person.rest[k==='L'?6:13],h=p.hands[k],arm=person.len['upperarm.'+k]+person.len['forearm.'+k]
  bend=Math.max(bend,Math.min(.75,(Math.hypot(h.x-from.x,h.y-from.y,h.z-.06)-arm*.93-.03)/.4))
 }
 // A short arm leans in to a button.
 let into=0
 if(p.pressInto){
  const pad=person.padOf(press),from=person.rest[press==='L'?6:13],arm=person.len['upperarm.'+press]+person.len['forearm.'+press]
  into=Math.max(0,Math.min(.3,(Math.hypot(p.pressAt.x-from.x-side[press]*pad.along*.8,p.pressAt.y-from.y,p.pressAt.z-from.z-.05)-pad.out-arm*.93)/.42))
 }
 const pitch=((atSeat?.12:.23)+.45*bend)*reach+into
 const hips=person.rest[0].clone()
 hips.y-=.012*Math.abs(swing)+(.05+.06*belt+.03*bend)*reach;hips.z-=(.065+.1*bend)*reach
 const legs={},arms={},shoulderY=person.rest[6].y
 for(const k of ['L','R']){
  const d=side[k],w=d*swing
  // Standing, both shoes stay flat on the floor whatever the hips do, one
  // half a step ahead when leaning to a seat.
  const r=person.at('foot.'+k)
  legs[k]=!stride?{foot:V(d*(.1*s+.02+.025*reach),r.y,r.z+(atSeat?d*.075+.01:.02*d)*reach),knee:V(d*.14,0,1),sole:[0,d*.15]}:
   {thigh:-pitch-.42*stride*w,knee:.04+.4*Math.max(0,-w)*stride+.12*reach+.11*belt,ankle:.05*reach,spread:person.stance+.2*sideways*w*d}
  const hang=V(person.rest[k==='L'?6:13].x+d*.055,shoulderY-.47*s,.07)
  arms[k]={swing:-.16*d*swing*stride,out:.02}
  if(reach>0){
   // The left hand steadies the padded crossbar. The right drops to the
   // belt and pulls the webbing towards the checker on the second tug.
   const low=k==='R'?smooth(belt*1.5):0
   // A ride can place each hand on its own hardware (character space).
   const contact=p.hands?.[k]?.clone()??(atSeat?V(d*(.12-.105*low),1.067+.022*bar-.196*low,.575-.031*bar-.05*belt*low):V(d*.17*s,shoulderY-.48*s,.47*s))
   const weight=smooth(reach*1.42),held=p.bars?.[k]
   arms[k]={hand:contact,from:hang,mix:weight,grip:true,pinky:held?.axis??V(0,-1,0),palm:held?.palm??V(-d*.68,0,.73),
    bar:held&&{r:held.r,slant:held.slant??.12,free:held.free??.5},close:smooth((weight-.6)*2.5)*(held?.close??1),
    elbow:V(d*.6,-.8,-.4),forward:.16*weight,fingers:blendHands('relaxed',atSeat?'grip':'phone',smooth((weight-.48)*2))}
  }
  if(k===press&&signal!=='stop'){
   const target=p.pressAt.clone(),inward=target.clone().sub(V(d*.16*s,shoulderY,.02)).normalize()
   arms[k]={hand:target.addScaledVector(inward,-.095),fdir:inward,palm:V(-d*.4,-.8,-.5),
    elbow:V(d*.65,-.8,-.35),forward:.19,fingers:blendHands('relaxed','fist',.42)}
   // A mushroom head goes in under the palm, the fingers up across the panel.
   if(p.pressInto){
    // One on top of a box is pressed from above, the fingers pointing away.
    const n=p.pressInto,pad=person.padOf(k),fdir=(n.y<-.7?V(p.pressAt.x-d*.16*s,0,p.pressAt.z).normalize().add(V(0,-.12,0)):V(-d*.8*n.z,.52,d*.8*n.x).addScaledVector(n,.28)).normalize(),palm=n.clone().addScaledVector(fdir,-n.dot(fdir)).normalize()
    arms[k]={hand:p.pressAt.clone().addScaledVector(fdir,-pad.along).addScaledVector(palm,-pad.out-.013).addScaledVector(fdir.clone().cross(palm),-d*pad.side),fdir,palm,
     elbow:V(d*.45,-1,-.3),forward:.16,fingers:blendHands('open','relaxed',.3)}
   }
  }
  if(!signal||signal!=='stop'&&k!==(press==='R'?'L':'R'))continue
  // Sweep forward and out from the shoulder. A straight line from hip to
  // overhead would drive the wrist through the elbow's pivot mid-raise.
  // A closed fist held straight out at whoever is meant to see it.
  if(signal==='point'){
   const u=smooth(signalT/.42),sh=person.rest[k==='L'?6:13],len=person.len['upperarm.'+k]+person.len['forearm.'+k]
   const hand=V(sh.x+d*.055,shoulderY-len*.95,.07).lerp(V(sh.x-d*.02*s,shoulderY+.035*s,len*.93),u);hand.z+=.06*s*Math.sin(u*Math.PI)
   arms[k]={hand,follow:true,mix:smooth((u-.3)/.6),fdir:V(-d*.06,.06,1),palm:V(-d*.3,-1,0),forward:.2*u,lift:.05*u,elbow:V(d*.8,-.7,-.2),fingers:blendHands('relaxed','fist',smooth(u*1.5))}
   continue
  }
  // The thumb: the arm out long over the head and a little forward, the
  // forearm straight behind the fist, which is cocked down from it just as
  // far as a wrist goes, so that the thumb stands up (a rider's in
  // J1QJ0syxH4E). Palm in, knuckles away from the body.
  if(signal==='clear'){
   const u=smooth(signalT/.5),arc=Math.sin(u*Math.PI),sh=person.rest[k==='L'?6:13],len=person.len['upperarm.'+k]+person.len['forearm.'+k],rise=1.13
   const hand=V(sh.x+d*.055,shoulderY-len*.95,.07).lerp(V(sh.x+d*len*.2,shoulderY+.075*s+len*.945*Math.sin(rise),len*.945*Math.cos(rise)*.96),u)
   hand.x+=d*.05*s*arc;hand.z+=.3*s*arc
   const tip=rise-.7
   arms[k]={hand,follow:true,mix:smooth((u-.3)/.6),fdir:V(-d*.12,Math.sin(tip),Math.cos(tip)),palm:V(-d,-.05,-.12),lift:.3*u,forward:.12*u,
    elbow:V(d*(.6+.4*u),-.55,-.5+.3*u),fingers:blendHands('relaxed','thumbsup',smooth((u-.1)*1.6))}
   continue
  }
  const cross=signal==='stop'
  const u=smooth(signalT/(cross?.41:.48)),arc=Math.sin(u*Math.PI)
  const length=person.len['upperarm.'+k]+person.len['forearm.'+k]
  const lift=(cross?.28:.14)*u
  const top=cross?.37*s:.235*s
  const hand=V(person.rest[k==='L'?6:13].x+d*.055,shoulderY-length*.95,.07)
  hand.lerp(V(d*(cross?-.092:.325)*s,shoulderY+top+.13*lift,(cross?(d>0?.235:.145):.09)*s),u)
  hand.x+=d*.135*s*arc;hand.z+=.375*s*arc
  const open=signal==='release'?smooth(.5-.5*Math.cos(Math.max(0,signalT-.48)*Math.PI*2.2)):0
  const shape=cross?'open':blendHands('fist','open',open)
  const orient={fdir:cross?V(-d*.55,.84,0):V(-d*.08,1,.06),palm:V(-d*.28,0,1)}
  arms[k]={...orient,hand,follow:true,mix:smooth((u-.37)/.57),lift,forward:.18*arc,
   elbow:V(d*(.45+.48*u),-.25,-.85+.66*u),fingers:blendHands('relaxed',shape,smooth((u-.1)*1.45))}
 }
 const breath=idle(t,person.variant)
 person.pose({...breath,hips,pitch,lean:((atSeat?.3:.45)+.55*bend)*reach+.08*belt,twist:(p.twist||0)+(signal?0:-.12*swing*stride+breath.twist),
  look:p.look??(signal?0:(1-reach)*.18*Math.sin(t*.94)),nod:(.25-.25*bend)*reach+.11*belt+.024*Math.cos(t*1.3),legs,arms})
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Begin decoding the bundled atlases before the first passenger comes into
// view. A texture waiting for its first image fails the hair alpha test.
export function preloadPeopleTextures(){
 for(let k=0;k<info.variants.length;k++)variantMaterial(k)
}
