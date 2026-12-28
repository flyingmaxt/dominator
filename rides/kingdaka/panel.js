// Ka's launch panel in 3D, in millimeters with its face toward +Z and the
// operator standing on -Y. What is on it and where: desk.js. The hardware is
// the same maker's as on the park's other panels. Its side panel in the page
// shows the same model by its own light.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hardwareSet,light,frame} from '../iron-menace/hardware.js'
import {controls,blanks,plates,desk,keyAt,angleOf} from './desk.js'

const {W,H}=desk
export function texture(w,h,paint){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'),w,h);const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
// Brushed stainless: fine lines along the length, broad soft streaks across.
export function brushed(g,w,h,base='#b9babb',seed=97){
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647;g.fillStyle=base;g.fillRect(0,0,w,h)
 for(let i=0;i<22;i++){const x=rnd()*w,b=(.02+rnd()*.12)*w,s=g.createLinearGradient(x-b,0,x+b,0),q=rnd()<.6?'255,255,255':'70,72,76';s.addColorStop(0,`rgba(${q},0)`);s.addColorStop(.5,`rgba(${q},${.05+rnd()*.12})`);s.addColorStop(1,`rgba(${q},0)`);g.fillStyle=s;g.fillRect(x-b,0,2*b,h)}
 for(let i=0;i<h*3;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'60,62,66'},${rnd()*.09})`;const l=(.1+rnd()*.5)*w;g.fillRect(rnd()*w-l*.3,rnd()*h,l,1)}
}
// A black legend plate with engraved lines, its hole at x, y (canvas units).
export function legend(g,k,x,y,{w=47,up=31,down=21,lines,under=[],color='#17181c',ink='#dcdedf',px=4.3,edge=false,ends}){
 g.fillStyle='#00000055';g.fillRect(x-w/2*k+.8*k,y-up*k+1.1*k,w*k,(up+down)*k);g.fillStyle=color;g.fillRect(x-w/2*k,y-up*k,w*k,(up+down)*k)
 if(edge){g.strokeStyle='#c9cbcc';g.lineWidth=.8*k;g.strokeRect(x-w/2*k+.6*k,y-up*k+.6*k,(w-1.2)*k,(up+down-1.2)*k)}
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle'
 const put=(t,X,Y,lim=w-3)=>{g.font=px*k+'px "Arial Narrow", Arial, sans-serif';const m=g.measureText(t).width;g.save();g.translate(X,Y);if(m>lim*k)g.scale(lim*k/m,1);g.fillText(t,0,0);g.restore()}
 lines.forEach((t,i)=>put(t,x,y-(up-4)*k+i*(px+1)*k));under.forEach((t,i)=>put(t,x,y+(down-4-(under.length-1-i)*(px+1))*k))
 if(ends){const e=ends.length===3?[[-15,-17.5],[0,-20.5],[15,-17.5]]:[[-14,-17.5],[14,-17.5]];ends.forEach((t,i)=>put(t,x+e[i][0]*k,y+e[i][1]*k,17))}
 const r=25*k,s=g.createRadialGradient(x,y,r*.5,x+k,y+1.5*k,r);s.addColorStop(0,'#000000a0');s.addColorStop(.6,'#00000040');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(x-r,y-r,2*r,2*r)
}
// A label broken into lines that fit the plate.
const wrap=(t,n=15)=>{const out=[''];for(const w of t.split(' ')){const l=out[out.length-1];l&&(l+' '+w).length>n?out.push(w):out[out.length-1]=l?l+' '+w:w}return out}
const shade={yellow:['#aeab24','#77761a'],red:['#a8302b','#6b1a17'],green:['#128a5a','#0b5638']}
function face(k){
 return texture(W*k,H*k,(g,w,h)=>{
  const X=x=>(x+W/2)*k,Y=y=>(H/2-y)*k;brushed(g,w,h,'#bcbdbe')
  for(const [c,pts] of plates){
   g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](X(x),Y(y)));g.closePath()
   g.save();g.shadowColor='#00000080';g.shadowBlur=2*k;g.shadowOffsetX=k;g.shadowOffsetY=1.4*k;g.fillStyle=shade[c][0];g.fill();g.restore();g.strokeStyle=shade[c][1];g.lineWidth=k*.9;g.stroke()
  }
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<120;i++){g.fillStyle=`rgba(40,36,30,${rnd()*.045})`;g.beginPath();g.arc(rnd()*w,rnd()*h,rnd()*9*k,0,7);g.fill()}
  for(const c of controls){
   if(c.plate==='red'&&c.id==='estop'){g.fillStyle='#e8d9d6';g.font=4.6*k+'px "Arial Narrow", Arial';g.textAlign='center';g.fillText('EMERGENCY STOP',X(c.x),Y(c.y-33));continue}
   const two=c.pos,ends=c.id==='power'?['OFF','ON','RESET']:c.id==='mode'?['BLK RESET','MAN','AUTO']:c.id==='fleet'?['4 TRAINS','3 TRAINS']:two
   const text=c.id==='power'?['E-STOP RESET']:c.id==='mode'?['MODE']:c.id==='fleet'?['2 STATIONS / 1 STATION']:c.id==='boostTest'?['BOOST LEVEL']:c.id==='operation'?['OPERATION']:wrap(c.label)
   legend(g,k,X(c.x),Y(c.y),{lines:text,ends:ends,edge:['boostKey','boost','boostTest','rev:R1','rev:L1'].includes(c.id),px:4.2})
  }
  g.fillStyle='#cfe6d8';g.font=5.4*k+'px "Arial Narrow", Arial';g.textAlign='center';g.fillText('AUTOMATIC MODE OPERATORS',X(-225),Y(-198))
  for(const [x,y] of blanks){const r=26*k,s=g.createRadialGradient(X(x),Y(y),r*.7,X(x)+k,Y(y)+1.2*k,r);s.addColorStop(0,'#00000070');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(X(x)-r,Y(y)-r,2*r,2*r)}
 })
}
// The pushed-in caps over unused holes: polished disks, a little domed.
const plugs=m=>{const g=new T.LatheGeometry([[20.6,0],[20.6,1.2],[20,2],[16,2.8],[0,3.4]].map(p=>new T.Vector2(...p)),40).rotateX(Math.PI/2);return new T.Mesh(mergeGeometries(blanks.map(([x,y])=>g.clone().translate(x,y,0))),m)}
export function makePanel(){
 const own=new Set(),steelM=new T.MeshStandardMaterial({color:0xb9bbbd,roughness:.36,metalness:.75}),plugM=new T.MeshStandardMaterial({color:0xc4c5c6,roughness:.26,metalness:.85})
 const mount=new T.Group(),root=new T.Group();mount.add(root)
 const plate=new T.Mesh(new T.PlaneGeometry(W-4,H-4),new T.MeshStandardMaterial({map:face(4),roughness:.42,metalness:.28}));plate.position.z=.15;root.add(plate)
 {const o=new T.Mesh(new RoundedBoxGeometry(W+3,H+3,16,3,3),steelM);o.position.z=-8;o.userData.fixed=true;root.add(o)}
 const set=hardwareSet(root),ops=controls.map(c=>({c,op:set.add(c,c.x,c.y,'grey')}));set.finish();{const o=plugs(plugM);o.userData.fixed=true;root.add(o)}
 root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
 const side=new T.Scene(),cam=new T.PerspectiveCamera(11,2,100,12000)
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2.1))
 const key=new T.DirectionalLight(0xffffff,1.7);key.position.set(-420,620,900);side.add(key);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=9;key.shadow.bias=-.0004;key.shadow.normalBias=.6
 Object.assign(key.shadow.camera,{left:-520,right:520,top:360,bottom:-360,near:100,far:2600})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let aspect=2,stamp='',painted='',renderer
 function frameUp(){const half=Math.max((H+24)/2,(W+24)/2/aspect),d=half/Math.tan(cam.fov/2*Math.PI/180);cam.aspect=aspect;cam.position.set(0,d*.035,d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''}
 function update(s,ui={}){
  const L=s.lamps,d=s.desk,beat=s.time*1.7%1<.5,lit=id=>L[id]==='on'||L[id]==='flash'&&beat
  const next=controls.map(c=>(lit(c.id)?1:0)+(ui.pressed?.has(c.id)?2:0)+(c.pos?4*keyAt(d,c.id,s.time)+(d.keys[c.id]?16:0):0)).join()+d.estop+d.manual;if(next===stamp)return
  stamp=next
  for(const {c,op} of ops){
   const down=!!ui.pressed?.has(c.id)||!!d[c.id]&&(c.id==='dispatchL'||c.id==='dispatchR'||c.id==='finsDown')||d.jog===c.id
   if(op.sel){op.head.rotation.z=angleOf(c.pos.length,keyAt(d,c.id,s.time));for(const o of op.key)o.visible=!!d.keys[c.id];continue}
   light(op,lit(c.id));op.head.position.z=(c.id==='estop'?d.estop:c.id==='manual'?d.manual||down:down)?op.travel:0
  }
 }
 function tilt(){frame.value.setFromMatrix4(root.matrixWorld);const e=frame.value.elements,n=Math.hypot(e[0],e[1],e[2])||1;frame.value.multiplyScalar(1/n).transpose()}
 // In the booth it takes the roof's shadow and casts none itself.
 function shadows(v){root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=v&&o!==plate;o.receiveShadow=true}})}
 shadows(false)
 function inStudio(fn){
  const was=[...own].map(m=>[m.aoMapIntensity,m.envMap]);for(const m of own){m.aoMapIntensity=0;m.envMap=null}
  side.add(root);root.updateMatrixWorld(true);frame.value.identity()
  try{return fn()}finally{[...own].forEach((m,i)=>{[m.aoMapIntensity,m.envMap]=was[i]});mount.add(root);root.updateWorldMatrix(true,true);tilt()}
 }
 const density=()=>Math.max(2,devicePixelRatio)
 function render(canvas,force=false){
  if(!renderer){renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setClearColor(0x1a2027);renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap}
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(canvas.width!==Math.floor(w*density())||canvas.height!==Math.floor(h*density()))){renderer.setPixelRatio(density());renderer.setSize(w,h,false);aspect=w/h;frameUp()}
  if(painted===stamp&&!force)return
  shadows(true);inStudio(()=>renderer.render(side,cam));shadows(false);painted=stamp
 }
 const ray=new T.Raycaster()
 // The control under a point; x, y in normalized device coordinates of the
 // given camera (the studio's by default).
 function pick(x,y,camera){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam);const h=ray.intersectObject(root,true)[0];if(!h)return null
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   const l=root.worldToLocal(h.point.clone());let best=null,bd=32
   for(const c of controls){const d=Math.hypot(c.x-l.x,c.y-l.y);if(d<bd){bd=d;best=c}}
   return best
  }
  return camera?hit():inStudio(hit)
 }
 frameUp()
 // Its studio has a renderer of its own, which cannot use this one's.
 const reflect=env=>{for(const m of own)if(m.isMeshStandardMaterial)m.envMap=env}
 return {mount,own,reflect,settle:tilt,update,render,pick,root,cam}
}
