// Both eyes of a headset in one go. three.js draws the whole scene once for
// each eye; the time that takes the processor is what a headset has least of.
// Here every draw is issued once, as two instances: the first lands in the left
// eye's half of the picture, the second in the right one's. The scene is seen
// by one camera in the middle of the head, and the vertex shader's last step
// moves what it made to either eye. three.js itself is not changed: the
// shaders are extended on their way to WebGL, and only those drawn to a
// headset's target, which have a place of their own among its programs.
import * as T from 'three'

const SLOT=15                       // the uniform buffer's place, clear of three's own
export function cheaper(src){
 // Lamps that do not reach this far are not worked out, and the stains on
 // paint and concrete keep their two coarser layers: nothing a headset shows.
 return src.replace(/(getPointLightInfo\([^;]*;)([\s\S]*?)(RE_Direct\([^;]*;)/g,'$1$2if(directLight.visible){$3}')
  .replace('for(int i=0;i<4;i++){n+=wNoise(p)*a;','for(int i=0;i<2;i++){n+=wNoise(p)*a;').replace('return n/.9375;','return n/.75;')
}
// What goes in front of a vertex shader's own code and around its main().
export function twoEyes(src){
 const at=src.indexOf('\n')+1
 return src.slice(0,at)+'#extension GL_ANGLE_clip_cull_distance : require\n'+src.slice(at)
  .replace(/void\s+main\s*\(\s*(void)?\s*\)/,`layout(std140) uniform BothEyes{highp mat4 eyeFrom[2];highp vec4 eyeEdge[2];};
out highp float gl_ClipDistance[1];
void middle()`)
  .replace(/\bgl_InstanceID\b/g,'(gl_InstanceID>>1)')+`
void main(){
 middle();int eye=gl_InstanceID&1;
 gl_ClipDistance[0]=dot(eyeEdge[eye],gl_Position);
 gl_Position=eyeFrom[eye]*gl_Position;
}`
}

// null where the browser cannot cut a triangle off at the middle.
export function onePass(renderer){
 const gl=renderer.getContext(),cut=gl.getExtension('WEBGL_clip_cull_distance');if(!cut)return null
 const P=Object.getPrototypeOf(gl),raw=Object.fromEntries(['shaderSource','attachShader','useProgram','vertexAttribDivisor','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'].map(k=>[k,P[k]]))
 let on=false,ours=false,eyes=2,shaders=new WeakSet(),programs=new WeakSet(),known=new WeakSet(),buffer=null
 const headset=()=>on&&renderer.getRenderTarget()?.isXRRenderTarget===true
 // Programs are kept under a key with this in it, so the two kinds never mix.
 const space=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(renderer),'outputColorSpace')
 Object.defineProperty(renderer,'outputColorSpace',{configurable:true,get(){return headset()?'both eyes':space.get.call(renderer)},set(v){space.set.call(renderer,v)}})
 const hooks={
  shaderSource(s,src){if(headset()){if(src.includes('gl_Position')){src=twoEyes(src);shaders.add(s)}else src=cheaper(src)}raw.shaderSource.call(gl,s,src)},
  attachShader(p,s){if(shaders.has(s))programs.add(p);raw.attachShader.call(gl,p,s)},
  useProgram(p){
   raw.useProgram.call(gl,p)
   const is=!!p&&programs.has(p)
   if(is!==ours){ours=is;if(is)gl.enable(cut.CLIP_DISTANCE0_WEBGL);else gl.disable(cut.CLIP_DISTANCE0_WEBGL)}
   if(is&&!known.has(p)){known.add(p);gl.uniformBlockBinding(p,gl.getUniformBlockIndex(p,'BothEyes'),SLOT)}
  },
  // An instance's own data serves both its eyes.
  vertexAttribDivisor(i,d){raw.vertexAttribDivisor.call(gl,i,ours?d*2:d)},
  drawElements(m,n,t,o){if(ours)raw.drawElementsInstanced.call(gl,m,n,t,o,eyes);else raw.drawElements.call(gl,m,n,t,o)},
  drawArrays(m,f,n){if(ours)raw.drawArraysInstanced.call(gl,m,f,n,eyes);else raw.drawArrays.call(gl,m,f,n)},
  drawElementsInstanced(m,n,t,o,k){raw.drawElementsInstanced.call(gl,m,n,t,o,ours?k*2:k)},
  drawArraysInstanced(m,f,n,k){raw.drawArraysInstanced.call(gl,m,f,n,ours?k*2:k)}
 }
 const data=new Float32Array(40),identity=new T.Matrix4()
 function send(){
  if(!buffer){buffer=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,buffer);gl.bufferData(gl.UNIFORM_BUFFER,data,gl.DYNAMIC_DRAW)}
  else{gl.bindBuffer(gl.UNIFORM_BUFFER,buffer);gl.bufferSubData(gl.UNIFORM_BUFFER,0,data)}
  gl.bindBufferBase(gl.UNIFORM_BUFFER,SLOT,buffer)
 }
 const cam=new T.PerspectiveCamera();cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;cam.layers.enable(1)
 const m=new T.Matrix4(),q=new T.Matrix4(),place=new T.Matrix4(),head=new T.Matrix4(),box=new T.Vector4()
 function draw(scene,camera,n){
  const xr=renderer.xr.enabled;renderer.xr.enabled=false;eyes=n;send()
  try{renderer.render(scene,camera)}finally{renderer.xr.enabled=xr}
 }
 return {
  // Switched on only while a headset is in use; the flat picture never sees it.
  start(){if(on)return;on=true;Object.assign(gl,hooks);renderer.state.useProgram(null)},
  stop(){if(!on)return;renderer.state.useProgram(null);on=false;for(const k in hooks)delete gl[k]},
  // The graphics card's memory was gone: everything of ours with it.
  lost(){gl.getExtension('WEBGL_clip_cull_distance');ours=false;buffer=null;shaders=new WeakSet();programs=new WeakSet();known=new WeakSet()},
  // world: the head in the scene. pose, layer: the headset's. The picture goes
  // to the target three.js has set for this frame.
  render(scene,world,pose,layer){
   const target=renderer.getRenderTarget();if(layer!==renderer.xr.getBaseLayer())renderer.setRenderTargetFramebuffer(target,layer.framebuffer)
   const views=pose.views,ports=views.map(v=>layer.getViewport(v))
   const x0=Math.min(ports[0].x,ports[1].x),x1=Math.max(ports[0].x+ports[0].width,ports[1].x+ports[1].width),y0=Math.min(ports[0].y,ports[1].y),y1=Math.max(ports[0].y+ports[0].height,ports[1].y+ports[1].height)
   // One view that takes in both: as wide as the widest side of either, and a
   // little more, since the eyes sit beside the middle.
   const a=views[0].projectionMatrix,b=views[1].projectionMatrix,A=a[10],B=a[14],near=B/(A-1),far=B/(A+1),wide=.12
   const l=Math.max((1-a[8])/a[0],(1-b[8])/b[0])+wide,r=Math.max((1+a[8])/a[0],(1+b[8])/b[0])+wide,u=Math.max((1+a[9])/a[5],(1+b[9])/b[5])+wide*.4,d=Math.max((1-a[9])/a[5],(1-b[9])/b[5])+wide*.4
   cam.projectionMatrix.makePerspective(-l*near,r*near,u*near,-d*near,near,far);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   cam.near=near;cam.far=far;cam.matrixWorld.copy(world);cam.matrixWorldInverse.copy(world).invert();cam.matrix.copy(world)
   head.fromArray(pose.transform.matrix)
   views.forEach((v,i)=>{
    // From the middle's picture back to the room, over to the eye, into its picture.
    m.fromArray(v.projectionMatrix).multiply(q.fromArray(v.transform.matrix).invert().multiply(head)).multiply(cam.projectionMatrixInverse)
    // Depth is the same for all three unless the screens are at an angle.
    const e=m.elements;for(const [k,one] of [[2,10],[3,15]])for(let c=0;c<4;c++){const j=c*4+k,w=j===one?1:0;if(Math.abs(e[j]-w)<2e-5)e[j]=w}
    // The side towards the other eye.
    const left=ports[i].x<ports[1-i].x,s=left?-1:1
    for(let c=0;c<4;c++)data[32+i*4+c]=e[c*4+3]+s*e[c*4]
    const p=ports[i],W=x1-x0,H=y1-y0
    place.set(p.width/W,0,0,(2*p.x+p.width-x0-x1)/W,0,p.height/H,0,(2*p.y+p.height-y0-y1)/H,0,0,1,0,0,0,0,1)
    data.set(place.multiply(m).elements,i*16)
   })
   target.viewport.copy(box.set(x0,y0,x1-x0,y1-y0));renderer.setRenderTarget(target);draw(scene,cam,2)
  },
  // One ordinary picture with the same shaders, so that nothing has to change over.
  single(scene,camera,target){
   const was=renderer.getRenderTarget()
   data.fill(0);data.set(identity.elements,0);data[35]=1;data[39]=-1
   renderer.setRenderTarget(target);draw(scene,camera,1);renderer.setRenderTarget(was)
  }
 }
}
