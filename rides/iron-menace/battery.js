// The restraint battery pack in 3D and the charger it lives on: a rugged
// two-shell case with rubber corners, draw latches and a carrying handle, a
// recessed control face with a volt meter, four charge lamps, a guarded
// green RELEASE and an output lamp, a coiled lead and a die-cast industrial
// connector with its locking lever. Metres; the control face looks along +z.
//
// The real one was described by the player only as a battery pack in the
// operator booth. This is a design in the manner of portable 24 V release
// packs, not a copy of Dorney Park's.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// Wide, high, deep. RELEASE sits where the crew's hands reach for it (cast.js).
export const size={w:.34,h:.25,d:.15}
export const leadAt=V(size.w/2+.034,-.07,0),clipAt=V(size.w/2+.052,.045,.012)
const releaseAt={x:-.045,y:-.002},face=size.d/2-.007
// Many small solids of one material become one mesh.
function joiner(parent){
 const lists=new Map()
 const put=(m,q,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
  const g=q.index?q.toNonIndexed():q;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z));if(!lists.has(m))lists.set(m,[]);lists.get(m).push(g)
 }
 put.done=(shadow=true)=>{for(const [m,l] of lists){const o=new T.Mesh(mergeGeometries(l),m);o.castShadow=shadow;o.receiveShadow=true;parent.add(o)}lists.clear()}
 return put
}
const box=(x,y,z)=>new T.BoxGeometry(x,y,z),rbox=(x,y,z,r,n=2)=>new RoundedBoxGeometry(x,y,z,n,r)
const cyl=(r,h,n=20,r2=r)=>new T.CylinderGeometry(r2,r,h,n),along=q=>q.rotateX(pi/2),across=q=>q.rotateZ(pi/2)
const hex=(r,h)=>new T.CylinderGeometry(r,r,h,6)
// A rounded frame with a rounded window: the case's rim round the face.
function rim(w,h,r,iw,ih,ir,depth){
 const shape=(q,w,h,r)=>{const a=w/2,b=h/2;q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.absarc(a-r,-b+r,r,-pi/2,0);q.lineTo(a,b-r);q.absarc(a-r,b-r,r,0,pi/2);q.lineTo(-a+r,b);q.absarc(-a+r,b-r,r,pi/2,pi);q.lineTo(-a,-b+r);q.absarc(-a+r,-b+r,r,pi,1.5*pi);return q}
 const s=shape(new T.Shape(),w,h,r);s.holes.push(shape(new T.Path(),iw,ih,ir))
 const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2,curveSegments:6}).translate(0,0,-depth),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal
 // One picture over the whole front; the sides take a strip of it.
 for(let i=0;i<p.count;i++)Math.abs(n.getZ(i))>.5?uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5):uv.setXY(i,Math.abs(n.getX(i))>Math.abs(n.getY(i))?p.getY(i)/h+.5:p.getX(i)/w+.5,.3+p.getZ(i)*4)
 return g
}
// A cord wound round its own axis, from a to b, turns times.
function coil(a,b,{r=.0125,wire=.0042,turns=13,plain=.14}={}){
 const dir=b.clone().sub(a),len=dir.length(),n=Math.round(turns*10),pts=[];dir.normalize()
 const u=Math.abs(dir.y)>.9?V(1,0,0):V(0,1,0),e1=dir.clone().cross(u).normalize(),e2=dir.clone().cross(e1)
 for(let i=0;i<=n;i++){const f=i/n,k=Math.min(1,Math.min(f,1-f)/plain),w=f*turns*2*pi;pts.push(a.clone().addScaledVector(dir,f*len).addScaledVector(e1,Math.cos(w)*r*k).addScaledVector(e2,Math.sin(w)*r*k))}
 return new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,wire,6)
}
export {coil}

