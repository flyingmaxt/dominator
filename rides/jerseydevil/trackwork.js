// Jersey Devil Coaster's track and everything on it, in three.js: the single
// box rail with its joints, the columns (supports.js) on their footings, the
// lift with its chain, stairs, net and drive, the drive tires and brakes in
// their slots, the sensors, the walkways with nets, handrails and cabinets (the panels: fieldpanels.js), the
// spiral stairs at the block brake and the transfer table.
//
// Places along the rail are the simulator's (track.js); the looks are read off
// the player's two 4K videos. Where the lift's motor stands is seen in one shot
// from outside; its size and what the inside of the building looks like are
// estimates.
import * as T from 'three'
import {L,frame,wrap,RAIL,P,sAt,xAt,beam as box,chainStart,chainEnd,crestS,tires,brakes,sensors,table,bay} from './track.js'
import {supports} from './supports.js'
import {steel} from './steel.js'
import {station} from './platform.js'
import {walk,liftStairs,beside,floorAt,spiral} from './outside.js'
import {enclosure,phoneBox,blackBox,jarLamp,channel,strut,pvc} from './nema.js'
import {prep,bx,cy,tube} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,one=V(1,1,1),Z=V(0,0,1)
export const tireR=.285,tireUp=.093
export {walk}
const w=box.w/2
// The rail's cross-section [up, across], from the left edge of its top round.
// The top hangs over the sides: the side wheels run on its edges, the lower
// wheels under it.
const web=box.web,right=[[0,w],[-box.lip,w],[-box.lip-.004,web],[-box.h+.03,web],[-box.h+.026,web+.014],[-box.h,web+.014]]
const left=right.map(([a,b])=>[a,-b]).reverse()
const plain=[...right,...left]
// On the lift the top has the chain's slot left of the middle and a toothed
// bar right of it.
const slot=[-.1,-.018],bar=[.048,.066]
const chained=[[0,bar[1]],...right,...left,[0,slot[0]],[-.085,slot[0]],[-.085,slot[1]],[0,slot[1]],[0,bar[0]],[.028,bar[0]],[.028,bar[1]]]
// The table's rail. The track's length starts over on it: T1 lies past L.
const T0=wrap(sAt(table.x1)),T1=L+wrap(sAt(table.x0))
export function trackwork(world,st){
 const S=steel(st),{M,B,beam,batch,canvasTex,frameAt,offs,facing,seat,merged,ribbon,sweep,rect,railing,orangeM,orangeD,columnM,blackM,steelM,chrome,zinc,grey,alu,rubber,dark,cable,concrete,white,yellow,red,sheetM,netM}=S
 const root=new T.Group();world.add(root);const small=new T.Group();root.add(small)
 // The table with all that stands on it moves to the side as one.
 const sled=new T.Group();sled.userData.keep=true;root.add(sled);const onSled=new T.Group();sled.add(onSled)
 const own=s=>{s=wrap(s);if(s<T0-.02)s+=L;return s<T1+.02?onSled:small}
 const m4=new T.Matrix4(),q4=new T.Quaternion(),turnOf=f=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.t,f.n,f.b))
 const at=(s,x=0,y=0,z=0)=>{const f=frameAt(s);return new T.Matrix4().compose(f.p.addScaledVector(f.t,x).addScaledVector(f.n,y).addScaledVector(f.b,z),turnOf(f),one)}
 // Like things as instances, a draw for each stretch of ground so that only
 // those in view are drawn.
 function many(geometry,mat,list,{parent=root,shadow=true,tile=70}={}){
  const tiles=new Map();for(const m of list){const k=Math.floor(m.elements[12]/tile);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(m)}
  for(const l of tiles.values()){const o=new T.InstancedMesh(geometry,mat,l.length);o.castShadow=shadow;o.receiveShadow=true;l.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingSphere();o.userData.keep=true;parent.add(o)}
 }
 // ---- The rail. Cut closer where it bends.
 const cuts=(a,b)=>{const o=[a];for(let s=a;s<b-1e-6;){const p=frame(s).t,q=frame(s+.5).t,k=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])*2,u=frame(s).u,v=frame(s+.5).u,r=Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])*2,d=Math.max(.3,Math.min(2.4,.11/Math.max(k,r,.01)));s=Math.min(b,s+d);if(b-s<.3)s=b;o.push(s)}return o}
 for(const [a,b,shape,parent] of [[T1,L+chainStart,plain],[chainStart,chainEnd,chained],[chainEnd,T0-.02,plain],[T0,T1-.02,plain,sled]])for(let s=a;s<b-.1;){
  const e=b-s<80?b:s+60;(parent||root).add(sweep(s,e,shape,orangeM,{at:cuts(s,e),along:3,across:.6}));s=e
 }
 // Two lengths bolted together: a hairline round the rail, two rows of four
 // bolts either side of it on top, plates with bolts on its sides.
 {
  const busy=s=>{s=wrap(s);return s>sAt(-15)&&s<chainStart+2||[...tires,...brakes].some(t=>{const d=Math.abs(t.s-s);return Math.min(d,L-d)<.9})},joints=[]
  for(let s=chainStart+6;s<L-20;s+=11.4){let k=s;while(busy(k)&&k<s+5)k+=.3;joints.push(k)}
  const onLift=s=>s>chainStart&&s<chainEnd
  many(prep([bx(.006,.004,.394,0,.001,0),...[-1,1].flatMap(k=>[bx(.006,box.lip,.004,0,-box.lip/2,k*.198),bx(.006,.29,.004,0,-.24,k*(web+.001))])]),M(0x7a3208,.7,.05,null),joints.map(s=>at(s)),{shadow:false})
  const heads=(z0,z1)=>prep([-1,1].flatMap(k=>[0,1,2,3].flatMap(i=>[z0,z1].map(z=>cy(.017,.018,'y',k*(.1+i*.062),.009,z,6)))))
  many(heads(-.05,.05),grey,joints.filter(s=>!onLift(s)).map(s=>at(s)));many(prep([-1,1].flatMap(k=>[0,1,2,3].map(i=>cy(.017,.018,'y',k*(.1+i*.062),.009,.12,6)))),grey,joints.filter(onLift).map(s=>at(s)))
  many(prep([-1,1].flatMap(k=>[bx(.62,.14,.012,0,-.31,k*(web+.006)),...[-.24,-.14,.14,.24].flatMap(x=>[-.27,-.35].map(y=>cy(.017,.02,'z',x,y,k*(web+.016),6)))])),orangeD,joints.map(s=>at(s)))
 }
 // ---- The columns: round bars, bolted flanges, footings, a saddle under the
 // rail.
 {
  const barG=new T.CylinderGeometry(1,1,1,16,1,true),bars=[],rings=[],blocks=[],plates=[],a=V(),b=V(),d=V(),up=V(0,1,0),q=new T.Quaternion()
  const capG=new T.SphereGeometry(1,14,8),caps=[]
  for(const p of supports){
   for(const [ax,ay,az,bx0,by,bz,r] of p.tubes){
    a.set(ax,ay,az);b.set(bx0,by,bz);d.subVectors(b,a);const l=d.length();q.setFromUnitVectors(up,d.divideScalar(l));bars.push(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q.clone(),V(r,l,r)))
    caps.push(new T.Matrix4().compose(b.clone(),q.clone(),V(r,r,r)))
    if(r>=.15&&l>1.6){const joints=l>17?[l*.36,l*.7]:l>8?[l*.55]:[];for(const k of joints)rings.push(new T.Matrix4().compose(a.clone().addScaledVector(d,k),q.clone(),V(r/.2,1,r/.2)))}
    if(r<.15&&l>2.5)for(const k of [.35,l-.35])rings.push(new T.Matrix4().compose(a.clone().addScaledVector(d,k+(k<1?.1:-.1)),q.clone(),V(r/.2,.7,r/.2)))
   }
   for(const [x,z] of p.feet){blocks.push(new T.Matrix4().makeTranslation(x,0,z));plates.push(new T.Matrix4().makeTranslation(x,.32,z))}
  }
  many(barG,columnM,bars,{tile:45});many(capG,columnM,caps,{tile:45,shadow:false})
  many(prep([cy(.275,.045,'y',0,-.026,0,18),cy(.275,.045,'y',0,.026,0,18),...Array.from({length:10},(_,i)=>cy(.018,.15,'y',Math.cos(i*.6283)*.243,0,Math.sin(i*.6283)*.243,6))]),columnM,rings,{tile:45})
  many(prep([bx(1.05,.62,1.05,0,.01,0),bx(1.35,.08,1.35,0,-.02,0)]),concrete,blocks,{tile:45})
  many(prep([bx(.62,.035,.62,0,.017,0),...[-.24,.24].flatMap(x=>[-.24,.24].map(z=>cy(.018,.09,'y',x,.06,z,6))),...Array.from({length:6},(_,i)=>bx(.13,.2,.014,.26,.12,0).rotateY(i*pi/3))]),columnM,plates,{tile:45})
  many(prep([bx(.44,.03,.4,0,-box.h-.015,0),bx(.36,.12,.03,0,-box.h-.08,-.1),bx(.36,.12,.03,0,-box.h-.08,.1),...[-.17,.17].flatMap(x=>[-.15,.15].map(z=>cy(.017,.05,'y',x,-box.h-.04,z,6)))]),columnM,supports.map(p=>at(p.s)))
 }
 // ---- Drive tires and brakes, each in its slot with a grey steel frame and
 // two bolts at either end.
 const places=[...tires.map(t=>({...t,tire:true})),...brakes],frameG=(l,h)=>prep([-1,1].flatMap(k=>[bx(.085,.014,.2,k*l,.009,0),cy(.017,.016,'y',k*l,.024,-.05,6),cy(.017,.016,'y',k*l,.024,.05,6),bx(2*l,.012,.022,0,.008,k*.085)]))
 const hole=M(0x07080a,1,0,null)
 for(const [list,l] of [[places.filter(p=>p.tire),.275],[places.filter(p=>!p.tire),.36]])for(const parent of [small,onSled]){
  const mats=list.filter(p=>own(p.s)===parent).map(p=>at(p.s));if(!mats.length)continue
  many(frameG(l),M(0xaeb2b4,.42,.45,null),mats,{parent:parent===small?root:sled});many(bx(2*l,.004,.17,0,.0035,0),hole,mats,{parent:parent===small?root:sled,shadow:false})
 }
 // A flat grey bar with bolts along the rail's top, to the right of the tires,
 // for as long as the platform's contacts let the restraints go.
 B(small,M(0x9a9ea0,.55,.45,null),-10.15,RAIL+.007,.124,7.9,.014,.042);B(small,hole,-10.15,RAIL+.002,.097,7.9,.004,.012);many(cy(.012,.012,'y',0,.02,.124,6),M(0x6d7174,.5,.5,null),Array.from({length:8},(_,i)=>new T.Matrix4().makeTranslation(-13.8+i*1.05,RAIL,0)),{shadow:false})
 // Where a brake sits the rail's sides have openings, two and two.
 many(prep([-1,1].flatMap(k=>[-.24,-.08,.08,.24].map(x=>bx(.14,.12,.003,x,-.235,k*(web+.0005))))),M(0x49543f,1,0,null),brakes.filter(b=>own(b.s)===small).map(b=>at(b.s)),{shadow:false})
 const label=canvasTex(256,64,(g,a,h)=>{g.fillStyle='#b9bcbd';g.fillRect(0,0,a,h);for(let i=0;i<220;i++){g.fillStyle=`rgba(${Math.random()<.5?'70,74,78':'230,232,234'},${Math.random()*.16})`;g.fillRect(Math.random()*a,Math.random()*h,8+Math.random()*50,1)}g.fillStyle='#e8e6df';g.fillRect(176,14,44,34);g.fillStyle='#d9a514';g.fillRect(178,16,14,12);g.fillStyle='#444';for(let y=0;y<4;y++)g.fillRect(196,18+y*6,20,2)})
 const caseM=new T.MeshStandardMaterial({map:label,roughness:.42,metalness:.7})
 // A tire: round shoulders, a V tread as on a motorcycle's.
 const treadTex=canvasTex(64,1024,(g,a,h)=>{g.fillStyle='#3b3d3f';g.fillRect(0,0,a,h);g.strokeStyle='#0b0b0c';g.lineWidth=5;for(let i=0;i<17;i++){const y=(i+.5)*h/17;for(const k of [-1,1])for(const o of [-h,0,h]){g.beginPath();g.moveTo(a/2+k*3,y+o);g.quadraticCurveTo(a/2+k*14,y+o+16,a/2+k*27,y+o+20);g.stroke()}}g.strokeStyle='#5a5d60';g.lineWidth=1;for(let i=0;i<90;i++){g.beginPath();g.moveTo(0,i*11.4);g.lineTo(8,i*11.4);g.moveTo(a-8,i*11.4);g.lineTo(a,i*11.4);g.stroke()}},true)
 const tireG=(()=>{const n=9,seg=40,pos=[],uv=[],idx=[];for(let i=0;i<=seg;i++){const a=i/seg*2*pi;for(let j=0;j<=n;j++){const u=j/n*2-1,r=tireR-.058*Math.abs(u)**2.6;pos.push(Math.cos(a)*r,Math.sin(a)*r,u*.062);uv.push(j/n,i/seg)}}for(let i=0;i<seg;i++)for(let j=0;j<n;j++){const o=i*(n+1)+j;idx.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g})()
 const treadM=new T.MeshStandardMaterial({map:treadTex,roughness:.82,side:T.DoubleSide}),caseG=bx(.62,.1,.112,0,0,0)
 const wheels=tires.map(t=>{const f=frameAt(t.s);return {t,p:f.p.clone().addScaledVector(f.n,tireUp-tireR).addScaledVector(f.b,.016),q:turnOf(f),spin:0,moves:own(t.s)===onSled}}),pads=brakes.map(b=>{const f=frameAt(b.s);return {b,p:f.p.clone(),n:f.n,q:turnOf(f),up:-1,moves:own(b.s)===onSled}})
 const wheelMesh=new T.InstancedMesh(tireG,treadM,wheels.length+16),padMesh=new T.InstancedMesh(caseG,caseM,pads.length);for(const o of [wheelMesh,padMesh]){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.userData.keep=true;root.add(o)}
 // Their motors under the rail, to a rider's right; the chain that drives the
 // tire is on its left (the front-seat video, 119 to 134 s).
 {const drives=tires.map(t=>({s:t.s,p:own(t.s)})),ring=tireR-.045
  const gear=prep([bx(.27,.27,.13,0,-.34,.31),cy(.105,.05,'z',0,-.34,.395,20),bx(.06,.1,.09,.15,-.3,.3)]),motor=prep([cy(.088,.3,'z',0,-.34,.57,20),cy(.096,.05,'z',0,-.34,.74,20),bx(.1,.06,.13,0,-.235,.55),tube([[0,-.21,.6],[.12,-.24,.66],[.2,-.5,.66]],.009,{seg:5,n:12})])
  const links=prep([cy(ring,.014,'z',0,tireUp-tireR,-.068,40),...Array.from({length:40},(_,i)=>{const a=i/40*2*pi;return cy(.0075,.026,'z',Math.cos(a)*(ring+.006),tireUp-tireR+Math.sin(a)*(ring+.006),-.068,6)})])
  for(const [parent,to] of [[small,root],[onSled,sled]]){const m=drives.filter(d=>d.p===parent).map(d=>at(d.s));if(!m.length)continue
   many(gear,M(0xe4e5e2,.5,.2,null),m,{parent:to});many(motor,M(0x8b9196,.45,.4,null),m,{parent:to});many(links,M(0x33373a,.4,.75,null),m,{parent:to,shadow:false})}}
 // ---- Position switches: pairs of square heads on a bracket on the rail.
 const leds=[]
 {
  const g=prep([bx(.05,.055,.05,-.05,.045,0),bx(.05,.055,.05,.05,.045,0),bx(.2,.008,.03,0,.006,0),bx(.03,.05,.03,0,.03,.03)]),lift=prep([bx(.05,.05,.045,-.05,.04,.1),bx(.05,.05,.045,.05,.04,.1),bx(.2,.008,.05,0,.006,.13)])
  // The heads stand between the tires, never on one.
  for(const q of sensors){let s=q.s;for(const d of [0,.35,-.35,.6,-.6,.85,-.85,1.1]){s=q.s+d;if(!places.some(p=>{const e=Math.abs(wrap(p.s)-wrap(s));return Math.min(e,L-e)<(p.tire?.42:.5)}))break}
   const on=s>chainStart&&s<chainEnd,parent=own(s),f=frameAt(s),h=new T.Mesh(on?lift:g,dark);h.position.copy(f.p);facing(h,f);h.castShadow=false;parent.add(h)
   const c=canvasCable(on);const k=new T.Mesh(c,cable);k.position.copy(f.p);facing(k,f);parent.add(k)
   for(const [i,k] of [[0,-.05],[1,.05]]){const l=new T.Mesh(new T.SphereGeometry(.007,8,6),new T.MeshBasicMaterial({color:0xffb020,toneMapped:false}));l.position.copy(f.p).addScaledVector(f.t,k-.027).addScaledVector(f.n,.05).addScaledVector(f.b,on?.1:0);l.userData.keep=true;(parent===onSled?sled:root).add(l);leds.push({id:q.id,i,l})}
  }
 }
 function canvasCable(on){const z=on?.1:0;return prep([tube([[.02,.04,z+.04],[.06,.03,z+.09],[.04,-.01,.2],[.03,-.2,.21]],.006,{seg:5,n:14})])}
 // ---- The lift: chain, slot, teeth, stairs to a rider's right, net on
 // cantilevers to the left.
 const chainTex=canvasTex(64,128,(g,a,h)=>{g.fillStyle='#0c0d0e';g.fillRect(0,0,a,h);for(const y of [0,64]){const q=g.createLinearGradient(0,y+14,0,y+44);q.addColorStop(0,'#26292c');q.addColorStop(.4,'#e9edf0');q.addColorStop(.6,'#aab0b4');q.addColorStop(1,'#26292c');g.fillStyle=q;g.fillRect(15,y+14,34,30);g.fillStyle='#3b3f43';const o=y?7:0;g.fillRect(3+o*.4,y-8,8,78);g.fillRect(a-11-o*.4,y-8,8,78)}},true)
 const chainM=new T.MeshStandardMaterial({map:chainTex,roughness:.34,metalness:.75}),slotZ=(slot[0]+slot[1])/2
 {
  const a=chainStart+.35,b=chainEnd-.3
  root.add(ribbon(a,b,s=>offs(s,-.022,slot[0]+.008),s=>offs(s,-.022,slot[1]-.008),chainM,{step:1.2,along:.3048,across:1,shadow:false}))
  const u=root.children.at(-1).geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,i%2)
  root.add(ribbon(a,b,s=>offs(s,-.083,slot[0]+.004),s=>offs(s,-.083,slot[1]-.004),hole,{step:2,shadow:false}))
  const teeth=[];for(let s=chainStart+1;s<chainEnd-1;s+=.2)teeth.push(at(s));many(bx(.012,.014,.02,0,.034,(bar[0]+bar[1])/2,.5),orangeD,teeth,{shadow:false,tile:30})
  // The empty side of the chain, hanging back down under the rail to the drive.
  const back=new T.Mesh(new T.PlaneGeometry(.07,1),chainM);void back
  root.add(ribbon(chainStart+3,chainEnd-1.2,s=>offs(s,-.78-.05*Math.sin((s-chainStart)/50*pi),slotZ-.035),s=>offs(s,-.78-.05*Math.sin((s-chainStart)/50*pi),slotZ+.035),(()=>{const m=chainM.clone();m.side=T.DoubleSide;return m})(),{step:1.4,along:.3048,shadow:false}));const v=root.children.at(-1).geometry.attributes.uv;for(let i=0;i<v.count;i++)v.setX(i,i%2)
  const guides=[];for(let s=chainStart+5;s<chainEnd-2;s+=3.1)guides.push(at(s));many(prep([bx(.06,.24,.02,0,-.72,slotZ-.07),bx(.06,.24,.02,0,-.72,slotZ+.07),cy(.035,.16,'z',0,-.86,slotZ,12)]),blackM,guides,{shadow:false})
 }
 const stairA=liftStairs.from,stairB=liftStairs.to
 {
  // Stringers, level treads with a bright edge, landings at the top.
  for(const z of [.29,1.36])root.add(sweep(stairA-.2,stairB+.2,[[.02,z-.02],[.02,z+.02],[-.26,z+.02],[-.26,z-.02]],blackM,{step:2}))
  const tread=[],edge=[],e=new T.Euler();for(let s=stairA;s<stairB;s+=.292){const f=frameAt(s),p=f.p.clone().addScaledVector(f.n,-.1).addScaledVector(f.b,.825);p.y=Math.max(p.y,P-.015);tread.push(new T.Matrix4().makeTranslation(p.x,p.y,p.z));edge.push(new T.Matrix4().makeTranslation(p.x-.13,p.y+.004,p.z))}
  many(bx(.27,.03,1.03),blackM,tread,{tile:25});many(bx(.022,.036,1.03),M(0x8f969b,.4,.6,null),edge,{shadow:false,tile:25})
  // The handrail on its outer stringer, floodlights and speakers on frames.
  const pipe=(a,b,z,y,r)=>{let last=null;for(let s=a;;s=Math.min(b,s+3)){const p=offs(s,y,z);if(last)beam(small,zinc,last,p,r,r,{round:true});last=p;if(s>=b)break}}
  pipe(stairA-.6,stairB+.4,1.42,1.02,.05);pipe(stairA-.6,stairB+.4,1.42,.52,.042)
  for(let s=stairA-.6;s<=stairB+.5;s+=1.95){const p=offs(s,-.1,1.42),q=offs(s,1.02,1.42);beam(small,zinc,p,q,.045,.045,{round:true})}
  // Black covered boxes in frames outside it, every other one with a junction
  // box below, and jar lamps between them; a phone short of the landing.
  let n=0;for(let s=stairA+2.4;s<stairB-6;s+=7.8)blackBox(seat(s,small),0,.62,1.78,{under:n++%2===0})
  for(let s=stairA+6.3;s<stairB;s+=7.8)jarLamp(seat(s,small),0,1.08,1.42)
  // Conduit along the stairs.
  root.add(sweep(stairA,stairB,rect(-.2,-.12,1.38,1.44),grey,{step:3,shadow:false}))
 }
 // Cantilevers and the net between them: [from, to, every, lowered by].
 const nets=[[chainStart+1.6,crestS-6.2,2.02],[601.4,627.4,1.9],[838.4,T0-.35,1.95],[T0+.5,T1-.5,1.9]]
 for(const [a,b,every] of nets){
  const n=Math.round((b-a)/every),arms=[],parent=a>T0&&a<T1?sled:root
  for(let i=0;i<=n;i++)arms.push(at(a+(b-a)*i/n))
  many(prep([bx(.14,.012,1.4,0,-.2,-.87),bx(.14,.012,1.4,0,-.34,-.87),bx(.012,.14,1.4,0,-.27,-.87),bx(.16,.2,.02,0,-.27,-.18),bx(.02,.02,.02,0,-.16,-1.5)]),blackM,arms,{parent})
  parent.add(ribbon(a,b,s=>offs(s,-.17,-1.52),s=>offs(s,-.13,-.24),netM,{step:1.4,across:.4,along:.4,shadow:false}))
  for(const z of [-1.52,-.25])parent.add(sweep(a,b,[[-.165,z],[-.155,z+.006],[-.155,z-.006]],cable,{step:2.8,shadow:false}))
 }
 // ---- Walkways to a rider's right: black sheets on cantilevers, a handrail,
 // cabinets hung on its outside.
 const decks=[[600.6,628.2],[837.6,T0-.012],[T0+.012,T1-.012]]
 for(const [a,b] of decks){
  const parent=a>T0&&a<T1?sled:root,sm=parent===sled?onSled:small,m=root===parent?small:onSled;void m
  parent.add(ribbon(a,b,s=>offs(s,walk.top,walk.in),s=>offs(s,walk.top,walk.out),sheetM,{step:1.1,across:1.175,along:2.4}))
  for(const z of [walk.in+.03,walk.out-.02])parent.add(sweep(a,b,rect(walk.top-.16,walk.top-.012,z-.03,z+.03),blackM,{step:1.6,shadow:false}))
  parent.add(ribbon(a,b,s=>offs(s,walk.top-.02,walk.out),s=>offs(s,walk.top-.02,walk.in),blackM,{step:2,shadow:false}))
  const n=Math.round((b-a)/2),arms=[];for(let i=0;i<=n;i++)arms.push(at(a+.06+(b-a-.12)*i/n));many(prep([bx(.1,.16,1.36,0,-.26,.82),bx(.16,.24,.02,0,-.28,.18)]),blackM,arms,{parent})
  const pipe=(y,r)=>{let last=null;const k=Math.ceil((b-a)/1.6);for(let i=0;i<=k;i++){const p=offs(a+(b-a)*i/k,y,walk.out+.05);if(last)beam(sm,zinc,last,p,r,r,{round:true});last=p}}
  pipe(1.06,.052);pipe(.54,.044);const k=Math.round((b-a)/2);for(let i=0;i<=k;i++){const s=a+(b-a)*i/k;beam(sm,zinc,offs(s,walk.top,walk.out+.05),offs(s,1.06,walk.out+.05),.05,.05,{round:true});const g=seat(s,sm);merged([cy(.062,.012,'y',0,walk.top+.006,walk.out+.03,12)],zinc,g,false)}
 }
 // Plates that bridge from the platform to the lift's first stair and to the
 // end of the table.
 B(small,sheetM,(station.front+17.32)/2,P-.012,.825,17.32-station.front,.016,1.05)
 B(small,sheetM,(table.x0+station.rear)/2+.01,RAIL+walk.top-.008,(walk.in+walk.out)/2,station.rear-table.x0-.04,.014,walk.out-walk.in)
 // Upright at s beside the walkway, facing it: x to the right of somebody who
 // stands there, y up from the walkway's floor.
 const stand=(s,out,up=0)=>{const q=beside(s,out),g=new T.Group();g.position.set(q.x,floorAt(s)+up,q.z);g.rotation.y=q.heading+pi;own(s).add(g);return g}
 // Stainless cabinets hung on the outside of the handrail, a conduit down from
 // each; some with a strip of blue tape.
 const cabinet=(s,wide=.5,high=.62,deep=.2,mark=false)=>{
  const g=stand(s,walk.out+.115,.72);enclosure(g,wide,high,deep,{lock:high>.55?[[wide*.39,high*.16],[wide*.39,-high*.16]]:[[wide*.38,0]],mark})
  for(const y of [.31-high/2+.04,high/2-.05])channel(g,-wide/2-.03,wide/2+.03,y,-deep-.022,{along:'x'})
  for(const x of [-wide*.4,wide*.4])merged([bx(.03,.05,deep+.1,x,high/2+.03>.34?.33:high/2+.02,-deep/2+.02)],zinc,g,false)
  const c=new T.Mesh(prep([tube([[.02,-high/2,-deep*.55],[.02,-high/2-.2,-deep*.55],[.02,-high/2-.42,-deep*.2],[.02,-high/2-.5,.2]],.024,{seg:9,n:14}),cy(.031,.04,'y',.02,-high/2-.02,-deep*.55,14)]),pvc());c.castShadow=true;g.add(c)
 }
 // The order along each run as in the back-seat video; where exactly each one
 // hangs is an estimate.
 const covered=(s,under=false)=>blackBox(seat(s,own(s)),0,.5,1.76,{under}),lamp=s=>jarLamp(seat(s,own(s)),0,1.12,walk.out+.05)
 cabinet(606.3,.42,.52,.18,true);for(const s of [611,612.05,620.5,621.55,625.5,626.5])cabinet(s);covered(608.8,true);covered(623.9);lamp(616)
 covered(842.6,true);cabinet(844.4,.42,.52,.18,true);lamp(850);covered(859,true);cabinet(860.2,.42,.52,.18,true);for(const s of [866.4,867.45,872,873.05])cabinet(s);covered(877.4);lamp(881)
 for(const x of [-28.6,-27.55,-17.6,-16.65])cabinet(wrap(sAt(x)));cabinet(wrap(sAt(-23.7)),.42,.52,.18)
 // ---- The phones: over the handrail on two posts, on the platform's front
 // column, on the railing at its rear corner.
 const phone=(s,out)=>{const g=stand(s,out,1.42);phoneBox(g);for(const x of [-.1,.1])channel(g,-1.62,.1,x,-.262)}
 phone(607.35,walk.out+.14);phone(crestS-8.2,1.56)
 {const c=station.columns.at(-1),g=new T.Group();g.position.set(c,P+1.42,station.columnZ[0]-.4);g.rotation.y=pi;small.add(g);phoneBox(g);for(const y of [-.11,.11])channel(g,-.2,.2,y,-.262,{along:'x'});merged([cy(.017,1.25,'y',.02,-.8,-.2,12)],pvc(),g)}
 {const g=new T.Group();g.position.set(station.rear+.6,P+1.02,station.rail.unload-.09);g.rotation.y=pi;small.add(g);phoneBox(g)}
 // ---- The top of the lift: landings either side, plates down the far side
 // for whoever has to work on the drop, floodlights.
 {
  for(const [k,x0,x1] of [[1,57.4,61.4],[-1,55.4,58.6]]){
   const y=frameAt(crestS-3.2).p.y-(k>0?.62:1.6),z0=.25,z1=1.55;B(small,blackM,(x0+x1)/2,y-.05,k*(z0+z1)/2,x1-x0,.06,z1-z0);for(let x=x0;x<=x1+.01;x+=(x1-x0)/3)B(small,blackM,x,y-.16,k*(z1-z0)/2+k*.2,.08,.18,z1)
   railing(small,k>0?[[x0,y,k*z1],[x1,y,k*z1],[x1,y,k*.75]]:[[x0,y,k*.75],[x0,y,k*z1],[x1,y,k*z1],[x1,y,k*.75]],{mat:zinc,h:1.05,mid:[.52]})
  }
  const steps=[];for(let s=crestS+.8;s<crestS+8.8;s+=.98)steps.push(s)
  for(const s of steps){const g=seat(s,small);merged([bx(.86,.035,.95,0,-.42,.78),bx(.86,.035,.95,0,-.42,-.78),bx(.08,.2,2.5,0,-.55,0)],blackM,g);merged([bx(.03,.5,.03,-.38,-.2,1.24),bx(.03,.5,.03,-.38,-.2,-1.24)],zinc,g,false)}
  for(const [x,k] of [[61.3,1],[58.5,-1]]){const y=frameAt(crestS-3.2).p.y+.7;beam(small,zinc,[x,y-1.2,k*1.55],[x,y+.5,k*1.55],.05,.05,{round:true});B(small,M(0xcfd3d5,.4,.4,null),x,y+.6,k*1.55,.1,.26,.42)}
  // The sprocket the chain turns on.
  const g=seat(chainEnd-.5,small);merged([cy(.3,.06,'z',0,-.36,slotZ,28)],dark,g)
 }
 // The drive at the foot, on the ground under the front end of the station.
 const sprocket=new T.Group();sprocket.userData.keep=true
 {
  const x=24.4,y=.92,g=new T.Group();small.add(g)
  B(g,concrete,x-1.2,.06,-.2,4.6,.24,2.6)
  sprocket.position.set(x,y,slotZ);root.add(sprocket);const o=new T.Mesh(prep([new T.TorusGeometry(.46,.045,8,44),cy(.44,.05,'z',0,0,0,40),cy(.11,.2,'z',0,0,0,20),...Array.from({length:22},(_,i)=>{const a=i/22*2*pi;return bx(.07,.06,.045,Math.cos(a)*.51,Math.sin(a)*.51,0,a)}),...[0,1,2,3,4].map(i=>cy(.075,.054,'z',Math.cos(i*1.2566)*.28,Math.sin(i*1.2566)*.28,0,14))]),M(0x2f3336,.5,.55,null));o.castShadow=true;sprocket.add(o)
  for(const z of [-.36,.24]){B(g,steelM,x,y-.42,slotZ+z,.5,.7,.1);merged([cy(.12,.12,'z',x,y,slotZ+z,20),bx(.34,.1,.14,x,y-.1,slotZ+z)],M(0x1e5b58,.45,.3,null),g)}
  merged([bx(.62,.7,.5,x,y-.08,-.78),cy(.2,.5,'x',x-.55,y-.02,-.78,22),cy(.26,.86,'x',x-1.24,y-.02,-.78,24),cy(.275,.16,'x',x-1.72,y-.02,-.78,24),bx(.3,.2,.2,x-1.2,y+.3,-.78),bx(1.5,.14,.6,x-1,.28,-.78)],M(0x3c5a78,.42,.3,null),g);merged([cy(.07,.6,'z',x,y,-.5,16)],chrome,g)
  // The chain off the sprocket up to the rail's underside.
  const p=offs(chainStart+3,-.78,slotZ),m=chainM.clone();m.side=T.DoubleSide;const strand=(a,b)=>{const d=b.clone().sub(a),l=d.length(),o=new T.Mesh(new T.PlaneGeometry(.07,l),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(Z,d.normalize(),V().crossVectors(Z,d)));const uv=o.geometry.attributes.uv;for(let i=0;i<4;i++)uv.setY(i,uv.getY(i)*l/.3048);root.add(o);o.userData.keep=true}
  strand(V(x+.36,y+.36,slotZ),p);strand(V(x-.42,y+.28,slotZ),offs(chainStart+.4,-.6,slotZ))
  for(const k of [-1,1])for(const [a,b] of [[[21.2,.2,k*1.35],[27.4,3.7,k*1.35]],[[27.4,.2,k*1.35],[22.2,3.1,k*1.35]]])beam(g,steelM,a,b,.16,.1)
  for(const [px,py] of [[21.2,2.55],[27.4,3.75]])for(const k of [-1,1])beam(g,steelM,[px,0,k*1.35],[px,py,k*1.35],.2,.2)
 }
 // ---- The spiral stairs to the block brake.
 {
  const {s,top,x,z,n,h,step,start}=spiral,f=frameAt(s),g=new T.Group();small.add(g)
  merged([cy(.17,top+1.25,'y',x,(top+1.25)/2,z,20)],columnM,g);B(g,concrete,x,.05,z,1.5,.5,1.5)
  const tread=new T.Shape([[.16,-.05],[.95,-.2],[.95,.2],[.16,.05]].map(p=>new T.Vector2(...p))),tg=new T.ExtrudeGeometry(tread,{depth:.035,bevelEnabled:false}).rotateX(-pi/2),list=[]
  for(let i=1;i<=n;i++)list.push(new T.Matrix4().makeRotationY(-(start+i*step)).setPosition(x,i*h-.035,z))
  many(tg,blackM,list,{tile:400})
  const rail=k=>Array.from({length:Math.ceil(n*2)+1},(_,j)=>{const i=j/2,a=start+i*step;return V(x+Math.cos(a)*.97,Math.max(k,i*h+k),z+Math.sin(a)*.97)})
  for(const [k,r] of [[1.02,.022],[.55,.016]]){const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rail(k)),n*4,r,6),blackM);o.castShadow=true;g.add(o)}
  for(let i=1;i<=n;i+=1.5){const a=start+i*step,q=V(x+Math.cos(a)*.97,i*h-.03,z+Math.sin(a)*.97);beam(g,blackM,q,q.clone().setY(q.y+1.05),.026,.026,{round:true,shadow:false})}
  // Braces to the track's column, each right under the tread that points there,
  // out of the way of whoever walks underneath.
  {const to=[f.p.x+1.2,f.p.z+.2],a=Math.atan2(to[1]-z,to[0]-x),turn=2*pi/step;for(let i=((a-start)/step%turn+turn)%turn;i<n-3;i+=turn)if(i>5)beam(g,columnM,[x,i*h-.14,z],[to[0],i*h-.14,to[1]],.12,.12,{round:true})}
  B(g,blackM,f.p.x-.15,top-.03,z-.6,1.5,.05,1)
 }
 // ---- The transfer table: beams across the pit on wheels, their rails, the
 // rods that push it; the storage tracks in the building behind.
 {
  // Its rails run on past the last bay, so that the walkway beside the rail
  // still stands on them there; a frame of dark steel closes the pit.
  const xs=[-17.6,-21.4,-25.2,-29],lo=RAIL-box.h,far=table.lanes.at(-1)+1.75,wide=far+2.2,mid=(far-2.2)/2
  for(const x of xs){B(onSled,steelM,x,lo-.14,.35,.26,.26,3);for(const z of [-.85,1.5])merged([cy(.13,.09,'x',x,lo-.38,z,20)],dark,onSled);for(const z of [-.85,1.5])B(onSled,steelM,x,lo-.32,z,.14,.2,.24)
   B(small,steelM,x,lo-.62,mid,.3,.22,wide);B(small,zinc,x,lo-.5,mid,.08,.03,wide);for(const z of [-1.9,1.4,4.55,7.7,far-.35]){beam(small,columnM,[x,.2,z],[x,lo-.72,z],.24,.24,{round:true});B(small,white,x,.12,z,.62,.24,.62);B(small,columnM,x,.255,z,.42,.03,.42)}
   if(x===-21.4||x===-25.2)merged([cy(.045,9.4,'z',x+.32,lo-.36,6.6,14)],grey,small)}
  for(const z of [-2.1,far-.12])B(small,steelM,-23.3,lo-.62,z,12.2,.26,.2)
  B(onSled,steelM,-23.3,lo-.14,1.75,12.2,.2,.2);B(onSled,steelM,-23.3,lo-.14,-1.05,12.2,.2,.2)
  const inside=(x0,x1,z)=>{const g=new T.Mesh(sweepX(x0,x1,z),orangeM);g.castShadow=g.receiveShadow=true;g.userData.keep=true;root.add(g);for(let x=x0+1.4;x<x1;x+=3.4){beam(small,columnM,[x,0,z],[x,RAIL-box.h,z],.28,.28,{round:true});B(small,concrete,x,.04,z,.9,.2,.9)}}
  const path=(x0,z)=>s=>({p:V(x0+s,RAIL,z),t:V(1,0,0),n:V(0,1,0),b:V(0,0,1)}),sweepX=(x0,x1,z)=>sweep(0,x1-x0,plain,orangeM,{at:[0,x1-x0],path:path(x0,z),along:3,across:.6}).geometry
  for(const z of table.lanes)inside(bay.x1+1.2,bay.x+.06,z)
 }
 const storage=table.lanes.flatMap(z=>[0,1,2,3,4,5,6,7].map(i=>({x:-32+-2.3*i,z})))
 {const list=storage.map(q=>new T.Matrix4().makeTranslation(q.x,RAIL,q.z));many(frameG(.275),M(0x7e8689,.5,.4,null),list);many(bx(.55,.004,.17,0,.0035,0),hole,list,{shadow:false})}
 batch(small);batch(onSled)
 // ---- Every frame.
 const q5=new T.Quaternion(),pos=V();let last=0,ran=NaN,sledZ=NaN,spinS=0,drawn=false
 function update(s){
  const dt=Math.max(0,Math.min(.2,s.time-last));last=s.time
  const z=s.table.z||0,moved=z!==sledZ;if(moved){sledZ=z;sled.position.z=z}
  let turned=moved||!drawn;drawn=true
  wheels.forEach(q=>{const v=s.tireV(q.t);if(v){q.spin-=v*dt/tireR;turned=true}})
  const jog=s.jog?.storeIn?1:s.jog?.storeOut?-1:0;if(jog){spinS+=jog*.55*dt/tireR;turned=true}
  if(turned){wheels.forEach((q,i)=>{pos.copy(q.p);if(q.moves)pos.z+=z;m4.compose(pos,q4.copy(q.q).multiply(q5.setFromAxisAngle(Z,q.spin)),one);wheelMesh.setMatrixAt(i,m4)});storage.forEach((q,i)=>{m4.compose(pos.set(q.x,RAIL+tireUp-tireR,q.z),q5.setFromAxisAngle(Z,spinS),one);wheelMesh.setMatrixAt(wheels.length+i,m4)});wheelMesh.instanceMatrix.needsUpdate=true}
  // The brakes: up against the plate under the cars, or down in their slots.
  let shifted=moved;pads.forEach((q,i)=>{const c=s.brakeShut(q.b),u=q.up<0?c:q.up+Math.max(-dt*5,Math.min(dt*5,c-q.up));if(u!==q.up||moved&&q.moves){q.up=u;pos.copy(q.p).addScaledVector(q.n,.022+.03*u);if(q.moves)pos.z+=z;padMesh.setMatrixAt(i,m4.compose(pos,q.q,one));shifted=true}})
  if(shifted)padMesh.instanceMatrix.needsUpdate=true
  const made=s.sensed.made,on=s.desk.power;for(const l of leds)l.l.visible=on&&made[l.id][l.i?'B':'A']
  if(s.chainRun!==ran){ran=s.chainRun;chainTex.offset.y=-(ran/.3048)%1;sprocket.rotation.z=-ran/.5}
 }
 return {...S,root,update,sled,many}
}
