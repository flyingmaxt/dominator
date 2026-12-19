// The Demon Drop operator desk in 3D, after the photograph of the real panel
// (a white desk against blue clapboard). Everything is modelled; no picture of
// the desk is used. A pale grey steel face carries raised enamel panels: green
// side columns and car row, a red keyed block top left, a yellow E-stop block
// top right. The legends are printed on the enamel above each control, an
// Allen-Bradley PanelView Plus 1000 sits between two strips of black hook-and-
// loop, and every control is Allen-Bradley 800T hardware (engine/ab800t.js).
// Units are millimetres: the face is about 800 by 440, sized from the
// PanelView's bezel in the photograph. X right, Y up the face, Z out of it,
// origin at the centre. The station view and the side panel draw this same
// object, and the PanelView runs the operator application on its own screen.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {controls,lampKey} from './hardware.js'
import {logo} from './artwork.js'
import {clock} from '../../engine/park.js'

const pi=Math.PI
export const SHEET={w:800,h:440}
// The layout in hardware.js is in 1200 x 660 drawing units.
const K=SHEET.w/1200
export const toMM=(x,y)=>[(x-600)*K,(330-y)*K]
const HW=1.08
// PanelView Plus 1000 (touch): bezel 340 x 290 mm, 10.4 in 800 x 600 screen,
// 211 x 158 mm. In the photograph the grey inner frame sits high in the
// bezel, with the name strip above it and a deeper margin below.
const PVC=toMM(602,249.5),BEZEL={w:340,h:290},FRAME={w:244,h:204,y:14},GLASS={w:211,h:158,x:4}
export const SW=800,SH=600

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function texture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const flat=o=>new T.MeshBasicMaterial({toneMapped:false,...o})

// ---- The operator application on the PanelView. FactoryTalk View ME style:
// a title bar, the page, and a row of touch keys along the bottom. The login
// page is as photographed; the other pages are a reconstruction that shows
// only what the PLC senses.
const C={bar:'#242f40',page:'#1e2838',panel:'#2c3a50',edge:'#5f7d93',text:'#d9e5fa',dim:'#8b9ab0',
 ok:'#39d773',okText:'#06210f',warn:'#ffc94a',bad:'#e0473d',lock:'#d0901f',off:'#46546a',key:'#223948',keyOn:'#bfcbd8'}
