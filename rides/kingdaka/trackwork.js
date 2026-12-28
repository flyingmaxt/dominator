// Ka's track in three.js and everything on it that moves: the lattice of the
// course, the flat ladder track of the station, the curved pieces of the two
// switches, the piece of track that carries trains to the storage tracks, the
// launch groove with its catch car, the brake fins that stand up behind a
// launched train, the fixed fins of the brake run, drive tires and switches.
//
// In the scan both curved pieces of a switch are to be seen, one lined up with
// the middle track, the free end of the other 1.6 m beside it: each is hinged
// at its station end, and the two free ends slide sideways together. Under
// them, and under the transfer piece at x 26.4, 32.2 and 38, lie cross beams.
import * as T from 'three'
import {steel,gauge,railR,chord} from './steel.js'
import {bx,cy,prep} from '../../engine/along.js'
import {frame,L,sAt,ground,joints,storage,launch,launchFins,brakeRun,turnFrom,tyreSets,sensors,LANE,RAIL} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
export const tyre={r:.2,w:.13,gap:.23,up:.085}
export const lay=1.6                       // how far the free end of a piece not in use lies aside
export const lattice={from:sAt(joints.transfer[1]+.05),to:turnFrom-6}
// Where a piece of a switch is hinged, and how far it is turned: side -1 the
// left piece, 1 the right one; at: how the switch lies, -1 to 1.
export const hinge=(end,side)=>{const x=end==='front'?joints.front[0]:joints.rear[1],p=frame(sAt(x)).p;return [x,p[1],p[2]*side]}
export const turned=(end,side,at)=>{const away=(1-side*at)/2*lay,l=end==='front'?joints.front[1]-joints.front[0]:joints.rear[1]-joints.rear[0];return (end==='front'?-1:1)*side*Math.asin(away/l)}
const one=V(1,1,1)

