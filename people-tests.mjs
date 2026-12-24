// Exercise the actual skinned rig and seat targets without creating a WebGL context.
import assert from 'node:assert/strict'
import {Texture,TextureLoader,Vector3,Matrix4,Group,Raycaster} from 'three'
import {Person,crewPose,lookFor,variants} from './engine/people.js'
import {seatKit,harness,tongue} from './rides/dominator/seat.js'
import {poseRider} from './engine/rider-pose.js'
import {smooth} from './rides/dominator/sim.js'

TextureLoader.prototype.load=()=>new Texture()
const V=(...v)=>new Vector3(...v)
let worst=0,loose=0,sunk=0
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
  // Leaning to a seat, pulling the belt or standing: shoes on the floor.
  for(const p of [{reach:1,seat:2},{reach:1,seat:2,beltPull:1,barPull:1},{reach:.6,seat:0},{seat:-1}]){
   const g=new Person(i),y=side=>{const q=new Vector3();g.mesh.skeleton.bones.find(b=>b.name==='foot.'+side).getWorldPosition(q);return q.y}
   crewPose(g,p,3);crewPose(g,p,4);g.root.updateMatrixWorld(true)
   for(const side of ['L','R'])assert.ok(Math.abs(y(side)-g.at('foot.'+side).y)<.012,'shoe off the floor: '+(y(side)-g.at('foot.'+side).y).toFixed(3))
  }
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
 for(const profile of [undefined,harness]){
  let last
  for(let frame=0;frame<=400;frame++){
   const t=frame/120
   const slot={reach:smooth(t/.38)*(1-smooth((t-1.45)/.45)),thread:smooth((t-1.46)/.44)*(1-smooth((t-2.73)/.46)),
    bar:smooth((t-.34)/1.08),belt:smooth((t-1.98)/.75)}
   poseRider(f,{harness:profile,walk:0,slot,bar:slot.bar,t,ticket,p,lean:slot.thread*.3+slot.reach*.06})
   last=sample(f,last)
  }
  // Check the actual palm centres against both handle axes, including a tug.
  for(const turn of [0,-.041,-.067]){
   poseRider(f,{harness:profile,walk:0,slot:{bar:1},turn,t:4,ticket,p,lean:.02})
   f.root.updateMatrixWorld(true)
   for(const [side,d] of [['L',1],['R',-1]]){
    assert.ok(Math.abs(f.joint('forearm.'+side).x)<.345,'elbow in adjacent seat '+i)
    const handle=(profile?V(.197*d,-.415,.49):V(.208*d,-.339,.524)).applyAxisAngle(V(1,0,0),turn).add(V(0,1.69,.105))
    assert.ok(f.gripPoint(side).add(f.root.position).distanceTo(handle)<.002,'handle contact '+i+' '+side)
    // Skin meets the bar and does not go into it: no part of the hand is
    // deeper than flesh gives, and every fingertip and the thumb lie on it.
    const axis=(profile?V(0,-.995,.1):V(0,-.21,.068)).normalize().applyAxisAngle(V(1,0,0),turn),r=(profile?.bar??{r:.02}).r
    const geo=f.mesh.geometry.attributes,deep={}
    for(let j=0;j<geo.position.count;j++){
     let bone=null,most=0;for(let c=0;c<4;c++)if(geo.skinWeight.getComponent(j,c)>most){most=geo.skinWeight.getComponent(j,c);bone=f.mesh.skeleton.bones[geo.skinIndex.getComponent(j,c)].name}
     if(!bone.endsWith('.'+side)||!/^(hand|thumb|f\d)/.test(bone))continue
     const skin=f.mesh.applyBoneTransform(j,V().fromBufferAttribute(geo.position,j)).add(f.root.position)
     deep[bone]=Math.max(deep[bone]??-1,r-skin.sub(handle).cross(axis).length())
    }
    for(const [b,d] of Object.entries(deep)){worst=Math.max(worst,d);assert.ok(d<(b.startsWith('hand')?.009:.0065),b+' '+(d*1000).toFixed(1)+' mm inside the handle, body '+i)}
    for(const b of ['f2d','f3d','f4d','f5d','thumbd']){const d=-deep[b+'.'+side];loose=Math.max(loose,d);assert.ok(d<.02,b+' hangs '+(d*1000).toFixed(1)+' mm off the handle, body '+i)}
   }
  }
 }
 // A hand at rest lies on the thigh, not in it, and touches it.
 for(const t of [9,20])poseRider(f,{harness,walk:0,slot:{bar:1},hands:{L:'lap',R:'lap'},turn:0,t,ticket,p,lean:.02})
 f.root.updateMatrixWorld(true)
 {
  const {position:P,normal:N,skinIndex:I}=f.mesh.geometry.attributes,B=f.mesh.skeleton.bones,thigh=[],hand=[],m=new Matrix4(),d=V()
  for(let j=0;j<P.count;j++){
   const bone=B[I.getX(j)].name,on=/^(thigh|shin)\.L/.test(bone)
   if(!on&&!/^(hand|thumb|thumbtip|thumbd|f\d[td]?)\.L$/.test(bone))continue
   const v=f.mesh.applyBoneTransform(j,V().fromBufferAttribute(P,j))
   if(on)thigh.push([v,V().fromBufferAttribute(N,j).transformDirection(m.multiplyMatrices(B[I.getX(j)].matrixWorld,f.mesh.skeleton.boneInverses[I.getX(j)]))]);else hand.push(v)
  }
  let least=1
  // The side that faces up; the inside of a wide hem is no thigh.
  for(let q=thigh.length;q--;)if(thigh[q][1].y<.2)thigh.splice(q,1)
  for(const v of hand){let near=null,most=.0036;for(const q of thigh){const e=q[0].distanceToSquared(v);if(e<most){most=e;near=q}}if(near)least=Math.min(least,d.copy(v).sub(near[0]).dot(near[1]))}
  sunk=Math.max(sunk,-least);assert.ok(least>-(p.oversize?.024:.018)&&least<.012,'hand '+(least*1000).toFixed(0)+' mm off the thigh, body '+i)
 }
}
console.log('Hands on thighs: deepest '+(sunk*1000).toFixed(1)+' mm')
console.log('Hands on bars: deepest '+(worst*1000).toFixed(1)+' mm, loosest fingertip '+(loose*1000).toFixed(1)+' mm off')
console.log('All character variants passed skin weights, signal motion and rider grip checks.')