const PAGES=[['main','MAIN'],['cars','CARS'],['alarms','ALARMS'],['io','I/O'],['login','LOGOUT']]
function screenPainter(){
 const c=canvas(SW,SH),g=c.getContext('2d'),splash=canvas(760,325)
 logo(splash.getContext('2d'),0,0,760,325,'login')
 let regions=[],last=''
 const text=(t,x,y,size,color=C.text,align='left',weight='bold')=>{g.font=weight+' '+size+'px Arial, Helvetica, sans-serif';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)}
 const rect=(x,y,w,h,fill,stroke,lw=2)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.strokeRect(x+lw/2,y+lw/2,w-lw,h-lw)}}
 // A raised touch key with a bevel, as ME draws its buttons.
 function key(label,x,y,w,h,go,on){
  rect(x,y,w,h,on?C.keyOn:C.key)
  g.fillStyle=on?'#eef3f8':'#4d6f86';g.fillRect(x,y,w,3);g.fillRect(x,y,3,h)
  g.fillStyle=on?'#7f8c99':'#0d1a24';g.fillRect(x,y+h-3,w,3);g.fillRect(x+w-3,y,3,h)
  text(label,x+w/2,y+h/2+1,22,on?'#111':'#fff','center')
  regions.push({x,y,w,h,go})
 }
 const lamp=(label,x,y,w,on,col=C.ok,txt=C.okText,h=34)=>{rect(x,y,w,h,on?col:C.off,'#0c121b');text(label,x+w/2,y+h/2+1,h<30?16:18,on?txt:C.dim,'center')}
 function header(title,s,n,ui){
  rect(0,0,SW,62,C.bar)
  text(title,18,31,26,C.text,'left','500')
  text(clock(s),470,31,22,C.text,'center','500')
  text('Ride '+(n.ride?'ON':'OFF'),590,31,22,n.ride?'#8dffab':C.text,'center','500')
  text('Station '+(n.station?'ON':'OFF'),720,31,22,n.station?'#8dffab':C.text,'center','500')
  if(ui.enabled){g.fillStyle='#8dffab';g.beginPath();g.arc(372,31,7,0,7);g.fill()}
 }
 // Four seats of a car in position k: green closed and locked, amber locked
 // but not proven closed, red open, grey no car.
 function car(n,k,x,y,w,ready){
  rect(x,y,w,182,C.panel,C.edge)
  text('CAR '+(k+1),x+w/2,y+22,24,C.text,'center')
  const sw=(w-50)/2
  for(let i=0;i<4;i++){
   const sx=x+18+(i%2)*(sw+14),sy=y+44+Math.floor(i/2)*52
   const has=n.slots[k],st=!has?'none':n.closed[k][i]?'clsd':n.locked[k][i]?'lock':'open'
   rect(sx,sy,sw,44,{none:C.off,clsd:C.ok,lock:C.lock,open:C.bad}[st],'#0c121b')
   text((i+1)+' '+{none:'—',clsd:'CLSD',lock:'LOCK',open:'OPEN'}[st],sx+sw/2,sy+23,19,st==='clsd'?C.okText:'#fff','center')
  }
  lamp(n.slots[k]?ready?'READY':'NOT READY':'NO CAR',x+18,y+144,w-36,n.slots[k]&&ready)
 }
 function tower(n,x,y){
  rect(x,y,150,346,C.panel,C.edge)
  text('TOWER',x+75,y+22,20,C.text,'center')
  const zones=[['TOP / HOLD',n.top],['LIFT',n.lift],['DROP',n.drop],['TRANSFER',n.transfer],['BASE '+n.base,n.base>0]]
  zones.forEach(([l,on],i)=>lamp(l,x+14,y+44+i*46,122,on,'#5cc8ff','#06202b'))
  text('RETURN '+n.returnCount,x+75,y+290,19,C.text,'center')
  text('WIND',x+75,y+316,17,C.dim,'center')
  text(Math.round(n.wind)+' MPH',x+75,y+336,19,n.windHold?C.warn:C.text,'center')
 }
 function banner(n){
  const [msg,col,ink]=n.tripped?['EMERGENCY STOP'+(n.estop?' · ESTOP IN':'')+(n.lockout?' · LOCKOUT ON':'')+(n.attStops[0]?' · LOAD SIDE':'')+(n.attStops[1]?' · UNLOAD SIDE':''),C.bad,'#fff']
   :!n.parkEnable?['PARK RIDE ENABLE OFF',C.warn,'#221800']:n.fault?['FAULT · '+n.fault.toUpperCase(),C.bad,'#fff']
   :n.windHold?['WIND HOLD · '+Math.round(n.wind)+' MPH',C.warn,'#221800']:!n.ride||!n.station?['STOPPED',C.warn,'#221800']
   :n.alarm?['ALARM · PRESS ACKNOWLEDGE',C.warn,'#221800']:n.tests?['TEST CYCLES · '+n.tests+' TO GO',C.warn,'#221800']:['RUN · '+n.mode.toUpperCase(),C.ok,C.okText]
  rect(10,470,780,44,col,'#0c121b');text(msg,400,493,26,ink,'center')
 }
 const label=f=>f.id==='prox'?'VEH '+(f.car+1)+' SEAT '+(f.seat+1)+' PROX':f.id==='short'?'BRAKE RUN STOP':f.id==='wind'?'HIGH WIND':f.id.toUpperCase()
 function paint(s,page,ui){
  const n=s.sensed,deny=ui.denied
  const ready=[0,1,2].map(k=>s.canDispatch(k))
  const sig=page+'|'+clock(s)+'|'+JSON.stringify(n)+ready.join()+ui.enabled+deny+(page==='cars'?[0,1,2].map(k=>JSON.stringify(s.permissives(k))).join():'')+(page==='alarms'?s.faults.length+''+s.faults.filter(f=>f.active).length:'')+(page==='io'?s.stationCars.map(c=>c?.id).join():'')
  if(sig===last)return false
  last=sig;regions=[]
  if(page==='login'){
   rect(0,0,SW,72,C.bar)
   text('Demon Drop',20,24,24,C.text,'left','500');text('Login Screen',20,50,24,C.text,'left','500')
   text(clock(s),420,37,22,C.text,'center','500');text('Ride '+(n.ride?'ON':'OFF'),560,37,22,C.text,'center','500');text('Station '+(n.station?'ON':'OFF'),705,37,22,C.text,'center','500')
   rect(0,72,SW,SH-72,'#83939f')
   rect(26,88,748,348,'#b5adad');rect(32,94,736,336,'#b39582');rect(42,104,716,316,'#121928')
   g.drawImage(splash,52,110,696,298)
   text('Current User:',300,470,24,'#12171b','right','500');rect(312,454,170,34,'#ced0cb');text('ops',397,471,22,'#12171b','center','500')
   key('Login',310,512,180,56,'main')
  }else{
   header({main:'Main',cars:'Car Status',alarms:'Alarms',io:'I/O Status'}[page],s,n,ui)
   rect(0,62,SW,SH-62,C.page)
   if(page==='main'){
    // Cars in the order of the buttons below the screen: 3, 2, 1.
    tower(n,10,74)
    ;[2,1,0].forEach((k,i)=>car(n,k,170+i*208,74,200,ready[k]))
    lamp('ENTRY GATES '+(n.entry?'OPEN':'CLOSED'),170,270,300,!n.entry)
    lamp('EXIT GATES '+(n.exit?'OPEN':'CLOSED'),482,270,304,!n.exit)
    lamp('MODE '+n.mode.toUpperCase(),170,314,196,n.mode==='auto')
    lamp('PARK ENABLE',378,314,196,n.parkEnable)
    lamp(n.alarm?'ALARM':'NO ALARM',586,314,200,!n.alarm)
    lamp('RIDE RUNNING',170,358,300,n.ride)
    lamp('STATION RUNNING',482,358,304,n.station)
    text('CLSD = harness locked and proven closed',478,410,17,C.dim,'center','normal')
    banner(n)
   }else if(page==='cars'){
    const names=[['auto','AUTO'],['ride','RIDE ON'],['station','STATION ON'],['car','CAR IN POS'],['ahead','CARS AHEAD'],['restraints','RESTRAINTS'],['gates','GATES CLOSED'],['wind','WIND OK'],['fault','NO FAULT'],['ack','ALARMS ACK'],['enables','ATT ENABLES']]
    ;[2,1,0].forEach((k,i)=>{
     const x=10+i*262,p=s.permissives(k)
     rect(x,74,256,446,C.panel,C.edge)
     text('CAR '+(k+1)+(s.stationCars[k]?' · VEH '+(s.stationCars[k].id+1):''),x+128,98,22,C.text,'center')
     names.forEach(([q,l],j)=>lamp(l,x+14,118+j*32,228,!!p[q],C.ok,C.okText,28))
     lamp(ready[k]?'DISPATCH READY':'NOT READY',x+14,480,228,ready[k],'#5cc8ff','#06202b')
    })
   }else if(page==='alarms'){
    rect(10,74,780,446,'#0f1520',C.edge)
    text('TIME',30,96,18,C.dim);text('MESSAGE',150,96,18,C.dim);text('STATE',680,96,18,C.dim)
    const list=s.faults.slice(-10).reverse()
    if(!list.length)text('NO ALARMS',400,280,24,C.dim,'center')
    list.forEach((f,i)=>{
     const y=128+i*32
     if(f.active)rect(14,y-14,772,28,'#3a1416')
     text(clock({hour:s.hour-(s.time-f.at)/3600}),30,y,19,f.active?'#ffb0a8':C.dim,'left','normal')
     text(label(f),150,y,19,f.active?'#ffb0a8':C.dim)
     text(f.active?'ACTIVE':'CLEARED',680,y,19,f.active?'#ff8d82':C.dim)
    })
    if(n.alarm){rect(14,472,772,44,C.warn,'#0c121b');text('UNACKNOWLEDGED · PRESS ACKNOWLEDGE ON THE DESK',400,495,22,'#221800','center')}
   }else{
    const io=[['ESTOP CIRCUIT',!n.estop],['E-STOP LOCKOUT OFF',!n.lockout],['PARK RIDE ENABLE',n.parkEnable],['MODE AUTO',n.mode==='auto'],
     ['ENTRY GATES CLOSED',!n.entry],['EXIT GATES CLOSED',!n.exit],['TOWER BASE PROX',n.base>0],['LIFT OCCUPIED',n.lift],
     ['TOP HOLD',n.top],['DROP / BRAKES',n.drop],['TRANSFER RAMP',n.transfer],['WIND BELOW LIMIT',!n.windHold],
     ['LOAD SIDE ENABLE',n.enables[0]],['UNLOAD SIDE ENABLE',n.enables[1]],['LOAD SIDE ESTOP OK',!n.attStops[0]],['UNLOAD SIDE ESTOP OK',!n.attStops[1]]]
    rect(10,74,384,446,C.panel,C.edge);text('INPUTS',202,96,20,C.text,'center')
    io.forEach(([l,on],i)=>lamp(l,24,112+i*25,356,on,C.ok,C.okText,22))
    rect(406,74,384,446,C.panel,C.edge);text('SEAT SWITCHES',598,96,20,C.text,'center')
    ;[2,1,0].forEach((k,i)=>{
     const y=134+i*120
     text('CAR '+(k+1),424,y+19,19,C.text)
     for(let j=0;j<4;j++){
      lamp('L'+(j+1),502+j*70,y-10,62,n.locked[k][j],C.lock,'#221400')
      lamp('C'+(j+1),502+j*70,y+32,62,n.closed[k][j])
     }
    })
    text('L = harness latch   C = closed switch',598,500,16,C.dim,'center','normal')
   }
   PAGES.forEach(([go,l],i)=>key(l,10+i*158,530,150,60,go,go===page))
  }
  if(deny){
   rect(150,240,500,120,'#0a1118ee','#ffd776',3)
   text('TOUCH DISABLED',400,282,28,'#ffd776','center')
   text('Press PANELVIEW ENABLE first',400,322,22,'#fff','center','500')
  }
  return true
 }
 // u, v: 0..1 from the screen's top left. Returns the page to go to.
 const hit=(u,v)=>regions.find(r=>u*SW>=r.x&&u*SW<=r.x+r.w&&v*SH>=r.y&&v*SH<=r.y+r.h)?.go
 return {canvas:c,paint,hit}
}

