// The Demon Drop operator desk in 3D, after the photograph of the real panel
// (a white desk against blue clapboard): the printed green sheet with its red
// and yellow blocks, an Allen-Bradley PanelView Plus 1000 between two strips of
// black hook-and-loop, and Allen-Bradley 800T hardware at every control.
// Units are millimetres: the sheet is about 800 by 440, sized from the
// PanelView's bezel in the photograph. X right, Y up the sheet, Z out of it,
// origin at the sheet's centre. The station view and the side panel draw this
// same object; the PanelView shows the live screen.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {operator,setLamp,setPressed,setTurn} from '../../engine/ab800t.js'
import {controls,lampKey,plateCanvas} from './hardware.js'
import {logo} from './artwork.js'
import {clock} from '../../engine/park.js'

const pi=Math.PI
export const SHEET={w:800,h:440}
const K=SHEET.w/1200
export const toMM=(x,y)=>[(x-600)*K,(330-y)*K]
// The hardware reads a little larger than catalogue 30 mm in the photograph.
const HW=1.15
const drop={dome:0,black:2,key:8,tag:8,lock:2,stop:2,green:-4,red:-4,amber:-6}
// PanelView: housing outline and the visible screen, in sheet artwork units.
const PV={x:330,y:61,w:544,h:377},SCREEN={x:414,y:108,w:376,h:283}
const SW=800,SH=602

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function texture(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const flat=(o)=>new T.MeshBasicMaterial({toneMapped:false,...o})

// ---- PanelView pages, drawn the way the HTML screen lays them out.
function screenPainter(){
 const c=canvas(SW,SH),g=c.getContext('2d'),splash=canvas(760,325)
 logo(splash.getContext('2d'),0,0,760,325,'login')
 let regions=[],last=''
 const text=(t,x,y,size,color='#fff',align='left',weight='600')=>{g.font=weight+' '+size+'px Arial, sans-serif';g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.fillText(t,x,y)}
 const tab=(label,x,go,on)=>{g.fillStyle=on?'#bfcbd8':'#223948';g.fillRect(x,14,112,44);g.strokeStyle='#628b98';g.lineWidth=2;g.strokeRect(x,14,112,44);text(label,x+56,37,22,on?'#111':'#fff','center');regions.push({x,y:14,w:112,h:44,go})}
 const color=c=>({ok:'#65fc84',bad:'#ff9383',warn:'#ffd165',off:'#a3b1c3'}[c]||'#fff')
 function rack(n,k,y){
  text('CAR '+(k+1),24,y+19,22)
  n.locked[k].forEach((l,i)=>{
   const st=!n.slots[k]?'':n.closed[k][i]?'green':l?'partial':'open'
   g.fillStyle={green:'#39d773',partial:'#c88a23',open:'#a1332f'}[st]||'#47556b';g.fillRect(150+i*158,y,148,38)
   text((i+1)+' '+(!n.slots[k]?'—':n.closed[k][i]?'CLSD':l?'LOCK':'OPEN'),224+i*158,y+19,21,st==='green'?'#071b10':'#fff','center')
  })
 }
 function paint(s,page){
  const n=s.sensed
  const sig=page+'|'+clock(s)+'|'+JSON.stringify(n)+(page==='cars'?s.stationCars.map(c=>c?.id).join():'')+(page==='alarms'?s.faults.length+''+s.faults.filter(f=>f.active).length:'')
  if(sig===last)return false
  last=sig;regions=[]
  g.fillStyle='#242f40';g.fillRect(0,0,SW,72)
  if(page==='login'){
   text('Demon Drop',20,24,24,'#d9e5fa','left','500');text('Login Screen',20,50,24,'#d9e5fa','left','500')
   text(clock(s),420,37,22,'#d9e5fa','center','500');text('Ride '+(n.ride?'ON':'OFF'),560,37,22,'#d9e5fa','center','500');text('Station '+(n.station?'ON':'OFF'),705,37,22,'#d9e5fa','center','500')
   g.fillStyle='#83939f';g.fillRect(0,72,SW,SH-72)
   g.fillStyle='#b5adad';g.fillRect(26,88,748,348);g.fillStyle='#b39582';g.fillRect(32,94,736,336);g.fillStyle='#121928';g.fillRect(42,104,716,316)
   g.drawImage(splash,52,110,696,298)
   text('Current User:',300,470,24,'#12171b','right','500');g.fillStyle='#ced0cb';g.fillRect(312,454,170,34);text('ops',397,471,22,'#12171b','center','500')
   g.fillStyle='#223948';g.fillRect(310,512,180,56);g.strokeStyle='#628b98';g.lineWidth=2;g.strokeRect(310,512,180,56);text('Login',400,540,24,'#fff','center')
   regions.push({x:310,y:512,w:180,h:56,go:'main'})
  }else{
   text({main:'Main',cars:'Car Status',alarms:'Alarms'}[page],20,37,24,'#d9e5fa','left','500')
   ;[['main','Main'],['cars','Cars'],['alarms','Alarms'],['login','Logout']].forEach(([go,l],i)=>tab(l,204+i*148,go,go===page))
   g.fillStyle='#242f42';g.fillRect(0,72,SW,SH-72)
   let y=100
   const line=(t,c,x=24)=>text(t,x,y,24,color(c))
   if(page==='main'){
    const [state,c]=n.tripped?['EMERGENCY STOP'+(n.estop?' · ESTOP IN':'')+(n.lockout?' · LOCKOUT':''),'bad']:!n.parkEnable?['PARK RIDE ENABLE OFF','warn']:n.fault?['FAULT '+n.fault.toUpperCase(),'bad']:n.windHold?['WIND HOLD '+Math.round(n.wind)+' MPH','warn']:!n.ride||!n.station?['STOPPED','warn']:['RUN','ok']
    line(state+(n.alarm?' · ALARM':''),c);y+=36
    line('MODE '+n.mode.toUpperCase());line('RIDE RUNNING',n.ride?'ok':'off',420);y+=34
    line(clock(s));line('STATION RUNNING',n.station?'ok':'off',420);y+=30
    for(const k of [0,1,2]){rack(n,k,y);y+=46}
    y+=16
    line('TOWER BASE '+n.base);line('LIFT',n.lift?'':'off',420);y+=32
    line('TOP · HOLD',n.top?'':'off');line('DROP · BRAKES',n.drop?'':'off',420);y+=32
    line('TRANSFER RAMP',n.transfer?'':'off');line('RETURN '+n.returnCount,'',420);y+=32
    line('ENTRY GATE OPEN',n.entry?'warn':'off');line('EXIT GATE OPEN',n.exit?'warn':'off',420);y+=32
    line('WIND '+Math.round(n.wind)+' MPH · CLSD = LOCK + CLOSED')
   }else if(page==='cars'){
    for(const k of [0,1,2]){
     rack(n,k,y);y+=60
     const car=s.stationCars[k],p=s.permissives(k)
     text(car?'VEH '+(car.id+1)+' / '+(s.canDispatch(k)?'DISPATCH READY':Object.keys(p).filter(q=>!p[q]).join(' ').toUpperCase()):'NO CAR IN POSITION',24,y,20,'#d2daea');y+=58
    }
   }else{
    if(n.alarm){line('UNACKNOWLEDGED · PRESS ACKNOWLEDGE','warn');y+=36}
    const list=s.faults.slice(-10).reverse()
    if(!list.length)line('NO ALARMS','off')
    for(const f of list){
     const at=clock({hour:s.hour-(s.time-f.at)/3600})
     line(at+' '+(f.id==='prox'?'VEH '+(f.car+1)+' SEAT '+(f.seat+1)+' PROX':f.id==='short'?'BRAKE RUN STOP':f.id.toUpperCase())+' '+(f.active?'ACTIVE':'CLEARED'),f.active?'bad':'off');y+=34
    }
   }
  }
  return true
 }
 // u, v: 0..1 from the screen's top left. Returns the page to go to.
 const hit=(u,v)=>regions.find(r=>u*SW>=r.x&&u*SW<=r.x+r.w&&v*SH>=r.y&&v*SH<=r.y+r.h)?.go
 return {canvas:c,paint,hit}
}

export function createDesk(){
 const frame=new T.Group()
 const plate=plateCanvas()
 const box=(mat,x,y,z,w,h,d,r)=>{const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),mat);m.position.set(x,y,z);frame.add(m);return m}
 const at=(x,y)=>toMM(x,y)
 // Printed sheet.
 const sheet=new T.Mesh(new T.PlaneGeometry(SHEET.w,SHEET.h),flat({map:texture(plate)}));frame.add(sheet)
 // Hook-and-loop strips with real thickness.
 const loop=flat({color:0x15171d})
 for(const x of [294,879]){const [px,py]=at(x+15,261.5);box(loop,px,py,1.2,30*K,353*K,2.4,1)}
 // PanelView Plus 1000: light grey moulded bezel, a darker inner frame round the
 // touchscreen and the Allen-Bradley header across the top.
 const pv=new T.Group();{const [cx,cy]=at(PV.x+PV.w/2,PV.y+PV.h/2);pv.position.set(cx,cy,0)};frame.add(pv)
 const bw=PV.w*K,bh=PV.h*K
 const bezel=new T.MeshStandardMaterial({color:0xd2d6d9,roughness:.55,metalness:0})
 const inner=new T.MeshStandardMaterial({color:0x9ea5ab,roughness:.5})
 const add=(o,x,y,z)=>{o.position.set(x,y,z);pv.add(o);return o}
 add(new T.Mesh(new RoundedBoxGeometry(bw,bh,22,4,7),bezel),0,0,11)
 const [sx,sy]=at(SCREEN.x+SCREEN.w/2,SCREEN.y+SCREEN.h/2),[px,py]=at(PV.x+PV.w/2,PV.y+PV.h/2)
 const ox=sx-px,oy=sy-py,scw=SCREEN.w*K,sch=SCREEN.h*K
 add(new T.Mesh(new RoundedBoxGeometry(scw+34,sch+30,6,3,5),inner),ox,oy,21.5)
 add(new T.Mesh(new RoundedBoxGeometry(scw+6,sch+6,3,2,1.5),flat({color:0x0c0f14})),ox,oy,24)
 const head=canvas(1024,48),hg=head.getContext('2d')
 hg.fillStyle='#d2d6d9';hg.fillRect(0,0,1024,48);hg.fillStyle='#2462aa';hg.beginPath();hg.roundRect(8,8,1008,32,6);hg.fill()
 hg.fillStyle='#fff';hg.beginPath();hg.arc(30,24,11,0,7);hg.fill();hg.fillStyle='#2462aa';hg.font='bold italic 11px Arial';hg.textAlign='center';hg.fillText('AB',30,28)
 hg.fillStyle='#eef';hg.font='bold italic 22px Arial';hg.textAlign='left';hg.fillText('Allen-Bradley',50,32);hg.textAlign='right';hg.fillText('PanelView Plus 1000',1004,32)
 add(new T.Mesh(new T.PlaneGeometry(bw-20,(bw-20)*48/1024),flat({map:texture(head)})),0,bh/2-14,22.1)
 const screen=screenPainter(),screenMap=texture(screen.canvas)
 const lcd=add(new T.Mesh(new T.PlaneGeometry(scw,sch),flat({map:screenMap})),ox,oy,25.7)
 const glare=add(new T.Mesh(new T.PlaneGeometry(scw,sch),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.05,depthWrite:false})),ox,oy,25.9)
 glare.userData.noHit=true
 lcd.userData.screen=true
 // Hardware.
 const targets=[lcd]
 const hitGeo=new T.CircleGeometry(1,24)
 const ops=controls.map(c=>{
  const [name,x,y,label,type,,k]=c
  const [mx,my]=at(x,y-drop[type])
  const op=operator(frame,{type,x:mx,y:my,scale:HW,keyIn:name!=='mode'})
  const r=(type==='lock'?36:type==='dome'?32:type==='stop'?28:24)*HW
  const t=new T.Mesh(hitGeo,flat({color:0}));t.scale.set(r,r,1);t.position.set(mx,my,op.depth/HW*HW*.9);t.visible=false;t.userData.label=label;frame.add(t);targets.push(t)
  return {name,key:lampKey(c),op}
 })
 frame.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false})
 let last=-1,stamp=''
 // lights: lamp states by key; keyed: mode, parkKey, lockout, estop; pressed:
 // keys of buttons held down. Returns true when anything visible changed.
 function update(s,lights,keyed,pressed,page){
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
  const drawn=screen.paint(s,page)
  if(drawn)screenMap.needsUpdate=true
  const changed=drawn||sig!==stamp;stamp=sig
  return changed
 }
 // A ray against the desk: a control's label, or the page a screen touch goes to.
 function pick(ray){
  const r=ray.intersectObjects(targets,false)[0]
  if(!r)return null
  if(r.object.userData.screen)return {screen:true,go:screen.hit(r.uv.x,1-r.uv.y)}
  return {label:r.object.userData.label}
 }
 return {frame,update,pick}
}
