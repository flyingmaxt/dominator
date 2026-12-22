// The transfer panel: a grey enclosure hung over the exit-side handrail of
// the transfer section, its door toward the track, from the player's two
// photographs: an L of green legend plate at the right of the door with two
// green pilots, a shrouded stop on a yellow square, a black button and a
// black selector, and two more black buttons under them; two small brown
// nameplates and a key lock on the left. The photograph shows no legible
// legend: the words here are a best guess from common transfer panels.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from './hardware.js'
import {transferPanel} from './equipment.js'

// Millimetres, x right, y up, z out of the door.
export const box={w:1000,h:600,d:300}
const grid=98,plateX=box.w/2-318,plateY=box.h/2-105   // the top row's first column
const xy=c=>[plateX+c.col*grid,plateY-c.row*grid]
export function makeTransferPanel(){
 const root=new T.Group()
 const grey=new T.MeshStandardMaterial({color:0xdadddd,roughness:.42,metalness:.25}),darkM=new T.MeshStandardMaterial({color:0x303336,roughness:.5,metalness:.3})
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 add(new RoundedBoxGeometry(box.w,box.h,box.d-24,3,6),grey,0,0,-box.d/2-8)
 add(new RoundedBoxGeometry(box.w-6,box.h-6,20,3,5),grey,0,0,-10)
 // The rain lip over the door, wall lugs, the pale box on its side.
 add(new RoundedBoxGeometry(box.w+14,8,box.d+18,2,3),grey,0,box.h/2+3,-box.d/2+4)
 add(new RoundedBoxGeometry(55,130,90,3,8),new T.MeshStandardMaterial({color:0xdfdccb,roughness:.6}),box.w/2+26,-10,-150)
 for(const y of [-1,1])add(new T.BoxGeometry(60,50,14),grey,box.w/2+22,y*(box.h/2-40),-box.d+8)
 // The painted door: plates, legends, nameplates.
 const k=3,canvas=document.createElement('canvas');canvas.width=(3*grid)*k;canvas.height=(3*grid)*k
 const g=canvas.getContext('2d');g.scale(k,k)
 const cell=(c,r,color)=>{g.fillStyle=color;g.fillRect(c*grid,r*grid,grid+.5,grid+.5)}
 cell(0,0,'#05604c');cell(1,0,'#05604c');cell(2,0,'#e6b800')
 for(const r of [1,2])for(const c of [1,2])cell(c,r,'#05604c')
 g.strokeStyle='#00000055';g.lineWidth=.8
 for(const [c,r] of [[0,0],[1,0],[2,0],[1,1],[2,1],[1,2],[2,2]])g.strokeRect(c*grid+.5,r*grid+.5,grid-1,grid-1)
 g.textAlign='center';g.textBaseline='middle'
 for(const c of transferPanel){
  const x=(c.col+.5)*grid,y=(c.row+.5)*grid
  const sh=g.createRadialGradient(x,y,12,x,y,36);sh.addColorStop(0,'#00000080');sh.addColorStop(1,'#00000000');g.fillStyle=sh;g.fillRect(x-40,y-40,80,80)
  g.fillStyle=c.id==='estop'?'#241f05':'#f0f5f2';g.font='bold 8px Arial'
  if(c.kind==='sel'){g.fillText('RIDE',x-29,y-34);g.fillText('STORAGE',x+24,y-34)}
  else{const l=c.label.split('\n');l.forEach((t,i)=>g.fillText(t,x,y-(l.length>1?41:38)+i*9.5+(l.length>1?0:0)))}
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const face=add(new T.PlaneGeometry(3*grid,3*grid),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.55}),plateX+grid,plateY-grid,.7)
 face.castShadow=false
 const label=(w,h,draw,x,y)=>{const c=document.createElement('canvas');c.width=w*6;c.height=h*6;const q=c.getContext('2d');q.scale(6,6);draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const o=add(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}),x,y,.9);o.castShadow=false}
 label(92,58,(q,w,h)=>{q.fillStyle='#4e4638';q.fillRect(0,0,w,h);q.strokeStyle='#b9ad90';q.strokeRect(2,2,w-4,h-4);q.fillStyle='#e6dcc0';q.font='bold 9px Arial';q.textAlign='center';q.fillText('TRANSFER',w/2,22);q.fillText('TRACK',w/2,34);q.font='6px Arial';q.fillText('LOCAL CONTROL',w/2,47)},-box.w/2+70,box.h/2-54)
 label(64,18,(q,w,h)=>{q.fillStyle='#f3f3ef';q.fillRect(0,0,w,h);q.fillStyle='#20201e';q.font='bold 8px Arial';q.textAlign='center';q.fillText('480/120 VAC',w/2,12)},plateX-88,plateY-4)
 // Quarter-turn lock.
 const lock=new T.Mesh(new T.CylinderGeometry(12,13,8,24).rotateX(Math.PI/2),darkM);lock.position.set(-box.w/2+48,8,3);root.add(lock)
 const slot=new T.Mesh(new T.BoxGeometry(3,13,3),grey);slot.position.set(-box.w/2+48,8,7);root.add(slot)
 const set=hardwareSet(root),ops=transferPanel.map(c=>set.add(c.kind==='mush'?{...c,shroud:true}:c,...xy(c),c.id==='estop'?'yellow':'green'))
 set.finish()
 let stamp=''
 function update(s){
  const q=s.transfer,moving=s.table.moving||!!s.jog,blink=Math.floor(s.time*2.5)%2===0
  const next=[s.desk.power,s.desk.mode,q.enabled,q.estop,q.select,q.move,q.forward,q.reverse,moving&&blink].join()
  if(next===stamp)return
  stamp=next
  ops.forEach((op,i)=>{
   const id=transferPanel[i].id
   if(op.sel){op.head.rotation.z=(q.select==='ride'?1:-1)*Math.PI/4;return}
   if(id==='power')light(op,s.desk.power)
   if(id==='enabled')light(op,s.desk.power&&s.desk.mode==='transfer'&&q.enabled&&!(moving&&blink))
   op.head.position.z=q[id]===true?op.travel:0
  })
 }
 const ray=new T.Raycaster()
 // The operator under a point (normalised device coordinates): the head hit,
 // or the nearest one on its plate.
 function pick(x,y,cam){
  ray.setFromCamera(new T.Vector2(x,y),cam)
  const h=ray.intersectObject(root,true)[0]
  if(!h)return null
  const p=root.worldToLocal(h.point.clone())
  let best=null,bd=30
  for(const c of transferPanel){const [cx,cy]=xy(c),d=Math.hypot(p.x-cx,p.y-cy);if(d<bd){bd=d;best=c}}
  return best&&best.kind!=='pilot'?best:null
 }
 // Where an operator stands in the panel's own space (for hands and labels).
 const spot=id=>xy(transferPanel.find(c=>c.id===id))
 return {root,update,pick,spot}
}