// ---- Shapes: rounded rectangles in drawing units, with a radius per corner
// (top left, top right, bottom right, bottom left).
function plateShape(x,y,w,h,[a,b,c2,d]){
 const s=new T.Shape(),m=(px,py)=>toMM(px,py)
 s.moveTo(...m(x+a,y))
 s.lineTo(...m(x+w-b,y));if(b)s.quadraticCurveTo(...m(x+w,y),...m(x+w,y+b))
 s.lineTo(...m(x+w,y+h-c2));if(c2)s.quadraticCurveTo(...m(x+w,y+h),...m(x+w-c2,y+h))
 s.lineTo(...m(x+d,y+h));if(d)s.quadraticCurveTo(...m(x,y+h),...m(x,y+h-d))
 s.lineTo(...m(x,y+a));if(a)s.quadraticCurveTo(...m(x,y),...m(x+a,y))
 return s
}
// Fine orange-peel noise for the enamel and the fuzz of the hook-and-loop.
function noise(n,seed,amount,base='#808080'){
 const c=canvas(n,n),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,n,n)
 let r=seed;const rnd=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<n*n*amount;i++){const v=rnd()>.5?255:0;g.fillStyle='rgba('+v+','+v+','+v+','+(rnd()*.12)+')';g.fillRect(rnd()*n,rnd()*n,1+rnd()*2,1+rnd()*2)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
const lines=txt=>txt.replace('OPERATION MODE','OPERATION|MODE').replace('PARK RIDE ENABLE','PARK RIDE|ENABLE').replace('E-STOP ','E-STOP|').replace('EMERGENCY ','EMERGENCY|').replace('STATION ','STATION|').replace('DISPATCH ','DISPATCH|').replace('PANELVIEW ','PANELVIEW|').replace(/(CAR .) RESTRAINT RELEASE/,'$1|RESTRAINT|RELEASE').split('|')

export function createDesk(){
 const frame=new T.Group()
 const add=(o,x,y,z,p=frame)=>{o.position.set(x,y,z);p.add(o);return o}
 const rbox=(mat,x,y,z,w,h,d,r,p)=>add(new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),mat),x,y,z,p)
 const peel=noise(256,7,.5)
 const enamel=(color,rough=.42)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:0,bumpMap:peel,bumpScale:.25})
 // Steel face and its folded edge.
 rbox(enamel(0xd8dee2,.5),0,0,-2,SHEET.w,SHEET.h,4,1.6)
 // Enamel panels, raised a little off the face.
 const panel=(x,y,w,h,r,color,z,t=.7)=>{
  const geo=new T.ExtrudeGeometry(plateShape(x,y,w,h,r),{depth:t,bevelEnabled:true,bevelThickness:.25,bevelSize:.35,bevelSegments:2,curveSegments:10})
  return add(new T.Mesh(geo,enamel(color)),0,0,z)
 }
 const green=0x00805e,red=0xa8222b,yellow=0xdcc22d
 panel(26,39,248,510,[13,13,13,13],green,0)
 panel(924,39,248,508,[13,13,13,13],green,0)
 panel(26,473,1146,164,[8,8,8,8],green,0)
 panel(26,10,248,153,[14,14,0,0],red,.8)
 panel(924,10,248,153,[14,14,0,0],yellow,.8)
 // Legends printed on the enamel above each control, and the AUTO / MANUAL
 // positions of the mode switch. One crisp decal per legend.
 const ink='#122823'
 function legend(x,y,rows,size=15,w=130){
  const px=8,lh=size+1,ch=rows.length*lh+6,cw=w
  const c=canvas(cw*px,ch*px),g=c.getContext('2d')
  g.scale(px,px);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px Arial, Helvetica, sans-serif'
  rows.forEach((l,i)=>g.fillText(l,cw/2,3+lh*(i+.5),cw-4))
  const [mx,my]=toMM(x,y)
  const m=add(new T.Mesh(new T.PlaneGeometry(cw*K,ch*K),new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false})),mx,my,1.9)
  m.renderOrder=1
  return m
 }
 for(const [,x,y,txt] of controls){
  const rows=lines(txt)
  legend(x,y-(y>500?58:y===109?65:62)-((rows.length-1)*16)/2-8,rows)
 }
 legend(56,62,['AUTO'],10,50);legend(131,62,['MANUAL'],10,60)
 // Hook-and-loop strips either side of the terminal, as tall as the bezel.
 const fuzz=noise(128,3,1.2,'#1a1c22')
 const loop=new T.MeshStandardMaterial({color:0x202228,roughness:1,map:fuzz,bumpMap:fuzz,bumpScale:.8})
 for(const x of [294,879])rbox(loop,toMM(x+15,0)[0],PVC[1],1.2,20,BEZEL.h,2.4,1)
 // PanelView Plus 1000: light grey moulded bezel, the darker grey frame round
 // the touchscreen, corner screws and the Allen-Bradley name strip.
 const pv=new T.Group();pv.position.set(PVC[0],PVC[1],0);frame.add(pv)
 const bw=BEZEL.w,bh=BEZEL.h
 rbox(new T.MeshStandardMaterial({color:0xcfd4d8,roughness:.6}),0,0,11,bw,bh,22,7,pv)
 const ox=GLASS.x,oy=FRAME.y,scw=GLASS.w,sch=GLASS.h
 rbox(new T.MeshStandardMaterial({color:0x9aa1a8,roughness:.5}),0,FRAME.y,21.5,FRAME.w,FRAME.h,6,6,pv)
 rbox(flat({color:0x0c0f14}),ox,oy,24,scw+5,sch+5,3,1.5,pv)
 for(const [dx,dy] of [[-1,1],[1,1],[-1,-1],[1,-1]])
  add(new T.Mesh(new T.CylinderGeometry(3.2,3.2,1.6,20).rotateX(pi/2),new T.MeshStandardMaterial({color:0x8d949b,roughness:.35,metalness:.6})),dx*(bw/2-10),dy*(bh/2-10),22.4,pv)
 const head=canvas(1024,48),hg=head.getContext('2d')
 hg.fillStyle='#cfd4d8';hg.fillRect(0,0,1024,48);hg.fillStyle='#2462aa';hg.beginPath();hg.roundRect(8,8,1008,32,6);hg.fill()
 hg.fillStyle='#fff';hg.beginPath();hg.arc(30,24,11,0,7);hg.fill();hg.fillStyle='#2462aa';hg.font='bold italic 11px Arial';hg.textAlign='center';hg.fillText('AB',30,28)
 hg.fillStyle='#eef';hg.font='bold italic 22px Arial';hg.textAlign='left';hg.fillText('Allen-Bradley',50,32);hg.textAlign='right';hg.fillText('PanelView Plus 1000',1004,32)
 add(new T.Mesh(new T.PlaneGeometry(bw-44,(bw-44)*48/1024),flat({map:texture(head)})),0,FRAME.y+FRAME.h/2+14,22.1,pv)
 const screen=screenPainter(),screenMap=texture(screen.canvas)
 const lcd=add(new T.Mesh(new T.PlaneGeometry(scw,sch),flat({map:screenMap})),ox,oy,25.7,pv)
 add(new T.Mesh(new T.PlaneGeometry(scw,sch),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.04,depthWrite:false})),ox,oy,25.9,pv)
 lcd.userData.screen=true
 // Hardware, with an invisible disc over each control for pointing.
 const targets=[lcd]
 const hitGeo=new T.CircleGeometry(1,24),hide=new T.MeshBasicMaterial({visible:false})
 const ops=controls.map(c=>{
  const [name,x,y,label,type]=c
  const [mx,my]=toMM(x,y)
  const op=operator(frame,{type,x:mx,y:my,scale:HW,keyIn:name!=='mode'})
  const r=(type==='lock'?38:type==='dome'?34:type==='stop'?34:28)*HW
  const t=add(new T.Mesh(hitGeo,hide),mx,my,op.depth*.9);t.scale.set(r,r,1);t.userData.control=c;t.userData.label=label;targets.push(t)
  return {name,key:lampKey(c),op}
 })
 frame.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
 let last=-1,stamp=''
 // lights: lamp states by key; keyed: mode, parkKey, lockout, estop; pressed:
 // keys of buttons held down; ui: {enabled, denied} for the PanelView.
 // Returns true when anything visible changed.
 function update(s,lights,keyed,pressed,page,ui={}){
  const t=s.time,dt=last<0||t<last?1:Math.max(0,Math.min(.1,t-last));last=t
  const mix=dt>=1?1:1-Math.exp(-dt*22),blink=t%1<.5
  let sig=''
  for(const {name,key,op} of ops){
   if(op.sel){
    const goal=name==='mode'?(keyed.mode?-.55:.55):name==='parkKey'?(keyed.parkKey?-.55:.55):keyed.lockout?-pi/2:0
    setTurn(op,goal,mix);sig+=goal>0?'r':'l'
   }else{
    const st=lights[key],lit=!!(st?.on||st?.flash&&blink)
    setLamp(op,lit)
    const down=name==='estop'?!!keyed.estop:pressed.has(key)
    setPressed(op,down,Math.min(1,2*mix))
    sig+=(lit?1:0)+(down?2:0)
   }
  }
  const drawn=screen.paint(s,page,ui)
  if(drawn)screenMap.needsUpdate=true
  const changed=drawn||sig!==stamp;stamp=sig
  return changed
 }
 // A ray against the desk: {control, label} for hardware, or {screen, go} for
 // a touch on the PanelView (go is the page key touched, if any).
 function pick(ray){
  const r=ray.intersectObjects(targets,false)[0]
  if(!r)return null
  if(r.object.userData.screen)return {screen:true,go:screen.hit(r.uv.x,1-r.uv.y),label:'PanelView touchscreen'}
  return {control:r.object.userData.control,label:r.object.userData.label}
 }
 return {frame,update,pick}
}
