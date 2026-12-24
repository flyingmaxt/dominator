// The hasp and the padlocks of Jersey Devil Coaster's LOCKOUT in 3D: the same
// ones as on Iron Menace and Hydra (their lockgear.js), here through the slide
// of the panel's rotary handle. The hasp lies on the panel with its tabs just
// past the front edge, and a lock hangs from it down in front of the cabinet.
// With them on, the holder on the booth's back wall is short of them. All that
// is on the panel sits in the panel's own millimeters, so it is on the console
// beside the picture too.
import * as T from 'three'
import {lockParts,haspParts,lockSkin,holderOn,hooks,haspX,leg,lift,jaw} from '../iron-menace/lockgear.js'
import {points,hung} from './lockout.js'
import {controls,face,keyDrop} from './desk.js'
import {tilt} from './platform.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q=controls.find(c=>c.id==='lockout')
const sx=(q.u-.5)*face.w*1000,sy=(.5-q.v)*face.h*1000-keyDrop
// ---- The hasp: its jaw through the slide, which stands at the handle's left
// end at OFF, its tabs down the panel and over the edge.
const low=.168,ring=V(sx,sy-16,25),reach=(face.h*500+15+ring.y)/Math.cos(low),longer=new T.Matrix4().makeScale(1,reach/87,1),down=V(0,-Math.cos(low),-Math.sin(low))
const haspAt=new T.Matrix4().makeBasis(V(1,0,0),down.clone().negate(),V(1,0,0).cross(down.clone().negate())).setPosition(ring).multiply(longer)
// ---- A lock: straight down, in the panel's own directions, its shackle
// through one of the two holes at the end of a tab. The shackle passes the hole
// where its bend is square to the tab.
const across=V(0,-Math.cos(tilt),Math.sin(tilt)),up=V(0,Math.sin(tilt),Math.cos(tilt)),normal=V(0,-Math.sin(low),Math.cos(low))
const bend=Math.atan2(normal.dot(up),normal.dot(across)),hold=V(-leg*Math.sin(bend),3-leg+leg*Math.cos(bend))
const lockAt=(n,key)=>{
 const side=n%2?-1:1,hole=ring.clone().addScaledVector(down,reach).add(V(side*9,0,0)),lean=side*.035
 const y=up.clone().applyAxisAngle(across,-lean),z=V().crossVectors(across,y),m=new T.Matrix4().makeBasis(across,y,z)
 // With its key still in, a hand holds it tipped up.
 if(key)m.multiply(new T.Matrix4().makeRotationZ(.3))
 return m.setPosition(hole.sub(hold.clone().applyMatrix4(m)))
}
export function makeLocks({world,M,canvasTex,panel}){
 const skin=lockSkin(M,canvasTex),{steel,bright,brass,vinyl,bodyM,labelM}=skin,L=lockParts(),H=haspParts(),holder=points.booth.holder,m=new T.Matrix4(),r=new T.Matrix4()
 const ho=new T.Group();ho.position.set(holder.at.x,holder.at.y,holder.at.z);ho.scale.setScalar(.001);ho.userData.keep=true;world.add(ho);holderOn(ho,skin)
 const on=new T.Group();on.userData.keep=true;on.userData.control=q;panel.root.add(on)
 for(const k of [steel,bright,brass,vinyl,bodyM,labelM])panel.own.add(k)
 // The same things in either place, as many as hang there.
 const set=root=>{
  const many=(g,k,cast)=>{const o=new T.InstancedMesh(g,k,hung);o.castShadow=cast;o.receiveShadow=true;o.frustumCulled=false;o.count=0;root.add(o);return o}
  const hasp=new T.Group();for(const [g,k] of [[H.steel,steel],[H.vinyl,vinyl]]){const o=new T.Mesh(g,k);o.castShadow=o.receiveShadow=true;hasp.add(o)}
  hasp.matrixAutoUpdate=false;root.add(hasp)
  return {hasp,body:many(L.body,bodyM,true),face:many(L.face,labelM,false),shackle:many(L.shackle,bright,true),key:many(L.key,brass,true)}
 }
 const home=set(ho),used=set(on)
 home.hasp.matrix.makeTranslation(haspX,51-jaw,12).multiply(longer);used.hasp.matrix.copy(haspAt)
 const put=(g,list)=>{
  let keys=0
  list.forEach(({at,open,key},n)=>{
   m.copy(at);g.shackle.setMatrixAt(n,m)
   if(open)m.multiply(r.makeTranslation(-leg,-lift,0)).multiply(r.makeRotationY(-.55)).multiply(r.makeTranslation(leg,0,0))
   g.body.setMatrixAt(n,m);g.face.setMatrixAt(n,m);if(key)g.key.setMatrixAt(keys++,m)
  })
  for(const o of [g.body,g.face,g.shackle]){o.count=list.length;o.instanceMatrix.needsUpdate=true;o.boundingSphere=null}
  g.key.count=keys;g.key.instanceMatrix.needsUpdate=true;g.key.boundingSphere=null
 }
 let was=''
 return {
  update(s){
   const b=s.lockout.booth,hands=Object.values(b.hands),next=JSON.stringify([b.hasp,b.locks.map(l=>l.key),hands.map(h=>[h.lock,h.hasp])]);if(next===was)return
   was=next;const out=hands.filter(h=>h.lock).length+b.locks.length
   home.hasp.visible=!b.hasp&&!hands.some(h=>h.hasp);used.hasp.visible=b.hasp
   put(home,Array.from({length:hung-out},(_,i)=>({at:new T.Matrix4().makeTranslation(hooks[hooks.length-1-i],51,15.5),open:true,key:true})))
   put(used,b.locks.map((l,i)=>({at:lockAt(i,l.key),key:l.key})))
  }
 }
}
