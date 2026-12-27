// The chain link round Jersey Devil Coaster's ride area, the cage at the block
// brake's stairs and every gate with its lock, in three.js (engine/gateworks.js).
// Where they are and how they work is fences.js and gates.js.
import * as T from 'three'
import {fences,pieces,gates,gateById,cage} from './fences.js'
import {bay,P} from './track.js'
import {shop} from './defects.js'
import {makeGateworks as build} from '../../engine/gateworks.js'

const pi=Math.PI
const signs=[['mcbr','BLOCK BRAKE'],['drive','LIFT DRIVE'],['back','RIDE AREA'],['lift','LIFT WALKWAY'],['rear','TRANSFER · BRAKES'],['cage','STAIRS TO MCBR'],['road','SERVICE ROAD'],['truck','TRUCK GATE']]
export function makeGateworks({world,st,S}){
 const {B,beam,canvasTex}=st
 return build({world,st,S,fences,pieces,gates,gateById,signs,extra({root,live,panel,coal,black}){
 // ---- The cage round the foot of the spiral stairs: steel frames, mesh, a
 // roof of bars over the first turn so that nobody climbs in from outside.
 {
  const {x0,x1,z0,z1,h}=cage,g=gateById.cage,a=g.hinge[0],b=g.latch[0]
  for(const l of [[[a,z1],[x0,z1],[x0,z0],[x1,z0],[x1,z1],[b,z1]]]){panel(world,l,.06,h);for(let i=1;i<l.length;i++){for(const y of [.06,h/2,h])beam(root,coal,[l[i-1][0],y,l[i-1][1]],[l[i][0],y,l[i][1]],.045,.045)}}
  for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1],[a,z1],[b,z1]])beam(root,coal,[x,0,z],[x,h,z],.06,.06);beam(root,coal,[a,g.h+.03,z1],[b,g.h+.03,z1],.05,.05);beam(root,coal,[a,h,z1],[b,h,z1],.045,.045);panel(world,[[a,z1],[b,z1]],g.h+.03,h)
 }
 // Fixed posts of the gates between the platform's bollards and their rails.
 for(const id of ['lift','rear']){const g=gateById[id],x=g.at[0],z1=id==='lift'?1.72:2;for(const z of [g.hinge[1]+.03,g.latch[1]-.03])beam(root,coal,[x,P,z],[x,P+1.12,z],.05,.05);for(const y of [1.05,.9,.12])beam(root,coal,[x,P+y,g.hinge[1]+.03],[x,P+y,z1],.034,.034,{round:true});for(let z=g.hinge[1]+.13;z<z1-.04;z+=.11)beam(root,coal,[x,P+.12,z],[x,P+.9,z],.015,.015,{round:true,shadow:false})}
 // The frame of the storage building's door and its sign.
 {
  const {z,w,h}=shop.door,x=bay.x+.02;for(const k of [-1,1])B(root,black,x,h/2,z+k*(w/2+.03),.1,h+.06,.055);B(root,black,x,h+.03,z,.1,.055,w+.115)
  const t=canvasTex(320,200,(g,W,H)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,58);g.fillStyle='#fff';g.font='900 40px Arial';g.textAlign='center';g.fillText('AUTHORIZED',W/2,43);g.fillStyle='#1b1b1b';g.font='700 30px Arial';g.fillText('MAINTENANCE',W/2,102);g.fillText('PERSONNEL ONLY',W/2,138);g.font='600 20px Arial';g.fillText('Train storage 1 – 4',W/2,176)})
  const q=live.find(q=>q.g.id==='stores'),o=new T.Mesh(new T.PlaneGeometry(.4,.25),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(w/2,1.5,q.face*.026);o.rotation.y=q.face>0?0:pi;q.leaves[0].add(o)
 }
 }})
}
