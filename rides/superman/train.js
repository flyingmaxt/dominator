// Superman's trains: eight cars of one row, four across, hung under the rails.
// Each car's row tilts as one between sitting and flying (B&M, 2003). The row
// itself is seat.js; here is what stays with the rails: the wheels and their
// carriers, the beam from car to car, the plates with the big pins, and the
// arms, links and cylinders that move with the tilt.
//
// Car space: x forward from the row's middle, y up from the middle of the
// rails, z to a rider's right. The wheel carriers' far sides and the beam
// above the seats show only in part in the videos and follow the maker's
// inverted trains (REALISM.md).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {levelled} from '../../engine/lod.js'
import {loft,chaikin,pipe,crisp,place,mirrored} from '../../engine/shapes.js'
import {paintwork} from '../hydra/paint.js'
import {CARS,SEATS,seatZ,CAR} from './track.js'
import {gauge,railR} from './steel.js'
import {kit,pin,pinZ,hinge,swing,linkage,tiltPoint,ram,armTop,linkLength,rowKit,harnessKit,flapKit,flapHinge,flapOpen,seatMatrix,axle,roller} from './seat.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const side=(pts,t,z,b=0)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:t-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2}).translate(0,0,z-t/2+b)
const arc=(x,y,r,a0,a1,n=8)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)]})