export function trackwork(world,st){
 const S=steel(st),{B,beam,batch}=st,{frameAt,offs,bar,railing}=S,{greenM,greenS,tealM,tealS,tealD,navyM,navyS,chrome,zinc,dark,cable,concrete,railM,railT,grateM,yellow,rubber,alu}=S
 const root=new T.Group();world.add(root)
 // ---- Many alike, along the track: cylinders from a to b, in stretches of
 // 60 m so that what is behind the camera is left out.
 const rodG=new T.CylinderGeometry(1,1,1,6,1,true),up=V(0,1,0),q=new T.Quaternion(),d=V()
 function rods(p,mat,shadow=true){
  const tiles=new Map()
  return {add(a,b,r,key){d.subVectors(b,a);const l=d.length();q.setFromUnitVectors(up,d.divideScalar(l));if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q.clone(),V(r,l,r)))},
   done(){for(const list of tiles.values()){const o=new T.InstancedMesh(rodG,mat,list.length);list.forEach((m,i)=>o.setMatrixAt(i,m));o.castShadow=shadow;o.receiveShadow=true;o.computeBoundingSphere();p.add(o)}}}
 }
 // Boxes that sit on the track: list of [s, along, up, across] and a size.
 function blocks(p,mat,size,list,{path=frameAt,shadow=true,geometry=null}={}){
  const tiles=new Map(),m=new T.Matrix4()
  for(const [s,dx,dn,dz] of list){const f=path(s),k=Math.floor(s/60);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(new T.Matrix4().makeBasis(f.t,f.n,f.b).setPosition(f.p.clone().addScaledVector(f.t,dx).addScaledVector(f.n,dn).addScaledVector(f.b,dz)).multiply(m.makeScale(...(geometry?[1,1,1]:size))))}
  const g=geometry||new T.BoxGeometry(1,1,1),out=[]
  for(const l of tiles.values()){const o=new T.InstancedMesh(g,mat,l.length);l.forEach((x,i)=>o.setMatrixAt(i,x));o.castShadow=shadow;o.receiveShadow=true;o.computeBoundingSphere();p.add(o);out.push(o)}
  return out
 }
 // ---- The course: two rails, two tubes under them, zigzags between.
 {
  const {from,to}=lattice
  for(let a=from;a<to-.01;a=Math.min(to,a+60)){
   const b=Math.min(to,a+60)
   for(const z of [-1,1]){root.add(bar(a,b,railR,-railR,z*gauge,railM,{step:.8,seg:10}));root.add(bar(a,b,chord.r,chord.y,z*chord.z,greenM,{step:1,seg:8}))}
  }
  const web=rods(root,greenS),n=Math.round((to-from)/1),e=(to-from)/n
  for(let i=0;i<n;i++){
   const s=from+i*e,k=Math.floor(i/60),R=(s,z)=>offs(s,-railR-.02,z*(gauge-.03)),C=(s,z)=>offs(s,chord.y,z*chord.z)
   for(const z of [-1,1]){web.add(R(s,z),C(s+e/2,z),.034,k);web.add(C(s+e/2,z),R(s+e,z),.034,k)}
   for(const h of [0,.5])web.add(offs(s+h*e,-.13,-gauge),offs(s+h*e,-.13,gauge),.036,k)
   web.add(C(s+e/2,-1),C(s+e/2,1),.034,k);if(i<n-1){const z=i%2?1:-1;web.add(C(s+e/2,z),C(s+e*1.5,-z),.026,k)}
  }
  web.done()
 }
 // ---- Ladder track: two rails on a pair of flat beams with ties across.
 function ladder(p,a,b,{path=S,green=false}={}){
  const mat=green?greenM:tealM,rail=green?railM:railT
  for(const z of [-1,1]){p.add(path.bar(a,b,railR,-railR,z*gauge,rail,{step:.5,seg:12}));p.add(path.sweep(a,b,path.rect(-.3,-.1,z*gauge-.06,z*gauge+.06),mat,{step:.6}))}
  const n=Math.max(2,Math.round((b-a)/.42))
  blocks(p,green?greenS:tealS,[.1,.022,2*gauge-.1],Array.from({length:n+1},(_,i)=>[a+.05+(b-a-.1)*i/n,0,-.13,0]),{path:path.frameAt})
  blocks(p,green?greenS:tealS,[.12,.12,2*gauge],Array.from({length:Math.round(n/5)+1},(_,i,)=>[a+.1+(b-a-.2)*i/Math.round(n/5),0,-.24,0]),{path:path.frameAt})
 }
 for(const path of [S,S.left])ladder(root,sAt(joints.rear[1]),sAt(joints.front[0]),{path,green:true})
 ladder(root,lattice.to,L,{green:true});ladder(root,0,sAt(joints.rear[0]))
 // ---- The four curved pieces of the switches.
 const pieces=[]
 for(const end of ['rear','front'])for(const side of [-1,1]){
  const [x,y,z]=hinge(end,side),g=new T.Group(),inner=new T.Group();g.position.set(x,y,z);inner.position.set(-x,-y,-z);g.add(inner);root.add(g)
  ladder(inner,sAt(joints[end][0])+.02,sAt(joints[end][1])-.02,{path:side>0?S:S.left})
  // Its foot on the cross beams: rollers under a frame at the free end.
  for(const px of end==='front'?[19.4,21.4]:[-22.6,-20.3]){const f=(side>0?S:S.left).frameAt(sAt(px));for(const o of [-.45,.45])inner.add(new T.Mesh(cy(.09,.1,'x',px,f.p.y-.44,f.p.z+o,14),zinc));const b=new T.Mesh(bx(.3,.12,1.3,px,f.p.y-.33,f.p.z),tealS);b.castShadow=true;inner.add(b)}
  pieces.push({g,inner,end,side})
 }
 // Their cross beams with a machined way on top, a push cylinder each.
 const beds=[[19.4,-3.6,3.6],[21.4,-2.9,2.9],[-22.6,-2.9,2.9],[-20.3,-3.6,3.6]],yard=new T.Group();world.add(yard)
 for(const [x,a,b] of beds){const y=RAIL+(x<0?frame(sAt(x)).p[1]-RAIL:0)-.545;B(yard,tealM,x,y-.12,(a+b)/2,.3,.24,b-a);B(yard,zinc,x,y+.005,(a+b)/2,.16,.02,b-a);for(const z of [a+.35,(a+b)/2,b-.35]){const g=ground(x,z);B(yard,concrete,x,(y-.24+g-.25)/2,z,.6,y-.24-g+.25,.55)}}
 const rams=['rear','front'].map(end=>{const x=end==='front'?20.45:-21.5,y=RAIL-.55+(end==='rear'?.25:0),body=new T.Group(),rod=new T.Group();yard.add(body);root.add(rod);body.add(new T.Mesh(cy(.075,1.9,'z',x,y,-1.5),tealS));for(const z of [-2.5,-.5])body.add(new T.Mesh(bx(.2,.2,.05,x,y,z),dark));rod.add(new T.Mesh(cy(.04,1.9,'z',x,y,.2),chrome));const eye=new T.Mesh(bx(.12,.16,2.1,x,y+.12,1.1),tealS);rod.add(eye);return {end,rod}})
 // ---- The transfer piece: straight track on wheels, a walkway along its left
 // side; and the two storage tracks beside the launch.
 const transfer=new T.Group();root.add(transfer)
 {
  const [a,b]=joints.transfer;ladder(transfer,sAt(a)+.02,sAt(b)-.02)
  B(transfer,grateM,(26+b)/2,1.02,-1.18,b-26,.03,.62,{shadow:true});for(const z of [-.88,-1.48])B(transfer,tealS,(26+b)/2,.98,z,b-26,.1,.05)
  railing(transfer,[[26.1,1.03,-1.47],[b-.1,1.03,-1.47]],{mat:tealS,r:.04,post:2})
  for(const x of [26.4,32.2,37.9]){B(transfer,tealS,x,1.02,-.25,.34,.14,2.9);for(const z of [-.8,.8])transfer.add(new T.Mesh(cy(.12,.12,'x',x,.89,z,18),dark))}
  // Crossways: two I-beams and a toothed rack on concrete.
  for(const x of [26.4,32.2,37.9]){
   const w=11.4,z=-3.5;B(yard,tealM,x,.62,z,.3,.02,w);B(yard,tealM,x,.76,z,.09,.26,w);B(yard,dark,x,.765+.13,z,.26,.02,w)
   B(yard,zinc,x+.22,.84,z,.05,.07,w);for(let i=0;i<w/.16;i++)B(yard,zinc,x+.22,.885,z-w/2+.08+i*.16,.05,.035,.07,{shadow:false})
   for(let i=0;i<5;i++){const zz=z-w/2+.6+i*(w-1.2)/4,g=ground(x,zz);B(yard,concrete,x,(.6+g-.3)/2,zz,.75,.6-g+.3,.7)}
  }
 }
 const store=new T.Group();world.add(store)
 for(const z of storage.z){
  const {x0,x1}=storage,y=1.43,mid=(x0+x1)/2,l=x1-x0
  for(const e of [-1,1]){const r=new T.Mesh(cy(railR,l,'x',mid,y-railR,z+e*gauge,12),railT);r.castShadow=true;store.add(r);B(store,tealM,mid,y-.2,z+e*gauge,l,.2,.12)}
  for(let x=x0+.05;x<x1;x+=.45)B(store,tealS,x,y-.13,z,.1,.022,2*gauge-.1,{shadow:false})
  for(let x=x0+1;x<x1;x+=4.55){const g=ground(x,z);B(store,tealS,x,y-.36,z,.24,.14,1.35);const c=new T.Mesh(cy(.16,y-.45-g-.28,'y',x,(y-.43+g+.28)/2,z,18),navyM);c.castShadow=true;store.add(c);B(store,concrete,x,g+.05,z,1.05,.5,1.05);B(store,navyS,x,g+.31,z,.5,.03,.5);for(const a of [-.19,.19])for(const b of [-.19,.19])B(store,zinc,x+a,g+.36,z+b,.035,.07,.035,{shadow:false})}
  // A stop at the end, tires on the way.
  B(store,tealM,x1+.02,y-.1,z,.12,.55,1.4);B(store,dark,x1-.08,y+.12,z,.1,.18,.5)
  for(let x=x0+3;x<x1;x+=6){for(const e of [-1,1])store.add(new T.Mesh(cy(tyre.r,tyre.w,'z',x+e*tyre.gap,y+tyre.up-tyre.r,z,24),rubber));B(store,greenS,x,y-.33,z+.3,.3,.26,.4);store.add(new T.Mesh(cy(.1,.34,'z',x,y-.33,z+.62,16),greenS))}
 }
 // ---- What carries the track: low columns under ladder track, frames under
 // the launch track, on concrete.
 function post(x,z,y,r,mat=navyM){const g=ground(x,z);if(y-g<.35)return;const h=Math.max(.05,y-g-.22),c=new T.Mesh(cy(r,h,'y',x,y-h/2,z,18),mat);c.castShadow=c.receiveShadow=true;yard.add(c);B(yard,concrete,x,g+.02,z,r*4+.35,.5,r*4+.35);B(yard,navyS,x,g+.28,z,r*3,.03,r*3)}
 for(const side of [-1,1])for(let x=joints.rear[1]+.9;x<joints.front[0];x+=4.7){B(yard,tealS,x,RAIL-.37,side*LANE,.22,.14,1.4);post(x,side*LANE,RAIL-.44,.15)}
 for(let s=lattice.to+2;s<L+sAt(joints.rear[0])-.5;s+=5){const f=frameAt(s),a=new T.Mesh(new T.BoxGeometry(.2,.16,1.5),greenS);a.position.copy(offs(s,-.38));S.facing(a,f);a.castShadow=true;yard.add(a);post(f.p.x,f.p.z,f.p.y-.46,.17)}
 for(let x=41;x<256;x+=7.4){
  const f=frameAt(sAt(x)),y=f.p.y+chord.y-.09;B(yard,navyS,x,y-.08,0,.2,.16,1.5)
  for(const z of [-.6,.6])post(x,z,y-.16,.1)
  if(y-ground(x,0)>3){const g=ground(x,0);beam(yard,navyS,[x,g+.5,-.6],[x,y-.4,.6],.09,.09,{round:true});beam(yard,navyS,[x,g+.5,.6],[x,y-.4,-.6],.09,.09,{round:true})}
 }
 // ---- Walkways both sides of the launch track, 1.05 m under the rails.
 {
  const a=sAt(41),b=sAt(252)
  for(const z of [-1,1])for(let s=a;s<b-.1;s+=52){const e=Math.min(b,s+52);yard.add(S.ribbon(s,e,s=>offs(s,-1.03,z*.72),s=>offs(s,-1.03,z*1.36),grateM,{step:13,across:.64,along:.64}));for(const w of [.72,1.36])yard.add(S.sweep(s,e,S.rect(-1.13,-1.04,z*w-.02,z*w+.02),tealS,{step:13}));const l=e-s,n=Math.round(l/13);for(let i=0;i<n;i++){const p=offs(s+l*i/n,-1.03,z*1.36),r=offs(s+l*(i+1)/n,-1.03,z*1.36);railing(yard,[p.toArray(),r.toArray()],{mat:tealS,r:.042,post:2.2,mid:[.12,.55]})}}
  for(let s=a;s<b;s+=3.7)for(const z of [-1,1]){const p=offs(s,chord.y-.05,z*.4),r=offs(s,-1.12,z*1.36);beam(yard,tealS,p,r,.07,.07)}
 }
 // ---- The launch groove: two edges, the rope, and under them its way back.
 {
  const a=launch.home-3,b=launch.stop+3
  for(const z of [-1,1]){root.add(S.sweep(a,b,S.rect(-.19,-.085,z*.1-.012,z*.1+.012),dark,{step:9}));root.add(S.sweep(a,b,S.rect(-.2,-.185,z*.1-.01,z*.1+.05),zinc,{step:9}));root.add(bar(a,b,.013,-.165,z*.035,cable,{step:9,seg:6}));root.add(bar(a,b,.013,-.78,z*.12,cable,{step:9,seg:6}))}
  blocks(root,zinc,[.12,.03,.24],Array.from({length:Math.floor((b-a)/2)},(_,i)=>[a+i*2,0,-.205,0]),{shadow:false})
  // Sheaves the returning rope runs over, and the big ones at both ends.
  for(const s of [a+.3,b-.3]){const g=S.seat(s,yard),w=new T.Mesh(cy(.32,.14,'z',0,-.47,0,30),zinc);w.castShadow=true;g.add(w);g.add(new T.Mesh(cy(.12,.2,'z',0,-.47,0,18),dark));for(const z of [-.13,.13])g.add(new T.Mesh(bx(.2,.7,.03,0,-.5,z),greenS))}
 }
 const car=new T.Group();car.matrixAutoUpdate=false;root.add(car)
 {
  const add=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;car.add(o)}
  add(prep([bx(1.3,.07,.15,0,-.1,0),bx(.5,.05,.1,.28,-.05,0)]),alu);add(prep([bx(.16,.15,.07,.42,.02,0,.45),bx(.06,.1,.09,.52,0,0)]),dark)
  add(prep([-.5,-.2,.2,.5].flatMap(x=>[-1,1].map(z=>cy(.045,.03,'z',x,-.14,z*.085,14)))),zinc);add(prep([-1,1].map(z=>bx(1.1,.012,.05,0,-.16,z*.12))),chrome)
 }
 // ---- Brake fins: pairs of plates that a magnet under each car runs between.
 // The launch track's stand on cylinders and go down for a launch.
 const every=(a,b,l)=>{const n=Math.floor((b-a)/l);return Array.from({length:n},(_,i)=>a+(i+.5)*(b-a)/n)}
 const finG=l=>prep([bx(l,.26,.011,0,.02,0),bx(l*.94,.05,.05,0,-.13,.026)])
 const rise=new T.Group();root.add(rise)
 {
  const at=every(launchFins.from,launchFins.to,1.5),two=at.flatMap(s=>[[s,0,0,-.2],[s,0,0,.2]])
  blocks(rise,zinc,null,two,{geometry:finG(1.18)})
  blocks(root,greenS,[.09,.1,.34],at.flatMap(s=>[[s,-.42,-.33,-.2],[s,.42,-.33,-.2],[s,-.42,-.33,.2],[s,.42,-.33,.2]]),{shadow:false})
  blocks(root,dark,null,at.flatMap(s=>[[s,-.42,-.24,-.29],[s,.42,-.24,-.29],[s,-.42,-.24,.29],[s,.42,-.24,.29]]),{geometry:cy(.03,.2,'y',0,0,0,8),shadow:false})
 }
 {
  const at=every(brakeRun.from,brakeRun.to,1.3),two=at.flatMap(s=>[[s,0,.02,-.2],[s,0,.02,.2]])
  blocks(root,S.rust,null,two,{geometry:finG(1.2)})
  blocks(root,greenS,[.07,.09,.3],at.flatMap(s=>[-.45,0,.45].flatMap(o=>[[s,o,-.14,-.2],[s,o,-.14,.2]])),{shadow:false})
 }
 // ---- Drive tires, two in a row, their gearmotor under them.
 const wheelG=(()=>{const g=new T.LatheGeometry([[.055,-.4],[.12,-.42],[.13,-.5],[.185,-.5],[.2,-.36],[.2,.36],[.185,.5],[.13,.5],[.12,.42],[.055,.4]].map(([r,y])=>new T.Vector2(r,y*tyre.w)),26).rotateX(pi/2);const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){const r=Math.hypot(g.attributes.position.getX(i),g.attributes.position.getY(i)),v=r<.128?[.32,.34,.35]:[.02,.02,.022];c.set(v,3*i)}g.setAttribute('color',new T.BufferAttribute(c,3));
  // A bar across the hub shows it turning.
  const b=bx(.2,.045,.1);b.setAttribute('color',new T.BufferAttribute(new Float32Array(b.attributes.position.count*3).fill(.5),3));for(const k of [g,b])k.deleteAttribute('uv');const a=g.toNonIndexed(),e=b.toNonIndexed(),out=new T.BufferGeometry();for(const k of ['position','normal','color']){const A=a.attributes[k].array,E=e.attributes[k].array,o=new Float32Array(A.length+E.length);o.set(A);o.set(E,A.length);out.setAttribute(k,new T.BufferAttribute(o,3))}return out})()
 const driveSets=tyreSets.flatMap(t=>t.fork?[-1,1].map(side=>({...t,side,piece:pieces.find(p=>p.side===side&&p.end===(t.x<0?'rear':'front'))})):[t]).map(t=>({...t,f:(t.side<0?S.left:S).frameAt(t.s),turn:0}))
 const tyres=new T.InstancedMesh(wheelG,new T.MeshStandardMaterial({vertexColors:true,roughness:.75,metalness:.1}),driveSets.length*2);tyres.castShadow=tyres.receiveShadow=true;tyres.frustumCulled=false;root.add(tyres)
 // On the launch groove they sit either side of it.
 const aside=t=>t.group==='launch'||t.group==='transfer'?.27:0
 driveSets.forEach(t=>{
  const g=S.seat(t.s,t.piece?t.piece.inner:root);if(t.side<0){g.position.copy(t.f.p);S.facing(g,t.f)}
  const z=aside(t);if(z)for(const e of [-1,1])g.add(new T.Mesh(cy(.03,.5,'z',e*tyre.gap,tyre.up-tyre.r,0,10),chrome))
  const m=new T.Mesh(prep([bx(.62,.05,.5,0,-.34,0),bx(.3,.24,.3,0,-.46,.2),cy(.11,.34,'z',0,-.46,.52,18),bx(.14,.1,.14,0,-.33,.52)]),greenS);m.castShadow=true;g.add(m)
  g.add(new T.Mesh(prep([-1,1].flatMap(e=>[bx(.05,.32,.03,e*tyre.gap,-.22,-.1),bx(.05,.32,.03,e*tyre.gap,-.22,.1)])),dark))
 })
 const M4=new T.Matrix4(),R4=new T.Matrix4(),P4=new T.Matrix4()
 function setTyre(i){const t=driveSets[i],z=aside(t);for(const e of [0,1]){M4.makeBasis(t.f.t,t.f.n,t.f.b).setPosition(t.f.p);M4.multiply(P4.makeTranslation((e?1:-1)*tyre.gap,tyre.up-tyre.r,z*(e?1:-1))).multiply(R4.makeRotationZ(-t.turn));if(t.piece)M4.premultiply(t.piece.inner.matrix).premultiply(t.piece.g.matrix);tyres.setMatrixAt(2*i+e,M4)}tyres.instanceMatrix.needsUpdate=true}
 // ---- Proximity switches on their brackets.
 for(const x of sensors){const g=S.seat(x.s,root);if(x.side<0){const f=S.left.frameAt(x.s);g.position.copy(f.p);S.facing(g,f)}const z=x.car?.2:.43;g.add(new T.Mesh(bx(.12,.012,.12,0,-.2,z),zinc),new T.Mesh(bx(.012,.14,.1,.05,-.14,z),zinc));const o=new T.Mesh(prep([cy(.018,.09,'y',0,-.08,z,12),bx(.045,.05,.045,0,-.15,z)]),S.M(0xd8731b,.45,.1,null));g.add(o);g.add(new T.Mesh(cy(.016,.012,'y',0,-.033,z,12),S.M(0x2450a8,.4,.1,null)))}
 batch(yard);batch(store);batch(transfer);for(const p of pieces)batch(p.inner)
 // ---- What moves.
 let key='',carAt=null
 const near=(t,s,side)=>{let d=s-t.s;if(d>L/2)d-=L;if(d<-L/2)d+=L;return d<5.9&&d>-6.6&&(!t.side||t.side===side)}
 driveSets.forEach((_,i)=>setTyre(i))
 function update(s,dt=0){
  const k=['rear','front'].map(e=>s.switches[e].at.toFixed(4)).join()
  if(k!==key){key=k
   for(const p of pieces){p.g.rotation.y=turned(p.end,p.side,s.switches[p.end].at);p.g.updateMatrix();p.inner.updateMatrix()}
   for(const r of rams)r.rod.position.z=-lay/2*s.switches[r.end].at
   driveSets.forEach((t,i)=>{if(t.piece)setTyre(i)})
  }
  rise.position.y=(s.fins-1)*.27
  if(s.catch.s!==carAt){carAt=s.catch.s;const f=frameAt(carAt);car.matrix.makeBasis(f.t,f.n,f.b).setPosition(f.p);car.matrixWorldNeedsUpdate=true}
  if(dt)driveSets.forEach((t,i)=>{let v=0;for(const tr of s.trains)if(tr.phase!=='storage'&&Math.abs(tr.v)>.01&&near(t,tr.s,tr.side))v=tr.v;if(v&&Math.abs(v)<9){t.turn=(t.turn+v*dt/tyre.r)%(2*pi);setTyre(i)}})
 }
 return {root,pieces,transfer,yard,store,update,S}
}