// Check the actual meshes at the palm targets, including the hinge swing.
// This catches visually detached grips even if the IK target never changes.
{
 const seat=new Group(),arm=new Group(),clip=new Group()
 seatKit()(seat,arm,clip)
 arm.position.set(0,1.69,.105);seat.add(arm)
 for(const g of [seat,arm,clip])for(const m of g.children)if(m.isMesh){
  for(const {array} of Object.values(m.geometry.attributes))assert.ok(array.every(Number.isFinite))
 }
 for(const angle of [0,-.046,-.65,-1.34]){
  arm.rotation.x=angle;arm.updateMatrixWorld(true)
  for(const side of [-1,1]){
   for(const distance of [-.05,0,.05]){
    const centre=arm.localToWorld(V(side*.197,-.415-.995*distance,.49+.1*distance))
    const ray=new Raycaster(centre.clone().add(V(.08,0,0)),V(-1,0,0))
    const hit=ray.intersectObjects(arm.children)[0]
    assert.ok(hit&&Math.abs(hit.distance-.061)<.001,'hand misses metal grip')
   }
  }
 }
 const end=tongue(1).add(V(0,.763,.659))
 const tip=end.clone().add(V(0,.057,.021))
 arm.rotation.x=0;arm.updateMatrixWorld(true)
 const latch=new Raycaster(tip.clone().add(V(0,0,.1)),V(0,0,-1)).intersectObjects(arm.children)[0]
 assert.ok(latch&&latch.distance<.1,'tongue fails to enter receiver')
 assert.ok(tongue(0).y<0&&tongue(.5).z>tongue(1).z)
 console.log('Seat fixtures, moving grip surfaces and belt receiver passed.')
}

