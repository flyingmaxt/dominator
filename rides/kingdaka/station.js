// Ka's station in three.js: the timber hall with its raised middle roof, the
// platform between the two tracks and the ones outside them, fences and gates,
// the two bridges over the tracks with their stairs, porch and stone tiger,
// and what stands and hangs about.
//
// Roof, floors, bridges and outer stairs are the laser scan's. The front
// gable with its porch is read off a photograph of 2005, the inside off one of
// 2008, both through cameras solved against the scan: columns, ties, the long
// beams, fences, stairs, lamps and signs. The rear gable is taken to be like
// the front one; bins, fans and speakers are estimates.
import * as T from 'three'
import {P,LANE,ROWS,docks,ground,joints,frame,sAt} from './track.js'
import {station,stairs,landings,rowX,UP,HIGH,REAR,columns} from './layout.js'
import {prep,cy,bx,extrude} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {worldMapped} from '../../engine/look.js'
import {grain} from '../eltoro/wood.js'
import {ends} from './outside.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI,{front,rear,middle,inner,deck,roof,bridge}=station
// The underside of the roof at a distance from the middle line.
export const roofAt=z=>{const a=Math.abs(z),[s,y]=roof.shoulder,[l,h]=roof.lantern;return a<l-.2?h-.12+(roof.ridge-h)*(1-a/l):roof.eaves+(y-roof.eaves)*(roof.half-a)/(roof.half-s)}

