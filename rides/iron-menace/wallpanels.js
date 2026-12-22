// The attendant panels, one on the wall in each corner of the station (the
// player): a grey enclosure with Allen-Bradley 800T operators. The E-STOP is
// the operator panel's own, on a yellow plate; the ENABLE is a green
// illuminated mushroom head; the back load panel also has the AIR GATES
// selector. Millimetres, x right, y up, z out of the door, the panel's middle
// at the height of station.panels. Box size and plates are estimates.
// Needs the DOM (canvas textures).
import * as T from 'three'
import {enclosure} from './enclosure.js'
import {hardwareSet,light} from './hardware.js'

// Where each operator sits on the door (mm), and how far its face stands out.
export const wallSpots={estop:88,enable:-52,airGates:-192},wallFace=42
export function makeWallPanel({name,airGates}){
 const g=new T.Group(),root=new T.Group(),near=new T.Group();g.add(root);root.scale.setScalar(.001);root.add(near)
 const hgt=airGates?500:360,cy=airGates?-70:0
 const {add,label,plate,lock}=enclosure(root,{w:176,h:hgt,d:104},0,cy,0,new T.MeshStandardMaterial({color:0xa9adaf,roughness:.42,metalness:.4}))
 plate(112,18,[name],0,hgt/2-20,10.5);lock(70,-hgt/2+26)
 // Conduit up the wall to the roof steel, with its hub on the box.
 const pipe=new T.MeshStandardMaterial({color:0x8b8e90,roughness:.4,metalness:.7})
 add(new T.CylinderGeometry(13.5,13.5,1500-hgt/2,16),pipe,0,hgt/2+(1500-hgt/2)/2,-62);add(new T.CylinderGeometry(22,24,26,8),pipe,0,hgt/2+17,-62)
 // Plates behind the operators: the E-STOP's as on the desk, engraved 800T
 // legends for the rest.
 const words=(q,t,x,y,size,color)=>{q.fillStyle=color;q.font='bold '+size+'px Arial';q.textAlign='center';q.textBaseline='middle';q.fillText(t,x,y)}
 const square=(w,h,bg,fg,text,size,y,more)=>label(w,h,(q,w,h)=>{
  q.fillStyle=bg;q.fillRect(0,0,w,h);q.strokeStyle='#00000055';q.lineWidth=.8;q.strokeRect(.5,.5,w-1,h-1)
  const r=q.createRadialGradient(w/2,h/2+5,12,w/2,h/2+5,38);r.addColorStop(0,'#00000070');r.addColorStop(1,'#00000000');q.fillStyle=r;q.fillRect(0,0,w,h)
  words(q,text,w/2,10,size,fg);more?.(q,w,h)
 },0,y-cy+5)
 square(100,104,'#e6b800','#241f05','E-STOP',11,wallSpots.estop)
 square(100,104,'#17181a','#f2f2ee','ENABLE',11,wallSpots.enable)
 if(airGates)square(100,104,'#17181a','#f2f2ee','AIR GATES',11,wallSpots.airGates,(q,w,h)=>{words(q,'CLOSE',20,28,9,'#f2f2ee');words(q,'OPEN',w-20,28,9,'#f2f2ee')})
 const set=hardwareSet(near)
 const estop=set.add({id:'estop',kind:'mush'},0,wallSpots.estop,'yellow')
 const enable=set.add({id:'enable',kind:'cap',color:'green'},0,wallSpots.enable,'grey')
 const knob=airGates?set.add({id:'airGates',kind:'sel'},0,wallSpots.airGates,'grey'):null
 set.finish()
 near.traverse(o=>{if(o.isMesh)o.castShadow=!o.material.transparent})
 const press=(op,down,mix)=>op.head.position.z+=((down?op.travel:0)-op.head.position.z)*mix
 return {g,near,
  set(q,lit,mix){
   press(estop,q.estop,mix);press(enable,q.enable,mix);light(enable,lit)
   if(knob)knob.head.rotation.z+=((q.airGates?-1:1)*Math.PI/4-knob.head.rotation.z)*mix
  }}
}
