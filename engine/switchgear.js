// The cabinets in a coaster's power room: free-standing steel enclosures on a
// plinth, gray outside and white inside, each with a gasketed door on a long
// hinge, a swing handle, its disconnect and what belongs behind it. The PLC's
// opens at any time; the 480 volt ones are interlocked with their disconnect, as
// such cabinets are, and open only with it OFF. What is on and in them is a
// reconstruction of ordinary American ride control gear (REALISM.md); which ones
// a ride has, what they feed and do is its own (power.js). In the room's own plan
// (switchplan.js), meters.
import * as T from 'three'
import {operator,setLamp} from './ab800t.js'
import {plcCabinet} from './plccabinet.js'
import {pi,text,kit,atlas,duct,rail,contactor,protector,fuses,terminals,groundBar,module,smallDrive,phases,rnd} from './switchparts.js'

export const high=1.8,eye=1.26            // the enclosure on its plinth, the switches
const gray=0xa9afaf,white=0xdfe1dc,black=0x1b1d1f,rubber=0x101112,red=0xb3141a,steel=0xc6cacc
// By what a cabinet is: a bank holds the small drives of tires, a table, a
// floor. arm: a flange handle on the strip beside the door, otherwise a rotary
// one.
const make={
 main:{arm:true},plc:{vents:[.2,1.6]},lift:{arm:true,vents:[.2,1.62]},
 bank:{vents:[.2],window:{y:1.335,w:.66,h:.19,x:-.03}},air:{}
}

