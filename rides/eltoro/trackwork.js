// El Toro's track and everything on it, in three.js: the wooden structure
// (structure.js), rails, ledgers, walkways and handrails, and between the
// rails the brakes, drive tires, position switches and photo-eyes, the cable
// lift with its catch car, winch and wheels, the trim brakes with their air
// cabinets, the track switch and the maintenance track.
//
// Places along the rails are the measured ones (track.js); the looks are read
// off the player's two front-row videos.
import * as T from 'three'
import {L,frame,ground,wrap,rail,RAIL,P,sAt,marks,joints,maintenance,trims,brakes,beams,tires,sensors,eyes,catchHome,catchRelease,cableStart,cableEnd,crestS,liftFoot,lift} from './track.js'
import {bents} from './timber.js'
import {wood,bx,cy,tube,prep} from './wood.js'
import {boards,bentAt,columns,house,walkTop,ledgerTop,deep,inTheWay} from './structure.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,one=V(1,1,1),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const near=(a,b)=>{const d=Math.abs(wrap(a)-wrap(b));return Math.min(d,L-d)}
export const tireR=.29
// Where the track runs over the ride's own floors and has no walkways.
export const bare=s=>{s=wrap(s);return s>sAt(-16.9)&&s<sAt(13.2)}

export function trackwork(world,st,S=wood(st)){
 const {M,B,beam,batch,canvasTex,lumber,frameAt,offs,facing,seat,merged,ribbon,sweep,rect,grayM,brownM,railM,stackM,deckM,capM,floorM,zinc,grey,conduit,rubber,cable,dark,white,yellow,redSteel,beamRed,motorY,green,galv,chrome,concrete}=S
 const root=new T.Group();world.add(root);const small=new T.Group();root.add(small)
 // ---- The structure.
 {
  const posts=lumber({tile:44,tint:[.72,.68,.63]}),ties=lumber({tile:44,tint:[.7,.66,.6],vary:.34}),lace=lumber({tile:44,tint:[.66,.63,.58],vary:.36})
  const feet=new T.Group(),a=V(),b=V(),f=V();root.add(feet)
  for(const [x0,y0,z0,x1,y1,z1,w,d,k] of boards()){
   a.set(x0,y0,z0);b.set(x1,y1,z1)
   if(k===5){B(feet,concrete,x0,(y0+y1)/2,z0,w,y1-y0,d,{shadow:false});continue}
   if(k===0)posts.board(a,b,w,d,f.set(1,0,0));else (k===3||k===1?ties:lace).board(a,b,d,w,k===3||k===4?f.set(b.z-a.z,0,a.x-b.x).normalize():f.set(z1-z0,0,x0-x1).normalize())
  }
  for(const l of [posts,ties,lace])l.build(root,{noAO:true});batch(feet)
 }
 // How far the walkways reach either side at s: to the bent's posts.
 const N=bents.s.length,reach=Array.from({length:N},(_,k)=>{const q=bentAt(k);return [Math.min(-1.42,q.left/q.flat),Math.max(1.42,q.right/q.flat)]})
 const edge=(s,i)=>{s=wrap(s);let k=bents.s.findIndex(v=>v>s);if(k<0)k=0;const p=(k+N-1)%N,a=bents.s[p],b=bents.s[k],l=wrap(b-a)||1,f=wrap(s-a)/l;return Math.max(-2.5,Math.min(2.5,reach[p][i]+(reach[k][i]-reach[p][i])*f))}
 // ---- Rails: a stack of planks either side with the steel strap on top.
 const spans=[[0,joints[0]+0,1.1],[sAt(joints[1]),sAt(-14),1.1],[sAt(-14),sAt(18),1.6],[sAt(18),sAt(18)+0,1]]
 {
  const parts=[[sAt(-16.9),L+sAt(-16.9)]]
  for(const [a,b] of parts)for(let s=a;s<b-.1;){
   const e=Math.min(b,s+90)
   for(const k of [-1,1]){
    const lo=k*rail.in,hi=k*rail.out,top=ribbon(s,e,q=>offs(q,0,k>0?lo:hi),q=>offs(q,0,k>0?hi:lo),railM,{step:.9,along:2.4});if(k<0){const uv=top.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}root.add(top)
    root.add(sweep(s,e,k>0?rect(-deep,-.002,rail.in,rail.out):rect(-deep,-.002,-rail.out,-rail.in),stackM,{step:.9,along:2.4,across:.3}))
   }
   s=e
  }
 }
 // ---- Ledgers under the rails at every bent, from post to post, and the
 // lighter ones the walkways and brakes sit on between them.
 {
  const big=lumber({mat:brownM,tint:[.86,.78,.72],vary:.4}),a=V(),b=V()
  const across=(s,z0,z1,n,h,w)=>{const f=frameAt(s);big.board(a.copy(f.p).addScaledVector(f.b,z0).addScaledVector(f.n,n),b.copy(f.p).addScaledVector(f.b,z1).addScaledVector(f.n,n),h,w,f.t)}
  bents.s.forEach((s,k)=>{if(bare(s))return;const [l,r]=reach[k];for(const o of [-.09,.09])across(s+o,l-.12,r+.12,ledgerTop-.145,.29,.075)})
  // Brake area 2 and the switch: a ledger every 2.66 m.
  for(let s=2.8;s<24;s+=2.66)if(!bents.s.some(q=>near(q,s)<.6))for(const o of [-.09,.09])across(s+o,-1.5,1.5,ledgerTop-.145,.29,.075)
  big.build(root)
 }
 // ---- Walkways: planks along the track, cleats across them, a curb, and
 // handrails with a cable at half height on leaning posts.
 const liftRange=[113.4,206],onLift=s=>s>liftRange[0]&&s<liftRange[1]
 {
  const cleats=lumber({shadow:false,tile:36,tint:[.74,.68,.6],vary:.4}),treads=lumber({tile:36,tint:[.68,.64,.58],vary:.3}),posts=lumber({tile:44,tint:[.66,.62,.56],vary:.2}),a=V(),b=V(),a0=sAt(13.2),a1=L+sAt(-16.9)
  for(const [i,k] of [[0,-1],[1,1]]){
   for(let s=a0;s<a1-.1;){
    // On the lift the left side is a stair, so there is no plank walk there.
    const e=Math.min(a1,s+70,!i&&s<liftRange[0]?liftRange[0]:1e9,!i&&onLift(s)?liftRange[1]:1e9)
    const inner=k*(rail.out+.05),out=q=>edge(q,i)-k*.09
    if(i||!onLift(s))root.add(ribbon(s,e,q=>offs(q,walkTop,k>0?inner:out(q)),q=>offs(q,walkTop,k>0?out(q):inner),deckM,{step:1.1,across:.72}))
    else root.add(sweep(s,e,rect(-.62,-.36,-1.52,-1.44),capM,{step:2}),sweep(s,e,rect(-.62,-.36,-.86,-.78),capM,{step:2}))
    // Curb, then the rail on top of the posts: two boards.
    root.add(sweep(s,e,q=>{const o=edge(q,i);return k>0?rect(walkTop-.12,walkTop+.1,o-.09,o-.045):rect(walkTop-.12,walkTop+.1,o+.045,o+.09)},capM,{step:1.6}))
    root.add(sweep(s,e,q=>{const o=edge(q,i)+k*.14;return rect(1.02,1.062,o-.085,o+.085)},capM,{step:1.2}),sweep(s,e,q=>{const o=edge(q,i)+k*.12;return k>0?rect(.86,1.02,o-.075,o-.035):rect(.86,1.02,o+.035,o+.075)},capM,{step:1.2,shadow:false}))
    root.add(sweep(s,e,q=>{const o=edge(q,i)+k*.03;return [[.42,o-.006],[.432,o],[.42,o+.006]]},cable,{step:2.4,shadow:false}))
    s=e
   }
   bents.s.forEach(s=>{if(bare(s))return;const f=frameAt(s),o=edge(s,i);posts.board(a.copy(f.p).addScaledVector(f.n,-.62).addScaledVector(f.b,o),b.copy(f.p).addScaledVector(f.n,1.02).addScaledVector(f.b,o+k*.13),.14,.09,f.b)})
   for(let s=a0+.3;s<a1;s+=onLift(s)?.4275:Math.abs(frame(s).t[1])>.12||edge(s,i)*k>1.75?.43:1.32){
    const o=edge(s,i)-k*.12,f=frameAt(s)
    if(!i&&onLift(s)){a.copy(f.p).addScaledVector(f.n,-.24).addScaledVector(f.b,-.8);b.copy(f.p).addScaledVector(f.n,-.24).addScaledVector(f.b,-1.5);treads.board(a,b,.045,.27,V(f.t.x,0,f.t.z));continue}
    if(Math.abs(f.t.y)<.05&&edge(s,i)*k<1.75)continue
    cleats.board(a.copy(f.p).addScaledVector(f.n,walkTop+.018).addScaledVector(f.b,k*(rail.out+.08)),b.copy(f.p).addScaledVector(f.n,walkTop+.018).addScaledVector(f.b,o),.036,.042,f.t)
   }
  }
  cleats.build(root,{noAO:true});treads.build(root);posts.build(root)
  // A cable tray up the outside of the lift's stair.
  root.add(sweep(108,212,s=>rect(.12,.26,edge(s,0)-.2,edge(s,0)-.13),M(0xa3a8aa,.45,.4,null),{step:1.5}))
 }
 // ---- Drive tires with their gear motors. Station motors stand left of their
 // tire, all others right; the foot of the lift has twelve in a red frame.
 const wheels=[]
 const tireG=prep([new T.TorusGeometry(tireR-.055,.055,10,30).scale(1,1,1.5),cy(tireR-.05,.13,'z',0,0,0,30),...Array.from({length:26},(_,i)=>{const a=i/26*pi*2;return bx(.03,.03,.135,Math.cos(a)*(tireR-.006),Math.sin(a)*(tireR-.006),0,a)})]),rimG=prep([cy(.13,.137,'z',0,0,0,18),...Array.from({length:5},(_,i)=>cy(.013,.15,'z',Math.cos(i*1.2566)*.075,Math.sin(i*1.2566)*.075,0,6))])
 for(const t of tires){
  const g=seat(t.s,small),foot=t.set==='foot',c=foot?(tires.indexOf(t)%4<2?motorY:redSteel):t.set==='turn'?redSteel:dark,k=t.set==='station'?-1:1,z=t.set==='station'?-.2:foot?-.255:-.19,y=-tireR-.022
  wheels.push({t,g,z,y})
  // Gear case, motor, its fan cowl and terminal box.
  const m=[bx(.2,.26,.13,0,y,z+k*.17),bx(.25,.08,.16,0,y-.15,z+k*.17),cy(.085,.12,'z',0,y,z+k*.13,18),bx(.05,.05,.15,0,y+.14,z+k*.17),...[-.07,.07].map(x=>cy(.013,.03,'y',x,y+.145,z+k*.17,6))]
  merged(m,c,g);merged([cy(.092,.24,'y',0,y-.31,z+k*.17,18),bx(.1,.11,.05,.11,y-.3,z+k*.17),...Array.from({length:7},(_,i)=>cy(.1,.008,'y',0,y-.22-i*.03,z+k*.17,18))],foot||t.set==='turn'?c:dark,g)
  if(!foot){B(g,t.set==='station'?dark:redSteel,-.19,y-.05,z+k*.08,.05,.1,.46);B(g,t.set==='station'?dark:redSteel,.19,y-.05,z+k*.08,.05,.1,.46)}
 }
 // The frame over the lift's foot: two red channels, a crossbar between every
 // pair of tires, gusset plates on the ledgers.
 for(const [a,b] of [[104.05,106.6],[106.65,109.2],[109.35,111.95]]){
  for(const [z0,z1] of [[-.445,-.35],[.13,.225]])root.add(sweep(a,b,rect(-.24,-.045,z0,z1),redSteel,{step:1.3}))
  for(let s=a+.02;s<=b+.01;s+=(b-a)/4){const f=seat(s,small);B(f,redSteel,0,-.13,-.11,.11,.15,.5);for(const z of [-.4,.18])for(const x of [-.03,.03])merged([cy(.016,.024,'y',x,-.034,z,6)],zinc,f,false)}
 }
 const tireMesh=new T.InstancedMesh(tireG,rubber,wheels.length),rimMesh=new T.InstancedMesh(rimG,grey,wheels.length);for(const o of [tireMesh,rimMesh]){o.castShadow=true;o.frustumCulled=false;root.add(o)}
 // ---- Friction brakes. In the station and brake area 2 they are green boxes
 // right of the middle with two bright linings that close on the train's fin.
 const pads=[]
 const unit=(b,len,z)=>{
  const g=seat(b.s,small)
  merged([bx(len,.13,.045,0,-.12,z-.1),bx(len,.13,.045,0,-.12,z+.1),bx(len,.04,.24,0,-.2,z)],b.area===3?green:b.area===2?green:beamRed,g);merged([bx(.06,.18,.32,-len*.32,-.24,z),bx(.06,.18,.32,len*.32,-.24,z)],dark,g)
  merged([cy(.05,.2,'z',0,-.13,z+.22,14),cy(.05,.2,'z',len*.25,-.13,z+.22,14),cy(.05,.2,'z',-len*.25,-.13,z+.22,14)],b.area===1?motorY:zinc,g);g.add(new T.Mesh(tube([[len*.25,-.16,z+.3],[len*.4,-.26,z+.3],[len*.5,-.34,z+.1]],.012),cable))
  const half=[-1,1].map(k=>{const o=new T.Group();g.add(o);merged([bx(len*.96,.075,.022,0,-.045,z)],chrome,o,false);merged([bx(len*.96,.03,.012,0,-.02,z+k*.012)],white,o,false);return {o,k}})
  pads.push({b,half,gap:-1})
 }
 for(const b of brakes)if(b.area!==1)unit(b,b.area===3?1.02:.62,b.area===3?.27:.2)
 // Their brown covers beside the station's units.
 for(const b of brakes)if(b.area===3){const g=seat(b.s+.95,small);B(g,M(0x4a3527,.8,.02),0,-.06,.3,.5,.12,.16)}
 // Red beams the brakes stand on.
 for(const [a,b] of beams){
  // The trims are one narrow beam right under the train, carried at every
  // ledger by a cross piece and two short struts.
  if(a<1290){root.add(sweep(a,b,rect(-.5,-.24,-.075,.075),beamRed,{step:1.4}));continue}
  root.add(sweep(a,b,rect(-.2,-.03,-.05,.05),beamRed,{step:1.1}))
  bents.s.forEach(s=>{if(s<a||s>b)return;const g=seat(s,small);B(g,brownM,0,-.235,0,.24,.07,.86);B(g,beamRed,0,-.21,0,.2,.03,.24);for(const k of [-1,1]){const o=B(g,redSteel,-.02,-.17,k*.17,.09,.04,.26);o.rotation.x=k*-.55}for(const x of [-.07,.07])for(const z of [-.09,.09])merged([cy(.013,.02,'y',x,-.19,z,6)],zinc,g,false)})
 }
 // The trims' air cabinets on the walkway to a rider's right, with their pipe.
 {
  for(const s of [1301.2,1304.4,1307.6,1310.8]){const g=seat(s,small),z=edge(s,1)-.24;merged([bx(.62,.74,.3,0,walkTop+.42,z)],M(0x7d868a,.5,.3,null),g);merged([bx(.02,.6,.012,.24,walkTop+.42,z-.156),bx(.06,.05,.02,.18,walkTop+.46,z-.158)],dark,g,false);merged([cy(.1,.5,'x',0,walkTop+.16,z-.02,16)],zinc,g)}
  root.add(sweep(1299.5,1313,s=>rect(walkTop+.03,walkTop+.07,edge(s,1)-.14,edge(s,1)-.1),zinc,{step:1.6,shadow:false}))
 }
 // ---- Position switches: green heads in pairs on black brackets along a
 // channel left of the middle, a lamp in the back of each.
 const headG=bx(.075,.045,.045),ledG=new T.SphereGeometry(.007,8,6),heads=[],leds=[]
 for(const p of sensors){const g=seat(p.s,small),z=p.group==='LT'||p.group==='LB'?-.3:-.36;merged([bx(.3,.02,.05,0,-.13,z),bx(.03,.12,.03,-.1,-.19,z),bx(.03,.12,.03,.1,-.19,z)],dark,g,false);const f=frameAt(p.s);for(const x of [-.075,.075]){const c=f.p.clone().addScaledVector(f.t,x).addScaledVector(f.n,-.095).addScaledVector(f.b,z),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.t,f.n,f.b));heads.push([c,q]);leds.push([c.clone().addScaledVector(f.n,.026).addScaledVector(f.t,x>0?.026:-.026),p.id])}}
 {const o=new T.InstancedMesh(headG,green,heads.length),m=new T.Matrix4();heads.forEach(([c,q],i)=>o.setMatrixAt(i,m.compose(c,q,one)));o.computeBoundingSphere();root.add(o)}
 const lit=new T.Color(1.6,.95,.15),off=new T.Color(.1,.16,.1),ledMesh=new T.InstancedMesh(ledG,new T.MeshBasicMaterial({toneMapped:false}),leds.length);{const m=new T.Matrix4(),q=new T.Quaternion();leds.forEach(([c],i)=>{ledMesh.setMatrixAt(i,m.compose(c,q,one));ledMesh.setColorAt(i,off)});ledMesh.computeBoundingSphere();root.add(ledMesh)}
 // The rods and channels they hang on.
 for(const [a,b] of [[sAt(-9.7),sAt(-3.6)],[sAt(8),sAt(11.8)],[103,105],[.8,18]])root.add(sweep(a,b,rect(-.155,-.14,-.375,-.345),conduit,{step:2,shadow:false}))
 // Photo-eyes: yellow, one either side on the walkway.
 const eyeLamps=[]
 for(const e of eyes){const g=seat(e.s,small);for(const k of [-1,1]){B(g,dark,0,-.02,k*.93,.03,.36,.03);B(g,yellow,0,.2,k*.93,.06,.1,.05)}const l=new T.Mesh(new T.SphereGeometry(.009,8,6),new T.MeshBasicMaterial({color:0x40ff60,toneMapped:false}));l.position.set(0,.255,.93);l.userData.keep=true;g.add(l);eyeLamps.push([e.id,l])}
 // ---- The cable lift: two red channels with the catch car's slot between
 // them, on brackets across the ledgers; the bolted entry with its toothed bar
 // at the foot; the cable, the wheel past the top and the winch below.
 const slot=.028
 {
  for(let s=cableStart;s<cableEnd-.05;s+=54){const e=Math.min(cableEnd,s+54);for(const k of [-1,1]){const a=k>0?slot:-.15,b=k>0?.15:-slot;root.add(sweep(s,e,rect(-.25,-.07,a,b),redSteel,{step:1.3}))}root.add(sweep(s,e,rect(-.27,-.25,-.15,.15),dark,{step:2,shadow:false}))}
  bents.s.forEach(s=>{if(s<cableStart||s>cableEnd)return;const g=seat(s,small);B(g,redSteel,0,-.285,0,.14,.05,.52);for(const z of [-.21,.21])merged([cy(.016,.03,'y',0,-.25,z,6)],zinc,g,false)})
  // The bolted plate and the toothed bar at the start.
  const g=seat(cableStart+1,small);B(g,redSteel,0,-.06,-.09,1.5,.02,.16);merged(Array.from({length:11},(_,i)=>cy(.013,.02,'y',-.66+i*.13,-.045,-.145,6)),zinc,g,false);B(g,dark,0,-.048,-.075,1.2,.008,.05)
  root.add(sweep(cableStart-.4,cableStart+5.6,rect(-.1,-.03,.155,.175),zinc,{step:1.4}))
  const teeth=[];for(let s=cableStart-.3;s<cableStart+5.5;s+=.11)teeth.push(s);const o=new T.InstancedMesh(new T.BufferGeometry().copy(prep([bx(.07,.05,.02,0,-.012,.165,.3)])),zinc,teeth.length),m=new T.Matrix4();teeth.forEach((s,i)=>{const f=frameAt(s);o.setMatrixAt(i,m.makeBasis(f.t,f.n,f.b).setPosition(f.p))});o.computeBoundingSphere();root.add(o)
 }
 // The wheel the cable turns round past the top, in its red frame, and the
 // pair of guide wheels where it leaves the trough for the ground.
 const sheaves=[]
 const sheaveG=r=>prep([new T.TorusGeometry(r,.03,8,40),new T.TorusGeometry(r-.05,.022,6,40),cy(.09,.12,'z',0,0,0,20),...Array.from({length:8},(_,i)=>{const a=i/8*pi*2;return bx(r,.05,.03,Math.cos(a)*r/2,Math.sin(a)*r/2,0,a)})])
 const sheave=(p,q,r,rate)=>{const h=new T.Group();h.position.copy(p);h.quaternion.copy(q);h.userData.keep=true;root.add(h);const w=new T.Mesh(sheaveG(r),redSteel);w.castShadow=true;h.add(w);sheaves.push({w,rate:rate/r});return h}
 const topF=frameAt(cableEnd+.35),qOf=f=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.t,f.n,f.b))
 {const p=topF.p.clone().addScaledVector(topF.n,-.75);sheave(p,qOf(topF),.55,1);const g=seat(cableEnd+.35,small);for(const z of [-.12,.12]){B(g,redSteel,-.2,-.75,z,1.3,.12,.03);B(g,redSteel,-.6,-.5,z,.08,.6,.03)}}
 // The winch house at the foot, on the ground to a rider's left: drum, two gear
 // boxes, four motors, a grille and the control box. (Its place is an
 // estimate; the videos only show the cable leave.)
 const drum=new T.Group(),winch=new T.Group(),winchS=130
 {
  const f=frameAt(winchS),x=f.p.x+f.h.x*5.6,z=f.p.z+f.h.z*5.6,y=ground(x,z);winch.position.set(x,y,z);winch.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(f.t.x,0,f.t.z).normalize(),Y,f.h));world.add(winch)
  B(winch,concrete,0,.1,0,6.4,.3,4.4);const inside=new T.Group();winch.add(inside)
  drum.position.set(0,1.15,0);inside.add(drum);drum.userData.keep=true;const d=new T.Mesh(prep([cy(.7,1.7,'z',0,0,0,36),cy(.86,.06,'z',0,0,-.88,36),cy(.86,.06,'z',0,0,.88,36)]),redSteel);d.castShadow=true;drum.add(d);const coil=new T.Mesh(prep(Array.from({length:26},(_,i)=>new T.TorusGeometry(.715,.018,6,36).translate(0,0,-.8+i*.06))),cable);drum.add(coil)
  for(const k of [-1,1]){merged([bx(.9,1,.42,0,1.1,k*1.25),bx(1.1,.14,.6,0,.33,k*1.25)],M(0x2f5f8d,.5,.2,null),inside);for(const q of [-1,1])merged([cy(.21,.75,'x',q*.85,1.15,k*1.25,20),cy(.225,.14,'x',q*1.22,1.15,k*1.25,20),bx(.2,.16,.14,q*.85,1.42,k*1.25)],M(0x37536b,.5,.3,null),inside)}
  B(inside,grey,2.4,1.1,-1.4,.5,1.8,.9);for(const [px,pz] of [[-3,-2],[3,-2],[-3,2],[3,2]])B(winch,redSteel,px,1.5,pz,.14,2.6,.14)
  const roof=M(0x8a3a2a,.8,.05);for(const k of [-1,1]){const r=B(winch,roof,0,3.15,k*1.2,6.9,.06,2.7);r.rotation.x=k*.32}
  for(const [w,x0,z0,ry] of [[6,0,-2.02,0],[6,0,2.02,0],[4,-3.02,0,pi/2],[4,3.02,0,pi/2]]){const o=new T.Mesh(new T.PlaneGeometry(w,2.3),S.meshM);const uv=o.geometry.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/.36,uv.getY(i)*2.3/.36);o.position.set(x0,1.4,z0);o.rotation.y=ry;winch.add(o)}
  // Both ends of the cable leave the drum for a pair of wheels under the
  // track: one goes up to the wheel past the top, the other down to the one
  // under the foot of the trough.
  const from=k=>V(k*.5,1.85,-.4*k).applyQuaternion(winch.quaternion).add(winch.position)
  for(const k of [-1,1]){const g2=frameAt(winchS+k*.8),w=g2.p.clone().addScaledVector(g2.n,-1.72);sheave(w,qOf(g2),.36,k);beam(root,cable,from(k),w.clone().addScaledVector(g2.n,-.36),.034,.034,{round:true,shadow:false});const h=seat(winchS+k*.8,small);B(h,redSteel,0,-1.72,-.1,.12,.12,.12);B(h,redSteel,0,-1.72,-.75,.12,.12,1.2)}
  const g3=frameAt(cableStart+.25);sheave(g3.p.clone().addScaledVector(g3.n,-.66),qOf(g3),.36,-1)
 }
 // The cable in the trough: out to the catch car, over the wheel and back
 // underneath. It is drawn along the whole trough.
 root.add(sweep(cableStart,cableEnd+.3,[[-.155,-.016],[-.139,0],[-.155,.016],[-.171,0]],cable,{step:1.8,shadow:false}),sweep(cableStart,cableEnd+.3,[[-1.3,-.016],[-1.284,0],[-1.3,.016],[-1.316,0]],cable,{step:3.4,shadow:false}))
 // Rollers under the returning cable.
 for(let k=0;k<bents.s.length;k+=2){const s=bents.s[k];if(s>cableStart&&s<cableEnd){const g=seat(s+.5,small);merged([cy(.06,.16,'z',0,-1.38,0,14)],dark,g,false);B(g,redSteel,0,-1.46,0,.1,.05,.36)}}
 // The catch car: a red sled in the slot with four rollers and the hook.
 const sled=new T.Group();sled.userData.keep=true;root.add(sled)
 merged([bx(.62,.1,.045,0,-.12,0),bx(.5,.05,.2,0,-.055,0),bx(.1,.14,.04,-.12,.02,0,.35),bx(.08,.12,.04,.12,.015,0,-.35)],redSteel,sled);merged([-.2,.2].flatMap(x=>[-.1,.1].map(z=>cy(.045,.035,'z',x,-.045,z,14))),chrome,sled);merged([bx(.06,.05,.06,.27,-.09,0),bx(.06,.05,.06,-.27,-.09,0)],yellow,sled)
 // ---- The track switch and the maintenance track beside the brakes, half a
 // meter lower, with its own planks, stops and rails.
 {
  const x0=maintenance.from,x1=joints[0]-.1,y=RAIL-maintenance.drop,g=new T.Group();root.add(g)
  const path=x=>{const f=Math.max(0,Math.min(1,(x+27)/8.5)),e=f*f*(3-2*f);return maintenance.z+.45*e}
  for(const k of [-1,1])for(let x=x0;x<x1-.1;x+=1.5){const a=V(x,y-deep/2,path(x)+k*(rail.in+rail.out)/2),b=V(Math.min(x1,x+1.5),y-deep/2,path(Math.min(x1,x+1.5))+k*(rail.in+rail.out)/2),l=a.distanceTo(b),o=new T.Mesh(new T.BoxGeometry(l+.01,deep,rail.out-rail.in),[stackM,stackM,railM,stackM,stackM,stackM]);o.position.copy(a).add(b).multiplyScalar(.5);o.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);const uv=o.geometry.attributes.uv;for(let i=8;i<12;i++)uv.setXY(i,k>0?1-uv.getY(i):uv.getY(i),uv.getX(i)*l/2.4);o.castShadow=o.receiveShadow=true;o.userData.keep=true;g.add(o)}
  const led=lumber({mat:brownM,tint:[.8,.74,.7]}),pl=lumber({tint:[.82,.78,.72]}),po=lumber({tint:[.84,.82,.78]})
  for(let x=x0+.4;x<x1;x+=2.66){const z=path(x),h=ground(x,z);led.board(V(x,y-deep-.15,z-2),V(x,y-deep-.15,z+1.2),.3,.1,X);for(const q of [-1.85,1.05])po.board(V(x,h-.1,z+q),V(x,y-deep-.3,z+q),.16,.16,X);if(y-h>2.4)po.board(V(x,h+.4,z-1.85),V(x,y-deep-.5,z+1.05),.17,.05,X)}
  for(const [z0,z1] of [[-2.02,-.8],[.8,1.1]])for(let z=z0+.07;z<z1;z+=.15)for(let x=x0;x<x1;x+=4.8)pl.board(V(x,y+walkTop,maintenance.z+z),V(Math.min(x1,x+4.8),y+walkTop,maintenance.z+z),.14,.04,Y)
  led.build(root);pl.build(root);po.build(root)
  S.railing(g,[[x0,y+walkTop,maintenance.z-2.05],[x1,y+walkTop,maintenance.z-2.05]],{mat:grey,h:1.1,mid:[.55]})
  for(const z of [-.25,.25])B(g,yellow,x0+.4,y+.2,maintenance.z+z,.3,.5,.14);B(g,yellow,x0+.3,y-.1,maintenance.z,.16,.2,1.5)
  // The switch: sliding beams under both joints, the cylinder, the lock pins.
  for(const jx of [joints[0]+.5,(joints[0]+joints[1])/2,joints[1]-.5]){B(g,redSteel,jx,RAIL-.86,-1.7,.22,.26,6.6);B(g,zinc,jx,RAIL-.71,-1.7,.12,.03,6.2);for(const z of [-4.8,1.4])B(g,concrete,jx,(RAIL-.99+ground(jx,z))/2,z,.4,RAIL-.99-ground(jx,z),.4)}
  merged([cy(.07,2.6,'z',(joints[0]+joints[1])/2+.4,RAIL-.86,-3.2,16)],grey,g);merged([cy(.035,1.6,'z',(joints[0]+joints[1])/2+.4,RAIL-.86,-1.2,12)],chrome,g)
  for(const jx of joints)for(const k of [-1,1]){const x=jx,z=k*(rail.in+rail.out)/2;B(g,zinc,x,RAIL-.17,k*(rail.out+.03),.36,.2,.02);B(g,dark,x,RAIL+.001,z,.012,.006,rail.out-rail.in);merged([cy(.03,.22,'x',x,RAIL-.17,k*(rail.out+.07),12)],zinc,g)}
 }
 // The wood deck between the rails behind the station, and the floor between
 // the rails inside it (station.js has the platform).
 {
  const x0=joints[1]-1.6,x1=13.3
  const floor=ribbon(sAt(x0),sAt(x1),s=>offs(s,-.115,-rail.in+.012),s=>offs(s,-.115,rail.in-.012),floorM,{step:2,across:.64,along:2.6});root.add(floor)
  // Openings for the tires and brakes are dark wells let into it.
  for(const {t} of wheels)if(t.set==='station'&&wrap(t.s)<sAt(12)){const g=seat(t.s,small);B(g,M(0x0c0b0a,1,0,null),0,-.113,-.26,.62,.006,.36,{shadow:false})}
  for(const b of brakes)if(b.area===3){const g=seat(b.s,small);B(g,M(0x0c0b0a,1,0,null),0,-.113,.27,1.06,.006,.27,{shadow:false})}
  for(const k of [-1,1])root.add(ribbon(sAt(x0),sAt(13.2),s=>offs(s,-.02,k>0?rail.in-.02:-rail.in),s=>offs(s,-.02,k>0?rail.in:-rail.in+.02),zinc,{step:3,shadow:false}))
 }
 batch(small)
 // ---- Every frame.
 const m4=new T.Matrix4(),q4=new T.Quaternion(),q5=new T.Quaternion(),spin=wheels.map(()=>0),pos=V(),sq=new T.Quaternion()
 const home=wheels.map(({t,z,y})=>{const f=frameAt(t.s);return {p:f.p.clone().addScaledVector(f.n,y).addScaledVector(f.b,z),q:qOf(f)}})
 let last=0,drawnTires=false
 function update(s){
  const dt=Math.max(0,Math.min(.2,s.time-last));last=s.time
  let turned=!drawnTires
  wheels.forEach(({t},i)=>{const v=s.tireV(t);if(v){spin[i]-=v*dt/tireR;turned=true}})
  if(turned){drawnTires=true;home.forEach((h,i)=>{q4.copy(h.q).multiply(q5.setFromAxisAngle(Z,spin[i]));m4.compose(h.p,q4,one);tireMesh.setMatrixAt(i,m4);rimMesh.setMatrixAt(i,m4)});tireMesh.instanceMatrix.needsUpdate=rimMesh.instanceMatrix.needsUpdate=true}
  // Brakes: open 3.4 cm either side of the fin, closed on it.
  for(const p of pads){const c=s.brakeShut(p.b),g=.034-.024*c;if(g!==p.gap){p.gap=g;for(const h of p.half)h.o.position.z=h.k*g}}
  const made=s.sensed.made,on=s.desk.power;leds.forEach(([,id],i)=>ledMesh.setColorAt(i,on&&made[id]?lit:off));ledMesh.instanceColor.needsUpdate=true
  for(const [id,l] of eyeLamps)l.visible=on&&s.sensed.eyes[id]
  // The catch car on its cable, the wheels and the drum.
  const c=s.catch,f=frameAt(c.s);sled.position.copy(f.p);sled.quaternion.copy(qOf(f))
  for(const w of sheaves)w.w.rotation.z-=w.rate*c.v*dt;drum.rotation.z-=c.v*dt/.72
 }
 return {...S,root,update,edge,winch}
}