// ---- The wheels round a rail: two on top that carry the train, two outside,
// two under it.
export const wheels={load:{r:.15,w:.085,x:[-.19,.17],y:railR+.15},guide:{r:.085,w:.06,x:[-.17,.15]},stop:{r:.075,w:.06,x:[-.13,.11]}}
const axleX=pin.x+.1,leadX=pin.x+.62
function carrier(k,x0){
 const L=kit(),{load,guide,stop}=wheels,out=gauge+railR+2*guide.r,z=gauge+.1
 // The triangle outside the road wheels, down past the guide wheels.
 L.add('carrier',crisp(side([...arc(load.x[1],load.y,.075,-.3*pi,.5*pi),...arc(load.x[0],load.y,.075,.5*pi,1.3*pi),[-.12,.05],[.1,.05]],.026,z+.012,.003),40))
 for(const x of load.x){L.add('hub',rod(.075,.02,'z',x,load.y,z+.035,18));L.add('bolt',rod(.03,.03,'z',x,load.y,z+.05,6))}
 L.add('carrier',box(.2,.04,.15,-.01,.07,z+.07));L.add('carrier',crisp(side([[-.13,.09],[.11,.09],[.15,-.03],[.1,-.24],[-.12,-.24],[-.17,-.03]],.03,out+.0),40))
 for(const y of [.05,-.05])L.add('carrier',chip(.44,.014,.12,.004,-.01,y,out-.055))
 for(const x of guide.x)L.add('bolt',rod(.02,.14,'y',x,0,gauge+railR+guide.r,8))
 // Under the rail with the up-stop wheels, then down to the train's beam.
 L.add('carrier',crisp(loft([[-.2,out],[-.3,gauge+.12],[-.36,gauge+.04]].map(([y,q],i)=>{const w=[.11,.13,.15][i];return [[-w,y-.02,q-.02],[w,y-.02,q-.02],[w,y+.02,q+.02],[-w,y+.02,q+.02]]}))))
 L.add('carrier',crisp(side([[-.19,-.13],[.17,-.13],[.17,-.24],[.09,-.36],[-.11,-.36],[-.19,-.24]],.022,gauge+.05),40))
 for(const x of stop.x)L.add('bolt',rod(.02,.09,'z',x,-railR-stop.r,gauge+.03,6))
 L.add('zinc',rod(.055,.13,'z',-.01,-.42,gauge-.02,20));L.add('carrier',chip(.2,.3,.16,.012,-.01,-.5,gauge-.02))
 const m=new T.Matrix4().makeTranslation(x0,0,0);for(const g of L.list){const a=g.clone().applyMatrix4(m);k.list.push(a,mirrored(a))}
}
// ---- What each car hangs its row on. Numbers from the pin.
const at=new T.Matrix4().makeTranslation(pin.x,pin.y,0),strutZ=1.2,postZ=1.12
function chassis(k,lead,last){
 const L=kit(),C=kit()
 // The uprights by the pins, from the beam across down to the shell's hinge,
 // and the plate back to the cylinder.
 L.add('silver',crisp(side([[-.05,.56],[.15,.56],[.105,.12],[.1,-.18],...arc(hinge.x-.02,hinge.y,.056,0,-pi,8),[-.035,-.1]],.03,postZ,.003),34));L.add('silver',box(.14,.19,strutZ-postZ,.03,.42,(strutZ+postZ)/2))
 L.add('silver',crisp(side([[-.02,.5],[-.72,.33],[-.93,.27],[-.95,.17],[-.86,.1],[-.62,.06],[-.4,-.1],[-.34,-.2],[-.24,-.21],[-.2,-.12],[-.02,-.06]],.022,strutZ-.004,.003),34))
 L.add('steel',rod(.05,.03,'z',-.29,-.155,strutZ+.008,20));L.add('hole',rod(.03,.032,'z',-.29,-.155,strutZ+.009,16))
 L.add('silver',rod(.066,.13,'z',0,0,strutZ-.04,22));L.add('steel',rod(.04,.16,'z',0,0,strutZ+.02,20));L.add('steel',rod(.045,.07,'z',hinge.x-.02,hinge.y,postZ,20))
 for(const x of [.02,.075])for(const y of [.2,.3])L.add('bolt',rod(.013,.045,'z',x,y,postZ,6))
 // The cylinder's rear mount.
 for(const o of [-.045,.045])L.add('silver',crisp(side([...arc(ram.x,ram.y,.05,-.1*pi,1.1*pi),[ram.x-.07,ram.y-.12],[ram.x+.09,ram.y-.12]],.016,pinZ+o),34))
 L.add('steel',rod(.022,.13,'z',ram.x,ram.y,pinZ,14));L.add('silver',box(.2,.03,.13,ram.x+.02,ram.y-.11,pinZ-.015))
 for(const g of L.list){const a=g.clone().applyMatrix4(at);k.list.push(a,mirrored(a))}
 // The beam across, the beam along to the car behind and its joint.
 C.add('silver',chip(.2,.19,2*strutZ-.02,.012,.075,.46,0));C.add('silver',chip(.16,.13,2*strutZ-.1,.01,-.66,.25,0))
 for(const z of [-.62,.62])C.add('silver',box(.7,.1,.1,-.28,.37,z))
 // Behind them the small gears that draw the chassis pins by hand, with the
 // hexagon the crank goes over (crankgear.js, socketAt).
 for(const s of [-1,1]){C.add('zinc',chip(.13,.16,.17,.014,-.655,.265,s*.7));C.add('silver',box(.05,.09,.1,-.62,.36,s*.66));C.add('steel',rod(.042,.05,'x',-.742,.25,s*.72,22));C.add('hole',rod(.032,.004,'x',-.768,.25,s*.72,6));for(const y of [.2,.33])for(const z of [.635,.765])C.add('bolt',rod(.011,.012,'x',-.724,y,s*z,6))}
 C.add('silver',chip(last?.95:CAR-.32,.2,.22,.01,last?-.4:-(CAR-.32)/2+.02,.47,0))
 if(!last){C.add('zinc',chip(.2,.15,.15,.02,-CAR+.33,.47,0));C.add('steel',rod(.05,.26,'y',-CAR+.29,.47,0,18));C.add('zinc',box(.12,.05,.3,-CAR+.24,.56,0));C.add('zinc',box(.12,.05,.3,-CAR+.24,.38,0))}
 // Plates under the beam for the station's contact fingers and the fins the
 // brakes close on, valve block and hydraulic pump in a gray box.
 C.add('steel',box(1.5,.09,.012,-1.05,.33,0));C.add('zinc',chip(.42,.2,.36,.015,-.42,.46,.42));C.add('plate',chip(.3,.16,.26,.012,-.4,.47,-.4));C.add('hose',pipe([[-.25,.5,.5],[.0,.6,.6],[.0,.62,1.0],[-.1,.5,1.12]],.014,16,6));C.add('hose',pipe([[-.25,.45,-.45],[.0,.6,-.6],[.0,.62,-1.0],[-.1,.5,-1.12]],.014,16,6))
 // The blue cover over the row, pointed in front; under it the red wedge.
 const cover=[[-.62,.66,.3,.22],[-.42,.78,.3,.17],[0,.8,.275,.13],[.25,.68,.23,.1],[.45,.46,.165,.06],[.58,.27,.115,.035],[.65,.12,.08,.03],[.675,.03,.06,.04]]
 C.add('blue',crisp(loft(cover.map(([x,w,t,b])=>chaikin([[-w,mix(b,t,.35)],[-w*.72,b],[w*.72,b],[w,mix(b,t,.35)],[w*.8,mix(b,t,.85)],[w*.3,t],[-w*.3,t],[-w*.8,mix(b,t,.85)]],1).map(([z,y])=>[x,y,z]))),44))
 C.add('red',crisp(side([[-.42,.17],[-.42,-.03],[-.3,-.03],[.28,.085],[.28,.12]],.5,0),30));for(const y of [.04,.1])for(const z of [-.2,.2])C.add('bolt',rod(.012,.01,'x',-.424,y,z,6))
 // The cable's black hose down to the row, close to the hinge.
 C.add('hose',pipe([[.22,.1,-.86],[.3,.02,-.86],[.28,-.1,-.86],[.17,-.2,-.86],[.06,-.22,-.86]],t=>.021+.003*Math.sin(t*150),60,8))
 if(lead){
  // The front car's nose: the bumper on its blue block, the optical link's eye.
  C.add('blue',crisp(side([[.22,.18],[.33,.36],[.5,.38],[.56,.24],[.56,.08]],.26,0,.01),30));C.add('rubber',rod(.095,.12,'x',.6,.25,0,28,.09));C.add('rubber',rod(.1,.02,'x',.55,.25,0,28))
  C.add('silver',chip(.72,.18,.2,.01,.3,.47,0));C.add('plate',chip(.07,.06,.09,.008,.68,.47,.0));C.add('hole',rod(.02,.01,'x',.718,.47,0,14))
 }
 if(last){C.add('rubber',rod(.09,.1,'x',-.93,.47,0,28));C.add('zinc',box(.03,.2,.24,-.87,.47,0))}
 for(const g of C.list)k.list.push(g.clone().applyMatrix4(at))
 carrier(k,axleX);if(lead)carrier(k,leadX)
}
// ---- The parts that turn with the tilt, a pair each, about their own pivots.
function movers(){
 const pair=f=>{const L=kit(),k=kit();f(L);for(const g of L.list)k.list.push(g,mirrored(g));return k.build([.02,.05])}
 const [tx,ty]=armTop
 return {
  // The arm, about the big pin: wide at the top, down to the link.
  arm:pair(L=>{
   L.add('silver',crisp(side([[-.32,.03],[-.29,.07],[-.13,.17],[.1,.275],[.25,.29],[.32,.26],[.335,.2],[.29,.15],[.13,.09],[.085,-.05],[.03,-.2],...arc(tx,ty,.045,.05*pi,-.95*pi,8),[-.24,-.3]],.042,pinZ,.005),34))
   L.add('silver',crisp(side([[-.25,-.12],[-.13,-.12],[tx+.02,ty+.12],[tx-.03,ty+.12]],.075,pinZ,.004),34))
   // Its horn carries the roller that runs in the station's channel.
   L.add('steel',rod(.03,roller.z-pinZ,'z',roller.x,roller.y,(roller.z+pinZ)/2,16));L.add('steel',rod(.05,.03,'z',roller.x,roller.y,pinZ+.035,18));L.add('zinc',rod(roller.r,.055,'z',roller.x,roller.y,roller.z,26));L.add('steel',rod(.034,.064,'z',roller.x,roller.y,roller.z,16))
   L.add('steel',rod(.078,.022,'z',0,0,pinZ+.033,26));for(let i=0;i<4;i++)L.add('bolt',rod(.013,.014,'z',.03*Math.cos(i*pi/2+.4),.03*Math.sin(i*pi/2+.4),pinZ+.048,8))
   L.add('steel',rod(.03,.075,'z',...ram.on,pinZ,16));L.add('bolt',rod(.017,.09,'z',...ram.on,pinZ,6));L.add('steel',rod(.034,.012,'z',tx,ty,pinZ+.045,18));L.add('bolt',rod(.018,.02,'z',tx,ty,pinZ+.055,6))
  }),
  // The link, from its upper pivot along +x.
  link:pair(L=>{for(const o of [-.034,.034])L.add('silver',crisp(side([...arc(0,0,.04,.5*pi,1.5*pi),...arc(linkLength,0,.036,-.5*pi,.5*pi)],.014,pinZ+o,.002),34));L.add('silver',box(linkLength-.13,.045,.06,linkLength/2,0,pinZ));L.add('steel',rod(.03,.095,'z',linkLength,0,pinZ,18))}),
  // The cylinder from its rear mount along +x, and its rod from the front end back.
  barrel:pair(L=>{L.add('silver',rod(.058,.36,'x',.22,0,pinZ,22));L.add('steel',rod(.062,.035,'x',.39,0,pinZ,22));L.add('silver',rod(.042,.03,'z',0,0,pinZ,18));L.add('silver',box(.07,.05,.045,.03,0,pinZ));L.add('zinc',pipe([[.08,.055,pinZ],[.1,.085,pinZ],[.32,.085,pinZ],[.35,.055,pinZ]],.008,12,6))}),
  rod:pair(L=>{L.add('chrome',rod(.02,.42,'x',-.24,0,pinZ,14));L.add('steel',rod(.036,.032,'z',0,0,pinZ,18));L.add('steel',box(.05,.04,.032,-.04,0,pinZ))})
 }
}
function wheelSet(){
 const of=(rim,hub)=>{const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),28).rotateX(pi/2)
  k.add(rim,spin([[.8,-.5],[.95,-.5],[1,-.38],[1,.38],[.95,.5],[.8,.5]]));k.add(hub,spin([[.001,-.34],[.3,-.34],[.34,-.2],[.7,-.2],[.78,-.47],[.8,-.47],[.8,.47],[.78,.47],[.7,.2],[.34,.2],[.3,.34],[.001,.34]]))
  for(let i=0;i<5;i++){const a=i*2*pi/5;for(const s of [-1,1])k.add('hole',rod(.09,.02,'z',.53*Math.cos(a),.53*Math.sin(a),s*.2,10))}
  return k.build([.2,.5])}
 return {tread:of('tread','hub'),steel:of('steel','zinc')}
}
// The number on each car's plates.
function numbers(canvasTex,train){
 const tex=canvasTex(512,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#17181a';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial';for(let i=0;i<CARS;i++)c.fillText(train+'-'+(i+1),64+128*(i%4),32+64*(i>>2))})
 const m=new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.05,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 return {m,car(i){const l=[];for(const s of [-1,1]){const g=new T.PlaneGeometry(.16,.08),u=g.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,(128*(i%4)+128*u.getX(j))/512,1-(64*(i>>2)+64*(1-u.getY(j)))/128);if(s<0)g.rotateY(pi);l.push(g.translate(pin.x-.4,pin.y+.0,s*(strutZ+.0095)))}return mergeGeometries(l)}}
}