// Exercise the same near/far switch used by the moving tower.
{
 const {wardrobe,dress}=await import('./engine/appearance.js')
 const car=new Group(),camera={position:V(11,2,0)},outfit=wardrobe(camera,{level:0})
 car.position.x=11;car.rotation.y=1.4
 for(const [i,v] of variants.entries()){
  const f=new Person(i),guest=v.role==='guest'?{id:i,oversize:v.big}:null
  car.add(f.root)
  const crowd=f.mesh.geometry
  dress(f);for(const map of [f.mesh.material.map,f.mesh.material.normalMap])map.image={}
  const near=f.mesh.geometry
  car.position.y=40;outfit(f,guest,1)
  assert(f.mesh.geometry===crowd,'far body '+i)
  car.position.y=0;outfit(f,guest,1,3)
  assert(f.mesh.geometry===near,'near body '+i)
  assert(f.mesh.morphTargetInfluences.every(Number.isFinite))
  if(guest)for(const profile of [harness]){
   poseRider(f,{p:guest,ticket:i,harness:profile,walk:0,bar:1,turn:0,t:2,lean:0})
   f.root.updateMatrixWorld(true)
   for(const [side,d] of [['L',1],['R',-1]]){
    const target=profile.gripCentre(d).add(V(0,1.69,.105))
    assert(f.gripPoint(side).add(f.root.position).distanceTo(target)<.002,'close model grip '+i+' '+side)
   }
  }
  car.remove(f.root)
 }
}
console.log('Detailed rider grips and car distance passed.')

// Iron Menace's seats: every size of guest sits on the pan with their legs
// over its lip, and the vest hangs from the same place on the seat whoever
// is under it and wherever the restraint is.
{
 const {fitOf,bibAt,closedOn}=await import('./rides/iron-menace/fit.js'),{bibMesh,bibPoint,bibWide,hinge,pan,KNOTS,vestOpen}=await import('./rides/iron-menace/train.js')
 const P=bibMesh.attributes.position;let len=0;for(let i=0;i<P.count;i++)len=Math.max(len,P.getZ(i))
 const top=[];for(let i=0;i<P.count;i++)if(P.getZ(i)>len-1e-4)top.push([P.getX(i),P.getY(i),P.getZ(i)])
 assert(top.length>3)
 // Where the ends of the vest are on the seat.
 const ends=(fit,turn)=>{const b=bibAt(fit,turn),c=Math.cos(turn),s=Math.sin(turn);assert.equal(b.knots.length,2*KNOTS);assert([...b.knots].every(Number.isFinite))
  return top.map(q=>{const [x,y,z]=bibPoint(q,b.knots,u=>bibWide(u,b.wide));return [x,hinge.y+y*c-z*s,hinge.z+z*c+y*s]})}
 const f=new Person(0),still=ends(null,0);let worst=0,least=9,most=-9
 const fits=[null]
 for(const [i,v] of variants.entries())if(v.role==='guest')for(const tall of [1.22,1.4,1.6,1.8,1.98]){
  f.setVariant(i);const k=tall/f.height,size={variant:i,scale:[k,k,k]},p={id:i}
  const fit=fitOf(f,size,harness=>poseRider(f,{p,ticket:-1,size,t:1,bar:1,turn:0,harness,hands:{L:'lap',R:'lap'},walk:0,g:1,look:0,floorOffset:0,standTravel:0,lean:0,moving:false,phase:0}))
  const {hip,knee}=fit.legs
  assert(hip[0]>pan.top&&knee[0]>pan.top-.02,'legs above the seat, body '+i+' '+tall)
  assert(knee[1]>pan.lip.z-.1,'knees at the lip, body '+i+' '+tall+' '+knee[1].toFixed(2))
  least=Math.min(least,fit.turn);most=Math.max(most,fit.turn);fits.push(fit)
 }
 for(const fit of fits)for(const turn of [-vestOpen,-1.2,-.7,-.3,fit?.turn??0])for(const [j,q] of ends(fit,turn).entries())worst=Math.max(worst,Math.hypot(...q.map((v,c)=>v-still[j][c])))
 assert(worst<.002,'the top of the vest moved '+(worst*1000).toFixed(1)+' mm')
 assert(most-least>.1,'the restraint comes down on each body')
 console.log('Iron Menace seat fit, '+(fits.length-1)+' bodies: vest top fixed within '+(worst*1000).toFixed(2)+' mm, lap piece '+least.toFixed(2)+' to '+most.toFixed(2)+' rad passed.')
}

