// The four station panels at the edge of the middle platform, after the
// photograph of RIGHT STATION 1's: a stainless box with a hinged lid on a
// gray post, to its left the small one with the E-STOP, and beyond that a box
// with a microphone on a green post. The way it leans is an estimate.
// Millimeters on the box: x to the operator's right, y up the lid, z out of it.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {P,docks} from './track.js'
import {station} from './layout.js'
import {box,buttons} from './desk.js'
import {texture,brushed,legend} from './panel.js'
import {cy,prep} from '../../engine/along.js'

const pi=Math.PI,lean=.62,high=1.12,V=(...a)=>new T.Vector3(...a),turn=d=>d.side>0?pi:0
const poseOf=d=>{const q=station.panels[d.id].at;return new T.Matrix4().compose(V(q.x,P+high,q.z),new T.Quaternion().setFromEuler(new T.Euler(-lean,turn(d),0,'YXZ')),V(1,1,1))}
// A button's face in the world and the way it is pressed.
export function buttonAt(id,button){
 const m=poseOf(docks.find(d=>d.id===id)),b=buttons.find(q=>q.id===button)??buttons[0],n=V(0,0,1).transformDirection(m)
 return {p:V(b.x/1000,b.y/1000,b.id==='estop'?.04:.036).applyMatrix4(m),into:n.negate()}
}
export const micAt=d=>{const q=station.panels[d.id].at;return V(q.x-d.side*(-.44)*1,P+1.2,q.z+.02*d.side)}
export function makeBoxes(world){
 const steel=new T.MeshStandardMaterial({color:0xb4b5b5,roughness:.36,metalness:.8}),gray=new T.MeshStandardMaterial({color:0x9ba19f,roughness:.5,metalness:.3}),green=new T.MeshStandardMaterial({color:0x1f5a45,roughness:.5,metalness:.1}),dark=new T.MeshStandardMaterial({color:0x17181a,roughness:.55}),W=box.W,H=box.H,e=box.side,k=5
 return docks.map(d=>{
  const g=new T.Group();g.applyMatrix4(poseOf(d));g.scale.setScalar(.001);g.userData.keep=true;world.add(g)
  const add=(geo,m,x,y,z,p=g)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
  const name=(d.side>0?'RIGHT':'LEFT')+' STATION ',say=t=>t.replace('{S}',name+d.n).replace('{B}',name+'1 & 2').split('\n')
  add(new RoundedBoxGeometry(W-10,H-8,box.D-8,3,3),steel,0,3,-box.D/2-5);add(new RoundedBoxGeometry(W,H,7,3,2.6),steel,0,0,-3.6);add(new RoundedBoxGeometry(W-18,10,60,2,2),steel,0,H/2-2,-48)
  add(new T.PlaneGeometry(W-5,H-5),new T.MeshStandardMaterial({map:texture((W-5)*k,(H-5)*k,(c,w,h)=>{
   brushed(c,w,h,'#b7b5b0',31+d.i);for(const b of buttons)if(b.id!=='estop')legend(c,k,w/2+b.x*k,h/2-b.y*k,{lines:say(b.label),under:b.under?.split('\n')??[],w:b.under?61:53,up:b.under?33:23.5,down:b.under?39:28,px:4.1})
  }),roughness:.4,metalness:.4}),0,0,.1).castShadow=false
  // Hinge along the bottom, screws at the top, the straps to the small box.
  const hinge=add(cy(3.2,W-8,'x',0,0,0,12),steel,0,-H/2-1.5,-3);hinge.castShadow=false;for(let i=0;i<9;i++)add(new T.BoxGeometry(1,7,7.4),dark,-W/2+18+i*(W-36)/8,-H/2-1.5,-3).castShadow=false
  for(const x of [-140,140]){const s=add(cy(5,3,'z',0,0,0,16),steel,x,90,.6);s.castShadow=false;add(new T.BoxGeometry(8,1.2,.6),dark,x,90,2.2).castShadow=false}
  add(new RoundedBoxGeometry(e.W,e.H,64,3,4),steel,e.x,e.y,-38);add(new RoundedBoxGeometry(e.W+3,e.H+3,5,3,2.2),steel,e.x,e.y,-2.8)
  for(const x of [-31,31])for(const y of [-33,33]){add(cy(4.6,3,'z',0,0,0,14),steel,e.x+x,e.y+y,.6).castShadow=false}
  add(new T.PlaneGeometry(51,51),new T.MeshStandardMaterial({roughness:.5,map:texture(255,255,(c,w,h)=>{c.fillStyle='#a92a26';c.fillRect(0,0,w,h);c.fillStyle='#e6cbc8';c.font='21px "Arial Narrow", Arial';c.textAlign='center';c.fillText('EMERGENCY STOP',w/2,24,w-16)})}),e.x+1,e.y+2,.2).castShadow=false
  add(cy(9,48,'x',0,0,0,14),gray,-158,-12,-40);for(const y of [22,-34])add(new T.BoxGeometry(48,9,5),steel,-158,y,-66)
  const set=hardwareSet(g),made=buttons.map(b=>({b,op:set.add(b,b.x,b.y,b.id==='estop'?'red':'grey')}));set.finish()
  // Posts and feet, upright under the leaning boxes.
  const q=station.panels[d.id].at,out=new T.Group();out.position.set(q.x,P,q.z);out.rotation.y=turn(d);world.add(out)
  const up=(m,x,z,w,h)=>{add(new T.BoxGeometry(w,h,w),m,x,h/2,z,out);add(new T.BoxGeometry(w*2.4,.012,w*2.4),m,x,.006,z,out)}
  up(gray,0,-.05,.076,high-.08)
  // The microphone's box.
  up(green,-.47,-.03,.06,1.02);add(new RoundedBoxGeometry(.15,.2,.1,3,.008),green,-.47,1.1,-.03,out);add(cy(.018,.02,'y',0,0,0,14),dark,-.47,1.2,-.03,out)
  {const o=new T.Mesh(prep([cy(.006,.19,'y',0,.095,0,8),cy(.017,.05,'y',0,.2,0,16,.014)]),dark);o.position.set(-.47,1.2,-.03);o.rotation.x=.35;o.castShadow=true;out.add(o)}
  return {g,set(L,D,press,mix,beat){for(const {b,op} of made){
   const lit=L[b.id]==='on'||L[b.id]==='flash'&&beat;light(op,lit)
   if(op.sel){op.head.rotation.z+=((D.gates==='open'?-.62:.62)-op.head.rotation.z)*mix;continue}
   op.head.position.z+=((b.id==='estop'?D.estop:press===b.id)?op.travel-op.head.position.z:-op.head.position.z)*mix
  }}}
 })
}
