// Allen-Bradley 800T 30 mm operators, modelled in millimetres from Rockwell
// publication 800-TD009 (pp. 63–67) and close-up photographs: knurled locking
// ring, polished bezel, pierced finger guard, illuminated lenses with moulded
// prisms, keyed selectors, jumbo mushroom heads and the twist-release
// emergency stop or a pull ring. Shared by every ride; the Dominator's booth desk has its own
// copy of the same profiles. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const pi=Math.PI,tau=2*pi
function bitmap(n,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 draw(canvas.getContext('2d'),n)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
const flat=(map,props={})=>new T.MeshBasicMaterial({map,toneMapped:false,...props})
function gradient(g,colors){for(const [t,color] of colors)g.addColorStop(t,color);return g}
// Brushed and polished finishes as matcaps, so the hardware reads the same in
// the station light and in the straight-on panel view.
function finish(stops,contrast=1){
 const matcap=bitmap(512,(c,n)=>{
  c.fillStyle=gradient(c.createLinearGradient(12,15,498,65),stops);c.fillRect(0,0,n,n)
  c.globalAlpha=contrast
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,n),[
   [0,'#14181aad'],[.14,'#f8fbffd0'],[.33,'#ffffff56'],[.49,'#ffffff00'],
   [.55,'#423c3b1f'],[.73,'#18171beb'],[.86,'#dfe2e699'],[1,'#4c505200']])
  c.fillRect(0,0,n,n)
 })
 return new T.MeshMatcapMaterial({matcap,toneMapped:false})
}
let M=null
// Materials are made on first use, so importing this module costs nothing in tests.
function materials(){
 if(M)return M
 M={
  nickel:finish([[0,'#77797c'],[.1,'#eff0f2'],[.18,'#858588'],[.26,'#444348'],[.31,'#f8faff'],[.52,'#d8d7d3'],[.67,'#858685'],[.79,'#eeeff0'],[.96,'#fafafa'],[1,'#565252']]),
  satin:finish([[0,'#afb3b7'],[.15,'#f6f4f5'],[.32,'#a9aaad'],[.57,'#eceaeb'],[.76,'#dad9dc'],[.92,'#fff'],[1,'#747174']],.82),
  phenolic:finish([[0,'#16171c'],[.24,'#252731'],[.31,'#0b0a0e'],[.7,'#151619'],[.83,'#44444a'],[1,'#101216']],.26),
  ruby:finish([[0,'#56000c'],[.25,'#891222'],[.4,'#630819'],[.76,'#920c23'],[1,'#65040e']],.38),
  ivory:finish([[0,'#bdbcb1'],[.21,'#f5f4ed'],[.6,'#e5e2d9'],[.83,'#fff'],[1,'#e7e4d9']],.64),
  yellow:finish([[0,'#9a7a06'],[.2,'#ffb237'],[.45,'#ec9b1e'],[.7,'#f1ac33'],[1,'#a88405']],.45),
  tagWhite:finish([[0,'#c9ccce'],[.3,'#ffffff'],[.7,'#eceeef'],[1,'#b9bcbf']],.4),
  seal:flat(null,{color:0x18171a}),slot:flat(null,{color:0x070709})
 }
 // Lenses: moulded circular prisms; off and lit.
 const optics=(dark,tint,light)=>[false,true].map(on=>flat(bitmap(256,c=>{
  c.translate(128,128)
  c.fillStyle=gradient(c.createRadialGradient(0,0,0,0,0,128),[[0,on?'#fff6cb':tint],[.38,on?light:dark],[.8,on?light:tint],[1,dark]])
  c.fillRect(-128,-128,256,256)
  for(const r of [10,27,44,61,78,95,112,124]){
   c.beginPath();c.arc(0,0,r,0,tau)
   c.strokeStyle=on?'#18060047':'#00000099';c.lineWidth=8;c.stroke()
   c.strokeStyle=gradient(c.createLinearGradient(-r*.35,-r,r*.35,r),[[0,'#ffffff64'],[.45,'#ffffff06'],[.71,'#ffffff10'],[1,'#fffee55a']])
   c.lineWidth=3.6;c.stroke()
  }
 })))
 M.lens={green:optics('#04130f','#00442d','#47ff62'),red:optics('#31040b','#8e1021','#ff2d15'),amber:optics('#3d1503','#b64a03','#ffb411'),
  blue:optics('#020a24','#0d2f8c','#5aa8ff'),clear:optics('#4b4d50','#c9ccd0','#fffbe8')}
 // Jumbo mushroom skirts: translucent coloured plastic, dark and lit.
 M.dome=[finish([[0,'#02200f'],[.12,'#073418'],[.17,'#548979'],[.23,'#073a16'],[.4,'#074124'],[.57,'#032217'],[.75,'#117242'],[.82,'#124632'],[.87,'#36685b'],[1,'#021410']],.55),
  finish([[0,'#16b24a'],[.27,'#d4ffb0'],[.55,'#6dff83'],[.8,'#34e866'],[1,'#13a843']],.22)]
 M.domeGlass=[false,true].map(on=>flat(bitmap(256,c=>{
  // Reflections over the broad green skirt, with a dark socket for the pilot.
  c.fillStyle=gradient(c.createRadialGradient(128,128,0,128,128,128),[
   [0,'#060e14'],[.56,'#061313'],[.66,'#12251c'],[.78,on?'#23904c':'#0d4b28'],[1,'#072b19']])
  c.fillRect(0,0,256,256)
  c.fillStyle=gradient(c.createLinearGradient(0,18,210,147),[
   [0,'#d1eaff88'],[.28,'#e6ffff18'],[.59,'#07152122'],[.82,'#cfeaff45'],[1,'#08131733']])
  c.fillRect(0,0,256,256)
  c.fillStyle='#d3efff56';c.beginPath();c.ellipse(55,51,40,9,-.74,0,tau);c.fill()
 })))
 M.flatBlack=[flat(bitmap(128,c=>{
  c.fillStyle=gradient(c.createRadialGradient(54,48,2,64,64,64),[[0,'#3a3d44'],[.6,'#15171b'],[1,'#07080a']]);c.fillRect(0,0,128,128)
  for(let r=7;r<59;r+=8){
   c.beginPath();c.arc(64,64,r,0,tau);c.lineWidth=3;c.strokeStyle='#060a1366';c.stroke()
  }
 }))]
 M.flatBlack.push(M.flatBlack[0])
 M.lettering=flat(bitmap(512,c=>{
  c.translate(256,256)
  c.fillStyle=gradient(c.createRadialGradient(-38,-32,4,0,0,256),[[0,'#d02435'],[.47,'#9c0c1d'],[.54,'#7a0612'],[.6,'#c01626'],[.97,'#cf2433'],[1,'#8a0616']])
  c.fillRect(-256,-256,512,512)
  c.fillStyle='#ffffff2e';c.beginPath();c.ellipse(-70,-90,150,70,-.5,0,tau);c.fill()
 }))
 return M
}
const profiles=new Map()
function turned(points){
 const key=points.join()
 if(!profiles.has(key))profiles.set(key,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),72).rotateX(pi/2))
 return profiles.get(key)
}
// The pierced guard: six rolled-sheet sectors, each with a finger port.
let shroud=null
function sleeve(){
 if(shroud)return shroud
 const radius=17.15,w=tau*radius/6,section=new T.Shape()
 section.moveTo(0,10)
 for(let i=1;i<=12;i++)section.lineTo(i*w/12,10)
 for(let i=12;i>=0;i--)section.lineTo(i*w/12,36.6)
 section.closePath()
 const hole=new T.Path();hole.absarc(w/2,24.3,5.65,0,tau,true);section.holes.push(hole)
 const g=new T.ExtrudeGeometry(section,{depth:1.1,curveSegments:24,bevelEnabled:false})
 const p=g.attributes.position,n=g.attributes.normal,positions=[],normals=[],colors=[]
 for(let j=0;j<6;j++)for(let i=0;i<p.count;i++){
  const a=p.getX(i)/radius+j*pi/3,r=radius+p.getZ(i),s=Math.sin(a),c=Math.cos(a)
  if(Math.abs(n.getX(i))>.99999&&(p.getX(i)<.001||p.getX(i)>w-.001))continue
  positions.push(r*s,-r*c,p.getY(i))
  normals.push(n.getX(i)*c+n.getZ(i)*s,n.getX(i)*s-n.getZ(i)*c,n.getY(i))
  const v=n.getZ(i)<-.9?.026:n.getZ(i)>.9?1:.32
  colors.push(v,v,v)
 }
 const geo=new T.BufferGeometry()
 for(const [k,a] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3))
 const mat=materials().satin.clone();mat.vertexColors=true
 return shroud={geo,mat}
}
// Knurled locking ring.
let teeth=null
function knurl(){
 if(teeth)return teeth
 const pts=[],at=(t,h)=>{const a=t*tau/240,r=t%2?18.6:18.17;return [r*Math.sin(a),-r*Math.cos(a),h]}
 for(let t=0;t<240;t++)pts.push(...at(t,4),...at(t+1,4),...at(t,7.7),...at(t,7.7),...at(t+1,4),...at(t+1,7.7))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals()
 return teeth=g
}
let bars=null
function barcode(){
 if(bars)return bars
 return bars=new T.MeshBasicMaterial({toneMapped:false,map:bitmap(128,(c,n)=>{
  c.fillStyle='#f4f4f0';c.fillRect(0,0,n,n)
  c.translate(n,0);c.rotate(pi/2)
  let x=10,seed=7;while(x<n-10){seed=(seed*16807)%2147483647;const w=1+seed%4;c.fillStyle='#151515';c.fillRect(x,7,w,n-14);x+=w+1+(seed>>3)%3}
 })})
}
const disc=new T.CircleGeometry(1,64),cube=new T.BoxGeometry(),rounds=new Map(),rims=new Map()
function add(p,geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m}
const pad=(p,mat,x,y,z,w,h,d,r)=>{const k=[w,h,d,r].join();if(!rounds.has(k))rounds.set(k,new RoundedBoxGeometry(w,h,d,2,r));return add(p,rounds.get(k),mat,x,y,z)}

