// Iron Menace's operator console in 3D: one assembly for the booth desk in
// the scene and the enlarged side panel. Millimetres, face normal +Z, the
// operator standing on -Y. Plates and legends follow the photograph (see
// desk.js), the operators are in hardware.js.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light,frame} from './hardware.js'
import {controls,plates,tablet,keyAngle,lamps,deskHit,W,H} from './desk.js'
import {hmiHit,drawHMI,hmiStamp} from './hmi.js'

const X=u=>(u-.5)*W,Y=v=>(.5-v)*H
const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
export const plateColors={green:'#044637',grey:'#bfc2c9',yellow:'#dcae00',red:'#b90519'}
const plateAt=(x,y)=>{const p=plates.find(([,x0,y0,x1,y1])=>x>=x0&&x<=x1&&y>=y0&&y<=y1);return p[0]==='grey'?'green':p[0]}
function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// The painted face: plates with fine seams, white legends, light wear.
function face(g,w,h){
 let seed=811
 const noise=()=>(seed=seed*16807%2147483647)/2147483647
 g.fillStyle='#cfd1d0';g.fillRect(0,0,w,h)
 for(const [c,x0,y0,x1,y1] of plates){
  g.fillStyle=plateColors[c];g.fillRect(x0*w,y0*h,(x1-x0)*w,(y1-y0)*h)
  g.strokeStyle='#00000040';g.lineWidth=2;g.strokeRect(x0*w+1,y0*h+1,(x1-x0)*w-2,(y1-y0)*h-2)
 }
 // Satin sheen and handling marks.
 const sheen=g.createLinearGradient(0,0,w*.7,h)
 for(const [k,c] of [[0,'#ffffff16'],[.4,'#ffffff05'],[.75,'#00000010'],[1,'#ffffff0c']])sheen.addColorStop(k,c)
 g.fillStyle=sheen;g.fillRect(0,0,w,h)
 for(let i=0;i<9000;i++){g.fillStyle=noise()<.5?'#00000008':'#ffffff0a';g.fillRect(noise()*w,noise()*h,noise()*5,noise()*2)}
 // Soft contact shadows round the hardware.
 const k=w/W
 for(const c of controls){
  const wide=c.kind==='guard',x=c.x*w,y=c.y*h+(wide?4*k:0),r=(wide?74:33)*k
  g.save();g.translate(x,y);if(wide)g.scale(1,.55)
  const s=g.createRadialGradient(0,0,r*.45,0,0,r);s.addColorStop(0,'#0000007a');s.addColorStop(.5,'#00000030');s.addColorStop(1,'#00000000')
  g.fillStyle=s;g.fillRect(-r,-r,2*r,2*r);g.restore()
 }
 // Legends: engraved Arial capitals, 5 mm high, white; black on the yellow.
 // Offsets above each control are measured, mm.
 g.textAlign='center';g.textBaseline='middle'
 const text=(t,x,y,dx,up)=>{g.font='bold '+7.3*k+'px Arial';g.fillText(t,x*w+dx*k,y*h-up*k)}
 for(const c of controls){
  g.fillStyle=c.kind==='mush'?'#2a2408':'#eef3f0'
  const lines=c.label.split('\n')
  const up=c.kind==='guard'?49:c.id==='mode'?48.5:c.kind==='key'?46:c.kind==='pilot'&&c.id!=='power'?29.5:c.id==='power'?41:lines.length>1?33:c.color==='amber'||c.kind==='flush'||c.id==='ack'?38.5:c.y<.5&&c.kind==='pb'?28.5:37.5
  lines.forEach((l,i)=>text(l,c.x,c.y,0,up+(lines.length-1-i)*10.7))
  if(c.kind==='key'&&c.id!=='mode'){text('OFF',c.x,c.y,-35,34);text('ON',c.x,c.y,31,34)}
  if(c.id==='mode'){text('MANUAL',c.x,c.y,0,39);text('AUTO',c.x,c.y,-34.5,29);text('TRANSFER',c.x,c.y,33,29)}
 }
}
function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o
}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
// The panel PC: one sheet of black glass, a grey strip along its lower edge
// with the orange service cover and its green light at the right (the photo).
function makeTablet(root){
 const unit=new T.Group(),cx=X((tablet.x0+tablet.x1)/2),cy=Y((tablet.y0+tablet.y1)/2)
 unit.position.set(cx,cy,0);root.add(unit)
 const tw=(tablet.x1-tablet.x0)*W,th=(tablet.y1-tablet.y0)*H,strip=22
 const alu=new T.MeshStandardMaterial({color:0xaeb1b4,roughness:.42,metalness:.6})
 pad(unit,alu,0,0,7,tw,th,14,3)
 pad(unit,new T.MeshStandardMaterial({color:0x3a3c3f,roughness:.6,metalness:.4}),0,-th/2-3,3,tw+8,5,6,1.5)
 const gh=th-strip,gy=strip/2
 pad(unit,new T.MeshStandardMaterial({color:0x08090b,roughness:.12,metalness:.1}),0,gy,15.4,tw,gh,3.2,1.4)
 const sw=tw-32,sh=sw*9/16>gh-30?gh-30:sw*9/16
 const lcd=texture(1280,Math.round(1280*sh/sw))
 const screen=mesh(unit,new T.PlaneGeometry(sw,sh),flat(0xffffff,lcd),0,gy+2,17.1)
 const glare=texture(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ffffff26');gr.addColorStop(.38,'#ffffff0c');gr.addColorStop(.4,'#ffffff02');gr.addColorStop(1,'#ffffff08');g.fillStyle=gr;g.fillRect(0,0,w,h)})
 mesh(unit,new T.PlaneGeometry(tw-3,gh-3),new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false}),0,gy,17.3).raycast=()=>{}   // touches go through to the screen
 const orange=new T.MeshStandardMaterial({color:0xf0561e,roughness:.5}),dark=new T.MeshStandardMaterial({color:0x2a1a14,roughness:.7})
 const oy=-th/2+strip/2+1
 pad(unit,orange,tw/2-42,oy,14.2,54,12,3,1.4)
 for(const x of [-18,-3])mesh(unit,new T.CylinderGeometry(3.6,3.6,1.4,24).rotateX(Math.PI/2),dark,tw/2-42+x,oy,15.6)
 const led=mesh(unit,new T.CircleGeometry(1.5,16),flat(0x46ff5a),tw/2-42+10,oy,15.9)
 screen.userData.screen=true
 return {lcd,screen,led,sw,sh}
}
export function makePanel(){
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const map=texture(W*3,H*3,face)
 const plate=mesh(root,new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,roughness:.62,metalness:0}),0,0,0)
 // The cabinet's lid: light grey sheet steel, a thin lip showing round the plates.
 const steel=new T.MeshStandardMaterial({color:0xd3d5d4,roughness:.5,metalness:.35})
 pad(root,steel,0,0,-8.4,W+10,H+10,16,3)
 const set=hardwareSet(root),ops=controls.map(c=>set.add(c,X(c.x),Y(c.y),plateAt(c.x,c.y)))
 set.finish()
 const tab=makeTablet(root)
 // The plates and sheet metal that are this panel's own: the booth shades them
 // with everything else in it (view.js), the studio does not.
 const own=new Set();root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
 // The side panel's own studio: the desk as the operator sees it, a little
 // above the middle, with a lamp that throws the hardware's shadows.
 const side=new T.Scene(),cam=new T.PerspectiveCamera(20,2,100,6000)
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2.1))
 const key=new T.DirectionalLight(0xffffff,1.7);key.position.set(-420,620,900);side.add(key)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=9;key.shadow.bias=-.0004;key.shadow.normalBias=.6
 Object.assign(key.shadow.camera,{left:-560,right:560,top:420,bottom:-420,near:100,far:2400})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let zoomed=false,aspect=2
 function frameUp(){
  const cx=zoomed?X((tablet.x0+tablet.x1)/2):0,cy=zoomed?Y((tablet.y0+tablet.y1)/2):0
  const w=zoomed?(tablet.x1-tablet.x0)*W+30:W+56,h=zoomed?(tablet.y1-tablet.y0)*H+30:H+56
  const half=Math.max(h/2,w/2/aspect),d=half/Math.tan(cam.fov/2*Math.PI/180)
  cam.aspect=aspect;cam.position.set(cx,cy-(zoomed?0:d*.07),d);cam.lookAt(cx,cy,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''
 }
 let stamp='',painted='',renderer
 // A screen like this one refreshes a few times a second, and at once when
 // somebody works it. every: milliseconds between two pictures; may: false
 // when it has to wait (a headset's frame that has something else to do).
 let shown='',asked='',drawn=-1e9
 function screenOf(s,ui,page,every,may){
  const now=performance.now(),d=s.desk,ask=JSON.stringify([page,ui.alarmOffset,ui.eventOffset,s.sel,d.power,s.estopText,[...(ui.pressed||[])]])
  if(!may||ask===asked&&now-drawn<every)return
  const next=hmiStamp(s,page,ui)+ask;asked=ask;if(next===shown)return
  shown=next;drawn=now
  drawHMI(tab.lcd.image.getContext('2d'),tab.lcd.image.width,tab.lcd.image.height,s,page,ui)
  tab.lcd.needsUpdate=true;fresh++
 }
 let fresh=0
 function update(s,ui={},every=200,may=true){
  const L=lamps(s,s.time),d=s.desk,page=ui.page||0
  screenOf(s,ui,page,every,may)
  const next=JSON.stringify([L,[...(ui.pressed||[])],d.keys,fresh])
  if(next===stamp)return
  stamp=next
  ops.forEach((op,i)=>{
   const c=controls[i],id=c.id,down=!!ui.pressed?.has(id)
   if(op.sel){op.head.rotation.z=keyAngle[String(id==='mode'?d.mode:id==='bypass'?d.bypass:d.panelKey)]
    for(const o of op.key)o.visible=d.keys[id];return}
   light(op,!!L[id])
   op.head.position.z=(id==='estop'?d.estop:down)?op.travel:0
  })
  tab.led.visible=d.power
 }
 // Reflections follow the desk's own frame where it stands in the booth.
 function tilt(){frame.value.setFromMatrix4(root.matrixWorld);const e=frame.value.elements,n=Math.hypot(e[0],e[1],e[2])||1;frame.value.multiplyScalar(1/n).transpose()}
 function shadows(on){root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=on&&o!==plate;o.receiveShadow=on}})}
 function inStudio(fn){
  const shade=[...own].map(m=>m.aoMapIntensity);for(const m of own)m.aoMapIntensity=0
  side.add(root);root.updateMatrixWorld(true);frame.value.identity()
  try{return fn()}finally{[...own].forEach((m,i)=>{m.aoMapIntensity=shade[i]});mount.add(root);root.updateWorldMatrix(true,true);tilt()}
 }
 // The hardware's fine edges need two samples a pixel at least.
 const density=()=>Math.max(2,devicePixelRatio)
 function render(canvas,force=false){
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
   renderer.setClearColor(0x1a2027);renderer.toneMapping=T.NoToneMapping
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(canvas.width!==Math.floor(w*density())||canvas.height!==Math.floor(h*density()))){
   renderer.setPixelRatio(density());renderer.setSize(w,h,false)
   aspect=w/h;frameUp()
  }
  if(painted===stamp&&!force)return
  shadows(true);inStudio(()=>renderer.render(side,cam));shadows(false);painted=stamp
 }
 const ray=new T.Raycaster()
 // The control (or HMI touch) under a point: x, y in normalised device
 // coordinates of the given camera (the studio camera by default).
 // near: also the button closest to that point of the screen, for a mark
 // steered with the head.
 function pick(x,y,camera,page=0,near=false){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObject(root,true)[0]
   if(!h)return null
   if(h.object===tab.screen){
    const u=h.uv.x,w=1-h.uv.y;let q=hmiHit(u,w,page)
    if(near)for(let r=.012;!q&&r<.05;r+=.012)for(let k=0;!q&&k<12;k++)q=hmiHit(u+r*Math.sin(k*Math.PI/6),w+r*1.5*Math.cos(k*Math.PI/6),page)
    return q
   }
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   if(h.object!==plate&&!h.object.userData.fixed)return null
   // The plate and the fixed parts: the control standing nearest.
   const q=root.worldToLocal(h.point.clone());return deskHit(q.x/W+.5,.5-q.y/H)
  }
  return camera?hit():inStudio(hit)
 }
 function focusTablet(on){zoomed=on;frameUp()}
 frameUp()
 return {mount,own,settle:tilt,update,render,pick,focusTablet,root,cam}
}
