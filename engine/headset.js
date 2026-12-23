// A VR headset on a ride's own scene, through WebXR (SteamVR on a PC). The
// headset is only for looking: the keyboard keeps every control, and what a
// mouse would click is whatever stands in the middle of the view. The ride
// says where the eyes are, as on the flat screen; this adds the head on top.
//
// Written without a headset at hand and tested with a simulated one.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),RAD=Math.PI/180

// The browser only gives the headset smooth edges if the page's own drawing
// buffer was asked for them. Here the flat picture gets its edges elsewhere,
// so three.js alone is told so.
// On a PC with two graphics cards the page may start on the one the headset is
// not plugged into; once that has shown (ready, below) the next visit starts on
// the right one. Not for everyone: asking wakes the headset's software up.
const other='dominator-vr-card',stored=v=>{try{return v===undefined?localStorage.getItem(other):localStorage.setItem(other,v)}catch{return null}}
export function headsetContext(canvas,options={}){
 const xrCompatible=!!navigator.xr&&(stored()==='1'||new URLSearchParams(location.search).has('vr'))
 const gl=canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:false,xrCompatible,...options});if(!gl)return
 const real=gl.getContextAttributes.bind(gl);gl.getContextAttributes=()=>({...real(),antialias:true})
 return gl
}

// level 0 to 3: how far the picture has been cut back to keep up.
const viewScale=[1,.86,.72,.6]
export function headset(renderer,scene,{near=.05,far=1200}={}){
 const hooks={frame(){},start(){},end(){},restored(){}}
 const xr=renderer.xr,rig=new T.Group(),eyes=new T.PerspectiveCamera(60,1,near,far)
 rig.matrixAutoUpdate=false;rig.add(eyes)
 let session=null,on=false,tracked=false,turn=0,pose=null,scale=1,auto=true,level=0,heading=0
 // ---- The head: how it sits when "straight ahead" was last set.
 const centre={p:V(),yaw:0,set:false,at:0,off:0}
 const head=V(),headQ=new T.Quaternion(),ahead=V(),one=V(1,1,1)
 const base=new T.Matrix4(),tmp=new T.Matrix4(),local=new T.Matrix4(),turnQ=new T.Quaternion(),up=V(0,1,0),eyeAt=V(),lastEye=V(1e9)
 const recentre=()=>{centre.set=false}
 // Takes this frame's head. False while the headset is not tracked.
 function begin(f){
  // What need not happen in every picture goes by turns, never all in one.
  turn=(turn+1)%(3+level)
  pose=f?.getViewerPose(xr.getReferenceSpace())??null
  // No picture at all is what a browser calls a page that does not respond:
  // until the headset knows where it is, it gets a dark one.
  if(!pose){blank();return false}
  tracked=true
  const {position:p,orientation:q}=pose.transform
  head.set(p.x,p.y,p.z);headQ.set(q.x,q.y,q.z,q.w);ahead.set(0,0,-1).applyQuaternion(headQ)
  const now=performance.now()
  // Put on after the start: the height is wrong for good. Only early on;
  // later somebody may just be bending down.
  centre.off=centre.set&&now-centre.at<9e4&&Math.abs(head.y-centre.p.y)>.4?centre.off||now:0
  if(!centre.set||centre.off&&now-centre.off>1500){if(!centre.set)centre.at=now;centre.p.copy(head);if(Math.hypot(ahead.x,ahead.z)>.2)centre.yaw=Math.atan2(-ahead.x,-ahead.z);centre.set=true;centre.off=0;card.yaw=0}
  for(const v of pose.views)v.requestViewportScale?.(auto?viewScale[level]:1)
  return true
 }
 // cam: the ride's camera as it set it for the flat screen. Level, looking
 // its way; or tilted with a seat (q). Afterwards cam is the player's head.
 function follow(cam,q=null){
  eyeAt.copy(cam.position)
  // Stairs and steps without a jolt.
  if(!q&&eyeAt.distanceToSquared(lastEye)<.5){const k=1-Math.exp(-gap/90);eyeAt.y=lastEye.y+(eyeAt.y-lastEye.y)*k}
  lastEye.copy(eyeAt)
  if(q)turnQ.copy(q);else{cam.getWorldDirection(ahead);turnQ.setFromAxisAngle(up,Math.atan2(-ahead.x,-ahead.z))}
  base.compose(eyeAt,turnQ,one)
  rig.matrixWorld.copy(base).multiply(tmp.makeRotationY(-centre.yaw)).multiply(tmp.makeTranslation(-centre.p.x,-centre.p.y,-centre.p.z))
  local.compose(head,headQ,one);local.premultiply(rig.matrixWorld)
  local.decompose(cam.position,cam.quaternion,cam.scale)
  cam.fov=60;cam.aspect=1;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
  cam.getWorldDirection(ahead);if(Math.hypot(ahead.x,ahead.z)>.05)heading=Math.atan2(ahead.x,ahead.z)
  card.place();
 }

 // ---- What the page says, on a card to the left of straight ahead. It stays
 // where it is and only comes along when the head has turned well away.
 // Drawn over everything, in both eyes and in no other camera.
 const plane=new T.PlaneGeometry(1,1),flat=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const m=new T.Mesh(plane,new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false,fog:false,depthTest:false,depthWrite:false}))
  m.layers.set(1);m.layers.enable(2);m.renderOrder=1e4;m.frustumCulled=false;m.matrixAutoUpdate=false;m.visible=false;scene.add(m)
  return {c,g:c.getContext('2d'),t,m,key:null}
 }
 const font=(px,bold)=>(bold?'700 ':'500 ')+px+'px "Segoe UI",Arial,sans-serif'
 function wrap(g,text,width){
  const out=[];let line=''
  for(const w of String(text).split(/\s+/)){const next=line?line+' '+w:w;if(line&&g.measureText(next).width>width){out.push(line);line=w}else line=next}
  if(line)out.push(line);return out
 }
 const card={...flat(1024,1100),yaw:0,going:false,shown:true,h:0,
  // rows: {text, size, bold, color, mark:'done'|'now'|'open'}
  write(rows){
   const key=JSON.stringify(rows);if(key===this.key)return;this.key=key
   const g=this.g,W=1024,pad=34,lines=[];let y=pad
   for(const r of rows){
    if(!r.text)continue
    const size=r.size??34,x=pad+(r.mark?44:0);g.font=font(size,r.bold);y+=r.gap??8
    for(const [i,t] of wrap(g,r.text,W-pad-x).entries()){if(y+size*1.25>1100-pad)break;lines.push({t,x,y,size,r,first:!i});y+=size*1.25}
   }
   this.h=Math.min(1100,y+pad);g.clearRect(0,0,W,1100)
   g.fillStyle='#0c1218e0';g.beginPath();g.roundRect(0,0,W,this.h,28);g.fill();g.fillStyle='#d8662a';g.fillRect(0,28,8,this.h-56)
   g.textBaseline='top'
   for(const {t,x,y,size,r,first} of lines){
    g.font=font(size,r.bold);g.fillStyle=r.color??'#e8eff5';g.fillText(t,x,y)
    if(r.mark&&first){g.lineWidth=3;g.strokeStyle=r.mark==='done'?'#3fae6c':r.mark==='now'?'#ffca68':'#7d909e';g.fillStyle='#3fae6c';g.beginPath();g.roundRect(pad,y+size*.15,24,24,6);if(r.mark==='done')g.fill();g.stroke()}
   }
   this.t.needsUpdate=true
  },
  place(){
   this.m.visible=this.shown&&this.h>0;if(!this.m.visible)return
   // The head's turn against the body.
   const q=ahead.clone().applyQuaternion(turnQ.clone().invert()),yaw=Math.atan2(-q.x,-q.z),d=Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw))
   if(Math.abs(d)>58*RAD)this.going=true;else if(Math.abs(d)<4*RAD)this.going=false
   if(this.going)this.yaw+=d*(1-Math.exp(-gap/260))
   const w=.5,h=w*this.h/1024,far=.95,a=this.yaw+27*RAD
   this.t.repeat.set(1,this.h/1100);this.t.offset.set(0,1-this.h/1100)
   this.m.matrix.makeRotationY(a).multiply(tmp.makeTranslation(0,-.12+h/2,-far)).multiply(tmp.makeScale(w,h,1)).premultiply(base);this.m.matrixWorldNeedsUpdate=true
  }
 }
 // ---- The mark in the middle of the view, and the name of what is under it.
 const dot=flat(64,64),label=flat(900,84)
 {const g=dot.g;g.lineWidth=7;g.strokeStyle='#000a';g.beginPath();g.arc(32,32,17,0,7);g.stroke();g.lineWidth=4;g.strokeStyle='#fff';g.beginPath();g.arc(32,32,17,0,7);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(32,32,4,0,7);g.fill()}
 // text: what Enter would work, or ''. away: metres to it.
 function aim(cam,text,away=1.4){
  dot.m.visible=on;dot.m.material.color.set(text?0xffca68:0xffffff);dot.m.material.opacity=text?1:.45
  const put=(o,x,y,w,h)=>{o.m.matrix.compose(cam.position,cam.quaternion,one).multiply(tmp.makeTranslation(x*away,y*away,-away)).multiply(tmp.makeScale(w*away,h*away,1));o.m.matrixWorldNeedsUpdate=true}
  put(dot,0,0,text?.026:.017,text?.026:.017)
  label.m.visible=!!text;if(!text)return
  if(label.key!==text){
   label.key=text;const g=label.g;g.clearRect(0,0,900,84);g.font=font(40,true);let t=text;while(t.length>8&&g.measureText(t).width>850)t=t.slice(0,-2)
   if(t!==text)t+='…';const w=g.measureText(t).width+44;g.fillStyle='#0c1218e6';g.beginPath();g.roundRect(450-w/2,6,w,72,18);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(t,450,44);label.t.needsUpdate=true
  }
  put(label,0,-.036,.36,.0336)
 }

 // ---- Keeping up with the headset: a step back after two slow seconds, a
 // step forward again after half a minute with time to spare.
 let gap=11,last=0,slow=0,easy=0,began=0,ups=0
 function pace(now){
  const d=now-last;last=now;if(!(d>0&&d<120)){gap=11;return}
  gap=d;if(!auto||now-began<4000)return
  const want=1000/(session.frameRate||90)
  if(d>want*1.4){slow+=d;easy=0}else{slow=Math.max(0,slow-d*2);easy+=d}
  if(slow>2000&&level<3){level++;slow=easy=0}
  else if(easy>3e4&&level>0&&ups<3){level--;ups++;easy=0}
 }

 // ---- In and out.
 function blank(){
  const layer=session?.renderState.baseLayer;if(!layer)return
  const gl=renderer.getContext(),state=renderer.state
  state.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);state.buffers.color.setMask(true);state.buffers.depth.setMask(true)
  gl.disable(gl.SCISSOR_TEST);gl.clearColor(.02,.03,.04,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  renderer.resetState()
 }
 const canvas=renderer.domElement
 canvas.addEventListener('webglcontextrestored',()=>hooks.restored())
 // The browser has to draw on the card the headset hangs on. If it must change
 // over for that, everything on the card is lost and has to be made again.
 // three.js only asks once the session runs, when the headset is already
 // waiting for a picture ("This page isn't responding", its issue 30505);
 // so ask first, before the shaders. True when everything was made again.
 async function ready(){
  const gl=renderer.getContext();if(!gl.makeXRCompatible||gl.getContextAttributes().xrCompatible)return false
  const wait=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms,false))])
  // If it says no, three.js asks once more later and the reason comes up then.
  const ask=()=>wait(gl.makeXRCompatible().then(()=>true,()=>false),10000)
  let lost=false,back;const gone=()=>{lost=true},again=new Promise(r=>{back=()=>r(true)})
  canvas.addEventListener('webglcontextlost',gone);canvas.addEventListener('webglcontextrestored',back)
  try{
   await ask();await new Promise(r=>setTimeout(r,60))
   if(!lost)return false
   stored('1')
   if(!await wait(again,8000))throw new Error('the browser changed over to another graphics card and did not come back. Reload the page and try again.')
   await ask();return true
  }finally{canvas.removeEventListener('webglcontextlost',gone);canvas.removeEventListener('webglcontextrestored',back)}
 }
 // The plain layer every browser has had from the start, the one their own
 // test page draws to, also where newer kinds (or flags for them) exist.
 async function plainly(run){
  const p=globalThis.XRRenderState?.prototype,d=p&&Object.getOwnPropertyDescriptor(p,'layers')
  if(!d?.configurable)return run()
  Object.defineProperty(p,'layers',{configurable:true,get(){return undefined}})
  try{return await run()}finally{Object.defineProperty(p,'layers',d)}
 }
 // The scene's shaders for the headset's picture, made beforehand: a first
 // frame that takes many seconds leaves the headset on a waiting screen.
 async function warm(cam){
  const t=new T.WebGLRenderTarget(4,4),was=renderer.getRenderTarget();t.texture.colorSpace=T.SRGBColorSpace;t.isXRRenderTarget=true
  renderer.setRenderTarget(t);let done;try{done=renderer.compileAsync(scene,cam)}finally{renderer.setRenderTarget(was)}
  await done;t.dispose()
 }
 async function enter(){
  if(session)return
  const s=await navigator.xr.requestSession('immersive-vr')
  session=s
  try{
   tracked=false;xr.enabled=true;xr.setReferenceSpaceType('local');xr.setFramebufferScaleFactor(auto?1:scale);xr.setFoveation(0)
   s.addEventListener('end',()=>{on=false;session=null;xr.enabled=false;pose=null;for(const q of [card,dot,label])q.m.visible=false;xr.setAnimationLoop(null);hooks.end()})
   await plainly(()=>xr.setSession(s))
   xr.getReferenceSpace().addEventListener?.('reset',recentre)
   centre.set=false;lastEye.set(1e9,0,0);level=0;ups=slow=easy=0;began=last=performance.now();on=true
   hooks.start();xr.setAnimationLoop((t,f)=>{const now=performance.now();pace(now);hooks.frame(now,f)})
  }catch(e){s.end().catch(()=>{});throw e}
 }
 return {
  // frame(now, XRFrame) runs for every picture; start and end as it comes and goes.
  use(h){Object.assign(hooks,h)},
  enter,ready,warm,begin,follow,aim,card,recentre,
  leave:()=>session?.end(),
  render(){renderer.render(scene,eyes)},
  get on(){return on},
  // Whether the headset has said where it is since it was started.
  get tracked(){return tracked},
  get level(){return level},
  get turn(){return turn},
  get heading(){return heading},
  // 'auto', or a fixed share of the headset's own resolution.
  setPicture(q){auto=q==='auto';scale=auto?1:Number(q)||1}
 }
}