export function makeBattery({M,canvasTex}){
 // ---- Materials. The yellow shell is moulded plastic that gets dragged
 // about: scuffs, a few deep scratches, grime toward the edges.
 let u=11;const rnd=()=>((u=Math.imul(u,1664525)+1013904223>>>0)/4294967296)
 const worn=canvasTex(512,512,(c,w,h)=>{
  c.fillStyle='#e9a90a';c.fillRect(0,0,w,h)
  for(let i=0;i<2600;i++){c.fillStyle=`rgba(${rnd()<.5?'90,60,0':'255,225,120'},${.02+.05*rnd()})`;c.fillRect(rnd()*w,rnd()*h,1+2*rnd(),1+2*rnd())}
  for(const [x0,y0,x1,y1] of [[0,0,w,0],[0,h,w,h],[0,0,0,h],[w,0,w,h]]){const g=c.createLinearGradient(...x0===x1?[x0,0,x0?w-46:46,0]:[0,y0,0,y0?h-46:46]);g.addColorStop(0,'rgba(48,36,14,.42)');g.addColorStop(1,'rgba(48,36,14,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}
  c.lineCap='round'
  for(let i=0;i<70;i++){const x=rnd()*w,y=rnd()*h,a=rnd()*pi*2,l=8+60*rnd()*rnd();c.strokeStyle=rnd()<.6?`rgba(255,236,170,${.2+.35*rnd()})`:`rgba(60,40,8,${.12+.25*rnd()})`;c.lineWidth=.6+1.5*rnd();c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
 })
 const shell=new T.MeshPhysicalMaterial({map:worn,roughness:.5,clearcoat:.18,clearcoatRoughness:.55}),rubber=M(0x17191a,.86,0,null),dark=M(0x222527,.62,.08,null)
 const zinc=M(0xb3b8bb,.36,.85,null),cast=M(0x868c90,.52,.55,null),chrome=M(0xdfe3e5,.14,1,null),brass=M(0xc9a24a,.35,.9,null),steelGrey=M(0x5d6367,.5,.4,null),pale=M(0xc9cdca,.6,.1,null)
 const print=canvasTex(1140,780,(c,w,h)=>{
  c.fillStyle='#1d2022';c.fillRect(0,0,w,h)
  for(let i=0;i<5000;i++){c.fillStyle=`rgba(255,255,255,${.012+.02*rnd()})`;c.fillRect(rnd()*w,rnd()*h,1.5,1.5)}
  const X=x=>(x/.285+.5)*w,Y=y=>(.5-y/.195)*h
  // Engraved legend plates: white core showing through black laminate.
  const plate=(x,y,pw,ph,lines,{fill='#101213',ink='#f1f3f0',size=30}={})=>{c.fillStyle='rgba(0,0,0,.5)';c.fillRect(X(x)-pw/2+3,Y(y)-ph/2+4,pw,ph);c.fillStyle=fill;c.fillRect(X(x)-pw/2,Y(y)-ph/2,pw,ph);c.strokeStyle='#70777b';c.lineWidth=2;c.strokeRect(X(x)-pw/2+1,Y(y)-ph/2+1,pw-2,ph-2)
   for(const k of [-1,1]){c.fillStyle='#9aa1a5';c.beginPath();c.arc(X(x)+k*(pw/2-13),Y(y),5,0,7);c.fill()}
   c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';lines.forEach((t,i)=>{c.font='bold '+(i?size*.7:size)+'px Arial';c.fillText(t,X(x),Y(y)+(i-(lines.length-1)/2)*size*1.02)})}
  plate(-.045,.076,630,92,['RESTRAINT RELEASE','24 V DC BATTERY PACK · TRAIN 1 AND 2'],{size:42})
  plate(-.045,-.052,330,44,['HOLD TO RELEASE'],{size:29,fill:'#1c6e3b'})
  plate(-.112,-.034,126,38,['OUTPUT'],{size:20});plate(.078,.028,330,34,['CHARGE'],{size:22});plate(-.112,.0535,120,32,['POWER'],{size:19})
  plate(.108,-.0545,170,34,['FUSE 15 A'],{size:20})
  c.fillStyle='#d8dcda';c.font='bold 19px Arial';c.textAlign='center';['25','50','75','100'].forEach((t,i)=>c.fillText(t,X(.052+i*.018),Y(-.0055)))
  // The warning, black on yellow.
  const wx=X(-.128),wy=Y(-.073),ww=660,wh=74;c.fillStyle='#f3bf12';c.fillRect(wx,wy,ww,wh);c.strokeStyle='#111';c.lineWidth=3;c.strokeRect(wx+3,wy+3,ww-6,wh-6)
  c.fillStyle='#111';c.beginPath();c.moveTo(wx+42,wy+12);c.lineTo(wx+72,wy+62);c.lineTo(wx+12,wy+62);c.closePath();c.fill();c.fillStyle='#f3bf12';c.font='bold 36px Arial';c.fillText('!',wx+42,wy+45)
  c.fillStyle='#111';c.textAlign='left';c.font='bold 24px Arial';c.fillText('TRAINED CREW ONLY. Train stopped and held,',wx+86,wy+26);c.font='bold 22px Arial';c.fillText('one row at a time. Back on the charger after use.',wx+86,wy+53)
  // Asset tag and this month's check.
  c.fillStyle='#dfe2df';c.fillRect(X(.062),Y(-.07),300,96);c.fillStyle='#15181a';for(let i=0,x=X(.062)+16;x<X(.062)+280;i++){const q=1.5+3.5*rnd();c.fillRect(x,Y(-.07)+10,q,46);x+=q+2+3*rnd()}
  c.font='bold 21px Arial';c.textAlign='center';c.fillText('IM · PACK 01',X(.062)+150,Y(-.07)+77)
  c.lineCap='round';for(let i=0;i<26;i++){const x=rnd()*w,y=rnd()*h,a=rnd()*7,l=10+70*rnd()*rnd();c.strokeStyle=`rgba(255,255,255,${.05+.12*rnd()})`;c.lineWidth=.8+rnd();c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()}
 })
 const sideTag=canvasTex(300,200,(c,w,h)=>{c.fillStyle='#f4f2ea';c.fillRect(0,0,w,h);c.fillStyle='#1b5fa8';c.fillRect(0,0,w,46);c.fillStyle='#fff';c.font='bold 27px Arial';c.textAlign='center';c.fillText('MONTHLY CHECK',w/2,33);c.strokeStyle='#8a8f92';c.lineWidth=2;for(let i=0;i<4;i++)for(let k=0;k<3;k++){c.strokeRect(14+i*68,58+k*44,64,40);if(i+k*4<9){c.fillStyle='#24468c';c.font='italic 24px Georgia';c.fillText(['ok','ok','ok','ok','ok','ok','ok','ok','ok'][i+k*4],46+i*68,86+k*44)}}})

 // ---- The connector: a grey die-cast hood with ribs, its cable gland, the
 // locking lever over the top and the contact insert in front. Points along
 // +x, the cable leaves at -x.
 function connector(){
  const g=new T.Group(),put=joiner(g)
  put(cast,rbox(.056,.05,.034,.006),0,0,0);put(cast,rbox(.012,.056,.04,.004),.022,0,0)
  for(let i=0;i<5;i++)put(cast,box(.0025,.044,.0365),-.02+i*.007,0,0)
  put(cast,across(cyl(.0125,.014)),-.034,0,0);put(dark,across(hex(.0135,.012)),-.046,0,0);put(rubber,across(cyl(.0075,.03,14,.0052)),-.066,0,0)
  put(pale,box(.01,.036,.021),.032,0,0);for(let i=0;i<4;i++)for(const k of [-1,1])put(brass,across(cyl(.0014,.008,8)),.039,-.0125+i*.0083,k*.005)
  // The lever: two arms on pins and a bar across.
  for(const k of [-1,1]){put(zinc,box(.036,.006,.0022),.012,.017,k*.021,0,0,.35);put(chrome,along(cyl(.0036,.005,12)),.026,.011,k*.0215)}
  put(zinc,box(.007,.006,.044),-.006,.0235,0)
  put.done();return g
 }

 // ---- The pack.
 function pack(){
  const g=new T.Group(),put=joiner(g),{w,h,d}=size
  // Two shells on a black seal, the split a little behind the middle.
  const split=-.012
  put(shell,rbox(w,h,d/2+split-.0015,.014,3),0,0,(-d/2+split-.0015)/2)
  put(shell,rim(w,h,.024,.291,.201,.012,d/2-split-.0045),0,0,d/2-.0025)
  put(dark,rbox(w-.012,h-.012,.012,.004),0,0,split)
  // Ribs round the sides and pads on the corners.
  for(const x of [-1,1])for(let i=0;i<5;i++)put(shell,rbox(.006,.009,d-.05,.003),x*(w/2+.0005),-.036+i*.02,-.004)
  for(const x of [-1,1])for(const y of [-1,1]){put(rubber,rbox(.05,.05,.052,.016,3),x*(w/2-.0195),y*(h/2-.0195),-d/2+.021);put(rubber,rbox(.05,.05,.04,.015,3),x*(w/2-.0195),y*(h/2-.0195),d/2-.013)
   put(chrome,along(cyl(.0042,.004,12)),x*(w/2-.0165),y*(h/2-.0165),d/2+.0075);put(dark,along(hex(.0021,.0008)),x*(w/2-.0165),y*(h/2-.0165),d/2+.0098)}
  for(const x of [-.1,.1])put(rubber,rbox(.05,.012,.09,.004),x,-h/2-.004,0)
  // Draw latches over the split on top, hinges underneath the rim.
  for(const x of [-.112,.112]){put(zinc,box(.03,.0028,.03),x,h/2+.0016,.012);put(zinc,rbox(.024,.007,.034,.002),x,h/2+.0058,-.012,.05);put(chrome,across(cyl(.0032,.03,12)),x,h/2+.0055,.004);for(const k of [-1,1])put(chrome,cyl(.0024,.003,8),x+k*.01,h/2+.004,.021)}
  // The handle: steel arms on pivots, a ribbed rubber grip.
  for(const x of [-.085,.085]){put(steelGrey,rbox(.022,.014,.034,.004),x,h/2+.006,.0);put(chrome,across(cyl(.0052,.026,14)),x,h/2+.0125,0);put(steelGrey,rbox(.009,.05,.017,.003),x,h/2+.03,0)}
  put(steelGrey,across(cyl(.0062,.182,14)),0,h/2+.05,0);put(rubber,across(cyl(.0128,.142,20)),0,h/2+.05,0)
  for(let i=0;i<11;i++)put(rubber,across(new T.TorusGeometry(.0125,.0013,5,18).rotateX(pi/2)),-.06+i*.012,h/2+.05,0)
  // Rings for a shoulder strap.
  for(const x of [-1,1]){put(zinc,rbox(.005,.02,.026,.002),x*(w/2+.001),.083,-.034);put(zinc,new T.TorusGeometry(.0115,.0018,6,20,pi*1.15).rotateZ(-pi*1.08).rotateY(pi/2),x*(w/2+.0045),.075,-.034)}
  // The face.
  put(dark,box(.291,.201,.004),0,0,face-.0035)
  // RELEASE: a chrome nut and a tall guard ring open at the bottom.
  const {x:rx,y:ry}=releaseAt
  put(dark,along(cyl(.0345,.003,32)),rx,ry,face);put(chrome,along(new T.CylinderGeometry(.0305,.0305,.006,8)),rx,ry,face+.004)
  put(chrome,new T.TorusGeometry(.0312,.0032,8,40,pi*1.62).rotateZ(-pi*.31),rx,ry,face+.02);put(chrome,new T.CylinderGeometry(.0338,.0338,.017,40,1,true,pi*.19,pi*1.62).rotateX(pi/2),rx,ry,face+.0105)
  // Output lamp's nut, key switch, fuse holder, volt meter's bezel.
  put(chrome,along(hex(.0125,.004)),-.112,-.012,face+.002);put(chrome,along(cyl(.0135,.005,24)),-.112,.034,face+.0025);put(dark,along(cyl(.0095,.008,20)),-.112,.034,face+.005);put(chrome,box(.0032,.017,.002),-.112,.034,face+.01)
  put(dark,along(new T.CylinderGeometry(.0125,.0132,.013,12)),.108,-.0325,face+.0065);put(rubber,along(cyl(.0085,.004,16)),.108,-.0325,face+.0145);put(dark,box(.014,.0016,.001),.108,-.0325,face+.0168)
  put(dark,rbox(.086,.036,.007,.003),.078,.054,face+.0025);for(const x of [-1,1])for(const y of [-1,1])put(chrome,along(cyl(.0017,.002,8)),.078+x*.0395,.054+y*.0145,face+.0066)
  for(let i=0;i<4;i++)put(chrome,along(cyl(.0062,.003,14)),.052+i*.018,.0085,face+.0012)
  for(const x of [-1,1])for(const y of [-1,1])put(chrome,along(cyl(.0032,.0026,10)),x*.1385,y*.0935,face)
  // Lead's gland, and the clip its connector hangs in.
  put(steelGrey,rbox(.008,.034,.034,.002),w/2+.002,-.07,0);put(dark,across(hex(.0125,.011)),w/2+.011,-.07,0);put(rubber,across(cyl(.0085,.028,14,.0056)),w/2+.026,-.07,0)
  put(zinc,box(.0025,.07,.03),w/2+.005,.045,.006);for(const z of [-1,1])put(zinc,box(.044,.03,.0022),w/2+.027,.045,.012+z*.0205)
  // Charging socket on the other side, under its flap.
  put(steelGrey,rbox(.007,.036,.044,.002),-w/2-.002,-.055,0);put(rubber,rbox(.007,.026,.034,.003),-w/2-.008,-.055,0)
  put.done()
  const add=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);g.add(o);return o}
  add(new T.PlaneGeometry(.285,.195),new T.MeshStandardMaterial({map:print,roughness:.62,metalness:.05}),0,0,face-.0008).receiveShadow=true
  add(new T.PlaneGeometry(.062,.041),new T.MeshStandardMaterial({map:sideTag,roughness:.8}),-w/2-.0036,.02,-.004).rotation.y=-pi/2
  const lens=new T.MeshStandardMaterial({color:0x167a41,emissive:0x1dff74,emissiveIntensity:0,roughness:.28})
  // The green cap: a rounded lens with fine ridges.
  const cap=[];cap.push(new T.LatheGeometry([[.0245,-.012],[.0245,0],[.0238,.0056],[.0205,.0086],[.012,.0102],[0,.0105]].map(p=>new T.Vector2(...p)),36).rotateX(pi/2));for(let i=0;i<7;i++){const x=-.0165+i*.0055;cap.push(box(.0016,2*Math.sqrt(.0195**2-x*x),.0016).translate(x,0,.0104))}
  const knob=add(mergeGeometries(cap.map(q=>{const o=q.index?q.toNonIndexed():q;return o})),lens,releaseAt.x,releaseAt.y,face+.012)
  const amber=new T.MeshStandardMaterial({color:0x6e3c0a,emissive:0xff8a10,emissiveIntensity:0,roughness:.3});add(new T.SphereGeometry(.0088,18,10,0,pi*2,0,pi/2).rotateX(pi/2),amber,-.112,-.012,face+.003)
  const bars=[0,1,2,3].map(i=>add(new T.SphereGeometry(.0043,14,8,0,pi*2,0,pi/2).rotateX(pi/2),new T.MeshStandardMaterial({color:i?0x12401f:0x4c1512,emissive:i?0x34e070:0xff3a20,emissiveIntensity:1,roughness:.3}),.052+i*.018,.0085,face+.002))
  // The meter's own little screen.
  const canvas=document.createElement('canvas');canvas.width=230;canvas.height=80;const c=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  add(new T.PlaneGeometry(.069,.024),new T.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.95,roughness:.2}),.078,.054,face+.0064)
  let shown=''
  const seg=[0x77,0x24,0x5d,0x6d,0x2e,0x6b,0x7b,0x25,0x7f,0x6f]
  // Seven-segment figures; bits: top, upper left, upper right, middle, lower left, lower right, bottom.
  const digit=(n,x)=>{const b=seg[n],bar=(on,...p)=>{c.fillStyle=on?'#ff4a2a':'#2a0d08';c.beginPath();p.forEach((q,i)=>i?c.lineTo(x+q[0]+(64-q[1])*.1,q[1]):c.moveTo(x+q[0]+(64-q[1])*.1,q[1]));c.fill()}
   const H=(on,y)=>bar(on,[5,y],[9,y-3.5],[28,y-3.5],[32,y],[28,y+3.5],[9,y+3.5]),U=(on,xx,y)=>bar(on,[xx,y+2],[xx+3.5,y+6],[xx+3.5,y+20],[xx,y+24],[xx-3.5,y+20],[xx-3.5,y+6])
   H(b&1,14);U(b&2,4,14);U(b&4,33,14);H(b&8,40);U(b&16,4,40);U(b&32,33,40);H(b&64,66)}
  const meter=v=>{const t=v.toFixed(1);if(t===shown)return;shown=t;c.fillStyle='#120302';c.fillRect(0,0,230,80);digit(+t[0],14);digit(+t[1],62);c.fillStyle='#ff4a2a';c.fillRect(107,62,7,7);digit(+t[3],122);c.font='bold 30px Arial';c.fillStyle='#ff4a2a';c.fillText('V',184,68);tex.needsUpdate=true}
  // charge 0 to 1, holding RELEASE, lit: RELEASE would do something now.
  function show(charge,holding,lit){
   lens.emissiveIntensity=holding?1.5:lit?.55:0;knob.position.z=face+(holding?.007:.012);amber.emissiveIntensity=holding?2:lit?.9:.02
   bars.forEach((b,i)=>{b.material.emissiveIntensity=charge>i/4+.03?1.3:.02});meter(23.4+2.7*charge-(holding?.7:0))
  }
  show(1,false,false);g.userData={show};return g
 }

 // ---- The charger on the wall, in the pack's own axes: a painted steel
 // back plate, the shelf with its lip, the charging unit above with vents and
 // two lamps, its lead to the pack, a conduit to a wall outlet, a sign and
 // the check log on its clipboard.
 function station(world){
  const g=new T.Group(),put=joiner(g),cabinet=M(0x8f969a,.5,.35,null),back=-size.d/2-.02
  world.add(g)
  put(steelGrey,box(.5,.86,.004),0,.12,back);for(const x of [-.235,.235])put(steelGrey,box(.012,.86,.014),x,.12,back+.006)
  for(const x of [-.225,.225])for(const y of [-.27,.12,.51])put(chrome,along(hex(.007,.005)),x,y,back+.006)
  // Shelf with a rubber mat and a lip the pack stands behind; no strap: it
  // has to come off in one move.
  put(steelGrey,box(.4,.004,.195),0,-size.h/2-.016,.0);put(rubber,box(.38,.004,.17),0,-size.h/2-.012,-.004);put(steelGrey,box(.4,.03,.004),0,-size.h/2-.003,.0965)
  for(const x of [-.198,.198]){put(steelGrey,box(.004,.05,.17),x,-size.h/2+.006,-.01);put(steelGrey,box(.004,.09,.012),x,-size.h/2-.055,back+.012);put(steelGrey,box(.004,.012,.15),x,-size.h/2-.045,-.015,.5)}
  // The charging unit.
  const cy=.335,cz=back+.052
  put(cabinet,rbox(.24,.15,.095,.006),0,cy,cz);put(dark,box(.222,.132,.002),0,cy,cz+.0478)
  for(const x of [-1,1])for(let i=0;i<7;i++)put(dark,box(.001,.005,.06),x*.1202,cy-.042+i*.014,cz)
  put(chrome,along(cyl(.0085,.004,18)),-.08,cy-.035,cz+.049);put(dark,box(.018,.013,.004),-.08,cy-.035,cz+.052,.18)
  put(dark,cyl(.009,.02,12),-.1,cy-.083,cz+.01)
  // Conduit and outlet above.
  put(zinc,cyl(.0105,.5,14),.09,cy+.32,back+.022);put(zinc,cyl(.0145,.022,14),.09,cy+.085,back+.022);for(const y of [cy+.2,cy+.46])put(zinc,rbox(.05,.012,.026,.003),.09,y,back+.014)
  put.done()
  const add=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);g.add(o);return o}
  const label=canvasTex(444,264,(c,w,h)=>{c.fillStyle='#23272a';c.fillRect(0,0,w,h);c.fillStyle='#eef1ee';c.font='bold 30px Arial';c.textAlign='left';c.fillText('BATTERY CHARGER',28,48);c.font='bold 21px Arial';c.fillText('120 V AC IN · 24 V DC OUT · 5 A',28,82);c.strokeStyle='#5d6569';c.lineWidth=2;c.beginPath();c.moveTo(28,100);c.lineTo(w-28,100);c.stroke();c.font='bold 24px Arial';c.fillText('CHARGED',300,150);c.fillText('CHARGING',300,205);c.textAlign='center';c.fillText('POWER',62,236)})
  add(new T.PlaneGeometry(.222,.132),new T.MeshStandardMaterial({map:label,roughness:.6}),0,cy,cz+.0492)
  const lamp=(color,glow,y)=>{const m=new T.MeshStandardMaterial({color,emissive:glow,emissiveIntensity:0,roughness:.3});add(new T.SphereGeometry(.0055,14,8,0,pi*2,0,pi/2).rotateX(pi/2),m,.025,cy+y,cz+.0495);return m}
  const green=lamp(0x14502a,0x2cff80,-.006),amber=lamp(0x6b3a08,0xffa020,-.0335)
  const sign=canvasTex(720,250,(c,w,h)=>{c.fillStyle='#b3151d';c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=7;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#fff';c.textAlign='center';c.font='bold 62px Arial';c.fillText('RESTRAINT RELEASE',w/2,92);c.font='bold 46px Arial';c.fillText('BATTERY PACK',w/2,150);c.font='bold 28px Arial';c.fillText('Only pack on this ride. Return it to the charger.',w/2,206)})
  add(new T.PlaneGeometry(.31,.108),new T.MeshStandardMaterial({map:sign,roughness:.55}),-.082,.484,back+.0035)
  // The log on its clipboard, hung from the shelf.
  const log=canvasTex(440,600,(c,w,h)=>{
   c.fillStyle='#f6f4ec';c.fillRect(0,0,w,h);c.fillStyle='#222';c.textAlign='center';c.font='bold 27px Arial';c.fillText('BATTERY PACK · DAILY CHECK',w/2,52);c.strokeStyle='#9aa0a4';c.lineWidth=2
   const xs=[24,130,226,322,416];['Date','Volts','Lead','By'].forEach((t,i)=>{c.font='bold 20px Arial';c.fillText(t,(xs[i]+xs[i+1])/2,92)})
   for(let r=0;r<=12;r++){c.beginPath();c.moveTo(24,104+r*38);c.lineTo(416,104+r*38);c.stroke()}for(const x of xs){c.beginPath();c.moveTo(x,104);c.lineTo(x,560);c.stroke()}
   c.font='italic 23px Georgia';c.fillStyle='#26407c';for(let r=0;r<9;r++){const y=131+r*38;['9/'+(4+r),(25.8+.1*Math.floor(rnd()*4)).toFixed(1),'ok',['JT','MR','KL'][Math.floor(rnd()*3)]].forEach((t,i)=>c.fillText(t,(xs[i]+xs[i+1])/2+3*rnd(),y+3*rnd()))}
  })
  const clip=new T.Group(),pc=joiner(clip);pc(M(0x7a5230,.75,0,null),rbox(.2,.27,.004,.002),0,0,0);pc(chrome,rbox(.07,.022,.008,.002),0,.12,.005);pc(chrome,across(cyl(.005,.07,12)),0,.131,.006);pc.done()
  const sheet=new T.Mesh(new T.PlaneGeometry(.184,.25),new T.MeshStandardMaterial({map:log,roughness:.85}));sheet.position.set(0,-.012,.0025);clip.add(sheet);clip.position.set(.03,-.35,back+.03);clip.rotation.set(-.06,0,.025);g.add(clip)
  // The charging lead: into the pack's socket, or hanging down without it.
  const cordM=rubber,plugged=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-.1,cy-.09,cz+.01),V(-.12,cy-.15,cz+.02),V(-.215,.1,-.01),V(-.232,-.02,.0),V(-.212,-.055,0)]),30,.0042,8),cordM),loose=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-.1,cy-.09,cz+.01),V(-.115,cy-.16,cz+.02),V(-.15,.02,back+.03),V(-.155,-.05,back+.03)]),24,.0042,8),cordM)
  const tip=(p,horizontal)=>{const q=new T.Group(),t=joiner(q);t(dark,rbox(.03,.026,.03,.005),0,0,0);t(rubber,horizontal?across(cyl(.007,.02,10)):cyl(.007,.02,10),horizontal?-.022:0,horizontal?0:.022,0);t.done();q.position.copy(p);g.add(q);return q}
  g.add(plugged,loose);const on=tip(V(-.196,-.055,0),true),off=tip(V(-.155,-.075,back+.03),false)
  const pk=pack();g.add(pk);const hung=connector();hung.position.copy(clipAt);hung.rotation.z=pi/2;pk.add(hung)
  const lead=new T.Mesh(coil(leadAt.clone().add(V(.004,-.004,0)),clipAt.clone().add(V(.0,-.078,0)),{turns:4,r:.011,plain:.3}),rubber);lead.castShadow=true;pk.add(lead)
  function update(here,t){pk.visible=plugged.visible=on.visible=here;loose.visible=off.visible=!here;green.emissiveIntensity=here?1.7:0;amber.emissiveIntensity=here?0:1.5*(Math.floor(t*1.5)%2)}
  update(true,0);return {g,pack:pk,update}
 }
 return {pack,connector,station,cordM:rubber}
}
