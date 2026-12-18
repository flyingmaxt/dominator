// Realistic guests and crew, built offline by tools/people.py from CC0 MakeHuman data.
// Each person is one skinned mesh (body with clothing baked into its texture, plus
// hair, eyes and brows) on a 19-bone skeleton. Poses are set every frame from angles
// and two-bone IK targets, so the existing walk, seat and check logic drives them.
import * as T from 'three'
import {info,bin,atlases} from './people/data.js'

const raw=Uint8Array.from(atob(bin),c=>c.charCodeAt(0))
const names=info.bones,parents=info.parents
const index=Object.fromEntries(names.map((n,i)=>[n,i]))
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const geometries=[],materials=[]
let loaded=null
function variantGeometry(k){
 if(geometries[k])return geometries[k]
 const v=info.variants[k],n=v.vertices,buf=raw.buffer
 let off=v.offset
 const take=(Type,count)=>{const a=new Type(buf,raw.byteOffset+off,count);off+=Math.ceil(a.byteLength/4)*4;return a}
 const q=take(Uint16Array,n*3),nq=take(Int8Array,n*3),uv=take(Uint16Array,n*2),bi=take(Uint8Array,n*4),bw=take(Uint8Array,n*4),idx=take(Uint16Array,v.indices)
 const pos=new Float32Array(n*3)
 for(let i=0;i<n*3;i++){const a=i%3;pos[i]=v.lo[a]+q[i]/65535*(v.hi[a]-v.lo[a])}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(nq,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 g.setAttribute('skinIndex',new T.BufferAttribute(bi,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(bw,4,true))
 g.setIndex(new T.BufferAttribute(idx,1))
 g.computeBoundingSphere();g.boundingSphere.radius*=1.35
 return geometries[k]=g
}
function variantMaterial(k){
 if(materials[k])return materials[k]
 const map=new T.TextureLoader().load(atlases[k])
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return materials[k]=new T.MeshStandardMaterial({map,roughness:.72,metalness:0,alphaTest:.5,side:T.DoubleSide})
}
export const variants=info.variants
export const guestVariants=info.variants.map((v,i)=>v.role==='guest'&&!v.big?i:-1).filter(i=>i>=0)
export const bigVariants=info.variants.map((v,i)=>v.big?i:-1).filter(i=>i>=0)
export const crewVariant=role=>info.variants.findIndex(v=>v.role===role)

const propMats={}
const mat=(c,r=.5,m=0)=>propMats[c+'_'+r]??=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m})
function prop(kind){
 const g=new T.Group(),add=(geo,c,x=0,y=0,z=0,r)=>{const m=new T.Mesh(geo,mat(c,r));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m}
 if(kind==='phone'||kind==='pocket phone'){add(new T.BoxGeometry(.075,.15,.009),0x15171b,0,-.02,.025,.3);add(new T.BoxGeometry(.066,.136,.002),0x2b4d6e,0,-.02,.0305,.15)}
 else if(kind==='water bottle')add(new T.CylinderGeometry(.034,.034,.21,10),0x7fb5d8,0,-.05,.03,.2)
 else if(kind==='hat'){add(new T.SphereGeometry(.1,10,6,0,Math.PI*2,0,Math.PI/2),0x2a3e7a,0,0,.03,.8).scale.set(1,.7,1.08);add(new T.CylinderGeometry(.07,.07,.008,10),0x2a3e7a,0,0,.12,.8).scale.set(1,1,.7)}
 else if(kind==='drawstring bag')add(new T.BoxGeometry(.22,.3,.04),0x1d1d24,0,-.17,.02,.9)
 else if(kind==='sunglasses')add(new T.BoxGeometry(.14,.045,.02),0x0b0b0b,0,-.02,.03,.2)
 else if(kind==='keys')add(new T.TorusGeometry(.018,.004,5,10),0xb8b8b0,0,-.03,.02,.3)
 else if(kind==='vape')add(new T.BoxGeometry(.025,.1,.015),0x6a6a74,0,-.02,.025,.3)
 else if(kind==='flip-flops')add(new T.BoxGeometry(.09,.02,.25),0x2f7a46,0,-.04,.04,.9)
 else add(new T.BoxGeometry(.06,.06,.06),0x777777,0,-.02,.03)
 return g
}
const tmpQ=new T.Quaternion(),tmpQ2=new T.Quaternion(),tmpE=new T.Euler(),tmpV=V(),tmpW=V()
export class Person{
 constructor(k){
  this.root=new T.Group()
  this.q=names.map(()=>new T.Quaternion())
  this.setVariant(k)
 }
 // Swap body, clothing and proportions in place (a new ticket in the same seat).
 setVariant(k){
  if(k===this.variant)return
  const v=info.variants[k],props=this.props
  if(this.mesh)this.root.remove(this.mesh)
  if(this.bones)this.root.remove(this.bones[0])
  this.variant=k;this.info=v
  this.bones=names.map(()=>new T.Bone())
  this.rest=v.heads.map(h=>V(...h))
  this.bones.forEach((b,i)=>{
   b.name=names[i]
   const p=parents[i]
   b.position.copy(this.rest[i]).sub(p<0?V():this.rest[p])
   ;(p<0?this.root:this.bones[p]).add(b)
  })
  const tip=n=>V(...v.tips[n])
  // Rest directions of each limb segment, in character space.
  this.dir={};this.len={}
  for(const s of ['L','R']){
   for(const [a,b] of [['upperarm','forearm'],['forearm','hand'],['thigh','shin'],['shin','foot']]){
    this.dir[a+'.'+s]=this.at(b+'.'+s).sub(this.at(a+'.'+s)).normalize()
    this.len[a+'.'+s]=this.at(b+'.'+s).distanceTo(this.at(a+'.'+s))
   }
  }
  this.hand={L:tip('hand.L').sub(this.at('hand.L')),R:tip('hand.R').sub(this.at('hand.R'))}
  this.height=v.hi[1]
  this.hipHeight=v.heads[0][1]
  // MakeHuman's rest stance is wide. Bring the feet in under the hips.
  const th=this.at('thigh.L'),ft=this.at('foot.L')
  this.stance=-Math.atan2(ft.x-th.x-.03,th.y-ft.y)
  this.mesh=new T.SkinnedMesh(variantGeometry(k),variantMaterial(k))
  this.mesh.castShadow=this.mesh.receiveShadow=true
  this.root.add(this.mesh)
  const rootPos=this.root.position.clone(),rootQ=this.root.quaternion.clone(),parent=this.root.parent
  parent?.remove(this.root)
  this.root.position.set(0,0,0);this.root.quaternion.identity()
  this.root.updateMatrixWorld(true)
  this.mesh.bind(new T.Skeleton(this.bones))
  this.root.position.copy(rootPos);this.root.quaternion.copy(rootQ);parent?.add(this.root)
  // Skinned bounds are computed from the posed vertices on demand. Use a fixed,
  // generous sphere instead: cheap for culling and never clips a pose.
  this.mesh.boundingSphere=new T.Sphere(V(0,this.hipHeight,.1),this.height*.75)
  this.props=null
  if(props)this.hold(props.kind)
 }
 // A small object in the right hand: a phone, bottle, hat or bag.
 hold(kind){
  if(this.props?.kind===kind)return
  if(this.props){this.props.obj.removeFromParent();this.props=null}
  if(!kind)return
  const obj=prop(kind),hand=this.bone('hand.R'),tip=this.hand.R
  obj.position.copy(tip).multiplyScalar(.62)
  hand.add(obj)
  this.props={kind,obj}
 }
 at(name){return this.rest[index[name]].clone()}
 bone(name){return this.bones[index[name]]}
 // Character-space position of a bone's head under the current pose.
 joint(name,out=V()){
  this.root.updateMatrixWorld(true)
  const b=this.bone(name)
  out.setFromMatrixPosition(b.matrixWorld)
  return this.root.worldToLocal(out)
 }
 // Set one bone's character-space rotation, converting to the parent's frame.
 world(i,q){
  const p=parents[i]
  this.q[i].copy(q)
  this.bones[i].quaternion.copy(p<0?q:tmpQ.copy(this.q[p]).invert().multiply(q))
 }
 local(i,x=0,y=0,z=0,order='YXZ'){
  const p=parents[i]
  this.bones[i].quaternion.setFromEuler(tmpE.set(x,y,z,order))
  this.q[i].copy(p<0?this.bones[i].quaternion:tmpQ.copy(this.q[p]).multiply(this.bones[i].quaternion))
 }
 // Point a limb segment along dir (character space), keeping the bend plane facing pole.
 aim(name,dir,pole){
  const i=index[name],rest=this.dir[name]
  tmpQ2.setFromUnitVectors(rest,tmpW.copy(dir).normalize())
  if(pole){
   // Twist about the new direction so the rest "forward" maps toward the pole.
   const fwd=V(0,0,1).applyQuaternion(tmpQ2),d=tmpW
   const a=fwd.clone().addScaledVector(d,-fwd.dot(d)).normalize(),b=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
   if(a.lengthSq()>1e-6&&b.lengthSq()>1e-6){
    const ang=Math.atan2(a.clone().cross(b).dot(d),a.dot(b))
    tmpQ2.premultiply(tmpQ.setFromAxisAngle(d,ang))
   }
  }
  this.world(i,tmpQ2)
 }
 // Two-bone IK from the upper joint (already placed) to target, bending toward pole.
 reach(upper,lower,target,pole){
  this.root.updateMatrixWorld(true)
  const s=this.joint(upper,V()),a=this.len[upper],b=this.len[lower]
  const d=target.clone().sub(s),dist=Math.min(Math.max(d.length(),Math.abs(a-b)+1e-3),a+b-1e-4)
  d.normalize()
  const x=(a*a-b*b+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,a*a-x*x))
  const up=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
  const elbow=s.clone().addScaledVector(d,x).addScaledVector(up,h)
  const end=s.clone().addScaledVector(d,dist)
  this.aim(upper,elbow.clone().sub(s),up)
  this.aim(lower,end.clone().sub(elbow),up)
  return end
 }
 // Full pose. Angles in radians; targets in character space (feet on y=0, facing +Z).
 pose(p){
  const hips=p.hips||this.rest[0]
  this.bones[0].position.copy(hips)
  this.local(0,p.pitch||0,p.yaw||0,p.roll||0)
  const lean=p.lean||0,twist=p.twist||0
  this.local(index.spine,lean*.45,twist*.4,(p.sway||0)*.5)
  this.local(index.chest,lean*.4+(p.chest||0),twist*.4,(p.sway||0)*.5)
  this.local(index.neck,(p.neck||0)-lean*.35,(p.look||0)*.4,0)
  this.local(index.head,(p.nod||0)-lean*.25,(p.look||0)*.6,p.tilt||0)
  for(const s of ['L','R']){
   const side=s==='L'?1:-1
   this.local(index['shoulder.'+s],0,0,side*(p.shrug||0))
   const leg=p.legs?.[s]
   if(leg?.foot){
    this.reach('thigh.'+s,'shin.'+s,leg.foot,leg.knee||V(0,0,1))
    this.local(index['foot.'+s],leg.toe||0,0,0)
   }else{
    const l=leg||{}
    this.local(index['thigh.'+s],l.thigh||0,0,side*(l.spread||0))
    this.local(index['shin.'+s],l.knee||0,0,0)
    this.local(index['foot.'+s],l.ankle||0,0,0)
   }
   const arm=p.arms?.[s]
   if(arm?.hand){
    this.reach('upperarm.'+s,'forearm.'+s,arm.hand,arm.elbow||V(side*.6,-.3,-1))
    this.local(index['hand.'+s],arm.wrist||0,0,side*(arm.roll||0))
   }else{
    // Relaxed: hang the arm at the side from the shoulder.
    const sh=this.joint('upperarm.'+s,V()),a=arm||{}
    const target=sh.clone().add(V(side*(.035+(a.out||0)),-(this.len['upperarm.'+s]+this.len['forearm.'+s])*.96,(a.swing||0)+.03))
    this.reach('upperarm.'+s,'forearm.'+s,target,V(side*.05,0,-1))
    this.local(index['hand.'+s],.1,0,0)
   }
  }
 }
}
// Walking pose at a stride phase (radians) and speed fraction 0..1.
export function walkPose(person,phase,speed=1,extra={}){
 const a=Math.sin(phase)*speed,b=Math.cos(phase)*speed
 const lift=Math.abs(Math.sin(phase))*.025*speed
 const hips=person.rest[0].clone();hips.y+=lift-.015*speed
 person.pose({hips,pitch:.04*speed,yaw:.08*a,lean:.06*speed+(extra.lean||0),look:extra.look||0,nod:extra.nod||0,
  legs:{L:{thigh:-.42*a,knee:.2*speed+.55*Math.max(0,-b)*speed,ankle:.12*a,spread:person.stance},R:{thigh:.42*a,knee:.2*speed+.55*Math.max(0,b)*speed,ankle:-.12*a,spread:person.stance}},
  arms:extra.arms||{L:{swing:.17*a},R:{swing:-.17*a}}})
}
export function standPose(person,t,id=0,extra={}){
 const hips=person.rest[0].clone(),w=Math.sin(t*.7+id)
 hips.x+=.02*w;hips.y-=.004
 person.pose({hips,roll:.025*w,sway:-.03*w,look:extra.look??.25*Math.sin(t*.31+id*2.1),nod:extra.nod??.04*Math.sin(t*.5+id),lean:extra.lean||0,
  legs:{L:{thigh:-.02,knee:.03+.03*Math.max(0,w),spread:person.stance+.02},R:{thigh:.01,knee:.03+.03*Math.max(0,-w),spread:person.stance-.02}},
  arms:extra.arms||{L:{swing:.03,out:.02},R:{swing:-.02,out:.02}}})
}
// Which body a guest gets. Heavier guests use the large builds; a guest who
// doesn't fit the harness always does.
export function lookFor(id,p){
 if(p?.oversize||(p?.kg??0)>=93)return bigVariants[id%bigVariants.length]
 return guestVariants[(id*7+(id>>2))%guestVariants.length]
}
// Crew posing from the simulator's crew fields: walking swing, reach toward a
// seat, bar and belt pulls, the raised ALL CLEAR arm and the two hand signals
// the booth reads through the glass.
export function crewPose(person,p,t){
 const {reach=0,swing=0,stride=0,sideways=0,wave=0,signal=''}=p
 const s=person.height/1.75,side={L:1,R:-1}
 const pitch=.32*reach
 const hips=person.rest[0].clone();hips.y+=-.012*Math.abs(swing)-.06*reach;hips.z-=.08*reach
 const legs={}
 for(const k of ['L','R']){
  const w=side[k]*swing
  legs[k]={thigh:-pitch-.42*stride*w,knee:.04+.4*Math.max(0,-w)*stride+.1*reach,ankle:.05*reach,spread:person.stance+.2*sideways*w*side[k]}
 }
 const arms={}
 const shoulderY=person.rest[3].y
 for(const k of ['L','R']){
  const d=side[k]
  if(reach>.04){
   const hand=V(d*.17*s,shoulderY-.42*s-.18*reach+(p.beltPull||0)*-.08,.28+.32*reach-(p.barPull||0)*.07)
   arms[k]={hand,elbow:V(d*.7,-.4,-.6)}
  }else arms[k]={swing:-.16*side[k]*swing*stride,out:.02}
 }
 if(wave>0){
  const up=V(-.2*s,person.height+.12,.12)
  const from=arms.R.hand||V(-.22*s,shoulderY-.55*s,.05)
  arms.R={hand:from.clone().lerp(up,wave),elbow:V(-.8,-.2,-.2)}
 }
 if(signal==='stop'){
  // Both forearms crossed above the head.
  arms.L={hand:V(-.06*s,person.height+.1,.12),elbow:V(.9,.1,.2)}
  arms.R={hand:V(.06*s,person.height+.12,.13),elbow:V(-.9,.1,.2)}
 }else if(signal==='release'){
  // Arms crossed at the chest, then swept out with the palms down.
  const crossed=(t%2.2)<1.1
  if(crossed){
   arms.L={hand:V(-.11*s,shoulderY-.12*s,.26*s),elbow:V(.7,-.5,.2)}
   arms.R={hand:V(.11*s,shoulderY-.1*s,.24*s),elbow:V(-.7,-.5,.2)}
  }else{
   arms.L={hand:V(.36*s,shoulderY-.32*s,.36*s),elbow:V(.3,-.8,-.4),roll:1.4}
   arms.R={hand:V(-.36*s,shoulderY-.32*s,.36*s),elbow:V(-.3,-.8,-.4),roll:1.4}
  }
 }
 person.pose({hips,pitch,lean:.55*reach,look:p.look??(1-reach)*.18*Math.sin(t*.94),nod:.25*reach+.03*Math.cos(t*1.3),legs,arms})
}
