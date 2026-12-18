import {controls,bounds,mount} from './booth.js'
import {terminal,screenKey,width as lcdWidth,height as lcdHeight} from './terminal.js'
import {entryLocked,exitLocked} from './faults.js'
import {inhibit,lampState} from './console.js'
import * as T from 'three'

const pi=Math.PI
const unit=x=>Math.max(0,Math.min(x,1))
const tip=Object.fromEntries(controls.map(([key,,,label])=>[key,label]))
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
// Both views use this opening to align the touch grid with the LCD.
export const lcdWindow={w:388,h:291,y:214}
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
const glass=basic(paper(256,256,c=>{
 c.fillStyle=gradient(c.createLinearGradient(0,0,114,215),[[0,'#fff9'],[.44,'#fff3'],[.45,'#fff0'],[.78,'#ffffff00'],[1,'#ffffff66']])
 c.fillRect(0,0,256,256)
}).map,{transparent:true,depthWrite:false})
function surface(){
 const {map}=paper(2500,1840,(c,w,h)=>{
  c.fillStyle=gradient(c.createLinearGradient(260,0,1380,h),[[0,'#d9d8d3'],[.38,'#bcc2c5'],[.7,'#c8cbcb'],[1,'#aeb3b6']])
  c.fillRect(0,0,w,h)
  let seed=58
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<31000;i++){
   c.fillStyle=i%2?'#40444808':'#ffffff11'
   c.fillRect(rand()*w,rand()*h,rand()*170,.8)
  }
  // Contact shadow under the raised bezel.
  c.shadowColor='#151318bb';c.shadowBlur=24;c.shadowOffsetY=15;c.shadowOffsetX=-6
  c.fillStyle='#262629';c.fillRect(572,34,1356,936)
  c.shadowColor='transparent'
  c.translate(278,751);c.rotate(.06)
  text(c,'Maintenance',0,0,31,'#26232c','bold italic',192,'cursive')
  text(c,'Reset',4,30,30,'#26232c','bold italic',110,'cursive')
 })
 return basic(map,{toneMapped:false})
}
const legends={
 mode:['RIDE SELECT'],reset:['OPERATOR','FAULT RESET'],power:['POWER','OFF              ON'],
 program:['SYSTEM MODE','MAN          AUTO'],return:['OPERATOR DOWN'],bars:['RESTRAINTS','RELEASE     LOCK'],
 weigh:['WEIGH'],fill:['FILL'],boost:['BOOST']
}
function plate(face,parent,key,x,y,w,h,lines=legends[key]){
 const {map}=paper(Math.round(w*4),Math.round(h*4),c=>{
  const stop=key==='stop'
  c.scale(4,4)
  c.fillStyle=gradient(c.createLinearGradient(0,0,w,h),stop?
    [[0,'#f32c39'],[1,'#c40d1d']]:[[0,'#d4d1c9'],[.3,'#fcfcf9'],[.57,'#e9e9e6'],[1,'#bbbcbf']])
  c.fillRect(0,0,w,h)
  c.strokeStyle=stop?'#ac0c1c':'#969697';c.lineWidth=1.5;c.strokeRect(0,0,w,h)
  if(!lines)return
  text(c,lines[0],w/2,key==='gauge'?h/2:12,14,'#151619','bold',w-9)
  if(lines[1])text(c,lines[1],w/2,24,key==='reset'?13:10,'#151619','bold',w-7)
 })
 face(parent,basic(null,{color:0x494744,transparent:true,opacity:.49,depthWrite:false}),x-1,y-3,.65,w+2,h+2)
 face(parent,basic(map,{toneMapped:false}),x,y,1,w,h)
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
// The load attendant's panel in the safe zone: LOAD GATE and UNLOAD GATE
// magnet selectors, each with an amber LOCKED pilot light, and the green
// maintained ENABLE pushbutton, on the original attendant hardware.
// The plate face sits 87.5 mm in front of the panel origin; units here are mm.
export function attendantPanel(h,panel){
 const frame=h.group(panel,0,0,.0875);frame.scale.setScalar(.001)
 const dynamic=[]
 const load=operator800T(h,frame,{x:-140,y:-38,size:.78,kind:'selector',dynamic})
 const unload=operator800T(h,frame,{x:0,y:-38,size:.78,kind:'selector',dynamic})
 const clear=operator800T(h,frame,{x:140,y:-38,size:.78,kind:'push',color:'green',dynamic})
 const lamps=[-140,0].map(x=>operator800T(h,frame,{x,y:118,size:.56,kind:'pilot',color:'amber',dynamic}))
 let last=-1
 return {update(s){
  const first=last<0||s.time<last,dt=Math.max(0,Math.min(.1,s.time-last));last=s.time
  const mix=first?1:1-Math.exp(-dt*22)
  load.head.rotation.z+=((s.magnet?-.62:.62)-load.head.rotation.z)*mix
  unload.head.rotation.z+=((s.exitMagnet?-.62:.62)-unload.head.rotation.z)*mix
  ;[entryLocked(s),exitLocked(s)].forEach((on,i)=>{lamps[i].lensFace.material=lensMats.amber[on?1:0];lamps[i].halo.material.opacity=on?.34:0})
  // Flashes while the crew may press ENABLE, steady while it is held.
  const lit=s.power&&(s.clearHeld||s.task==='signal'&&s.time%1<.55)
  clear.lensFace.material=lensMats.green[lit?1:0];clear.halo.material.opacity=lit?.34:0
  clear.head.position.z+=((s.clearHeld?-7:0)-clear.head.position.z)*Math.min(1,2*mix)
 }}
}
export function createDesk(booth,drop,helpers){
 const {group,box,pad,mesh,face,batch,rod}=helpers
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
 const panelWhite=enamel(0xb9babb,.58)
 pad(frame,panelWhite,0,0,-92,1254,924,184,10)
 pad(frame,panelWhite,0,-458,-9,1247,15,16,6)
 face(frame,surface(),0,0,.1,1250,920)
 const displayFace=paper(lcdWidth,lcdHeight)
 displayFace.map.magFilter=T.NearestFilter
 const screen=basic(displayFace.map,{toneMapped:false})
 const bezelMat=enamel(0x232326,.65)
 const {w:sw,h:sh,y:sy}=lcdWindow
 pad(frame,rubber,0,211,8,688,480,16,9)
 pad(frame,bezelMat,0,211,23,681,474,28,11)
 pad(frame,rubber,0,sy,37,sw+16,sh+16,6,3)
 pad(frame,black,0,sy,40,sw+7,sh+7,4,2)
 const title=paper(1280,64,c=>{
  circle(c,32,31,23,'#3772a1')
  text(c,'AB',32,32,23,'white','bold italic',37)
  text(c,'Allen-Bradley',188,32,32,'#dddddd','bold',232)
  text(c,'PanelView 600',1160,32,28,'#d8d8d8','italic',208)
 })
 face(frame,basic(title.map,{transparent:true}),0,416,38,607,27)
 const lcd=face(frame,screen,0,sy,46,sw,sh);targets.push(lcd);dynamic.push(lcd)
 const screenGlare=face(frame,glass.clone(),0,sy,47,sw,sh)
 screenGlare.material.opacity=.095
 for(let j=0;j<2;j++){
  const y=78+j*190,x=490
  plate(face,frame,'gauge',x,y+94,119,25,[j?'SUPPLY TANK':drop?'TURBO TANK':'SHOT TANK'])
  cast(x,y,197)
  disk(frame,rubber,x,y,4,72,7);disk(frame,chrome,x,y,9,71,11)
  rim(frame,chrome,x,y,15,65,6);disk(frame,black,x,y,14,61,3)
  mesh(frame,new T.CircleGeometry(59,64),dial,x,y,16)
  const needle=group(frame,x,y,18);hands.push(needle);dynamic.push(needle)
  box(needle,black,0,19,0,2.4,63,1.4);box(needle,black,0,-9,0,5,12,1.4)
  disk(frame,chrome,x,y,20,7,5);disk(frame,rubber,x,y,23,3,2)
  const cover=disk(frame,glass,x,y,24,59,1);cover.castShadow=false
 }
 // Fluorescent tags tied alongside the stop in the booth photograph.
 const paperTag=basic(null,{color:0xc1ee43,toneMapped:false})
 for(const [x,y,a] of [[564,-136,-.42],[577,-369,-.4]]){
  pad(frame,paperTag,x,y,5,65,47,2,1).rotation.z=a
  disk(frame,grey,x-21,y+10,6.5,4,1)
 }
 rod(frame,porcelain,1.3,[520,-182,43],[556,-359,7])
 rod(frame,porcelain,1.3,[520,-182,43],[543,-126,7])
 for(const [key,x,y] of controls){
  const {w,h,dy}=bounds(key)
  if(key!=='mreset')plate(face,frame,key,x,y+dy,w,h)
  cast(x-8,y+2,124);cast(x-17,y-6,106)
  const button=mount(helpers,frame,dynamic,key,x,y)
  buttons.push(button)
  target(key,x,y,button.depth,101,101)
  target(key,x,y+dy,4,w,h)
 }
 batch(frame,dynamic,false)
 // The cabinet occludes the wall but the hardware uses its own contact shadows.
 frame.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
 let last='',time=-1,current=null
 function update(s,both,hw){
  const restarting=current!==s||s.time<time;current=s
  const dt=Math.max(0,Math.min(.1,s.time-time));time=s.time
  // A plain CCTV overlay: camera name and the time. The camera knows nothing
  // about the ride, so no height or speed.
  const sec=Math.floor(((s.hour??11+s.time/3600)*3600)%86400),two=n=>String(Math.floor(n)).padStart(2,'0')
  const meters='PLATFORM  '+two(sec/3600)+':'+two(sec/60%60)+':'+two(sec%60)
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
  const mix=restarting?1:1-Math.exp(-dt*22)

  for(let [i,n] of hands.entries()){
   const goal=(.5-(hw?.gauges?.[i]?.reading??[s.tank*.75,s.air*.85][i]))*pi*1.5
   n.rotation.z=goal
  }
  // Lamps flash when the PLC will accept the button and burn steady while its
  // function runs. LAMP TEST lights all of them.
  const flash=s.time%1<.55,test=s.power&&s.time<(s.lampUntil||0)
  // Show the accepted selector position immediately, even during bar travel.
  // Negative Z rotation turns the upper index right toward AUTO or LOCK.
  for(const b of buttons){
   const {key,head,lensFace,materials,hover,sel}=b
   hover.visible=hw?.hover===key
   const recent=key===s.lastCommand||key==='reset'&&s.lastCommand==='fault'||key==='return'&&s.lastCommand==='mdown'
   if(sel){
    const dest={program:s.program==='auto'?-.7:.7,power:s.power?-.7:.7,mode:s.modeKey==='maint'?-.7:.7,
     mreset:recent&&s.time-s.commandTime<.35?-.62:0,bars:s.lockSelected?-.7:.7}[key]
    const target=s.plc.rejected===key&&s.time<s.plc.returnAt?-dest:dest
    head.rotation.z+=(target-head.rotation.z)*mix
   }else{
    if(restarting)b.release=0
    if(hw?.held===key||Object.values(s.plc.keys).includes(key)||recent&&s.time-s.commandTime<.115)b.release=s.time+.105
    const down=key==='stop'?s.stopPressed:s.time<b.release||key==='boost'&&s.hold>0
    head.position.z+=((down?(key==='stop'?-7:-3):0)-head.position.z)*Math.min(1,2*mix)
    const state=key==='lamp'?'off':lampState(s,key),bright=test&&!(key==='weigh'&&s.plc.dark)||state==='on'||state==='flash'&&flash
    if(lensFace)lensFace.material=materials[bright?1:0]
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
  return {key,label:key==='stop'&&current.stopPressed?'Release stop':tip[key]}
 }
 return {root,frame,hit,update,monitor}
}
