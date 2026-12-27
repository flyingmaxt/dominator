// What an evacuation or a stuck harness needs, in 3D: the hand crank for the
// chassis pins and the two release keys, on their hooks in the booth, in
// somebody's hands or in the player's own; the strap round the rear car and
// the track; the folding step in front of a row.
//
// That there is a long crank which goes into the back of a car, and two
// different keys, one for the restraint's pins and one for the vest, is in the
// operators' video; what they look like is not to be seen in any picture, nor
// is the strap (REALISM.md).
import * as T from 'three'
import {SEATS} from './track.js'
import {kit,lanes} from './evac.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,X=V(1,0,0),smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// ---- The crank, from its square end along +x: the shaft with a loose sleeve
// for the left hand, the arm, the turning handle. A key: from its tip along +x
// to a T handle.
export const crank={shaft:.7,arm:.16,handle:.13,sleeve:.46},key={shaft:.24,bar:.1}
const total=crank.shaft+crank.handle
// Where the crank goes in: a hexagon at either end of the cross beam at the
// back of the car, in the car's own axes. Where a key goes in: beside the hood
// over the seat, from the side or from in front, in the seat's axes.
export const socketAt=side=>V(-1.05,-.97,side*.72)
export const keyhole=(from,x)=>from==='side'?V(Math.sign(x)*.35,1.4,.02):V(Math.sign(x||1)*.2,1.44,.2)

