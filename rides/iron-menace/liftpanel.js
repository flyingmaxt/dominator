// The maintenance panel at the top of the lift: two light grey enclosures
// one over the other outside the exit-side handrail, doors toward the track,
// from the front-row video: on the upper one a shrouded stop on a yellow
// square over two guarded green buttons on green, a key lock, a small white
// nameplate and a grey vent; on the lower one an isolator with a red handle
// on a yellow square. No legend can be read: see liftPanel in equipment.js.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {enclosure,operators,pickOn} from './enclosure.js'
import {light} from './hardware.js'
import {liftPanel} from './equipment.js'

export const box={w:1000,h:600,d:380}
// The lower cabinet: the camera sees it a little further up the deck.
export const lower={x:-250,y:-760,z:340,w:900,h:560,d:240}
const x0=190,y0=205,handle={id:'isolator',kind:'isolator',label:'LIFT DRIVES\nISOLATOR'}
const hx=lower.x-lower.w*.29,hy=lower.y+lower.h*.24
export function makeLiftPanel(){
 const root=new T.Group(),up=enclosure(root,box),low=enclosure(root,lower,lower.x,lower.y,lower.z)
 const vent=(e,w,h,x,y)=>e.label(w,h,(q,w,h)=>{q.fillStyle='#8f9596';q.fillRect(0,0,w,h);q.fillStyle='#7c8283';for(let i=4;i<h;i+=6)q.fillRect(3,i,w-6,2)},x,y)
 vent(up,100,62,-box.w/2+62,box.h/2-46);up.plate(96,34,['LIFT','LOCAL CONTROL'],0,box.h/2-108,9);up.lock(-box.w/2+48,40)
 up.add(new RoundedBoxGeometry(40,64,70,3,8),new T.MeshStandardMaterial({color:0xe4e4de,roughness:.55}),box.w/2+20,40,-120)
 vent(low,100,62,lower.w/2-62,lower.h/2-46);low.plate(108,34,['LIFT CHAIN','CREST DRIVES'],-20,lower.h/2-104,9);low.lock(-lower.w/2+42,lower.h*.1)
 const {made,xy}=operators(root,up.add,liftPanel,{x:x0,y:y0,cols:1,rows:3,cells:[[0,0,true],[0,1],[0,2]]})
 // The isolator: O up, I across, on its yellow square.
 low.label(104,104,(q,w,h)=>{q.fillStyle='#e6b800';q.fillRect(0,0,w,h);q.fillStyle='#241f05';q.font='bold 13px Arial';q.textAlign='center';q.textBaseline='middle';q.fillText('O',w/2,9);q.fillText('OFF',w/2+24,9);q.fillText('I',w-8,h/2);q.font='bold 8px Arial';q.fillText('ISOLATOR',w/2,h-8)},-lower.w*.29,lower.h*.24)
 const red=new T.MeshStandardMaterial({color:0xb3141a,roughness:.35,metalness:.05}),knob=new T.Group();knob.position.set(hx,hy,lower.z);knob.userData.keep=true;root.add(knob)
 const part=(g,z)=>{const o=new T.Mesh(g,red);o.position.z=z;o.castShadow=true;knob.add(o)}
 part(new T.CylinderGeometry(33,35,22,40).rotateX(Math.PI/2),12);part(new RoundedBoxGeometry(17,64,30,3,6),36)
 const where=[...liftPanel.map(c=>[c,...xy(c),40]),[handle,hx,hy,62]]
 let turned=null
 function update(s){
  const q=s.crest,blink=Math.floor(s.time*2.5)%2===0
  // Flashing: it would work now. Steady: held.
  made.forEach((op,i)=>{const id=liftPanel[i].id;op.head.position.z=q[id]?op.travel:0;if(id!=='estop')light(op,!s.liftJogBlock(id==='forward'?1:-1)&&(q[id]||blink))})
  if(turned!==q.isolated){turned=q.isolated;knob.rotation.z=q.isolated?0:-Math.PI/2}
 }
 return {root,update,pick:(x,y,cam)=>pickOn(root,where,x,y,cam),spot:id=>id==='isolator'?[hx,hy]:xy(liftPanel.find(c=>c.id===id))}
}
