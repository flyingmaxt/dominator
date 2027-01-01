// The chain link round what trains run through low at Kingda Ka, every gate
// with its lock, and the two cages, in three.js (engine/gateworks.js). Where
// they are and how they work is fences.js, gates.js and outside.js; the nets
// and the bamboo are in grounds.js.
import * as T from 'three'
import {fences,pieces,gates,gateById,heights} from './fences.js'
import {cage,shop,hall,hoist} from './outside.js'
import {P,ground} from './track.js'
import {makeGateworks as build} from '../../engine/gateworks.js'

const pi=Math.PI,near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const signs=[['front','FRONT SWITCH'],['frontX','FRONT SWITCH'],['rear','REAR SWITCH'],['rearX','REAR SWITCH'],['right','LAUNCH TRACK'],['launch','LAUNCH TRACK'],['brakes','BRAKES · TURN'],['cage','STEPS TO BRAKES'],['yard','TRAIN STORAGE'],['crew','CREW ONLY'],['mid','LAUNCH TRACK'],['road','SERVICE ROAD'],['lake','SERVICE ROAD'],['lift','TOWER HOIST']]
export function makeGateworks({world,st,S}){
 const {B,beam,canvasTex}=st,{navyS}=S
 return build({world,st,S:{...S,meshM:st.link('#7d8486','#3a3e40'),steelM:S.grey},fences,pieces,gates,gateById,signs,ground,extra({root,live,panel,coal}){
  const bar=(p,q,y,r=.045)=>beam(root,coal,[p[0],y,p[1]],[q[0],y,q[1]],r,r),post=(p,y,h)=>beam(root,coal,[p[0],y-.05,p[1]],[p[0],y+h,p[1]],.06,.06)
  const side=(p,q,y,lo,h)=>{if(near(p,q)<.04)return;const n=Math.max(1,Math.round(near(p,q)/1.3)),at=i=>[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n];panel(root,[p,q],lo,h,false,[y,y]);for(const k of [lo,(lo+h)/2,h])bar(p,q,y+k);for(let i=1;i<n;i++)post(at(i),y,h)}
  // ---- The cage round the foot of the steps to the brake walkway: mesh on
  // steel frames, bars over it; the side where the steps go up is open.
  {
   const {pts,h,y}=cage,g=gateById.cage,[u,v]=near(pts[2],g.hinge)<near(pts[2],g.latch)?[g.hinge,g.latch]:[g.latch,g.hinge]
   side(pts[0],pts[1],y,.06,h);side(pts[1],pts[2],y,.06,h);side(pts[2],u,y,.06,h);side(v,pts[3],y,.06,h);for(const p of [...pts,u,v])post(p,y,h);bar(u,v,y+g.h+.03,.05);bar(u,v,y+h);side(u,v,y,g.h+.05,h)
   for(let k=1;k<7;k++){const t=k/7,x=pts[1][0]+(pts[0][0]-pts[1][0])*t;bar([x,pts[1][1]],[x,pts[2][1]],y+h,.022)}
   B(root,S.concrete,(pts[0][0]+pts[1][0])/2,y-.16,(pts[0][1]+pts[3][1])/2,pts[1][0]-pts[0][0]+.2,.3,pts[0][1]-pts[3][1]+.2)
  }
  // ---- Round the foot of the hoist, higher than anybody reaches, the mast
  // standing in its back.
  {
   const w=hoist.half+.3,y=hoist.low,h=2.6,{x,z}=hoist,g=gateById.lift,f=z+w+.04,[u,v]=g.hinge[0]<g.latch[0]?[g.hinge,g.latch]:[g.latch,g.hinge],l=[x-w,z-w],r=[x+w,z-w],a=[x-w,f],b=[x+w,f]
   side(l,a,y,.06,h);side(r,b,y,.06,h);side(a,u,y,.06,h);side(v,b,y,.06,h);for(const p of [l,r,a,b,u,v])post(p,y,h);bar(u,v,y+g.h+.03,.05);side(u,v,y,g.h+.05,h)
   B(root,S.concrete,x,y-.32,z+.02,2*w+.3,.62,2*w+.3)
  }
  // ---- Beside the gates at the platform's ends: a post either side.
  for(const id of ['front','frontX','rear','rearX']){const g=gateById[id];for(const [x,z] of [g.hinge,g.latch]){const k=Math.sign(z-g.at[1])*.025;beam(root,coal,[x,P,z+k],[x,P+1.12,z+k],.05,.05);B(root,coal,x,P+.006,z+k,.12,.012,.12)}}
  // ---- The gates in the nets hang on tall posts of their own.
  for(const g of gates)if(g.fence&&fences[g.fence].kind==='net')for(const [x,z] of [g.hinge,g.latch]){const d=near([x,z],g.at),px=x+(x-g.at[0])/d*.035,pz=z+(z-g.at[1])/d*.035;beam(root,S.zinc,[px,g.y-.1,pz],[px,g.y+heights.mesh+.08,pz],.076,.076,{round:true})}
  // ---- Steel frames round the doors of the workshop and the winch hall, what
  // is behind them on the leaf.
  for(const [id,x,{z,w,h},y,title,line] of [['stores',shop.x0,shop.door,shop.low,'WORKSHOP','KINGDA KA MAINTENANCE'],['hall',hall.x0,hall.door,hall.y,'WINCH HALL','HEARING PROTECTION REQUIRED']]){
   const d=id==='hall'?.24:.16,cx=x+(id==='hall'?0:.05);for(const k of [-1,1])B(root,navyS,cx,y+h/2,z+k*(w/2+.03),d,h+.06,.055);B(root,navyS,cx,y+h+.03,z,d,.055,w+.115);B(root,S.zinc,cx,y+.004,z,d,.012,w)
   const t=canvasTex(320,200,(g,W,H)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,W,H);g.fillStyle=id==='hall'?'#c4161c':'#12397f';g.fillRect(0,0,W,62);g.fillStyle='#fff';g.font='900 40px Arial';g.textAlign='center';g.fillText(title,W/2,46,W-20);g.fillStyle='#1b1b1b';g.font='700 25px Arial';g.fillText(line,W/2,108,W-24);g.fillText('AUTHORIZED PERSONNEL ONLY',W/2,152,W-24)})
   const q=live.find(q=>q.g.id===id),o=new T.Mesh(new T.PlaneGeometry(.4,.25),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(w/2,1.5,q.face*.026);o.rotation.y=q.face>0?0:pi;q.leaves[0].add(o)
   const l=new T.Mesh(new T.BoxGeometry(.1,.1,.22),new T.MeshStandardMaterial({color:0xfff3d6,emissive:0xffe2a8,emissiveIntensity:1.1}));l.position.set(x-.14,y+h+.2,z);root.add(l)
  }
 }})
}