// Jersey Devil Coaster's saddles: nobody's legs, hips or back go through the
// seat, small riders included, shoes stand on the plates or the floor pan, and
// getting on ends exactly in the seat. Hair is left out.
{
 const {fitOf}=await import('./rides/jerseydevil/fit.js'),S=await import('./rides/jerseydevil/seat.js'),{solids,plate,floor}=await import('./rides/jerseydevil/seatroom.js'),{climbPose}=await import('./rides/jerseydevil/climb.js')
 const photo=S.own.clone().invert().multiply(S.seatMatrix()),f=new Person(0),v=V(),limit={foot:.025,shin:.032,thigh:.052,hips:.04,chest:.04,arm:.02};let bodies=0,climbs=0
 const joint=(f,n)=>{f.root.updateMatrixWorld(true);return f.mesh.skeleton.bones.find(b=>b.name===n).getWorldPosition(V())}
 const part=n=>/^(hips|spine)$/.test(n)?'hips':/^(chest|shoulder)/.test(n)?'chest':/^thigh/.test(n)?'thigh':/^shin/.test(n)?'shin':/^(foot|toe)/.test(n)?'foot':/^(upperarm|forearm)/.test(n)?'arm':null
 for(const [i,q] of variants.entries())if(q.role==='guest')for(const tall of i%2?[1.22,1.5,1.75]:[1.4,1.6,2]){
  f.setVariant(i);const k=tall/f.height;if(k<.78||k>1.2)continue
  bodies++;const size={variant:i,scale:[k,k,k]},p={id:i},pose=(harness,turn=0,hand='lap')=>poseRider(f,{p,ticket:-1,size,t:1,bar:1,turn,harness,hands:{L:hand,R:hand},walk:0,g:1,look:0,floorOffset:0,standTravel:0,lean:0,moving:false,phase:0})
  const fit=fitOf(f,size,pose);f.transition=null;f.setVariant(i);f.root.scale.set(k,k,k);pose(fit.harness,fit.turn);f.root.updateMatrixWorld(true)
  const {position:P,skinIndex:I}=f.mesh.geometry.attributes,B=f.mesh.skeleton.bones,o=f.root.position,low={};let deepest=9
  for(let n=0;n<P.count;n+=2){
   const b=part(B[I.getX(n)].name);if(!b)continue
   f.mesh.applyBoneTransform(n,v.fromBufferAttribute(P,n));v.multiplyScalar(k).add(o).applyMatrix4(photo)
   for(const s in solids){const d=solids[s](v.x,v.y,Math.abs(v.z));assert(d<limit[b],`body ${i} at ${tall} m: ${b} ${(d*1e3).toFixed(0)} mm into ${s}`)}
   if(b==='foot')deepest=Math.min(deepest,v.y)
  }
  assert(deepest>plate-.05&&deepest<floor+.06,`body ${i} at ${tall} m: shoes at ${deepest.toFixed(3)}`)
  if(i%5===0){
   const hips=()=>joint(f,'thigh.L')
   const seat=hips();for(const side of [1,-1]){f.transition=null;climbPose(f,{harness:fit.harness,size,u:1,side,turn:-.67,t:2,id:i});climbs++;assert(hips().distanceTo(seat)<.06,`body ${i}: gets into the seat, ${hips().distanceTo(seat)}`)}
   f.root.rotation.set(0,0,0)
  }
 }
 // A thumb up while walking to the panel: the feet take steps, one after the other.
 const g=new Person(variants.findIndex(v=>v.role!=='guest'));let up={L:0,R:0},both=0
 for(let n=0;n<60;n++){crewPose(g,{signal:'clear',signalT:2,seat:-1,gait:{d:.05,v:1.5}},4+n/30);const h={L:joint(g,'foot.L').y,R:joint(g,'foot.R').y},rest=g.rest[11].y;for(const s of ['L','R'])up[s]=Math.max(up[s],h[s]-rest);if(Math.min(h.L,h.R)-rest>.06)both++}
 assert(up.L>.03&&up.R>.03&&both<6,'steps: '+[up.L,up.R,both])
 assert(bodies>45&&climbs>6);console.log('Jersey Devil seat fit, '+bodies+' bodies: clear of the car, shoes on the plates, '+climbs+' ways in, and the crew walks on its feet.')
}
