// Superman's operator panel in 3D: one assembly for the booth in the scene and
// the enlarged side panel. Millimeters, face normal +Z, the operator standing
// on -Y. Places, plates and legends follow the still in the operators' video
// and the forum photographs (desk.js); the controls are Iron Menace's hardware.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light,frame} from '../iron-menace/hardware.js'
import {controls,audio,audioBox,plugs,plates,tablet,picture,cover,sheet,keyAngle,lamps,deskHit,W,H,midX,midY} from './desk.js'
import {hmiHit,drawHMI,hmiStamp} from './hmi.js'

const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false})
export const plateColors={green:'#0a9a4c',red:'#b81812',box:'#8f979b'}
const paint='#cbc6b8'
let seed=4127
const rnd=()=>(seed=seed*16807%2147483647)/2147483647
function texture(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 draw?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
const mesh=(parent,geometry,mat,x=0,y=0,z=0)=>{const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
// A canvas over a rectangle of the desk, drawn in its millimeters, y up.
const sheetOf=(x0,y0,x1,y1,k,draw)=>texture(Math.round((x1-x0)*k),Math.round((y1-y0)*k),(g,w,h)=>{g.scale(k,-k);g.translate(-x0,-y1);draw(g)})
const write=(g,t,x,y,size,color='#0c0f0d',{font='"Arial Narrow", Arial, sans-serif',spacing=.55,bold=''}={})=>{g.save();g.translate(x,y);g.scale(1,-1);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font=bold+' '+size+'px '+font;g.letterSpacing=spacing+'px';g.fillText(t,spacing/2,0);g.restore()}
const shade=(g,x,y,r,a='6a')=>{const q=g.createRadialGradient(x,y,r*.42,x,y,r);q.addColorStop(0,'#000000'+a);q.addColorStop(.55,'#00000026');q.addColorStop(1,'#00000000');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
// The plates: engraved plastic, black letters, scratched and grubby round the
// buttons people use most.
function faces(g){
 for(const [c,x0,y0,x1,y1] of plates){g.fillStyle=plateColors[c];g.fillRect(x0,y0,x1-x0,y1-y0)}
 g.globalCompositeOperation='source-atop'
 for(let i=0;i<7000;i++){g.fillStyle=rnd()<.5?'#00000009':'#ffffff0c';g.fillRect(-500+rnd()*1000,-230+rnd()*380,rnd()*2,rnd()*.8)}
 g.lineWidth=.25
 for(let i=0;i<46;i++){const x=-480+rnd()*950,y=-215+rnd()*340,a=rnd()*6;g.strokeStyle='#ffffff'+(rnd()<.5?'16':'22');g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(4+rnd()*26),y+Math.sin(a)*(3+rnd()*12));g.stroke()}
 for(const c of controls)shade(g,c.x,c.y,c.kind==='mush'?34:32)
 for(const c of controls){
  if(c.id==='trainBypass')continue
  // On the red plate a single line stands level with the upper of two.
  const lines=c.ends?[c.label]:c.label.split('\n'),red=c.plate==='red',base=c.ends||red&&lines.length<2?40:c.id.startsWith('row')?32:red?31:34
  lines.forEach((l,i)=>write(g,l,c.x+(c.id==='allRows'?16:0),c.y+base+(lines.length-1-i)*9,8.4,undefined,{spacing:.4}))
  if(c.ends){write(g,c.ends[0],c.x-23,c.y+31,8.4,undefined,{spacing:.4});write(g,c.ends[1],c.x+19,c.y+31,8.4,undefined,{spacing:.4})}
 }
}
// Label tape over the last switch: Six Flags added it.
function tape(){
 return texture(512,190,(g,w,h)=>{g.fillStyle='#e9e8e1';g.fillRect(0,0,w,h);g.fillStyle='#0000000c';for(let i=0;i<60;i++)g.fillRect(rnd()*w,rnd()*h,rnd()*60,2);g.fillStyle='#17181a';g.textAlign='center';g.textBaseline='middle';g.font='600 68px "Arial Narrow", Arial';g.fillText('TRAIN ERROR',w/2,h*.3);g.fillText('BYPASS',w/2,h*.72)})
}
// Off-white enamel, chipped to rust along the front lip.
function enamel(g){
 const [x0,y0,x1,y1]=[sheet.x0,sheet.y0,sheet.x1,sheet.y1]
 g.fillStyle=paint;g.fillRect(x0,y0,x1-x0,y1-y0)
 for(let i=0;i<9000;i++){g.fillStyle=rnd()<.5?'#6b5f4a0a':'#ffffff10';g.fillRect(x0+rnd()*(x1-x0),y0+rnd()*(y1-y0),rnd()*3,rnd()*1.5)}
 const dirt=g.createLinearGradient(0,y0,0,y0+60);dirt.addColorStop(0,'#5c50383a');dirt.addColorStop(1,'#5c503800');g.fillStyle=dirt;g.fillRect(x0,y0,x1-x0,60)
 for(const [x,y,w,h] of [[-468,-262,15,7],[-187,-257,17,6],[-122,-255,4,3],[232,-252,54,6],[272,-250,16,5],[95,-259,3,2],[-478,-240,3,8],[380,-262,9,4],[-330,-265,6,3]]){
  g.fillStyle='#4a2a17';g.beginPath();for(let i=0;i<12;i++){const a=i/12*6.283,r=.62+rnd()*.5;g.lineTo(x+Math.cos(a)*w/2*r,y+Math.sin(a)*h/2*r)}g.fill()
  g.fillStyle='#231811';g.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,r=.3+rnd()*.35;g.lineTo(x+Math.cos(a)*w/2*r,y+Math.sin(a)*h/2*r)}g.fill()
 }
}
// The PanelView 1000: a black bezel sloping in to a small picture, the maker's
// badge and a thin blue line across its top.
function makeTablet(root){
 const unit=new T.Group();root.add(unit)
 const tw=tablet.x1-tablet.x0,th=tablet.y1-tablet.y0,px=(picture.x0+picture.x1)/2,py=(picture.y0+picture.y1)/2,sw=picture.x1-picture.x0,sh=picture.y1-picture.y0
 const black=new T.MeshStandardMaterial({color:0x1a1c21,roughness:.6,metalness:.05})
 const s=new T.Shape(),rr=(p,x,y,w,h,r)=>{p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y)}
 rr(s,-tw/2,-th/2,tw,th,9);const hole=new T.Path();rr(hole,px-sw/2-5,py-sh/2-5,sw+10,sh+10,3);s.holes.push(hole)
 mesh(unit,new T.ExtrudeGeometry(s,{depth:13,bevelEnabled:true,bevelThickness:5,bevelSize:5,bevelOffset:-5,bevelSegments:4,curveSegments:8}),black,0,0,2)
 pad(unit,new T.MeshStandardMaterial({color:0x2a2c2f,roughness:.8}),0,0,1.5,tw+4,th+4,3,1.2)
 mesh(unit,new T.PlaneGeometry(sw+14,sh+14),new T.MeshStandardMaterial({color:0x07080a,roughness:.4}),px,py,10.6)
 const lcd=texture(1280,960)
 const screen=mesh(unit,new T.PlaneGeometry(sw,sh),flat(0xffffff,lcd),px,py,11.4)
 const glare=texture(256,128,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#c9d4ff1c');gr.addColorStop(.4,'#c9d4ff0a');gr.addColorStop(.42,'#ffffff02');gr.addColorStop(1,'#c9d4ff08');g.fillStyle=gr;g.fillRect(0,0,w,h)})
 mesh(unit,new T.PlaneGeometry(sw+12,sh+12),new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false}),px,py,11.9).raycast=()=>{}
 const badge=texture(1480,170,(g,w,h)=>{
  g.fillStyle='#1e6fd0';g.fillRect(40,16,w-80,5)
  g.fillStyle='#2a9be0';g.beginPath();for(let i=0;i<8;i++)g.lineTo(110+Math.cos((i+.5)*Math.PI/4)*52,86+Math.sin((i+.5)*Math.PI/4)*52);g.fill()
  g.fillStyle='#f2f5f7';g.textBaseline='middle';g.textAlign='center';g.font='bold 48px Arial';g.fillText('AB',110,89)
  g.textAlign='left';g.font='italic bold 47px Arial';g.fillText('Allen-Bradley',190,92);g.textAlign='right';g.font='italic bold 34px Arial';g.fillText('PanelView 1000',w-60,80)
 })
 mesh(unit,new T.PlaneGeometry(tw-10,(tw-10)*170/1480),new T.MeshStandardMaterial({map:badge,transparent:true,roughness:.5,depthWrite:false}),0,th/2-25,20.2).raycast=()=>{}
 pad(unit,new T.MeshStandardMaterial({color:0x101114,roughness:.7}),118,-92,20,13,5,1,.5)
 screen.userData.screen=true
 return {lcd,screen,sw,sh}
}
// The lockout cover over the dispatch button this station does not use: two
// halves of red plastic hinged on the right, a tab with the padlock's hole on
// the left, a DANGER label on edge.
function makeCover(root){
 const g=new T.Group();g.position.set(cover.x,cover.y,0);root.add(g)
 const red=new T.MeshStandardMaterial({color:0xb3141b,roughness:.42}),dark=new T.MeshStandardMaterial({color:0x6b0c11,roughness:.6})
 const w=cover.w-14,h=cover.h,c=13,s=new T.Shape();s.moveTo(-w/2+c,-h/2);for(const [x,y] of [[w/2-c,-h/2],[w/2,-h/2+c],[w/2,h/2-c],[w/2-c,h/2],[-w/2+c,h/2],[-w/2,h/2-c],[-w/2,-h/2+c]])s.lineTo(x,y);s.closePath()
 mesh(g,new T.ExtrudeGeometry(s,{depth:47,bevelEnabled:true,bevelThickness:3,bevelSize:3,bevelOffset:-3,bevelSegments:3}),red,0,0,3)
 pad(g,dark,-w/2-1,0,26,.8,h-20,42,.3)
 pad(g,red,-w/2-7,-4,26,17,13,7,2);mesh(g,new T.TorusGeometry(3.4,1.2,8,16),dark,-w/2-10,-4,30)
 for(const y of [17,-22])for(const k of [-1,0,1])mesh(g,new T.CylinderGeometry(4.2,4.2,7,14),red,w/2+5,y+k*7.6,36)
 const label=texture(260,560,(q,W2,H2)=>{q.fillStyle='#f1efe8';q.fillRect(0,0,W2,H2);q.save();q.translate(W2/2,H2/2);q.rotate(-Math.PI/2);q.fillStyle='#c01820';q.fillRect(-H2/2+14,-W2/2+14,H2-28,84);q.fillStyle='#fff';q.textAlign='center';q.textBaseline='middle';q.font='bold 64px Arial';q.fillText('DANGER',0,-W2/2+58);q.fillStyle='#17181a';q.font='bold 50px "Arial Narrow", Arial';q.fillText('LOCKED OUT',0,20);q.fillText('DO NOT REMOVE',0,82);q.restore()})
 mesh(g,new T.PlaneGeometry(27,58),new T.MeshStandardMaterial({map:label,roughness:.6}),3,-2,53.2)
 g.traverse(o=>{o.userData.fixed=true})
 return g
}
// The gray box on its own stand beside the desk.
function makeAudioBox(root,set,ops){
 const {x0,y0,x1,y1}=audioBox,w=x1-x0,h=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2
 const gray=new T.MeshStandardMaterial({color:0x8d969b,roughness:.62,metalness:.15})
 pad(root,gray,cx,cy,-34,w,h,66,4).userData.fixed=true
 const map=sheetOf(x0+3,y0+3,x1-3,y1-3,5,g=>{
  g.fillStyle=plateColors.box;g.fillRect(x0,y0,w,h)
  for(let i=0;i<2200;i++){g.fillStyle=rnd()<.5?'#00000009':'#ffffff0e';g.fillRect(x0+rnd()*w,y0+rnd()*h,rnd()*2,rnd()*.8)}
  for(const c of audio)shade(g,c.x,c.y,25,'50')
  for(const [x,y] of plugs)shade(g,x,y,22,'38')
  for(const c of audio){
   const sel=c.speaker,lw=sel?(c.label.length>12?50:40):32,five=c.id==='spiel5',lh=sel?21:20,ly=c.y+(sel?26:27)
   g.save();g.translate(c.x+(sel?1:0),ly);g.rotate((rnd()-.5)*.05);g.fillStyle=c.label?'#eceae3':'#a4adb0';g.fillRect(-lw/2,-lh/2,lw,lh)
   if(sel){write(g,c.label,0,4.6,c.label.length>14?4.9:5.4,'#1b1c1e',{font:'"Comic Sans MS", Arial',spacing:.1});write(g,'OFF',-lw/2+8,-4.6,5,'#1b1c1e',{font:'"Comic Sans MS", Arial',spacing:.1});write(g,'ON',lw/2-7,-4.6,5,'#1b1c1e',{font:'"Comic Sans MS", Arial',spacing:.1})}
   else c.label.split('\n').forEach((l,i)=>write(g,l,0,(five?6.4:4.6)-i*(five?5.8:8),4.9,'#1b1c1e',{font:'"Comic Sans MS", Arial',spacing:.1}))
   if(five){g.lineWidth=.55;g.strokeStyle='#22242a';write(g,'Advisement',0,-5.2,5.8,'#22242a',{font:'"Segoe Script", "Comic Sans MS", cursive',spacing:0})}
   g.restore()
  }
 })
 mesh(root,new T.PlaneGeometry(w-6,h-6),new T.MeshStandardMaterial({map,roughness:.6,metalness:.1}),cx,cy,-.6).userData.fixed=true
 const plug=new T.MeshStandardMaterial({color:0x9aa2a5,roughness:.55,metalness:.3}),dull=new T.MeshStandardMaterial({color:0x8a8478,roughness:.45,metalness:.7})
 for(const [x,y] of plugs)mesh(root,new T.CylinderGeometry(18,19,2.6,40).rotateX(Math.PI/2),plug,x,y,.8)
 for(const [x,y] of [[x0+11,y0+11],[x1-11,y0+11],[x0+11,y1-11],[x1-11,y1-11]])mesh(root,new T.CylinderGeometry(4,4.4,2.2,14).rotateX(Math.PI/2),dull,x,y,.6)
 for(const c of audio)ops.push([c,set.add(c,c.x,c.y,'grey')])
}
export function makePanel(){
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const [px0,py0,px1,py1]=[-492,-223,487,139]
 const face=mesh(root,new T.PlaneGeometry(px1-px0,py1-py0),new T.MeshStandardMaterial({map:sheetOf(px0,py0,px1,py1,4,faces),roughness:.34,metalness:0,alphaTest:.5}),(px0+px1)/2,(py0+py1)/2,0)
 for(const [c,x0,y0,x1,y1] of plates)pad(root,new T.MeshStandardMaterial({color:plateColors[c],roughness:.5}),(x0+x1)/2,(y0+y1)/2,-2,x1-x0,y1-y0,3.8,.6).userData.fixed=true
 const {x0,y0,x1,y1}=sheet,steel=new T.MeshStandardMaterial({map:sheetOf(x0,y0,x1,y1,2,enamel),roughness:.5})
 const deck=mesh(root,new T.PlaneGeometry(x1-x0,y1-y0),steel,(x0+x1)/2,(y0+y1)/2,-3.6);deck.userData.fixed=true
 const set=hardwareSet(root),list=controls.map(c=>[c,set.add(c,c.x,c.y,c.plate)])
 makeAudioBox(root,set,list);set.finish()
 mesh(root,new T.PlaneGeometry(56,19),new T.MeshStandardMaterial({map:tape(),roughness:.6}),443,-161,.9).userData.fixed=true
 makeCover(root)
 const tab=makeTablet(root)
 const own=new Set();root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
 // The side panel's own studio: the desk as the operator sees it.
 const side=new T.Scene(),cam=new T.PerspectiveCamera(20,2,100,9000)
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2))
 const back=pad(side,new T.MeshStandardMaterial({color:0x84919a,roughness:.9}),midX,midY,-120,4000,2400,10);back.receiveShadow=true
 const key=new T.DirectionalLight(0xffffff,1.7);key.position.set(-420+midX,620,900);key.target.position.set(midX,midY,0);side.add(key,key.target)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=7;key.shadow.bias=-.0004;key.shadow.normalBias=.6
 Object.assign(key.shadow.camera,{left:-720,right:720,top:420,bottom:-420,near:100,far:2600})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let zoomed=false,aspect=2
 function frameUp(){
  const cx=zoomed?0:midX,cy=zoomed?0:midY,w=zoomed?tablet.x1-tablet.x0+24:W+36,h=zoomed?tablet.y1-tablet.y0+24:H+26
  const half=Math.max(h/2,w/2/aspect),d=half/Math.tan(cam.fov/2*Math.PI/180)
  cam.aspect=aspect;cam.position.set(cx,cy-(zoomed?0:d*.07),d);cam.lookAt(cx,cy,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''
 }
 let stamp='',painted='',renderer
 // The terminal refreshes a few times a second, and at once when somebody
 // works it. every: milliseconds between two pictures; may: false when it has
 // to wait (a headset's frame that has something else to do).
 let shown='',asked='',drawn=-1e9,fresh=0
 function screenOf(s,ui,page,every,may){
  const now=performance.now(),d=s.desk,ask=JSON.stringify([page,ui.menu,ui.logOffset,s.sel,d.power,s.estopText,[...(ui.pressed||[])]])
  if(!may||ask===asked&&now-drawn<every)return
  const next=hmiStamp(s,page,ui)+ask;asked=ask;if(next===shown)return
  shown=next;drawn=now
  drawHMI(tab.lcd.image.getContext('2d'),tab.lcd.image.width,tab.lcd.image.height,s,page,ui)
  tab.lcd.needsUpdate=true;fresh++
 }
 function update(s,ui={},every=200,may=true){
  const L=lamps(s,s.time),d=s.desk,page=ui.page||'main'
  screenOf(s,ui,page,every,may)
  const next=JSON.stringify([L,[...(ui.pressed||[])],d.keys,s.speakers,fresh])
  if(next===stamp)return
  stamp=next
  for(const [c,op] of list){
   const id=c.id,down=!!ui.pressed?.has(id)
   if(c.speaker){op.head.rotation.z=s.speakers?.[id]?-.7:.7;light(op,!!s.speakers?.[id]&&d.power);continue}
   if(op.sel){op.head.rotation.z=keyAngle[String(id==='mode'?d.select:id==='panelPower'?d.panelKey:d[id])]
    if(op.key)for(const o of op.key)o.visible=d.keys[id];continue}
   light(op,!!L[id])
   op.head.position.z=(id==='estop'?d.estop:down)?op.travel:0
  }
 }
 // Reflections follow the desk's own frame where it stands in the booth.
 function tilt(){frame.value.setFromMatrix4(root.matrixWorld);const e=frame.value.elements,n=Math.hypot(e[0],e[1],e[2])||1;frame.value.multiplyScalar(1/n).transpose()}
 function shadows(on){root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=on&&o!==face&&o!==deck;o.receiveShadow=on}})}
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
 // The control (or touch on the terminal) under a point: x, y in normalized
 // device coordinates of the given camera (the studio's by default). near:
 // also the button closest to that point of the screen, for a mark steered
 // with the head.
 function pick(x,y,camera,page='main',near=false,ui={}){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObject(root,true)[0]
   if(!h)return null
   if(h.object===tab.screen){
    const u=h.uv.x,w=1-h.uv.y;let q=hmiHit(u,w,page,ui)
    if(near)for(let r=.012;!q&&r<.05;r+=.012)for(let k=0;!q&&k<12;k++)q=hmiHit(u+r*Math.sin(k*Math.PI/6),w+r*1.5*Math.cos(k*Math.PI/6),page,ui)
    return q
   }
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   if(h.object!==face&&!h.object.userData.fixed)return null
   // The plate and the fixed parts: the control standing nearest.
   const q=root.worldToLocal(h.point.clone());return deskHit(q.x,q.y)
  }
  return camera?hit():inStudio(hit)
 }
 function focusTablet(on){zoomed=on;frameUp()}
 frameUp()
 return {mount,own,settle:tilt,update,render,pick,focusTablet,root,cam}
}
