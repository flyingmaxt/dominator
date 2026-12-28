// What an evacuation or a stuck harness needs in people's hands: the two
// release keys, on their hooks in the booth, in somebody's hands or in the
// player's own; and how the crew hold and move whatever they work on out there
// (evac.js says what and when, lupworks.js draws the platform).
//
// That there are two different keys, one for the restraint's pins and one for
// the vest, is in the operators' video; what they look like is not to be seen
// in any picture (REALISM.md).
import * as T from 'three'
import {SEATS} from './track.js'
import {kit} from './evac.js'
import {levers,push,deckPlane,placeAt} from './lup.js'
import {calf,raked,lockAt,axle,turnOf} from './seat.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,X=V(1,0,0),smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
// A key: from its tip along +x to a T handle.
export const key={shaft:.24,bar:.1}
// Where a key goes in, in the seat's axes: into the end of the plate over the
// lap, on side d, wherever the harness (x) stands.
export const keyhole=(which,d,x)=>V(d*(lockAt.x+.004),...raked(lockAt[which])).sub(axle).applyAxisAngle(X,turnOf(x)).add(axle)
// A place on their board: x along it, y up, z out from the wall.
const onHooks=(x,y,z)=>V(kit.at.x+x*Math.cos(kit.turn)+z*Math.sin(kit.turn),kit.at.y+y,kit.at.z-x*Math.sin(kit.turn)+z*Math.cos(kit.turn))
const keyX=[-.05,.05],keyY=.92,onBoard=i=>onHooks(keyX[i],keyY,.03)

