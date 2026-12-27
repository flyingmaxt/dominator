// The electrical room under the booth in 3D: five grey cabinets along the
// wall toward the track, each with its disconnect, the compressor on its
// receiver, and the door by the foot of the exit
// stairs. What it does is in power.js; the room itself, its layout and every
// legend are a reconstruction (see REALISM.md). World coordinates, metres.
// plant: what the ride's power.js says about it (cabinets, room, upTime,
// lowAir) and its speeds; control, if there is one: what fills the PLC cabinet
// behind its glazed door (engine/plccabinet.js). Optional: drives, the names and
// speeds of the six small drives; sheet, the lines of the START-UP sheet; hang,
// where things are on the wall across. A ride with a 'sam' cabinet has a second
// bank of drives in it: drives.sam {names,speed}, a share of full speed. room.turned {x,z}: the ride has the room
// turned half round, its plan's zero at that place of the world.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const pi=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z)
// Each cabinet's disconnect: on the door's right edge, the main's bigger.
const handleX=c=>c.x+c.w/2-(c.id==='main'?.2:.15)
export function switchRoom({world,M,B,beam,canvasTex,fuse,plant:{cabinets,room,upTime,lowAir,speeds,control,drives,sheet,hang:hung}}){
 const base=room.floor+.09,high=1.74,eye=1.26,front=room.front,X=room.x0-1.3   // X: from where it was first laid out
 const root=new T.Group();root.userData.keep=true;world.add(root)
 const half=room.turned,own=p=>half?{x:half.x-p.x,y:p.y,z:half.z-p.z}:p;if(half){root.position.set(half.x,0,half.z);root.rotation.y=pi}
 const hang={shelf:X+3.55,danger:X+4.25,sheet:X+5.05,extinguisher:X+6.45,...hung}
 const inner=new T.Group();inner.userData.keep=true;root.add(inner)
 const flat=new T.Group();inner.add(flat)          // everything that stands still
 const {x0,x1,z0,z1,floor,ceil,wall,door}=room,mx=(x0+x1)/2,mz=(z0+z1)/2,lx=x1-x0,lz=z1-z0
 const grey=M(0xa9aeac,.5,.15,null),dark=M(0x232628,.6,.3,null),steel=M(0xa9adb0,.35,.85,null),galv=M(0x9aa0a2,.45,.7,null),yellow=M(0xe6b800,.5,.05,null),red=M(0xb3141a,.4,.05,null),black=M(0x17181a,.6,.1,null),blue=M(0x2f4f78,.45,.35,null)
 const paper=(w,h,draw,x,y,z,o={})=>{
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:canvasTex(Math.round(w*(o.px??1100)),Math.round(h*(o.px??1100)),draw),roughness:.65}));m.position.set(x,y,z);m.rotation.y=o.ry??0;m.receiveShadow=true;m.userData.keep=true;(o.in??inner).add(m);return m
 }
 const text=(c,t,x,y,size,color='#111',weight='bold',align='center')=>{c.fillStyle=color;c.font=weight+' '+size+'px Arial';c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y)}
 // ---- The room: painted block walls, sealed floor, a light over the aisle.
 {
  const block=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#c9c8bf';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=(x*7+y*13)%5*2;g.fillStyle=`rgb(${199+v},${198+v},${189+v})`;g.fillRect(x*128+(y%2)*64+2,y*64+2,124,60)}},true)
  const wallM=(w,h)=>{const t=block.clone();t.repeat.set(w/.8,h/.8);t.needsUpdate=true;return new T.MeshStandardMaterial({map:t,roughness:.85})}
  const side=(w,h,x,y,z,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),wallM(w,h));o.position.set(x,y,z);o.rotation.y=ry;o.receiveShadow=true;inner.add(o)}
  const h=ceil-floor,y=(ceil+floor)/2,head=1.92
  side(lx,h,mx,y,z0+.004,0);side(lx,h,mx,y,z1-.004,pi);side(lz,h,x0+.004,y,mz,pi/2)
  side(door.z0-z0,h,x1-.004,y,(z0+door.z0)/2,-pi/2);side(z1-door.z1,h,x1-.004,y,(z1+door.z1)/2,-pi/2);side(door.z1-door.z0,ceil-head,x1-.004,(ceil+head)/2,(door.z0+door.z1)/2,-pi/2)
  B(flat,M(0x6d7072,.55,.05,null),(x0+wall)/2,floor/2,mz,wall-x0,floor,lz)
  B(flat,M(0xd9dad6,.9,0,null),mx,ceil-.006,mz,lx,.012,lz,{shadow:false})
  // The clear space the cabinets need in front of them, painted out.
  B(flat,yellow,mx-.1,floor+.002,front+1.07,lx-.35,.004,.06,{shadow:false})
  for(let x=x0+.35;x<x1-.3;x+=.5){const o=B(flat,yellow,x,floor+.0015,front+.56,.05,.003,1.1,{shadow:false});o.rotation.y=.75}
  const tube=new T.MeshBasicMaterial({color:0xf4f8ff})
  for(const x of [X+2.7,X+5.4]){B(flat,grey,x,ceil-.035,mz+.05,1.25,.05,.17,{shadow:false});for(const k of [-.04,.04])B(flat,tube,x,ceil-.065,mz+.05+k,1.18,.018,.024,{shadow:false})}
 }
 // ---- The cabinets.
 const hole=(c=>({x0:c.x-c.w/2+.03,x1:c.x+c.w/2-.37,y0:base+.07,y1:base+high-.17}))(cabinets.find(c=>c.id==='plc'))
 const handles={},lamps=[],lampOn={},where=[]
 const lampM=(on,off)=>{const m=new T.MeshStandardMaterial({color:off,roughness:.35,emissive:on,emissiveIntensity:0});return m}
 const lamp=(key,color,x,y)=>{
  const m=lampM(color,color);const o=new T.Mesh(new T.SphereGeometry(.0115,14,8,0,pi*2,0,pi/2).rotateX(pi/2),m);o.position.set(x,y,front+.017);o.userData.keep=true;inner.add(o)
  const ring=new T.Mesh(new T.CylinderGeometry(.016,.016,.012,18).rotateX(pi/2),steel);ring.position.set(x,y,front+.012);flat.add(ring);lamps.push([key,m])
 }
 const plate=(t,x,y,w=.3)=>paper(w,.052,(c,W,H)=>{c.fillStyle='#16181a';c.fillRect(0,0,W,H);c.strokeStyle='#e9e9e4';c.lineWidth=2;c.strokeRect(5,5,W-10,H-10);let z=H*.5;c.font='bold '+z+'px Arial';while(c.measureText(t).width>W-24)c.font='bold '+(z-=1)+'px Arial';text(c,t,W/2,H/2+1,z,'#f4f4ef')},x,y,front+.0135)
 const legend=(t,x,y,w=.07)=>paper(w,.022,(c,W,H)=>{c.fillStyle='#f1f1ec';c.fillRect(0,0,W,H);text(c,t,W/2,H/2+1,H*.62)},x,y,front+.0135,{px:2200})
 for(const c of cabinets){
  const open=control&&c.id==='plc',doors=open?0:c.w>1?2:1,left=c.x-c.w/2,dw=(c.w-.012)/(doors||1)
  B(flat,dark,c.x,floor+.045,(z0+front)/2+.02,c.w-.03,.09,front-z0-.06)
  if(open){
   // Hollow, its opening left of the strip with the disconnect and the lamps.
   const {x0:a,x1:b,y0:lo,y1:hi}=hole,zb=z0+.045,d=front-zb,zm=(front+zb)/2,r=c.x+c.w/2-.004
   for(const [x,y,w,h,z,l] of [[(left+.004+a)/2,base+high/2,a-left-.004,high,zm,d],[(b+r)/2,base+high/2,r-b,high,zm+.0065,d+.013],[(a+b)/2,(lo+base)/2,b-a,lo-base,zm,d],[(a+b)/2,(hi+base+high)/2,b-a,base+high-hi,zm+.0065,d+.013],[(a+b)/2,(lo+hi)/2,b-a,hi-lo,zb+.01,.02]])B(flat,grey,x,y,z,w,h,l)
  }else{const body=new T.Mesh(new RoundedBoxGeometry(c.w-.008,high,front-z0-.04,2,.006),grey);body.position.set(c.x,base+high/2,(z0+front)/2+.005);body.castShadow=body.receiveShadow=true;flat.add(body)}
  for(let i=0;i<doors;i++){
   const x=left+.006+dw*(i+.5),d=new T.Mesh(new RoundedBoxGeometry(dw-.008,high-.05,.026,2,.006),grey);d.position.set(x,base+high/2,front);d.castShadow=d.receiveShadow=true;flat.add(d)
   // Hinges and the quarter turns.
   for(const y of [.22,high-.22])B(flat,steel,x-dw/2+.012,base+y,front+.014,.012,.09,.012)
   if(c.id!=='main')for(const y of [.18,high-.18]){const o=new T.Mesh(new T.CylinderGeometry(.012,.012,.01,16).rotateX(pi/2),dark);o.position.set(x+dw/2-.045,base+y,front+.018);flat.add(o)}
  }
  // Louvers low on the door where a drive or the controller has its fans.
  if(['lift','tires','plc'].includes(c.id)&&!open)for(const y of doors>1?[.16,1.62]:[.16])for(let k=0;k<5;k++)B(flat,dark,left+dw/2,base+y+k*.014-.03,front+.0135,.2,.005,.003,{shadow:false})
  // Conduits up through the ceiling.
  for(let k=0;k<3;k++)beam(flat,galv,[c.x-.16+k*.16,base+high-.01,z0+.2],[c.x-.16+k*.16,ceil,z0+.2],.05,.05,{round:true})
  plate(c.name,c.x,base+high-.1,Math.min(.42,c.w-.2))
  const hx=handleX(c)
  if(c.id==='main'){
   // The flange handle: up is ON, down is OFF.
   B(flat,black,hx,eye,front+.02,.1,.34,.024)
   paper(.03,.3,(q,W,H)=>{q.fillStyle='#e8e8e2';q.fillRect(0,0,W,H);q.save();q.translate(W/2,H*.17);q.rotate(-pi/2);text(q,'ON',0,1,W*.62,'#0b6b2f');q.restore();q.save();q.translate(W/2,H*.82);q.rotate(-pi/2);text(q,'OFF',0,1,W*.62,'#b3141a');q.restore()},hx-.07,eye,front+.0145)
   const g=new T.Group();g.position.set(hx,eye,front+.035);g.userData.keep=true;inner.add(g)
   const arm=new T.Mesh(new RoundedBoxGeometry(.034,.2,.022,3,.008),red);arm.position.set(0,.09,.03);arm.castShadow=true
   const pivot=new T.Mesh(new T.CylinderGeometry(.026,.03,.03,20).rotateX(pi/2),dark);pivot.position.z=.012;g.add(arm,pivot);handles.main={g,main:true}
   where.push(['main',hx,eye,.17])
  }else{
   paper(.1,.1,(q,W,H)=>{q.fillStyle='#e6b800';q.fillRect(0,0,W,H);text(q,'I ON',W/2,H*.09,H*.13,'#241f05');q.save();q.translate(W*.08,H/2);q.rotate(-pi/2);text(q,'O OFF',0,0,H*.13,'#241f05');q.restore()},hx,eye,front+.0145,{px:2200})
   const g=new T.Group();g.position.set(hx,eye,front+.014);g.userData.keep=true;inner.add(g)
   const disc=new T.Mesh(new T.CylinderGeometry(.03,.033,.018,28).rotateX(pi/2),red);disc.position.z=.01
   const grip=new T.Mesh(new RoundedBoxGeometry(.016,.066,.026,3,.005),red);grip.position.z=.03;grip.castShadow=true;g.add(disc,grip);handles[c.id]={g}
   where.push([c.id,hx,eye,.13])
  }
  // The shock and arc flash label every one of them carries.
  paper(.13,.09,(q,W,H)=>{q.fillStyle='#fff';q.fillRect(0,0,W,H);q.fillStyle='#e8760d';q.fillRect(0,0,W,H*.34);text(q,'⚠ WARNING',W/2,H*.18,H*.2,'#111');text(q,'ARC FLASH AND',W/2,H*.5,H*.13);text(q,'SHOCK HAZARD',W/2,H*.66,H*.13);text(q,'480 V',W/2,H*.85,H*.16)},open?c.x+c.w/2-.18:left+.14,open?base+.32:base+high-.29,front+.0135)
 }
 // Pilot lamps with their legends.
 const pilots={main:[['line','L1 L2 L3',0xf2f0e4,3]],plc:[['plcOn','POWER',0xf2f0e4],['plcRun','RUN',0x1fae52],['plcFault','FAULT',0xc9201c]],lift:[['liftOn','POWER',0xf2f0e4],['liftReady','READY',0x1fae52],['liftRun','RUN',0xe8a11a]],tires:[['tiresOn','POWER',0xf2f0e4],['tiresReady','READY',0x1fae52]],sam:[['samOn','POWER',0xf2f0e4],['samReady','READY',0x1fae52],['samRun','RUN',0xe8a11a]],air:[['airOn','POWER',0xf2f0e4],['pump','PUMP',0x1fae52],['airLow','LOW AIR',0xc9201c]]}
 for(const c of cabinets){
  const y=eye+.22,right=handleX(c)
  if(c.id==='main'){for(let k=0;k<3;k++)lamp('line',0xf2f0e4,c.x-.2+k*.05,y+.02);legend('LINE',c.x-.15,y-.015)}
  else pilots[c.id].forEach(([key,t,color],i)=>{const x=right-.0-(pilots[c.id].length-1-i)*.085;lamp(key,color,x,y);legend(t,x,y-.032)})
 }
 // ---- Screens and windows, painted while somebody is in the room.
 const screens={}
 const screen=(id,w,h,x,y,px=900)=>{
  const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));o.position.set(x,y,front+.0145);o.userData.keep=true;inner.add(o)
  const f=.014;for(const [bw,bh,bx,by] of [[w+2*f,f,0,h/2+f/2],[w+2*f,f,0,-h/2-f/2],[f,h,-w/2-f/2,0],[f,h,w/2+f/2,0]])B(flat,black,x+bx,y+by,front+.017,bw,bh,.012,{shadow:false})
  screens[id]={g:c.getContext('2d'),w:c.width,h:c.height,t,key:''}
 }
 const at=id=>cabinets.find(c=>c.id===id)
 screen('main',.17,.1,at('main').x-.15,eye+.02,1500)
 if(!control)screen('plc',.52,.62,at('plc').x-.325,eye-.02,900)
 screen('lift',.12,.16,at('lift').x-.14,eye+.05,1800)
 screen('tires',.4,.26,at('tires').x-.12,eye-.12,1000)
 if(at('sam'))screen('sam',.4,.26,at('sam').x-.12,eye-.12,1000)
 // The brake air's gauge.
 const gauge={x:at('air').x-.14,y:eye+.02,r:.085}
 {
  paper(gauge.r*2,gauge.r*2,(c,W,H)=>{
   c.fillStyle='#c6cac8';c.fillRect(0,0,W,H);c.fillStyle='#fbfbf7';c.beginPath();c.arc(W/2,H/2,W/2-2,0,pi*2);c.fill()
   const A=p=>(-225+270*p/160)*pi/180;c.lineWidth=W*.05;c.strokeStyle='#2e9d56';c.beginPath();c.arc(W/2,H/2,W*.36,A(lowAir),A(130));c.stroke();c.strokeStyle='#c4261d';c.beginPath();c.arc(W/2,H/2,W*.36,A(0),A(lowAir));c.stroke()
   c.strokeStyle='#111';for(let p=0;p<=160;p+=10){const a=A(p),r=p%40?.4:.36;c.lineWidth=p%40?2:4;c.beginPath();c.moveTo(W/2+Math.cos(a)*W*.45,H/2+Math.sin(a)*W*.45);c.lineTo(W/2+Math.cos(a)*W*r,H/2+Math.sin(a)*W*r);c.stroke();if(!(p%40))text(c,String(p),W/2+Math.cos(a)*W*.27,H/2+Math.sin(a)*W*.27,W*.085)}
   text(c,'PSI',W/2,H*.69,W*.08);text(c,'BRAKE AIR',W/2,H*.8,W*.06)
  },gauge.x,gauge.y,front+.0145,{px:2000})
  const rim=new T.Mesh(new T.TorusGeometry(gauge.r+.004,.008,10,40),steel);rim.position.set(gauge.x,gauge.y,front+.018);flat.add(rim)
 }
 const needle=new T.Group();needle.position.set(gauge.x,gauge.y,front+.022);needle.userData.keep=true;inner.add(needle)
 {const o=new T.Mesh(new T.BoxGeometry(.066,.005,.002),black);o.position.x=.025;const h=new T.Mesh(new T.CylinderGeometry(.009,.009,.005,16).rotateX(pi/2),black);needle.add(o,h)}
 // ---- The compressor on its receiver, against the far wall.
 const pump=new T.Group(),wheel=new T.Group();pump.position.set(X+2.25,floor,5.48);pump.userData.keep=true;inner.add(pump)
 {
  const tank=new T.Mesh(new T.CapsuleGeometry(.23,.95,8,28).rotateZ(pi/2),blue);tank.position.y=.36;tank.castShadow=tank.receiveShadow=true;pump.add(tank)
  for(const x of [-.4,.4])for(const z of [-.16,.16])B(pump,dark,x,.09,z,.05,.18,.05)
  B(pump,dark,0,.605,0,1,.02,.32)
  const motor=new T.Mesh(new T.CylinderGeometry(.1,.1,.3,24).rotateZ(pi/2),grey);motor.position.set(-.3,.73,.02);motor.castShadow=true;pump.add(motor)
  B(pump,dark,.2,.72,.0,.24,.2,.2);for(const z of [-.055,.055]){const o=new T.Mesh(new T.CylinderGeometry(.045,.05,.17,16),steel);o.position.set(.2,.9,z);o.castShadow=true;pump.add(o);for(let k=0;k<5;k++){const f=new T.Mesh(new T.CylinderGeometry(.062,.062,.006,16),steel);f.position.set(.2,.85+k*.025,z);pump.add(f)}}
  // The flywheel on the aisle side, spokes showing.
  wheel.position.set(.2,.72,-.15);const rim=new T.Mesh(new T.TorusGeometry(.15,.016,8,32),dark);wheel.add(rim);for(let k=0;k<3;k++){const o=new T.Mesh(new T.BoxGeometry(.29,.024,.012),dark);o.rotation.z=k*pi/3;wheel.add(o)}
  const hub=new T.Mesh(new T.CylinderGeometry(.03,.03,.05,16).rotateX(pi/2),steel);wheel.add(hub)
  fuse(wheel,{all:true});wheel.userData.keep=true
  fuse(pump,{deep:false});pump.add(wheel)
  beam(flat,galv,[X+2.85,floor+.36,5.48],[X+2.85,floor+.36,z1-.06],.035,.035,{round:true});beam(flat,galv,[X+2.85,floor+.36,z1-.06],[X+2.85,ceil,z1-.06],.035,.035,{round:true})
 }
 // ---- What hangs on the wall across from the cabinets.
 {
  const ext=new T.Mesh(new T.CapsuleGeometry(.075,.34,6,20),red);ext.position.set(hang.extinguisher,.62,z1-.1);ext.castShadow=true;flat.add(ext);B(flat,black,hang.extinguisher,.9,z1-.1,.05,.06,.1);beam(flat,black,[hang.extinguisher+.04,.9,z1-.13],[hang.extinguisher+.08,.6,z1-.14],.018,.018,{round:true})
  paper(.62,.42,(c,W,H)=>{c.fillStyle='#fdfdf9';c.fillRect(0,0,W,H);c.fillStyle='#0d4f8b';c.fillRect(0,0,W,H*.17);text(c,'START-UP',W/2,H*.09,H*.1,'#fff');(sheet??['1  Track walk done, LOCKOUT switch ON','2  Main disconnect ON','3  PLC, lift, tires and floor, air ON','4  Wait for RUN, READY and 100 PSI','5  PANEL POWER at the desk','Close down in reverse, then lock out here.']).forEach((t,i)=>text(c,t,W*.045,H*(.27+i*.13),H*.062,i===5?'#b3141a':'#1a1a1a','bold','left'))},hang.sheet,1.35,z1-.012,{ry:pi,px:1300})
  paper(.5,.34,(c,W,H)=>{c.fillStyle='#c4161c';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.fillRect(W*.03,H*.33,W*.94,H*.62);text(c,'DANGER',W/2,H*.17,H*.24,'#fff');text(c,'LOCK OUT AND TAG OUT',W/2,H*.52,H*.105);text(c,'BEFORE ANYBODY GOES',W/2,H*.68,H*.095);text(c,'ON THE TRACK',W/2,H*.81,H*.095)},hang.danger,1.4,z1-.012,{ry:pi,px:1100})
  // A shelf with the log book.
  B(flat,galv,hang.shelf,1.02,z1-.13,.55,.02,.24);const book=B(flat,0x1f3a2a,hang.shelf-.05,1.045,z1-.14,.23,.025,.17);book.rotation.y=.12;B(flat,0xf3f1e8,hang.shelf+.17,1.034,z1-.13,.15,.004,.21,{shadow:false})
 }
 fuse(flat)
 // ---- The door, opening out beside the stairs.
 const leaf=new T.Group();leaf.position.set(wall+.005,0,door.z0+.02);leaf.userData.keep=true;root.add(leaf)
 {
  const w=door.z1-door.z0-.04,skin=M(0x6d7577,.55,.35)
  B(leaf,skin,0,.98,w/2,.045,1.86,w);B(leaf,steel,.035,1,w-.09,.03,.03,.09);B(leaf,steel,-.035,1,w-.09,.03,.03,.09)
  for(let k=0;k<6;k++)B(leaf,dark,.024,.3+k*.035,w/2,.004,.012,w*.6,{shadow:false})
  const sign=(ry,x)=>paper(.36,.27,(c,W,H)=>{c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#c4161c';c.fillRect(0,0,W,H*.3);text(c,'⚡ DANGER',W/2,H*.16,H*.19,'#fff');text(c,'ELECTRICAL ROOM',W/2,H*.45,H*.125);text(c,'480 VOLTS',W/2,H*.62,H*.125);text(c,'AUTHORIZED PERSONNEL ONLY',W/2,H*.83,H*.085,'#111')},x,1.45,w/2,{ry,in:leaf})
  sign(pi/2,.0245)
  // The frame and a bulkhead light over it.
  const frame=M(0x4c5254,.6,.35);for(const z of [door.z0-.01,door.z1+.01])B(root,frame,wall+.005,.96,z,.05,1.92,.05);B(root,frame,wall+.005,1.935,(door.z0+door.z1)/2,.05,.05,door.z1-door.z0+.07)
  B(root,new T.MeshStandardMaterial({color:0xfff3d6,emissive:0xffe2a8,emissiveIntensity:1.3}),wall+.05,2.04,(door.z0+door.z1)/2,.08,.09,.2,{shadow:false})
 }
 // ---- Drawing.
 const inPlan=p=>p.x>x0-.1&&p.x<wall+.1&&p.z>z0-.1&&p.z<z1+.1&&p.y<ceil+.05,inside=p=>inPlan(own(p))
 let open=0,spin=0
 const turned={}
 function paint(id,key,draw){const q=screens[id];if(q.key===key)return;q.key=key;draw(q.g,q.w,q.h);q.t.needsUpdate=true}
 const lcd=(c,W,H,on)=>{c.fillStyle=on?'#0e2a3d':'#15191b';c.fillRect(0,0,W,H)}
 function displays(s){
  const q=s.supply,r=q.ready,on=q.main,slow=Math.floor(s.time*4),flash=slow%2===0
  const amps=!on?0:Math.round((q.plc?2:0)+(r.lift===1?4+118*Math.min(1,Math.abs(s.chainV)/speeds.chain)*(s.trains.some(t=>t.phase==='lift')?1:.22):q.lift?9:0)+(q.tires?3:0)+(s.pumping?14:0)+(s.floor!==s.floorCmd?8:0))
  paint('main',on+'|'+amps,(c,W,H)=>{lcd(c,W,H,true);text(c,'480 V',W*.06,H*.27,H*.3,'#8fe0ff','bold','left');text(c,'60.0 Hz',W*.94,H*.27,H*.17,'#8fe0ff','bold','right');text(c,(on?amps:0)+' A',W*.06,H*.7,H*.3,'#8fe0ff','bold','left');text(c,on?'ON LINE':'OPEN',W*.94,H*.7,H*.17,on?'#7dffa9':'#ffb27d','bold','right')})
  // The controller's rack behind its window: a processor, the safety
  // processor and its input and output cards with the ride's own signals.
  const run=r.plc===1,feed=on&&q.plc,sig=run&&!control?[s.desk.power,s.run,s.liftRun,!s.estopIn,!s.latched,s.locked,s.floor>.995,s.floor<.005,s.tableHome,s.tableStored,!!s.stationTrain,!!s.waiting,s.frontGate==='open',s.frontGate==='closed',s.airBase>=lowAir,!!s.crest?.enabled,!!s.transfer.enabled,s.desk.mode==='auto',s.desk.mode==='manual',s.desk.mode==='transfer',s.desk.bypass,...s.crews.map(c=>!!s.panels[c.panel].enable),s.panels.backLoad.airGates,s.chainV>.1,...(s.fins??[]).map(f=>f>.5),...s.grips.map(f=>f>.5)]:[]
  if(!control)paint('plc',feed+'|'+run+'|'+(run?sig.map(Number).join(''):feed&&flash)+(run&&slow%8<4),(c,W,H)=>{
   c.fillStyle='#8c9091';c.fillRect(0,0,W,H);c.fillStyle='#6e7374';for(let y=0;y<H;y+=9)c.fillRect(0,y,W,1)
   const led=(x,y,k,col='#38e06c')=>{c.fillStyle=k?col:'#26302a';c.fillRect(x,y,7,7);if(k){c.fillStyle=col+'44';c.fillRect(x-3,y-3,13,13)}}
   let i=0
   for(const [y,n] of [[.06,7],[.53,7]]){
    const top=H*y,h=H*.36,w=W*.92/n
    c.fillStyle='#b9bdbd';c.fillRect(W*.03,top-8,W*.94,5)
    for(let k=0;k<n;k++){
     const x=W*.04+k*w,cpu=y<.5&&k<3
     c.fillStyle=k===2&&cpu?'#a3222a':'#2b3033';c.fillRect(x,top,w-4,h);c.fillStyle='#3a4145';c.fillRect(x+3,top+h*.45,w-10,h*.5)
     if(cpu){c.fillStyle='#d9dcdc';c.font='bold 11px Arial';c.textAlign='center';c.fillText(['POWER','PLC','SAFETY'][k],x+(w-4)/2,top+14);led(x+10,top+28,k?run||feed&&flash:feed,k&&!run?'#e2412e':'#38e06c');if(k){led(x+24,top+28,run&&slow%8<4,'#e8b83a');c.fillStyle=feed?'#ff6b3d':'#331a12';c.font='bold 11px monospace';c.fillText(run?'RUN':feed?'BOOT':'',x+(w-4)/2,top+54)}}
     else for(let a=0;a<2;a++)for(let b=0;b<8;b++)led(x+9+a*15,top+12+b*(h*.42/8),run&&!!sig[i++%Math.max(1,sig.length)])
     // The wiring out of each card.
     c.strokeStyle=['#2a5caa','#b8322a','#d8d8d0'][k%3];c.lineWidth=1.5;for(let a=0;a<5;a++){c.beginPath();c.moveTo(x+8+a*7,top+h*.9);c.lineTo(x+8+a*7,top+h+H*.05);c.stroke()}
    }
    c.fillStyle='#c9ccca';c.fillRect(W*.03,top+h+H*.05,W*.94,H*.045);c.fillStyle='#9ea2a0';for(let x=W*.04;x<W*.96;x+=8)c.fillRect(x,top+h+H*.05,2,H*.045)
   }
   c.fillStyle='#ffffff14';c.beginPath();c.moveTo(W*.1,0);c.lineTo(W*.35,0);c.lineTo(W*.05,H);c.lineTo(0,H);c.lineTo(0,H*.3);c.fill()
  })
  const vfd=on&&q.lift,bus=Math.round(r.lift>=1?648:648*(1-Math.exp(-r.lift*3.2))),hz=(60*Math.abs(s.chainV)/(speeds.release??speeds.chain)).toFixed(1)
  paint('lift',vfd+'|'+bus+'|'+hz+(r.lift<1&&flash),(c,W,H)=>{lcd(c,W,H,vfd);if(!vfd)return;const l=(t,y,z,k='#d7efff')=>text(c,t,W*.08,H*y,H*z,k,'bold','left');l('LIFT CHAIN',.12,.09,'#8fc6e6');l(hz+' Hz',.34,.17);l('DC '+bus+' V',.56,.1);l(r.lift<1?'CHARGING':s.crest?.isolated?'ISOLATED':+hz>0?'RUNNING':'READY',.82,.115,r.lift<1?'#ffd36b':'#7dffa9')})
  const bank=(id,on,names,speed)=>paint(id,on+'|'+(r[id]<1&&flash)+'|'+(r[id]>=1)+speed,(c,W,H)=>{
   c.fillStyle='#8c9091';c.fillRect(0,0,W,H)
   names.forEach((n,i)=>{const w=W/names.length,x=i*w+4;c.fillStyle='#24282b';c.fillRect(x,H*.05,w-8,H*.78);c.fillStyle='#120605';c.fillRect(x+5,H*.13,w-18,H*.17);if(on)text(c,r[id]<1?(flash?'----':''):+speed[i]?speed[i]:'rdy',x+(w-8)/2,H*.22,H*.12,'#ff4a2e');c.fillStyle='#3b4145';c.fillRect(x+7,H*.4,w-22,H*.36);text(c,n,x+(w-8)/2,H*.915,H*.066,'#111')})
  })
  const names=drives?.names??['DT1','DT2','TABLE','DT3','DT4','FLOOR'],rolling=!drives&&s.trains.find(t=>['advance','depart','shunt','br2'].includes(t.phase)&&Math.abs(t.v)>.01)
  const speed=(drives?drives.speed(s):[rolling&&rolling.phase!=='br2'?rolling.v:0,rolling?rolling.v:0,s.table.moving?1:0,rolling?.phase==='br2'?rolling.v:0,rolling?.phase==='br2'?rolling.v:0,s.floor!==s.floorCmd?1.2:0]).map(v=>(Math.abs(v)*18).toFixed(1))
  bank('tires',on&&q.tires,names,speed)
  if(screens.sam)bank('sam',on&&q.sam,drives.sam.names,drives.sam.speed(s).map(v=>(Math.abs(v)*50).toFixed(1)))
 }
 // The PLC cabinet's contents, made when somebody first comes in.
 let racks=null
 const fill=()=>{racks=control.build({width:hole.x1-hole.x0,height:hole.y1-hole.y0,depth:front-z0-.065});racks.root.position.set(hole.x0,hole.y0,z0+.066);racks.root.userData.keep=true;inner.add(racks.root);racks.root.updateMatrixWorld(true)}
 const target=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,0,1),-(front+.04)),hit=V(),eyeAt=V(),back=half&&new T.Matrix4().makeRotationY(pi).setPosition(half.x,0,half.z).invert()
 return {
  root,inside,
  // ppl: whoever is near enough to go through the door ({x,y,z}).
  update(s,cam,ms,ppl){
   const near=ppl.some(p=>{if(!p||(p.y??9)>=1)return false;const q=own(p);return Math.hypot(q.x-wall,q.z-(door.z0+door.z1)/2)<1.35}),see=own(cam.position)
   open+=((near?1:0)-open)*(1-Math.exp(-ms/300));leaf.rotation.y=1.6*open*open*(3-2*open)
   const here=inside(cam.position);inner.visible=here||open>.02&&see.y<4&&Math.hypot(see.x-wall,see.z-5.3)<14
   if(!inner.visible)return here
   const q=s.supply,r=q.ready,on=q.main,flash=Math.floor(s.time*2.5)%2===0
   for(const [id,h] of Object.entries(handles)){
    const to=q[id]?0:h.main?pi:pi/2;turned[id]??=to;turned[id]+=(to-turned[id])*(1-Math.exp(-ms/70))
    // The main swings over through the front, the rest turn on the spot.
    if(h.main){h.g.rotation.x=0;h.g.scale.y=Math.cos(turned[id]);h.g.position.z=front+.035+.05*Math.sin(turned[id])}else h.g.rotation.z=turned[id]
   }
   Object.assign(lampOn,{line:true,plcOn:on&&q.plc,plcRun:r.plc===1,plcFault:r.plc===1&&s.alarms.length>0&&flash,liftOn:on&&q.lift,liftReady:r.lift===1,liftRun:r.lift===1&&s.chainV>.02,tiresOn:on&&q.tires,tiresReady:r.tires===1,samOn:on&&q.sam,samReady:r.sam===1,samRun:r.sam===1&&!!drives?.sam?.speed(s).some(Boolean),airOn:on&&q.air,pump:s.pumping,airLow:on&&q.air&&s.airBase<lowAir&&flash})
   for(const [k,m] of lamps)m.emissiveIntensity=lampOn[k]?1.5:0
   needle.rotation.z=(225-270*Math.min(160,s.airBase)/160)*pi/180
   if(s.pumping){spin+=ms*.02;wheel.rotation.z=spin;pump.position.y=floor+.0012*Math.sin(s.time*90)}
   if(control&&here){if(!racks)fill();racks.update(s,ms,control.ajar(s,ppl))}
   displays(s)
   return here
  },
  // The switch under a point of the picture.
  pick(nx,ny,cam){
   if(!inside(cam.position))return null
   target.setFromCamera(new T.Vector2(nx,ny),cam);if(back)target.ray.applyMatrix4(back)
   if(!target.ray.intersectPlane(plane,hit)||hit.distanceTo(eyeAt.copy(own(cam.position)))>3.2)return null
   let best=null,bd=1;for(const [id,x,y,rad] of where){const d=Math.hypot(hit.x-x,hit.y-y)/rad;if(d<bd){bd=d;best=id}}
   return best?{id:best,kind:'breaker'}:null
  },
  // What is behind the PLC cabinet's glass at a point of the picture, in words.
  read(nx,ny,cam,s){
   if(!racks||!inside(cam.position))return null
   target.setFromCamera(new T.Vector2(nx,ny),cam);return racks.label(target.ray,s)
  },
  // Where a hand goes for a switch.
  handle(id){const q=own({x:handleX(at(id)),z:front+.06});return V(q.x,eye,q.z)}
 }
}
