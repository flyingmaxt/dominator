// Motion blur, in three.js: every pixel is smeared along the way it has moved
// across the picture since the last one. How far, from the depth of the
// picture: a point of the world is where the last camera saw it, a point
// inside one of the cars handed in (the train) has moved with that car. So
// from a seat the train stays sharp and the world rushes past, and beside the
// track it is the other way round. Blurred as long as a camera's shutter
// would stand open, whatever the frame rate.
import * as T from 'three'
import {Pass,FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js'

const most=5,shutter=1/48                      // cars at a time; seconds
export function motionBlur(camera){
 const mats=()=>Array.from({length:most},()=>new T.Matrix4())
 const material=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{tDiffuse:{value:null},tDepth:{value:null},toPrev:{value:new T.Matrix4()},toCar:{value:mats()},carPrev:{value:mats()},ends:{value:Array.from({length:most},()=>new T.Vector2())},cars:{value:0},body:{value:new T.Vector3()},amount:{value:0},longest:{value:.05},aspect:{value:1},planes:{value:new T.Vector2()},reach:{value:0},seed:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform highp sampler2D tDepth;
  uniform mat4 toPrev,toCar[${most}],carPrev[${most}];uniform vec2 ends[${most}],planes;uniform vec3 body;uniform int cars;
  uniform float amount,longest,aspect,reach,seed;
  // Which car a point of the picture belongs to, -1: none.
  int carAt(vec2 uv,float d){
   if(cars==0||planes.x*planes.y/(planes.y-d*(planes.y-planes.x))>reach)return -1;
   vec4 q=vec4(uv*2.-1.,d*2.-1.,1.);
   for(int i=0;i<${most};i++){
    if(i>=cars)break;
    vec4 c=toCar[i]*q;c.xyz/=c.w;
    if(c.x>ends[i].x&&c.x<ends[i].y&&c.y>body.x&&c.y<body.y&&abs(c.z)<body.z)return i;
   }
   return -1;
  }
  void main(){
   vec4 here=texture2D(tDiffuse,vUv);float d=texture2D(tDepth,vUv).r;int mine=carAt(vUv,d);
   vec4 q=vec4(vUv*2.-1.,d*2.-1.,1.),p=toPrev*q;
   for(int i=0;i<${most};i++)if(i==mine)p=carPrev[i]*q;
   vec2 v=p.w>0.?(vUv-(p.xy/p.w*.5+.5))*amount:vec2(0.);
   float l=length(v*vec2(aspect,1.));v*=min(1.,longest/max(l,1e-6));
   if(l<.0008){gl_FragColor=here;return;}
   float jitter=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+seed)*43758.5453);
   vec3 sum=here.rgb;float n=1.;
   for(int i=0;i<TAPS;i++){
    vec2 uv=vUv+v*((float(i)+jitter)/float(TAPS)-.5);
    if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)continue;
    // What stands still in the picture does not smear into what moves.
    if(mine<0&&carAt(uv,texture2D(tDepth,uv).r)>=0)continue;
    sum+=texture2D(tDiffuse,uv).rgb;n+=1.;
   }
   gl_FragColor=vec4(sum/n,here.a);
  }`,
  defines:{TAPS:12}
 })
 const quad=new FullScreenQuad(material),u=material.uniforms,now=new T.Matrix4(),back=new T.Matrix4(),last=new T.Matrix4(),tmp=new T.Matrix4()
 let had=null,prev=[],live=false
 const pass=new Pass();pass.enabled=false
 pass.render=(renderer,write,read)=>{u.tDiffuse.value=read.texture;renderer.setRenderTarget(pass.renderToScreen?null:write);quad.render(renderer)}
 pass.dispose=()=>{material.dispose();quad.dispose()}
 return {
  pass,
  // Once a frame, after the camera stands. key: changes with every cut to
  // another view; cars: [{m, from, to}], a car's matrix and its ends.
  frame(ms,{on=true,key='',cars=[],low=.03,high=2.3,half=.95}={}){
   camera.updateMatrixWorld();now.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);back.copy(now).invert()
   live=on&&had===key&&ms>0&&ms<250
   if(live){
    u.toPrev.value.multiplyMatrices(last,back);u.cars.value=Math.min(most,cars.length,prev.length);u.body.value.set(low,high,half);let reach=0
    for(let i=0;i<u.cars.value;i++){const c=cars[i];tmp.copy(c.m).invert();u.toCar.value[i].multiplyMatrices(tmp,back);u.carPrev.value[i].multiplyMatrices(last,prev[i]).multiply(tmp).multiply(back);u.ends.value[i].set(c.from,c.to);const e=c.m.elements;reach=Math.max(reach,Math.hypot(e[12]-camera.position.x,e[13]-camera.position.y,e[14]-camera.position.z)+3)}
    u.reach.value=reach;u.amount.value=shutter/(ms/1000);u.aspect.value=camera.aspect;u.planes.value.set(camera.near,camera.far);u.seed.value=(u.seed.value+1.37)%61
   }
   // Nothing has moved: nothing to draw a second time.
   if(live&&last.equals(now)&&cars.every((c,i)=>prev[i]?.equals(c.m)))live=false
   had=key;last.copy(now);prev=cars.map((c,i)=>(prev[i]??new T.Matrix4()).copy(c.m))
  },
  // By the pipeline: the picture's depth, and how much the machine can do.
  ready(depth,level){const taps=level?7:12;if(material.defines.TAPS!==taps){material.defines.TAPS=taps;material.needsUpdate=true}u.tDepth.value=depth;pass.enabled=live&&level<3&&!!depth}
 }
}
