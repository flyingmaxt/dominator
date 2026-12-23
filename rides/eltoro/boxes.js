// The attendants' one box: the player puts one ENABLE at the rear of the load
// side. No picture of it is known. It is drawn as the park's usual small gray
// steel box on a post at hip height with a single guarded green 800T, leaning
// back toward whoever stands at the platform's edge. Millimeters on the box: x
// to the attendant's right, y up the lid, z out of it.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {P} from './track.js'
import {station,panelIds} from './platform.js'

const pi=Math.PI,lean=.72,high=1.06,V=(...a)=>new T.Vector3(...a)
// The button's face in the world and the way it is pressed.
export function buttonAt(id){
 const q=station.posts[id].box,n=V(0,Math.sin(lean),-Math.cos(lean))
 return {p:V(q.x,P+high,q.z).addScaledVector(n,.036),into:n.clone().negate()}
}
export function makeBoxes(world){
 const paint=new T.MeshStandardMaterial({color:0x8d9492,roughness:.5,metalness:.25}),steel=new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85})
 const c=document.createElement('canvas');c.width=440;c.height=130;const k=c.getContext('2d');k.fillStyle='#1d6b3c';k.fillRect(0,0,440,130);k.strokeStyle='#ffffff90';k.lineWidth=5;k.strokeRect(10,10,420,110);k.fillStyle='#f0f4f1';k.textAlign='center';k.font='bold 46px Arial';k.fillText('DISPATCH',220,58);k.fillText('ENABLE',220,106)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return Object.fromEntries(panelIds.map(id=>{
  const q=station.posts[id].box,g=new T.Group();g.position.set(q.x,P+high,q.z);g.rotation.set(-lean,pi,0,'YXZ');g.scale.setScalar(.001);g.userData.keep=true;world.add(g)
  const add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
  add(new RoundedBoxGeometry(92,118,74,3,4),paint,0,0,-42);add(new RoundedBoxGeometry(96,122,5,3,2),paint,0,0,-3)
  for(const x of [-40,40])for(const y of [-53,53]){const o=add(new T.CylinderGeometry(3,3,2,12),steel,x,y,0);o.rotation.x=pi/2}
  const plate=add(new T.PlaneGeometry(62,18.4),new T.MeshStandardMaterial({map:t,roughness:.45}),0,40,.4);plate.castShadow=false
  const set=hardwareSet(g),b=set.add({id:'enable',kind:'pb',color:'green'},0,-10,'grey');set.finish()
  const post=new T.Mesh(new T.BoxGeometry(.06,high-.05,.06),paint);post.position.set(q.x,P+(high-.05)/2,q.z+.05);post.castShadow=true;world.add(post)
  const foot=new T.Mesh(new T.BoxGeometry(.16,.012,.16),paint);foot.position.set(q.x,P+.006,q.z+.05);world.add(foot)
  return [id,{g,set(on,lit,mix){b.head.position.z+=((on?b.travel:0)-b.head.position.z)*mix;light(b,lit)}}]
 }))
}
