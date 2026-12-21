// One 3D assembly for the sloped cabinet and the enlarged operator view.
// Millimetres, face normal +Z. Positions come from the photographed desk.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {controls,deskHit,zones,lamps,drawHMI,pages} from './desk.js'

const W=800,H=432,X=x=>(x-.5)*W,Y=y=>(.5-y)*H
const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
function enamel(g,w,h){
 let seed=517
 const noise=()=>(seed=seed*16807%2147483647)/2147483647
 g.fillStyle='#c1beb6';g.fillRect(0,0,w,h)
 for(const [zone,color] of [['yellow','#dda92f'],['red','#bc2636'],['green','#396c47']]){
  const [a,b]=zones[zone]
  g.fillStyle='#302a21';g.fillRect(a*w-2,18,(b-a)*w+3,h-36)
  g.fillStyle=color;g.fillRect(a*w+2,20,(b-a)*w-4,h-40)
 }
 const brush=g.createLinearGradient(0,0,w,h*.7)
 for(const [k,c] of [[0,'#24160946'],[.18,'#fff8d515'],[.42,'#492c1a18'],[.71,'#fff7de13'],[1,'#1c162344']])brush.addColorStop(k,c)
 g.fillStyle=brush;g.fillRect(0,0,w,h)
 for(let i=0;i<23000;i++){
  g.fillStyle=noise()<.54?'#231e1610':'#fffbe011';g.fillRect(noise()*w,noise()*h,noise()*7,noise()*3)
 }
 for(let i=0;i<200;i++){
  const x=noise()*w,y=noise()*h,r=2+noise()**3*52
  const wear=g.createRadialGradient(x,y,0,x,y,r)
  wear.addColorStop(0,'#42251420');wear.addColorStop(1,'#55361a00')
  g.fillStyle=wear;g.fillRect(x-r,y-r,r*2,r*2)
 }
 g.textBaseline='middle';g.textAlign='center'
 for(const c of controls){
  const x=c.x*w,y=c.y*h
  const sh=g.createRadialGradient(x+11,y+10,30,x+11,y+10,88)
  sh.addColorStop(0,'#1a0e0ade');sh.addColorStop(.6,'#27110c5c');sh.addColorStop(1,'#28180800')
  g.fillStyle=sh;g.fillRect(x-95,y-95,210,210)
  if(!c.label)continue
  const lines=c.label.split('\n')
  g.fillStyle='#16170f';g.font='bold 19px Arial'
  lines.forEach((l,i)=>g.fillText(l,x,y-(c.kind==='mush'?119:c.id==='release'||c.id.startsWith('dispatch')?103:c.kind==='key'?94:83)-(lines.length-1-i)*21,c.id==='power'?191:232))
 }
}
function mesh(parent,geometry,mat,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o
}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
const turn=(p,m,profile)=>mesh(p,new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),48).rotateX(Math.PI/2),m)
const face=(p,m,x,y,z,w,h)=>mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
const tints={amber:['#b44705','#ffad15'],red:['#570c1d','#ff3636'],green:['#12512a','#76ff75'],white:['#b8ac9f','#fff9df']}
function lens(color,on){
 const tint=tints[color][+on]
 return flat(0xffffff,texture(192,192,g=>{
  const grad=g.createRadialGradient(87,72,2,96,96,98)
  for(const [k,c] of [[0,on?'#fffbd8':tint],[.64,tint],[.91,on?tint:'#361814'],[1,'#f7e0cb']])grad.addColorStop(k,c)
  g.fillStyle=grad;g.fillRect(0,0,192,192)
  for(let r=14;r<94;r+=11){g.strokeStyle='#42170544';g.lineWidth=3;g.beginPath();g.arc(96,96,r,0,7);g.stroke()}
  g.fillStyle='#fff8de55';g.beginPath();g.ellipse(66,43,41,13,-.48,0,7);g.fill()
 } ))
}
// Use the same knurled bezel as the guarded harness release. The other
// controls in the photo have exposed lens caps, selectors and plain stops.
function hardware(p,c){
 const key=c.kind==='key',guard=c.id==='release'||c.id.startsWith('dispatch')
 const op=operator(p,{x:X(c.x),y:Y(c.y),type:key?'key':guard?'green':'black',keyIn:c.id==='system'})
 const {head,base}=op
 base.userData.control=c
 if(guard)return op
 const metal=base.children[2].material
 if(key){
  if(c.id==='system'){
   const ring=mesh(head,new T.TorusGeometry(10,.87,8,32),metal,0,-5,42);ring.rotation.y=.9
   const hang=new T.Group();head.add(hang);head.userData.tag=hang;hang.position.set(-2,-9,42)
   for(const a of [-.53,-.19,.21]){
    const spare=new T.Group();hang.add(spare);spare.rotation.z=a
    const m=a<0?metal:flat(0xc6a469)
    pad(spare,m,0,-9,0,12,15,2,1);pad(spare,m,0,-26,0,5,24,2)
    for(let i=0;i<4;i++)pad(spare,m,3,-22-i*4,0,3,2,2)
   }
  }
  return op
 }
 head.clear();op.lensFace=null
 if(c.kind==='sel'){
  const knob=flat(0x101115)
  turn(head,knob,[[14,11],[15,13],[14,21],[12,23],[0,23]])
  pad(head,flat(0x22232a),0,0,26,10,30,15,3)
  pad(head,flat(0xf2f3ff),0,3,33.6,3.7,21,.6)
  op.sel=true
 }else if(c.kind==='mush'){
  const r=c.id==='estop0'?26:19
  turn(head,metal,[[10,8],[11,22],[r-4,26]])
  const m=new T.MeshPhongMaterial({color:0xc02026,specular:0x9b8a88,shininess:44})
  turn(head,m,[[11,16],[r-1,23],[r,25],[r,29],[r-1,31],[r-3,32],[r-7,32],[r-8,31],[0,31]])
  op.travel=-9
 }else{
  const pilot=c.id.endsWith('Lamp')
  const caps=tints[c.color].map(color=>new T.MeshPhongMaterial({color,specular:0x978177,shininess:36}))
  op.skirt=turn(head,caps[0],[[13,8],[14,14],[14,pilot?27:21],[13,pilot?29:23],[11,pilot?30:24]])
  op.caps=caps;op.mats=[lens(c.color,false),lens(c.color,true)]
  op.lensFace=mesh(head,new T.CircleGeometry(11,40),op.mats[0],0,0,pilot?30:24)
  if(pilot)op.travel=0
 }
 return op
}
function terminal(root){
 const unit=new T.Group();root.add(unit);unit.position.set(207,112,0)
 const rim=flat(0x848284),black=flat(0x151820),blue=flat(0x1d6999),grey=flat(0x464851)
 pad(unit,rim,0,0,6,278,158,12,6);pad(unit,black,0,0,11,275,156,11,5)
 const header=texture(1056,64,(g,w,h)=>{
  g.fillStyle='#131821';g.fillRect(0,0,w,h);g.fillStyle='#2087c6';g.fillRect(0,h-4,w,3)
  g.fillStyle='#daf1ff';g.font='bold 30px Arial';g.fillText('Ⓐ   ALLEN-BRADLEY',6,44)
  g.textAlign='right';g.font='italic 30px Arial';g.fillText('PanelView 550',w-9,44)
 })
 face(unit,flat(0xffffff,header),0,59,16.6,244,14)
 pad(unit,rim,0,75,19,281,10,8)
 for(const x of [-122,-43,43,122])screw(unit,x,75,23)
 pad(unit,flat(0x343642),-47,8,17,151,85,3)
 const lcd=texture(308,168)
 lcd.magFilter=T.NearestFilter
 const display=face(unit,flat(0xffffff,lcd),-47,8,18.6,145,79)

 function key(label,x,y,w,h,f){
  const button=pad(unit,f?blue:grey,x,y,18,w,h,3,1.5)
  const tex=texture(112,64,(g,W,H)=>{
   g.fillStyle=f?'#237cb1':'#51545e';g.fillRect(0,0,W,H)
   g.fillStyle='#eef2f7';g.font='bold 44px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(label,W/2,H/2,W-4)
  })
  const text=face(unit,flat(0xffffff,tex),x,y,19.6,w-2,h-2)
  if(!f)button.userData.control=text.userData.control={kind:'page',id:label,label}
  if(f&&f<=5)button.userData.control=text.userData.control={id:'F'+f,kind:'page',page:f-1,label:'F'+f+' '+pages[f-1]}
 }
 for(let i=0;i<10;i++)key('F'+(i+1),-106+(i%5)*29,-44-Math.floor(i/5)*17,26,14,i+1)
 ;['7','8','9','4','5','6','1','2','3','.','0','−','←','↵'].forEach((l,i)=>key(l,i===13?88:52+i%3*24,41-Math.floor(i/3)*16,i===13?45:21,14))
 for(const [l,x,y] of [['◄',52,-51],['▲',76,-39],['▼',76,-58],['►',100,-51]])key(l,x,y,20,14)
 return lcd
}
function screw(p,x,y,z){
 mesh(p,new T.CylinderGeometry(2.6,2.9,1.6,12).rotateX(Math.PI/2),flat(0xa8a8ad),x,y,z+.8)
 for(const a of [.35,1.92])pad(p,flat(0x38373c),x,y,z+1.7,3.5,.62,.3).rotation.z=a
}
export function makePanel(){
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const enamelMap=texture(W*3,H*3,enamel)
 const plate=face(root,flat(0xffffff,enamelMap),0,0,0,W,H)
 pad(root,flat(0x888888),0,0,-6,W+2,H+2,11,4)
 for(const x of [-395,395])for(const y of [-207,0,207])screw(root,x,y,0)
 const ops=controls.map(c=>hardware(root,c)),lcd=terminal(root)
 const side=new T.Scene(),cam=new T.OrthographicCamera(-405,405,219,-219,1,2000)
 cam.position.set(0,-267,1000);cam.lookAt(0,0,0);cam.updateMatrixWorld()
 side.add(new T.HemisphereLight(0xffffff,0xffe6cb,1.91))
 const sun=new T.DirectionalLight(0xffffff,2.36);sun.position.set(-4,6,7);side.add(sun)
 let stamp='',painted='',renderer
 function update(s,ui){
  const L=lamps(s,s.time),d=s.desk
  const sensed=s.sensed
  sensed.wind=Math.round(sensed.wind)
  sensed.speed=ui.page===3?sensed.speed.toFixed(1):0
  const next=JSON.stringify([L,d,[...(ui.pressed||[])],ui.page,sensed,s.cycles,Math.floor(s.plant.scan),Math.floor(s.hour*60),Math.ceil(s.coolLeft),s.alarmOffset,s.eventOffset,s.faults.map(f=>f.ack),s.history[0],ui.page===3?Math.floor(s.train.t*10):0])
  if(next===stamp)return
  stamp=next
  ops.forEach((op,i)=>{
   const c=controls[i],id=c.id,down=!!ui.pressed?.has(id)
   if(op.sel){
    const right=id==='mode'?d.mode==='auto':d[id]
    const angle=id==='reset'?(down?-.65:0):id==='system'?({off:.7,start:0,auto:-.7})[d.system]:right?-.59:.59
    setTurn(op,angle)
   }else{
    const on=!!L[id]
    setLamp(op,on);if(op.skirt)op.skirt.material=op.caps[+on]
    setPressed(op,id==='estop0'?d.estop[0]:down)
   }
  })
  drawHMI(lcd.image.getContext('2d'),lcd.image.width,lcd.image.height,s,ui.page||0)
  lcd.needsUpdate=true
 }
 // Render the same assembly only when a reading or control changes.
 function inStudio(fn){
  side.add(root);root.updateMatrixWorld(true)
  try{return fn()}finally{mount.add(root);root.updateWorldMatrix(true,true)}
 }
 function render(canvas){
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
   renderer.setClearColor(0x171d23)
  }
  if(painted===stamp)return
  inStudio(()=>renderer.render(side,cam));painted=stamp
 }
 const ray=new T.Raycaster()
 function pick(x,y,camera){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObject(root,true)[0]
   if(!h)return null
   if(h.object===plate)return deskHit(h.uv.x,1-h.uv.y)
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   return null
  }
  return camera?hit():inStudio(hit)
 }
 function focusTerminal(on){
  const x=on?207:0,y=on?112:0
  cam.zoom=on?2.62:1
  cam.position.set(x,y-267,1000);cam.lookAt(x,y,0)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  painted=''
 }
 return {mount,update,render,pick,focusTerminal}
}