// Types: green, red, amber, blue, clear (guarded illuminated push), pilot
// (a pilot light: bezel and a domed lens, colour from color), black (flush, not lit),
// dome (jumbo illuminated green mushroom), stop (twist-release E-stop), key
// (two-position keyed selector with the key in), tag (the same with a key tag),
// selector (two-position selector with the standard black knob),
// lock (red rotary lockout handle on a yellow base). x, y in the parent's
// units; scale is parent units per millimetre.
export function operator(parent,{type,x=0,y=0,scale=1,keyIn=true,pullRing=false,color='green'}){
 const m=materials()
 const base=new T.Group();base.position.set(x,y,0);base.scale.setScalar(scale);parent.add(base)
 const head=new T.Group();head.userData.keep=true;base.add(head)
 const lathe=(p,mat,...points)=>add(p,turned(points),mat)
 const cap=(p,mat,r,z)=>add(p,disc,mat,0,0,z,r,r,1)
 let lensFace=null,mats=null,depth=27,travel=-3
 if(type==='lock'){
  // Rotary lockout: yellow square base with a raised rim, round red knob with a
  // grip bar across it and a white index line; turns a quarter to lock out.
  pad(base,m.seal,0,0,.4,54,54,1,1)
  pad(base,m.yellow,0,0,3,53,53,6,3)
  pad(base,m.yellow,0,0,6.5,48,48,2,2)
  lathe(base,m.phenolic,[20,7],[20,8.5],[0,8.5])
  lathe(head,m.ruby,[23,8],[24,10],[24,18],[22.5,21],[0,21.5])
  pad(head,m.ruby,0,0,26,12,46,11,4.5)
  pad(head,m.ivory,0,12,31.6,2.4,9,.5,.3)
  return {type,base,head,sel:true,depth:32*scale}
 }
 // Every 30 mm operator: gasket, polished bezel and the knurled locking ring.
 lathe(base,m.seal,[19,0],[19,.9],[18.5,1.7],[14,1.8])
 lathe(base,m.nickel,[17.4,1.4],[18.8,2.3],[18.8,3.3],[18.2,4.1],[18,7.5],[18.7,8.1],[18.3,9.1],[16.8,10],[11,10])
 add(base,knurl(),m.nickel)
 if(type==='pilot'){
  // Pilot light: no plunger; a domed prismatic lens proud of the bezel.
  lathe(base,m.nickel,[16.2,9],[16.2,12.5],[15.2,13.6],[13.4,13.8])
  lathe(head,m.phenolic,[13.2,10],[13.2,14.5],[12.4,15.2])
  mats=m.lens[color];lensFace=cap(head,mats[0],12.2,15.4)
  // The lens's moulded dome over the prism face.
  M.pilotDome??=flat(null,{color:0xffffff,transparent:true,opacity:.16,depthWrite:false})
  lathe(head,M.pilotDome,[12.4,15],[12.2,17.5],[11,20.2],[8.6,22.2],[5,23.4],[0,23.8])
  return {type,base,head,lensFace,mats,sel:false,travel:0,depth:24*scale}
 }
 if(type==='green'||type==='red'||type==='amber'||type==='blue'||type==='clear'){
  const s=sleeve();add(base,s.geo,s.mat)
  lathe(base,m.satin,[17.4,9],[18.25,9.8],[18.25,10])
  lathe(base,m.nickel,[18.25,36.6],[18.23,36.9],[17.96,37.23],[17.57,37.3],[17.18,37],[17.15,36.6])
  cap(base,m.slot,17.2,10.1)
  lathe(head,m.phenolic,[14.4,8],[14.4,26],[14.1,27.3],[13.5,28],[12.2,28.45],[11.1,28.35],[10.8,27.8])
  mats=m.lens[type];lensFace=cap(head,mats[0],11.1,28);depth=37.3
 }else if(type==='black'){
  lathe(base,m.nickel,[16.2,9],[16.2,12],[15.4,13],[14.6,13])
  lathe(head,m.phenolic,[14.2,8],[14.2,17],[13.8,18.4],[12.6,19.2],[0,19.4])
  mats=m.flatBlack;lensFace=cap(head,mats[0],12.4,19.45);depth=19.5
 }else if(type==='dome'){
  // Jumbo mushroom: the neck slides in the collar; skirt and lens move together.
  lathe(base,m.phenolic,[13,9],[13,11],[12,11.6],[10,11.6])
  mats=m.dome
  lensFace=lathe(head,mats[0],[10.6,6],[10.6,17],[11.4,18.6],[13,19.8],[25,22.5],[27.6,24],[28.4,26],[28.4,32],[27.8,34],[26,35.4],[23,36.3],[20,36.7],[0,36.7])
  const glass=cap(head,m.domeGlass[0],20,36.8);lensFace.userData.glass=glass
  lathe(head,m.phenolic,[13.8,36.7],[13,37.2],[11.1,37.25],[10.9,37])
  lensFace.userData.pilot=cap(head,m.lens.green[0],11,37.1)
  depth=37.25;travel=-5
 }else if(type==='stop'&&pullRing){
  // Operator's desk: rolled silver pull ring with the red centre set into it.
  lathe(base,m.nickel,[16,9],[16,13],[15,14],[13,14])
  lathe(head,m.ruby,[12,5],[12.5,23],[15,26],[17,27],[17,29])
  lathe(head,m.nickel,[15,26],[18.3,27],[19.4,28],[19.4,34],[18.8,35.2],[18,35.8],[12,35.8],[11,35],[10.6,34],[10.6,32])
  cap(head,m.lens.red[0],10.7,32.1);depth=36;travel=-8
 }else if(type==='stop'){
  lathe(base,m.nickel,[16,9],[16,13],[15,14],[13,14])
  // Chrome protective collar: the red head sits down inside it.
  lathe(base,m.nickel,[24.5,9],[25.6,10],[25.6,38.4],[25,39.4],[24,39.6],[23.4,39],[23.4,11],[22,10])
  lathe(head,m.ruby,[11.5,5],[12,17],[13.5,21],[21.6,24],[22.5,25],[22.5,33.5],[22.2,35],[21.5,36],[20.7,36.5],[19.9,36.6])
  cap(head,m.lettering,20.2,36.65);depth=36.65;travel=-8
 }else if(type==='selector'){
  // Standard knob selector: a black skirted knob with a raised grip bar and
  // a white index line at its top end.
  lathe(base,m.nickel,[16.2,9],[16,12],[14.8,13],[13.6,13])
  lathe(head,m.phenolic,[13.4,9],[13.4,15.5],[12.6,16.6],[0,16.8])
  pad(head,m.phenolic,0,0,21,9.5,29,11,3)
  pad(head,m.ivory,0,9.5,26.6,1.8,8.5,.5,.2)
  return {type,base,head,sel:true,depth:27*scale}
 }else{
  // Keyed selector: nickel cylinder, the key in its slot and, for the park key, a tag.
  lathe(base,m.satin,[15.8,9],[15.6,12],[13.3,14],[12.6,15],[12.6,21],[11.6,23],[10,23.5],[9,23.5])
  lathe(head,m.nickel,[9.4,23],[9.1,24],[8.6,24.5],[0,24.5])
  add(head,cube,m.slot,0,0,24.65,2.6,14,.35)
  pad(base,m.ivory,0,22.5,10.6,2.4,6,.6,.3)
  if(keyIn){
   add(head,cube,m.nickel,0,0,27.5,1.6,9,6)
   pad(head,m.nickel,0,0,34,2.4,22,11,1.1)
   add(head,new T.CylinderGeometry(3,3,2.6,20).rotateZ(pi/2),m.slot,0,4,36)
   pad(head,m.phenolic,0,0,34,2.8,9,6,1)
  }
  if(type==='tag'){
   // Split ring through the key bow, a second key and a white barcode tag.
   const r=add(head,new T.TorusGeometry(8,.8,6,28),m.nickel,0,0,44);r.rotation.y=1.08
   const hang=new T.Group();hang.position.set(0,-5,44);hang.rotation.order='ZXY';hang.rotation.x=.51;head.add(hang)
   const spare=new T.Group();spare.position.set(1.5,-2,0);spare.rotation.z=.35;hang.add(spare)
   pad(spare,m.nickel,0,-8,0,2,16,9,1);add(spare,cube,m.nickel,0,-22,0,1.6,14,5)
   const tag=new T.Group();tag.position.set(-1.2,-2,0);hang.add(tag)
   pad(tag,m.tagWhite,0,-30,0,21,52,1.8,2)
   const code=new T.Mesh(new T.PlaneGeometry(14,30),barcode());code.position.set(0,-34,.95);tag.add(code)
   const back=code.clone();back.position.z=-.95;back.rotation.y=pi;tag.add(back)
   add(tag,disc,m.slot,0,-7,.95,2.2,2.2,1)
   head.userData.tag=hang
  }
  return {type,base,head,sel:true,depth:44*scale}
 }
 const r=type==='stop'?23:type==='dome'?29:19
 if(!rims.has(r))rims.set(r,new T.TorusGeometry(r,.52,6,48))
 return {type,base,head,lensFace,mats,sel:false,travel,depth:depth*scale}
}
// Light or darken a lens; press or release a plunger; turn a selector (radians,
// negative to the right).
export function setLamp(op,on){
 if(!op.lensFace)return
 op.lensFace.material=op.mats[on?1:0]
 const glass=op.lensFace.userData.glass
 if(glass){
  glass.material=materials().domeGlass[on?1:0]
  op.lensFace.userData.pilot.material=materials().lens.green[on?1:0]
 }
}
export function setPressed(op,down,mix=1){if(!op.sel)op.head.position.z+=((down?op.travel:0)-op.head.position.z)*mix}
export function setTurn(op,angle,mix=1){
 op.head.rotation.z+=(angle-op.head.rotation.z)*mix
 const tag=op.head.userData.tag
 if(tag)tag.rotation.z=.54-op.head.rotation.z
}