// ---- How it all lies in people's hands, for engine/cast.js. pack: where the
// crank is (p its end, q the way its shaft runs, spin its handle), key: the
// one in use. pack.kind: 'evac' the crank and both keys, 'keys' the keys only.
// A place on their board: x along it, y up, z out from the wall.
const onHooks=(x,y,z)=>V(kit.at.x+x*Math.cos(kit.turn)+z*Math.sin(kit.turn),kit.at.y+y,kit.at.z-x*Math.sin(kit.turn)+z*Math.cos(kit.turn))
export function makeTools({local,crouch,pack}){
 const axis=V(),a1=V(),a2=V(),p=V(),q=new T.Quaternion()
 const side=(f,d,r)=>{const s=f.height/1.75,Y=f.rest[6].y;return {hand:V(d*.25*s,Y-.56*s,.05),bar:{r,slant:.1,free:.5},pinky:V(0,0,-1),palm:V(-d,0,0),elbow:V(d*.5,0,-1),fingers:'grip'}}
 // Along the thigh, its end ahead.
 function carry(f,d){
  f.root.updateWorldMatrix(true,true);const h=f.root.rotation.y;axis.set(-Math.sin(h),-.1,-Math.cos(h)).normalize()
  pack.q.setFromUnitVectors(X,axis);f.root.localToWorld(pack.p.copy(f.gripPoint(d<0?'R':'L'))).addScaledVector(axis,-crank.shaft*.5);pack.spin=0
 }
 // A key hanging from a hand.
 const inHand=(f,d,which)=>{f.root.updateWorldMatrix(true,true);const g=f.root.localToWorld(V().copy(f.gripPoint(d<0?'R':'L'))),h=f.root.rotation.y;axis.set(-.12*Math.sin(h),1,-.12*Math.cos(h)).normalize();pack.key={which,p:g.addScaledVector(axis,-key.shaft),q:new T.Quaternion().setFromUnitVectors(X,axis)}}
 return {
  arm:f=>pack.kind==='keys'?{R:side(f,-1,.011)}:{R:side(f,-1,.0165)},
  hold(f){pack.key=null;if(pack.kind==='keys'){pack.crank=false;inHand(f,-1,'pin')}else{pack.crank=true;carry(f,-1)}},
  work({s,f,c,i,t,a,id,trains,by}){
   const w=s.packWork,e=s.evac,job=a?.job??(by==='op'&&w?.holding?'crank':null),size=f.height/1.75,Y=f.rest[6].y,u=a?a.t/a.len:.5,k01=smooth(u/.16)*(1-smooth((u-.86)/.14));if(w)pack.kind=w.kind
   const on=()=>{pack.on=true;pack.by=by;pack.key=null;pack.crank=pack.kind!=='keys'}
   if(job==='strap'||job==='strapOff'){
    // The ratchet hangs at chest height beside the car.
    const pump=.5+.5*Math.sin(t*(job==='strap'?7:3)),up=1.26*size
    crouch(f,t,id,.06*k01,{R:{hand:V(-.05,up+.1*pump*k01,.44*size),fdir:V(.2,.35,.9),palm:V(.6,-.6,.1),elbow:V(-.8,-.6,-.3),fingers:'grip',from:V(-.22*size,Y-.5*size,.1),mix:k01},L:{hand:V(.09,up-.04,.45*size),fdir:V(-.2,.4,.9),palm:V(-.7,-.4,.1),elbow:V(.8,-.6,-.3),fingers:'grip',from:V(.22*size,Y-.5*size,.1),mix:k01}},{nod:.05});return true
   }
   if(job==='take'||job==='hang'){
    // Off its hooks: the right hand round the shaft, the left takes the keys.
    f.root.updateWorldMatrix(true,false);const n=job==='take'?smooth(u/.6):1-smooth((u-.4)/.6),all=(e?.pack||w?.kind==='evac'||e&&!s.rescue)
    const at=local(f,onHooks(0,.06,.03)),ring=local(f,onHooks(-keyZ[0],.28,.03)),arms={}
    if(all)arms.R={hand:at,bar:{r:.0165,slant:.1,free:.7},pinky:V(0,-1,0),palm:V(.5,0,.85).normalize(),from:V(-.22*size,Y-.5*size,.1),mix:n,elbow:V(-.7,-.6,-.3),fingers:'grip',close:smooth(n*2-1)}
    arms[all?'L':'R']={hand:ring,fdir:V(all?-.3:.3,.1,.95),palm:V(all?-.9:.9,0,-.2),from:V((all?.22:-.22)*size,Y-.5*size,.1),mix:n,elbow:V(all?.7:-.7,-.6,-.3),fingers:'grip'}
    crouch(f,t,id,.5*k01,arms,{nod:.22*n});if(w?.by===by){on();if(pack.crank)carry(f,-1);else inHand(f,-1,'pin')}return true
   }
   if(job==='crank'||job==='raise'){
    const r=a?.r??w?.row,car=trains[w?.train??e?.train]?.[r]?.car;if(!car)return false
    on();car.updateMatrixWorld();f.root.updateWorldMatrix(true,false)
    car.localToWorld(pack.p.copy(socketAt(e?.side??1)));f.root.localToWorld(p.set(-.02,1.26*size,.4*size));axis.subVectors(p,pack.p).normalize();pack.q.setFromUnitVectors(X,axis)
    pack.spin=t*(job==='raise'?5.2:6.6);a1.set(0,1,0).applyQuaternion(pack.q);a2.set(0,0,1).applyQuaternion(pack.q)
    const grip=pack.p.clone().addScaledVector(axis,crank.shaft+crank.handle*.55).addScaledVector(a1,crank.arm*Math.cos(pack.spin)).addScaledVector(a2,crank.arm*Math.sin(pack.spin)),sleeve=pack.p.clone().addScaledVector(axis,crank.sleeve)
    const dir=axis.clone().transformDirection(f.root.matrixWorld.clone().invert()),arms={}
    arms.R={hand:local(f,grip),bar:{r:.017,slant:.12,free:.5},pinky:dir.clone().negate(),palm:V(.55,-.35,.75).normalize(),elbow:V(-.85,-.4,-.35),fingers:'grip'}
    arms.L={hand:local(f,sleeve),bar:{r:.021,slant:.12,free:.5},pinky:dir.clone().negate(),palm:V(-.55,-.35,.75).normalize(),elbow:V(.85,-.5,-.3),fingers:'grip'}
    crouch(f,t,id,.08,arms,{nod:.02+.05*Math.sin(pack.spin)});return true
   }
   if(['pins','vests','pinKey','vestKey'].includes(job)){
    // The key beside the hood of the nearest seat, or of the one that is stuck.
    const row=trains[w?.train??e?.train]?.[a.r];if(!row)return false
    const near=s.rescue?s.rescue.k%SEATS:(e?.side??1)>0?SEATS-1:0,seat=row.seats[near].seat;on();seat.updateWorldMatrix(true,false);f.root.updateWorldMatrix(true,false)
    const me=seat.worldToLocal(f.root.localToWorld(V(0,1.3*size,0))),hole=seat.localToWorld(keyhole(Math.abs(me.x)>.75?'side':'front',me.x)),hand=f.root.localToWorld(V(-.1,1.32*size,.2))
    axis.subVectors(hand,hole).normalize();const which=job.startsWith('pin')?'pin':'vest',turn=smooth((u-.35)/.3)*1.1
    q.setFromUnitVectors(X,axis).multiply(new T.Quaternion().setFromAxisAngle(X,turn));pack.key={which,p:hole.clone(),q:q.clone()}
    const grip=hole.clone().addScaledVector(axis,key.shaft),along=V(0,0,1).applyQuaternion(q).transformDirection(f.root.matrixWorld.clone().invert());if(along.x<0)along.negate()
    const arms={R:{hand:local(f,grip),bar:{r:.011,slant:.1,free:.7},pinky:along.negate(),palm:V(0,-.3,.95).normalize(),from:V(-.22*size,Y-.5*size,.1),mix:k01,elbow:V(-.8,-.6,-.3),fingers:'grip'}}
    if(pack.crank)arms.L=side(f,1,.0165)
    f.transitionTo('key',t,id,.3);crouch(f,t,id,.03,arms,{nod:-.02});if(pack.crank)carry(f,1);if(k01<.5)inHand(f,-1,which);return true
   }
   return false
  }
 }
}
const keyZ=[.15,.21]
export function makeCrankGear({world,M,cam,canvasTex}){
 const steel=M(0xb4b9bd,.32,.85,null),dark=M(0x2b2e31,.5,.6,null),grip=M(0x15171a,.8,.02,null),webM=M(0xe25a12,.75,.02,null),redM=new T.MeshStandardMaterial({color:0xc4161c,roughness:.35,metalness:.15}),yellowM=new T.MeshStandardMaterial({color:0xe8b80c,roughness:.4,metalness:.1})
 const mesh=(to,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 const rod=(r,l,ax='x',n=16)=>{const g=new T.CylinderGeometry(r,r,l,n);return ax==='x'?g.rotateZ(pi/2):ax==='z'?g.rotateX(pi/2):g}
 function makeCrank(){
  const g=new T.Group(),head=new T.Group(),{shaft,arm,handle,sleeve}=crank;g.add(head)
  mesh(g,new T.BoxGeometry(.05,.019,.019),steel,.02);mesh(g,rod(.017,.04,'x',20),dark,.06);mesh(g,rod(.0165,shaft-.08),steel,.08+(shaft-.08)/2)
  mesh(g,rod(.021,.13),grip,sleeve);for(const s of [-1,1])mesh(g,rod(.024,.008),dark,sleeve+s*.07)
  // What turns: the arm welded across and the handle on its pin.
  mesh(head,rod(.0165,arm+.02,'y'),steel,shaft,arm/2);mesh(head,new T.SphereGeometry(.0175,14,10),steel,shaft,0);mesh(head,new T.SphereGeometry(.0175,14,10),steel,shaft,arm);mesh(head,rod(.009,handle+.02),steel,shaft+handle/2,arm);mesh(head,rod(.017,handle-.02,'x',18),redM,shaft+handle/2+.005,arm);mesh(head,rod(.014,.006),dark,shaft+handle,arm)
  g.head=head;return g
 }
 function makeKey(paint){
  const g=new T.Group();mesh(g,rod(.0075,key.shaft),steel,key.shaft/2);mesh(g,rod(.0105,.05,'x',6),dark,.02);mesh(g,new T.BoxGeometry(.012,.022,.006),dark,.006,.012);mesh(g,rod(.011,key.bar,'z'),paint,key.shaft);for(const s of [-1,1])mesh(g,new T.SphereGeometry(.0112,10,8),paint,key.shaft,0,s*key.bar/2)
  mesh(g,rod(.012,.02),paint,key.shaft-.03);return g
 }
 // ---- On their hooks: a board along the top, the crank by its arm, the keys.
 const home=new T.Group();home.position.copy(onHooks(0,0,-.02));home.rotation.y=kit.turn;world.add(home);home.userData.keep=true
 const sign=canvasTex(512,96,(c,w,h)=>{c.fillStyle='#f1efe6';c.fillRect(0,0,w,h);c.strokeStyle='#b01018';c.lineWidth=8;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#17181a';c.textAlign='center';c.textBaseline='middle';c.font='bold 30px Arial';c.fillText('CHASSIS CRANK  ·  PIN KEY  ·  VEST KEY',w/2,34,w-40);c.font='22px Arial';c.fillText('Evacuation and stuck harness only',w/2,68)})
 mesh(home,new T.BoxGeometry(.5,.09,.012),new T.MeshStandardMaterial({map:sign,roughness:.6}),0,.395,0)
 // The wall is at z -.06 of this group; hooks stand out from it.
 const hook=(x,y,z=.03)=>{mesh(home,rod(.005,.07,'z',10),steel,x,y,z-.02);mesh(home,rod(.005,.022,'y',10),steel,x,y+.01,z+.014)}
 const homeCrank=makeCrank();homeCrank.rotation.z=pi/2;homeCrank.position.set(0,-.46,.03);home.add(homeCrank);hook(-.05,.255);hook(-.11,.255)
 const paints={pin:redM,vest:yellowM},homeKeys=['pin','vest'].map((k,i)=>{const o=makeKey(paints[k]);o.rotation.z=pi/2;o.position.set(-keyZ[i],.05,.03);home.add(o);for(const s of [-.02,.02])hook(-keyZ[i]+s*0,.268,.03+s);return o})
 const held=makeCrank(),keys={pin:makeKey(redM),vest:makeKey(yellowM)};for(const o of [held,...Object.values(keys)]){o.visible=false;world.add(o)}
 // ---- The strap, for either place, in the rear car's own axes: down from both
 // rails to the car's rear beam, its tail to the ratchet at the crew's chest.
 const straps={}
 for(const [site,sg] of [['lift',-1],['brakes',1]]){
  const g=straps[site]=new T.Group();g.matrixAutoUpdate=false;g.visible=false;world.add(g)
  const band=(a,b,w=.05)=>{const p=V(...a),q=V(...b),o=new T.Mesh(new T.BoxGeometry(p.distanceTo(q),.005,w),webM);o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(X,q.clone().sub(p).normalize());o.castShadow=true;g.add(o)}
  const z1=lanes[site].crew-.46
  for(const s of [-1,1]){band([-1.0,-.72,s*.42],[-1.42,-.08,s*.52]);band([-1.42,-.08,s*.52],[-1.42,.125,s*.6]);band([-1.42,.125,s*.6],[-1.42,.125,s*.7]);band([-1.42,.125,s*.7],[-1.42,-.08,s*.78]);band([-1.42,-.08,s*.78],[-1.0,-.74,s*.6])}
  band([-1.42,-.08,sg*.78],[-1.32,-1.5,sg*z1]);const r=new T.Group();r.position.set(-1.32,-1.56,sg*z1);g.add(r)
  mesh(r,new T.BoxGeometry(.07,.13,.035),steel);const h=mesh(r,new T.BoxGeometry(.055,.13,.014),redM,0,.0,sg*.032);h.rotation.x=-sg*.35;band([-1.32,-1.62,sg*z1],[-1.3,-2.3,sg*z1])
 }
 // ---- The step: a folding platform across the front of the row, level with
 // the walkway beside it. On the lift nothing is under it: its near end hooks
 // on the stairs' frame, its far end hangs from the car on two straps.
 const plate=canvasTex(256,1024,(c,w,h)=>{c.fillStyle='#a9aeb0';c.fillRect(0,0,w,h);c.fillStyle='#8b9194';for(let y=8;y<h;y+=16)for(let x=(y/16&1)*10+6;x<w;x+=20)c.fillRect(x,y,10,4);c.fillStyle='#e6b800';c.fillRect(0,0,12,h);c.fillRect(w-12,0,12,h)})
 const top=new T.MeshStandardMaterial({map:plate,roughness:.5,metalness:.45}),steps={}
 for(const [site,z0,z1] of [['lift',-1.95,1.5],['brakes',-1.45,1.45]]){
  const g=steps[site]=new T.Group();g.visible=false;world.add(g);const m=(z0+z1)/2,l=z1-z0
  mesh(g,new T.BoxGeometry(.58,.03,l),top,0,-.022,m);for(const x of [-.27,.27])mesh(g,new T.BoxGeometry(.03,.07,l),steel,x,-.06,m);for(let z=z0+.3;z<z1;z+=.62)mesh(g,new T.BoxGeometry(.52,.03,.03),steel,0,-.065,z);mesh(g,rod(.012,.6,'x',10),dark,0,-.05,m)
  if(site==='lift'){for(const x of [-.2,.2]){mesh(g,new T.BoxGeometry(.03,.09,.05),dark,x,-.03,z0);const a=V(x,-.02,z1-.05),b=V(x*.8-.5,2.05,z1-.75),o=mesh(g,new T.BoxGeometry(a.distanceTo(b),.004,.035),webM);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(X,b.clone().sub(a).normalize())}}
 }
 const eye=V(),p=V(),q=new T.Quaternion(),e3=new T.Euler(0,0,0,'YXZ'),axis=V()
 // cars: the car groups of the train being worked on. pack: engine/cast.js's,
 // set by makeTools; mine: the player has them and looks through their eyes.
 function update(s,{cars,pack,mine,t}){
  const e=s.evac,k=s.packWork,all=k?.kind==='evac'
  homeCrank.visible=!all;for(const o of homeKeys)o.visible=!k
  for(const site in straps){const g=straps[site];g.visible=!!e?.strap&&e.site===site&&!!cars;if(g.visible){g.matrix.copy(cars[cars.length-1].car.matrix);g.matrixWorldNeedsUpdate=true}
   const b=steps[site];b.visible=e?.board!=null&&e.site===site;if(b.visible){const tr=s.evacTrain,a=s.rowPlace(tr,e.board,0),c=s.rowPlace(tr,e.board,1);b.position.set(a.x,a.y,a.z);b.rotation.y=Math.atan2(c.x-a.x,c.z-a.z)}}
  held.visible=false;for(const o of Object.values(keys))o.visible=false
  if(!k)return
  const showKey=(which,p,q)=>{const o=keys[which];o.visible=true;o.position.copy(p);o.quaternion.copy(q)}
  if(mine){
   e3.setFromQuaternion(cam.quaternion);const yaw=e3.y,pitch=Math.max(-.6,Math.min(.35,e3.x)),at=(x,y,z)=>eye.set(x,y,z).applyEuler(e3.set(pitch,yaw,0)).add(cam.position)
   if(all){
    held.visible=true
    if(k.holding&&cars){
     const car=cars[k.row].car;car.updateMatrixWorld();car.localToWorld(p.copy(socketAt(e.side)));axis.subVectors(at(-.02,-.34,-.42),p).normalize();held.position.copy(p);held.quaternion.setFromUnitVectors(X,axis);held.head.rotation.x=t*6.2
    }else{held.position.copy(at(.22,-.27,-1.02));axis.set(.12,-.12,1).applyEuler(e3.set(pitch,yaw,0)).normalize();held.quaternion.setFromUnitVectors(X,axis);held.head.rotation.x=.6}
   }
   const row=e&&k.kind==='evac'?e.rows[k.row]:null,which=k.kind==='keys'?s.rescue?.pins?'vest':'pin':row==='down'?'pin':row==='pins'?'vest':null
   if(which&&!k.holding){const o=V().copy(at(k.kind==='keys'?.16:-.2,-.2,-.62));axis.set(-.1,-.35,1).applyEuler(e3.set(pitch,yaw,0)).normalize();showKey(which,o,q.setFromUnitVectors(X,axis))}
   return
  }
  if(!pack?.on||!pack.p)return
  if(all&&pack.crank!==false){held.visible=true;held.position.copy(pack.p);held.quaternion.copy(pack.q);held.head.rotation.x=pack.spin??0}
  if(pack.key)showKey(pack.key.which,pack.key.p,pack.key.q)
 }
 return {update,home}
}
