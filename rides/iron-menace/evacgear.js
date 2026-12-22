// What an evacuation needs, in 3D: the two battery packs on their chargers,
// their cable and the sockets on the cars, the strap round the rear car, the
// board in front of the front row, maintenance's padlock and tag, and the
// pack in the player's own hands. Their looks are invented (evac.js).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P,CARS} from './track.js'
import {chargers,releaseHold} from './evac.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// The socket in the slanted end of a car's beam, either side, in the car's
// own axes; its cover faces out and forward.
export const socketAt=side=>V(.15,.7,side*1.995)
export function sockets(M){
 const box=M(0x4b5054,.45,.5,null),lid=M(0xd8a012,.45,.2,null),out=[]
 for(const side of [-1,1]){
  const g=new T.Group();g.position.copy(socketAt(side));g.rotation.y=side>0?.6:pi-.6
  const add=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);g.add(o);return o}
  add(new RoundedBoxGeometry(.12,.1,.05,2,.008),box,0,0,.018)
  add(new RoundedBoxGeometry(.075,.075,.014,2,.005),lid,0,.004,.05).rotation.x=-.12
  add(new T.CylinderGeometry(.008,.008,.08,10).rotateZ(pi/2),box,0,.045,.05)
  out.push(g)
 }
 return out
}
// size of the pack: wide, high, deep.
const size={w:.34,h:.25,d:.15}
export function makeEvacGear({world,M,cam,canvasTex,crest,transfer}){
 const yellow=new T.MeshPhysicalMaterial({color:0xf2b90c,roughness:.42,clearcoat:.25,clearcoatRoughness:.4}),dark=M(0x1b1d1f,.6,.1,null),steel=M(0xb4b9bd,.35,.8,null),grey=M(0x63696e,.55,.35,null)
 const cordM=M(0x141516,.7,.02,null),webM=M(0xe25a12,.75,.02,null),redM=new T.MeshStandardMaterial({color:0xc4161c,roughness:.35,metalness:.15})
 const face=canvasTex(340,250,(c,w,h)=>{
  c.fillStyle='#24272a';c.fillRect(0,0,w,h);c.strokeStyle='#4b5054';c.lineWidth=4;c.strokeRect(5,5,w-10,h-10)
  c.fillStyle='#f0f2f0';c.textAlign='center';c.font='bold 25px Arial';c.fillText('RESTRAINT RELEASE',w/2,40);c.font='bold 17px Arial';c.fillText('BATTERY PACK · EVACUATION ONLY',w/2,64)
  c.font='bold 18px Arial';c.fillText('HOLD TO RELEASE',118,222);c.fillText('CHARGE',262,222)
 })
 function pack(){
  const g=new T.Group(),add=(q,m,x,y,z,shadow=true)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o}
  add(new RoundedBoxGeometry(size.w,size.h,size.d,3,.022),yellow,0,0,0)
  for(const x of [-1,1])for(const y of [-1,1])add(new RoundedBoxGeometry(.05,.05,size.d+.012,2,.014),dark,x*(size.w/2-.02),y*(size.h/2-.02),0)
  add(new T.PlaneGeometry(size.w-.085,size.h-.085),new T.MeshStandardMaterial({map:face,roughness:.6}),0,-.002,size.d/2+.001,false)
  // The handle over the top.
  for(const x of [-.085,.085])add(new T.CylinderGeometry(.009,.009,.05,10),dark,x,size.h/2+.022,0)
  add(new T.CylinderGeometry(.013,.013,.2,14).rotateZ(pi/2),dark,0,size.h/2+.05,0)
  add(new T.CylinderGeometry(.034,.036,.012,28).rotateX(pi/2),steel,-.045,-.002,size.d/2+.006)
  const lens=new T.MeshStandardMaterial({color:0x1c7a45,emissive:0x27ff7a,emissiveIntensity:0,roughness:.35})
  const knob=add(new T.CylinderGeometry(.026,.027,.022,28).rotateX(pi/2),lens,-.045,-.002,size.d/2+.02)
  const bars=[0,1,2,3].map(i=>add(new T.BoxGeometry(.012,.05,.004),new T.MeshStandardMaterial({color:0x123a20,emissive:0x34e070,emissiveIntensity:1}),.052+i*.018,-.004,size.d/2+.003,false))
  // The lead's strain relief at the side.
  add(new T.CylinderGeometry(.017,.017,.04,12).rotateZ(pi/2),dark,size.w/2+.015,-.07,0)
  g.userData={lens,knob,bars};return g
 }
 // The plug on the end of the lead.
 const plug=()=>{const g=new T.Group();for(const [r,l,x,m] of [[.022,.06,0,dark],[.027,.018,-.034,yellow],[.014,.02,.038,dark]]){const o=new T.Mesh(new T.CylinderGeometry(r,r,l,16).rotateZ(pi/2),m);o.position.x=x;o.castShadow=true;g.add(o)}return g}
 // ---- The two chargers: a steel shelf on the wall with a lit front.
 const homes=Object.values(chargers).map(c=>{
  const g=new T.Group();g.position.set(c.at.x,c.at.y,c.at.z);g.rotation.y=c.side?pi:-pi/2;world.add(g)
  const add=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
  add(new T.BoxGeometry(.46,.44,.012),grey,0,.02,-.09);add(new T.BoxGeometry(.42,.014,.2),grey,0,-.135,0)
  for(const x of [-.19,.19])add(new T.BoxGeometry(.014,.09,.18),grey,x,-.095,0)
  const light=new T.MeshStandardMaterial({color:0x1c7a45,emissive:0x2cff80,emissiveIntensity:1.6});add(new T.SphereGeometry(.012,12,8),light,.2,.2,-.08)
  const sign=new T.Mesh(new T.PlaneGeometry(.42,.1),new T.MeshStandardMaterial({roughness:.7,map:canvasTex(420,100,(k,w,h)=>{k.fillStyle='#b3151d';k.fillRect(0,0,w,h);k.fillStyle='#fff';k.textAlign='center';k.font='bold 34px Arial';k.fillText('EVACUATION',w/2,42);k.font='bold 25px Arial';k.fillText('RESTRAINT BATTERY PACK',w/2,80)})}))
  sign.position.set(0,.31,-.082);g.add(sign);const p=pack();g.add(p)
  return {c,g,p,light}
 })
 // ---- The pack in somebody's hands, its lead and plug.
 const held=pack(),end=plug(),cord=new T.Mesh(new T.BufferGeometry(),cordM);held.visible=end.visible=cord.visible=false;cord.castShadow=true;cord.frustumCulled=false;world.add(held,end,cord)
 let cordKey=''
 function lead(a,b){
  const key=[...a.toArray(),...b.toArray()].map(v=>v.toFixed(2)).join();if(key===cordKey)return;cordKey=key
  const mid=a.clone().lerp(b,.5);mid.y=Math.min(a.y,b.y)-.16-.12*Math.max(0,1.2-a.distanceTo(b))
  cord.geometry.dispose();cord.geometry=new T.TubeGeometry(new T.CatmullRomCurve3([a,a.clone().lerp(mid,.55).setY(a.y-.1),mid,b.clone().lerp(mid,.3).setY(b.y-.05),b]),26,.0085,8)
 }
 // ---- Strap and board, in the car's own axes.
 const strap=new T.Group(),board=new T.Group();strap.matrixAutoUpdate=board.matrixAutoUpdate=false;strap.visible=board.visible=false;world.add(strap,board)
 {
  const band=(a,b,w=.05)=>{const p=V(...a),q=V(...b),o=new T.Mesh(new T.BoxGeometry(p.distanceTo(q),.005,w),webM);o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(V(1,0,0),q.clone().sub(p).normalize());o.castShadow=true;strap.add(o)}
  // From the rear car's frame, round the track's ties and back.
  for(const s of [-1,1]){band([-.62,.42,s*.5],[-1.75,-.32,s*.42]);band([-1.75,-.32,s*.42],[-1.75,-.62,s*.18])}
  band([-1.75,-.62,-.2],[-1.75,-.62,.2]);band([-.62,.42,-.52],[-.62,.42,.52])
  // Its tail comes out over the edge of the walkway to the ratchet.
  band([-1.75,-.32,.42],[-1.5,.45,1.27]);band([-1.5,.45,1.27],[-1.36,.45,1.95])
  const r=new T.Mesh(new RoundedBoxGeometry(.075,.04,.13,2,.008),steel);r.position.set(-1.35,.46,2);r.rotation.y=.2;strap.add(r)
  const h=new T.Mesh(new RoundedBoxGeometry(.06,.016,.13,2,.006),redM);h.position.set(-1.335,.5,2.07);h.rotation.set(-.3,.2,0);strap.add(h)
  // Grated aluminium with yellow edges, feet over both rails.
  const plate=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#a9aeb0';c.fillRect(0,0,w,h);c.fillStyle='#8b9194';for(let y=8;y<h;y+=16)for(let x=(y/16&1)*10+6;x<w;x+=20)c.fillRect(x,y,10,4);c.fillStyle='#e6b800';c.fillRect(0,0,w,9);c.fillRect(0,h-9,w,9)})
  const b=new T.Mesh(new T.BoxGeometry(1.05,.045,4.3),new T.MeshStandardMaterial({map:plate,roughness:.5,metalness:.45}));b.position.set(.98,.525,.13);b.castShadow=b.receiveShadow=true;board.add(b)
  for(const z of [-.6,.6]){const f=new T.Mesh(new T.BoxGeometry(.9,.44,.06),steel);f.position.set(.98,.27,z);board.add(f)}
 }
 // ---- Lock and tag: a red padlock through the switch and a danger tag.
 const lock=new T.Group();lock.visible=false;world.add(lock)
 {
  const body=new T.Mesh(new RoundedBoxGeometry(.04,.045,.02,2,.005),redM);body.position.y=-.042;const ring=new T.Mesh(new T.TorusGeometry(.014,.0035,8,18,pi),steel);ring.position.y=-.02;lock.add(body,ring)
  const tag=new T.Mesh(new T.PlaneGeometry(.075,.135),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8,map:canvasTex(150,270,(c,w,h)=>{c.fillStyle='#f5f3ec';c.fillRect(0,0,w,h);c.fillStyle='#c4161c';c.fillRect(0,20,w,66);c.fillStyle='#fff';c.textAlign='center';c.font='bold 34px Arial';c.fillText('DANGER',w/2,64);c.fillStyle='#17181a';c.font='bold 22px Arial';c.fillText('LOCKED OUT',w/2,122);c.fillText('DO NOT',w/2,160);c.fillText('OPERATE',w/2,186);c.font='16px Arial';c.fillText('MAINTENANCE',w/2,236)})}))
  tag.position.set(.03,-.13,.004);tag.rotation.z=.12;lock.add(tag)
 }
 const crestLock=crest.root.localToWorld(V(...crest.spot('isolator'),388)).add(V(0,-.05,0)),transferLock=()=>transfer.root.localToWorld(V(...transfer.spot('estop'),46)).add(V(0,-.045,0))
 const eye=V(),q=new T.Quaternion(),e3=new T.Euler(0,0,0,'YXZ')
 function show(p,charge,holding,lit){
  const {lens,knob,bars}=p.userData;lens.emissiveIntensity=holding?2.4:lit?.9:0;knob.position.z=size.d/2+(holding?.012:.02)
  bars.forEach((b,i)=>{b.material.emissiveIntensity=charge>i/4+.03?1.3:.03})
 }
 // cars: the evacuated train's three car groups. hand(i): where crew member
 // i carries the pack, or null. mine: the player holds it and looks through
 // their own eyes. ms: time passed.
 function update(s,{cars,hand,mine,t}){
  const e=s.evac,k=e?.pack,side=k?(k.side?1:0):-1
  for(const h of homes){h.p.visible=!(k&&(h.c.side===side));h.light.emissiveIntensity=h.p.visible?1.6:.1+1.2*(Math.floor(t*2)%2);show(h.p,1,false,false)}
  strap.visible=!!e?.strap;board.visible=!!e?.board
  if(e&&cars){strap.matrix.copy(cars[CARS-1].car.matrix);board.matrix.copy(cars[0].car.matrix);strap.matrixWorldNeedsUpdate=board.matrixWorldNeedsUpdate=true}
  lock.visible=!!e?.lock
  if(e?.lock){if(e.site==='lift')lock.position.copy(crestLock);else lock.position.copy(transferLock());lock.rotation.y=pi}
  held.visible=!!k;if(!k){end.visible=cord.visible=false;cordKey='';return}
  if(mine){
   // Low in front of the player, tipped up to read; it follows their look.
   e3.setFromQuaternion(cam.quaternion);const yaw=e3.y,pitch=Math.max(-.5,Math.min(.15,e3.x))
   e3.set(pitch-.42,yaw,0);q.setFromEuler(e3)
   held.position.copy(eye.set(.1,-.335,-.56).applyEuler(e3.set(pitch,yaw,0))).add(cam.position);held.quaternion.copy(q)
  }else{const h=hand(k.by);held.visible=!!h;if(h){held.position.copy(h.p);held.quaternion.copy(h.q)}}
  held.updateMatrixWorld()
  const used=s.evacLog.length+e.rows.filter(r=>r==='open'||r==='off').length/3,holding=!!e.holding||s.crews[k.by]?.action?.job==='release'
  show(held,Math.max(.3,1-.22*used),holding,e.plug!=null&&e.rows[e.plug]==='on'&&(holding||Math.floor(t*2.5)%2===0))
  const from=held.localToWorld(V(size.w/2+.03,-.07,0))
  end.visible=cord.visible=held.visible;if(!held.visible)return
  if(e.plug!=null&&cars){
   const c=cars[e.plug].car;c.updateMatrixWorld()
   const at=socketAt(k.side?1:-1),out=V(.57,0,(k.side?1:-1)*.82);end.position.copy(at.clone().addScaledVector(out,.09)).applyMatrix4(c.matrixWorld)
   end.quaternion.setFromUnitVectors(V(1,0,0),out.clone().negate().transformDirection(c.matrixWorld));lead(from,end.position.clone().add(out.clone().multiplyScalar(.05).transformDirection(c.matrixWorld).multiplyScalar(.05)))
  }else{
   // Hanging from its clip on the case.
   end.position.copy(held.localToWorld(V(size.w/2+.045,.02,.02)));end.quaternion.copy(held.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),pi/2))
   lead(from,held.localToWorld(V(size.w/2+.045,-.02,.02)))
  }
 }
 return {update,homes}
}