export function buildStation(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{plateG,zinc,grey,dark,concrete,white,yellow,railing,chrome,rubber}=S
 const root=new T.Group(),out=new T.Group();world.add(root,out)          // out: under the open sky
 const put=(g,m,p=root,shadow=true)=>{const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
 // ---- Paints and surfaces.
 const pineT=grain(canvasTex,rnd,{base:[160,120,80],dark:[100,68,40],knots:6}),pineM=new T.MeshStandardMaterial({map:pineT,roughness:.78,envMapIntensity:.6})
 const boardT=grain(canvasTex,rnd,{base:[186,146,92],dark:[122,84,46],knots:5,boards:2,edge:'rgba(60,40,22,.85)'}),boardM=worldMapped(new T.MeshStandardMaterial({map:boardT,roughness:.82,envMapIntensity:.6}),.6)
 const plankT=grain(canvasTex,rnd,{base:[150,122,88],dark:[92,70,46],knots:4,boards:2,edge:'rgba(34,24,14,.95)'}),plankM=worldMapped(new T.MeshStandardMaterial({map:plankT,roughness:.9,envMapIntensity:.5}),.36)
 const galv=M(0xa4adb4,.42,.55,null),redM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,256,(g,w,h)=>{g.fillStyle='#7d5148';g.fillRect(0,0,w,h);for(let i=0;i<3500;i++){g.fillStyle=`rgba(${rnd()<.5?'48,26,22':'176,128,112'},${rnd()*.16})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3)}for(let i=0;i<16;i++){g.fillStyle=`rgba(44,28,24,${.03+rnd()*.06})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,8+rnd()*34,6+rnd()*22,rnd()*3,0,7);g.fill()}},true),roughness:.86}),2.4)
 const deckM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{g.fillStyle='#a3aea6';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle='#7f8c85';g.fillRect(i*32,0,5,h);g.fillStyle='#bcc5bd';g.fillRect(i*32+5,0,4,h)}},true),roughness:.6,metalness:.1}),1.2)
 const tanM=M(0xb08c58,.5,.06,null),greenT=M(0x2c6646,.55,.05,null),roofM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{g.fillStyle='#35704c';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle='#578f6c';g.fillRect(i*64+4,0,5,h);g.fillStyle='#1b4636';g.fillRect(i*64+10,0,7,h)}},true),roughness:.45,metalness:.25}),1.6)
 const slabM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#a5a199';g.fillRect(0,0,w,h);for(let i=0;i<7000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(72,68,62,${rnd()*.1})`:`rgba(224,218,208,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4)}for(let i=0;i<30;i++){g.fillStyle=`rgba(66,60,52,${.02+rnd()*.06})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*60,8+rnd()*40,rnd()*3,0,7);g.fill()}g.strokeStyle='rgba(70,66,60,.55)';g.lineWidth=2;g.strokeRect(0,0,w,h)},true),roughness:.88}),3)
 const blockM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8f7d63';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const v=.82+rnd()*.32,X=x*128+(y%2)*64;g.fillStyle=`rgb(${168*v|0},${144*v|0},${112*v|0})`;g.fillRect(X+3,y*64+3,122,58)}for(let i=0;i<3000;i++){g.fillStyle=`rgba(${rnd()<.5?'70,56,38':'226,206,172'},${rnd()*.14})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*5,1+rnd()*3)}},true),roughness:.95}),1.6)
 const box=(m,x0,x1,y0,y1,z0,z1,p=root)=>B(p,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
 const sides=[-1,1]
 // ---- Floors: concrete, a steel plate and a yellow line along every edge.
 box(redM,rear,front,P-.26,P,-middle+.5,middle-.5)
 for(const k of sides){
  const z=(a,b)=>k>0?[a,b]:[-b,-a]
  box(slabM,rear,front,P-.26,P,...z(inner+.5,deck))
  for(const [a,b,edge] of [[middle-.5,middle,middle],[inner,inner+.5,inner]]){
   const p=new T.PlaneGeometry(front-rear,.5).rotateX(-pi/2).translate(0,P+.001,k*(a+b)/2),uv=p.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(front-rear)/.4,uv.getY(i)*1.25);put(p,plateG)
   box(zinc,rear,front,P-.26,P-.002,...z(a,b));const y=edge===middle?middle-.56:inner+.56;B(root,yellow,0,P+.003,k*y,front-rear,.008,.1,{shadow:false})
   // The pit's wall under it.
   box(dark,rear+.05,front-.05,-.25,P-.26,...z(edge===middle?middle-.2:inner+.1,edge===middle?middle-.1:inner+.2))
  }
  box(blockM,rear,front,-.4,P-.02,...z(deck-.2,deck));for(const x of [rear,front-.2])box(blockM,x,x+.2,-.4,P-.26,...z(inner+.2,deck))
  // Behind the lanes, and where they end: rails.
  railing(root,[[rear+.05,P,k*(deck-.1)],[front-.05,P,k*(deck-.1)]],{mat:galv,post:1.9,pickets:.14});if(k>0)railing(root,[[front-.05,P,inner+.1],[front-.05,P,deck-.1]],{mat:tanM,post:1.8,pickets:.14});else railing(root,[[front-.05,P,-inner-.1],[front-.05,P,-9.15],[landings.left.x0-.03,P,-9.15],[landings.left.x0-.03,P,-9.72]],{mat:tanM,post:1.8,pickets:.14});railing(root,[[rear+.05,P,k*(inner+.1)],[rear+.05,P,k*10.15]],{mat:tanM,post:1.8,pickets:.14})
  B(root,concrete,0,-.2,k*LANE,front-rear,.12,1.9)
 }
 for(const x of [rear,front-.2])box(blockM,x,x+.2,-.4,P-.26,-middle+.2,middle-.2)
 // Across its ends, with a gate for the crew at either side (gateworks.js).
 for(const x of [rear+.05,front-.05]){const g=ends.front.gateZ,h=.36;for(const [a,b] of [[-middle+.1,-g-h],[-g+h,g-h],[g+h,middle-.1]])if(b-a>.1)railing(root,[[x,P,a],[x,P,b]],{mat:tanM,post:1.8,pickets:.14})}
 // ---- The silver fences along the middle platform, open where riders leave.
 for(const k of sides){const {z,gaps,w}=station.fence,e=[...gaps].sort((a,b)=>a-b);let x=rear+.05;for(const g of [...e,99]){const q=Math.min(g-w/2,front-.05);if(q-x>.2)railing(root,[[x,P,k*z],[q,P,k*z]],{mat:galv,post:1.45,pickets:.12,r:.05,pr:.02});x=g+w/2}}
 // ---- Gates: a lane to every row, two leaves that swing toward the train.
 const leafG=(()=>{const l=.3,bars=[];for(let i=0;i<4;i++)bars.push(cy(.011,.78,'y',.05+i*.07,.56,0,8));return prep([bx(l,.035,.03,l/2,.97,0),bx(l,.035,.03,l/2,.16,0),bx(.035,.84,.035,.018,.56,0),bx(.03,.84,.03,l-.015,.56,0),...bars])})()
 const gates=new T.InstancedMesh(leafG,galv,docks.length*ROWS*2),gm=new T.Matrix4(),posts=[],heads=[];gates.castShadow=gates.receiveShadow=true;gates.frustumCulled=false;root.add(gates)
 const numbers=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1d4a3a';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';for(let i=0;i<9;i++){const x=(i%3)*170+86,y=(i/3|0)*170+86;g.fillStyle='#e9c33a';g.beginPath();g.arc(x,y,66,0,7);g.fill();g.fillStyle='#1d2a22';g.font='bold 96px Arial';g.fillText(i+1,x,y+6)}})
 const numM=new T.MeshStandardMaterial({map:numbers,roughness:.6}),plates=[]
 docks.forEach(D=>{for(let r=0;r<ROWS;r++){
  const x=rowX(D,r),z=D.side*station.gate
  for(const e of sides){posts.push(bx(.06,1.12,.06,x+e*.345,P+.56,z));if(r===ROWS-1&&e<0||e>0)heads.push([x+e*.5,z])}
  const n=new T.PlaneGeometry(.2,.2);if(D.side>0)n.rotateY(pi*0);else n.rotateY(pi);const uv=n.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,((r%3)*170+20+uv.getX(i)*132)/512,1-((r/3|0)*170+20+(1-uv.getY(i))*132)/512);plates.push(n.translate(x+.43,P+1.2,z+D.side*.034))
  posts.push(bx(.24,.24,.02,x+.43,P+1.2,z+D.side*.02),bx(.03,.12,.03,x+.43,P+1.05,z))
 }})
 put(prep(posts),galv);put(prep(plates),numM,root,false)
 for(const [x,z] of heads){const k=Math.sign(z);for(const y of [1.02,.58])beam(root,galv,[x,P+y,z],[x,P+y,k*station.lane],.045,.045,{round:true});for(const q of [z,k*station.lane])beam(root,galv,[x,P,q],[x,P+1.02,q],.05,.05,{round:true})}
 const wasGate=new Float32Array(docks.length*ROWS).fill(-1)
 function setGate(d,r,q){const D=docks[d],n=d*ROWS+r;if(Math.abs(wasGate[n]-q)<.001)return;wasGate[n]=q;const x=rowX(D,r),z=D.side*station.gate,a=q*1.45*D.side;for(const e of [0,1]){gm.makeRotationY(e?pi-a:a).setPosition(x+(e?.31:-.31),P,z);gates.setMatrixAt(2*n+e,gm)}gates.instanceMatrix.needsUpdate=true}
 // ---- The hall: round columns, timber frames every bay, boards and metal.
 const {x0,x1,half,eaves,shoulder:[sz,sy],lantern:[lz,ly],ridge}=roof
 const post=(x,z,y0,y1,r=.13)=>{const o=put(cy(r,y1-y0,'y',x,(y0+y1)/2,z,20),tanM);put(cy(r*1.5,.05,'y',x,y0+.03,z,20),tanM);return o}
 const timber=(a,b,w=.14,h=.32)=>beam(root,pineM,a,b,w,h)
 const span=x1-x0,mx=(x0+x1)/2,low=z=>eaves+(sy-eaves)*(half-z)/(half-sz),lean=(sy-eaves)/(half-sz)
 // Timbers in pairs either side of a column.
 const pair=(x,a,b,w=.09,h=.3)=>{for(const e of [-.18,.18])timber([x+e,...a],[x+e,...b],w,h)}
 for(const k of sides){
  // Lower roof: ribbed metal on purlins on pairs of rafters.
  const n=V(0,half-sz,(sy-eaves)*k).normalize(),L=Math.hypot(half+.35-sz,lean*(half+.35-sz)),mid=V(0,(sy+eaves-.35*lean)/2,k*(sz+half+.35)/2),ang=Math.atan2(sy-eaves,half-sz)*k
  for(const [m,h,d] of [[deckM,.03,.03],[roofM,.02,.08]]){const o=new T.Mesh(new T.BoxGeometry(span,h,L),m);o.position.copy(mid).addScaledVector(n,d+.02);o.position.x=mx;o.rotation.x=ang;o.castShadow=o.receiveShadow=true;(m===roofM?out:root).add(o)}
  B(out,greenT,mx,eaves-.1,k*(half+.36),span+.1,.26,.05);B(out,greenT,mx,sy+.06,k*(sz-.02),span+.1,.2,.05);for(const x of [x0,x1])beam(out,greenT,[x,sy+.02,k*(sz-.02)],[x,low(half+.35)+.02,k*(half+.35)],.05,.28)
  for(const z of [4.2,5.4,6.6,7.8,8.95])beam(root,pineM,[x0+.1,low(z)-.08,k*z],[x1-.1,low(z)-.08,k*z],.07,.16)
  for(const x of columns.x){
   post(x,k*columns.inside,P,ly-.3);post(x,k*columns.outside,P,low(columns.outside)-.3)
   // Rafters: past the column to an end that shows inside. The tie runs out
   // as a pergola over the queue deck and ends on a post of its own.
   pair(x,[low(2.5)-.24,k*2.45],[low(half)-.32,k*(half+.2)])
   const from=x>11?(k>0?columns.inside-.05:2.2):1.95;timber([x+.21,4.52,k*from],[x+.21,4.52,k*13.2],.13,.27);post(x+.1,k*12.62,ground(x,k*12.62),4.4,.09)
   for(const e of [-.17,.17])timber([x+e,7.0,k*(columns.inside+.08)],[x+e,7.72,k*(columns.inside-.42)],.07,.18)
  }
  for(const z of [9.6,10.8,12,13])timber([columns.x[0]-.5,4.72,k*z],[columns.x[6]+.7,4.72,k*z],.07,.14)
  // The gables' own rafters are carried by the long timbers.
  for(const x of [x0+.14,x1-.14])pair(x-Math.sign(x)*.1,[low(2.5)-.24,k*2.45],[low(half)-.32,k*(half+.2)])
  timber([x0+.05,sy-.55,k*columns.inside],[x1-.05,sy-.55,k*columns.inside],.14,.34);timber([x0+.05,ly-.47,k*columns.inside],[x1+.35,ly-.47,k*columns.inside],.14,.3)
  timber([x0+.05,low(9.07)-.5,k*columns.outside],[x1-.05,low(9.07)-.5,k*columns.outside],.14,.3)
  // A painted beam from column to column at the height of the ties.
  beam(root,tanM,[columns.x[0],4.72,k*(columns.inside-.02)],[columns.x[6],4.72,k*(columns.inside-.02)],.12,.23)
  // The raised middle.
  const u=V(0,lz,(ridge-ly)*k).normalize(),W=Math.hypot(lz+.35,(ridge-ly)*(lz+.35)/lz),c=V(0,(ridge+ly-.35*(ridge-ly)/lz)/2,k*(lz+.35)/2),tilt=Math.atan2(ridge-ly,lz)*k
  for(const [m,h,d] of [[deckM,.03,.03],[roofM,.02,.08]]){const o=new T.Mesh(new T.BoxGeometry(span,h,W),m);o.position.copy(c).addScaledVector(u,d);o.position.x=mx;o.rotation.x=tilt;o.castShadow=o.receiveShadow=true;(m===roofM?out:root).add(o)}
  B(out,greenT,mx,ly-.13,k*(lz+.36),span+.06,.26,.05);for(const x of [x0,x1])beam(out,greenT,[x,ridge+.07,0],[x,ly-.02,k*(lz+.35)],.05,.3)
  for(const z of [1.1,2.2,3.7])beam(root,pineM,[x0+.1,roofAt(z)-.0,k*z],[x1-.1,roofAt(z)-.0,k*z],.07,.16)
 }
 put(bx(span+.1,.1,.5,mx,ridge+.12,0),greenT,out)
 // The frames of the raised middle: timbers fanned out from the middle of
 // the tie, at the gables and at every column between them.
 for(const x of [x0+.14,...columns.x,x1-.14]){
  const y=ly-.87
  for(const k of sides)timber([x,ridge-.25,0],[x,ly-.35,k*(lz+.45)],.13,.28)
  timber([x+.02,y,-lz+.3],[x+.02,y,lz-.3],.12,.24);timber([x,y+.05,0],[x,ridge-.4,0],.13,.2)
  for(const k of sides)for(const [q,h] of [[.95,.2],[1.9,.12],[2.95,.02]])timber([x,y+.12+h,k*(.3+q*.12)],[x,roofAt(q)-.3,k*q],.1,.2)
 }
 // ---- The bridges and their stairs.
 // Concrete on tan steel. Rails go where the floor ends and no stair begins.
 const slab=(b,y)=>{box(slabM,b.x0,b.x1,y-.05,y,b.z0,b.z1,out);for(const x of [b.x0+.05,b.x1-.05])box(tanM,x-.05,x+.05,y-.3,y-.05,b.z0,b.z1,out);for(const z of [b.z0+.05,b.z1-.05])box(tanM,b.x0+.1,b.x1-.1,y-.3,y-.05,z-.05,z+.05,out)}
 const rail=(y,pts,o={})=>railing(out,pts.map(([x,z])=>[x,y,z]),{mat:tanM,post:1.75,pickets:.13,...o}),f=bridge.front,r=bridge.rear,l=station.landing,A=landings,e=.05
 slab({...f,z1:12},UP);slab({...f,x1:stairs.down.top[0],z0:12},UP);slab(r,REAR);slab(l,HIGH);for(const q of Object.values(A))slab(q,q.y)
 // The booth's landing: a boarded front down to the bridge.
 box(tanM,l.x1-.04,l.x1,UP,HIGH-.05,l.z0,l.z1,out);rail(HIGH,[[l.x1-e,l.z0],[l.x1-e,l.z1]]);rail(HIGH,[[l.x0+e,l.z0],[l.x0+e,-1.95]])
 rail(UP,[[f.x1-e,f.z0+e],[f.x1-e,8.98]]);rail(UP,[[f.x1-e,10.42],[f.x1-e,12.02]]);rail(UP,[[15.7,f.z1-e],[f.x0+e,f.z1-e],[f.x0+e,3.06]]);rail(UP,[[f.x0+e,-1.95],[f.x0+e,f.z0+e]]);rail(UP,[[16.4,f.z0+e],[f.x1-e,f.z0+e]])
 rail(REAR,[[r.x0+e,6.1],[r.x0+e,r.z0+e],[r.x1-e,r.z0+e],[r.x1-e,-11.98]]);rail(REAR,[[r.x1-e,-10.22],[r.x1-e,10.22]]);rail(REAR,[[r.x1-e,r.z1-e],[r.x0+e,r.z1-e],[r.x0+e,8.1]])
 {const q=A.line;rail(q.y,[[q.x1-e,8.72],[q.x1-e,8.08]]);rail(q.y,[[q.x1-e,q.z0+e],[q.x0+e,q.z0+e],[q.x0+e,q.z1-e],[q.x1-e,q.z1-e]])}
 {const q=A.exit;rail(q.y,[[q.x0+e,q.z0+e],[q.x1-e,q.z0+e],[q.x1-e,q.z1-e],[q.x0+e,q.z1-e]])}
 {const q=A.view;rail(q.y,[[q.x0+e,8.98],[q.x0+e,q.z0+e],[q.x1-e,q.z0+e],[q.x1-e,q.z1-e],[q.x0+e,q.z1-e],[q.x0+e,10.42]])}
 {const q=A.left;rail(q.y,[[q.x0+e,q.z0+.02],[q.x1-e,q.z0+.02]]);rail(q.y,[[q.x0+e,-9.76],[q.x0+e,q.z1-e],[13.83,q.z1-e]]);rail(q.y,[[16.4,q.z1-e],[q.x1-e,q.z1-e]])}
 {const q=A.a;rail(q.y,[[q.x0,q.z0+e],[q.x1-e,q.z0+e],[q.x1-e,q.z1]]);const b=A.b;rail(b.y,[[b.x0+e,b.z0],[b.x0+e,b.z1-e],[b.x1,b.z1-e]]);rail(UP,[[A.walk.x0,A.walk.z1-e],[A.walk.x1,A.walk.z1-e]])}
 for(const [b,y,zs] of [[f,UP,[-7,-3.4,3.45,7.75,11.7]],[r,REAR,[-13,-9.4,-3.2,3.2,8.5,11.8]]])for(const x of [b.x0+.12,b.x1-.12])for(const z of zs){const g=ground(x,z);post(x,z,g,y-.28,.1);B(root,concrete,x,g,z,.6,.3,.6)}
 for(const q of [A.line,A.exit,A.view,A.left])for(const x of [q.x0+.14,q.x1-.14])for(const z of [q.z0+.14,q.z1-.14]){const g=ground(x,z);if(g<q.y-.5)post(x,z,g,q.y-.28,.08)}
 for(const q of [A.a,A.b])for(const x of [q.x0+.12,q.x1-.12])post(x,(q.z0+q.z1)/2,P,q.y-.28,.07)
 for(const [k,q] of Object.entries(stairs)){
  const s=[],nose=[],at=(u,v,y)=>[q.foot[0]+q.ux*u+q.uz*v,y,q.foot[1]+q.uz*u-q.ux*v],a=Math.atan2(-q.uz,q.ux),p=/^out/.test(k)?root:out
  for(let i=0;i<q.n;i++){const [x,y,z]=at((i+.5)*q.g,0,q.foot[2]+(i+1)*q.h);s.push(bx(q.g+.02,.045,q.w).rotateY(a).translate(x,y-.0225,z));const [nx,,nz]=at(i*q.g+.025,0,0);nose.push(bx(.05,.012,q.w).rotateY(a).translate(nx,y+.002,nz));s.push(bx(.02,q.h,q.w-.02).rotateY(a).translate(...at(i*q.g+.02,0,y-q.h/2-.02)))}
  put(prep(s),plankM,p);put(prep(nose),yellow,p,false)
  // Broad stringers, as deep as the steps are high and more.
  for(const e of sides){const v=e*(q.w/2+.03),bare=k==='near'||k==='far'?e*(q.ux*0+1)*(-q.uz)>0:k==='out3'&&e>0;beam(p,tanM,at(0,v,q.foot[2]-.02),at(q.l,v,q.top[2]-.14),.05,.34);if(!bare)railing(p,[at(0,v,q.foot[2]+.08),at(q.l,v,q.top[2]+.04)],{mat:tanM,post:1.7,pickets:.13,h:1.02})}
  if(q.top[2]-q.foot[2]>2.1&&p===out)for(const e of sides){const m=at(q.l*.55,e*(q.w/2-.1),0);post(m[0],m[2],ground(m[0],m[2]),q.foot[2]+(q.top[2]-q.foot[2])*.55-.25,.08)}
 }
 // ---- The porch before the gable, the stone with the tiger on it, banners.
 {
  // A small roof before the gable on a beam and three posts, a fourth behind.
  const po=station.porch,y=po.y,za=po.z-po.half,zb=po.z+po.half;box(greenT,x1-.05,po.x1,y,y+.2,za,zb,out);box(boardM,x1,po.x1-.04,y-.05,y,za+.05,zb-.05,out)
  for(const q of [14.05,14.4])timber([q,y-.19,za-.28],[q,y-.19,zb+.28],.1,.26);for(const z of [2,-.55,-1.85])box(tanM,13.93,14.07,z>-1&&z<0?HIGH:UP,y-.3,z-.07,z+.07,out);box(tanM,13.55,13.69,UP,y-.3,2.13,2.27,out)
  for(const z of [.8,-.75])box(pineM,14.45,14.49,y-.3,y-.03,z-.38,z+.38,out)
  for(const z of [za+.35,0,zb-.35])for(const e of [-.08,.08])beam(out,pineM,[13.8,y-.38,z+e],[14.75,y+.02,z+e],.05,.12)
  const stoneM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#b8946c';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'84,64,42':'222,200,164'},${rnd()*.16})`;g.beginPath();g.arc(rnd()*w,rnd()*h,1+rnd()*5,0,7);g.fill()}for(let i=0;i<30;i++){g.strokeStyle=`rgba(70,52,34,${.2+rnd()*.3})`;g.lineWidth=1+rnd()*2;g.beginPath();let a=rnd()*w,b=rnd()*h;g.moveTo(a,b);for(let k=0;k<6;k++)g.lineTo(a+=(rnd()-.5)*50,b+=rnd()*30);g.stroke()}},true),roughness:.95}),1.4)
  const stones=[],q=0,o=0
  // Courses stepping in toward the top; the middle set back for the head.
  for(const [w,h0,h1] of [[1.34,0,.62],[1.24,.62,1.04],[1.06,1.04,1.42],[.76,1.42,1.9]]){let z=-w;while(z<w-.05){const d=Math.min(w-z,.32+rnd()*.38),c=z+d/2,deep=Math.abs(c)<.52&&h0<1.4?-.16:rnd()*.07;stones.push(new T.BoxGeometry(.4,h1-h0-.012,d-.012).translate(q+deep,o+(h0+h1)/2,c));z+=d}}
  const place=g=>g.scale(.84,.84,.84).translate(14.1,y+.2,.27);put(place(prep(stones)),stoneM,out)
  // The tiger: brow, muzzle, ears, a ruff of ridges, a shoulder behind.
  const ball=(x,y,z,a,b,c,s=16)=>new T.SphereGeometry(1,s,s*.7|0).scale(a,b,c).translate(q+x,o+y,z),t=[ball(.26,1.12,0,.24,.27,.23),ball(.43,.96,0,.2,.13,.13),ball(.52,.93,0,.1,.06,.075),ball(.3,.83,0,.17,.09,.1),ball(.2,1.02,.33,.24,.32,.2),ball(.2,.98,-.24,.2,.27,.12)]
  for(const k of sides){t.push(ball(.22,1.37,k*.17,.06,.09,.075,10),ball(.44,1.13,k*.085,.05,.032,.045,10));for(let i=0;i<7;i++){const a=-.9+i*.36;t.push(ball(.18,1.05+Math.sin(a)*.27,k*(.19+Math.cos(a)*.08),.14,.035,.12,8))}}
  put(place(prep(t)),stoneM,out)
  const nameM=new T.MeshStandardMaterial({map:canvasTex(1024,256,(g,w,h)=>{g.fillStyle='#6d5337';g.fillRect(0,0,w,h);for(let i=0;i<1800;i++){g.fillStyle=`rgba(${rnd()<.5?'50,36,22':'160,134,98'},${rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,3,3)}g.font='italic 900 170px "Trebuchet MS",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2b1d10';g.fillText('kingda ka',w/2+6,h/2+8);g.fillStyle='#e0cda2';g.fillText('kingda ka',w/2,h/2)}),roughness:.9})
  put(place(new T.PlaneGeometry(1.24,.32).rotateY(pi/2).translate(.29,.26,0)),nameM,out,false);put(place(bx(.18,.36,1.32,.19,.26,0)),stoneM,out)
  const flag=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.85,map:canvasTex(256,640,(g,w,h)=>{g.fillStyle='#5b1220';g.fillRect(0,0,w,h);g.fillStyle='#c79a24';for(const y of [10,h-34])g.fillRect(0,y,w,24);g.fillStyle='#1c4a38';g.fillRect(0,h-70,w,30);g.save();g.translate(w/2,h*.42);g.fillStyle='#d7a92c';g.beginPath();for(let i=0;i<22;i++){const a=i/22*2*pi,r=i%2?104:78;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.fillStyle='#b32a20';g.beginPath();g.arc(0,0,60,0,7);g.fill();g.fillStyle='#e9c24a';g.beginPath();g.ellipse(-4,-14,26,30,0,0,7);g.ellipse(10,40,24,46,.3,0,7);g.fill();for(const [x,y,a] of [[34,10,.6],[-30,34,-.7],[36,58,.2],[-26,78,.1]]){g.save();g.translate(x,y);g.rotate(a);g.fillRect(-8,-34,16,68);g.restore()}g.restore()})})
  for(const [x,z] of [[12.95,2.68],[7.62,-2.6],[3.3,2.6],[-5.44,-2.6]]){put(new T.PlaneGeometry(.95,2.1).rotateY(pi/2).translate(x+.02,5.6,z),flag);put(cy(.025,1.1,'z',x+.02,6.66,z,10),dark)}
 }
 // ---- What hangs and stands about.
 const glow=new T.MeshStandardMaterial({color:0xfff2d8,emissive:0xffe9c0,emissiveIntensity:1.1,roughness:.5})
 // Barn lamps, dark green with a wire guard: over the trains and the queue at
 // every second bay, high up along the middle.
 const shadeG=new T.LatheGeometry([[.05,.2],[.06,.13],[.13,.1],[.225,.03],[.23,0],[.215,.012],[.12,.085],[.04,.1]].map(([a,b])=>new T.Vector2(a,b)),24)
 for(const x of [-7.64,-3.25,1.12,5.46,9.78])for(const [z,y] of [[-8,4.45],[-5.4,4.5],[0,7.45],[5.4,4.5],[8,4.45]]){if(!z&&x>9||x<-7&&z)continue;const top=z?low(Math.abs(z))-.15:ridge-.3;put(shadeG.clone().translate(x,y,z),greenT);beam(root,dark,[x,y+.2,z],[x,top,z],.02,.02,{shadow:false,round:true});put(new T.SphereGeometry(.055,12,8).translate(x,y+.045,z),glow,root,false);for(let i=0;i<4;i++){const a=i*pi/4,c=Math.cos(a)*.2,d=Math.sin(a)*.2;beam(root,dark,[x-c,y-.03,z-d],[x+c,y-.03,z+d],.005,.005,{shadow:false})}put(new T.TorusGeometry(.2,.004,5,24).rotateX(pi/2).translate(x,y-.03,z),dark,root,false)}
 for(const x of [-9.84,7.62])for(const k of sides){const y=4.25,z=k*(columns.inside-.22);put(prep([bx(.3,.2,.02,x,y,z-k*.16),extrude([[-.16,-.12],[.16,-.12],[.1,.08],[-.1,.08]],.18).translate(x,y,z-k*.16-(k>0?0:.18))]),dark)}
 // Bins for loose articles down the middle, clear of the ways out.
 for(const x of station.bins){for(const y of [.05,.48,.9,1.32])B(root,pineM,x,P+y,-.2,2.4,.035,.46);for(let i=0;i<=5;i++)B(root,pineM,x-1.2+i*.48,P+.68,-.2,.035,1.3,.46);B(root,pineM,x,P+.68,-.2,2.36,1.28,.03)}
 // Two black cabinets with silver tops, and a small table by the left fence.
 for(const [x,z] of station.cabinets){box(dark,x-.23,x+.23,P,P+.98,z-.23,z+.23);box(chrome,x-.25,x+.25,P+.98,P+1.02,z-.25,z+.25)}
 {const [x,z]=station.table;box(pineM,x-.3,x+.3,P+.92,P+.96,z-.2,z+.2);for(const a of [-.25,.25])for(const c of [-.15,.15])box(tanM,x+a-.02,x+a+.02,P,P+.92,z+c-.02,z+c+.02)}
 const sign=(w,h,lines,{bg='#f2f0e6',ink='#1a1c1e',head=null}={})=>new T.MeshStandardMaterial({roughness:.6,map:canvasTex(512,512*h/w|0,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);let y=0;if(head){g.fillStyle=head[1];g.fillRect(0,0,W,H*.24);g.fillStyle='#fff';g.font=`bold ${H*.13|0}px Arial`;g.textAlign='center';g.fillText(head[0],W/2,H*.17);y=H*.24}g.fillStyle=ink;g.textAlign='center';const s=(H-y)/(lines.length+.6);g.font=`bold ${Math.min(s*.62,W/11)|0}px Arial`;lines.forEach((t,i)=>g.fillText(t,W/2,y+s*(i+1)))})})
 const boardsAt=(x,y,z,w,h,ry,m)=>{const o=put(new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),m,root,false);put(new T.BoxGeometry(w+.04,h+.04,.02).rotateY(ry).translate(x-Math.sin(ry)*.013,y,z-Math.cos(ry)*.013),dark);return o}
 const rules=sign(.9,1.1,['RIDERS MUST BE','54 INCHES TALL','','NO LOOSE ARTICLES','NO PHONES · NO CAMERAS','HEAD BACK, HOLD ON'],{head:['KINGDA KA','#1d5a45']}),yel=sign(.9,.4,['STAND BEHIND','YELLOW LINE'],{bg:'#edc21c'})
 for(const k of sides){for(const x of [-5.44,3.3])boardsAt(x,P+2.0,k*(columns.outside+.16),.72,.88,k>0?0:pi,rules);boardsAt(-1.07,P+2.2,k*(columns.outside+.16),.8,.36,k>0?0:pi,yel)}
 // The two big boards under the painted beams, one on either side: for the
 // riders in the train the rules, for those who have left it the way out.
 {
  const head=(g,W,H)=>{g.fillStyle='#12221d';g.fillRect(0,0,W,H);g.strokeStyle='#8fc53a';g.lineWidth=5;g.strokeRect(5,5,W-10,H-10)}
  const quick=right=>new T.MeshStandardMaterial({roughness:.55,map:canvasTex(1200,250,(g,W,H)=>{head(g,W,H);g.fillStyle='#1b5a4a';const a=right?W-310:0;g.fillRect(a+8,8,302,H-16);g.fillStyle='#e8a92e';g.beginPath();const c=right?W-150:150,q=right?1:-1;for(const [x,y] of [[-80,-26],[0,-26],[0,-74],[84,0],[0,74],[0,26],[-80,26]])g.lineTo(c+q*x,H/2+y);g.fill();g.fillStyle='#a7d63c';g.font='italic bold 92px "Trebuchet MS",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('Please Exit Quickly',right?(W-310)/2:310+(W-310)/2,H/2+6,W-370)})})
  const riders=new T.MeshStandardMaterial({roughness:.55,map:canvasTex(1536,352,(g,W,H)=>{
   head(g,W,H);g.fillStyle='#17614f';g.fillRect(8,8,480,H-16);g.strokeStyle='#d6d94a';g.strokeRect(12,12,472,H-24)
   g.fillStyle='#a9b4b0';g.beginPath();g.roundRect(120,60,86,220,20);g.fill();g.fillRect(120,240,210,44);g.fillStyle='#e8a92e';g.beginPath();g.arc(232,84,28,0,7);g.fill();g.beginPath();g.roundRect(204,112,46,120,18);g.fill();g.fillRect(214,206,96,34);g.fillRect(290,220,28,84);g.fillStyle='#e0452a';for(const [x,y,n] of [[300,84,'1.'],[340,196,'2.']]){g.beginPath();g.moveTo(x,y);g.lineTo(x+34,y-20);g.lineTo(x+34,y+20);g.fill();g.fillRect(x+30,y-7,30,14);g.font='italic bold 38px Arial';g.fillText(n,x+76,y+13)}
   g.fillStyle='#a7d63c';g.font='italic bold 54px "Trebuchet MS",Arial';g.fillText('Attention Riders',690,64);g.fillStyle='#f2f4ee';g.font='italic bold 33px "Trebuchet MS",Arial';['Remain Seated Upright, With Your Head Back, Facing Forward,','With Your Arms And Legs Inside The Train At All Times.','Hold Onto The Grab Bar At All Times During The Ride Until','The Ride Comes To A Complete Stop.'].forEach((t,i)=>g.fillText(t,560,126+i*48+(i>1?18:0),940));g.fillStyle='#e8a92e';g.fillText('1.',512,126);g.fillText('2.',512,240)
  })})
  for(const x of [-7.64,5.46])for(const k of sides){const z=k*(columns.inside-.02),y=P+2.51;put(bx(3,.7,.04,x,y,z),dark);put(new T.PlaneGeometry(3,.7).rotateY(k>0?0:pi).translate(x,y,z+k*.024),riders,root,false);put(new T.PlaneGeometry(3,.62).rotateY(k>0?pi:0).translate(x,y,z-k*.024),quick(k<0),root,false);for(const e of [-1.2,1.2])beam(root,zinc,[x+e,y+.34,z],[x+e,4.62,z],.02,.02)}
 }
 // EXIT over the stairs, against the booth's floor beam.
 boardsAt(station.booth.x0-.03,4.42,-.3,.62,.26,-pi/2,new T.MeshStandardMaterial({roughness:.5,emissive:0xffffff,emissiveIntensity:.25,map:canvasTex(310,130,(g,w,h)=>{g.fillStyle='#f6f2ea';g.fillRect(0,0,w,h);g.fillStyle='#c81f1a';g.font='bold 104px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('EXIT',w/2,h/2+6)})}))
 for(const [x,z] of [[-13.6,2.4],[11.95,-3.42]]){put(cy(.075,.46,'y',x,P+1.0,z,16),M(0xc0171c,.35,.1,null));put(cy(.02,.07,'y',x,P+1.27,z,8),dark)}
 for(const [x,z] of [[-10.2,11.7],[-10.2,-11.7]]){const y=P;put(cy(.24,.9,'y',x,y+.45,z,20,.22),greenT);put(new T.SphereGeometry(.24,18,8,0,2*pi,0,pi/2).translate(x,y+.9,z),greenT)}
 // Four big fans up in the frames.
 const fans=[];for(const x of [-7.64,9.78])for(const k of sides){const g=new T.Group();g.position.set(x,5.45,k*7.3);g.rotation.y=k>0?pi:0;root.add(g);put(new T.TorusGeometry(.42,.02,8,30),dark,g);for(let i=0;i<8;i++){const a=i/8*pi;beam(g,dark,[Math.cos(a)*.42,Math.sin(a)*.42,.09],[-Math.cos(a)*.42,-Math.sin(a)*.42,.09],.008,.008,{shadow:false})}put(cy(.1,.2,'z',0,0,-.14,16),grey,g);const w=new T.Group();g.add(w);for(let i=0;i<4;i++){const b=new T.BoxGeometry(.36,.15,.012).translate(.2,0,0).applyMatrix4(new T.Matrix4().makeRotationX(.5));put(b.rotateZ(i*pi/2),zinc,w)}beam(g,dark,[0,.42,-.05],[0,low(7.3)-5.6,-.05],.03,.03);fans.push(w)}
 batch(out);const keep=fans.map(f=>f.parent);for(const g of keep)g.removeFromParent();batch(root);for(const g of keep){root.add(g)}
 const {shade}=indoors([roofM,glow]);shade(root,.36,.24)
 for(let d=0;d<4;d++)for(let r=0;r<ROWS;r++)setGate(d,r,0)
 function update(s,dt=0){
  for(const D of s.docks)for(let r=0;r<ROWS;r++)setGate(D.i,r,D.gatePos[r])
  if(dt)for(const w of fans)w.rotation.z+=dt*14
 }
 return {root,out,update,glow,roofM,pineM,boardM,tanM,greenT,plankM,put,sign}
}
