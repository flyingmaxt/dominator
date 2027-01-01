// A coaster's power room in three.js, under its platform: painted block walls up
// to the platform's own steel and deck, a sealed floor with rubber mats, tube
// lamps, a cable tray over the cabinets (switchgear.js), the compressor with its
// piping and what hangs on the walls. How it is fitted out is a reconstruction
// of an ordinary American control room (REALISM.md). Everything in it lies in the
// room's plan (switchplan.js) and is lit by its own lamps (roomlight.js).
import * as T from 'three'
import {prep,bx} from './along.js'
import {roomLight} from './roomlight.js'
import {finishes,atlas,kit,relief,lumps,rnd,text,pi} from './switchparts.js'
import {switchgear,high,eye} from './switchgear.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const zinc=0xb9bfc1,dark=0x2a2e30,black=0x17191b
// What the ride says about it:
//  plan, at, half: as for switchplan.js; layout: what that made of them;
//  steel: {x,z} the platform's beam overhead, with z also the column under it;
//  titles, feeds, drives, lowAir, full: as for switchgear.js; io: its wiring;
//  name: on the log; steps: the six lines of the start-up sheet;
//  lockGear(world): the LOCKOUT switch with its hasp; doorAt(s): how far the
//  room's door is open, 0 to 1; deck: how high the walls outside go, if they are
//  drawn here.
export function makePowerRoom({world,S,plan,at,half,layout,steel:column,titles,feeds,drives,lowAir,full,io,name,steps,lockGear,doorAt,deck}){
 const {canvasTex}=S,{x0,x1,z0,z1,floor,ceil,front,wall,door}=plan,{cab,room,turned}=layout,base=floor+.1,row=Object.values(cab),row0=Math.min(...row.map(c=>c.left)),row1=Math.max(...row.map(c=>c.right))
 const root=new T.Group();root.userData.keep=true;root.position.set(at.x,at.y??0,at.z);root.rotation.y=half?pi:0;world.add(root)
 const inner=new T.Group();inner.userData.keep=true;root.add(inner)
 const lampZ=4.95,lampY=2.42,lampsAt=[2.7,5.12]
 const light=roomLight({lamps:lampsAt.map(x=>[x,lampZ,.6,.055]),y:lampY-.05,walls:[x0,x1,z0,z1],floor,front:front-.015,top:base+high-.02,row:[row0-.02,row1+.02],at,half})
 const skin=finishes(),sheet=atlas(4096,4096),flat=kit(inner,skin,sheet)
 const lit=o=>light.lit(new T.MeshStandardMaterial(o)),mesh=(g,m,p=inner)=>{const o=new T.Mesh(g,m);o.receiveShadow=true;o.userData.keep=true;p.add(o);return o}
 // ---- Walls: painted block, darker paint up to a man's waist.
 {
  const n=512,rough=lumps(n,3),big=lumps(n,40),joint=(x,y)=>{const row=Math.floor(y/128),u=(x+(row%2)*128)%256,v=y%128,d=Math.min(u,256-u,v,128-v);return d<3?0:d<6?(d-3)/3:1}
  const normalMap=relief(n,1.7,(x,y)=>joint(x,y)*1.1+rough(x,y)*.34+big(x,y)*.4)
  const map=canvasTex(n,n,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=244+Math.floor(rnd()*9);g.fillStyle=`rgb(${v},${v},${v-1})`;g.fillRect(x*256+(y%2)*128+4,h-(y+1)*128+4,248,120)}g.fillStyle='rgba(120,116,104,.05)';for(let i=0;i<500;i++)g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*2)},true)
  const paint=(color,roughness)=>lit({color,map,normalMap,normalScale:new T.Vector2(.75,.75),roughness}),upper=paint(0xe4e2d8,.52),lower=paint(0x8b9499,.4),waist=1.26
  const strip=(w,x,z,ry,a,b,m)=>{const g=new T.PlaneGeometry(w,b-a),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,(uv.getX(i)-.5)*w/.8,(a+uv.getY(i)*(b-a))/.8);const o=mesh(g,m);o.position.set(x,(a+b)/2,z);o.rotation.y=ry}
  const side=(w,x,z,ry,a=floor)=>{if(a<waist)strip(w,x,z,ry,a,waist,lower);strip(w,x,z,ry,Math.max(a,waist),ceil,upper)},head=1.92
  side(x1-x0,(x0+x1)/2,z0+.002,0);side(x1-x0,(x0+x1)/2,z1-.002,pi);side(z1-z0,x0+.002,(z0+z1)/2,pi/2)
  side(door.z0-z0,x1-.002,(z0+door.z0)/2,-pi/2);side(z1-door.z1,x1-.002,(z1+door.z1)/2,-pi/2);side(door.z1-door.z0,x1-.002,(door.z0+door.z1)/2,-pi/2,head)
  // The doorway through the wall.
  for(const z of [door.z0,door.z1])flat.box('paint',0x5a6266,(x1+wall)/2,(floor+head)/2,z,wall-x1+.05,head-floor,.03);flat.box('paint',0x5a6266,(x1+wall)/2,head+.015,(door.z0+door.z1)/2,wall-x1+.05,.03,door.z1-door.z0+.03)
 }
 // ---- The floor: gray epoxy, scuffed where people walk; the mats, the line.
 {
  const n=1024,map=canvasTex(n,n,(g,w,h)=>{
   g.fillStyle='#8d9396';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const v=rnd();g.fillStyle=v<.5?`rgba(60,64,66,${rnd()*.07})`:`rgba(205,209,208,${rnd()*.07})`;const r=2+rnd()*26;g.beginPath();g.ellipse(rnd()*w,rnd()*h,r,r*(.3+rnd()*.7),rnd()*3,0,7);g.fill()}
   g.lineCap='round';for(let i=0;i<70;i++){g.strokeStyle=`rgba(38,40,42,${.05+rnd()*.12})`;g.lineWidth=1+rnd()*3;const x=rnd()*w,y=rnd()*h,a=rnd()*7,l=10+rnd()*60;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5+4,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
   for(let i=0;i<26;i++){g.fillStyle='rgba(176,172,162,.5)';g.beginPath();const x=rnd()*w,y=rnd()*h;g.ellipse(x,y,1+rnd()*5,1+rnd()*3,rnd()*3,0,7);g.fill()}
  },true)
  const soft=lumps(256,21),fine=lumps(256,4),normalMap=relief(256,.9,(x,y)=>soft(x,y)*1.3+fine(x,y)*.28)
  const lx=x1-x0,lz=z1-z0,g=new T.PlaneGeometry(lx,lz).rotateX(-pi/2),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*lx/2.1,uv.getY(i)*lz/2.1);map.repeat.set(1,1);normalMap.repeat.set(2.6,2.6);mesh(g,lit({map,normalMap,normalScale:new T.Vector2(.14,.14),roughness:.3})).position.set((x0+x1)/2,floor+.0025,(z0+z1)/2)
  flat.box('plain',0x777d80,(x1+wall)/2,floor+.001,(door.z0+door.z1)/2,wall-x1+.01,.003,door.z1-door.z0)
  // Switchboard matting: ribbed black rubber along the cabinets' fronts.
  const rib=relief(64,2.2,x=>.5+.5*Math.sin(x/64*8*2*pi)),m0=row0,m1=row1+.25,d0=front+.06,d1=front+.84,h=.007
  const mat=lit({color:0x1c1e1f,roughness:.62,normalMap:rib,normalScale:new T.Vector2(.8,.8)}),mg=new T.BoxGeometry(m1-m0,h,d1-d0),q=mg.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,mg.attributes.position.getZ(i)/.05,mg.attributes.position.getX(i)/.05);mesh(mg,mat).position.set((m0+m1)/2,floor+.0025+h/2,(d0+d1)/2)
  for(const z of [d0,d1])flat.box('plain',0x1a1c1d,(m0+m1)/2,floor+.005,z,m1-m0,.006,.02,.002)
  const lineZ=front+1.07;flat.box('plain',0xe2b900,(x0+x1)/2-.1,floor+.0032,lineZ,x1-x0-.35,.0012,.051);const words=lit({map:canvasTex(744,80,(c,W,H)=>{c.clearRect(0,0,W,H);text(c,'KEEP CLEAR  42 IN',W/2,H*.54,H*.8,'#d9b300','center','bold',W*.96)}),transparent:true,roughness:.4,depthWrite:false});for(const x of [2.9,5.1]){const o=mesh(new T.PlaneGeometry(.6,.0645).rotateX(-pi/2),words);o.position.set(x,floor+.0036,lineZ+.075)}
 }
 // ---- Overhead: the platform's deck on its beams.
 {
  const s=[],p=.152,d=.05,n=Math.ceil((z1-z0)/p);for(let i=0;i<=n;i++){const z=z0+i*p;s.push([z,0],[z+p*.42,0],[z+p*.55,d],[z+p*.87,d])}
  const pos=[],nor=[],idx=[],col=[];for(let i=0;i+1<s.length;i++){const [a,ya]=s[i],[b,yb]=s[i+1];if(b>z1)break;const l=Math.hypot(b-a,yb-ya),v=pos.length/3;pos.push(x0,ceil-d+ya,a,x1,ceil-d+ya,a,x1,ceil-d+yb,b,x0,ceil-d+yb,b);for(let k=0;k<4;k++){nor.push(0,-(b-a)/l,(yb-ya)/l);col.push(.5,.52,.525)}idx.push(v,v+1,v+2,v,v+2,v+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);;mesh(g,lit({vertexColors:true,roughness:.55,metalness:.35}))
  const ink=0x2b3037;flat.box('paint',ink,column.x,ceil-.19,(z0+z1)/2,.214,.38,z1-z0);for(const y of [ceil-.372,ceil-.06])flat.box('paint',ink,column.x,y,(z0+z1)/2,.27,.02,z1-z0)
  for(const x of [1.95,4.05])flat.box('paint',ink,x,ceil-.11,(z0+z1)/2,.012,.16,z1-z0),flat.box('paint',ink,x+.03,ceil-.186,(z0+z1)/2,.07,.012,z1-z0)
  // The roof's column that stands in the room, on its base plate.
  if(column.z!=null){const {x,z}=column;for(const k of [-1,1])flat.box('paint',ink,x,(floor+ceil)/2,z+k*.14,.248,ceil-floor,.03);flat.box('paint',ink,x,(floor+ceil)/2,z,.03,ceil-floor,.27)
  flat.box('paint',ink,x,floor+.024,z,.42,.028,.46);flat.box('plain',0x8c8a83,x,floor+.006,z,.45,.012,.49);for(const a of [-.16,.16])for(const b of [-.19,.19]){flat.cyl('metal',0x9a9fa1,'y',x+a,floor+.05,z+b,.017,.018,6);flat.cyl('metal',0x9a9fa1,'y',x+a,floor+.07,z+b,.0095,.05,10)}
  const stripes=(c,W,H)=>{c.fillStyle='#e6b800';c.fillRect(0,0,W,H);c.fillStyle='#17191b';for(let y=-W;y<H+W;y+=W*.9){c.beginPath();c.moveTo(0,y+W*.55);c.lineTo(W,y);c.lineTo(W,y+W*.42);c.lineTo(0,y+W*.97);c.fill()}};for(const k of [-1,1])flat.face(x,.72,z+k*.1555,.2,1.1,.8,stripes,{ry:k<0?pi:0,key:'hazard'})}
 }
 // ---- The lamps: sealed fixtures on short hangers, their conduit.
 const glow=new T.MeshBasicMaterial({color:0xf6faff}),emt=(...p)=>flat.wire(zinc,p,.0118,{s:'zinc',seg:10,n:p.length*6})
 for(const x of lampsAt){
  flat.box('plain',0xc9cdcb,x,lampY,lampZ,1.27,.05,.13,.018);const lens=mesh(new T.BoxGeometry(1.2,.05,.105),glow);lens.position.set(x,lampY-.035,lampZ);for(const k of [-.45,0,.45])for(const s of [-1,1])flat.box('metal',zinc,x+k,lampY-.012,lampZ+s*.066,.03,.045,.004)
  for(const k of [-.48,.48]){flat.wire(0xaab0b2,[[x+k,lampY+.02,lampZ],[x+k,ceil-.05,lampZ]],.0025,{s:'metal'});flat.box('zinc',zinc,x+k,ceil-.055,lampZ,.06,.012,.05)}
 }
 emt([lampsAt[0]+.64,lampY+.004,lampZ],[lampsAt[1]-.64,lampY+.004,lampZ]);emt([lampsAt[1]+.64,lampY+.004,lampZ],[5.98,lampY+.004,lampZ],[6.02,lampY-.15,lampZ-.02],[6.1,2.27,lampZ-.05],[6.42,2.27,lampZ-.08],[6.5,2.35,lampZ-.1],[x1-.05,2.35,4.66],[x1-.03,2.3,4.62],[x1-.03,1.36,4.62])
 // ---- Cable tray over the cabinets on strut and rods, and what lies in it.
 const trayY=2.17,tz0=3.58,tz1=3.92
 {
  const from=x0,to=6.62,m=(from+to)/2,l=to-from;for(const z of [tz0,tz1]){flat.box('zinc',zinc,m,trayY+.035,z,l,.075,.003);for(const y of [trayY,trayY+.072])flat.box('zinc',zinc,m,y,z+(z===tz0?.009:-.009),l,.003,.02)}
  for(let x=from+.12;x<to;x+=.229)flat.box('zinc',zinc,x,trayY+.008,(tz0+tz1)/2,.026,.016,tz1-tz0-.004)
  for(const x of [...(x0<1?[.62]:[]),1.62,2.86,4.3,5.56,6.5]){flat.box('zinc',0xa7adaf,x,trayY-.024,(tz0+tz1)/2,.041,.041,tz1-tz0+.16);for(const z of [tz0-.05,tz1+.05]){flat.cyl('zinc',0xa7adaf,'y',x,(trayY-.03+ceil)/2,z,.0048,ceil-trayY+.03,8);for(const y of [trayY+.002,trayY-.05])flat.cyl('metal',0xb9bfc1,'y',x,y,z,.0095,.008,6)}}
  // Where it goes out through the wall to the track: a sleeve, stopped with red putty.
  flat.box('plain',0x8c2a22,x0+.008,trayY+.04,(tz0+tz1)/2,.02,.16,.42,.004)
  const top=base+high,cable=(id,dx,r,color,z,y,{from=x0+.004,dz=0}={})=>{
   const c=cab[id],x=c.x+dx,w=()=>(rnd()-.5)*.012,s=Math.sign(x-from),bend=Math.max(.07,r*7),pts=[[from,y,z]];if(from!==x0+.004)pts.unshift([from-s*bend*.7,y-.05,z],[from-s*bend,y-.13,z],[from-s*bend,top+.02,z])
   for(let a=from+s*.45;s*(x-s*.3-a)>0;a+=s*.55)pts.push([a,y+w()*.5,z+w()]);pts.push([x-s*bend,y,z],[x-s*bend*.25,y-bend*.3,z+dz*.3],[x,y-bend,z+dz*.7],[x,top+.05,z+dz],[x,top-.01,z+dz]);flat.wire(color,pts,r,{seg:9,n:Math.min(70,pts.length*5)})
   for(const [X,Z] of [[x,z+dz],...(from!==x0+.004?[[from-s*bend,z]]:[])]){flat.cyl('plain',0x1a1c1e,'y',X,top+.032,Z,r+.006,.034,14,r+.0035);flat.cyl('plain',0x26292c,'y',X,top+.008,Z,r+.0105,.016,6)}
  }
  const low=trayY+.018
  // To the ride: the lift's motor, the tires', the air's, the control system's.
  for(let i=0;i<3;i++)cable('lift',-.24+i*.09,.0135,0xe07a1f,tz0+.03+i*.031,low+.0135);cable('lift',.06,.0075,0x2e8b3a,tz0+.124,low+.008)
  for(let i=0;i<6;i++)cable('tires',-.32+i*.075,.0078,0xe07a1f,tz0+.148+i*.0175,low+.008);cable('tires',.2,.005,0x7a5aa8,tz0+.255,low+.005)
  for(let i=0;i<2;i++)cable('air',.08+i*.1,.0085,0x1c1e20,tz0+.275+i*.02,low+.009);cable('air',.3,.006,0x8f9698,tz0+.31,low+.006)
  for(let i=0;i<8;i++)cable('plc',-.42+i*.082,[.0082,.0095,.0066][i%3],[0x8f9698,0x23262a,0xd8b52a,0x2a5caa][i%4],tz0+.16+i*.0185,low+.025)
  // A second bank of small drives, if there is one.
  for(const c of row)if(c.kind==='bank'&&c.id!=='tires')for(let i=0;i<5;i++)cable(c.id,-.3+i*.08,.0078,i===4?0x7a5aa8:0xe07a1f,tz0+.09+i*.019,low+.03)
  // From the main to the others.
  const mx=cab.main.x;for(let i=0;i<3;i++)cable('lift',.18+i*.05,.0115,0x17191b,tz0+.05+i*.027,low+.038,{from:mx-.16+i*.06});for(let i=0;i<2;i++)cable('tires',.3+i*.05,.0078,0x17191b,tz0+.2+i*.02,low+.042,{from:mx+.05+i*.04});cable('plc',.42,.0085,0x17191b,tz0+.27,low+.012,{from:mx+.14});cable('air',-.2,.007,0x17191b,tz0+.292,low+.04,{from:mx+.2})
  // The supply itself: two rigid conduits down from the deck.
  for(const k of [-.13,.05]){const x=mx+k-.02;flat.cyl('zinc',zinc,'y',x,(top+ceil)/2,z0+.075,.0445,ceil-top,20);for(const y of [top+.012,ceil-.12]){flat.cyl('zinc',0x9da4a6,'y',x,y,z0+.075,.056,.024,8)}flat.cyl('zinc',0x9da4a6,'y',x,top+.2,z0+.075,.05,.05,20)}
  flat.tag('480 V SERVICE',mx-.06,2.08,z0+.122,.16,.03,{colors:['#f07a12','#111'],back:0xc96510})
  // Strut on the wall behind, holding them.
  flat.box('zinc',0xa7adaf,mx-.06,2.3,z0+.022,.42,.041,.041)
 }
 // ---- The compressor: two stages in line on their receiver, belt and guard.
 const pump=new T.Group(),wheel=new T.Group(),pz=5.45,px=2.3;pump.position.set(px,floor,pz);pump.userData.keep=true;inner.add(pump)
 {
  const k=kit(pump,skin,sheet),blue=0x26476f,iron=0x3a3f43,al=0xc2c6c7
  k.put('paint',blue,new T.CapsuleGeometry(.23,.98,10,36).rotateZ(pi/2).translate(0,.4,0));for(const x of [-.42,.42])k.put('paint',0x223f63,new T.TorusGeometry(.2305,.004,6,40).rotateY(pi/2).translate(x,.4,0))
  for(const x of [-.46,.46])for(const z of [-.17,.17]){k.box('paint',blue,x,.12,z,.055,.19,.008);k.box('paint',blue,x,.026,z,.09,.008,.09);k.box('plain',black,x,.012,z,.1,.024,.1,.006);k.cyl('metal',al,'y',x,.036,z,.009,.014,6)}
  k.box('paint',blue,.02,.645,0,1.02,.012,.36);for(const x of [-.4,.44])k.box('paint',blue,x,.62,0,.03,.05,.3)
  // The motor: finned, its box and nameplate.
  k.cyl('paint',0x777d80,'x',-.3,.79,.03,.105,.27,28);for(let i=0;i<26;i++){const a=i/26*2*pi;if(Math.abs(Math.sin(a)+1)<.25)continue;k.put('paint',0x777d80,bx(.25,.014,.003).translate(0,.11,0).rotateX(a).translate(-.3,.79,.03))}
  for(const s of [-1,1])k.cyl('paint',0x6c7275,'x',-.3+s*.145,.79,.03,s<0?.112:.1,.03,28);k.box('paint',0x777d80,-.3,.665,.03,.2,.03,.22);k.box('paint',0x6c7275,-.3,.83,.145,.12,.1,.05,.006);k.face(-.3,.77,-.0775,.09,.05,3.4,(g,W,H)=>{g.fillStyle='#c9ccca';g.fillRect(0,0,W,H);text(g,'10 HP  3 PH  460 V',W/2,H*.3,H*.2);text(g,'1760 RPM  12.4 A',W/2,H*.65,H*.18)},{ry:pi})
  k.wire(0x4b5053,[[-.3,.83,.17],[-.34,.8,.22],[-.4,.5,.25],[-.45,.12,.27],[-.45,.04,.32]],.012,{seg:8})
  // Crankcase, two finned cylinders of unequal bore, their heads, the intercooler.
  k.box('plain',iron,.24,.76,.01,.25,.2,.2,.03);k.cyl('plain',iron,'z',.24,.76,-.1,.075,.03,28);k.cyl('metal',0xb9a06a,'z',.3,.69,.115,.014,.02,6);k.cyl('clear',0xffffff,'z',.24,.7,.112,.018,.01,16)
  for(const [x,r] of [[.17,.07],[.32,.05]]){k.cyl('plain',iron,'y',x,.94,.01,r*.78,.18,24);for(let i=0;i<8;i++)k.cyl('zinc',0x8a9092,'y',x,.872+i*.0195,.01,r,.0045,28);k.cyl('plain',iron,'y',x,1.045,.01,r*.95,.04,24);for(let i=0;i<6;i++)k.cyl('metal',al,'y',x+Math.cos(i*pi/3+.3)*r*.74,1.07,.01+Math.sin(i*pi/3+.3)*r*.74,.006,.014,6)}
  k.wire(0xb87333,[[.17,1.05,.08],[.17,1.08,.13],[.24,1.1,.15],[.32,1.08,.12],[.32,1.05,.06]],.011,{s:'metal',seg:10,n:26});for(let i=0;i<9;i++)k.put('metal',al,new T.TorusGeometry(.0165,.0016,4,16).rotateY(pi/2).translate(.205+i*.009,1.094,.146))
  k.wire(0xb87333,[[.32,1.05,-.04],[.38,1.08,-.06],[.45,1,-.06],[.47,.8,-.03],[.47,.64,0]],.0095,{s:'metal',seg:10,n:24})
  k.cyl('plain',black,'x',.075,1.05,.01,.012,.07,12);k.cyl('plain',black,'y',.04,1.09,.01,.05,.1,24);for(let i=0;i<5;i++)k.cyl('plain',0x2b2f32,'y',.04,1.055+i*.018,.01,.052,.004,24)
  // Beside the guard, where hands and eyes get at them: pressure switch and
  // gauge on one end, the relief valve on the other, the drain's valve in front.
  k.box('plain',0x2a2e31,.6,.75,0,.09,.08,.06,.006);k.cyl('metal',0xb9a06a,'y',.6,.65,0,.009,.13,10);k.cyl('metal',0xb9a06a,'z',.6,.655,-.022,.006,.044,10);k.cyl('metal',al,'z',.6,.655,-.05,.032,.018,28);k.face(.6,.655,-.0596,.044,.044,4,(g,W,H)=>{g.fillStyle='#fafaf5';g.fillRect(0,0,W,H);g.strokeStyle='#111';g.lineWidth=2;for(let i=0;i<=10;i++){const a=(-225+27*i)*pi/180;g.beginPath();g.moveTo(W/2+Math.cos(a)*W*.46,H/2+Math.sin(a)*W*.46);g.lineTo(W/2+Math.cos(a)*W*.38,H/2+Math.sin(a)*W*.38);g.stroke()}text(g,'PSI',W/2,H*.72,H*.14)},{ry:pi})
  k.cyl('metal',0xb9a06a,'y',-.58,.64,0,.011,.08,10);k.put('metal',steelRing,new T.TorusGeometry(.012,.0018,5,16).translate(-.58,.69,0))
  k.cyl('metal',0xb9a06a,'y',0,.155,0,.012,.05,10);k.wire(0x3b6fb0,[[0,.13,0],[.02,.09,.06],[.1,.06,.2],[.16,.03,.3]],.005,{seg:6});k.wire(0xb9a06a,[[0,.14,0],[0,.1,-.05],[0,.1,-.22]],.008,{s:'metal',seg:8});k.cyl('metal',0xb9a06a,'z',0,.1,-.235,.014,.05,12);k.box('plain',0xd8a900,.018,.121,-.235,.06,.006,.014,.002)
  k.cyl('metal',0xb9a06a,'x',.74,.42,0,.018,.06,12);k.box('plain',0xd8a900,.76,.455,0,.075,.007,.016,.002);k.cyl('metal',0xb9a06a,'y',.745,.44,0,.008,.03,8)
  k.face(-.05,.42,.2325,.3,.07,2.4,(g,W,H)=>{g.fillStyle='#26476f';g.fillRect(0,0,W,H);text(g,'BRAKE AIR',W/2,H*.32,H*.5,'#eef1f2');text(g,'80 GAL   MAWP 200 PSI',W/2,H*.78,H*.24,'#cfd8df')});k.face(-.05,.42,-.2325,.3,.07,2.4,(g,W,H)=>{g.fillStyle='#26476f';g.fillRect(0,0,W,H);text(g,'BRAKE AIR',W/2,H*.32,H*.5,'#eef1f2');text(g,'80 GAL   MAWP 200 PSI',W/2,H*.78,H*.24,'#cfd8df')},{ry:pi})
  k.face(-.05,.56,-.1665,.13,.05,3,(g,W,H)=>{g.fillStyle='#f4c400';g.fillRect(0,0,W,H);text(g,'⚠ STARTS WITHOUT WARNING',W/2,H*.52,H*.3,'#111','center','bold',W*.94)},{ry:pi,rx:.78})
  // Belts to the flywheel on the aisle side, behind a wire guard.
  k.cyl('metal',0x6a7073,'z',-.3,.79,-.135,.05,.045,28);for(const z of [-.128,-.146])for(const s of [-1,1])k.lead(black,[[-.3+.006*s,.79+s*.05,z],[.24,.76+s*.152,z]],.0055)
  const guard=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#e0b400';g.lineWidth=9;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke()}},true)
  const s=new T.Shape();s.absarc(.24,.76,.19,-pi/2,pi/2);s.absarc(-.3,.79,.085,pi/2,pi*1.5);s.closePath();const gg=new T.ShapeGeometry(s,28),uv=gg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.052,uv.getY(i)/.052);const o=mesh(gg,lit({map:guard,alphaTest:.4,side:T.DoubleSide,roughness:.45}),pump);o.position.z=-.185
  const edge=s.getPoints(28).map(q=>[q.x,q.y,-.185]);edge.push(edge[0]);k.wire(0xe0b400,edge,.005,{seg:6,n:90});for(const [x,y] of [[.24,.57],[.43,.76],[.24,.95],[-.3,.875],[-.385,.79],[-.3,.705]])k.lead(0xe0b400,[[x,y,-.185],[x,y,-.1]],.004)
  const f=kit(wheel,skin,sheet);f.put('plain',iron,new T.TorusGeometry(.142,.0135,10,44));for(let i=0;i<5;i++){f.put('plain',iron,bx(.13,.026,.014).translate(.075,0,0).rotateZ(i*2*pi/5))}f.cyl('metal',al,'z',0,0,0,.028,.05,20);f.done();wheel.position.set(.24,.76,-.137);wheel.userData.keep=true;pump.add(wheel);k.done({shadow:true})
 }
 // ---- Its piping: blue pipe up the wall, filter and regulator, over to the cabinet.
 {
  const pipe=(r,...p)=>flat.wire(0x1f5fa8,p,r,{s:'paint',seg:12,n:p.length*8}),z=z1-.07,x=px+.95,dx=cab.air.x-.26
  flat.wire(0x2a2d30,[[px+.77,floor+.42,pz],[px+.85,floor+.42,pz],[x-.02,floor+.46,pz+.12],[x,floor+.62,z-.03],[x,floor+.78,z]],.016,{seg:10,n:30});pipe(.0165,[x,floor+.78,z],[x,1.02,z]);pipe(.0165,[x,1.5,z],[x,2.36,z],[x-.03,2.42,z-.02],[x-.1,2.44,z-.05],[x-.12,2.44,z-.2],[x-.12,2.44,4.1],[x-.13,2.44,3.98],[x-.2,2.44,3.93],[dx+.1,2.44,3.93],[dx+.03,2.42,3.92],[dx,2.34,3.89],[dx,base+high,3.84])
  for(const [a,b,c,ax] of [[x,.98,z,'y'],[x,1.54,z,'y'],[x,2.1,z,'y'],[dx,2.05,3.855,'y']])flat.cyl('metal',0x9da4a6,ax,a,b,c,.024,.04,16)
  flat.cyl('metal',0xb9a06a,'y',x,1.045,z,.02,.05,12);flat.box('plain',0xd8a900,x+.035,1.05,z-.035,.085,.008,.018,.002)
  for(const [y,glass] of [[1.14,true],[1.3,false],[1.44,true]]){flat.box('zinc',0xc0c5c7,x,y+.035,z,.062,.05,.062,.008);if(glass){flat.cyl('plain',0xc9d3d6,'y',x,y-.028,z,.026,.075,20,.029);flat.cyl('metal',0xb9a06a,'y',x,y-.072,z,.007,.014,8)}else{flat.cyl('plain',black,'y',x,y-.02,z,.024,.05,20);flat.cyl('metal',0xd3d6d8,'z',x,y+.035,z-.042,.024,.022,24);flat.face(x,y+.035,z-.0535,.042,.042,4,(g,W,H)=>{g.fillStyle='#fafaf5';g.fillRect(0,0,W,H);g.strokeStyle='#111';g.lineWidth=2;for(let i=0;i<=8;i++){const a=(-225+33.75*i)*pi/180;g.beginPath();g.moveTo(W/2+Math.cos(a)*W*.46,H/2+Math.sin(a)*W*.46);g.lineTo(W/2+Math.cos(a)*W*.36,H/2+Math.sin(a)*W*.36);g.stroke()}g.strokeStyle='#c4161c';g.lineWidth=4;g.beginPath();g.moveTo(W/2,H/2);g.lineTo(W*.72,H*.28);g.stroke()},{ry:pi})}}
  for(const y of [.9,1.7,2.25])flat.box('zinc',zinc,x,y,z1-.03,.06,.03,.06)
  const mark=(a,b,c,ry,key)=>flat.face(a,b,c,.2,.03,3,(g,W,H)=>{g.fillStyle='#1c5fb0';g.fillRect(0,0,W,H);text(g,'COMPRESSED AIR  ➜',W/2,H*.54,H*.62,'#fff','center','bold',W*.92)},{ry,key});mark(2.4,2.44,3.95,0,'airflow')
 }
 // ---- On the wall over the compressor: the transformer for lights and outlets
 // with their panelboard on the end wall beside it.
 {
  const x=2.12,y=1.78,z=z1-.18;flat.box('paint',0x7d8488,x,y,z,.42,.46,.32,.008);for(const s of [-1,1])flat.box('zinc',zinc,x+s*.17,y-.26,z1-.16,.041,.05,.3);for(let i=0;i<9;i++)flat.box('plain',0x1d2022,x,y-.17+i*.013,z-.161,.32,.0055,.002)
  flat.face(x,y+.08,z-.1605,.2,.12,2.6,(g,W,H)=>{g.fillStyle='#e8e8e2';g.fillRect(0,0,W,H);text(g,'DRY TYPE TRANSFORMER',W/2,H*.16,H*.13);text(g,'TX-1   15 kVA',W/2,H*.4,H*.17);text(g,'480 V  :  208Y/120 V',W/2,H*.64,H*.13);text(g,'150 °C RISE',W/2,H*.85,H*.11)},{ry:pi})
  emt([x+.12,y+.23,z1-.08],[x+.12,ceil-.1,z1-.08],[x+.12,ceil-.07,z1-.1],[x+.12,ceil-.07,z1-.4]);emt([x-.22,y,z1-.1],[x-.42,y,z1-.1],[x0+.07,y,z1-.1],[x0+.045,y,z1-.14],[x0+.045,y,5.56])
  const lz=5.3,ly=1.62;flat.box('paint',0x9aa1a2,x0+.05,ly,lz,.1,.9,.52,.004);flat.box('paint',0x9aa1a2,x0+.106,ly-.02,lz,.012,.68,.36,.003);flat.box('plain',black,x0+.114,ly-.02,lz-.155,.008,.05,.016,.003);flat.face(x0+.1125,ly+.26,lz,.2,.045,3,(g,W,H)=>{g.fillStyle='#16181a';g.fillRect(0,0,W,H);text(g,'PANEL LP-1',W/2,H*.33,H*.4,'#f3f3ee');text(g,'208Y/120 V  LIGHTS, OUTLETS',W/2,H*.76,H*.25,'#f3f3ee','center','bold',W*.9)},{ry:pi/2})
  emt([x0+.05,ly+.45,lz],[x0+.05,ceil-.06,lz])
 }
 // ---- Cooling over the end wall: a split unit and its line.
 {const z=4.62,y=2.33;flat.box('plain',0xe9ebe9,x0+.105,y,z,.2,.27,.78,.03);flat.box('plain',0x2c3032,x0+.2,y-.112,z,.02,.03,.66,.006);for(let i=0;i<3;i++)flat.box('plain',0xcfd3d1,x0+.2075,y+.06-i*.03,z,.003,.004,.7);flat.face(x0+.2095,y-.02,z-.28,.05,.02,4,(g,W,H)=>{g.fillStyle='#e9ebe9';g.fillRect(0,0,W,H);text(g,'22°C',W/2,H*.55,H*.8,'#2f9e4f')},{ry:pi/2});flat.wire(0xe4e4de,[[x0+.05,y-.1,z+.3],[x0+.03,y-.2,z+.36],[x0+.025,1.2,z+.4],[x0+.025,floor+.02,z+.4]],.011,{seg:8})}
 // ---- Along the wall across from the cabinets.
 const hangs={sheet:4.5,extinguisher:6.95}
 {
  const print=(w,h,x,y,px,draw,key)=>flat.face(x,y,z1-.0075,w,h,px,draw,{ry:pi,key}),frame=(w,h,x,y,c)=>flat.box('plain',c,x,y,z1-.003,w,h,.005)
  frame(.64,.44,hangs.sheet,1.62,0x23272a);print(.62,.42,hangs.sheet,1.62,1.6,(c,W,H)=>{c.fillStyle='#fdfdf9';c.fillRect(0,0,W,H);c.fillStyle='#0d4f8b';c.fillRect(0,0,W,H*.17);text(c,'START-UP',W/2,H*.09,H*.1,'#fff');steps.forEach((t,i)=>text(c,t,W*.045,H*(.27+i*.13),H*.062,i===5?'#b3141a':'#1a1a1a','left'))})
  flat.box('plain',0xe9e9e4,3.86,1.68,z1-.004,.44,.3,.004,.002);print(.436,.296,3.86,1.68,1.5,(c,W,H)=>{c.fillStyle='#c4161c';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.fillRect(W*.03,H*.33,W*.94,H*.62);text(c,'DANGER',W/2,H*.17,H*.24,'#fff');text(c,'LOCK OUT AND TAG OUT',W/2,H*.52,H*.105);text(c,'BEFORE ANYBODY GOES',W/2,H*.68,H*.095);text(c,'ON THE TRACK',W/2,H*.81,H*.095)})
  for(const x of [-.21,.21])for(const y of [-.14,.14])flat.cyl('metal',0xb9bfc1,'z',3.86+x*.95,1.68+y*.95,z1-.008,.005,.004,10)
  // A folding steel shelf with the maintenance log, binders and a flashlight.
  const sx=3.98,sy=1.02;flat.box('paint',0x747b7f,sx,sy,z1-.16,.72,.022,.3,.004);for(const s of [-1,1]){flat.box('zinc',zinc,sx+s*.3,sy-.1,z1-.012,.03,.2,.02);flat.lead(0x8a9092,[[sx+s*.3,sy-.18,z1-.02],[sx+s*.3,sy-.012,z1-.26]],.008)}
  const book=(x,z,w,d,h,c,ry=0,y=sy+.011)=>{const g=new T.BoxGeometry(w,h,d).rotateY(ry).translate(x,y+h/2,z);flat.put('plain',c,g)};book(sx-.12,z1-.17,.22,.28,.022,0x1f3a2a,.1);book(sx-.12,z1-.17,.212,.272,.014,0xf1eee3,.1,sy+.015);flat.face(sx-.12,sy+.0338,z1-.17,.14,.06,3,(g,W,H)=>{g.fillStyle='#1f3a2a';g.fillRect(0,0,W,H);text(g,'MAINTENANCE LOG',W/2,H*.3,H*.24,'#e8d9a0','center','bold',W*.94);text(g,name,W/2,H*.7,H*.22,'#e8d9a0','center','bold',W*.94)},{rx:-pi/2,ry:pi+.1})
  book(sx+.12,z1-.16,.15,.21,.004,0xf6f4ec,-.2);flat.lead(0x1a3f8c,[[sx+.09,sy+.019,z1-.12],[sx+.17,sy+.019,z1-.2]],.004)
  for(const [i,c] of [0x1b3f7a,0x1b3f7a,0x9c1f1f,0x26292c].entries()){const x=sx+.2+i*.044;flat.box('plain',c,x,sy+.155,z1-.12,.04,.29,.24,.003);flat.face(x,sy+.17,z1-.2405,.028,.13,3,(g,W,H)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.rotate(-pi/2);text(g,['TRACK','TRAINS','E-STOPS','PLC I/O'][i],0,1,W*.52,'#111','center','bold',H*.9);g.restore()},{ry:pi})}
  // CO2 extinguisher on its bracket, its sign over it.
  const ex=hangs.extinguisher,ez=z1-.1;flat.put('paint',0xb3141a,new T.CapsuleGeometry(.072,.38,8,24).translate(ex,.66,ez));flat.cyl('metal',0xb9a06a,'y',ex,.95,ez,.018,.05,14);flat.box('plain',black,ex,1,ez-.03,.026,.02,.13,.004);flat.box('plain',black,ex,.975,ez-.035,.022,.012,.1,.003);flat.wire(black,[[ex+.02,.96,ez],[ex+.09,.98,ez-.01],[ex+.12,.86,ez-.02],[ex+.1,.62,ez-.03]],.009,{seg:8});flat.cyl('plain',black,'y',ex+.1,.53,ez-.03,.045,.2,18,.018);flat.box('metal',0xb9bfc1,ex,.72,z1-.03,.17,.03,.05);flat.face(ex,.68,ez-.0725,.09,.13,3,(g,W,H)=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,W,H);g.fillStyle='#b3141a';g.fillRect(0,0,W,H*.24);text(g,'CO₂',W/2,H*.13,H*.16,'#fff');text(g,'B',W*.3,H*.45,H*.22,'#1c4fa0');text(g,'C',W*.7,H*.45,H*.22,'#1c4fa0');text(g,'10 LB',W/2,H*.78,H*.12)},{ry:pi})
  flat.box('plain',0xc4161c,ex,1.62,z1-.004,.17,.25,.004);flat.face(ex,1.62,z1-.0065,.168,.248,2,(g,W,H)=>{g.fillStyle='#c4161c';g.fillRect(0,0,W,H);text(g,'FIRE',W/2,H*.2,H*.2,'#fff');text(g,'EXTINGUISHER',W/2,H*.4,H*.11,'#fff','center','bold',W*.92);g.fillStyle='#fff';g.beginPath();g.moveTo(W*.5,H*.9);g.lineTo(W*.25,H*.62);g.lineTo(W*.75,H*.62);g.fill()},{ry:pi})
 }
 // ---- By the door: switch, thermostat, EXIT sign with its two lamps, the
 // network cabinet of the cameras.
 const blink=[]
 {
  const x=x1-.004,ry=-pi/2;flat.box('zinc',zinc,x-.022,1.3,4.62,.045,.115,.07,.004);flat.box('plain',0xe9e4d4,x-.05,1.31,4.62,.012,.03,.01,.002);flat.box('plain',0xe9ebe9,x-.014,1.5,4.62,.026,.085,.12,.006);flat.face(x-.0275,1.505,4.62,.06,.03,4,(g,W,H)=>{g.fillStyle='#1b2a22';g.fillRect(0,0,W,H);text(g,'72°',W/2,H*.55,H*.75,'#bfe8c4')},{ry})
  const dz=(door.z0+door.z1)/2;flat.box('plain',0xe9ebe9,x-.03,2.13,dz,.055,.19,.31,.01);for(const s of [-1,1]){flat.cyl('plain',0xe9ebe9,'x',x-.05,2.27,dz+s*.11,.045,.07,20);flat.cyl('plain',0xf4f6f4,'x',x-.088,2.27,dz+s*.11,.038,.006,20)}
  const exit=mesh(new T.PlaneGeometry(.29,.17),new T.MeshBasicMaterial({map:canvasTex(290,170,(g,W,H)=>{g.fillStyle='#e9ebe9';g.fillRect(0,0,W,H);text(g,'EXIT',W/2,H*.54,H*.86,'#e0201a','center','bold',W*.92)})}));exit.position.set(x-.0585,2.13,dz);exit.rotation.y=ry
  // The cameras' and the network's little cabinet.
  const nz=3.93,ny=1.62,nx=x1-.17;for(const [a,b,c,d,e,f] of [[nx,ny+.24,nz,.34,.012,.56],[nx,ny-.24,nz,.34,.012,.56],[nx,ny,nz-.275,.34,.49,.012],[nx,ny,nz+.275,.34,.49,.012],[x1-.012,ny,nz,.016,.49,.56]])flat.box('paint',0x2b2f33,a,b,c,d,e,f)
  for(const [i,[h,c]] of [[.044,0x3a3f44],[.044,0x1d2023],[.088,0x2a2e32],[.044,0x4a5055]].entries()){const y=ny+.17-i*.095;flat.box('plain',c,nx+.02,y,nz,.24,h,.48,.002);if(i<3)for(let j=0;j<(i===1?24:12);j++){const z=nz-.19+j*(i===1?.0165:.033);flat.box('plain',0x0b0c0d,nx-.1005,y-.006,z,.002,.012,.0115);blink.push([nx-.102,y+.0085,z,i*7+j*3])}}
  for(let i=0;i<9;i++){const z=nz-.18+i*.033;flat.wire([0x2a5caa,0xe2b400,0x2a5caa,0xc9ccca][i%4],[[nx-.102,ny+.067,z],[nx-.135,ny+.05,z+.004],[nx-.13,ny+.02,z],[nx-.11,ny+.16-.02*(i%2),z-.02+i*.004]],.0026)}
  const pane=mesh(new T.PlaneGeometry(.54,.47),light.lit(new T.MeshStandardMaterial({color:0x1a1f22,roughness:.06,transparent:true,opacity:.22,depthWrite:false})));pane.position.set(nx-.17,ny,nz);pane.rotation.y=ry;pane.renderOrder=3
  flat.face(nx-.1725,ny-.205,nz,.2,.024,3,(g,W,H)=>{g.fillStyle='#16181a';g.fillRect(0,0,W,H);text(g,'NETWORK · CCTV',W/2,H*.54,H*.66,'#f3f3ee')},{ry});emt([nx,ny+.246,nz],[nx,2.3,nz],[nx,2.32,nz-.03],[nx,2.32,nz-.3])
 }
 const dots=new T.InstancedMesh(new T.BoxGeometry(.0012,.0028,.0045),new T.MeshBasicMaterial(),blink.length);{const m=new T.Matrix4(),c=new T.Color(0x2ee56a);blink.forEach(([x,y,z],i)=>{dots.setMatrixAt(i,m.makeTranslation(x,y,z));dots.setColorAt(i,c)});dots.userData.keep=true;dots.frustumCulled=false;inner.add(dots)}
 // A step ladder folded in the corner behind the main.
 {const x=7.02,z=z0+.09;for(const s of [-1,1]){flat.box('plain',0xd9731c,x+s*.2,1.02,z,.026,1.86,.07,.004);flat.box('plain',0xd9731c,x+s*.18,.95,z+.075,.024,1.7,.028,.004);flat.box('plain',black,x+s*.2,floor+.03,z,.034,.05,.08,.004)}for(let i=0;i<6;i++)flat.box('zinc',zinc,x,.36+i*.29,z+.005,.38,.02,.08);for(let i=0;i<4;i++)flat.box('zinc',zinc,x,.4+i*.4,z+.075,.35,.02,.02);flat.box('plain',0xd9731c,x,1.97,z+.03,.43,.05,.16,.01)}
 // ---- The cabinets, then everything standing still in one go.
 const control={feed:s=>s.supply.main&&s.supply.plc,running:s=>s.supply.ready.plc===1}
 const gear=switchgear({root:inner,flat,skin,sheet,light,plan,frames:cab,titles,feeds,drives,lowAir,full,io:{racks:io.racks,relays:io.relays,cubes:io.cubes,contactors:io.contactors,analog:io.analog,breakers:io.breakers,...control}})
 flat.done();light.light(inner);gear.finish()
 // ---- The door of the room, opening out beside the stairs.
 const leaf=new T.Group();leaf.position.set(wall+.005,0,door.z0+.02);leaf.userData.keep=true;root.add(leaf)
 {
  const w=door.z1-door.z0-.04,sheet2=atlas(1024,512),k=kit(leaf,skin,sheet2),c=0x59636a
  k.box('paint',c,.003,.98,w/2,.039,1.86,w,.003);
  // Its inner face takes the room's light.
  const skinIn=new T.Mesh(new T.PlaneGeometry(w-.006,1.854).rotateY(-pi/2),light.lit(new T.MeshStandardMaterial({color:0x6b757b,roughness:.4})));skinIn.position.set(-.0172,.98,w/2);skinIn.receiveShadow=true;leaf.add(skinIn);for(const s of [-1,1]){k.box('metal',0xc0c5c7,s*.026,.16,w/2,.0025,.2,w-.06);k.cyl('metal',0xc6cacc,'x',s*.03,1,w-.08,.027,.012,24);k.box('metal',0xc6cacc,s*.058,1,w-.125,.014,.02,.12,.006);k.cyl('metal',0xc6cacc,'x',s*.045,1,w-.08,.009,.03,12)}
  k.box('plain',0x3a3f42,-.05,1.83,.17,.06,.055,.26,.008);k.lead(0x4a4f52,[[-.08,1.85,.17],[-.1,1.87,.36]],.008);for(const y of [.25,.98,1.72])k.cyl('metal',0xb9bfc1,'y',.02,y,-.005,.009,.1,10);k.box('plain',black,0,.056,w/2,.05,.014,w)
  k.face(.0242,1.45,w/2,.36,.27,1.6,(g,W,H)=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,H*.3);text(g,'⚡ DANGER',W/2,H*.16,H*.19,'#fff');text(g,'ELECTRICAL ROOM',W/2,H*.45,H*.125);text(g,'480 VOLTS',W/2,H*.62,H*.125);text(g,'AUTHORIZED PERSONNEL ONLY',W/2,H*.83,H*.085)},{ry:pi/2});k.done({shadow:true})
  const f=kit(root,skin,sheet2),steel=0x4c5254;for(const z of [door.z0-.01,door.z1+.01])f.box('paint',steel,wall+.005,.96,z,.05,1.92,.05);f.box('paint',steel,wall+.005,1.935,(door.z0+door.z1)/2,.05,.05,door.z1-door.z0+.07);f.done()
  const o=new T.Mesh(new T.BoxGeometry(.08,.09,.2),new T.MeshStandardMaterial({color:0xfff3d6,emissive:0xffe2a8,emissiveIntensity:1.3}));o.position.set(wall+.05,2.04,(door.z0+door.z1)/2);root.add(o)
 }
 const wall2=new T.Group();world.add(wall2);const locks=lockGear(wall2)
 light.light(wall2)
 // ---- Outside: block walls up to the deck, a door frame's width left open.
 if(deck){
  const tex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2f353a';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=(x*7+y*13)%5*2;g.fillStyle=`rgb(${62+v},${69+v},${75+v})`;g.fillRect(x*128+(y%2)*64+1.5,y*64+1.5,125,61)}},true)
  const top=deck,box=(x0,x1,y0,y1,z0,z1)=>bx(x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),{x0,x1,z0,z1,door,wall}=room,t=.12,head=1.96
  const g=prep([box(wall,x1+t,0,top,z0-t,z0),box(wall,x1+t,0,top,z1,z1+t),box(x1,x1+t,0,top,z0,z1),box(wall,x0,0,top,z0,door.z0-.02),box(wall,x0,0,top,door.z1+.02,z1),box(wall,x0,head,top,door.z0-.02,door.z1+.02)])
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i)/.8,p.getY(i)/.8):uv.setXY(i,p.getX(i)/.8,p.getY(i)/.8)
  const o=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:.8}));o.castShadow=o.receiveShadow=true;world.add(o)
 }
 // ---- Drawing.
 const k=half?-1:1,own=p=>({x:k*(p.x-at.x),y:p.y-(at.y??0),z:k*(p.z-at.z)}),inPlan=p=>p.x>x0-.1&&p.x<wall+.1&&p.z>z0-.1&&p.z<z1+.1&&p.y<ceil+.05,inside=p=>inPlan(own(p))
 const target=new T.Raycaster(),toPlan=new T.Matrix4().makeRotationY(half?pi:0).setPosition(at.x,at.y??0,at.z).invert(),planRay=new T.Ray()
 let spin=0,since=0
 const cabs={
  root,inside,
  update(s,cam,ms){
   const see=own(cam.position),open=doorAt(s);leaf.rotation.y=1.6*open*open*(3-2*open)
   const within=inside(cam.position);inner.visible=within||open>.02&&see.y<4&&Math.hypot(see.x-wall,see.z-5.3)<14
   if(!inner.visible)return within
   if(s.pumping){spin+=ms*.02;wheel.rotation.z=spin;pump.position.y=floor+.0011*Math.sin(s.time*90)}
   since+=ms;if(since>110){since=0;const c=new T.Color();blink.forEach(([,,,k],i)=>dots.setColorAt(i,c.set((Math.sin(s.time*(3+k%5)+k*1.7)+Math.sin(s.time*7.3+k))>-.3?0x2ee56a:0x0d2a17)));dots.instanceColor.needsUpdate=true}
   gear.update(s,ms);return within
  },
  // The switch or the door under a point of the picture.
  pick(nx,ny,cam){if(!inside(cam.position))return null;target.setFromCamera(new T.Vector2(nx,ny),cam);planRay.copy(target.ray).applyMatrix4(toPlan);root.updateMatrixWorld(true);return gear.pick(planRay)},
  // What is behind the PLC cabinet's open door there, in words.
  read(nx,ny,cam,s){if(!inside(cam.position))return null;target.setFromCamera(new T.Vector2(nx,ny),cam);return gear.label(target.ray,s)},
  // Where a hand goes for a switch, and for a door's handle.
  handle(id){const q=turned({x:cab[id].switchX,z:front+.07});return V(q.x,eye+(at.y??0),q.z)},
  latch(id,open){const l=gear.latchAt(id,open),q=turned(l);return V(q.x,l.y+(at.y??0),q.z)}
 }
 return {cabs,locks,room,light}
}
const steelRing=0xc6cacc
