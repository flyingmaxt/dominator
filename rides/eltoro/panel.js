// El Toro's operator panel and control desk in 3D, each in millimeters with
// its face toward +Z and the operator standing on -Y. What is on them and
// where: desk.js. The hardware is the same maker's as Iron Menace's.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hardwareSet,light,frame} from '../iron-menace/hardware.js'
import {controls,blanks,plates,tablet,picture,angles,lamps,op as opSize,desk as deskSize} from './desk.js'
import {hmiHit,drawHMI,hmiStamp} from './hmi.js'

function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
const flat=map=>new T.MeshBasicMaterial({color:0xffffff,map,toneMapped:false})
// Brushed stainless: fine lines along the length, broad soft streaks across.
function brushed(g,w,h,{base='#b9babb',up=false}={}){
 let seed=97;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 g.fillStyle=base;g.fillRect(0,0,w,h)
 for(let i=0;i<26;i++){const x=rnd()*w,b=(.02+rnd()*.12)*w,s=g.createLinearGradient(x-b,0,x+b,0),q=rnd()<.6?'255,255,255':'70,72,76';s.addColorStop(0,`rgba(${q},0)`);s.addColorStop(.5,`rgba(${q},${.06+rnd()*.14})`);s.addColorStop(1,`rgba(${q},0)`);g.fillStyle=s;g.fillRect(x-b,0,2*b,h)}
 for(let i=0;i<(up?w:h)*3;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'60,62,66'},${rnd()*.09})`;const l=(.1+rnd()*.5)*(up?h:w);up?g.fillRect(rnd()*w,rnd()*h-l*.3,1,l):g.fillRect(rnd()*w-l*.3,rnd()*h,l,1)}
}
// Everything flat on a face: steel, colored plates, the black legend plates
// with their engraved lines, dirt and the shade round the hardware.
function face(which,{W,H},k){
 return texture(W*k,H*k,(g,w,h)=>{
  const X=x=>(x+W/2)*k,Y=y=>(H/2-y)*k
  brushed(g,w,h,which==='op'?{base:'#bdbfc0'}:{base:'#a8a9ad'})
  if(which==='desk')for(const [color,pts] of plates){
   g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](X(x),Y(y)));g.closePath()
   g.fillStyle='#00000055';g.save();g.translate(1.2*k,1.6*k);g.fill();g.restore();g.fillStyle=color==='red'?'#b3141f':'#e6cb12';g.fill();g.strokeStyle=color==='red'?'#6d0a12':'#9c8706';g.lineWidth=k*.6;g.stroke()
  }
  let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  for(let i=0;i<90;i++){g.fillStyle=`rgba(40,36,30,${rnd()*.05})`;g.beginPath();g.arc(rnd()*w,rnd()*h,rnd()*9*k,0,7);g.fill()}
  g.textAlign='center';g.textBaseline='middle'
  for(const c of controls)if(c.on===which){
   if(c.plate!=='none'){
    const pw=c.id==='verify'?63:c.id==='warmUp'?62:52,up=c.id==='verify'?41:c.tall?33:32,dn=c.id==='verify'?35:c.tall?27:22
    g.fillStyle='#00000060';g.fillRect(X(c.x-pw/2)+.8*k,Y(c.y+up)+1.2*k,pw*k,(up+dn)*k)
    g.fillStyle=c.plate==='red'?'#a5162a':'#17181c';g.fillRect(X(c.x-pw/2),Y(c.y+up),pw*k,(up+dn)*k);if(c.id==='warmUp'||c.id==='maint'){g.strokeStyle='#d9dadb';g.lineWidth=.9*k;g.strokeRect(X(c.x-pw/2)+.8*k,Y(c.y+up)+.8*k,(pw-1.6)*k,(up+dn-1.6)*k)}
    g.fillStyle=c.plate==='red'?'#f3d6d8':'#d8dadb'
    const lines=(c.label||'').split('\n').filter(Boolean),px=c.id==='warmUp'?4.4:c.id==='verify'?5:4.7,put=(t,x,y,s=px,align='center')=>{g.font=s*k+'px "Arial Narrow", Arial, sans-serif';g.textAlign=align;const m=g.measureText(t).width,lim=(pw-3)*k;if(m>lim&&align==='center'){g.save();g.translate(X(x),Y(y));g.scale(lim/m,1);g.fillText(t,0,0);g.restore()}else g.fillText(t,X(x),Y(y))}
    const top=c.y+up-5
    if(c.up){put('OFF',c.x-20,top-4,4.6);put('ON',c.x-2,top+.5,4.6);put('E-STOP',c.x+15,top,4.2);put('RESET',c.x+15,top-5,4.2)}
    else if(c.three){put('MAN',c.x,top,4.6);put('BLOCK',c.x-18,top-4,4.2);put('RESET',c.x-18,top-9,4.2);put('AUTO',c.x+18,top-6,4.6)}
    else{lines.forEach((t,i)=>put(t,c.x,top-i*(c.id==='verify'?5.6:5.6)));if(c.ends){const y=top-lines.length*5.8-.5;put(c.ends[0],c.x-17,y,4.6);put(c.ends[1],c.x+17,y,4.6)}}
    if(c.under)c.under.split('\n').forEach((t,i,l)=>put(t,c.x,c.y-dn+4+(l.length-1-i)*5.6,5))
   }
   const r=(c.kind==='mush'?34:27)*k,s=g.createRadialGradient(X(c.x),Y(c.y),r*.5,X(c.x)+k,Y(c.y)+1.5*k,r);s.addColorStop(0,'#000000a0');s.addColorStop(.6,'#00000040');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(X(c.x)-r,Y(c.y)-r,2*r,2*r)
  }
  for(const [x,y] of blanks[which]){const r=27*k,s=g.createRadialGradient(X(x),Y(y),r*.7,X(x)+k,Y(y)+1.2*k,r);s.addColorStop(0,'#00000070');s.addColorStop(1,'#00000000');g.fillStyle=s;g.fillRect(X(x)-r,Y(y)-r,2*r,2*r)}
  if(which==='op'){
   // The paper label at the top right, written on by hand, and old tape.
   const x=X(-22),y=Y(151),lw=122*k,lh=59*k
   g.fillStyle='#e9e7df';g.beginPath();g.roundRect(x,y,lw,lh,5*k);g.fill();g.fillStyle='#17181a';g.fillRect(x,y,lw,12*k);g.fillStyle='#f3f2ec';g.font='bold '+8.6*k+'px "Arial Narrow", Arial';g.textAlign='center';g.fillText('LOCK-OUT LOCATED AT:',x+lw/2,y+6.5*k)
   g.save();g.translate(x+7*k,y+22*k);g.rotate(-.02);g.textAlign='left';g.fillStyle='#8d4e52';g.font=9.4*k+'px "Comic Sans MS", "Segoe Script", cursive';g.fillText('Motor Control Center',0,0);g.restore()
   g.fillStyle='#d8d6c880';g.fillRect(x-12*k,y+13*k,14*k,10*k);g.fillRect(x+lw-3*k,y+14*k,15*k,9*k);g.fillStyle='#8b7a5a70';g.fillRect(x+24*k,y+46*k,62*k,3*k);g.fillStyle='#d9d7cbb0';g.fillRect(X(-101),Y(143),30*k,6*k)
  }else{
   g.fillStyle='#e8e8e2';g.fillRect(X(tablet.x+58),Y(tablet.y+tablet.h/2+13),24*k,9*k);g.fillStyle='#222';g.font=6.5*k+'px Arial';g.textAlign='center';g.fillText('OP1',X(tablet.x+70),Y(tablet.y+tablet.h/2+8.4))
  }
 })
}
// The pushed-in caps over unused holes: polished disks, a little domed.
function plugs(root,which,m){
 const g=new T.LatheGeometry([[21.4,0],[21.4,1.2],[20.8,2],[17,2.7],[0,3.3]].map(p=>new T.Vector2(...p)),40).rotateX(Math.PI/2)
 const o=mesh(root,mergeGeometries(blanks[which].map(([x,y])=>g.clone().translate(x,y,0))),m);o.userData.fixed=true
}
// The touchscreen: a gray plastic bezel with a darker field round the glass.
function makeTablet(root){
 const {x,y,w,h}=tablet,unit=new T.Group();unit.position.set(x,y,0);root.add(unit)
 const gray=new T.MeshStandardMaterial({color:0x8f959b,roughness:.6}),dark=new T.MeshStandardMaterial({color:0x5b626b,roughness:.55}),black=new T.MeshStandardMaterial({color:0x0a0b0c,roughness:.3})
 const ring=(w0,h0,r0,w1,h1,d,bev)=>{const rr=(p,w,h,r)=>{p.moveTo(-w/2+r,-h/2);p.lineTo(w/2-r,-h/2);p.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);p.lineTo(w/2,h/2-r);p.quadraticCurveTo(w/2,h/2,w/2-r,h/2);p.lineTo(-w/2+r,h/2);p.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);p.lineTo(-w/2,-h/2+r);p.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2)},s=new T.Shape(),q=new T.Path();rr(s,w0,h0,r0);rr(q,w1,h1,2);s.holes.push(q);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:3})}
 mesh(unit,ring(w,h,12,w-34,h-34,5,2),gray);mesh(unit,ring(w-16,h-22,9,picture.w+30,picture.h+22,9,2.4),gray,0,0,3)
 mesh(unit,ring(picture.w+44,picture.h+34,16,picture.w+4,picture.h+4,2,1.2),dark,0,0,12.6)
 mesh(unit,new T.PlaneGeometry(picture.w+12,picture.h+12),black,0,0,9)
 const lcd=texture(1280,960),screen=mesh(unit,new T.PlaneGeometry(picture.w,picture.h),flat(lcd),0,0,9.6);screen.userData.screen=true
 const glare=texture(256,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#ffffff22');q.addColorStop(.4,'#ffffff0c');q.addColorStop(.42,'#ffffff03');q.addColorStop(1,'#ffffff08');g.fillStyle=q;g.fillRect(0,0,w,h)})
 mesh(unit,new T.PlaneGeometry(picture.w+4,picture.h+4),new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false}),0,0,10).raycast=()=>{}
 return {lcd,screen}
}
export function makePanel(){
 const own=new Set(),steelM=new T.MeshStandardMaterial({color:0xb6b8ba,roughness:.38,metalness:.75}),plugM=new T.MeshStandardMaterial({color:0xc4c3c0,roughness:.28,metalness:.8})
 const build=(which,size)=>{
  const mount=new T.Group(),root=new T.Group();mount.add(root)
  const plate=mesh(root,new T.PlaneGeometry(size.W,size.H),new T.MeshStandardMaterial({map:face(which,size,which==='op'?6:3.4),roughness:.42,metalness:.28}),0,0,.15)
  const sheet=pad(root,steelM,0,0,-7,size.W+3,size.H+3,14,3);sheet.userData.fixed=true
  const set=hardwareSet(root),mine=controls.filter(c=>c.on===which),ops=mine.map(c=>({c,op:set.add(c,c.x,c.y,which==='op'?'grey':c.x<-330&&c.y>-70?'red':'yellow')}))
  set.finish();plugs(root,which,plugM)
  if(which==='op')for(const [x,y] of [[-143,143],[143,143]]){const s=pad(root,plugM,x,y,1,9,9,3,1);s.userData.fixed=true}
  root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
  return {mount,root,plate,ops,mine,...size}
 }
 const op=build('op',opSize),desk=build('desk',deskSize),tab=makeTablet(desk.root)
 desk.root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
 const both=[op,desk]
 // The side panel's own studio, one of the two at a time or the screen alone.
 const side=new T.Scene(),cam=new T.PerspectiveCamera(20,2,100,9000)
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2.1))
 const key=new T.DirectionalLight(0xffffff,1.7);key.position.set(-420,620,900);side.add(key);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=9;key.shadow.bias=-.0004;key.shadow.normalBias=.6
 Object.assign(key.shadow.camera,{left:-520,right:520,top:360,bottom:-360,near:100,far:2600})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let focus='op',aspect=2,stamp='',painted='',renderer,shown='',asked='',drawn=-1e9,fresh=0
 const on=()=>focus==='op'?op:desk
 function frameUp(){
  const q=on(),z=focus==='screen',cx=z?tablet.x:0,cy=z?tablet.y:0,w=z?tablet.w+20:q.W+24,h=z?tablet.h+20:q.H+24,half=Math.max(h/2,w/2/aspect),d=half/Math.tan(cam.fov/2*Math.PI/180)
  cam.aspect=aspect;cam.position.set(cx,cy-(z?0:d*.07),d);cam.lookAt(cx,cy,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''
 }
 function screenOf(s,ui,page,every,may){
  const now=performance.now(),ask=JSON.stringify([page,s.desk.power,[...(ui.pressed||[])]])
  if(!may||ask===asked&&now-drawn<every)return
  const next=hmiStamp(s,page)+ask;asked=ask;if(next===shown)return
  shown=next;drawn=now;drawHMI(tab.lcd.image.getContext('2d'),tab.lcd.image.width,tab.lcd.image.height,s,page);tab.lcd.needsUpdate=true;fresh++
 }
 function update(s,ui={},every=200,may=true){
  const L=lamps(s,s.time),d=s.desk;screenOf(s,ui,ui.page||0,every,may)
  const next=JSON.stringify([L,[...(ui.pressed||[])],d.gates,d.mode,d.warmUp,d.maint,d.estop,d.deskStop,fresh]);if(next===stamp)return
  stamp=next
  for(const p of both)for(const {c,op} of p.ops){
   const down=!!ui.pressed?.has(c.id)
   if(op.sel){
    const v=c.id==='gates'?d.gates:c.id==='mode'?d.mode:c.spring?down:d[c.id];op.head.rotation.z=angles[c.id][String(v)]
    // A key is in its switch while it is being turned, and stays in where it
    // was left away from its place of rest.
    if(op.key)for(const o of op.key)o.visible=down||(c.id==='mode'?v!=='auto':!c.spring&&!!v)
    light(op,!!L[c.id]);continue
   }
   light(op,!!L[c.id]);op.head.position.z=(c.kind==='mush'?d[c.id]:down)?op.travel:0
  }
 }
 function tilt(){frame.value.setFromMatrix4(op.root.matrixWorld);const e=frame.value.elements,n=Math.hypot(e[0],e[1],e[2])||1;frame.value.multiplyScalar(1/n).transpose()}
 function shadows(q,v){q.root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=v&&o!==q.plate;o.receiveShadow=v}})}
 function inStudio(fn){
  const q=on(),shade=[...own].map(m=>m.aoMapIntensity);for(const m of own)m.aoMapIntensity=0
  side.add(q.root);q.root.updateMatrixWorld(true);frame.value.identity()
  try{return fn(q)}finally{[...own].forEach((m,i)=>{m.aoMapIntensity=shade[i]});q.mount.add(q.root);q.root.updateWorldMatrix(true,true);tilt()}
 }
 const density=()=>Math.max(2,devicePixelRatio)
 function render(canvas,force=false){
  if(!renderer){renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.setClearColor(0x1a2027);renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap}
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w&&h&&(canvas.width!==Math.floor(w*density())||canvas.height!==Math.floor(h*density()))){renderer.setPixelRatio(density());renderer.setSize(w,h,false);aspect=w/h;frameUp()}
  if(painted===stamp&&!force)return
  shadows(on(),true);inStudio(()=>renderer.render(side,cam));shadows(on(),false);painted=stamp
 }
 const ray=new T.Raycaster()
 // The control or screen button under a point; x, y in normalized device
 // coordinates of the given camera (the studio's by default).
 function pick(x,y,camera,page=0){
  const hit=list=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObjects(list.map(q=>q.root),true)[0];if(!h)return null
   if(h.object===tab.screen)return hmiHit(h.uv.x,1-h.uv.y,page)
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   const q=list.find(q=>{let p=h.object;while(p&&p!==q.root)p=p.parent;return p}),l=q.root.worldToLocal(h.point.clone());let best=null,bd=30
   for(const c of q.mine){const d=Math.hypot(c.x-l.x,c.y-l.y);if(d<bd){bd=d;best=c}}
   return best
  }
  return camera?hit(both):inStudio(q=>hit([q]))
 }
 frameUp()
 return {mount:op.mount,deskMount:desk.mount,own,settle:tilt,update,render,pick,focus(v){focus=v;frameUp()},get focused(){return focus},root:op.root,deskRoot:desk.root,cam}
}
