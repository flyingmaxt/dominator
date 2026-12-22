// What carries a car and what the ride takes hold of, all under the seats:
// the frame, the wheel carriers, the friction plates, the brake magnets, the
// chain dog and the anti-rollback dogs, the couplings and the front bumpers.
//
// From stills of this ride seen from below and behind (f60X7NhdKTY,
// _WIUT2pdZ40, zhYsaonrPFs sd3, J1QJ0syxH4E sd2) and the factory photograph:
// one carrier a side under each row, three along each rail; in each, two big
// road wheels one behind the other with tan treads, a guide wheel at either
// end looking out of a slot in the plate, and two smaller up-stops below the
// rail; a grey plate bulging out round the rail; silver bolted bars along the
// middle; two orange bumpers under the nose. What the stills hide is fitted
// to the track: the clamp pads close at 12 cm and the drive tyres stand
// 13.5 cm either side of the middle with the chain between them, so a pair of
// friction plates stands astride the chain; the magnets stand either side of
// where the fins on the brake run come up (REALISM.md).
//
// Car space: x forward, y up from the top of the rails, z to the right.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {CARS} from './track.js'
import {indexed,addLevels,levelled} from '../../engine/lod.js'

const pi=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const road={r:.2,w:.095,x:.46,y:.2},guide={r:.12,w:.07,x:.42},stop={r:.105,w:.075,x:.22}
export const plateZ=.12            // the friction plates' middle, either side

const flat=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(k!=='position'&&k!=='normal')o.deleteAttribute(k);return o}
const box=(w,h,d,x,y,z)=>flat(new T.BoxGeometry(w,h,d).translate(x,y,z))
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return flat(g.translate(x,y,z))}
// A plate from its outline: 'side' stands along the track, 'lying' is level.
const outline=pts=>new T.Shape(pts.map(p=>new T.Vector2(...p)))
const side=(pts,t,z,holes=[])=>{const s=outline(pts);for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));return flat(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}).translate(0,0,z-t/2))}
const lying=(pts,t,y)=>flat(new T.ExtrudeGeometry(outline(pts.map(([x,z])=>[x,-z])),{depth:t,bevelEnabled:false}).rotateX(-pi/2).translate(0,y-t/2,0))
// A block between two rectangles, each [x0,x1,y,z] at its middle, t thick.
function strut(a,b,t){
 const p=V(0,a[2],a[3]),q=V(0,b[2],b[3]),n=q.clone().sub(p).normalize(),o=V(0,-n.z,n.y).multiplyScalar(t/2)
 const g=new T.BoxGeometry(1,1,1),at=g.attributes.position
 for(let i=0;i<at.count;i++){const e=at.getY(i)>0?b:a,c=at.getY(i)>0?q:p,k=at.getZ(i)>0?1:-1;at.setXYZ(i,at.getX(i)>0?e[1]:e[0],c.y+o.y*k,c.z+o.z*k)}
 g.computeVertexNormals()
 const f=flat(g),m=f.attributes.position,w=f.attributes.normal,A=V(),B=V(),C=V(),N=V()
 // Corners may have come out turned round: face every side outwards.
 const mid=V((a[0]+a[1]+b[0]+b[1])/4,(a[2]+b[2])/2,(a[3]+b[3])/2)
 for(let i=0;i<m.count;i+=3){
  A.fromBufferAttribute(m,i);B.fromBufferAttribute(m,i+1);C.fromBufferAttribute(m,i+2);N.copy(B).sub(A).cross(C.clone().sub(A)).normalize()
  if(N.dot(A.clone().sub(mid))<0){m.setXYZ(i+1,C.x,C.y,C.z);m.setXYZ(i+2,B.x,B.y,B.z);N.negate()}
  for(let k=0;k<3;k++)w.setXYZ(i+k,N.x,N.y,N.z)
 }
 return f
}
function mirrored(g){
 const o=g.clone(),p=o.attributes.position,n=o.attributes.normal
 for(let i=0;i<p.count;i++){p.setZ(i,-p.getZ(i));n.setZ(i,-n.getZ(i))}
 for(const a of [p,n])for(let i=0;i<a.count;i+=3){const q=[a.getX(i+1),a.getY(i+1),a.getZ(i+1)];a.setXYZ(i+1,a.getX(i+2),a.getY(i+2),a.getZ(i+2));a.setXYZ(i+2,...q)}
 return o
}

