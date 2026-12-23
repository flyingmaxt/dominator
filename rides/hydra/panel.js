// Hydra's operator console in 3D: one assembly for the booth desk in the
// scene and the enlarged side panel. Millimetres, face normal +Z, the operator
// standing on -Y. Plates and legends follow the photograph (see desk.js), the
// operators are Iron Menace's hardware.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light,frame} from '../iron-menace/hardware.js'
import {controls,plates,tablet,picture,keyAngle,lamps,deskHit,W,H} from './desk.js'
import {hmiHit,drawHMI,hmiStamp} from './hmi.js'

const X=u=>(u-.5)*W,Y=v=>(.5-v)*H
const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
export const plateColors={green:'#04523c',red:'#a3121c'}
export const margin={x:46,y:40}   // the grey desk round the plates
const plateAt=x=>x>.748?'red':'green'
function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
// The engraved plates with their white legends, light wear. One canvas for
// the three; the grey desk shows between them.
function face(g,w,h){
 let seed=811
 const noise=()=>(seed=seed*16807%2147483647)/2147483647,k=w/W
 for(const [c,x0,y0,x1,y1] of plates){g.fillStyle=plateColors[c];g.fillRect(x0*w,y0*h,(x1-x0)*w,(y1-y0)*h)}
 g.globalCompositeOperation='source-atop'
 for(let i=0;i<9000;i++){g.fillStyle=noise()<.5?'#00000009':'#ffffff0b';g.fillRect(noise()*w,noise()*h,noise()*5,noise()*2)}
 g.strokeStyle='#00000045';g.lineWidth=2;for(const [,x0,y0,x1,y1] of [plates[2]])g.strokeRect(x0*w+1,y0*h+1,(x1-x0)*w-2,(y1-y0)*h-2)
 // Soft contact shadows round the hardware.
 for(const c of controls){
  const r=(c.kind==='cup'||c.kind==='blank'?46:33)*k,x=c.x*w,y=c.y*h,s=g.createRadialGradient(x,y,r*.45,x,y,r)
  s.addColorStop(0,'#0000007a');s.addColorStop(.5,'#00000030');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(x-r,y-r,2*r,2*r)
 }
 // Legends: engraved capitals, white, two or three lines over each control.
 g.fillStyle='#eef1ee';g.textAlign='center';g.textBaseline='middle'
 const text=(t,x,y,dx,up,size=6.6)=>{g.font=size*k+'px "Arial Narrow", Arial, sans-serif';g.fillText(t,x*w+dx*k,y*h-up*k)}
 for(const c of controls){
  const lines=c.label.split('\n').filter(Boolean),up=c.kind==='key'?36:c.kind==='cup'||c.kind==='blank'?35:c.kind==='pb'?27:c.kind==='mush'?31:27
  lines.forEach((l,i)=>text(l,c.x,c.y,0,up+(lines.length-1-i)*8.6))
  if(c.ends){text(c.ends[0],c.x,c.y,-17,27.5);text(c.ends[1],c.x,c.y,17,27.5)}
 }
}
function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o
}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
// The PanelView 1000: a black bezel standing a little off the desk, the maker's
// badge and name at its top left, its own at the top right, the picture deep
// in the middle (the photograph).
function makeTablet(root){
 const unit=new T.Group(),cx=X((tablet.x0+tablet.x1)/2),cy=Y((tablet.y0+tablet.y1)/2)
 unit.position.set(cx,cy,0);root.add(unit)
 const tw=(tablet.x1-tablet.x0)*W,th=(tablet.y1-tablet.y0)*H,px=X((picture.x0+picture.x1)/2)-cx,py=Y((picture.y0+picture.y1)/2)-cy,sw=(picture.x1-picture.x0)*W,sh=(picture.y1-picture.y0)*H
 const black=new T.MeshStandardMaterial({color:0x141517,roughness:.55,metalness:.1})
 // The bezel: a frame with a sloped inner edge round the picture.
 const s=new T.Shape(),rr=(p,x,y,w,h,r)=>{p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y)}
 rr(s,-tw/2,-th/2,tw,th,7);const hole=new T.Path();rr(hole,px-sw/2-7,py-sh/2-7,sw+14,sh+14,3);s.holes.push(hole)
 mesh(unit,new T.ExtrudeGeometry(s,{depth:9,bevelEnabled:true,bevelThickness:3,bevelSize:3,bevelOffset:-3,bevelSegments:3,curveSegments:8}),black,0,0,3)
 pad(unit,new T.MeshStandardMaterial({color:0x2a2c2f,roughness:.8}),0,0,2,tw+5,th+5,4,1.5)
 mesh(unit,new T.PlaneGeometry(sw+16,sh+16),new T.MeshStandardMaterial({color:0x090a0b,roughness:.5}),px,py,8.6)
 const lcd=texture(1280,960)
 const screen=mesh(unit,new T.PlaneGeometry(sw,sh),flat(0xffffff,lcd),px,py,9.2)
 const glare=texture(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ffffff20');gr.addColorStop(.4,'#ffffff0a');gr.addColorStop(.42,'#ffffff02');gr.addColorStop(1,'#ffffff06');g.fillStyle=gr;g.fillRect(0,0,w,h)})
 mesh(unit,new T.PlaneGeometry(sw+14,sh+14),new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false}),px,py,9.6).raycast=()=>{}   // touches go through to the screen
 // The names.
 const badge=texture(1200,130,(g,w,h)=>{
  g.fillStyle='#e8eaeb';g.beginPath();g.arc(66,66,44,0,7);g.fill();g.fillStyle='#17181a';g.textBaseline='middle';g.textAlign='center';g.font='bold 40px Arial';g.fillText('AB',66,69)
  g.fillStyle='#e8eaeb';g.textAlign='left';g.font='bold 46px Arial';g.fillText('Allen-Bradley',130,70);g.textAlign='right';g.font='bold 34px Arial';g.fillText('PanelView 1000',w-26,78)
 })
 mesh(unit,new T.PlaneGeometry(tw-14,(tw-14)*130/1200),new T.MeshStandardMaterial({map:badge,transparent:true,roughness:.5,depthWrite:false}),0,th/2-24,15.3).raycast=()=>{}
 screen.userData.screen=true
 return {lcd,screen,sw,sh}
}
export function makePanel(){
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const map=texture(W*4,H*4,face)
 const plate=mesh(root,new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,roughness:.6,metalness:0,alphaTest:.5}),0,0,0)
 // The desk they are screwed to: light grey sheet steel.
 const steel=new T.MeshStandardMaterial({color:0xc4c6c8,roughness:.5,metalness:.35})
 const sheet=pad(root,steel,0,0,-8.9,W+2*margin.x,H+2*margin.y,16,3);sheet.userData.fixed=true
 const screw=new T.CylinderGeometry(2.6,2.8,1.4,12).rotateX(Math.PI/2),dull=new T.MeshStandardMaterial({color:0x9a9da0,roughness:.4,metalness:.7})
 for(const [u,v] of [[.012,.02],[.232,.02],[.012,.5],[.012,.985],[.25,.81],[.735,.81],[.5,.985],[.76,.02],[.988,.02],[.76,.5],[.988,.5],[.76,.985],[.988,.985]])mesh(root,screw,dull,X(u),Y(v),.6)
 const set=hardwareSet(root),ops=controls.map(c=>set.add(c,X(c.x),Y(c.y),plateAt(c.x)))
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
 Object.assign(key.shadow.camera,{left:-440,right:440,top:330,bottom:-330,near:100,far:2400})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let zoomed=false,aspect=2
 function frameUp(){
  const cx=zoomed?X((tablet.x0+tablet.x1)/2):0,cy=zoomed?Y((tablet.y0+tablet.y1)/2):0
  const w=zoomed?(tablet.x1-tablet.x0)*W+24:W+40,h=zoomed?(tablet.y1-tablet.y0)*H+24:H+36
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
   if(op.sel){op.head.rotation.z=keyAngle[String(id==='mode'?d.select:id==='floor'?d.floorSel:id==='panelPower'?d.panelKey:d[id])]
    if(op.key)for(const o of op.key)o.visible=d.keys[id];return}
   light(op,!!L[id])
   op.head.position.z=(id==='estop'?d.estop:down)?op.travel:0
  })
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
