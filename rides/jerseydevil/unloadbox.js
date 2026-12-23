// The attendant's box on the unload side, by the exit gate, as the player
// describes it: a green Allen-Bradley mushroom, ENABLE, and a red mushroom,
// STATION STOP. No picture of it is known. It is drawn as a small gray steel
// box on the column at the front end of the opening, just big enough for the
// two, with the park's 800T mushroom from the player's photograph (Iron
// Menace) and this ride's own red one; which is on top, its height and the
// lettering are estimates. Millimeters on the box: x to its user's right, y
// up, z out of the lid. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {pickOn} from '../iron-menace/enclosure.js'
import {P} from './track.js'
import {station} from './platform.js'

const pi=Math.PI,W=112,H=214,D=92,at={enable:44,stationStop:-52},out={enable:34,stationStop:39},V=(...a)=>new T.Vector3(...a)
// The button's face in the world and the way it is pressed.
export const buttonAt=id=>({p:V(station.box.x,P+station.box.y+at[id]/1e3,station.box.z-out[id]/1e3),into:V(0,0,1)})
export function makeUnloadBox(world){
 const q=station.box,g=new T.Group(),root=new T.Group();g.position.set(q.x,P+q.y,q.z);g.rotation.y=pi;g.userData.keep=true;root.scale.setScalar(.001);g.add(root);world.add(g)
 const paint=new T.MeshStandardMaterial({color:0x9aa19f,roughness:.46,metalness:.28}),seam=new T.MeshStandardMaterial({color:0x17191a,roughness:.9}),steel=new T.MeshStandardMaterial({color:0xb9bcc0,roughness:.35,metalness:.85}),pipe=new T.MeshStandardMaterial({color:0x8d9496,roughness:.45,metalness:.5})
 const add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 add(new RoundedBoxGeometry(W,H,D-12,3,4),paint,0,0,-D/2-6);add(new T.BoxGeometry(W-5,H-5,4),seam,0,0,-9.5);add(new RoundedBoxGeometry(W+3,H+3,8,3,2.4),paint,0,0,-4)
 for(const x of [-1,1])for(const y of [-1,1])add(new T.CylinderGeometry(3.4,3.6,2.4,14).rotateX(pi/2),steel,x*(W/2-7),y*(H/2-7),1)
 // Two strut channels hold it off the column; its conduit goes up beside it.
 for(const y of [-72,72])add(new T.BoxGeometry(230,41,18),steel,0,y,-D-9)
 add(new T.CylinderGeometry(24,24,26,20),pipe,0,H/2+12,-D/2-6);add(new T.CylinderGeometry(13.5,13.5,1700,14),pipe,0,H/2+860,-D/2-6)
 for(const y of [420,1100])add(new T.BoxGeometry(60,24,60),steel,0,y,-D/2-30)
 const c=document.createElement('canvas');c.width=W*8;c.height=H*8;const k=c.getContext('2d');k.scale(8,8);k.textAlign='center';k.textBaseline='middle'
 const plate=(y,w,h,text)=>{k.fillStyle='#f3f3ee';k.beginPath();k.roundRect(W/2-w/2,H/2-y-h/2,w,h,1.6);k.fill();k.strokeStyle='#8d908c';k.lineWidth=.5;k.stroke();k.fillStyle='#191a1a';k.font='bold 9.2px Arial';k.fillText(text,W/2,H/2-y+.4)}
 plate(at.enable+44,78,14,'ENABLE');plate(at.stationStop+40,92,14,'STATION STOP')
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;add(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.5}),0,0,.4).castShadow=false
 const set=hardwareSet(root),made={enable:set.add({id:'enable',kind:'wide'},0,at.enable,'grey'),stationStop:set.add({id:'stationStop',kind:'ruby'},0,at.stationStop,'grey')};set.finish()
 const where=Object.keys(at).map(id=>[{id},0,at[id],34]),mid=V(q.x,P+q.y,q.z)
 return {
  g,
  update(s,mix=1){for(const [id,op] of Object.entries(made))op.head.position.z+=((s.box[id]?op.travel:0)-op.head.position.z)*mix;light(made.enable,s.enableLamp==='on'||s.enableLamp==='flash'&&s.time%1<.5);light(made.stationStop,s.box.stationStop)},
  // The button under the pointer for somebody within an arm's length.
  pick(x,y,cam){return cam.position.distanceTo(mid)<1.6?pickOn(root,where,x,y,cam)?.id??null:null}
 }
}