export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[10,24],cells=[.02,.05]
 const row=rowKit().build(cells),frames=[[1,0],[0,0],[0,1]].map(([a,b])=>{const k=kit();chassis(k,a,b);return k.build(cells)}),bar=harnessKit().build(cells),flaps=[-1,1].map(d=>flapKit(d).build(cells)),mv=movers(),ws=wheelSet()
 const hoseM=new T.MeshStandardMaterial({color:0x101112,roughness:.85})
 // Black cable chains behind the hood, from the frame to the shell: drawn
 // again when the row tilts.
 const N=12,R=6
 function chain(){const g=new T.BufferGeometry(),n=(N+1)*R,idx=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(2*n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(2*n*3),3))
  for(let c=0;c<2;c++)for(let i=0;i<N;i++)for(let j=0;j<R;j++){const a=c*n+i*R+j,b=c*n+i*R+(j+1)%R;idx.push(a,b,a+R,b,b+R,a+R)}g.setIndex(idx);g.boundingSphere=new T.Sphere(V(pin.x,pin.y,0),1.6);return g}
 const curve=new T.CatmullRomCurve3([V(),V(),V(),V()],false,'centripetal'),p=V(),t=V()
 function drape(g,a){
  const P=g.attributes.position,Q=g.attributes.normal,e=tiltPoint([-.215,-.19],a),q=curve.points
  q[0].set(pin.x-.3,pin.y+.2,0);q[3].set(pin.x+e[0],pin.y+e[1],0);q[1].set(pin.x-.37,pin.y+.08,0);q[2].set(mix(pin.x-.36,q[3].x-.05,.4),mix(pin.y-.04,q[3].y,.3)+.01,0);curve.updateArcLengths()
  for(let c=0;c<2;c++)for(let i=0;i<=N;i++){curve.getPointAt(i/N,p);curve.getTangentAt(i/N,t);for(let j=0;j<R;j++){const b=2*pi*j/R,o=Math.cos(b),z=Math.sin(b),k=(c*(N+1)+i)*R+j;P.setXYZ(k,p.x-t.y*o*.022,p.y+t.x*o*.022,(c?-1:1)*.86+z*.03);Q.setXYZ(k,-t.y*o,t.x*o,z)}}
  P.needsUpdate=Q.needsUpdate=true
 }
 const local=[]
 for(let k=0;k<CARS;k++)for(const x0 of k?[axleX]:[axleX,leadX])for(const s of [-1,1])for(const e of [0,1]){
  const {load,guide,stop}=wheels
  local.push({k,r:load.r,dir:-1,m:new T.Matrix4().makeTranslation(x0+load.x[e],load.y,s*(gauge+.02)),scale:V(load.r,load.r,load.w)})
  local.push({k,r:stop.r,dir:1,bright:true,m:new T.Matrix4().makeTranslation(x0+stop.x[e],-railR-stop.r,s*gauge),scale:V(stop.r,stop.r,stop.w)})
  local.push({k,r:guide.r,dir:s,bright:true,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(x0+guide.x[e],0,s*(gauge+railR+guide.r)),scale:V(guide.r,guide.r,guide.w)})
 }
 const turned=new T.Matrix4(),size=new T.Matrix4(),res=new T.Matrix4(),c0=V()
 const fleet=(g,n,far)=>{const o=levelled(new T.InstancedMesh(g,mat,n),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),13);world.add(o);return o}
 // What is drawn once for the whole train: wheels, arms, links, cylinders.
 function gear(){
  const sets=[[ws.tread,local.filter(l=>!l.bright)],[ws.steel,local.filter(l=>l.bright)]].map(([g,l])=>[fleet(g,l.length,[16,34]),l])
  const parts=Object.fromEntries(Object.entries(mv).map(([k,g])=>[k,fleet(g,CARS,[14,30])]));let was=null
  const put=(o,i,car,x,y,a)=>{turned.makeRotationZ(a).setPosition(pin.x+x,pin.y+y,0);res.copy(car).multiply(turned);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)}
  return {wheels:sets.map(q=>q[0]),parts,update(cars,s){
   const key=cars.reduce((a,c)=>{const m=c.car.matrix.elements;return a+m[12]*3+m[13]*7+m[14]*11+m[0]+c.tilt*17.3},s);if(key===was)return;was=key
   c0.setFromMatrixPosition(cars[4].car.matrix)
   for(const [o,list] of sets){list.forEach((l,i)=>{turned.makeRotationZ(l.dir*s/l.r);size.makeScale(l.scale.x,l.scale.y,l.scale.z);res.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turned).multiply(size);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)});o.instanceMatrix.needsUpdate=true;o.position.copy(c0)}
   cars.forEach((c,i)=>{const q=c.links,m=c.car.matrix;put(parts.arm,i,m,0,0,q.arm);put(parts.link,i,m,...q.top,q.link);put(parts.barrel,i,m,ram.x,ram.y,q.ram);put(parts.rod,i,m,ram.x+q.reach*Math.cos(q.ram),ram.y+q.reach*Math.sin(q.ram),q.ram)})
   for(const o of Object.values(parts)){o.instanceMatrix.needsUpdate=true;o.position.copy(c0)}
  }}
 }
 const shut=new T.Matrix4()
 return [0,1].map(ti=>{
  const cars=[],signs=numbers(canvasTex,ti+1)
  for(let r=0;r<CARS;r++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car)
   const fixed=levelled(new T.Mesh(frames[!r?0:r===CARS-1?2:1],mat),far);fixed.castShadow=fixed.receiveShadow=true;car.add(fixed)
   const d=new T.Mesh(signs.car(r),signs.m);d.receiveShadow=true;d.userData.noAO=true;car.add(d)
   const cable=new T.Mesh(chain(),hoseM);cable.castShadow=true;car.add(cable)
   // Everything that tilts hangs in here, still in the car's axes.
   const turn=new T.Group(),cradle=new T.Group();turn.position.set(pin.x+hinge.x,pin.y+hinge.y,0);cradle.position.copy(turn.position).negate();turn.add(cradle);car.add(turn)
   const body=levelled(new T.Mesh(row,mat),far);body.castShadow=body.receiveShadow=true;cradle.add(body)
   const reach=new T.Sphere(V(pin.x+.4,pin.y-.7,0),1.9),many=(g,n)=>{const o=levelled(new T.InstancedMesh(g,mat,n),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=reach;cradle.add(o);return o}
   const bars=many(bar,SEATS),leg=flaps.map(g=>many(g,SEATS)),seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group(),M=seatMatrix(seatZ(i));M.decompose(seat.position,seat.quaternion,seat.scale);cradle.add(seat);let was=null,fw=null
    seats.push({seat,pose(turn,x){
     if(turn!==was){was=turn;bars.setMatrixAt(i,shut.copy(M).multiply(place(axle.x,axle.y,axle.z,turn)));bars.instanceMatrix.needsUpdate=true}
     const f=x.flap??1;if(f!==fw){fw=f;[-1,1].forEach((d,j)=>{const h=flapHinge(d);leg[j].setMatrixAt(i,shut.copy(M).multiply(place(h.x,h.y,h.z,0,d*(1-f)*flapOpen)));leg[j].instanceMatrix.needsUpdate=true})}
    }})
   }
   const c={car,seats,cradle,tilt:-1,links:linkage(0),parts:{body,bars,signs:d,fixed,flaps:leg},lie(u){if(u===c.tilt)return;c.tilt=u;const a=u*swing;turn.rotation.z=-a;c.links=linkage(a);drape(cable.geometry,a)}}
   c.lie(0);cars.push(c)
  }
  cars.gear=gear()
  return cars
 })
}
