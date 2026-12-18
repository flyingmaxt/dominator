// Exercise the actual skinned rig and seat targets without creating a WebGL context.
import assert from 'node:assert/strict'
import {Texture,TextureLoader,Vector3} from 'three'
import {Person,crewPose,lookFor,variants} from './engine/people.js'
import {poseRider} from './rides/dominator/rider-pose.js'
import {smooth} from './rides/dominator/sim.js'

TextureLoader.prototype.load=()=>new Texture()
const V=(...v)=>new Vector3(...v)
function sample(f,last){
 const now=f.mesh.skeleton.bones.map(b=>b.quaternion.clone())
 for(const [i,q] of now.entries()){
  assert.ok(Math.abs(q.lengthSq()-1)<.001)
  if(last)assert.ok(q.angleTo(last[i])<.42,'abrupt rotation of '+f.mesh.skeleton.bones[i].name+' on '+f.variant)
 }
 return now
}
for(const [i,v] of variants.entries()){
 const f=new Person(i)
 const {skinIndex,skinWeight}=f.mesh.geometry.attributes
 for(let j=0;j<skinWeight.count;j++){
  const weights=skinWeight.array.subarray(j*4,j*4+4)
  assert.ok(Math.abs(weights[0]+weights[1]+weights[2]+weights[3]-255)<=2)
  assert.ok(skinIndex.getW(j)<f.mesh.skeleton.bones.length)
 }
 if(v.role==='crew'){
  for(const signal of ['clear','lock','release','stop']){
   let last
   f.transition=null
   for(let frame=0;frame<=132;frame++){
    const t=frame/120
    crewPose(f,{signal,signalT:t},t)
    last=sample(f,last)
   }
   if(signal==='clear'){
    assert.ok(f.joint('hand.R').y>f.height+.1)
    assert.ok(f.joint('thumbd.R').y>f.joint('thumb.R').y+.035)
   }
   if(signal==='stop')assert.ok(f.joint('hand.R').x>f.joint('hand.L').x)
  }
  for(const side of [1,-1]){
   const at=V(side*.24,1.07,.29)
   crewPose(f,{pressAt:at,signal:'clear',signalT:1},4+side)
   assert.ok(f.joint(side>0?'hand.R':'hand.L').y>f.height+.1)
   assert.ok(f.joint(side>0?'hand.L':'hand.R').distanceTo(at)<.12)
  }
  const arm=new Person(i)
  arm.armOnly()
  for(const [bar,vertical] of [[true,true],[true,false],[false,false]])for(const distance of [.42,1,1.6]){
   arm.inspectArm(V(-.26,-.25,-distance),vertical,1,bar)
   assert.ok(arm.gripPoint('R').length()<1e-5)
   assert.ok(arm.mesh.geometry.index.count>0)
  }
  continue
 }
 if(v.role!=='guest')continue
 const p={oversize:v.big},ticket=Array.from({length:60},(_,j)=>j).find(j=>lookFor(j,p)===i)
 assert.notEqual(ticket,undefined)
 let last
 for(let frame=0;frame<=400;frame++){
  const t=frame/120
  const slot={reach:smooth(t/.38)*(1-smooth((t-1.45)/.45)),thread:smooth((t-1.46)/.44)*(1-smooth((t-2.73)/.46)),
   bar:smooth((t-.34)/1.08),belt:smooth((t-1.98)/.75)}
  poseRider(f,{walk:0,slot,bar:slot.bar,t,ticket,p,lean:slot.thread*.3+slot.reach*.06})
  last=sample(f,last)
 }
 // Check the actual palm centres against both handle axes, including a tug.
 for(const turn of [0,-.041,-.067]){
  poseRider(f,{walk:0,slot:{bar:1},turn,t:4,ticket,p,lean:.02})
  f.root.updateMatrixWorld(true)
  for(const [side,d] of [['L',1],['R',-1]]){
   assert.ok(Math.abs(f.joint('forearm.'+side).x)<.345,'elbow in adjacent seat '+i)
   const handle=V(.208*d,-.339,.524).applyAxisAngle(V(1,0,0),turn).add(V(0,1.69,.105))
   assert.ok(f.gripPoint(side).add(f.root.position).distanceTo(handle)<.002,'handle contact '+i+' '+side)
   const axis=V(0,-.21,.068).normalize().applyAxisAngle(V(1,0,0),turn)
   const geo=f.mesh.geometry.attributes
   for(let j=0;j<geo.position.count;j++){
    const bone=f.mesh.skeleton.bones[geo.skinIndex.getX(j)]
    if(!bone.name.startsWith('thumb')||!bone.name.endsWith(side))continue
    const thumb=f.mesh.applyBoneTransform(j,V().fromBufferAttribute(geo.position,j)).add(f.root.position)
    assert.ok(thumb.sub(handle).cross(axis).length()>.018,'thumb inside handle '+i)
   }
  }
 }
}
console.log('All character variants passed skin weights, signal motion and rider grip checks.')
