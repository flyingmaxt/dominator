// StratosFear Screamer console. The centres are in desk coordinates. Hardware
// profiles below are in part millimetres, scaled to the photographed plate pitch.
// Rockwell 800-TD009, pp. 63–67. Guard openings and lens detail from the close-up.
import * as T from 'three'
const pi=Math.PI,tau=2*pi,scale=2.18,plateScale=2.45
export const controls=[
 ['mode',-486,181,'Ride select · Run / Maintenance'],
 ['mreset',-486,18,'Maintenance reset'],
 ['reset',-490,-179,'Operator fault reset / Stop reset'],
 ['power',-245,-179,'Power'],
 ['program',0,-179,'System mode · Manual / Auto'],
 ['return',245,-179,'Operator down'],
 ['stop',490,-179,'Emergency stop'],
 ['bars',-490,-340,'Restraints · Release / Lock'],
 ['weigh',-245,-340,'Weigh'],
 ['fill',0,-340,'Fill'],
 ['boost',245,-340,'Boost · Hold to launch'],
 ['lamp',490,-340,'Lamp test']
]
export function bounds(key){
 const short=key==='lamp',bare=key==='mreset'
 return {w:45.2*plateScale,h:(short?31:46.4)*plateScale,dy:short?-4:bare?0:5.8*plateScale}
}
function bitmap(n,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 draw(canvas.getContext('2d'),n)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
const flat=(map,props={})=>new T.MeshBasicMaterial({map,toneMapped:false,...props})
function gradient(g,colors){
 for(const [t,color] of colors)g.addColorStop(t,color)
 return g
}
// Broad window, dark cabinet and rolled highlights in brushed metal. A matcap
// keeps these reflections legible inside the booth, even on the smaller view.
function finish(stops,contrast=1){
 const matcap=bitmap(512,(c,n)=>{
  c.fillStyle=gradient(c.createLinearGradient(12,15,498,65),stops)
  c.fillRect(0,0,n,n)
  c.globalAlpha=contrast
  c.fillStyle=gradient(c.createLinearGradient(0,0,0,n),[
   [0,'#14181aad'],[.14,'#f8fbffd0'],[.33,'#ffffff56'],[.49,'#ffffff00'],
   [.55,'#423c3b1f'],[.73,'#18171beb'],[.86,'#dfe2e699'],[1,'#4c505200']])
  c.fillRect(0,0,n,n)
 })
 return new T.MeshMatcapMaterial({matcap,toneMapped:false})
}
const nickel=finish([[0,'#77797c'],[.1,'#eff0f2'],[.18,'#858588'],[.26,'#444348'],[.31,'#f8faff'],[.52,'#d8d7d3'],[.67,'#858685'],[.79,'#eeeff0'],[.96,'#fafafa'],[1,'#565252']])
const satin=finish([[0,'#afb3b7'],[.15,'#f6f4f5'],[.32,'#a9aaad'],[.57,'#eceaeb'],[.76,'#dad9dc'],[.92,'#fff'],[1,'#747174']],.82)
const phenolic=finish([[0,'#16171c'],[.24,'#252731'],[.31,'#0b0a0e'],[.7,'#151619'],[.83,'#44444a'],[1,'#101216']],.26)
const seal=flat(null,{color:0x18171a}),slot=flat(null,{color:0x070709})
const ruby=finish([[0,'#56000c'],[.25,'#c31423'],[.4,'#8a0010'],[.76,'#c52127'],[1,'#86040e']],.38)
const ivory=finish([[0,'#bdbcb1'],[.21,'#f5f4ed'],[.6,'#e5e2d9'],[.83,'#fff'],[1,'#e7e4d9']],.64)
const amber=finish([[0,'#793000'],[.27,'#ffac21'],[.55,'#b64600'],[.8,'#ff9709'],[1,'#943500']],.47)
const brightAmber=finish([[0,'#ee5100'],[.27,'#fff45a'],[.55,'#ffd729'],[.8,'#ffaf14'],[1,'#ff6800']],.25)
const profiles=new Map()
function turned(points){
 const key=points.join()
 if(!profiles.has(key))profiles.set(key,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),72).rotateX(pi/2))
 return profiles.get(key)
}
// Form the pierced sleeve as rolled sheet. The cut surfaces have thickness,
// and the dark counterbore and metal rim stay fixed as the plunger travels.
function sleeve(){
 const radius=17.15,w=tau*radius/6,section=new T.Shape()
 // Twelve steps per sector align the two edges with the 72-sided rims.
 section.moveTo(0,10)
 for(let i=1;i<=12;i++)section.lineTo(i*w/12,10)
 for(let i=12;i>=0;i--)section.lineTo(i*w/12,36.6)
 section.closePath()
 const hole=new T.Path()
 hole.absarc(w/2,24.3,4.95,0,tau,true);section.holes.push(hole)
 const g=new T.ExtrudeGeometry(section,{depth:1.1,curveSegments:24,bevelEnabled:false})
 const p=g.attributes.position,n=g.attributes.normal,positions=[],normals=[],colors=[]
 for(let j=0;j<6;j++)for(let i=0;i<p.count;i++){
  const a=p.getX(i)/radius+j*pi/3,r=radius+p.getZ(i),s=Math.sin(a),c=Math.cos(a)
  // Adjacent sectors share the two straight sides. Omit the internal faces.
  if(Math.abs(n.getX(i))>.99999&&(p.getX(i)<.001||p.getX(i)>w-.001))continue
  positions.push(r*s,-r*c,p.getY(i))
  normals.push(n.getX(i)*c+n.getZ(i)*s,n.getX(i)*s-n.getZ(i)*c,n.getY(i))
  const v=n.getZ(i)<-.9?.026:n.getZ(i)>.9?1:.32
  colors.push(v,v,v)
 }
 const geo=new T.BufferGeometry()
 for(const [k,a] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(k,new T.Float32BufferAttribute(a,3))
 return geo
}
const shroud=sleeve(),aluminium=satin.clone();aluminium.vertexColors=true
function knurl(){
 const pts=[]
 const at=(t,h)=>{const a=t*tau/240,r=t%2?18.6:18.17;return [r*Math.sin(a),-r*Math.cos(a),h]}
 for(let t=0;t<240;t++){
  pts.push(...at(t,4),...at(t+1,4),...at(t,7.7),...at(t,7.7),...at(t+1,4),...at(t+1,7.7))
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals()
 return g
}
const teeth=knurl()
function optics(dark,tint,light){
 return [false,true].map(on=>flat(bitmap(256,c=>{
  c.translate(128,128)
  const g=c.createRadialGradient(0,0,0,0,0,128)
  c.fillStyle=gradient(g,[[0,on?'#fff6cb':tint],[.38,on?light:dark],[.8,on?light:tint],[1,dark]])
  c.fillRect(-128,-128,256,256)
  // Moulded circular prisms, lit from the window above the desk.
  for(const r of [10,27,44,61,78,95,112,124]){
   c.beginPath();c.arc(0,0,r,0,tau)
   c.strokeStyle=on?'#18060047':'#00000099';c.lineWidth=8;c.stroke()
   c.strokeStyle=gradient(c.createLinearGradient(-r*.35,-r,r*.35,r),[[0,'#ffffff64'],[.45,'#ffffff06'],[.71,'#ffffff10'],[1,'#fffee55a']])
   c.lineWidth=3.6;c.stroke()
  }
 })))
}
const green=optics('#04130f','#00442d','#47ff62'),gold=optics('#3d1503','#b64a03','#ffb411'),red=optics('#31040b','#8e1021','#ff2d15')
const amberGlass=flat(bitmap(256,c=>{
 c.fillStyle=gradient(c.createRadialGradient(128,141,0,128,128,128),[[0,'#eb69008c'],[.53,'#7934007a'],[.8,'#a6380082'],[.93,'#ffc55362'],[1,'#8d230044']])
 c.fillRect(0,0,256,256)
 for(let i=0;i<56;i++){
  c.save();c.translate(128,128);c.rotate(i*tau/56);c.fillStyle='#ffecaf42';c.fillRect(0,88,2,29);c.restore()
 }
}),{transparent:true,depthWrite:false})
const lettering=flat(bitmap(512,c=>{
 c.translate(256,256)
 c.fillStyle=gradient(c.createRadialGradient(-38,-32,4,0,0,256),[[0,'#a41a2b'],[.47,'#740817'],[.54,'#5a000d'],[.6,'#ae0f21'],[.97,'#ba1c29'],[1,'#720512']])
 c.fillRect(-256,-256,512,512)
 c.font='bold 48px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe1d6'
 for(const [word,y,step] of [['EMERGENCY',-193,.237],['STOP',194,-.28]]){
  for(let i=0;i<word.length;i++){
   c.save();c.rotate(step*(i-(word.length-1)/2));c.fillText(word[i],0,y);c.restore()
  }
 }
}))
const disc=new T.CircleGeometry(1,64)
const rims=new Map()
export function mount(h,frame,dynamic,key,x,y){
 const {mesh,group,box,pad}=h
 const base=group(frame,x,y,key==='mreset'?0:3);base.scale.setScalar(scale)
 const head=group(base,0,0,0);dynamic.push(head)
 const lathe=(p,mat,...points)=>mesh(p,turned(points),mat,0,0,0)
 const cap=(p,mat,r,z)=>mesh(p,disc,mat,0,0,z,r,r,1)
 const sel=['power','mode','mreset','bars','program'].includes(key)
 const guarded=['weigh','fill','boost'].includes(key)
 let lensFace,materials,depth
 lathe(base,seal,[19,0],[19,.9],[18.5,1.7],[14,1.8])
 lathe(base,nickel,[17.4,1.4],[18.8,2.3],[18.8,3.3],[18.2,4.1],[18,7.5],[18.7,8.1],[18.3,9.1],[16.8,10],[11,10])
 mesh(base,teeth,nickel,0,0,0)
 if(guarded){
  mesh(base,shroud,aluminium,0,0,0)
  lathe(base,satin,[17.4,9],[18.25,9.8],[18.25,10])
  lathe(base,nickel,[18.25,36.6],[18.23,36.9],[17.96,37.23],[17.57,37.3],[17.18,37],[17.15,36.6])
  cap(base,slot,17.2,10.1)
  lathe(head,phenolic,[14.4,8],[14.4,26],[14.1,27.3],[13.5,28],[12.2,28.45],[11.1,28.35],[10.8,27.8])
  materials=key==='fill'?gold:green
  lensFace=cap(head,materials[0],11.1,28);depth=37.3
 }else if(key==='stop'){
  lathe(head,ruby,[11.5,5],[12,17],[13.5,21],[21.6,24],[22.5,25],[22.5,33.5],[22.2,35],[21.5,36],[20.7,36.5],[19.9,36.6])
  cap(head,lettering,20.2,36.65);depth=36.65
 }else if(key==='bars'||key==='program'){
  // Both selectors have the same two-position lever. The short end carries
  // the index, pointing up at the legend before the head is rotated.
  lathe(head,phenolic,[15,9],[15,15],[14,17],[12,18],[0,18])
  pad(head,phenolic,0,-4,22,11,38,14,4)
  pad(head,phenolic,0,-10,27,9,28,9,3).rotation.x=-.2
  pad(head,ivory,0,8.6,29.1,2.7,10,.65,.3);depth=32
 }else if(sel){
  lathe(base,satin,[15.8,9],[15.6,12],[13.3,14],[12.6,15],[12.6,21],[11.6,23],[10,23.5],[9,23.5])
  lathe(head,nickel,[9.4,23],[9.1,24],[8.6,24.5],[0,24.5])
  box(head,slot,0,0,24.65,2.6,14,.35);box(head,slot,1.7,2,24.66,1.3,5,.35)
  depth=24.8
 }else if(key==='reset'){
  lathe(head,phenolic,[14.9,8],[14.9,18],[14.4,19],[13.6,20],[11.7,20],[11.3,19])
  materials=red;lensFace=cap(head,red[0],11.6,19.6);depth=20
 }else if(key==='return'){
  // Spring-return illuminated mushroom. The narrow neck slides inside the
  // fixed collar and the flared skirt and lens move together.
  lathe(base,phenolic,[13,9],[13,11],[12,11.6],[10,11.6])
  materials=[amber,brightAmber]
  lensFace=lathe(head,amber,[10.6,6],[10.6,17],[11,18.5],[12,19.5],
   [19.6,22],[21.1,23.2],[21.7,24.6],[21.7,29.5],[21.3,31.2],
   [20.2,32.5],[18.4,33.4],[16.6,33.8],[0,33.8])
  cap(head,amberGlass,16.6,33.9);depth=33.9
 }else{
  materials=[ivory,flat(null,{color:0xffffff})]
  lensFace=lathe(head,ivory,[14.7,7],[15.8,12],[15.8,21],[15.2,24],[13.3,26],[10,27],[0,27.45])
  depth=27.45
 }
 const r=key==='stop'?23:key==='return'?22:19
 if(!rims.has(r))rims.set(r,new T.TorusGeometry(r,.52,6,48))
 const hover=mesh(head,rims.get(r),ivory,0,0,depth+.4);hover.visible=false
 return {key,head,sel,lensFace,materials,hover,depth:depth*scale+3}
}
