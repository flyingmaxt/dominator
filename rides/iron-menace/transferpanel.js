// The transfer panel: a grey enclosure hung over the exit-side handrail of
// the transfer section, its door toward the track, from the player's two
// photographs: an L of green legend plate at the right of the door with two
// green pilots, a shrouded stop on a yellow square, a button and a black
// selector, and two more buttons under them; two small brown nameplates and a
// key lock on the left. The buttons are guarded 800Ts with green lenses (the
// player). The photograph shows no legible legend: the words here are a best
// guess from common transfer panels.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {light} from './hardware.js'
import {enclosure,operators,pickOn,grey} from './enclosure.js'
import {transferPanel as own} from './equipment.js'

// ops: the ride's operators; box: its enclosure; x0, y0: the top row's first
// column.
export const box={w:1000,h:600,d:300}
export function makeTransferPanel({ops:transferPanel=own,box:size=box,x0=size.w/2-318,y0=size.h/2-105}={}){
 const box=size
 const root=new T.Group(),{add,label,plate,lock}=enclosure(root,box)
 // The pale box on its side and the wall lugs.
 add(new RoundedBoxGeometry(55,130,90,3,8),new T.MeshStandardMaterial({color:0xdfdccb,roughness:.6}),box.w/2+26,-10,-150)
 for(const y of [-1,1])add(new T.BoxGeometry(60,50,14),grey,box.w/2+22,y*(box.h/2-40),-box.d+8)
 label(92,58,(q,w,h)=>{q.fillStyle='#4e4638';q.fillRect(0,0,w,h);q.strokeStyle='#b9ad90';q.strokeRect(2,2,w-4,h-4);q.fillStyle='#e6dcc0';q.font='bold 9px Arial';q.textAlign='center';q.fillText('TRANSFER',w/2,22);q.fillText('TRACK',w/2,34);q.font='6px Arial';q.fillText('LOCAL CONTROL',w/2,47)},-box.w/2+70,box.h/2-54)
 plate(64,18,['480/120 VAC'],x0-88,y0-4);lock(-box.w/2+48,8)
 const {made,xy}=operators(root,add,transferPanel,{x:x0,y:y0,cols:3,rows:3,cells:[[0,0],[1,0],[2,0,true],[1,1],[2,1],[1,2],[2,2]]})
 const where=transferPanel.map(c=>[c,...xy(c),30])
 let stamp=''
 function update(s){
  const q=s.transfer,moving=s.table.moving||!!s.jog,at=s.desk.power&&q.enabled?[s.moveBlock,s.jogBlock(1),s.jogBlock(-1)].map(b=>!b):[],blink=Math.floor(s.time*2.5)%2===0
  const next=[s.desk.power,s.desk.mode,q.enabled,q.estop,q.select,q.move,q.forward,q.reverse,(moving||at.some(Boolean))&&blink,...at].join()
  if(next===stamp)return
  stamp=next
  made.forEach((op,i)=>{
   const id=transferPanel[i].id
   if(op.sel){op.head.rotation.z=(q.select==='ride'?1:-1)*Math.PI/4;return}
   if(id==='power')light(op,s.desk.power)
   if(id==='enabled')light(op,s.desk.power&&s.desk.mode==='transfer'&&q.enabled&&!(moving&&blink))
   // Flashing: it would work now. Steady: held.
   const n=['move','forward','reverse'].indexOf(id);if(n>=0)light(op,at[n]&&(q[id]||blink))
   op.head.position.z=q[id]===true?op.travel:0
  })
 }
 return {root,update,pick:(x,y,cam)=>pickOn(root,where,x,y,cam),
  // Where an operator is in the panel's own space (for hands and labels).
  spot:id=>xy(transferPanel.find(c=>c.id===id))}
}
