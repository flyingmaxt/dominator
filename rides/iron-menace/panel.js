// Iron Menace's operator console in 3D: one assembly for the booth desk in
// the scene and the enlarged side panel. Millimetres, face normal +Z, the
// operator standing on -Y. Plates, legends and hardware follow the
// photograph (see desk.js); the guards' and the tablet's dimensions are
// estimated from the 30 mm operators beside them.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {controls,plates,tablet,keyAngle,lamps,deskHit,hmiHit,drawHMI,W,H} from './desk.js'

const X=u=>(u-.5)*W,Y=v=>(.5-v)*H
const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
const plateColors={green:'#16684d',grey:'#c4c6c4',yellow:'#f2cf1d',red:'#d9232f'}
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
 // Legends: white Arial capitals over each control.
 const k=w/W
 g.fillStyle='#f4f6f5';g.textAlign='center';g.textBaseline='alphabetic'
 // Legends are set small and condensed where long, as on the photographed desk.
 const text=(t,x,y,size=7.4,max)=>{g.font='bold '+size*k+'px Arial';g.fillText(t,x*w,y*h,max?max*w:undefined)}
 for(const c of controls){
  const lines=c.label.split('\n'),gap=11/H
  const above=c.kind==='guard'?.087:c.kind==='mush'?.06:c.kind==='key'?.085:.062
  lines.forEach((l,i)=>text(l,c.x,c.y-above-(lines.length-1-i)*gap,7.4,c.kind==='guard'?.17:.088))
 }
 // Key positions.
 const mode=controls.find(c=>c.id==='mode'),bypass=controls.find(c=>c.id==='bypass')
 text('MANUAL',mode.x+.004,mode.y-.06,7.4);text('AUTO',mode.x-.04,mode.y-.044,7.4);text('TRANSFER',mode.x+.055,mode.y-.044,7.4)
 text('OFF',bypass.x-.03,bypass.y-.055,7.4);text('ON',bypass.x+.035,bypass.y-.055,7.4)
}
function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o
}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
// ADVANCE & DISPATCH: a wide black palm button in a yellow U guard that
// opens toward the operator.
function guarded(root,c){
 const g=new T.Group();g.position.set(X(c.x),Y(c.y),0);root.add(g)
 const yellow=new T.MeshStandardMaterial({color:0xf2c51a,roughness:.42,metalness:0})
 const shape=new T.Shape()
 const ow=158,oh=66,t=19,r=20
 shape.moveTo(-ow/2,-oh/2);shape.lineTo(-ow/2,oh/2-r);shape.quadraticCurveTo(-ow/2,oh/2,-ow/2+r,oh/2)
 shape.lineTo(ow/2-r,oh/2);shape.quadraticCurveTo(ow/2,oh/2,ow/2,oh/2-r);shape.lineTo(ow/2,-oh/2)
 shape.lineTo(ow/2-t,-oh/2);shape.lineTo(ow/2-t,oh/2-t-4);shape.quadraticCurveTo(ow/2-t,oh/2-t,ow/2-t-4,oh/2-t)
 shape.lineTo(-ow/2+t+4,oh/2-t);shape.quadraticCurveTo(-ow/2+t,oh/2-t,-ow/2+t,oh/2-t-4);shape.lineTo(-ow/2+t,-oh/2);shape.closePath()
 const u=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:44,bevelEnabled:true,bevelSize:2.5,bevelThickness:2.5,bevelSegments:3,curveSegments:10}),yellow)
 u.position.y=4;g.add(u)
 // Mounting feet.
 for(const sx of [-1,1])pad(g,yellow,sx*(ow/2-t/2),-oh/2+10,2,t+8,20,4,1.5)
 // The button: a chrome bezel ring and the black oblong cap.
 const chrome=new T.MeshStandardMaterial({color:0xd9dadc,roughness:.2,metalness:1})
 pad(g,chrome,0,-2,4,112,44,8,6)
 const head=new T.Group();g.add(head)
 const black=new T.MeshStandardMaterial({color:0x141518,roughness:.55,metalness:.05})
 pad(head,black,0,-2,15,104,38,22,12)
 pad(head,new T.MeshStandardMaterial({color:0x26282c,roughness:.35}),0,0,26.2,86,24,1.2,4)
 head.userData.control=c;u.userData.control=c
 g.userData.control=c
 return {head,base:g,travel:-6,sel:false,guard:true}
}
function hardware(root,c){
 if(c.kind==='guard')return guarded(root,c)
 const type=c.kind==='pb'?c.color:c.kind==='pilot'?'pilot':c.kind==='key'?'key':c.kind==='flush'?'black':'stop'
 const op=operator(root,{type,x:X(c.x),y:Y(c.y),color:c.color,keyIn:true})
 op.base.userData.control=c
 return op
}
// The rugged tablet: black rubber bumpers, the screen, a stylus on a
// tether at its lower right (orange, as in the photo).
function makeTablet(root){
 const unit=new T.Group(),cx=X((tablet.x0+tablet.x1)/2),cy=Y((tablet.y0+tablet.y1)/2)
 unit.position.set(cx,cy,0);root.add(unit)
 const tw=(tablet.x1-tablet.x0)*W,th=(tablet.y1-tablet.y0)*H
 const rubber=new T.MeshStandardMaterial({color:0x1a1b1e,roughness:.85})
 const shell=new T.MeshStandardMaterial({color:0x2b2d31,roughness:.5,metalness:.2})
 // Cradle on the grey plate, the tablet in it.
 pad(unit,new T.MeshStandardMaterial({color:0x55585c,roughness:.6,metalness:.4}),0,0,3,tw+10,th+10,6,3)
 pad(unit,shell,0,0,14,tw,th,20,10)
 for(const sx of [-1,1])for(const sy of [-1,1])pad(unit,rubber,sx*(tw/2-14),sy*(th/2-14),15,34,34,24,9)
 const sw=tw-52,sh=th-48
 mesh(unit,new T.PlaneGeometry(sw+6,sh+6),flat(0x050607),0,2,24.4)
 const lcd=texture(1024,Math.round(1024*sh/sw))
 const screen=mesh(unit,new T.PlaneGeometry(sw,sh),flat(0xffffff,lcd),0,2,24.6)
 // Glass reflection.
 const glare=texture(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#ffffff1e');gr.addColorStop(.45,'#ffffff05');gr.addColorStop(.55,'#ffffff00');gr.addColorStop(1,'#ffffff0c');g.fillStyle=gr;g.fillRect(0,0,w,h)})
 const gl=new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false})
 mesh(unit,new T.PlaneGeometry(sw,sh),gl,0,2,24.8)
 // Bezel buttons and the stylus.
 for(let i=0;i<3;i++)mesh(unit,new T.CylinderGeometry(3.2,3.2,2,16).rotateX(Math.PI/2),flat(0x3c3f44),-tw/2+16,30-i*16,25)
 const orange=new T.MeshStandardMaterial({color:0xf06a1a,roughness:.5})
 pad(unit,orange,tw/2-48,-th/2+9,25,46,8,6,3)
 pad(unit,orange,tw/2-14,-th/2+9,25,12,12,8,3)
 screen.userData.screen=true
 return {lcd,screen,sw,sh}
}
export function makePanel(){
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const map=texture(W*3,H*3,face)
 const plate=mesh(root,new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,roughness:.48,metalness:.05}),0,0,0)
 // The cabinet's rim and the sloped top's edge, light grey sheet steel.
 const steel=new T.MeshStandardMaterial({color:0xd3d5d4,roughness:.5,metalness:.35})
 pad(root,steel,0,0,-8,W+36,H+36,14,6)
 pad(root,steel,0,H/2+30,-2,W+60,40,20,6)
 const ops=controls.map(c=>hardware(root,c))
 const tab=makeTablet(root)
 // The side panel's own studio: an orthographic view straight onto the face.
 const side=new T.Scene(),cam=new T.OrthographicCamera(-W/2-30,W/2+30,H/2+30,-H/2-30,1,3000)
 cam.position.set(0,-260,1000);cam.lookAt(0,0,0);cam.updateMatrixWorld()
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2.1))
 const key=new T.DirectionalLight(0xffffff,2.2);key.position.set(-3,5,8);side.add(key)
 const rim=new T.DirectionalLight(0xfff2e0,.8);rim.position.set(5,-3,4);side.add(rim)
 let stamp='',painted='',renderer
 function update(s,ui={}){
  const L=lamps(s,s.time),d=s.desk,page=ui.page||0
  const S=s.sensed
  const next=JSON.stringify([L,d,[...(ui.pressed||[])],page,S.blocks,S.locks,S.floorUp,S.floorDown,S.table,S.chain,S.hold,Math.round(S.wind),s.inhibits,s.alarms,s.activeFaults.length,s.history[0]?.at,s.run,s.stopping,s.locked,s.trains.map(t=>t.phase),Math.round(s.table.pos*20),ui.alarmOffset,ui.eventOffset])
  if(next===stamp)return
  stamp=next
  ops.forEach((op,i)=>{
   const c=controls[i],id=c.id,down=!!ui.pressed?.has(id)
   if(op.guard){op.head.position.z=down?op.travel:0;return}
   if(op.sel){setTurn(op,keyAngle[String(id==='mode'?d.mode:d.bypass)]);return}
   setLamp(op,!!L[id])
   setPressed(op,id==='estop'?d.estop:down)
  })
  drawHMI(tab.lcd.image.getContext('2d'),tab.lcd.image.width,tab.lcd.image.height,s,page,ui)
  tab.lcd.needsUpdate=true
 }
 function inStudio(fn){
  side.add(root);root.updateMatrixWorld(true)
  try{return fn()}finally{mount.add(root);root.updateWorldMatrix(true,true)}
 }
 function render(canvas){
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
   renderer.setClearColor(0x1a2027);renderer.toneMapping=T.NoToneMapping
  }
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(canvas.width!==Math.round(w*devicePixelRatio)||canvas.height!==Math.round(h*devicePixelRatio))){
   renderer.setPixelRatio(devicePixelRatio);renderer.setSize(w,h,false)
   const aspect=w/h,half=(H/2+40),wide=Math.max(half*aspect,W/2+30)
   cam.left=-wide;cam.right=wide;cam.top=wide/aspect;cam.bottom=-wide/aspect;cam.updateProjectionMatrix();painted=''
  }
  if(painted===stamp)return
  inStudio(()=>renderer.render(side,cam));painted=stamp
 }
 const ray=new T.Raycaster()
 // The control (or HMI touch) under a point: x, y in normalised device
 // coordinates of the given camera (the studio camera by default).
 function pick(x,y,camera,page=0){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObject(root,true)[0]
   if(!h)return null
   if(h.object===plate)return deskHit(h.uv.x,1-h.uv.y)
   if(h.object===tab.screen)return hmiHit(h.uv.x,1-h.uv.y,page)
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   return null
  }
  return camera?hit():inStudio(hit)
 }
 function focusTablet(on){
  const cx=X((tablet.x0+tablet.x1)/2),cy=Y((tablet.y0+tablet.y1)/2)
  cam.zoom=on?2.3:1
  cam.position.set(on?cx:0,(on?cy:0)-260,1000);cam.lookAt(on?cx:0,on?cy:0,0)
  cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''
 }
 return {mount,update,render,pick,focusTablet,root}
}
