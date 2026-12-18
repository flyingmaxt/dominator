import {terminal,screenKey,width as lcdWidth,height as lcdHeight} from './terminal.js'
import {entryLocked} from './faults.js'
import {inhibit} from './console.js'
import * as T from 'three'

const pi=Math.PI
const unit=x=>Math.max(0,Math.min(x,1))
const tip={program:'System mode · AUTO / MANUAL · M',power:'Control power key · OFF / ON',mode:'Maintenance key · RUN / MAINT',vent:'Tank vent valve · CLOSE / OPEN',mdown:'Maintenance down (keyed)',mreset:'Maintenance fault reset (keyed)',stop:'Emergency stop',reset:'Reset stop',return:'Operator down',fill:'Fill',weigh:'Weigh',boost:'Hold to launch',bars:'Restraints · Release / Lock',lights:'Work lights · OFF / ON',lamp:'Lamp test',fault:'Fault reset'}
function paper(w,h,fn){
 const el=document.createElement('canvas');el.width=w;el.height=h
 const c=el.getContext('2d');fn?.(c,w,h)
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return {c,map}
}
function text(c,str,x,y,size,color='#18202b',weight='bold',width=700,font='Arial'){
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+size+'px '+font
 c.fillText(str,x,y,width)
}
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=fill;c.fill()}
function gradient(g,colors){colors.forEach(([t,col])=>g.addColorStop(t,col));return g}
const enamel=(color,roughness=.4)=>new T.MeshStandardMaterial({color,roughness})
const basic=(map,opts={})=>new T.MeshBasicMaterial({map,...opts})
// Glossy hardware uses a procedurally lit reflection map. Curved lips, rims and
// screw heads pick up the bright strips as the eye moves around the cabinet.
function reflection(){
 const {map}=paper(512,512,(c,w,h)=>{
  const g=gradient(c.createLinearGradient(50,0,410,h),[[0,'#344250'],[.14,'#f8fbff'],[.22,'#728398'],[.29,'#121a1f'],[.35,'#bbc6cf'],[.49,'white'],[.56,'#636b77'],[.64,'#262b31'],[.71,'#8b9498'],[.8,'#d1d4ce'],[1,'#2b343c']])
  c.fillStyle=g;c.fillRect(0,0,w,h)
  const b=c.createConicGradient(.21,256,256)
  for(let i=0;i<32;i++)b.addColorStop(i/32,['#ffffffbf','#30303555','#0a101a91','#808a9211','#e8eaf199','#0c1419aa','#b2bec433','#ffffffbb'][i%8])
  c.fillStyle=b;c.fillRect(0,0,w,h)
  c.fillStyle='#ffffffce';for(let i=0;i<3;i++)c.fillRect(140+80*i,51,73,53)
 })
 return new T.MeshMatcapMaterial({matcap:map})
}
const chrome=reflection(),rubber=enamel(0x10161c,.61),black=enamel(0x1b2025,.29),grey=enamel(0x606b75),porcelain=enamel(0xe8ecec)
const cylinder=new T.CylinderGeometry(1,1,1,48).rotateX(pi/2)
const pin=new T.SphereGeometry(1,24,14)
const shadow=basic(paper(256,256,c=>{
 const g=gradient(c.createRadialGradient(128,128,0,128,128,128),[[0,'#060b11eb'],[.52,'#060b11d0'],[.68,'#060b1155'],[1,'#060b1100']])
 c.fillStyle=g;c.fillRect(0,0,256,256)
}).map,{transparent:true,depthWrite:false})
const ringCache=new Map()
function ring(r,t){
 const key=r+'-'+t
 if(!ringCache.has(key))ringCache.set(key,new T.TorusGeometry(r,t,10,56))
 return ringCache.get(key)
}
// Position and label data are shared by both views of the same cabinet.
// StratosFear reference, with additional game service controls at upper left.
// Keep the touch surface aligned with the physical 115 by 87 mm window.
export const lcdWindow={w:348,h:263,y:205}
export const controls=[
 ['mode',-548,355,'MAINT KEY','lock'],['mreset',-412,355,'KEY RESET','lock'],
 ['mdown',-548,216,'MAINT DOWN','lock'],['vent',-412,216,'VENT','guard'],
 ['lights',-548,72,'WORK LIGHTS','selector'],['fault',-412,72,'FAULT RESET','red'],
 ['reset',-490,-127,'STOP RESET','red'],['power',-245,-127,'POWER','selector'],
 ['program',0,-127,'SYSTEM MODE','selector'],['return',245,-127,'OPERATOR DOWN','amber'],['stop',490,-127,'EMERGENCY STOP','red'],
 ['bars',-490,-344,'RESTRAINTS','selector'],['weigh',-245,-344,'WEIGH','green'],['fill',0,-344,'FILL','amber'],
 ['boost',245,-344,'LAUNCH','green'],['lamp',490,-344,'LAMP TEST','white']
]
const scaleColors={
 white:['#4a5663','#d0d9df','#fcffff','#ffffff'],green:['#043a25','#108044','#43ff7a','#d2ffae'],
 blue:['#09315d','#1f6596','#5ccaff','#b7edff'],amber:['#6a3409','#d89219','#ffb514','#fff2a2'],
 black:['#0e1418','#38404a','#58616c','#60696b'],red:['#520c16','#be1e28','#ed3b32','#ff6043']
}
function lens(color,lit){
 let [rim,mid,light,hot]=scaleColors[color]
 const {map}=paper(256,256,c=>{
  const g=gradient(c.createRadialGradient(121,111,5,128,128,129),[[0,lit?hot:mid],[.58,lit?light:mid],[.87,lit?light:rim],[1,rim]])
  circle(c,128,128,128,g)
  if(!['red','black'].includes(color)){
   c.lineWidth=1.6
   for(let i=2;i<116;i+=4){c.strokeStyle='#eef6fd29';c.beginPath();c.arc(128,128,i,0,pi*2);c.stroke()}
   for(let j=0;j<110;j++){
    c.strokeStyle='#09131f1c';c.beginPath();const a=j*pi/55;c.moveTo(128+Math.sin(a)*35,128+Math.cos(a)*35);c.lineTo(128+Math.sin(a)*114,128+Math.cos(a)*114);c.stroke()
   }
  }
  c.fillStyle=gradient(c.createLinearGradient(0,0,19,159),[[0,'#ffffff99'],[1,'#ffffff00']])
  c.beginPath();c.ellipse(121,74,98,56,-.22,0,pi*2);c.fill()
  c.fillStyle='#fffc';c.beginPath();c.ellipse(88,39,36,6,-.42,0,pi*2);c.fill()
 })
 return basic(map)
}
const lensMats=Object.fromEntries(Object.keys(scaleColors).map(k=>[k,[lens(k,false),lens(k,true)]]))
const dial=basic(paper(512,512,c=>{
 circle(c,256,256,256,gradient(c.createRadialGradient(256,280,122,256,256,253),[[0,'#f5f4e9'],[.77,'#eceadd'],[1,'#888984']]))
 // 0 to 400 PSI: minor ticks every 10, major every 50, red above 360.
 for(let i=0;i<=40;i++){
  const a=(i/40-.5)*1.5*pi
  c.save();c.translate(256,256);c.rotate(a)
  c.fillStyle=i>=36?'#bc2520':'#20242b';c.fillRect(-2,-218,i%5?3:6,i%5?19:33);c.restore()
  if(i%10===0)text(c,String(i*10),256+Math.sin(a)*148,256-Math.cos(a)*148,40)
 }
 text(c,'PSI',256,338,40);text(c,'S&S  0-400',256,389,19)
}).map)
const clearCover=new T.MeshStandardMaterial({color:0xe2f1f4,transparent:true,opacity:.34,roughness:.08,metalness:0,depthWrite:false})
const glass=basic(paper(256,256,c=>{
 c.fillStyle=gradient(c.createLinearGradient(0,0,114,215),[[0,'#fff9'],[.44,'#fff3'],[.45,'#fff0'],[.78,'#ffffff00'],[1,'#ffffff66']])
 c.fillRect(0,0,256,256)
}).map,{transparent:true,depthWrite:false})
function surface(drop){
 const {map}=paper(2500,1840,(c,w,h)=>{
  c.scale(2,2);c.translate(625,460)
  c.fillStyle=gradient(c.createLinearGradient(-315,-460,372,457),[[0,'#e2e4e3'],[.52,'#b9bfc1'],[1,'#9ca5aa']])
  c.fillRect(-625,-460,1250,920)
  const label=(str,x,y,w,size=22)=>text(c,str,x,y,size,'#11191f','bold',w,'Arial Narrow,Arial')
  function plate(x,y,w,h,clr='#f2f3f1'){
   c.fillStyle='#495057';c.fillRect(x-w/2-1,y-h/2+2,w+3,h+2)
   c.fillStyle=clr;c.fillRect(x-w/2,y-h/2,w,h)
  }
  for(const [k,x,y,str] of controls){
   const small=y>0
   plate(x,-y,small?121:197,small?127:179,k==='stop'?'#dc443e':'#f4f4ef')
   label(str,x,-y-(small?48:70),small?112:184,small?16:22)
   const marks={power:'OFF        ON',program:'MAN      AUTO',bars:'RELEASE    LOCK',lights:'OFF       ON',mode:'RUN   MAINT',vent:'SHUT    OPEN'}[k]
   if(marks)label(marks,x,-y+(small?50:71),small?111:183,small?15:20)
  }
  for(const [y,name] of [[-417,'SUPPLY TANK'],[-196,drop?'TURBO TANK':'SHOT TANK']]){
   plate(475,y,199,32);label(name,475,y,175,20)
  }
  label('DOMINATOR     /     T'+(drop?2:1)+'    ·    '+(drop?'TURBO DROP':'SPACE SHOT'),0,232,410,19)
  for(let i=0;i<58000;i++){
   c.fillStyle=i%2?'#37445416':'#ffffff4a'
   c.fillRect(Math.random()*1250-625,Math.random()*920-460,.55+Math.random()*1.4,.7)
  }
  c.lineWidth=13;c.strokeStyle='#787975';c.strokeRect(-620,-455,1240,910)
  c.lineWidth=2;c.strokeStyle='#ffffffce';c.strokeRect(-612,-447,1224,894)
 })
 return basic(map)
}
// One Allen-Bradley 800T style 30 mm operator: rubber boot, hex locknut, knurled ring
// and its head. Kinds: selector, lock (keyed), key (brass key), push, stop (red
// mushroom E-stop), mushroom (Operator Down) and pilot (lamp only). Units are mm.
const hex=new T.CylinderGeometry(1,1,1,6).rotateX(pi/2)
const alloy=enamel(0x899095,.44),brass=enamel(0xae864e,.29)
export function operator800T(h,frame,{x,y,size=1,kind,color='white',dynamic=[]}){
 const {group,mesh,pad,box,face}=h
 const disk=(p,mat,x,y,z,r,hh)=>mesh(p,cylinder,mat,x,y,z,r,r,hh)
 const rim=(p,mat,x,y,z,r,t)=>mesh(p,ring(r,t),mat,x,y,z)
 const sel=kind==='selector'||kind==='lock'||kind==='key',stop=kind==='stop'
 const base=group(frame,x,y,1);base.scale.setScalar(size)
 disk(base,rubber,0,0,3,54,6)
 mesh(base,hex,chrome,0,0,8,57,57,9)
 disk(base,chrome,0,0,15,51,15)
 for(let z of [11,15,19])rim(base,chrome,0,0,z,50,1.4)
 for(let j=0;j<48;j++){
  const a=j*pi/24
  box(base,alloy,51*Math.sin(a),51*Math.cos(a),16,1.8,1.3,11).rotation.z=-a
 }
 rim(base,chrome,0,0,22,45,6)
 disk(base,rubber,0,0,24,40,6)
 rim(base,black,0,0,26,38,2.8)
 const head=group(frame,x,y,0);head.scale.setScalar(size);dynamic.push(head)
 let lensFace=null,halo=null
 if(sel){
  disk(head,black,0,0,33,38,17);rim(head,grey,0,0,42,33,2)
  if(kind==='lock'){
   disk(head,chrome,0,0,42,39,44)
   rim(head,chrome,0,0,63,36,3)
   disk(head,alloy,0,0,65,31,3)
   pad(head,rubber,0,0,67,8,34,3,1)
  }else if(kind==='key'){
   disk(head,chrome,0,0,36,39,36);rim(head,chrome,0,0,54,33,5)
   disk(head,alloy,0,0,55,27,4);disk(head,brass,0,0,58,21,3)
   pad(head,rubber,0,0,60,8,32,3,1)
   box(head,brass,0,0,68,5,21,18)
   pad(head,brass,0,0,84,7,40,20,3)
   pad(head,brass,0,0,88,12,50,24,5)
   rim(head,chrome,0,-25,96,19,2.8).rotation.y=1.15
   box(head,porcelain,0,31,59,6,10,2)
  }else{
   pad(head,black,0,0,54,36,76,40,6)
   pad(head,rubber,0,0,72,32,76,11,4)
   box(head,porcelain,0,24,78,6,25,2)
   for(let i=0;i<4;i++)box(head,black,0,-25+i*7,78,28,2,2)
  }
 }else{
  const mushroom=kind==='mushroom',pilot=kind==='pilot'
  const radius=stop?29:mushroom?55:35,z=stop?78:mushroom?77:pilot?47:52
  if(stop){
   disk(head,rubber,0,0,38,37,41)
   disk(head,enamel(0xd91620),0,0,64,63,23)
   rim(head,enamel(0x9a1014),0,0,72,52,10)
   disk(head,alloy,0,0,75,48,5)
   rim(head,chrome,0,0,78,29,3)
  }else if(mushroom){
   disk(head,chrome,0,0,46,35,37)
   disk(head,enamel(0xbf5506),0,0,68,56,17)
   rim(head,enamel(0xf99017),0,0,74,53,5)
  }else if(pilot){
   // Pilot light: a fixed lens in a chrome cap, no plunger and no finger guard.
   disk(base,chrome,0,0,33,38,20);rim(base,chrome,0,0,43,37,3)
  }else{
   disk(head,enamel(parseInt(scaleColors[color][0].slice(1),16)),0,0,37,35,30)
   rim(head,chrome,0,0,48,36,2)
  }
  if(!mushroom&&!pilot){
   // Pierced cylindrical finger guard with a rolled rim.
   const rad=stop?59:47,h=stop?55:74
   for(let j=0;j<10;j++){
    const a=j*pi/5
    const panel=new T.CylinderGeometry(rad,rad,h-29,6,1,true,a,.39).rotateX(pi/2)
    mesh(base,panel,chrome,0,0,(29+h)/2)
   }
   rim(base,chrome,0,0,h,rad,3.4)
   rim(base,chrome,0,0,28,rad,3)
  }
  // Planar lens artwork sits on the top of a raised, spring-loaded plunger.
  const front=new T.CircleGeometry(radius-(stop?4:0),64)
  lensFace=mesh(head,front,lensMats[color][0],0,0,z+1)
  if(!stop){
   const glow=basic(shadow.map,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:scaleColors[color][2]})
   halo=face(head,glow,0,0,z+2.4,141,141);halo.castShadow=false
  }
 }
 return {base,head,lensFace,halo,sel}
}
// The load attendant's pedestal: GATE LOCK pilot light, MAGNET selector and an
// illuminated ALL CLEAR pushbutton, built from the same 800T operators as the booth.
// The plate face sits 87.5 mm in front of the panel origin; units here are mm.
export function attendantPanel(h,panel){
 const frame=h.group(panel,0,0,.0875);frame.scale.setScalar(.001)
 const dynamic=[]
 const magnet=operator800T(h,frame,{x:-103,y:-38,size:.86,kind:'selector',dynamic})
 const clear=operator800T(h,frame,{x:103,y:-38,size:.86,kind:'push',color:'green',dynamic})
 const lamp=operator800T(h,frame,{x:-124,y:140,size:.62,kind:'pilot',color:'amber',dynamic})
 let wasClear=false,pressedAt=-9,last=-1
 return {update(s){
  const first=last<0||s.time<last,dt=Math.max(0,Math.min(.1,s.time-last));last=s.time
  const mix=first?1:1-Math.exp(-dt*22)
  magnet.head.rotation.z+=((s.magnet?-.62:.62)-magnet.head.rotation.z)*mix
  const locked=entryLocked(s)
  lamp.lensFace.material=lensMats.amber[locked?1:0];lamp.halo.material.opacity=locked?.34:0
  if(s.crewClear&&!wasClear)pressedAt=s.time
  wasClear=s.crewClear
  const lit=s.crewClear&&!s.done||s.task==='signal'&&s.time%1.2<.6
  clear.lensFace.material=lensMats.green[lit?1:0];clear.halo.material.opacity=lit?.34:0
  const down=s.time-pressedAt<.16&&s.time>=pressedAt
  clear.head.position.z+=((down?-7:0)-clear.head.position.z)*Math.min(1,2*mix)
 }}
}
export function createDesk(booth,drop,helpers){
 const {group,box,pad,mesh,face,batch,cyl,rod,ball}=helpers
 const root=group(booth,1.17,0,.59);root.rotation.y=.185
 // The angled face is modeled in millimeters, with positive Z towards the player.
 // Swivel-mounted screen on the right side of the counter.
 const bracket=group(root,.865,1.58,-.116);bracket.rotation.y=-.716
 bracket.rotation.x=-.092
 rod(root,grey,.025,[.64,.72,-.20],[.88,.73,-.20])
 rod(root,black,.022,[.877,.73,-.2],[.877,1.58,-.2])
 rod(root,grey,.015,[.877,1.54,-.2],[.865,1.58,-.116])
 pad(bracket,black,0,0,0,.452,.328,.049,.014)
 pad(bracket,rubber,0,.012,.018,.434,.284,.024,.009)
 const monitor=face(bracket,new T.MeshBasicMaterial({color:0xffffff}),0,.012,.031,.416,.260)
 const osd=paper(740,68)
 const dataLabel=face(bracket,basic(osd.map),0,-.14,.03,.412,.036)
 const glassScreen=face(bracket,glass,0,.012,.032,.416,.26)
 glassScreen.material=glass.clone();glassScreen.material.opacity=.26
 bracket.traverse(m=>{m.castShadow=m.receiveShadow=false})
 let meterStamp=''
 const frame=group(root,0,1.102,0);frame.rotation.x=-.82;frame.scale.setScalar(.000965)
 const disk=(p,mat,x,y,z,r,h)=>mesh(p,cylinder,mat,x,y,z,r,r,h)
 const rim=(p,mat,x,y,z,r,t)=>mesh(p,ring(r,t),mat,x,y,z)
 const cast=(x,y,size)=>{let o=face(frame,shadow,x+5,y-8,2,size,size);o.castShadow=o.receiveShadow=false}
 const targets=[],buttons=[],hands=[],dynamic=[]
 function target(key,x,y,z,w,h){
  const obj=face(frame,black,x,y,z,w,h);obj.visible=false;obj.userData.key=key
  targets.push(obj);dynamic.push(obj)
 }
 pad(root,grey,0,.378,-.084,1.32,.748,.605,.026)
 pad(root,black,0,.093,-.04,1.37,.164,.64,.022)
 for(let d of [-1,1]){
  box(root,black,d*.321,.424,.224,.617,.58,.021)
  box(root,grey,d*.321,.424,.236,.608,.57,.016)
  pad(root,black,d*.056,.58,.26,.038,.11,.035,.009)
  for(let i=0;i<7;i++)box(root,black,d*.321,.196+i*.019,.247,.31,.009,.005)
 }
 const panelWhite=enamel(0xc9d0d6,.58)
 pad(frame,panelWhite,0,0,-103,1278,949,183,15)
 pad(frame,black,0,0,-16,1267,935,17,6)
 pad(frame,chrome,0,0,-7,1262,931,10,5)
 face(frame,surface(drop),0,0,.1,1250,920)
 for(let x of [-599,599])for(let y of [-436,436]){
  disk(frame,alloy,x,y,2,9,3);mesh(frame,pin,chrome,x,y,4,8,8,3)
  let p=group(frame,x,y,7);p.rotation.z=.1*x+.1*y
  for(let a of [0,pi/2])box(p,black,0,0,0,11,2,1).rotation.z=a
 }
 const displayFace=paper(lcdWidth,lcdHeight)
 displayFace.map.magFilter=T.NearestFilter
 const screen=basic(displayFace.map,{toneMapped:false})
 const bezelMat=enamel(0x272b30,.7)
 const {w:sw,h:sh,y:sy}=lcdWindow
 pad(frame,rubber,0,207,9,568,468,18,10)
 pad(frame,bezelMat,0,207,24,560,460,28,10)
 pad(frame,rubber,0,sy,38,sw+19,sh+19,8,3)
 pad(frame,black,0,sy,42,sw+9,sh+9,6,2)
 const title=paper(1024,72,c=>{
  c.fillStyle='#252a30';c.fillRect(0,0,1024,72)
  circle(c,39,36,27,'#3772a1')
  text(c,'AB',39,36,26,'white','bold italic',42)
  text(c,'Allen-Bradley',214,36,37,'white','bold',259)
  text(c,'PanelView 600',876,36,34,'#e4e6e6','italic',255)
 })
 face(frame,basic(title.map),0,392,40,518,36)
 const lcd=face(frame,screen,0,sy,46,sw,sh);targets.push(lcd);dynamic.push(lcd)
 const screenGlare=face(frame,glass.clone(),0,sy,47,sw,sh)
 screenGlare.material.opacity=.095
 for(let j=0;j<2;j++){
  const y=83+j*221,x=475
  cast(x,y,245)
  disk(frame,rubber,x,y,4,96,7);disk(frame,chrome,x,y,9,94,11)
  rim(frame,chrome,x,y,15,86,8);disk(frame,black,x,y,14,81,3)
  mesh(frame,new T.CircleGeometry(79,64),dial,x,y,16)
  const needle=group(frame,x,y,18);hands.push(needle);dynamic.push(needle)
  box(needle,black,0,25,0,3,84,1.4);box(needle,black,0,-12,0,7,16,1.4)
  disk(frame,chrome,x,y,20,9,5);disk(frame,rubber,x,y,23,4,2)
  const cover=disk(frame,glass,x,y,24,79,1);cover.castShadow=false
 }
 for(const [key,x,y,label,type] of controls){
  const lock=type==='lock',sel=type==='selector'||lock||type==='guard',stop=key==='stop',size=y>0?.63:stop?.98:.94
  cast(x,y,stop?160:157*size)
  cast(x+13,y-13,stop?147:136*size)
  const kind=stop?'stop':key==='return'?'mushroom':key==='power'?'key':lock?'lock':sel?'selector':'push'
  const {base,head,lensFace,halo}=operator800T(helpers,frame,{x,y,size,kind,color:type,dynamic})
  // Hinged clear guard. Side cheeks carry a hinge pin along the top edge and the
  // cover swings up and back from it. The first press lifts it.
  let cover=null
  if(key==='vent'){
   for(let d of [-1,1]){
    pad(base,chrome,d*61,-4,50,8,112,96,3)
    disk(base,chrome,d*61,52,96,9,10).rotation.y=pi/2
   }
   rod(base,chrome,5,[-70,52,96],[70,52,96])
   cover=group(base,0,52,96);dynamic.push(cover)
   pad(cover,clearCover,0,-60,4,118,116,7,5)
   pad(cover,clearCover,0,-118,12,46,10,18,4)
   for(let d of [-1,1])pad(cover,clearCover,d*55,-60,-10,6,112,26,2)
   box(cover,chrome,0,-2,2,104,7,7)
  }
  const hover=mesh(head,ring(stop?60:51,2.4),new T.MeshBasicMaterial({color:0xd4e1e6}),0,0,stop?71:29)
  hover.visible=false
  buttons.push({key,type,head,lensFace,halo,hover,sel,cover})
  target(key,x,y,sel?53:stop?67:41,114,104)
  target(key,x,y+(y>0?48:70),4,y>0?117:180,26)
 }
 batch(frame,dynamic,false)
 // The cabinet occludes the wall but the hardware uses its own contact shadows.
 frame.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
 let last='',time=-1,current=null
 function update(s,both,hw){
  const restarting=current!==s||s.time<time;current=s
  const dt=Math.max(0,Math.min(.1,s.time-time));time=s.time
  const meters=String(Math.round(s.height/.3048)).padStart(3,'0')+' FT    '+String(Math.round(Math.abs(s.v)*2.23694)).padStart(2,'0')+' MPH'
  if(meterStamp!==meters+s.power){
   meterStamp=meters+s.power
   const c=osd.c
   c.fillStyle='#151a20';c.fillRect(0,0,740,68)
   if(s.power){
    circle(c,22,34,13,'#6bffc4')
    text(c,drop?'CAM 02':'CAM 01',134,36,47,'#fff','bold',184,'monospace')
    text(c,meters,502,36,50,'#ceedf4','bold',462,'monospace')
   }
  osd.map.needsUpdate=true
  }
  monitor.material.color.set(s.power&&hw?0xffffff:0x080909)
  const mix=1-Math.exp(-dt*22)

  for(let [i,n] of hands.entries()){
   const goal=(.5-(hw?.gauges?.[i]?.reading??[s.tank*.75,s.air*.85][i]))*pi*1.5
   n.rotation.z=goal
  }
  // Pushbutton lamps show the PLC permissive for that function. LAMP TEST lights all.
  const flash=s.time%1<.55,test=s.power&&s.time<(s.lampUntil||0)
  const lit={weigh:!inhibit(s,'weigh')&&s.phase!=='weighed',fill:s.sequence?s.phase==='charging':s.phase==='fillhold'?flash:!inhibit(s,'fill'),boost:s.sequence?flash&&s.ready:!!s.ready,return:s.slowDown||['abort','lower','settle'].includes(s.phase),
   reset:s.stop&&!inhibit(s,'reset')&&flash,fault:s.faults.length>0&&(s.faults.some(f=>!f.acked)?flash:true),lamp:false}
  const recent=k=>k===s.lastCommand&&s.time-s.commandTime<.35
  for(const b of buttons){
   const {key,type,head,lensFace,halo,hover,sel,cover}=b
   hover.visible=hw?.hover===key
   if(cover){
    const goal=s.cover?.[key]?-1.95:0
    cover.rotation.x+=(goal-cover.rotation.x)*Math.min(1,mix*.55)
   }
   if(sel){
    const dest={program:s.program==='auto'?-.7:.7,power:s.power?-.7:.7,mode:(s.modeKey||'run')==='maint'?-.7:.7,vent:s.ventOpen?-.7:.7,lights:s.lights?-.7:.7,
     mdown:recent('mdown')||s.phase==='jog'&&s.jogTarget===0?-.62:0,mreset:recent('mreset')?-.62:0}[key]??(s.bar>.5?-.69:.69)
    head.rotation.z+=(dest-head.rotation.z)*mix
   }else{
    if(restarting)b.release=0
    // A click on a shut guard lifts the guard; the button under it never moves.
    const guarded=b.cover&&!s.cover?.[key]
    if(!guarded&&hw?.held===key||key===s.lastCommand&&s.time-s.commandTime<.115)b.release=s.time+.105
    const down=key==='stop'?s.stopPressed:s.time<b.release||key==='boost'&&s.hold>0
    head.position.z+=((down?(key==='stop'?-17:-7):0)-head.position.z)*Math.min(1,2*mix)
    const bright=test||s.power&&(s.stop?lit[key]&&['reset','fault'].includes(key):lit[key])
    lensFace.material=lensMats[type][bright?1:0]
    if(halo)halo.material.opacity=bright?.34:0
   }
  }
  const v=terminal(s)
  if(restarting||last!==v.version){last=v.version;displayFace.c.drawImage(v.canvas,0,0);displayFace.map.needsUpdate=true}
 }
 function hit(ray){
  const r=ray.intersectObjects(targets,false)[0]
  if(!r||r.distance>2.05)return null
  if(r.object===lcd){
   const hit=screenKey(current,r.uv.x*lcdWidth,(1-r.uv.y)*lcdHeight)
   return {key:hit?'lcd-'+hit.id:'zoomLCD',label:hit?.title||'Enlarge HMI · H'}
  }
  const key=r.object.userData.key
  const guarded=key==='vent'&&!current.cover?.[key]
  return {key,label:guarded?'Lift '+(key==='weigh'?'WEIGH':'VENT')+' cover':key==='stop'&&current.stopPressed?'Release stop':tip[key]}
 }
 return {root,frame,hit,update,monitor}
}