// frames: the cabinets by id with kind and door, from switchplan.js; titles and
// feeds: what is written on them and on the main's fuses; drives: a bank's
// drives by its id, {names,speed(s),servo}; full: the chain's top speed.
export function switchgear({root,flat,skin,sheet,light,plan,frames,titles,feeds,drives,io,lowAir,full}){
 const base=plan.floor+.1,F=plan.front+.012,body=plan.front-.012,back=plan.z0+.04,plate=back+.03
 const cab=Object.fromEntries(Object.entries(frames).map(([id,c])=>[id,{...c,...make[c.kind]}])),banks=Object.values(cab).filter(c=>c.kind==='bank').map(c=>c.id)
 // The handle of a door, or the edge of one that stands open.
 const latchAt=(id,open)=>{const c=cab[id],a=open?c.swing:0,w=c.door-.05;return {x:c.left+w*Math.cos(a),y:1.12,z:F+.04+w*Math.sin(a)}}
 const things={},lamps=[],lampOn={},screens={}
 const live=(parent,w,h,x,y,z,px,mapped)=>{
  const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const o=mapped??new T.Mesh(new T.PlaneGeometry(w,h).translate(x,y,z),new T.MeshBasicMaterial({map:t}));if(!mapped){o.userData.keep=true;parent.add(o)}
  return {g:c.getContext('2d'),w:c.width,h:c.height,t,key:'',mesh:o}
 }
 // ---- One enclosure with its door.
 for(const c of Object.values(cab)){
  const {id,kind,left,right,door:dw,flange}=c,dr=left+dw+.002,top=base+high,d=body-back,zm=(body+back)/2
  // Plinth, walls, the frame around the opening with its rain lip.
  flat.box('plain',0x1d2022,c.x,plan.floor+.05,zm-.012,c.w-.012,.1,d-.05);flat.box('zinc',0x8f9597,c.x,plan.floor+.004,body-.03,c.w-.004,.008,.05)
  for(const x of [left+.0012,right-.0012])flat.box('paint',gray,x,base+high/2,zm,.0024,high,d,.001)
  flat.box('paint',gray,c.x,top-.0012,zm,c.w-.008,.0024,d);flat.box('paint',gray,c.x,base+.0012,zm,c.w-.008,.0024,d);flat.box('paint',gray,c.x,base+high/2,back+.001,c.w-.008,high,.002)
  for(const x of [left+.0036,right-.0036])flat.box('plain',white,x,base+high/2,zm,.0018,high-.006,d-.004)
  flat.box('plain',white,c.x,top-.0036,zm,c.w-.012,.0018,d-.004);flat.box('plain',white,c.x,base+.0036,zm,c.w-.012,.0018,d-.004)
  const rim=.02,oy0=base+rim,oy1=top-rim
  flat.box('paint',gray,left+rim/2,base+high/2,body-.001,rim,high,.0026);flat.box('paint',gray,dr-rim/2,base+high/2,body-.001,rim,high,.0026)
  for(const y of [base+rim/2,top-rim/2])flat.box('paint',gray,(left+dr)/2,y,body-.001,dr-left,rim,.0026)
  // The rolled edge that meets the gasket.
  for(const x of [left+rim,dr-rim])flat.box('paint',0x9aa0a0,x,base+high/2,body+.003,.003,high-2*rim,.01);for(const y of [oy0,oy1])flat.box('paint',0x9aa0a0,(left+dr)/2,y,body+.003,dr-left-2*rim,.003,.01)
  if(flange)flat.box('paint',gray,(dr+right)/2,base+high/2,body+.0062,right-dr,high,.0125,.003)
  flat.box('plain',0xe8eae7,c.x,base+high/2,plate-.0015,c.w-.075,high-.09,.003);for(const x of [left+.06,right-.06])for(const y of [base+.07,top-.07])flat.cyl('metal',steel,'z',x,y,plate+.003,.008,.007,6)
  // Lifting eyes, and hubs where conduit comes in.
  for(const x of [left+.05,right-.05]){flat.cyl('zinc',steel,'y',x,top+.006,back+.06,.013,.012,12);flat.put('zinc',steel,new T.TorusGeometry(.017,.0045,8,20).translate(x,top+.028,back+.06))}
  // The door, on its own.
  const g=new T.Group();g.position.set(left,0,F-.004);g.userData.keep=true;root.add(g);const k=kit(g,skin,sheet),my=base+high/2,dh=high-.006
  const w=c.window,panel=(s,col,z,W,H,D,r)=>{
   if(!w)return k.box(s,col,dw/2,my,z,W,H,D,r)
   // Cut out around the window.
   const X=dw/2+(w.x??0),a=dw/2-W/2,b=dw/2+W/2,lo=my-H/2,hi=my+H/2;for(const [x0,x1,y0,y1] of [[a,b,lo,w.y-w.h/2],[a,b,w.y+w.h/2,hi],[a,X-w.w/2,w.y-w.h/2,w.y+w.h/2],[X+w.w/2,b,w.y-w.h/2,w.y+w.h/2]])k.box(s,col,(x0+x1)/2,(y0+y1)/2,z,x1-x0,y1-y0,D)
  }
  panel('paint',gray,-.007,dw-.003,dh,.022,.004);panel('plain',white,-.0186,dw-.036,dh-.036,.0016)
  for(const [x,y,w,h] of [[.017,my,.012,dh-.02],[dw-.018,my,.012,dh-.02],[dw/2,base+.014,dw-.03,.012],[dw/2,top-.014,dw-.03,.012]])k.box('plain',rubber,x,y,-.0215,w,h,.008,.003)
  // The long hinge, its knuckles, and the strap that grounds the door.
  for(let i=0;i<Math.floor(high/.05);i++)k.cyl('paint',i%2?0xacb2b2:gray,'y',.0005,base+.028+i*.05,.0065,.0062,.0485,10)
  k.wire(0x9a6a3a,[[.03,base+.32,-.022],[.05,base+.27,-.05],[.03,base+.24,-.075],[.008,base+.25,-.09]],.0036,{s:'metal',seg:6});k.cyl('metal',steel,'z',.03,base+.32,-.0225,.008,.006,6)
  for(const x of [dw*.3,dw*.7])if(kind!=='bank')k.box('plain',0xd2d5d0,x,my-.1,-.0215,.05,high*.7,.007,.002)
  // Three-point latch: the rod down the inside, its swing handle outside.
  for(const y of [base+.05,top-.05])k.cyl('metal',steel,'y',dw-.052,(y+1.12)/2,-.028,.0045,Math.abs(y-1.12),8);k.box('metal',steel,dw-.052,1.12,-.03,.04,.06,.012,.002)
  k.box('plain',black,dw-.05,1.12,.0075,.032,.2,.008,.006)
  const lever=new T.Group();lever.position.set(dw-.05,1.045,.013);lever.userData.keep=true;g.add(lever)
  {const l=kit(lever,skin,sheet);l.box('plain',0x24272a,0,.062,.0035,.021,.15,.013,.006);l.box('plain',0x141617,0,.11,.0108,.013,.045,.004,.002);l.cyl('metal',steel,'z',0,.018,.0105,.0085,.006,20);l.box('plain',0x0c0d0e,0,.018,.0138,.0016,.009,.001);l.done()}
  things[id]={...c,g,k,lever,open:0,turn:null,items:[]}
 }
 // ---- What the doors carry.
 // A filter fan or its grille: slanted slats in a gray frame.
 const vent=(k,x,y,w=.2,h=.2)=>{
  k.box('plain',0xc3c7c4,x,y,.0085,w,h,.011,.004);k.box('plain',0x2a2e30,x,y,.0144,w-.024,h-.024,.001)
  const n=9;for(let i=0;i<n;i++){const g=new T.BoxGeometry(w-.026,.017,.0022).rotateX(.62);k.put('plain',0xbcc1be,g.translate(x,y+(i-(n-1)/2)*(h-.032)/n,.0185))}
  k.box('plain',black,x,y,-.045,w*.82,h*.82,.05,.006);k.cyl('plain',0x0d0e0f,'z',x,y,-.072,w*.36,.004,28);for(const r of [.14,.22,.3])k.put('metal',steel,new T.TorusGeometry(w*r,.0014,5,28).translate(x,y,-.0755))
 }
 // The label the arc flash study leaves on every one of them.
 const arcFlash=(k,x,y,z,name,volts,cal,feet,ppe)=>k.face(x,y,z,.152,.102,3.4,(g,W,H)=>{
  g.fillStyle='#fdfdfb';g.fillRect(0,0,W,H);g.fillStyle='#ef7d11';g.fillRect(0,0,W,H*.25);text(g,'⚠ WARNING',W/2,H*.135,H*.17);text(g,'Arc Flash and Shock Hazard',W/2,H*.31,H*.075);text(g,'Appropriate PPE Required',W/2,H*.385,H*.065)
  g.fillStyle='#111';g.fillRect(W*.04,H*.435,W*.92,1.5);const l=(a,b,yy)=>{text(g,a,W*.05,H*yy,H*.058,'#111','left','normal');text(g,b,W*.95,H*yy,H*.062,'#111','right')}
  l('Flash Hazard Boundary',feet,.495);l('Incident Energy at 18 in',cal+' cal/cm²',.57);l('PPE Category',ppe,.645);l('Shock Hazard when door is open',volts,.72);l('Limited / Restricted Approach','42 in / 12 in',.795);g.fillRect(W*.04,H*.84,W*.92,1.5);text(g,name,W/2,H*.915,H*.075)
 })
 const caution=(k,x,y,z,lines,w=.11,h=.075)=>k.face(x,y,z,w,h,3.4,(g,W,H)=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,H*.32);text(g,'⚡ DANGER',W/2,H*.175,H*.21,'#fff');lines.forEach((t,i)=>text(g,t,W/2,H*(.46+i*.17),H*.125,'#111','center','bold',W*.92))},{key:'dan'+lines})
 const volts=(k,x,y,z,t='480 VOLTS')=>k.face(x,y,z,.13,.032,3.4,(g,W,H)=>{g.fillStyle='#f07a12';g.fillRect(0,0,W,H);text(g,t,W/2,H*.54,H*.62,'#111','center','bold',W*.92)},{key:'v'+t})
 const pocket=(k,x,y)=>{k.box('plain',0x9fa5a5,x,y,-.043,.3,.24,.004,.002);for(const s of [-1,1])k.box('plain',0x9fa5a5,x+s*.149,y,-.032,.003,.24,.024);k.box('plain',0x9fa5a5,x,y-.119,-.032,.3,.003,.024);k.box('plain',0xf2f0e6,x-.01,y+.06,-.033,.22,.29,.012);k.box('plain',0x2a4f7d,x+.02,y+.045,-.0385,.2,.28,.004);k.face(x+.02,y+.1,-.0408,.15,.06,2.6,(g,W,H)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,W,H);text(g,'ELECTRICAL',W/2,H*.32,H*.28);text(g,'DRAWINGS',W/2,H*.7,H*.28)},{ry:pi,key:'draw'})}
 // A pilot light with its legend plate; x, y on whatever carries it.
 const pilot=(id,parent,k,key,t,color,x,y,z)=>{
  k.face(x,y+.004,z+.0008,.042,.056,4,(g,W,H)=>{g.fillStyle='#d2d5d3';g.fillRect(0,0,W,H);g.strokeStyle='#5c6264';g.lineWidth=2;g.strokeRect(2,2,W-4,H-4);text(g,t,W/2,H*.115,H*.13,'#111','center','bold',W*.88)},{key:'pl'+t})
  const h=new T.Group();h.position.set(x,y-.002,z+.0008);parent.add(h);const o=operator(h,{type:'pilot',scale:.00092,color});o.mats=o.mats.map(light.lit);o.lensFace.material=o.mats[0];o.lensFace.userData.keep=true;lamps.push([key,o]);things[id].items.push(h)
 }
 const pilots={main:[['line','L1',null],['line','L2',null],['line','L3',null]],plc:[['plcOn','POWER',null],['plcRun','RUN','green'],['plcFault','FAULT','red']],lift:[['liftOn','POWER',null],['liftReady','READY','green'],['liftRun','RUN','amber']],air:[['airOn','POWER',null],['pump','PUMP','green'],['airLow','LOW AIR','red']]}
 for(const id of banks)pilots[id]=[[id+'On','POWER',null],[id+'Ready','READY','green']]
 const own={parent:root,k:flat}
 for(const [id,c] of Object.entries(things)){
  const {k,g,door:dw,left,right,flange,kind}=c,z=.0042,strip=flange?{x:c.switchX,z:body+.0126}:null,ty=base+high-.12,tx=c.vents?.[1]?(.27+dw)/2:dw/2,tw=Math.min(.46,c.vents?.[1]?dw-.33:dw-.16)
  k.tag(titles[id][0],tx,ty,z,tw,.052);k.tag(titles[id][1],tx,ty-.05,z,tw*.8,.026,{colors:['#e8e8e2','#16181a'],back:0xd8d8d2})
  const list=pilots[id],[P,pk,px,pz]=strip&&id==='plc'?[root,flat,strip.x,strip.z]:[g,k,id==='main'?.17:dw-.2,z]
  list.forEach(([key,t,color],i)=>pilot(id,P,pk,key,t,color??'clear',px+(i-(list.length-1)/2)*.062,id==='main'?eye+.2:eye+.21,pz))
  for(const y of c.vents??[])vent(k,kind==='bank'?dw/2:.16,base+y)
  if(id!=='plc'){arcFlash(k,id==='air'?dw-.17:.14,id==='air'?.72:id==='main'?.96:kind==='bank'?.78:1.52,z,titles[id][0],'480 VAC',{main:'7.4',lift:'4.6',bank:'2.1',air:'1.3'}[kind],{main:'4 ft 1 in',lift:'3 ft 2 in',bank:'2 ft 0 in',air:'1 ft 6 in'}[kind],{main:'2',lift:'2',bank:'1',air:'1'}[kind]);volts(k,tx,ty-.095,z)}
  else{caution(k,.17,1.24,z,['120 V INSIDE','AUTHORIZED','PERSONNEL ONLY']);volts(k,tx,ty-.095,z,'120 VOLTS')}
  // The maker's plate and the shop's mark.
  k.face(dw-.16,base+.12,z,.11,.05,3.4,(q,W,H)=>{q.fillStyle='#b9bdbc';q.fillRect(0,0,W,H);q.strokeStyle='#444';q.lineWidth=2;q.strokeRect(4,4,W-8,H-8);text(q,'INDUSTRIAL CONTROL PANEL',W/2,H*.2,H*.13);[['ENCL.','TYPE 12'],['SCCR','65 kA'],['DWG','E-'+(101+Object.keys(cab).indexOf(id))]].forEach(([a,b],i)=>{text(q,a,W*.1,H*(.42+i*.19),H*.12,'#222','left','normal');text(q,b,W*.9,H*(.42+i*.19),H*.13,'#111','right')})})
 }
 // Pilots' wiring gathered along the inside of each door to its hinge.
 for(const [id,{k,door:dw}] of Object.entries(things)){
  if(id!=='plc'){const y=eye+.2,px=id==='main'?.17:dw-.2,n=pilots[id].length;for(let i=0;i<n;i++){const x=px+(i-(n-1)/2)*.062;k.box('plain',0x24272a,x,y,-.035,.04,.045,.03,.003);k.box('plain',0xb4b9b9,x,y,-.054,.036,.04,.01,.002);for(const s of [-1,1])k.wire([0xb3221c,0x1f4f9c][(s+1)/2],[[x+s*.01,y-.02,-.055],[x+s*.012-.01,y-.05,-.05],[x-.05,y-.07,-.036]],.0011)}
   k.wire(0x1a1c1e,[[px+.05,y-.068,-.034],[dw*.4,y-.075,-.034],[.075,y-.08,-.034],[.05,y-.11,-.034],[.045,y-.4,-.034],[.03,y-.5,-.06],[.004,y-.52,-.1]],.0075)}
  else{pocket(k,dw*.5,1.02);k.wire(0x1a1c1e,[[.2,base+1.6,-.04],[.1,base+1.55,-.034],[.05,base+1.4,-.034],[.045,base+.9,-.034],[.03,base+.8,-.06],[.004,base+.78,-.1]],.0075)
   k.face(dw*.5,1.42,-.0196,.26,.17,2.6,(g,W,H)=>{g.fillStyle='#f6f6f1';g.fillRect(0,0,W,H);text(g,'RACK LAYOUT',W/2,H*.09,H*.08);[0,1].forEach(r=>{for(let i=0;i<14;i++){g.fillStyle=i?'#dfe5ea':'#c9ccc9';g.fillRect(W*(.04+i*.0665),H*(.18+r*.4),W*.06,H*.28);g.strokeStyle='#333';g.strokeRect(W*(.04+i*.0665),H*(.18+r*.4),W*.06,H*.28);if(i)text(g,String(i-1),W*(.07+i*.0665),H*(.32+r*.4),H*.055)}text(g,r?'SAFETY I/O':'RIDE CONTROLLER',W*.04,H*(.515+r*.4),H*.05,'#111','left')})},{ry:pi})}
 }
 // The programming port on the PLC's door, so that a laptop needs no open door.
 {const {k,door:dw}=things.plc,x=dw*.62,y=1.3;k.box('plain',0x2a2d30,x,y,.008,.105,.105,.012,.006);k.box('plain',0x3a3f43,x,y,.0165,.09,.09,.008,.005);k.cyl('metal',steel,'z',x+.033,y,.0215,.007,.004,14);k.tag('PROGRAMMING PORT',x,y+.068,.0042,.11,.02);k.tag('120 VAC  5 A MAX',x,y-.068,.0042,.11,.018,{colors:['#e8e8e2','#16181a'],back:0xd8d8d2});k.box('plain',black,x,y,-.05,.08,.08,.06,.003);k.wire(0x2a5caa,[[x-.02,y-.03,-.08],[x-.06,y-.16,-.04],[x-.3,y-.2,-.034],[.08,y-.2,-.036],[.05,y-.3,-.04]],.003)}
 // The power meter on the main's door.
 {const {k,g,door:dw}=things.main,x=dw*.6,y=1.32;k.box('plain',0x202326,x,y,.0125,.118,.118,.017,.005);k.box('plain',0x2d3135,x,y,.0215,.108,.108,.004,.003);for(let i=0;i<4;i++)k.cyl('plain',0x575e63,'z',x+(i-1.5)*.022,y-.04,.0245,.006,.004,14);k.face(x,y+.0465,.0238,.09,.009,5,(q,W,H)=>{q.fillStyle='#2d3135';q.fillRect(0,0,W,H);text(q,'PowerMonitor 5000',W/2,H/2,H*.8,'#dfe2e2')});screens.main=live(g,.088,.058,x,y+.009,.0238,3600);k.box('plain',black,x,y,-.05,.1,.1,.06,.004)}
 // The keypad and screen of the lift's drive on its door.
 {const {k,g,door:dw}=things.lift,x=dw*.36,y=1.24;k.box('plain',0x1c1f22,x,y,.0105,.096,.178,.013,.007);k.face(x,y-.043,.0173,.08,.075,4.4,(q,W,H)=>{q.fillStyle='#1c1f22';q.fillRect(0,0,W,H);const b=(X,Y,t,c='#4b5257')=>{q.fillStyle=c;q.beginPath();q.roundRect(W*X-W*.12,H*Y-H*.09,W*.24,H*.18,5);q.fill();text(q,t,W*X,H*Y,H*.09,'#fff')};b(.18,.12,'ESC');b(.5,.12,'▲');b(.82,.12,'7 8 9');b(.18,.37,'◀');b(.5,.37,'5');b(.82,.37,'▶');b(.18,.62,'JOG');b(.5,.62,'▼');b(.82,.62,'⏎');b(.28,.88,'STOP','#b3201c');b(.72,.88,'START','#2f9e4f')});screens.lift=live(g,.074,.062,x,y+.042,.0174,4200);k.face(x,y+.0805,.0173,.074,.009,5,(q,W,H)=>{q.fillStyle='#1c1f22';q.fillRect(0,0,W,H);text(q,'Allen-Bradley',W/2,H/2,H*.85,'#d8dbdb')});k.box('plain',black,x,y,-.04,.08,.15,.04,.004);caution(k,x,.98,.0042,['CAPACITORS HOLD','650 V DC. WAIT 5','MINUTES AFTER OFF'],.13,.09)}
 // The gauge of the brake air, let into its cabinet's door.
 const gauge={x:.3,y:1.3,r:.064},needle=new T.Group()
 {const {k,g}=things.air,{x,y,r}=gauge
  k.turn('metal',0xd3d6d8,x,y,.004,[[r+.014,0],[r+.014,.006],[r+.011,.016],[r+.004,.02],[r,.018],[r,.004],[0,.004]],48)
  k.face(x,y,.0086,r*2,r*2,4.4,(c,W,H)=>{
   c.fillStyle='#fbfbf7';c.fillRect(0,0,W,H);const A=p=>(-225+270*p/160)*pi/180;c.lineWidth=W*.045;c.strokeStyle='#2e9d56';c.beginPath();c.arc(W/2,H/2,W*.36,A(lowAir),A(130));c.stroke();c.strokeStyle='#c4261d';c.beginPath();c.arc(W/2,H/2,W*.36,A(0),A(lowAir));c.stroke()
   c.strokeStyle='#111';for(let p=0;p<=160;p+=5){const a=A(p),r0=p%20?p%10?.42:.4:.365;c.lineWidth=p%20?2:4;c.beginPath();c.moveTo(W/2+Math.cos(a)*W*.45,H/2+Math.sin(a)*W*.45);c.lineTo(W/2+Math.cos(a)*W*r0,H/2+Math.sin(a)*W*r0);c.stroke();if(!(p%20))text(c,String(p),W/2+Math.cos(a)*W*.285,H/2+Math.sin(a)*W*.285,W*.075)}
   text(c,'PSI',W/2,H*.69,W*.08);text(c,'BRAKE AIR',W/2,H*.8,W*.055)
  })
  k.cyl('metal',steel,'z',x,y,-.04,.05,.05,24);k.wire(0xc07a45,[[x,y-.03,-.06],[x-.02,y-.09,-.07],[x-.14,y-.2,-.045],[.03,y-.32,-.06],[.006,y-.35,-.1]],.0032,{s:'metal'});k.tag('BRAKE AIR PRESSURE',x,y+.1,.0042,.17,.022)
  needle.position.set(x,y,.0125);needle.userData.keep=true;g.add(needle);const n=kit(needle,skin,sheet);n.box('plain',red,.018,0,0,.07,.0034,.0014);n.cyl('plain',black,'z',0,0,.0012,.0065,.004,16);n.done()
  const o=new T.Mesh(new T.CircleGeometry(r,40).translate(x,y,.019),light.lit(skin.clear));o.userData.keep=true;o.renderOrder=3;g.add(o)
 }
 // The window in a bank's door.
 for(const id of banks){const {k,window:{y,w,h,x:off},door:dw}=things[id],x=dw/2+off;k.box('clear',0xffffff,x,y,-.004,w,h,.004);for(const [X,Y,a,b] of [[x,y+h/2+.011,w+.044,.022],[x,y-h/2-.011,w+.044,.022],[x-w/2-.011,y,.022,h],[x+w/2+.011,y,.022,h]])k.box('plain',rubber,X,Y,-.006,a,b,.03,.004)}
 // ---- The disconnects.
 for(const [id,c] of Object.entries(things)){
  const {k,g,flange,left,arm:lever}=c,P=flange?root:g,q=flange?flat:k,x=flange?c.switchX:c.switchX-left,z=flange?body+.0125:.004,h=new T.Group();h.userData.keep=true
  if(lever){
   // The flange handle: up is ON, over the front and down is OFF; it points
   // at the word.
   const n=id==='main'?1.15:1;q.box('plain',0x2a2d30,x,eye,z+.007,.092*n,.47*n,.014,.008);q.box('plain',0x1a1c1e,x,eye,z+.021,.044*n,.13*n,.03,.01)
   for(const [t,y,col] of [['ON',.201,'#0b7a34'],['OFF',-.201,'#c4161c']])q.face(x,eye+y*n,z+.0143,.05*n,.032*n,4,(g,W,H)=>{g.fillStyle=col;g.fillRect(0,0,W,H);text(g,(t==='ON'?'I  ':'O  ')+t,W/2,H*.53,H*.62,'#fff','center','bold',W*.9)},{key:'fl'+t})
   for(const y of [-.226,.226])q.cyl('metal',steel,'z',x,eye+y*n,z+.0148,.006,.003,14)
   h.position.set(x,eye,z+.026);const l=kit(h,skin,sheet);l.cyl('plain',0x1a1c1e,'x',0,0,0,.019*n,.052*n,20);for(const s of [-1,1])l.box('metal',steel,s*.02*n,.055*n,0,.005,.11*n,.02,.002);l.box('plain',red,0,.125*n,0,.05*n,.1*n,.026,.011);l.done()
  }else{
   // The rotary one: a red knob in a yellow plate, a quarter turn.
   q.box('plain',0xe2b400,x,eye,z+.004,.09,.09,.008,.008);q.face(x,eye,z+.0083,.084,.084,4,(g,W,H)=>{g.fillStyle='#e6b800';g.fillRect(0,0,W,H);text(g,'I ON',W/2,H*.085,H*.12,'#241f05');g.save();g.translate(W*.085,H/2);g.rotate(-pi/2);text(g,'O OFF',0,0,H*.12,'#241f05');g.restore()},{key:'rot'})
   q.turn('plain',0xd6a900,x,eye,z+.008,[[.034,0],[.034,.004],[.031,.006],[.029,.006]],32)
   h.position.set(x,eye,z+.012);const l=kit(h,skin,sheet);l.turn('plain',red,0,0,0,[[.028,0],[.028,.008],[.025,.012],[0,.012]],32);l.box('plain',red,0,0,.022,.017,.058,.026,.006);l.box('plain',0xf4f4ee,0,.021,.0354,.003,.012,.0008);l.done()
  }
  P.add(h);c.knob=h;c.z=z
  if(flange)q.tag('DISCONNECT',x,eye-(lever?id==='main'?.29:.255:.075),z,.1,.022)
 }
 caution(flat,things.plc.switchX,.62,body+.0126,['LINE SIDE LIVE','WITH THE SWITCH','OFF']);caution(flat,things.main.switchX,.66,body+.0126,['LINE SIDE LIVE','WITH THE SWITCH','OFF'])
 // ---- What is behind the doors.
 const inside={}
 const fill=id=>{
  const c=things[id],p=new T.Group();p.userData.keep=true;root.add(p);inside[id]={p}
  if(id==='plc'){
   const w=c.door-.044,h=high-.05,racks=plcCabinet({width:w,height:h,depth:.4,bare:true,...io});racks.root.position.set(c.left+.022,base+.025,plate);racks.root.userData.keep=true;p.add(racks.root);light.light(racks.root);root.updateMatrixWorld(true);inside[id].racks=racks
   // Behind the strip: the switch's body, its rod and the cabinet's own feed.
   const s=sheet2(),k=kit(p,skin,s),x=c.switchX;module(k,plate,x-.01,eye,.11,.16,.12,['Allen-Bradley','194R','30 A'],{color:black,ink:'#dfe2e2'});k.cyl('metal',steel,'z',x,eye,plate+.23,.005,.24,8);terminals(k,plate,x-.12,x+.1,.62,1);duct(k,plate,x-.02,1.02,.2,.04);k.done();light.light(p);return
  }
  const s=sheet2(c.kind==='bank'?4096:2048),k=kit(p,skin,s),b=plate,x0=c.left+.04,x1=c.right-.04
  if(id==='main'){
   const X=c.switchX-.13,feet=(y,r)=>[0,1,2].map(i=>[X+(i-1)*.045,y,r])
   k.box('plain',0x202326,X,1.43,b+.055,.15,.33,.11,.006);k.box('plain',0x2c3034,X,1.43,b+.113,.13,.15,.008,.003);k.box('plain',black,X,1.43,b+.13,.02,.05,.03,.004)
   k.face(X,1.545,b+.1104,.12,.05,3.2,(g,W,H)=>{g.fillStyle='#202326';g.fillRect(0,0,W,H);text(g,'Allen-Bradley  140G',W/2,H*.3,H*.3,'#e4e6e6');text(g,'400 A   65 kA   480 V',W/2,H*.72,H*.24,'#cfd2d2')})
   k.cyl('metal',steel,'x',(X+c.switchX)/2+.02,1.43,b+.16,.006,c.switchX-X,8);k.box('zinc',steel,c.switchX,1.35,b+.24,.05,.26,.2,.004)
   // The utility's cables at the top behind their clear cover, and out below.
   for(const [i,[x]] of feet().entries()){for(const [y,s] of [[1.615,1],[1.245,-1]]){k.box('metal',0xc2c6c8,x,y,b+.05,.03,.05,.03,.003);k.cyl('metal',0x3a3f42,'z',x,y,b+.067,.008,.004,6);k.wire(0x17191b,s>0?[[x,1.62,b+.05],[x,1.72,b+.06],[x+.01*i,1.82,b+.1],[c.x+(i-1)*.05,base+high,b+.14]]:[[x,1.24,b+.05],[x,1.17,b+.06],[x-.02,1.12,b+.06],[x-.005,1.07,b+.05]],.0125,{n:16});k.cyl('plain',phases[i],'y',x,y+s*.055,b+.052,.0142,.03,14)}}
   k.box('clear',0xffffff,X,1.665,b+.135,.2,.2,.004);caution(k,X+.02,1.68,b+.1375,['LINE SIDE LIVE'],.09,.05)
   // Distribution block and the four branches' fuses.
   k.box('plain',black,X,1.02,b+.02,.19,.13,.04,.004);for(let i=0;i<3;i++){const x=X+(i-1)*.058;k.box('metal',0xc2c6c8,x,1.02,b+.055,.042,.1,.035,.003);for(const s of [-1,1])for(const e of [-1,1])k.cyl('metal',0x3a3f42,'z',x+e*.01,1.02+s*.03,b+.0735,.0055,.003,6)}
   duct(k,b,x0+.29,1.22,1.12,.045,{up:true})
   const fx=x0+.13;feeds.forEach(([t,y,n],i)=>{fuses(k,b,fx,y,t,n);for(let j=0;j<3;j++){const x=fx+(j-1)*.044*n;k.wire(0x17191b,[[x,y+.06*n,b+.04],[x,y+.082*n,b+.045],[x0+.262,y+.088*n,b+.04+j*.006]],n>1?.006:.0032);k.wire(0x17191b,[[x,y-.06*n,b+.04],[x-.004,y-.09*n,b+.03],[x0+.262,y-.1*n,b+.03+j*.006]],n>1?.006:.0032)}})
   for(let i=0;i<9;i++)k.wire(0x17191b,[[X+(i%3-1)*.058,.965,b+.05],[X+(i%3-1)*.058,.92,b+.05],[x0+.31,.9-.01*i,b+.045]],.0045)
   // The transformer that makes 120 volts, its fuses, the surge arrester.
   k.box('zinc',0x4a4f52,x0+.13,.6,b+.08,.19,.16,.13,.004);k.box('plain',0x8a4a1e,x0+.13,.6,b+.08,.115,.1,.19,.012);k.box('plain',0xd9c27a,x0+.13,.6,b+.08,.117,.03,.192,.012);k.face(x0+.13,.6,b+.1765,.09,.06,3,(g,W,H)=>{g.fillStyle='#f3f1e8';g.fillRect(0,0,W,H);text(g,'CPT-1   2 kVA',W/2,H*.3,H*.22);text(g,'480 V : 120 V',W/2,H*.66,H*.2)})
   for(let i=0;i<4;i++)k.wire([0x17191b,0x17191b,0xb3221c,0xe9e9e2][i],[[x0+.08+i*.032,.68,b+.12],[x0+.08+i*.032,.73,b+.1],[x0+.24,.76,b+.05]],.0026)
   module(k,b,X-.02,.74,.1,.12,.08,['Allen-Bradley','SURGE','PROTECTOR','480 V']);module(k,b,X+.1,.74,.06,.12,.07,['Allen-Bradley','CB','20 A'],{color:black,ink:'#fff'})
   groundBar(k,b,c.x-.04,.36,.4,12);for(let i=0;i<4;i++)k.wire([0x17191b,0x17191b,0xd9822b,0x17191b][i],[[x0+.31,.68,b+.04],[x0+.32+i*.03,.56,b+.07],[x0+.34+i*.05,.4,b+.12],[x0+.34+i*.05,base,b+.14]],i?.009:.013)
  }else if(id==='lift'){
   const x=x0+.235,y=1.26,w=.36,h=.84,D=.29
   k.box('plain',0x2b2f33,x,y,b+D/2,w,h,D,.012);k.box('plain',0x373c41,x,y+.06,b+D+.008,w*.9,h*.78,.022,.01);k.box('plain',0x1a1c1f,x,y-.35,b+D+.002,w*.86,.12,.014,.006)
   for(let i=0;i<11;i++)for(const s of [-1,1])k.box('plain',0x0c0d0e,x+(i-5)*.03,y+s*(h/2+.0003),b+D*.55,.018,.0014,D*.7);for(let i=0;i<7;i++)k.box('plain',0x15171a,x,y-.31-i*.013,b+D+.0095,w*.74,.005,.002)
   for(const s of [-1,1]){k.box('zinc',0x9da3a6,x+s*(w/2+.018),y,b+.012,.036,h*1.04,.006);for(const e of [-1,1])k.cyl('metal',steel,'z',x+s*(w/2+.022),y+e*h*.49,b+.018,.008,.008,6)}
   k.box('plain',0x101214,x,y+.2,b+D+.022,.1,.17,.012,.006);screens.drive={mesh:new T.Mesh(new T.PlaneGeometry(.076,.064).translate(x,y+.24,b+D+.0284),screens.lift.mesh.material)};p.add(screens.drive.mesh);for(let i=0;i<9;i++)k.cyl('plain',i===8?0x2f9e4f:i===6?0xb3201c:0x596065,'z',x+(i%3-1)*.026,y+.178-Math.floor(i/3)*.022,b+D+.029,.0075,.004,12)
   k.face(x,y+.375,b+D+.0195,w*.8,.045,3,(g,W,H)=>{g.fillStyle='#373c41';g.fillRect(0,0,W,H);text(g,'Allen-Bradley',W*.03,H*.5,H*.4,'#e9ebeb','left');text(g,'PowerFlex 755',W*.97,H*.5,H*.34,'#c8ccce','right')})
   k.face(x,y-.08,b+D+.0195,w*.6,.13,2.6,(g,W,H)=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,H*.26);text(g,'⚡ DANGER',W/2,H*.14,H*.19,'#fff');['LIFT CHAIN MOTOR   250 HP','DC BUS 650 V','WAIT 5 MINUTES AFTER OFF','THEN MEASURE'].forEach((t,i)=>text(g,t,W/2,H*(.37+i*.17),H*.115))})
   fuses(k,b,c.switchX-.06,1.66,'FU1  300 A',1.5);contactor(k,b,c.switchX-.06,1.36,'M1',1.7);duct(k,b,c.switchX-.06,1.24,.2,.036);module(k,b,c.switchX-.06,1.13,.16,.13,.1,['Allen-Bradley','BRAKE CHOPPER','650 V DC']);module(k,b,c.switchX-.1,.95,.045,.1,.11,['A-B','SAFE','OFF'],{color:0x8f1d20,ink:'#fff'});module(k,b,c.switchX-.035,.95,.06,.1,.1,['Allen-Bradley','PS','24 V'])
   for(let i=0;i<3;i++){const a=c.switchX-.06+(i-1)*.066;k.wire(0x17191b,[[a,1.75,b+.05],[a,1.8,b+.08],[a+.01,base+high,b+.12]],.0095);k.wire(0x17191b,[[a,1.56,b+.05],[a+.004*(i-1),1.49,b+.06],[c.switchX-.06+(i-1)*.025,1.43,b+.1]],.0095);k.cyl('plain',phases[i],'y',a,1.775,b+.062,.0108,.022,12)}
   // The line reactor on the floor of the cabinet: three coils on their iron.
   const rx=x,ry=.4;for(const s of [-1,1])k.box('zinc',0x5a6063,rx,ry+s*.125,b+.13,.34,.04,.11,.003);for(let i=0;i<3;i++){const a=rx+(i-1)*.112;k.box('zinc',0x5a6063,a,ry,b+.13,.036,.22,.1);k.box('plain',0x7a4420,a,ry,b+.13,.088,.19,.17,.02);for(let j=0;j<7;j++)k.box('plain',0xb58a4a,a,ry-.075+j*.025,b+.13,.0895,.004,.1715,.002);k.box('metal',0xc07a45,a,ry+.16,b+.2,.02,.05,.004);k.wire(0x17191b,[[a,ry+.17,b+.205],[a,ry+.27,b+.2],[a,y-h/2+.03,b+.16]],.0095)}
   k.face(rx,ry-.125,b+.1855,.12,.034,3,(g,W,H)=>{g.fillStyle='#e8e8e2';g.fillRect(0,0,W,H);text(g,'LINE REACTOR 3%',W/2,H*.52,H*.44)})
   terminals(k,b,c.switchX-.14,c.right-.05,.62,1);for(let i=0;i<4;i++)k.wire(0xe07a1f,[[x-.1+i*.03,y-h/2+.02,b+.24],[x+.06+i*.02,.7,b+.27],[c.switchX-.12+i*.04,.4,b+.2],[c.switchX-.12+i*.04,base,b+.18]],i<3?.011:.007);groundBar(k,b,c.switchX-.05,.36,.18,6)
  }else if(c.kind==='bank'){
   const names=drives[id].names,n=names.length,px=(x1-x0-.12)/n,X=i=>x0+.06+(i+.5)*px,m=(x0+x1)/2,l=x1-x0
   duct(k,b,x0+.02,(base+1.86)/2+.08,1.55,.034,{up:true});duct(k,b,x1-.02,(base+1.86)/2+.08,1.55,.034,{up:true});for(const y of [1.845,1.5,1.13,.8])duct(k,b,m,y,l-.09,.042)
   rail(k,b,x0+.05,x1-.05,1.67);const shown=[]
   for(let i=0;i<n;i++){
    const x=X(i);protector(k,b,x-.027,1.67,'Q'+(i+1));contactor(k,b,x+.022,1.67,'K'+(i+1));shown.push(smallDrive(k,b,x,1.315,names[i]))
    for(let j=0;j<3;j++){const a=x+(j-1)*.017;k.lead(0x17191b,[[a,1.52,b+.05],[a,1.545,b+.062],[a,1.62,b+.062]],.0016);k.lead(0x17191b,[[a-.02,1.718,b+.062],[a-.02,1.825,b+.055]],.0016);k.lead(0x17191b,[[a,1.415,b+.07],[a,1.48,b+.055]],.0016);k.lead(0xe07a1f,[[a,1.217,b+.07],[a,1.15,b+.055]],.0018)}
    k.wire(0x7a5aa8,[[x+.03,1.22,b+.13],[x+.034,1.19,b+.14],[x+.036,1.15,b+.06]],.0024)
   }
   screens[id]={...live(p,.6,.045,0,0,0,1500,{}),n};const mat=new T.MeshBasicMaterial({map:screens[id].t});shown.forEach(([x,y,z,w,h],i)=>{const g=new T.PlaneGeometry(w,h).translate(x,y,z),uv=g.attributes.uv;for(let q=0;q<4;q++)uv.setX(q,(i+uv.getX(q))/n);const o=new T.Mesh(g,mat);o.userData.keep=true;p.add(o)})
   module(k,b,x0+.13,.965,.07,.12,.11,['Allen-Bradley','PS5','24 V DC']);module(k,b,x0+.215,.965,.06,.12,.11,['Allen-Bradley','DEVICENET','DRIVES']);for(let i=0;i<4;i++)module(k,b,x0+.29+i*.047,.965,.044,.1,.11,['A-B','SR'+(11+i),'SAFE OFF'],{color:0x8f1d20,ink:'#fff'});module(k,b,x1-.2,.965,.13,.11,.1,['Allen-Bradley',drives[id].servo,'KINETIX'],{color:black,ink:'#fff'})
   const at=terminals(k,b,x0+.05,x1-.05,.64,1);for(let i=1;i<110;i+=2)k.lead([0x17191b,0x17191b,0xe07a1f][i%3],[[at(i),.665,b+.036],[at(i),.785,b+.05]],.0011);for(let i=0;i<9;i++){const a=x0+.1+i*(l-.2)/8;k.wire(i%4===3?0x7a5aa8:0xe07a1f,[[a,.62,b+.04],[a,.52,b+.07],[a+.01,.36,b+.12],[a+.01,base,b+.13]],.0068)}
   groundBar(k,b,m,.44,.42,14)
  }else{
   // Left the air: a manifold of valves with their tubes; right the starter.
   const mx=x0+.24,l=x1-x0;duct(k,b,x0+.5,1.12,1.4,.04,{up:true});k.box('zinc',0xb9bec0,mx,1.28,b+.03,.4,.06,.05,.004)
   for(let i=0;i<10;i++){const x=mx+(i-4.5)*.038;k.box('plain',0xd9dcd8,x,1.33,b+.05,.034,.16,.07,.004);k.box('plain',0x2a2e31,x,1.415,b+.055,.03,.04,.06,.004);k.box('plain',0xe2b400,x,1.355,b+.0865,.008,.012,.004,.001);for(const s of [0,1]){k.cyl('plain',0x15171a,'z',x,1.265-s*.018,b+.062,.007,.014,12);k.wire([0x1b4fa0,0x15171a][s],[[x,1.265-s*.018,b+.066],[x,1.2,b+.1+s*.01],[x+(i-5)*.004,.9,b+.09],[mx+(i-4.5)*.022,.5,b+.1],[mx+(i-4.5)*.022,base,b+.11]],.004,{seg:6})}}
   k.face(mx,1.45,b+.026,.4,.016,3,(g,W,H)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,W,H);for(let i=0;i<10;i++)text(g,'V'+(i+1),W*(i+.5)/10,H*.54,H*.8)})
   // Regulator with its bowl and the switch that watches the pressure.
   k.box('zinc',0xb9bec0,mx-.12,1.66,b+.05,.05,.06,.05,.006);k.cyl('plain',0x26292c,'y',mx-.12,1.72,b+.05,.021,.06,20);k.cyl('plain',0xcfd6d8,'y',mx-.12,1.6,b+.05,.02,.07,20);k.box('plain',0x2a2e31,mx+.05,1.66,b+.05,.09,.11,.08,.005);k.face(mx+.05,1.66,b+.0905,.08,.08,3,(g,W,H)=>{g.fillStyle='#2a2e31';g.fillRect(0,0,W,H);text(g,'PRESSURE',W/2,H*.3,H*.16,'#fff');text(g,'SWITCH PS-1',W/2,H*.55,H*.14,'#fff');text(g,'85 / 120 PSI',W/2,H*.8,H*.13,'#ffd36b')});k.wire(0x9da3a6,[[mx-.095,1.66,b+.05],[mx+.005,1.66,b+.05]],.007,{s:'metal'});k.wire(0x9da3a6,[[mx-.145,1.66,b+.05],[mx-.19,1.66,b+.05],[mx-.2,1.5,b+.05],[mx-.2,1.3,b+.045],[mx-.19,1.28,b+.04]],.007,{s:'metal'})
   const sx=x0+.66;fuses(k,b,sx,1.6,'FU3  40 A',1.1);contactor(k,b,sx,1.36,'M3',1.5);k.box('plain',0xd9dbd7,sx,1.24,b+.045,.075,.07,.09,.004);k.face(sx,1.24,b+.0904,.07,.06,4,(g,W,H)=>{g.fillStyle='#d9dbd7';g.fillRect(0,0,W,H);text(g,'OVERLOAD',W/2,H*.2,H*.18);g.fillStyle='#1b1d1f';g.beginPath();g.arc(W*.3,H*.62,H*.2,0,7);g.fill();g.fillStyle='#fff';g.fillRect(W*.29,H*.45,3,H*.18);g.fillStyle='#1c4fa0';g.fillRect(W*.6,H*.5,W*.22,H*.24);text(g,'RESET',W*.71,H*.85,H*.12)})
   for(let i=0;i<3;i++){const a=sx+(i-1)*.03;k.wire(0x17191b,[[sx+(i-1)*.048,1.67,b+.045],[sx+(i-1)*.048,1.73,b+.06],[x0+.53,1.76,b+.05]],.0038);k.wire(0x17191b,[[sx+(i-1)*.048,1.53,b+.045],[a,1.42,b+.08]],.0038);k.wire(0x17191b,[[a,1.2,b+.06],[a,1.1,b+.06],[x0+.53,1.06,b+.05]],.0038)}
   module(k,b,sx-.04,.95,.07,.12,.1,['Allen-Bradley','PS6','24 V DC']);module(k,b,sx+.05,.95,.07,.12,.1,['A-B','DRAIN','TIMER'],{color:black,ink:'#fff'});const at=terminals(k,b,x0+.54,x1-.03,.7,1);for(let i=1;i<40;i+=2)k.lead(0x1f4f9c,[[at(i),.725,b+.036],[at(i),.8,b+.05],[x0+.52,.83,b+.045]],.0011);groundBar(k,b,sx,.4,.2,7)
   for(let i=0;i<3;i++)k.wire([0x17191b,0x8f9698,0xd9822b][i],[[x0+.6+i*.07,.68,b+.04],[x0+.6+i*.07,.5,b+.08],[x0+.6+i*.07,base,b+.1]],.0065)
  }
  k.done();light.light(p)
 }
 // Each inside has its own sheet of labels.
 const sheet2=(w=2048)=>{const a=atlas(w,2048);a.material=light.lit(a.material);return a}
 // ---- Drawing.
 const paint=(id,key,draw)=>{const q=screens[id];if(!q||q.key===key)return;q.key=key;draw(q.g,q.w,q.h);q.t.needsUpdate=true}
 const lcd=(c,W,H,on)=>{c.fillStyle=on?'#0f2e40':'#14191b';c.fillRect(0,0,W,H)}
 // Seven-segment digits, as the drives have them.
 const seg={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg','-':'g',r:'eg',d:'bcdeg',y:'fgbcd',' ':''}
 const digits=(g,t,x,y,h,color)=>{const w=h*.52,d=h*.13;for(const ch of t){if(ch==='.'){g.fillStyle=color;g.fillRect(x-d*1.2,y+h/2-d,d,d);continue}for(const s of seg[ch]??'')g.fillStyle=color,g.fillRect(...({a:[x+d,y-h/2,w-2*d,d],b:[x+w-d,y-h/2+d,d,h/2-1.5*d],c:[x+w-d,y+d/2,d,h/2-1.5*d],d:[x+d,y+h/2-d,w-2*d,d],e:[x,y+d/2,d,h/2-1.5*d],f:[x,y-h/2+d,d,h/2-1.5*d],g:[x+d,y-d/2,w-2*d,d]})[s]);x+=w+d*1.3}}
 function displays(s){
  const q=s.supply,r=q.ready,on=q.main,flash=Math.floor(s.time*4)%2===0
  const amps=!on?0:Math.round((q.plc?2:0)+(r.lift===1?4+118*Math.min(1,Math.abs(s.chainV)/full)*(s.trains.some(t=>t.phase==='lift')?1:.22):q.lift?9:0)+banks.reduce((a,id)=>a+(q[id]?3+4*drives[id].speed(s).filter(v=>Math.abs(v)>.02).length:0),0)+(s.pumping?14:0))
  paint('main',on+'|'+amps,(c,W,H)=>{lcd(c,W,H,true);const row=(t,v,u,y)=>{text(c,t,W*.05,H*y,H*.15,'#7fbfd8','left');text(c,v,W*.78,H*y,H*.21,'#c9f0ff','right');text(c,u,W*.96,H*y,H*.13,'#7fbfd8','right')};row('VOLTS L-L','480.'+(amps*7%9),'V',.17);row('AMPS AVG',on?String(amps):'0','A',.42);row('POWER',(amps*.72).toFixed(0),'kW',.67);text(c,on?'ON LINE':'OPEN',W*.05,H*.89,H*.13,on?'#7dffa9':'#ffb27d','left');text(c,'60.0 Hz',W*.96,H*.89,H*.13,'#7fbfd8','right')})
  const vfd=on&&q.lift,bus=Math.round(r.lift>=1?648:648*(1-Math.exp(-r.lift*3.2))),hz=(60*Math.abs(s.chainV)/full).toFixed(1)
  paint('lift',vfd+'|'+bus+'|'+hz+(r.lift<1&&flash),(c,W,H)=>{lcd(c,W,H,vfd);if(!vfd)return;c.fillStyle='#2a6d8f';c.fillRect(0,0,W,H*.16);text(c,r.lift<1?'CHARGING':+hz>0?'RUNNING':'READY',W*.04,H*.085,H*.115,r.lift<1?'#ffd36b':'#eafff0','left');text(c,'AUTO',W*.96,H*.085,H*.1,'#fff','right');text(c,hz,W*.7,H*.4,H*.3,'#e6f7ff','right');text(c,'Hz',W*.76,H*.44,H*.13,'#9fd0e6','left');text(c,'DC BUS',W*.05,H*.7,H*.1,'#9fd0e6','left');text(c,bus+' V',W*.95,H*.7,H*.12,'#e6f7ff','right');text(c,'CHAIN',W*.05,H*.87,H*.1,'#9fd0e6','left');text(c,Math.abs(s.chainV).toFixed(2)+' m/s',W*.95,H*.87,H*.12,'#e6f7ff','right')})
  for(const id of banks)if(screens[id]){const small=on&&q[id],n=screens[id].n,v=drives[id].speed(s).map(v=>(Math.abs(v)*18).toFixed(1));paint(id,small+'|'+(r[id]<1&&flash)+'|'+(r[id]>=1)+v,(c,W,H)=>{c.fillStyle='#140505';c.fillRect(0,0,W,H);if(small)v.forEach((x,i)=>{const t=r[id]<1?flash?'----':'':+x?x.padStart(5):'0.00'.padStart(5);digits(c,t.replace('.','').length>4?t.slice(-5):t,W*(i+.1)/n,H*.5,H*.72,'#ff4a2e')})})}
 }
 const flush=()=>{for(const c of Object.values(things)){c.k.done({shadow:false})}}
 flush()
 const ray=new T.Ray(),inv=new T.Matrix4(),hit=new T.Vector3(),plane=new T.Plane()
 return {
  things,latchAt,
  finish(){for(const c of Object.values(things)){light.light(c.g);light.light(c.knob)}for(const [,o] of lamps)light.light(o.base)},
  update(s,ms){
   const q=s.supply,r=q.ready,on=q.main,flash=Math.floor(s.time*2.5)%2===0
   for(const [id,c] of Object.entries(things)){
    // The handle first, then the door; shut the other way round.
    const want=s.cabDoors[id]?1:0;c.pull=(c.pull??0)+((want&&c.open<.9||c.open>.004&&c.open<.12?1:0)-(c.pull??0))*(1-Math.exp(-ms/90));if(!want||c.pull>.6||c.open>.05)c.open+=(want-c.open)*(1-Math.exp(-ms/(want?330:270)));if(Math.abs(want-c.open)<.001)c.open=want
    c.lever.rotation.x=.62*c.pull;c.g.rotation.y=-c.swing*c.open;if(c.open>.001||c.kind==='bank'){if(!inside[id])fill(id);inside[id].p.visible=true}else if(inside[id])inside[id].p.visible=false
    const to=q[id]?0:1;c.turn??=to;c.turn+=(to-c.turn)*(1-Math.exp(-ms/80));if(c.arm)c.knob.rotation.x=.42+(pi-.84)*c.turn;else c.knob.rotation.z=pi/2*c.turn
   }
   const p=things.plc;light.own(p.left+p.door/2,base+high-.08,plan.front-.13,on&&q.plc?Math.min(1,p.open*3)*.16:0)
   inside.plc?.p.visible&&inside.plc.racks.update(s,ms,false)
   Object.assign(lampOn,{line:true,plcOn:on&&q.plc,plcRun:r.plc===1,plcFault:r.plc===1&&s.alarms.length>0&&flash,liftOn:on&&q.lift,liftReady:r.lift===1,liftRun:r.lift===1&&s.chainV>.02,...Object.fromEntries(banks.flatMap(id=>[[id+'On',on&&q[id]],[id+'Ready',r[id]===1]])),airOn:on&&q.air,pump:s.pumping,airLow:on&&q.air&&s.airBase<lowAir&&flash})
   for(const [k,o] of lamps)if(o.lit!==!!lampOn[k]){o.lit=!!lampOn[k];setLamp(o,o.lit)}
   needle.rotation.z=(225-270*Math.min(160,s.airBase)/160)*pi/180
   displays(s)
  },
  // The switch or the door that a ray in the plan meets first.
  pick(r3){
   let best=null,near=3.4
   for(const [id,c] of Object.entries(things)){
    c.knob.getWorldPosition(hit);root.worldToLocal(hit);const at=hit.clone();r3.closestPointToPoint(at,hit);const d=hit.distanceTo(at),t=hit.distanceTo(r3.origin)-.09;if(d<(c.arm?.1:.06)&&t<near&&c.open<.3){near=t;best={id,kind:'breaker'}}
    inv.compose(c.g.position,c.g.quaternion,c.g.scale).invert();ray.copy(r3).applyMatrix4(inv);plane.set(new T.Vector3(0,0,1),-.004);if(!ray.intersectPlane(plane,hit)||hit.x<0||hit.x>c.door||hit.y<base||hit.y>base+high)continue
    const e=hit.distanceTo(ray.origin);if(e<near){near=e;best={id,kind:'door'}}
   }
   return best
  },
  label(worldRay,s){return things.plc.open>.6&&inside.plc?.racks?inside.plc.racks.label(worldRay,s):null}
 }
}
