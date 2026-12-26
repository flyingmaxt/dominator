// Jersey Devil Coaster's operator panel in 3D, in millimeters, its face toward
// +Z and the operator standing on -Y: the printed forest face with its logos,
// the colored plates, Allen-Bradley 800T hardware, the ProSafe trapped key and
// the rotary LOCKOUT, the gray PanelView. Places and texts: desk.js.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hardwareSet,light,frame} from '../iron-menace/hardware.js'
import {face as size,plate,small,controls,keyDrop,screen as pv,buzzer,logos,plugs,angles,lamps} from './desk.js'
import {syncDetail,hmiHit,drawHMI,hmiStamp} from './hmi.js'
import {drawSign} from './grounds.js'

const W=size.w*1000,H=size.h*1000,at=(u,v)=>[(u-.5)*W,(.5-v)*H],grow=W/760,drop=8*grow      // grow: labels in step with their plates
const seeded=n=>()=>(n=n*16807%2147483647)/2147483647
function texture(w,h,paint){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 paint?.(canvas.getContext('2d'),w,h)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const mesh=(p,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const pad=(p,m,x,y,z,w,h,d,r=1)=>mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z)
const lathe=(pts,seg=48)=>new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),seg).rotateX(Math.PI/2)
// ---- The printed face: a brown wood at dusk, trunks drawn out upward.
function forest(g,w,h,k){
 const rnd=seeded(4711),base=g.createLinearGradient(0,0,w,0);for(const [t,c] of [[0,'#4a3123'],[.22,'#3a261c'],[.4,'#6d5342'],[.62,'#8b7362'],[.8,'#7c6655'],[1,'#4b3526']])base.addColorStop(t,c);g.fillStyle=base;g.fillRect(0,0,w,h)
 const streak=(x,b,color,a,lean=0,y0=0,y1=h)=>{const s=g.createLinearGradient(x-b,0,x+b,0);s.addColorStop(0,`rgba(${color},0)`);s.addColorStop(.35,`rgba(${color},${a})`);s.addColorStop(.6,`rgba(${color},${a*.8})`);s.addColorStop(1,`rgba(${color},0)`);g.save();g.transform(1,0,lean,1,-lean*h/2,0);g.fillStyle=s;g.fillRect(x-b,y0,2*b,y1-y0);g.restore()}
 for(let i=0;i<150;i++)streak(rnd()*w,(1+rnd()*9)*k,rnd()<.62?'32,18,12':'150,116,94',.12+rnd()*.3,(rnd()-.5)*.05)
 // Trunks: broad dark ones, thin pale ones caught by the light.
 for(let i=0;i<26;i++)streak(rnd()*w,(5+rnd()*11)*k,'30,18,13',.45+rnd()*.35,(rnd()-.5)*.04)
 for(let i=0;i<34;i++){const u=rnd(),pale=u>.3?.75:.4;streak((.04+u*.95)*w,(1.1+rnd()*2.6)*k,'226,196,170',pale*(.5+rnd()*.5),(rnd()-.5)*.05,rnd()<.4?rnd()*h*.3:0,h*(.72+rnd()*.28))}
 for(let i=0;i<420;i++){g.fillStyle=`rgba(${rnd()<.55?'24,14,10':'196,164,140'},${rnd()*.1})`;g.fillRect(rnd()*w,rnd()*h*.6,.4*k+rnd()*k,(.2+rnd()*.5)*h)}
 const low=g.createLinearGradient(0,h*.66,0,h);low.addColorStop(0,'rgba(22,13,10,0)');low.addColorStop(1,'rgba(22,13,10,.62)');g.fillStyle=low;g.fillRect(0,h*.66,w,h*.34)
 const sky=g.createRadialGradient(w*.52,-h*.1,0,w*.52,-h*.1,h*.8);sky.addColorStop(0,'rgba(206,186,174,.55)');sky.addColorStop(1,'rgba(206,186,174,0)');g.fillStyle=sky;g.fillRect(0,0,w,h)
}
function printed(k){
 return texture(W*k,H*k,(g,w,h)=>{
  forest(g,w,h,k)
  const X=u=>u*w,Y=v=>v*h,wide='"Arial Narrow", Arial, sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  // Jersey Devil Coaster.
  {const {u,v,w:lw,h:lh}=logos.devil,c=document.createElement('canvas');c.width=1024;c.height=840;drawSign(c.getContext('2d'),1024,840);g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=3*k;g.drawImage(c,X(u-lw/2),Y(v-lh/2),lw*w,lh*h);g.restore()}
  // Six Flags Great Adventure & Safari.
  {
   const {u,v,w:lw}=logos.park,cx=X(u),cy=Y(v),s=lw*w/100;g.save();g.translate(cx,cy);g.scale(s,s)
   g.strokeStyle='#8fb7d0';g.lineWidth=.7;g.beginPath();g.arc(-33,-4,15,Math.PI*.95,Math.PI*2.05);g.moveTo(-40,-19.5);g.lineTo(-26,-19.5);g.stroke();g.beginPath();g.arc(30,2,12,Math.PI,Math.PI*1.8);g.stroke()
   g.fillStyle='#33291f';g.font='900 25px Arial';g.fillText('Six',-34,0);g.fillText('Flags',22,0,56)
   g.fillStyle='#cf2b28';g.save();g.translate(-10.5,-2);g.rotate(.08);g.beginPath();g.roundRect(-5,-11,10,24,2);g.fill();g.fillStyle='#f3b02a';for(let i=0;i<7;i++){g.save();g.translate(0,-13);g.rotate((i-3)*.38);g.beginPath();g.moveTo(-1.5,0);g.lineTo(0,-8);g.lineTo(1.5,0);g.fill();g.restore()}g.fillStyle='#fff';g.fillRect(-3.6,-6,7.2,3);g.fillStyle='#1a1a1a';g.fillRect(-2,-5.4,1.6,1.8);g.fillRect(1,-5.4,1.6,1.8);g.restore()
   g.fillStyle='#4a3a4e';g.font='600 7.4px '+wide;g.textAlign='right';g.fillText('GREAT ADVENTURE',45,19);g.fillText('& SAFARI',45,27);g.restore()
  }
  // Irvine Ondrey Engineering.
  {
   const {u,v,w:lw}=logos.ioe,s=lw*w/100;g.save();g.translate(X(u-lw/2),Y(v));g.scale(s,s);const q=g.createLinearGradient(0,-26,0,26);q.addColorStop(0,'#4a3e86');q.addColorStop(1,'#1c2f86');g.fillStyle=q;g.beginPath();g.moveTo(2,-25);g.lineTo(30,-28);g.lineTo(27,26);g.lineTo(0,26);g.fill()
   const star=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<14;i++){const a=i/14*Math.PI*2,e=i%2?r*.42:r;g.lineTo(x+Math.cos(a)*e,y+Math.sin(a)*e)}g.fill()};star(14,-17,5.6,'#9bd13b');star(7,-9,3.6,'#f0862a');star(22,-5,4,'#f0862a')
   g.strokeStyle='#c9d4ff';g.lineWidth=.6;for(const x of [5,9,13,17,21]){g.beginPath();g.moveTo(x,26);g.lineTo(x,12-((x*7)%9));g.lineTo(x+2,8-((x*7)%9));g.lineTo(x+2,0-((x*5)%6));g.stroke()}
   g.fillStyle='#e6d6c6';g.textAlign='left';g.font='500 15px '+wide;g.fillText('IRVINE',36,-17);g.fillText('ONDREY',36,-1);g.font='500 11.5px '+wide;g.fillText('ENGINEERING',36,14);g.restore()
  }
  // Rocky Mountain Construction.
  {
   const {u,v,w:lw}=logos.rmc,s=lw*w/100;g.save();g.translate(X(u-lw/2),Y(v)-2*s);g.scale(s,s*.86);g.fillStyle='#14161c'
   for(const p of [[[0,14],[14,-10],[24,-20],[31,-6],[27,-9],[23,-12],[17,-2],[8,12]],[[13,14],[25,-4],[30,-10],[40,4],[50,13],[40,8],[33,2],[29,-2],[24,4],[18,14]],[[29,14],[34,5],[39,10],[42,15]]]){g.beginPath();p.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fill()}
   g.textAlign='left';g.fillStyle='#3a1d12';g.font='900 11px '+wide;g.fillText('ROCKY',44,-5,25);g.fillStyle='#12141a';g.fillText('MOUNTAIN',71,-7,30);g.font='900 4.6px '+wide;g.fillText('CONSTRUCTION',71,1,30);g.restore()
  }
  // The plates.
  const wear=seeded(803)
  const fill={yellow:'#f0c60c',red:'#d2201b',green:'#4f9a26'},ink='#1a1508'
  for(const c of controls){
   const key=['key','key3','trapped','lockout'].includes(c.kind),pw=(key?plate.w:small.w)*w,ph=(key?plate.h:small.h)*h,x=X(c.u)-pw/2,y=Y(c.v)-ph/2
   g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.roundRect(x+.5*k,y+.9*k,pw,ph,3*k);g.fill();g.fillStyle=fill[c.plate];g.beginPath();g.roundRect(x+.4*k,y+.4*k,pw-.8*k,ph-.8*k,3*k);g.fill();g.strokeStyle='#15110a';g.lineWidth=.9*k;g.stroke()
   const e=k*grow,put=(t,px,py,s,lim=pw-4*k)=>{g.fillStyle=ink;g.font='bold '+s*e+'px '+wide;g.fillText(t,px,py,lim)}
   c.label.split('\n').forEach((t,i)=>put(t,X(c.u),y+(6.6+i*7.4)*e,6.6))
   if(c.marks?.length===2){const m=y+(c.label.includes('\n')?21:15)*e;put(c.marks[0],x+11*e,m,5.4);put(c.marks[1],x+pw-11*e,m,5.4)}
   if(c.marks?.length===3){put(c.marks[1],X(c.u),y+14.6*e,5.2);put(c.marks[0],x+13*e,y+20*e,5.2,24*e);put(c.marks[2],x+pw-14*e,y+20*e,5.2,26*e)}
   if(c.kind==='trapped'||c.kind==='lockout'){
    const s=c.kind==='trapped'?[54,52]:[46,47],a=X(c.u)-s[0]/2*k,b=Y(c.v)+4.6*k-s[1]/2*k;g.fillStyle=c.kind==='trapped'?'#f2d02a':'#f0a51c';g.fillRect(a,b,s[0]*k,s[1]*k);g.strokeStyle='#15110a';g.lineWidth=.5*k;g.strokeRect(a,b,s[0]*k,s[1]*k)
    if(c.kind==='trapped'){g.fillStyle=ink;g.beginPath();const z=(px,py)=>[a+px*k,b+py*k];[[6,4],[3,13],[6.4,12],[4.6,19],[9.6,10],[6.4,10.6],[8.4,4]].forEach((q,i)=>g[i?'lineTo':'moveTo'](...z(...q)));g.fill();g.font='bold '+3.8*k+'px '+wide;g.fillText('OFF',a+22*k,b+4.4*k);g.font='bold '+5.4*k+'px '+wide;g.fillText('I',a+s[0]*k-4*k,Y(c.v)+4.6*k);g.beginPath();g.arc(a+34*k,b+3.6*k,1.7*k,0,7);g.moveTo(a+35.7*k,b+3.6*k);g.lineTo(a+41*k,b+3.6*k);g.moveTo(a+39.6*k,b+3.6*k);g.lineTo(a+39.6*k,b+5.4*k);g.strokeStyle=ink;g.lineWidth=.8*k;g.stroke();g.font='bold '+3.6*k+'px '+wide;g.fillText('Allen-Bradley  ProSafe',a+30*k,b+44*k,40*k);g.beginPath();g.arc(a+6.4*k,b+44*k,2.6*k,0,7);g.fill();g.font=2.4*k+'px Arial';g.fillText('www.ab.com',a+22*k,b+48.6*k);g.fillText('CE',a+42*k,b+48.6*k)}
    else{g.fillStyle=ink;g.font='bold '+4.4*k+'px '+wide;g.fillText('I ON',X(c.u),b+3.4*k);g.save();g.translate(a+2.6*k,Y(c.v)+4.6*k);g.rotate(-Math.PI/2);g.fillText('0 OFF',0,0);g.restore()}
   }
   // Fine abrasions on the legend plates and circular witness marks.
   g.save();g.beginPath();g.rect(x+2*k,y+2*k,pw-4*k,ph-4*k);g.clip()
   for(let i=0;i<48;i++){
    const a=x+wear()*pw,b=y+wear()*ph
    g.strokeStyle=i%3?'#24191022':'#fffbea42';g.lineWidth=.16*k
    g.beginPath();g.moveTo(a,b);g.lineTo(a+wear()*5*k,b+(wear()-.5)*3*k);g.stroke()
   }
   g.restore()
   const r=26*k,cy=Y(c.v)+drop*k,s=g.createRadialGradient(X(c.u),cy,r*.45,X(c.u)+.8*k,cy+1.6*k,r);s.addColorStop(0,'#00000098');s.addColorStop(.55,'#00000038');s.addColorStop(1,'#00000000');if(!['trapped','lockout'].includes(c.kind)){g.fillStyle=s;g.fillRect(X(c.u)-r,cy-r,2*r,2*r)}
  }
 })
}
// The PanelView: a warm gray housing, a darker frame with bowed sides, glass.
function makeScreen(root){
 const [x,y]=at(pv.u,pv.v),w=pv.w*W,h=pv.h*H,gw=pv.glass.w*W,gh=pv.glass.h*H,unit=new T.Group();unit.position.set(x,y,0);root.add(unit)
 const gray=new T.MeshStandardMaterial({color:0xa89f92,roughness:.62}),dark=new T.MeshStandardMaterial({color:0x5e5a55,roughness:.5}),black=new T.MeshStandardMaterial({color:0x08090a,roughness:.25})
 const rr=(p,w,h,r)=>{p.moveTo(-w/2+r,-h/2);p.lineTo(w/2-r,-h/2);p.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);p.lineTo(w/2,h/2-r);p.quadraticCurveTo(w/2,h/2,w/2-r,h/2);p.lineTo(-w/2+r,h/2);p.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);p.lineTo(-w/2,-h/2+r);p.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2)}
 const bowed=(p,w,h,b)=>{p.moveTo(-w/2,-h/2);p.lineTo(w/2,-h/2);p.quadraticCurveTo(w/2+b,0,w/2,h/2);p.lineTo(-w/2,h/2);p.quadraticCurveTo(-w/2-b,0,-w/2,-h/2)}
 const ring=(out,hole,d,bev)=>{const s=new T.Shape(),q=new T.Path();out(s);hole(q);s.holes.push(q);return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:3})}
 const fw=gw+20,fh=gh+21
 mesh(unit,ring(p=>rr(p,w,h,5),p=>bowed(p,fw-1,fh-1,7),7,2),gray,0,1);mesh(unit,ring(p=>bowed(p,fw+2,fh+2,7),p=>rr(p,gw+1,gh+1,1),4,1),dark,0,0,1)
 mesh(unit,new T.PlaneGeometry(gw+6,gh+6),black,0,0,2)
 const lcd=texture(1280,800),shown=mesh(unit,new T.PlaneGeometry(gw,gh),new T.MeshBasicMaterial({color:0xffffff,map:lcd,toneMapped:false}),0,0,2.6);shown.userData.screen=true
 const glare=texture(256,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#ffffff1c');q.addColorStop(.4,'#ffffff0a');q.addColorStop(.42,'#ffffff02');q.addColorStop(1,'#ffffff06');g.fillStyle=q;g.fillRect(0,0,w,h)})
 mesh(unit,new T.PlaneGeometry(gw+1,gh+1),new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false,toneMapped:false}),0,0,3).raycast=()=>{}
 return {lcd,screen:shown,x,y,w,h}
}
// The trapped key: a cast socket with two hex screws, the red key block in it.
function trapped(root,c,x,y){
 const cast=new T.MeshStandardMaterial({color:0xb3b1aa,roughness:.42,metalness:.7}),dark=new T.MeshStandardMaterial({color:0x26272a,roughness:.6}),steel=new T.MeshStandardMaterial({color:0xc9cbcc,roughness:.3,metalness:.85})
 const base=mesh(root,mergeGeometries([lathe([[17,0],[17,3],[16,4.2],[0,4.2]]).toNonIndexed(),new RoundedBoxGeometry(40,13,4.6,2,2).translate(0,0,2.2).toNonIndexed(),new RoundedBoxGeometry(17,32,12,2,2).translate(0,1,6).toNonIndexed()]),cast,x,y);base.userData.fixed=true
 for(const k of [-1,1])mesh(root,mergeGeometries([new T.CylinderGeometry(3.6,3.6,2.4,20).rotateX(Math.PI/2).translate(k*15,0,5.4),new T.CylinderGeometry(1.7,1.7,.4,6).rotateX(Math.PI/2).translate(k*15,0,6.8)]),dark,x,y).userData.fixed=true
 mesh(root,new T.BoxGeometry(3,13,.6),dark,x,y,12.1).userData.fixed=true
 const head=new T.Group();head.position.set(x,y,0);head.userData.control=c;head.userData.keep=true;root.add(head)
 const label=texture(128,128,(g,w,h)=>{g.fillStyle='#d5202a';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='600 60px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('AB',w/2,h/2+3)})
 pad(head,steel,0,1,16,15,30,9,2);pad(head,new T.MeshStandardMaterial({color:0xc21a24,roughness:.4}),0,-1,24,17,19,10,2);mesh(head,new T.PlaneGeometry(15,15),new T.MeshStandardMaterial({map:label,roughness:.4}),0,-1,29.1);mesh(head,new T.TorusGeometry(5.5,1.1,8,24),steel,0,17,18)
 return {head}
}
// The rotary LOCKOUT: a red dished handle with its bar and padlock slide.
function rotary(root,c,x,y){
 const red=new T.MeshStandardMaterial({color:0xb5121a,roughness:.34}),deep=new T.MeshStandardMaterial({color:0x7c0b12,roughness:.4}),steel=new T.MeshStandardMaterial({color:0x8e9092,roughness:.35,metalness:.8})
 mesh(root,lathe([[23,0],[23,3],[22,4],[0,4]]),new T.MeshStandardMaterial({color:0xe59a18,roughness:.5}),x,y).userData.fixed=true
 const head=new T.Group();head.position.set(x,y,0);head.userData.control=c;head.userData.keep=true;root.add(head)
 mesh(head,lathe([[21.4,4],[21.8,9],[21,11.6],[18.6,12.4],[17,11],[0,11]]),deep);pad(head,red,0,0,16,10.5,38,14,2.6);mesh(head,new T.CylinderGeometry(2,2,.6,16).rotateX(Math.PI/2),steel,0,0,23.2);
 // The slide a hasp goes through: pulled up out of the grip for it.
 const slide=pad(head,steel,0,15.6,18,5,6,11,1);return {head,slide}
}
export function makePanel(){
 const own=new Set(),mount=new T.Group(),root=new T.Group();mount.add(root)
 const steel=new T.MeshStandardMaterial({color:0xb6b8ba,roughness:.38,metalness:.75}),blackM=new T.MeshStandardMaterial({color:0x121315,roughness:.42}),screw=new T.MeshStandardMaterial({color:0xc4c3c0,roughness:.3,metalness:.8})
 const sheet=mesh(root,new T.PlaneGeometry(W,H),new T.MeshPhysicalMaterial({map:printed(4),roughness:.3,clearcoat:.25,clearcoatRoughness:.2}),0,0,.15)
 pad(root,steel,0,0,-3.2,W+3,H+3,6.4,1.4).userData.fixed=true
 const set=hardwareSet(root),ops=[],seals=[],ridges=[]
 // Molded panel gasket, fine retaining-ring ridges, and a steel seat
 // around each keyed or momentary operator. Measurements here are mm.
 for(const c of controls){
  if(c.kind==='trapped'||c.kind==='lockout')continue
  const [x,y]=at(c.u,c.v)
  seals.push(lathe([[16,.1],[20.4,.3],[20.6,1.2],[19.8,1.95],[16,2]]).translate(x,y-drop,0))
  for(let n=0;n<60;n++){
   const a=n*Math.PI/30
   ridges.push(new T.BoxGeometry(.7,.45,2.8).translate(19.2,0,3.2).rotateZ(a).translate(x,y-drop,0))
  }
 }
 mesh(root,mergeGeometries(seals),blackM).userData.fixed=true
 mesh(root,mergeGeometries(ridges),steel).userData.fixed=true
 for(const c of controls){
  const [x,y0]=at(c.u,c.v),y=y0-(['trapped','lockout'].includes(c.kind)?keyDrop:drop)
  if(c.kind==='trapped'){ops.push({c,op:trapped(root,c,x,y),own:'trapped',x,y});continue}      // keyDrop, as in lockgear.js
  if(c.kind==='lockout'){ops.push({c,op:rotary(root,c,x,y),own:'lockout',x,y});continue}
  const q=c.kind==='guarded'?{...c,kind:'pb',color:c.cap,long:1.3}:c.kind==='mushroom'?{...c,kind:'ruby',ring:c.id==='estop'?'E-STOP':null}:{...c,kind:'keyed',tall:true},op=set.add(q,x,y,c.plate);op.head.userData.control=c;ops.push({c,op,x,y,z:op.head.position.z})
 }
 set.finish()
 // Buzzer, hole plugs, screws.
 {const [x,y]=at(buzzer.u,buzzer.v);mesh(root,lathe([[14.5,0],[14.5,2],[13.4,3],[13,12],[11.6,14],[0,14.4]]),blackM,x,y).userData.fixed=true;const t=texture(128,128,(g,w,h)=>{g.fillStyle='#141517';g.fillRect(0,0,w,h);g.fillStyle='#d8d8d4';g.font='italic bold 44px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('UNIT',w/2,h/2)});mesh(root,new T.CircleGeometry(10.5,28),new T.MeshStandardMaterial({map:t,roughness:.5}),x,y,14.6)}
 for(const [u,v] of plugs){const [x,y]=at(u,v);mesh(root,mergeGeometries([lathe([[16.4,0],[16.4,1.6],[15.6,2.6],[0,3]]).toNonIndexed()]),blackM,x,y).userData.fixed=true;mesh(root,new T.BoxGeometry(2.4,20,.6),new T.MeshStandardMaterial({color:0x050506}),x,y,3)}
 {const list=[];for(const [u,v] of [[.026,.055],[.5,.05],[.974,.055],[.03,.54],[.972,.5],[.026,.95],[.5,.985],[.974,.95]]){const [x,y]=at(u,v);list.push(lathe([[3.6,0],[3.4,1.4],[2.4,2.1],[0,2.4]],18).translate(x,y,0))}mesh(root,mergeGeometries(list),screw).userData.fixed=true}
 const slots=[]
 for(const [u,v] of [[.026,.055],[.5,.05],[.974,.055],[.03,.54],[.972,.5],[.026,.95],[.5,.985],[.974,.95]]){
  const [x,y]=at(u,v)
  for(const a of [0,Math.PI/2])slots.push(new T.BoxGeometry(3.9,.65,.5).rotateZ(a+u*19).translate(x,y,2.47))
 }
 mesh(root,mergeGeometries(slots),blackM).userData.fixed=true
 const tab=makeScreen(root)
 root.traverse(o=>{const m=o.material;if(m?.isMeshStandardMaterial&&!m.envMap&&!m.transparent)own.add(m)})
 // The side panel's own studio, the whole panel or the screen alone.
 const side=new T.Scene(),cam=new T.PerspectiveCamera(20,2,100,9000)
 side.add(new T.HemisphereLight(0xffffff,0xd8d0c4,2.1))
 const key=new T.DirectionalLight(0xffffff,1.7);key.position.set(-420,620,900);side.add(key);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=9;key.shadow.bias=-.0004;key.shadow.normalBias=.6
 Object.assign(key.shadow.camera,{left:-520,right:520,top:360,bottom:-360,near:100,far:2600})
 const rim=new T.DirectionalLight(0xfff2e0,.6);rim.position.set(5,-3,4);side.add(rim)
 let focus='panel',aspect=2,stamp='',painted='',renderer,shown='',asked='',drawn=-1e9,fresh=0
 function frameUp(){
  const z=focus==='screen',cx=z?tab.x:0,cy=z?tab.y:0,w=z?tab.w+16:W+24,h=z?tab.h+16:H+24,half=Math.max(h/2,w/2/aspect),d=half/Math.tan(cam.fov/2*Math.PI/180)
  cam.aspect=aspect;cam.position.set(cx,cy-(z?0:d*.07),d);cam.lookAt(cx,cy,0);cam.updateProjectionMatrix();cam.updateMatrixWorld();painted=''
 }
 function screenOf(s,ui,every,may){
  const view=ui.hmi||{page:0},t=performance.now(),ask=JSON.stringify([view,s.desk.power,s.time<s.screenBack,[...(ui.pressed||[])]])
  if(!may||ask===asked&&t-drawn<every)return
  const next=hmiStamp(s,view)+ask;asked=ask;if(next===shown)return
  shown=next;drawn=t;drawHMI(tab.lcd.image.getContext('2d'),tab.lcd.image.width,tab.lcd.image.height,s,view);tab.lcd.needsUpdate=true;fresh++
 }
 let lastUpdate=0,animating=false
 function update(s,ui={},every=200,may=true){
  if(ui.hmi)syncDetail(s,ui.hmi)
  const L=lamps(s,s.time),d=s.desk;screenOf(s,ui,every,may)
  const next=JSON.stringify([L,s.time-s.touched?.at<.105?s.touched.id:null,[...(ui.pressed||[])],d.powerKey,d.enable,d.bypass,d.mode,d.lockout,d.prosafe,d.estop,s.keyAway,s.lockout.booth,fresh]);const now=performance.now(),dt=Math.min(.05,(now-lastUpdate)/1000);lastUpdate=now
  if(next===stamp&&!animating)return
  stamp=next;animating=false
  const approach=(a,b,rate)=>{
   if(Math.abs(a-b)<.002)return b
   animating=true;painted=''
   return a+(b-a)*(1-Math.exp(-dt*rate))
  }
  for(const {c,op,own:mine,z} of ops){
   const down=!!ui.pressed?.has(c.id)
   if(mine==='trapped'){op.head.visible=!s.keyAway;op.head.rotation.z=angles.prosafe[String(d.prosafe)];continue}
   if(mine==='lockout'){op.head.rotation.z=angles.lockout[String(d.lockout)];op.slide.position.z=s.lockout.booth.hasp?28.4:18;continue}
   if(op.sel){
    const at=c.id==='power'?d.powerKey:d[c.id];op.head.rotation.z=approach(op.head.rotation.z,angles[c.id][String(at)],22)
    // The keys for the mode and the bypass are in only while they are used;
    // the power key stays in while the panel is on.
    for(const o of op.key||[])o.visible=down||(c.id==='mode'?d.mode!=='auto':!!at)
    continue
   }
   const pressed=c.id==='estop'?d.estop:down||s.touched?.id===c.id&&s.time-s.touched.at<.105
   light(op,!!L[c.id]);op.head.position.z=approach(op.head.position.z,z+(pressed?op.travel:0),pressed?75:36)
  }
 }
 function settle(){frame.value.setFromMatrix4(root.matrixWorld);const e=frame.value.elements,n=Math.hypot(e[0],e[1],e[2])||1;frame.value.multiplyScalar(1/n).transpose()}
 function shadows(v){root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=v&&o!==sheet}})}
 root.traverse(o=>{if(o.isMesh)o.receiveShadow=true})
 function inStudio(fn){
  const shade=[...own].map(m=>m.aoMapIntensity);for(const m of own)m.aoMapIntensity=0
  side.add(root);root.updateMatrixWorld(true);frame.value.identity()
  try{return fn()}finally{[...own].forEach((m,i)=>{m.aoMapIntensity=shade[i]});mount.add(root);root.updateWorldMatrix(true,true);settle()}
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
 // The control or screen button under a point; x, y in normalized device
 // coordinates of the given camera (the studio's by default).
 function pick(x,y,camera,view={}){
  const hit=()=>{
   ray.setFromCamera(new T.Vector2(x,y),camera||cam)
   const h=ray.intersectObject(root,true)[0];if(!h)return null
   if(h.object===tab.screen)return hmiHit(h.uv.x,1-h.uv.y,view)
   for(let p=h.object;p;p=p.parent)if(p.userData.control)return p.userData.control
   const l=root.worldToLocal(h.point.clone());let best=null,bd=30
   for(const q of ops){const d=Math.hypot(q.x-l.x,q.y-l.y);if(d<bd){bd=d;best=q.c}}
   return best
  }
  return camera?hit():inStudio(hit)
 }
 frameUp()
 return {mount,own,settle,update,render,pick,focus(v){focus=v;frameUp()},get focused(){return focus},root,cam}
}