export function makeChassis({world,M,dims,mats}){
 const {seatX,floorLocal,beamF,beamR,gauge,railR}=dims,{chassisM,bodyM}=mats,axle=seatX+.1
 // All of it is one mesh to a car, its colours in the vertices, with coarser
 // versions for a distance like the seats.
 const gearM=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.38})
 const tint=(g,c)=>{const k=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 const grayC=0x676d70,steelC=0xc3c8cc,magnetC=0x35373a,bumperC=0xe0801f,rubberC=0x151617,frameC=0x1b1c1f,far=[13,32]
 const wheelY=-railR,stopY=-2*railR-stop.r
 // ---- One wheel carrier, right side, about its axle: the plate outside the
 // road wheels, out round the guide wheels in their forks, back in below the
 // rail to the up-stops, and the pivot it rocks on.
 const guideZ=gauge+railR+guide.r,upZ=gauge+road.w/2+.028,lowZ=gauge+stop.w/2+.022,outZ=guideZ+.075
 const grey=[],silver=[],dark=[]
 const lobe=(x,y,r,a0,a1,n=7)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)]})
 {
  const up=[...lobe(road.x,road.y,.095,-pi*.42,pi*.42),[.2,.4],[-.2,.4],...lobe(-road.x,road.y,.095,pi*.58,pi*1.42),[-.44,.062],[.44,.062]]
  grey.push(side(up,.024,upZ))
  grey.push(strut([-.44,.44,.066,upZ],[-.36,.36,-.03,outZ],.02))
  const fork=z=>[...lobe(guide.x,guideZ,.052,-pi/2,pi/2,6).map(([x,q])=>[x,q]),[.3,outZ+.01],[-.3,outZ+.01],...lobe(-guide.x,guideZ,.052,pi/2,pi*1.5,6),[-.3,upZ-.03],[.3,upZ-.03]]
  for(const y of [wheelY+guide.w/2+.014,wheelY-guide.w/2-.014])grey.push(lying(fork(),.018,y))
  grey.push(box(.56,guide.w+.05,.018,0,wheelY,outZ))
  grey.push(strut([-.34,.34,-.136,outZ],[-.32,.32,-.21,lowZ],.02))
  grey.push(side([[-.33,-.195],[.33,-.195],[.33,-.27],[.27,-.345],[-.27,-.345],[-.33,-.27]],.022,lowZ))
  // Ribs between the bulge and the plate above it.
  for(const x of [-.24,0,.24])grey.push(strut([x-.008,x+.008,.2,upZ+.012],[x-.008,x+.008,-.02,outZ-.02],.05))
  // The axles' nuts and washers, as bright as in the still.
  for(const k of [-1,1]){
   silver.push(rod(.056,.012,'z',k*road.x,road.y,upZ+.018,18),rod(.036,.034,'z',k*road.x,road.y,upZ+.038,6),rod(.02,.03,'z',k*road.x,road.y,upZ+.064,10))
   silver.push(rod(.026,.022,'y',k*guide.x,wheelY+guide.w/2+.032,guideZ,6),rod(.026,.022,'y',k*guide.x,wheelY-guide.w/2-.032,guideZ,6))
   silver.push(rod(.03,.026,'z',k*stop.x,stopY,lowZ+.022,6))
   // Greasing nipples and the stop screws of the rocker.
   silver.push(rod(.011,.02,'z',k*.17,.33,upZ+.02,6))
  }
  // The pivot on the car's axle.
  dark.push(rod(.085,.13,'z',0,.33,upZ-.075,18));silver.push(rod(.05,.022,'z',0,.33,upZ+.02,18),rod(.018,.02,'z',0,.33,upZ+.038,6))
 }
 // ---- The rest of a car, right side; the left is its mirror.
 const frame=[],bars=[],mags=[]
 const len=1.19                                     // how far the frame reaches from the car's middle to the couplings
 frame.push(rod(.055,.62,'z',axle,.33,.31,16))                                                           // axle tube
 frame.push(side([[-len+.24,.3],[len-.26,.3],[len-.26,.4],[-len+.24,.4]],.05,.2))                          // side channel
 for(const x of [axle-.17,axle+.17])frame.push(strut([x-.045,x+.045,.445,.3],[x-.035,x+.035,.34,.2],.03))
 for(const x of [axle-.17,axle+.17])frame.push(box(.07,.13,.035,x,.335,.42))
 // Friction plates: hung from the frame, their ends bent in and cut up to
 // lead into the tyres and the pads.
 bars.push(side([[-1.02,.05],[-.84,-.03],[.66,-.03],[.84,.05],[.84,.3],[-1.02,.3]],.012,plateZ,[-.7,-.42,-.14,.14,.42].map(x=>[[x-.07,.17],[x+.07,.17],[x+.07,.22],[x-.07,.22]])))
 for(let x=-.92;x<.8;x+=.14)for(const y of [.115,.27])bars.push(rod(.011,.01,'z',x,y,plateZ+.01,6))
 for(const x of [-.8,-.3,.2,.66])frame.push(box(.05,.09,.07,x,.33,plateZ+.045))
 // Magnets: two silver back bars with a row of bolts, the magnets on their
 // inner faces, the fin passing between them.
 const m0=axle-.52,m1=axle+.52,mz=.4,gap=.026
 for(const k of [-1,1]){
  bars.push(side([[m0,.1],[m0+.06,.075],[m1-.06,.075],[m1,.1],[m1,.262],[m0,.262]],.02,mz+k*(gap+.028)))
  for(let i=0;i<8;i++)mags.push(box(.112,.125,.018,m0+.1+i*.12,.146,mz+k*(gap+.009)))
  for(let i=0;i<9;i++)bars.push(rod(.01,.01,'z',m0+.04+i*.12,.235,mz+k*(gap+.043),6))
 }
 for(const x of [m0+.09,axle-.22,axle+.22,m1-.09])frame.push(box(.075,.024,.17,x,.272,mz))
 for(const x of [m0+.09,m1-.09])frame.push(box(.06,.05,.34,x,.305,.34))
 // The flag the switches along the right rail see.
 bars.push(side([[-.3,.03],[.1,.03],[.1,.12],[-.3,.12]],.006,gauge-.115))
 // Rock guard and the hydraulic line along the frame.
 frame.push(rod(.012,1.5,'x',-.05,.415,.245,8))
 const both=l=>l.flatMap(g=>[g,mirrored(g)])
 const at=(l,x)=>l.map(g=>g.clone().translate(x,0,0))
 const pack=l=>mergeGeometries(l)
 const cross=[]
 for(const x of [-.86,-.05,.72])cross.push(box(.07,.09,.4,x,.35,0))
 const allG=[[grayC,pack(both(at(grey,axle)))],[steelC,pack([...both(at(silver,axle)),...both(bars)])],[frameC,pack([...both(frame),...both(at(dark,axle)),...cross])],[magnetC,pack(both(mags))]]
 // The front car's frame ends behind its bumpers.
 const cutAt=beamF+.16,cut=g=>{const o=g.clone(),p=o.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)>cutAt)p.setX(i,cutAt);return o}
 const frontG=allG.map(([m,g])=>[m,cut(g)])
 // ---- Couplings, half way between two cars, where both agree on a curve.
 const half=CAR=>CAR/2
 const tongue=(d,l)=>{const p=[box(.08,.07,l-.92,d*(l+.92)/2,.36,0)];for(const k of [-1,1]){const g=new T.BoxGeometry(.46,.06,.05).rotateY(d*k*.36).translate(d*.88,.35,k*.1);p.push(flat(g))}return p}
 const rearHalf=pack([...tongue(-1,half(2.55)-.06),flat(new T.SphereGeometry(.062,14,10).translate(-half(2.55),.36,0))]),boot=pack([rod(.075,.05,'x',-half(2.55)-.07,.36,0,16),rod(.075,.05,'x',-half(2.55)+.07,.36,0,16)])
 const frontHalf=pack([...tongue(1,half(2.55)-.05),box(.05,.17,.05,half(2.55)-.04,.36,0)])
 // ---- The nose: the smoked apron from under the front beam down over the
 // first wheels, cut back at its corners, and the two bumpers below it.
 const apron=(()=>{
  // Three lines across, from the back: under the beam, the corners, the lip.
  const x0=beamF-.05,x1=beamF+.27,lines=[[x0,.475,.97],[x0+.13,.448,.97],[x1,.405,.76]],pos=[]
  const quad=(a,b,c,d,out)=>{
   const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a)));if(n.dot(V(...out))<0)[b,d]=[d,b]
   pos.push(...a,...b,...c,...a,...c,...d)
  }
  const top=([x,y,z],k)=>[x,y,z*k],low=([x,y,z],k)=>[x-(x===x1?.02:0),y-.034,z*k*.985]
  for(let i=0;i<2;i++){
   const p=lines[i],q=lines[i+1]
   quad(top(p,-1),top(p,1),top(q,1),top(q,-1),[0,1,0]);quad(low(p,-1),low(p,1),low(q,1),low(q,-1),[0,-1,0])
   for(const k of [-1,1])quad(top(p,k),top(q,k),low(q,k),low(p,k),[.2,0,k])
  }
  for(const [p,x] of [[lines[0],-1],[lines[2],1]])quad(top(p,-1),top(p,1),low(p,1),low(p,-1),[x,0,0])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.computeVertexNormals();return g
 })()
 const bumpers=pack([-1,1].map(k=>rod(.06,.11,'x',beamF+.235,.31,k*.088,18))),mounts=pack([box(.024,.15,.46,cutAt+.008,.325,0),...[-1,1].map(k=>rod(.02,.01,'x',beamF+.292,.31,k*.088,6))])
 // ---- Everything that turns or folds, shared by a whole train.
 // A wheel: aluminium hub with a bolt ring, polyurethane tread, colours in
 // the vertices so that one mesh does for all. Unit radius and width.
 const wheelG=(()=>{
  const spin=pts=>flat(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),22).rotateX(pi/2))
  const tread=spin([[.8,-.5],[.94,-.5],[1,-.4],[1,.4],[.94,.5],[.8,.5]]),hub=spin([[.001,-.36],[.34,-.36],[.42,-.24],[.66,-.24],[.74,-.48],[.8,-.48],[.8,.48],[.74,.48],[.66,.24],[.42,.24],[.34,.36],[.001,.36]])
  const bolts=[0,1,2,3,4].flatMap(k=>[-1,1].map(z=>box(.09,.09,.16,.54*Math.cos(k*1.2566),.54*Math.sin(k*1.2566),z*.28)))
  return addLevels(indexed(mergeGeometries([tint(tread,0xa98d58),tint(hub,0x9ea4a8),tint(mergeGeometries(bolts),0x4d5256)])),[.17,.42])
 })()
 // A dog: its pivot at the origin, hanging down and back to the hook.
 const dogG=tint(mergeGeometries([side([[-.05,.035],[.045,.035],[.05,-.04],[.02,-.2],[.045,-.262],[.0,-.27],[-.055,-.2]],.034,0),rod(.032,.06,'z',0,0,0,14)]),steelC)
 const local=[]
 for(let k=0;k<CARS;k++)for(const s of [-1,1])for(const e of [-1,1]){
  local.push({k,r:road.r,dir:-1,axis:'z',m:new T.Matrix4().makeTranslation(axle+e*road.x,road.y,s*gauge),scale:V(road.r,road.r,road.w)})
  local.push({k,r:stop.r,dir:1,axis:'z',m:new T.Matrix4().makeTranslation(axle+e*stop.x,stopY,s*gauge),scale:V(stop.r,stop.r,stop.w)})
  local.push({k,r:guide.r,dir:s,axis:'z',m:new T.Matrix4().makeRotationX(-pi/2).setPosition(axle+e*guide.x,wheelY,s*guideZ),scale:V(guide.r,guide.r,guide.w)})
 }
 // The front car's dog hangs over the chain, one over the rack on every car.
 const dogs=[{k:0,x:.52,z:-.055,chain:true},...Array.from({length:CARS},(_,k)=>({k,x:-.55,z:.075}))]
 const bodies=[],c0=V(),turn=new T.Matrix4(),size=new T.Matrix4(),out=new T.Matrix4()
 return {
  // Everything fixed on car k, by material.
  car(k){
   if(!bodies[k]){
    const l=(k?allG:frontG).map(([c,g])=>[c,g])
    if(k<CARS-1)l.push([frameC,rearHalf],[rubberC,boot])
    if(k>0)l.push([frameC,frontHalf]);else l.push([bumperC,bumpers],[frameC,mounts])
    bodies[k]=addLevels(indexed(mergeGeometries(l.map(([c,g])=>tint(g.clone(),c)))),[.03,.075])
   }
   const l=[levelled(new T.Mesh(bodies[k],gearM),far)];l[0].userData.keep=true
   if(!k)l.push(new T.Mesh(apron,bodyM))
   for(const o of l)o.castShadow=o.receiveShadow=true
   return l
  },
  // The wheels and dogs of one train. update(cars, s, on): the cars'
  // matrices, how far the train has rolled, and where the dogs are down.
  gear(){
   const w=levelled(new T.InstancedMesh(wheelG,gearM,local.length),far),d=new T.InstancedMesh(dogG,gearM,dogs.length)
   for(const o of [w,d]){o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),5);world.add(o)}
   const fold=dogs.map(()=>1);let was=null
   return {wheels:w,dogs:d,update(cars,s,on,dt=0){
    const key=cars.reduce((a,c)=>a+c.car.matrix.elements[12]*3+c.car.matrix.elements[13]*7+c.car.matrix.elements[14]*11,s)
    const goal=dogs.map(g=>on(g)?0:1),still=dogs.every((_,i)=>fold[i]===goal[i])
    if(key===was&&still)return
    was=key
    // Their own origin is the middle of the train.
    c0.setFromMatrixPosition(cars[1].car.matrix)
    const put=(o,i)=>{out.elements[12]-=c0.x;out.elements[13]-=c0.y;out.elements[14]-=c0.z;o.setMatrixAt(i,out)}
    dogs.forEach((_,i)=>{fold[i]=dt>0?fold[i]+Math.max(-dt*4,Math.min(dt*4,goal[i]-fold[i])):goal[i]})
    local.forEach((l,i)=>{turn.makeRotationZ(l.dir*s/l.r);size.makeScale(l.scale.x,l.scale.y,l.scale.z);out.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turn).multiply(size);put(w,i)})
    dogs.forEach((g,i)=>{turn.makeRotationZ(-.5-fold[i]*(g.chain?1.1:1)).setPosition(g.x,.19,g.z);out.copy(cars[g.k].car.matrix).multiply(turn);put(d,i)})
    w.instanceMatrix.needsUpdate=d.instanceMatrix.needsUpdate=true
    for(const o of [w,d])o.position.copy(c0)
   }}
  }
 }
}