// ---- How it all lies in people's hands, for engine/cast.js. pack.key: the one
// in use and where it is (p its tip, q the way its shaft runs).
export function makeTools({local,crouch,pack}){
 const axis=V(),q=new T.Quaternion()
 const side=(f,d,r)=>{const s=f.height/1.75,Y=f.rest[6].y;return {hand:V(d*.25*s,Y-.56*s,.05),bar:{r,slant:.1,free:.5},pinky:V(0,0,-1),palm:V(-d,0,0),elbow:V(d*.5,0,-1),fingers:'grip'}}
 // Hanging from the right hand.
 const inHand=(f,which)=>{f.root.updateWorldMatrix(true,true);const g=f.root.localToWorld(V().copy(f.gripPoint('R'))),h=f.root.rotation.y;axis.set(-.12*Math.sin(h),1,-.12*Math.cos(h)).normalize();pack.key={which,p:g.addScaledVector(axis,-key.shaft),q:new T.Quaternion().setFromUnitVectors(X,axis)}}
 const free=(f,mix)=>({from:V(-.22*f.height/1.75,f.rest[6].y-.5*f.height/1.75,.1),mix})
 return {
  arm:f=>({R:side(f,-1,.011)}),
  hold(f){pack.key=null;inHand(f,'pin')},
  work({s,f,c,i,t,a,id,trains,by}){
   const w=s.packWork,e=s.evac,job=a?.job,size=f.height/1.75,Y=f.rest[6].y,u=a?a.t/a.len:.5,k01=smooth(u/.16)*(1-smooth((u-.86)/.14)),mine=w?.by===by
   const on=()=>{pack.on=true;pack.by=by;pack.key=null}
   const at=(d,p,o)=>({hand:local(f,p),fingers:'grip',elbow:V(d*.8,-.5,-.35),...o})
   if(job==='take'||job==='hang'){
    f.root.updateWorldMatrix(true,false);const n=job==='take'?smooth(u/.6):1-smooth((u-.4)/.6),arms={R:{...at(-1,onBoard(0)),fdir:V(.3,.15,.95),palm:V(.9,0,-.2),...free(f,n)}}
    crouch(f,t,id,0,arms,{nod:.05});if(mine){on();inHand(f,'pin')}return true
   }
   if(job==='flaps'){
    // From behind the row, a hand on the flap of either leg, then drawn apart.
    const seat=trains[e?.train]?.[a.r]?.seats[a.seat??0]?.seat;if(!seat)return false
    f.root.updateWorldMatrix(true,false);seat.updateWorldMatrix(true,false);const v=a.u??0,reach=smooth(v/.3)*(1-smooth((v-.85)/.15)),out=smooth((v-.42)/.2),arms={}
    for(const d of [-1,1]){const p=local(f,seat.localToWorld(V(d*(calf.x+.075+.1*out),calf.at[0]-.02,calf.at[1]+.03))),h=p.x>0?1:-1;arms[h>0?'L':'R']={hand:p,fdir:V(-h*.1,.8,.6),palm:V(-h,0,.1),elbow:V(h*.8,-.5,-.3),from:V(h*.2*size,Y-.34*size,.3*size),mix:reach,fingers:'grip'}}
    f.transitionTo('flaps',t,id,.25);crouch(f,t,id,.05,arms,{nod:-.32});if(mine){on();pack.key=null}return true
   }
   if(['pins','vests','pinKey','vestKey'].includes(job)){
    // Into the end of the plate over the nearest lap, or of the one that is stuck.
    const row=trains[w?.train??e?.train]?.[a.r];if(!row)return false
    const near=s.rescue?s.rescue.k%SEATS:(e?.side??1)>0?SEATS-1:0,seat=row.seats[near].seat;on();seat.updateWorldMatrix(true,false);f.root.updateWorldMatrix(true,false)
    const which=job.startsWith('pin')?'pin':'vest',turn=smooth((u-.35)/.3)*1.1,me=seat.worldToLocal(f.root.localToWorld(V(0,1.3*size,0))),d=Math.sign(me.x)||1
    const x=s.trains[w?.train??e?.train].seats[a.r*SEATS+near],hole=keyhole(which,d,x)
    // The shaft comes straight out of the end, leaning toward the hand.
    axis.copy(seat.worldToLocal(f.root.localToWorld(V(-.1,1.3*size,.2)))).sub(hole).normalize();axis.x=d*Math.max(.8,Math.abs(axis.x));axis.normalize().transformDirection(seat.matrixWorld);seat.localToWorld(hole)
    q.setFromUnitVectors(X,axis).multiply(new T.Quaternion().setFromAxisAngle(X,turn));pack.key={which,p:hole.clone(),q:q.clone()}
    const grip=hole.clone().addScaledVector(axis,key.shaft),along=V(0,0,1).applyQuaternion(q).transformDirection(f.root.matrixWorld.clone().invert());if(along.x<0)along.negate()
    const arms={R:{hand:local(f,grip),bar:{r:.011,slant:.1,free:.7},pinky:along.negate(),palm:V(0,-.3,.95).normalize(),elbow:V(-.8,-.6,-.3),fingers:'grip',...free(f,k01)}}
    f.transitionTo('key',t,id,.3);crouch(f,t,id,.03,arms,{nod:-.14});if(k01<.5)inHand(f,which);return true
   }
   if(job==='board'||job==='fold'){
    // The step up from the deck by its near edge, or down again.
    const h=e.site==='lift'?Math.max(.12,e.up):.75,dip=(1-.62*h)*k01,arms={}
    for(const d of [-1,1])arms[d>0?'L':'R']={hand:V(d*.3*size,(.2+.68*h)*size,.42*size),fdir:V(-d*.15,-.2,.95),palm:V(-d*.2,.95,.1),elbow:V(d*.7,-.6,-.4),from:V(d*.24*size,Y-.52*size,.08),mix:k01,fingers:'grip'}
    f.transitionTo('step',t,id,.3);crouch(f,t,id,dip,arms,{nod:.35});return true
   }
   if(!a&&e&&by===e.b&&e.board==null&&s.evacBlock&&c&&!c.path.length&&s.evacLocked){
    // At the levers, or at the handle of the step on wheels.
    const lift=e.site==='lift',car=s.carrier,spot=s.evacSpot('drive');if(Math.hypot(c.x-spot.x,c.z-spot.z)>.2)return false
    f.root.updateWorldMatrix(true,false);const arms={},go=Math.abs(car.v)>.01
    if(lift){const p=deckPlane(car.s),v=levers.at(go?Math.sign(car.v):0);arms.R={hand:local(f,V(...Object.values(p.place(v.d,v.lat,v.h)))),fdir:V(.1,-.35,.9),palm:V(.2,-.9,-.3),elbow:V(-.8,-.6,-.35),fingers:'grip'}}
    else for(const d of [-1,1]){const q=placeAt('brakes',car.s,push.d,push.lat,push.h),p=local(f,V(q.x,q.y,q.z));p.x+=d*.16;arms[d>0?'L':'R']={hand:p,bar:{r:.017,slant:.1,free:.5},pinky:V(d,0,0),palm:V(0,-.5,.85),elbow:V(d*.7,-.7,-.3),fingers:'grip'}}
    if(!lift&&go)return false
    f.transitionTo('drive',t,id,.35);crouch(f,t,id,lift?Math.max(.03,.95*(c.stoop??0)):.06,arms,{nod:lift?.1:.2,look:lift&&go?-.5*Math.sign(car.v):0});return true
   }
   if((c?.stoop??0)>.02){
    // Under the seats: down low, a hand on the knee, the keys in the other.
    const n=c.stoop,arms={L:{hand:V(.2*size,(Y-.52*size)*(1-n)+.56*size*n,.05+.3*n),fdir:V(-.1,-.6,.7),palm:V(-.2,-.9,-.3),elbow:V(.8,-.4,-.4),fingers:'relaxed'},...(mine?{R:side(f,-1,.011)}:{})}
    if(mine)arms.R.hand.set(-.3*size,(Y-.56*size)*(1-n)+.42*size*n,.14*n+.05)
    f.transitionTo('low',t,id,.35);crouch(f,t,id,.95*n,arms,{nod:-.1});if(mine){on();inHand(f,'pin')}return true
   }
   return false
  }
 }
}
export function makeKeys({world,M,cam,canvasTex}){
 const steel=M(0xb4b9bd,.32,.85,null),dark=M(0x2b2e31,.5,.6,null),redM=new T.MeshStandardMaterial({color:0xc4161c,roughness:.35,metalness:.15}),yellowM=new T.MeshStandardMaterial({color:0xe8b80c,roughness:.4,metalness:.1})
 const mesh=(to,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
 const rod=(r,l,ax='x',n=16)=>{const g=new T.CylinderGeometry(r,r,l,n);return ax==='x'?g.rotateZ(pi/2):ax==='z'?g.rotateX(pi/2):g}
 function makeKey(paint){
  const g=new T.Group();mesh(g,rod(.0075,key.shaft),steel,key.shaft/2);mesh(g,rod(.0105,.05,'x',6),dark,.02);mesh(g,new T.BoxGeometry(.012,.022,.006),dark,.006,.012);mesh(g,rod(.011,key.bar,'z'),paint,key.shaft);for(const s of [-1,1])mesh(g,new T.SphereGeometry(.0112,10,8),paint,key.shaft,0,s*key.bar/2)
  mesh(g,rod(.012,.02),paint,key.shaft-.03);return g
 }
 // ---- On their hooks: a small board on the wall with a sign over it.
 const home=new T.Group();home.position.copy(onHooks(0,keyY,-.02));home.rotation.y=kit.turn;world.add(home);home.userData.keep=true
 const sign=canvasTex(512,150,(c,w,h)=>{c.fillStyle='#f1efe6';c.fillRect(0,0,w,h);c.strokeStyle='#b01018';c.lineWidth=9;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#17181a';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial';c.fillText('PIN KEY  ·  VEST KEY',w/2,56,w-40);c.font='28px Arial';c.fillText('Evacuation and stuck harness only',w/2,106,w-40)})
 mesh(home,new T.BoxGeometry(.3,.42,.012),new T.MeshStandardMaterial({color:0x8d9296,roughness:.6}),0,-.06,-.034)
 mesh(home,new T.BoxGeometry(.27,.079,.006),new T.MeshStandardMaterial({map:sign,roughness:.6}),0,.09,-.025)
 const homeKeys=['pin','vest'].map((k,i)=>{const o=makeKey(k==='pin'?redM:yellowM);o.rotation.z=pi/2;o.position.set(keyX[i],-key.shaft,.03);home.add(o);for(const s of [-.02,.02]){mesh(home,rod(.004,.075,'z',10),steel,keyX[i],-.012,.02+s);mesh(home,rod(.004,.018,'y',10),steel,keyX[i],-.004,.056+s)}return o})
 const keys={pin:makeKey(redM),vest:makeKey(yellowM)};for(const o of Object.values(keys)){o.visible=false;world.add(o)}
 const eye=V(),q=new T.Quaternion(),e3=new T.Euler(0,0,0,'YXZ'),axis=V()
 // pack: engine/cast.js's, set by makeTools; mine: the player has them and
 // looks through their eyes.
 function update(s,{pack,mine}){
  const k=s.packWork;for(const o of homeKeys)o.visible=!k;for(const o of Object.values(keys))o.visible=false
  if(!k)return
  const showKey=(which,p,q)=>{const o=keys[which];o.visible=true;o.position.copy(p);o.quaternion.copy(q)}
  if(mine){
   e3.setFromQuaternion(cam.quaternion);const yaw=e3.y,pitch=Math.max(-.6,Math.min(.35,e3.x)),at=(x,y,z)=>eye.set(x,y,z).applyEuler(e3.set(pitch,yaw,0)).add(cam.position)
   const row=k.kind==='evac'&&s.evac?s.evac.rows[k.row]:null,which=k.kind==='keys'?s.rescue?.pins?'vest':'pin':row==='pins'?'vest':'pin'
   if(!k.holding){const o=V().copy(at(.17,-.2,-.62));axis.set(-.1,-.35,1).applyEuler(e3.set(pitch,yaw,0)).normalize();showKey(which,o,q.setFromUnitVectors(X,axis))}
   return
  }
  if(pack?.on&&pack.key)showKey(pack.key.which,pack.key.p,pack.key.q)
 }
 return {update,home}
}
