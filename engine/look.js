// Image pipeline: physically based sky and image-based lighting, world-space
// weathering for flat-coloured surfaces, a stable sun shadow that follows the
// active view, and a post chain (ground-truth AO, bloom, filmic tone mapping).
import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {sound} from './finite.js'

// Late-morning sun from the south-west of the station, about 47 degrees high.
export const SUN=new T.Vector3(-18,26.5,15).normalize()

export const noiseGLSL=`
float wHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(wHash(i),wHash(i+vec3(1,0,0)),f.x),mix(wHash(i+vec3(0,1,0)),wHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(wHash(i+vec3(0,0,1)),wHash(i+vec3(1,0,1)),f.x),mix(wHash(i+vec3(0,1,1)),wHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float wFbm(vec3 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=wNoise(p)*a;p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return n/.9375;}
`

// The sky is authored in display space and converted to linear light, so the
// tone mapper sees the same scene-referred values as the lit geometry.
export function skyMaterial(forEnvironment=false){
 return new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{rain:{value:0},daylight:{value:1},sun:{value:SUN.clone()},time:{value:0}},
  defines:forEnvironment?{ENV:1}:{},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
  fragmentShader:`varying vec3 d;uniform vec3 sun;uniform float rain;uniform float daylight;uniform float time;
  float rnd(vec2 a){vec3 p=fract(a.xyx*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);}
  void main(){
   vec3 v=normalize(d);float h=v.y,hp=max(h,0.);
   float mu=max(dot(v,normalize(sun)),0.);
   vec3 zenith=vec3(.16,.43,.80),horizon=vec3(.71,.82,.92);
   vec3 c=mix(horizon,zenith,pow(smoothstep(-.03,.62,hp),.62));
   c=mix(c,vec3(.93,.95,.96),.55*pow(1.-hp,9.));
   c+=vec3(.95,.84,.62)*(.10*pow(mu,5.)+.22*pow(mu,32.));
   #ifdef ENV
    c=mix(c,vec3(.33,.37,.30),smoothstep(.0,-.08,h));
   #else
    c=mix(c,vec3(.72,.78,.82),smoothstep(.0,-.2,h));
   #endif
   vec2 p=v.xz*3.2/(hp+.09)+vec2(time*.0025,time*.0011);
   float n=0.,a=.51;for(int i=0;i<6;i++){n+=noise(p)*a;p=mat2(1.62,1.24,-1.24,1.62)*p;a*=.51;}
   float cover=smoothstep(.52,.74,n)*smoothstep(.01,.12,hp);
   float edge=smoothstep(.52,.6,n)-smoothstep(.6,.8,n);
   vec3 cloud=mix(vec3(.66,.71,.79),vec3(1.,.99,.96),smoothstep(.55,.82,n));
   cloud+=vec3(1.,.9,.72)*edge*.35*pow(mu,3.);
   c=mix(c,cloud,cover*.94);
   c=mix(vec3(.055,.095,.185)+vec3(.14,.11,.09)*pow(1.-hp,5.),c,daylight);
   c+=vec3(.48,.13,.022)*4.*daylight*(1.-daylight)*pow(1.-hp,6.);
   c=mix(c,vec3(.48,.55,.61)*(.5+.42*n)*(.24+.76*daylight),rain*.88);
   cover=max(cover,rain);
   c=pow(c,vec3(2.2));
   #ifndef ENV
    c+=daylight*vec3(1.,.95,.86)*(smoothstep(.99955,.99978,mu)*22.+pow(mu,900.)*1.6)*(1.-cover);
   #else
    c+=vec3(1.,.95,.86)*smoothstep(.9985,.9995,mu)*6.;
   #endif
   gl_FragColor=vec4(c,1.);
   // Nothing in the composer; the headset is drawn to directly.
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
}

// Prefiltered environment from the same sky, with a muted ground below.
export function environment(renderer){
 const pmrem=new T.PMREMGenerator(renderer),scene=new T.Scene()
 scene.add(new T.Mesh(new T.SphereGeometry(10,48,24),skyMaterial(true)))
 const env=pmrem.fromScene(scene,.02,.1,100).texture
 pmrem.dispose()
 return env
}

const fix=n=>Number(n).toFixed(4)
// World-space grime and roughness breakup for materials without textures.
// Streaks stretch vertically, the way rain carries dirt down painted steel.
export function weather(mat,{scale=.6,amount=.08,streak=0,rough=.1,macro=0,grime=[.42,.38,.31],seed=0}={}){
 if(!mat||mat.userData.weathered)return mat
 mat.userData.weathered=true
 const key=[scale,amount,streak,rough,macro,grime,seed].join(),prev=mat.onBeforeCompile,prior=mat.customProgramCacheKey?.call(mat)||''
 mat.onBeforeCompile=(sh,r)=>{
  prev?.call(mat,sh,r)
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 w=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   w=instanceMatrix*w;
  #endif
  vWP=(modelMatrix*w).xyz;}`)
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;\n'+noiseGLSL).replace('#include <color_fragment>',`#include <color_fragment>
  vec3 wp=vWP+vec3(${fix(seed*13.1)});
  float wN=wFbm(wp*${fix(scale)});
  float wS=wFbm(vec3(wp.x*${fix(scale*4.)},wp.y*${fix(scale*.22)},wp.z*${fix(scale*4.)}));
  float wM=wFbm(wp*${fix(scale*.07)});
  float dirt=clamp((wN-.5)*${fix(amount*2.)}+max(0.,wS-.45)*${fix(streak*2.)}+(wM-.5)*${fix(macro*2.)},-.6,.8);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*max(-dirt,0.)),vec3(${grime.map(fix).join()})*diffuseColor.rgb*1.4,clamp(dirt,0.,1.));
  diffuseColor.rgb*=1.+min(dirt,0.)*.5;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor+(wN-.5)*${fix(rough*2.)},.04,1.);`)
 }
 mat.customProgramCacheKey=()=>prior+'weather'+key
 mat.needsUpdate=true
 return mat
}

// Short, light, irregular grass with clover and bare patches.
export function grassTexture(){
 const el=document.createElement('canvas');el.width=el.height=512
 const c=el.getContext('2d')
 let s=11;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 c.fillStyle='#4d6a2b';c.fillRect(0,0,512,512)
 for(let i=0;i<260;i++){
  const x=r()*512,y=r()*512,rad=8+r()*40
  const g=c.createRadialGradient(x,y,0,x,y,rad)
  const col=r()<.5?'rgba(110,126,54,.22)':r()<.6?'rgba(38,62,26,.25)':'rgba(140,128,80,.16)'
  g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g
  for(const dx of [-512,0,512])for(const dy of [-512,0,512])c.fillRect(x-rad+dx,y-rad+dy,rad*2,rad*2)
 }
 for(let i=0;i<26000;i++){
  const x=r()*512,y=r()*512,l=3+r()*8,a=-Math.PI/2+(r()-.5)*1.1
  const hue=78+r()*34,lit=20+r()*30,sat=32+r()*30
  c.strokeStyle=`hsla(${hue},${sat}%,${lit}%,.8)`;c.lineWidth=.8+r()*1.1
  c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
 }
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
}

// Fine aggregate and expansion joints for the paved midway and queue apron.
export function pavingTexture(base='#bdb7ab'){
 const el=document.createElement('canvas');el.width=el.height=512
 const c=el.getContext('2d')
 let s=5;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 c.fillStyle=base;c.fillRect(0,0,512,512)
 for(let i=0;i<30000;i++){
  c.fillStyle=r()<.55?`rgba(40,34,28,${.05+r()*.08})`:`rgba(255,252,240,${.06+r()*.12})`
  c.fillRect(r()*512,r()*512,.7+r()*1.6,.7+r()*1.4)
 }
 for(let i=0;i<40;i++){
  const x=r()*512,y=r()*512,rad=10+r()*50,g=c.createRadialGradient(x,y,0,x,y,rad)
  g.addColorStop(0,`rgba(${r()<.5?'60,52,40':'250,246,232'},.07)`);g.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)
 }
 c.strokeStyle='rgba(55,50,44,.45)';c.lineWidth=2.2
 c.beginPath();c.moveTo(0,1);c.lineTo(512,1);c.moveTo(1,0);c.lineTo(1,512);c.stroke()
 c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1
 c.beginPath();c.moveTo(0,3.5);c.lineTo(512,3.5);c.moveTo(3.5,0);c.lineTo(3.5,512);c.stroke()
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
 return map
}

// Box faces carry 0–1 UVs; this samples the map in world space instead, so one
// material tiles evenly across boxes of any size or rotation.
export function worldMapped(mat,metres=2){
 const prev=mat.onBeforeCompile
 mat.onBeforeCompile=(sh,r)=>{
  prev?.call(mat,sh,r)
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTP;varying vec3 vTN;').replace('#include <project_vertex>',`#include <project_vertex>
  {vec4 w=vec4(transformed,1.);vec3 n=objectNormal;
  #ifdef USE_INSTANCING
   w=instanceMatrix*w;n=mat3(instanceMatrix)*n;
  #endif
  vTP=(modelMatrix*w).xyz;vTN=normalize(mat3(modelMatrix)*n);}`)
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTP;varying vec3 vTN;').replace('#include <map_fragment>',`
  {vec3 an=abs(vTN);vec2 tuv=an.y>max(an.x,an.z)?vTP.xz:an.x>an.z?vTP.zy:vTP.xy;
  vec4 sampledDiffuseColor=texture2D(map,tuv/${fix(metres)});diffuseColor*=sampledDiffuseColor;}`)
 }
 const key=mat.customProgramCacheKey?.call(mat)||''
 mat.customProgramCacheKey=()=>key+'world'+metres
 mat.needsUpdate=true
 return mat
}

// Composer with automatic fallback: AO drops first, then bloom, then resolution.
// motion: a blur from motion.js, which the view feeds once a frame.
export function pipeline(renderer,scene,camera,{quality,motion=null}={}){
 // The colour target keeps a resolved depth texture, so AO reconstructs normals from
 // the main pass instead of drawing every object a second time.
 const webgl2=renderer.capabilities.isWebGL2
 const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:webgl2?4:0,depthTexture:webgl2?new T.DepthTexture(4,4):undefined})
 const composer=new EffectComposer(renderer,target)
 // The second target is a copy, and its depth would be the same memory: the
 // first pass that writes into the other one would wipe the picture's depth.
 target.depthTexture=null
 const base=new RenderPass(scene,camera)
 const ao=new GTAOPass(scene,camera,4,4)
 ao.output=GTAOPass.OUTPUT.Default
 ao.blendIntensity=.82
 ao.updateGtaoMaterial({radius:.62,distanceExponent:1.6,thickness:1.6,scale:1.15,samples:8,distanceFallOff:1,screenSpaceRadius:false})
 ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1.2,rings:2,samples:8})
 // Leaves, glass, decals and the sky stay out of the AO depth buffer.
 const hidden=new Set()
 ao.overrideVisibility=function(){
  hidden.clear()
  scene.traverseVisible(o=>{
   const m=o.material
   if(o.isPoints||o.isLine||o.userData.noAO||m&&(m.transparent||m.alphaTest>0||m.isShaderMaterial||m.isMeshBasicMaterial&&!m.visible)){hidden.add(o);o.visible=false}
  })
 }
 ao.restoreVisibility=function(){for(const o of hidden)o.visible=true;hidden.clear()}
 const aoScale=.5,setAO=ao.setSize.bind(ao)
 ao.setSize=(w,h)=>setAO(Math.max(4,Math.ceil(w*aoScale)),Math.max(4,Math.ceil(h*aoScale)))
 const bloom=new UnrealBloomPass(new T.Vector2(256,256),.26,.55,.9)
 // Neither pass spreads a pixel that is not a number (engine/finite.js).
 const checked=(m,line,add)=>{const s=m.fragmentShader.replace(line,line+add);if(s===m.fragmentShader)throw new Error('three.js changed: '+line);m.fragmentShader=s}
 const texel='vec4 texel = texture2D( tDiffuse, vUv );'
 checked(bloom.materialHighPassFilter,texel,sound('texel.rgb'))
 checked(ao.blendMaterial,texel,sound('texel.rgb','vec3(1.)'))
 // Tone mapping and sRGB output, then a gentle lens vignette and film grain in the same pass.
 const output=new OutputPass()
 output.uniforms.grainTime={value:0}
 checked(output.material,'gl_FragColor = texture2D( tDiffuse, vUv );','\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(4000.));')
 output.material.fragmentShader=output.material.fragmentShader.replace('varying vec2 vUv;','varying vec2 vUv;\nuniform float grainTime;').replace(/}\s*$/,`
  // Soft edges have left their coverage in alpha. The page must not shine through.
  gl_FragColor.a=1.;
  vec2 q=vUv-.5;
  gl_FragColor.rgb*=1.-.3*smoothstep(.1,.9,dot(q,q)*1.4);
  gl_FragColor.rgb+=(fract(sin(dot(vUv*713.,vec2(12.9898,78.233))+grainTime*61.7)*43758.5453)-.5)*.016;
 }`)
 composer.addPass(base);composer.addPass(ao);if(motion)composer.addPass(motion.pass);composer.addPass(bloom);composer.addPass(output)
 // auto adapts to the machine; high, balanced and fast are fixed choices.
 const modes={high:0,balanced:1,fast:3}
 // Phones, tablets and low-core laptops start one step down in auto, so the
 // first seconds are not spent stuttering before the governor reacts.
 const modest=typeof navigator!=='undefined'&&((navigator.hardwareConcurrency||8)<=4||matchMedia?.('(pointer:coarse)').matches)
 let mode=modes[quality]!==undefined?quality:'auto',level=modes[mode]??(modest?1:0),slow=0,ema=16,gbuffer=null
 function apply(){ao.enabled=level<1;bloom.enabled=level<2}
 apply()
 return {
  composer,ao,bloom,
  get level(){return level},
  get mode(){return mode},
  setMode(m){mode=m;level=modes[m]??0;slow=0;ema=16;apply()},
  scale:()=>level>=3?.72:1,
  setSize(w,h,ratio){composer.setPixelRatio(ratio);composer.setSize(w,h)},
  render(ms,time){
   // Ignore stalls from tab switches; react only to sustained slow frames.
   if(ms>0&&ms<120){
    ema+=(ms-ema)*.04
    if(mode==='auto'&&ema>(level?32:24)&&level<3){slow+=ms;if(slow>2500){level++;slow=0;ema=18;apply()}}
    else slow=Math.max(0,slow-ms*.5)
   }
   output.uniforms.grainTime.value=time%10
   // The scene always goes into the same one of the two targets, so its depth
   // stays in one place however many passes swap them.
   composer.readBuffer=composer.renderTarget2;composer.writeBuffer=composer.renderTarget1
   const depth=composer.readBuffer.depthTexture
   motion?.ready(depth,level)
   if(ao.enabled&&depth&&gbuffer!==depth){
    ao.setGBuffer(depth);gbuffer=depth
    ao.gtaoMaterial.needsUpdate=ao.pdMaterial.needsUpdate=true
   }
   composer.render()
  }
 }
}

// Keep the shadow map centred on what the camera can see, snapped to texels so
// edges do not crawl while the view moves.
export function followShadow(sun,focus,radius){
 const cam=sun.shadow.camera,size=sun.shadow.mapSize.x
 const texel=2*radius/size
 const dir=SUN,up=Math.abs(dir.y)>.99?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
 const right=new T.Vector3().crossVectors(up,dir).normalize(),top=new T.Vector3().crossVectors(dir,right)
 const u=Math.round(focus.dot(right)/texel)*texel,v=Math.round(focus.dot(top)/texel)*texel,w=focus.dot(dir)
 const centre=right.multiplyScalar(u).addScaledVector(top,v).addScaledVector(dir,w)
 sun.target.position.copy(centre);sun.position.copy(centre).addScaledVector(dir,140)
 if(cam.right!==radius){
  Object.assign(cam,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:300})
  cam.updateProjectionMatrix()
  sun.shadow.normalBias=Math.max(.012,texel*1.4);sun.shadow.bias=-.00008-texel*.00002
 }
 sun.target.updateMatrixWorld()
}
