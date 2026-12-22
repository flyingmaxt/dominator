// What an evacuation or a stuck restraint needs, in 3D: the battery pack
// (battery.js) on its charger, in somebody's hands or in the player's own,
// its lead and the sockets on the cars, the strap round the rear car, the
// board in front of the front row and maintenance's padlock and tag. Their
// looks are invented (evac.js).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P,CARS} from './track.js'
import {charger} from './evac.js'
import {makeBattery,leadAt,clipAt} from './battery.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,smooth=u=>u*u*(3-2*u),eye=V()
// The socket on top of a car's beam, inside the cut-out of its last seat's
// bracket, facing out, in the car's own axes. No still shows where the real
// one is, and the stills show the beam's front, its end and its back without
// one; this is a place none of them can see into (REALISM.md).
export const socketAt=side=>V(-.105,.865,side*1.935)
export function sockets(M){
 const box=M(0x4b5054,.45,.5,null),lid=M(0x16181a,.6,.05,null),out=[]
 for(const side of [-1,1]){
  const g=new T.Group();g.position.copy(socketAt(side));g.rotation.y=side>0?0:pi
  const add=(q,m,x,y,z)=>{const o=new T.Mesh(q,m);o.position.set(x,y,z);g.add(o);return o}
  add(new RoundedBoxGeometry(.11,.085,.05,2,.008),box,0,0,.012)
  add(new RoundedBoxGeometry(.07,.062,.014,2,.005),lid,0,.002,.043).rotation.x=-.12
  add(new T.CylinderGeometry(.008,.008,.08,10).rotateZ(pi/2),box,0,.036,.043)
  out.push(g)
 }
 return out
}
export function makeEvacGear({world,M,cam,canvasTex,crest,transfer}){
 const steel=M(0xb4b9bd,.35,.8,null),webM=M(0xe25a12,.75,.02,null),redM=new T.MeshStandardMaterial({color:0xc4161c,roughness:.35,metalness:.15})
 // ---- The pack on its charger in the booth, and the one in somebody's hands
 // with its lead and connector (battery.js).
 const battery=makeBattery({M,canvasTex}),home=battery.station(world);home.g.position.set(charger.at.x,charger.at.y,charger.at.z);home.g.rotation.y=pi
 const held=battery.pack(),end=battery.connector(),cord=new T.Mesh(new T.BufferGeometry(),battery.cordM);held.visible=end.visible=cord.visible=false;cord.castShadow=true;cord.frustumCulled=false;world.add(held,end,cord)
 let cordKey=''
 // The coiled lead: wound close when it hangs, drawn out toward the car.
 function lead(a,b){
  const key=[...a.toArray(),...b.toArray()].map(v=>v.toFixed(2)).join();if(key===cordKey)return;cordKey=key
  const far=a.distanceTo(b),mid=a.clone().lerp(b,.5);mid.y=Math.min(a.y,b.y)-.05-.16*Math.max(0,1-far)
  const run=new T.CatmullRomCurve3([a,mid,b]),n=170,turns=17,r=Math.max(.0055,.0125-.0045*far),pts=[],u=V(0,1,0),d=V(),e1=V(),e2=V()
  for(let i=0;i<=n;i++){const f=i/n,k=smooth(Math.min(1,Math.min(f,1-f)/.16)),w=f*turns*2*pi;run.getPoint(f,eye);run.getTangent(f,d);e1.crossVectors(d,Math.abs(d.y)>.95?V(1,0,0):u).normalize();e2.crossVectors(d,e1);pts.push(eye.clone().addScaledVector(e1,Math.cos(w)*r*k).addScaledVector(e2,Math.sin(w)*r*k))}
  cord.geometry.dispose();cord.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),380,.0042,6)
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
  for(const z of [-.6,.6]){const f=new T.Mesh(new T.BoxGeometry(.8,.44,.06),steel);f.position.set(1.06,.27,z);board.add(f)}
 }
 // ---- Lock and tag: a red padlock through the switch and a danger tag.
 const lock=new T.Group();lock.visible=false;world.add(lock)
 {
  const body=new T.Mesh(new RoundedBoxGeometry(.04,.045,.02,2,.005),redM);body.position.y=-.042;const ring=new T.Mesh(new T.TorusGeometry(.014,.0035,8,18,pi),steel);ring.position.y=-.02;lock.add(body,ring)
  const tag=new T.Mesh(new T.PlaneGeometry(.075,.135),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8,map:canvasTex(150,270,(c,w,h)=>{c.fillStyle='#f5f3ec';c.fillRect(0,0,w,h);c.fillStyle='#c4161c';c.fillRect(0,20,w,66);c.fillStyle='#fff';c.textAlign='center';c.font='bold 34px Arial';c.fillText('DANGER',w/2,64);c.fillStyle='#17181a';c.font='bold 22px Arial';c.fillText('LOCKED OUT',w/2,122);c.fillText('DO NOT',w/2,160);c.fillText('OPERATE',w/2,186);c.font='16px Arial';c.fillText('MAINTENANCE',w/2,236)})}))
  tag.position.set(.03,-.13,.004);tag.rotation.z=.12;lock.add(tag)
 }
 const crestLock=crest.root.localToWorld(V(...crest.spot('isolator'),388)).add(V(0,-.05,0)),transferLock=()=>transfer.root.localToWorld(V(...transfer.spot('estop'),46)).add(V(0,-.045,0))
 const q=new T.Quaternion(),e3=new T.Euler(0,0,0,'YXZ')
 // cars: the car groups of the train the pack is at work on. hand(): where
 // whoever has it carries it, or null. mine: the player holds it and looks
 // through their own eyes.
 function update(s,{cars,hand,mine,t}){
  const e=s.evac,k=s.packWork
  home.update(!k,t);home.pack.userData.show(1,false,false)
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
  const holding=k.holding||s.crews[k.by]?.action?.job==='release'
  held.userData.show(Math.max(.3,1-.22*k.used),holding,k.waiting&&(holding||Math.floor(t*2.5)%2===0))
  const from=held.localToWorld(leadAt.clone().add(V(.008,0,0)))
  end.visible=cord.visible=held.visible;if(!held.visible)return
  if(k.plug!=null&&cars){
   const c=cars[k.plug].car;c.updateMatrixWorld()
   const at=socketAt(k.side?1:-1),out=V(0,0,k.side?1:-1);end.position.copy(at.clone().addScaledVector(out,.085)).applyMatrix4(c.matrixWorld)
   end.quaternion.setFromUnitVectors(V(1,0,0),out.clone().negate().transformDirection(c.matrixWorld));lead(from,end.position.clone().add(out.clone().transformDirection(c.matrixWorld).multiplyScalar(.078)))
  }else{
   // Hanging in the clip on the case, the lead wound up under it.
   end.position.copy(held.localToWorld(clipAt.clone()));end.quaternion.copy(held.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),pi/2))
   lead(from,held.localToWorld(clipAt.clone().add(V(0,-.078,0))))
  }
 }
 return {update,home}
}
