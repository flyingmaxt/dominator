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
const tmpQ=new T.Quaternion(),tmpQ2=new T.Quaternion(),tmpQ3=new T.Quaternion(),tmpE=new T.Euler(),tmpV=V(),tmpW=V()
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
  this.height=v.hi[1]
  this.hand={L:tip('hand.L').sub(this.at('hand.L')),R:tip('hand.R').sub(this.at('hand.R'))}
  // Rest frame of each hand, for the finger curl and for placing the palm:
  // fingers point along fdir, curl about the knuckle axis toward the palm
  // normal, and a held bar sits just inside the knuckle row.
  this.palm={}
  for(const s of ['L','R']){
   const knuckle=tip('palm.'+s),curl=V(...v.tips['curl.'+s]),fdir=tip('hand.'+s).sub(knuckle).normalize()
   const normal=curl.clone().cross(fdir).normalize()
   this.palm[s]={curl,thumb:V(...v.tips['thumbcurl.'+s]),fdir,normal,pinky:s==='L'?curl.clone():curl.clone().negate(),
    thumbDir:tip('thumbtip.'+s).sub(this.at('thumb.'+s)).normalize(),
    grip:knuckle.clone().addScaledVector(normal,.036*this.height/1.75).addScaledVector(fdir,.012*this.height/1.75).sub(this.at('hand.'+s))}
   // Thumbs-up: the thumb swung out along the hand's thumb-side edge.
   const P=this.palm[s],up=P.pinky.clone().negate().addScaledVector(fdir,.15).normalize()
   P.thumbUp=new T.Quaternion().setFromUnitVectors(P.thumbDir,up)
   // Per finger: its own knuckle axis, and the swing about the palm normal that
   // lays it alongside the middle finger.
   const mid=V(...v.tips['fdir3.'+s])
   const flat=d=>d.clone().addScaledVector(normal,-d.dot(normal)).normalize()
   P.finger=['2','3','4','5'].map(n=>{
    const d=flat(V(...v.tips['fdir'+n+'.'+s])),m=flat(mid)
    return {ax:V(...v.tips['fax'+n+'.'+s]),close:Math.atan2(d.clone().cross(m).dot(normal),d.dot(m))}
   })
  }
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
 // Curl one hand. Each finger bends at its knuckle (f), middle joint (t) and
 // last joint (d), about its own knuckle axis, and with ad>0 swings in beside
 // the middle finger so a closed hand has no gaps. The thumb bends at its base
 // (th), knuckle (tt) and tip (td); up>0 stands it straight up for a thumbs-up.
 // The little finger closes a touch further than the index, as real hands do.
 fingers(s,c){
  const P=this.palm[s],h=this.q[index['hand.'+s]],ad=c.ad??Math.min(1,Math.max(0,c.f/1.3))
  const chain=(names,qs)=>{
   let parent=h
   names.forEach((n,j)=>{
    const i=index[n+'.'+s]
    this.bones[i].quaternion.copy(qs[j])
    this.q[i].copy(parent).multiply(qs[j]);parent=this.q[i]
   })
  }
  const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion()
  for(const [k,f] of ['f2','f3','f4','f5'].entries()){
   const F=P.finger[k],more=1+.06*k*Math.sign(c.f)
   q1.setFromAxisAngle(F.ax,c.f*more).premultiply(tmpQ.setFromAxisAngle(P.normal,F.close*ad))
   q2.setFromAxisAngle(F.ax,(c.t??0)*more)
   q3.setFromAxisAngle(F.ax,(c.d??(c.t??0)*.6)*more)
   chain([f,f+'t',f+'d'],[q1,q2,q3])
  }
  q1.setFromAxisAngle(P.thumb,c.th)
  if(c.up)q1.slerp(P.thumbUp,c.up)
  q2.setFromAxisAngle(P.thumb,(c.tt??0)*(1-(c.up||0)))
  q3.setFromAxisAngle(P.thumb,(c.td??(c.tt??0)*.8)*(1-(c.up||0)))
  chain(['thumb','thumbtip','thumbd'],[q1,q2,q3])
 }
 // Character-space rotation that turns the hand's rest pinky edge and palm
 // normal onto the given directions.
 // The first direction may instead set the fingers (fdir) or the thumb.
 handTurn(s,dir,palm,out=new T.Quaternion(),key='pinky'){
  const P=this.palm[s]
  const basis=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize();return new T.Matrix4().makeBasis(x,y,x.clone().cross(y))}
  const from=basis(P[key],P.normal),to=basis(dir,palm)
  return out.setFromRotationMatrix(to.multiply(from.transpose()))
 }
 // Set the hand's character-space rotation and roll the forearm about its own
 // axis to share the turn, as the radius does, so the wrist never wrings.
 turnHand(s,q){
  const f=index['forearm.'+s],h=index['hand.'+s]
  const rel=tmpQ.copy(this.q[f]).invert().multiply(q)
  const axis=this.dir['forearm.'+s]
  // Swing-twist split of rel about the forearm's rest axis.
  const d=rel.x*axis.x+rel.y*axis.y+rel.z*axis.z
  const twist=tmpQ2.set(axis.x*d,axis.y*d,axis.z*d,rel.w)
  if(twist.lengthSq()<1e-9)twist.identity();else twist.normalize()
  const keep=new T.Quaternion().slerp(twist,.85)
  this.world(f,this.q[f].clone().multiply(keep))
  this.world(h,q)
 }
 // A hanging hand: fingers carry on from the forearm, palm toward the thigh and
 // a little back.
 relaxHand(s,palm){
  const side=s==='L'?1:-1
  const fore=this.dir['forearm.'+s].clone().applyQuaternion(this.q[index['forearm.'+s]])
  const fdir=fore.clone().add(V(-side*.12,0,.1)).normalize()
  const q=this.handTurn(s,fdir,palm||V(-side,0,-.35),tmpQ3,'fdir')
  this.turnHand(s,q)
 }
 // Point a limb segment along dir (character space), keeping the bend plane facing pole.
 // Knees bend forward, so a leg's front faces its pole; elbows point back, so an
 // arm's back faces its pole.
 aim(name,dir,pole){
  const i=index[name],rest=this.dir[name]
  tmpQ2.setFromUnitVectors(rest,tmpW.copy(dir).normalize())
  if(pole){
   // Twist about the new direction so the rest front (or back) maps toward the pole.
   const fwd=V(0,0,name.endsWith('arm.L')||name.endsWith('arm.R')?-1:1).applyQuaternion(tmpQ2),d=tmpW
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
   if(arm?.hand&&arm.palm&&(arm.pinky||arm.fdir||arm.thumbDir)){
    // Hand turned to a set direction. With grip, the target is the centre of
    // the bar inside the curled fingers, not the wrist.
    const key=arm.thumbDir?'thumbDir':arm.fdir?'fdir':'pinky'
    const q=this.handTurn(s,arm[key],arm.palm,tmpQ3,key)
    const wrist=arm.grip?arm.hand.clone().sub(this.palm[s].grip.clone().applyQuaternion(q)):arm.hand
    this.reach('upperarm.'+s,'forearm.'+s,wrist,arm.elbow||V(side*.6,-.3,-1))
    this.turnHand(s,q)
   }else if(arm?.hand){
    this.reach('upperarm.'+s,'forearm.'+s,arm.hand,arm.elbow||V(side*.6,-.3,-1))
    this.relaxHand(s,arm.palm||V(-side*.5,-.85,-.1))
   }else{
    // Relaxed: hang the arm at the side from the shoulder.
    const sh=this.joint('upperarm.'+s,V()),a=arm||{}
    const target=sh.clone().add(V(side*(.035+(a.out||0)),-(this.len['upperarm.'+s]+this.len['forearm.'+s])*.96,(a.swing||0)+.03))
    this.reach('upperarm.'+s,'forearm.'+s,target,V(side*.05,0,-1))
    this.relaxHand(s,a.palm)
   }
   const c=arm?.fingers
   this.fingers(s,typeof c==='string'?hands[c]:c||hands.relaxed)
  }
 }
}
// Finger curls: knuckles, middle joints, thumb base, thumb tip (radians).
export const hands={
 relaxed:{f:.3,t:.38,d:.22,th:.12,tt:.15,td:.12,ad:.2},
 open:{f:-.06,t:0,d:0,th:-.15,tt:0,td:0,ad:0},
 grip:{f:1.15,t:1.3,d:.75,th:.6,tt:.45,td:.35,ad:.8},
 fist:{f:1.6,t:1.95,d:1.2,th:.95,tt:.55,td:.5,ad:1},
 thumbsup:{f:1.6,t:1.95,d:1.2,th:0,tt:0,td:0,ad:1,up:1},
 phone:{f:.85,t:.9,d:.5,th:.4,tt:.2,td:.15,ad:.5},
}
const fingerKeys=['f','t','d','th','tt','td','ad','up']
export function blendHands(a,b,k){
 a=typeof a==='string'?hands[a]:a;b=typeof b==='string'?hands[b]:b
 const val=(h,key)=>h[key]??(key==='d'?(h.t||0)*.6:key==='td'?(h.tt||0)*.8:key==='ad'?Math.min(1,Math.max(0,(h.f||0)/1.3)):0)
 return Object.fromEntries(fingerKeys.map(key=>[key,val(a,key)+(val(b,key)-val(a,key))*k]))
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
// seat, bar and belt pulls, holding the ENABLE button, and the Dorney hand
// signals the booth reads through the glass (the crew faces the booth for these):
//  lock     a closed fist held up
//  clear    thumbs up
//  release  a raised fist opening and closing
//  stop     both arms crossed overhead
export function crewPose(person,p,t){
 const {reach=0,swing=0,stride=0,sideways=0,wave=0,signal='',signalT=1}=p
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
   const pulling=Math.max(p.barPull||0,p.beltPull||0)
   arms[k]={hand,elbow:V(d*.7,-.4,-.6),fingers:blendHands('relaxed','grip',Math.min(1,reach*1.5+pulling))}
  }else arms[k]={swing:-.16*side[k]*swing*stride,out:.02}
 }
 // The ENABLE button on the platform pedestal.
 if(wave>0){
  const press=V(-.12*s,shoulderY-.36*s,.4*s),from=V(-.2*s,shoulderY-.6*s,.05)
  arms.R={hand:from.lerp(press,Math.min(1,wave*1.6)),elbow:V(-.6,-.6,-.3),fingers:blendHands('relaxed',{f:1.5,t:1.7,th:.9,tt:.6},Math.min(1,wave*1.6))}
 }
 // Raise the signalling hand over the first half second.
 const k=smooth(signalT/.45),hang=V(-.2*s,shoulderY-.58*s,.06)
 if(signal==='lock'||signal==='release'){
  // Fist held up beside the head, palm toward the booth. For RELEASE it opens
  // and closes, about once a second.
  const up=V(-.3*s,shoulderY+.3*s,.1*s)
  const open=signal==='release'?.5-.5*Math.cos(Math.max(0,signalT-.45)*Math.PI*2.2):0
  arms.R={hand:hang.lerp(up,k),fdir:V(0,1,0),palm:V(0,0,1),elbow:V(-.9,-.35,-.1),fingers:blendHands('fist','open',open)}
 }else if(signal==='clear'){
  // Thumbs up with the arm straight up overhead, so the booth sees it over
  // the fences and the car.
  const up=V(-.24*s,shoulderY+.62*s,.04*s)
  arms.R={hand:hang.lerp(up,k),pinky:V(0,-1,0),palm:V(.6,0,-.8),elbow:V(-1,0,-.1),fingers:"thumbsup"}
 }else if(signal==='stop'){
  // Both forearms crossed above the head.
  arms.L={hand:V(-.06*s,shoulderY+.3*s,.12).lerp(V(-.06*s,person.height+.1,.12),k),elbow:V(.9,.1,.2),fingers:'open'}
  arms.R={hand:V(.06*s,shoulderY+.3*s,.13).lerp(V(.06*s,person.height+.12,.13),k),elbow:V(-.9,.1,.2),fingers:'open'}
 }
 // Holding the maintained ENABLE button with the hand nearer the panel. If
 // that is the right hand, the signal moves to the left.
 if(p.pressAt){
  const k=p.pressAt.x>=0?'L':'R',d=side[k]
  if(k==='R'&&signal&&signal!=='stop'){
   const flip=a=>{const o={...a};for(const key of ['hand','elbow','palm','pinky','fdir','thumbDir'])if(a[key])o[key]=a[key].clone().setX(-a[key].x);return o}
   arms.L=flip(arms.R)
  }
  if(signal!=='stop'){
   const shoulder=V(d*.18*s,shoulderY,0),at=p.pressAt.clone()
   const wrist=at.addScaledVector(shoulder.sub(at).normalize(),.085)
   arms[k]={hand:wrist,elbow:V(d*.7,-.7,-.2),fingers:blendHands('relaxed','fist',.7)}
  }
 }
 person.pose({hips,pitch,lean:.55*reach,look:p.look??(signal?0:(1-reach)*.18*Math.sin(t*.94)),nod:.25*reach+.03*Math.cos(t*1.3),legs,arms})
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
