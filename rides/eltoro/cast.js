// El Toro's people: engine/cast.js with this ride's seats, rails, box and two
// consoles.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {fitOf,fitted,holdPoints} from './fit.js'
import {buttonAt} from './boxes.js'
import {station,levelAt} from './platform.js'
import {stairs} from './stairs.js'
import {bodyOf} from './guests.js'
import {path as queuePath} from './queue.js'
import {walkTop} from './structure.js'
import {P,PERCAR,SEATS,rowX,seatZ,frame,sAt,marks,crestS,catchHome,joints} from './track.js'
import {op,desk,controls} from './desk.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// ---- The handrails a hand can slide along: straight in plan, u meters from
// one end, top(u) the height of the rail's middle there.
const rails=[]
{
 const add=(x0,z0,x1,z1,top)=>{const l=Math.hypot(x1-x0,z1-z0);rails.push({x:x0,z:z0,ex:(x1-x0)/l,ez:(z1-z0)/l,l,top})}
 for(const st of Object.values(stairs))for(const f of st.flights)for(const e of [-1,1]){const z=f.z+e*(f.w/2+.02),l=(f.n-1)*f.g;if(f.dx>0)add(f.x,z,f.x+l,z,u=>f.y+f.h+f.h*u/f.g+1.02);else add(f.x-l,z,f.x,z,u=>f.y+f.h+f.h*(l-u)/f.g+1.02)}
}
function handrail(f,x,y,z,heading,ahead){
 const sc=f.root.scale,fx=Math.sin(heading),fz=Math.cos(heading),px=x+fx*ahead,pz=z+fz*ahead
 let best=null
 for(const r of rails){
  const dx=px-r.x,dz=pz-r.z,u=dx*r.ex+dz*r.ez;if(u<-.1||u>r.l+.1)continue
  const along=fx*r.ex+fz*r.ez;if(Math.abs(along)<.85)continue
  const nx=u*r.ex-dx,nz=u*r.ez-dz,left=nx*fz-nz*fx,off=Math.abs(left);if(off>.62||best&&off>=best.off)continue
  const top=r.top(u);if(Math.abs(top-1.05-y)>.55)continue
  best={off,d:left>0?1:-1,top,rise:(r.top(Math.min(r.l,u+.25))-r.top(Math.max(0,u-.25)))/.5*Math.sign(along)}
 }
 if(!best)return null
 const {off,d,top,rise}=best,n=Math.hypot(1,rise),axis=V(0,rise/n,1/n)
 return {k:d>0?'L':'R',arm:{hand:V(d*off/sc.x,(top-.005-y)/sc.y,ahead/sc.z),bar:{r:.023,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),elbow:V(d*.7,-.7,-.5),fingers:'grip'}}
}
// A place on the walkway beside the track, out meters to the rider's right.
const beside=(s,out,turn=0)=>{const {p,t}=frame(s),h=Math.atan2(t[0],t[2]),l=Math.hypot(t[0],t[2]);return {x:p[0]-t[2]/l*out,y:p[1]+walkTop,z:p[2]+t[0]/l*out,h:h+turn}}
export function makeCast({world,cam,post,panel,micTop,winchAt}){
 const calls={
  brakes:()=>beside(sAt(-31),-1.5,-pi/2),top:()=>beside(crestS-2,-1.45,-pi/2),foot:()=>beside(catchHome-1,1.4,pi/2),
  switch:()=>beside(sAt((joints[0]+joints[1])/2-1.2),-1.5,-pi/2),winch:()=>winchAt,station:()=>({x:9.4,y:P,z:1.5,h:-pi/2-.6}),
  seat:f=>({x:rowX(Math.floor((f.seat??0)/SEATS))+.2,y:P,z:(f.seat??0)%SEATS?1.2:-1.2,h:(f.seat??0)%SEATS?pi:0}),
  visit:(f,s)=>({x:rowX(Math.floor(s.visit.k/SEATS))+.2,y:P,z:s.visit.k%SEATS?1.2:-1.2,h:s.visit.k%SEATS?pi:0})
 }
 const spot=V()
 return castFor({
  station,P,SEATS:PERCAR*SEATS,levelAt,bodyOf,fitOf,fitted,handrail,climbing:()=>false,holdPoints,calls,
  // Nothing here yet for a lockout, an evacuation or panels out on the ride.
  charger:null,points:{booth:{}},lockSteps:{},outside:new Set(),cabinets:[],cabinetSpot:()=>null,cabinetHandle:()=>null,room:{floor:0},benches:[],
  queueAt:d=>queuePath.at(d),desk:{W:op.W,H:op.H,controls},deskMic:micTop,
  // The operator looks across the half wall at the train: the platform is to
  // their right, the gates and the lift to the left.
  deskHeading:0,deskLooks:[-1.05,-.8,0,-.25,-1.1,.5],atDesk:o=>Math.abs(o.z-station.console.z)<.3&&[station.console,station.desk].some(q=>Math.abs(o.x-q.x)<.42),
  controlSpot:q=>(q.on==='desk'?panel.deskMount:panel.mount).localToWorld(spot.set(q.x,q.y,26)),
  along:u=>.35+.45*u,
  phases:{home:['roll','brake','brakeHold','waitHold','advance'],fast:['main'],top:t=>t.phase==='lift'&&t.s>crestS-24,edge:t=>t.phase==='lift'&&t.s>crestS-4},
  button:id=>buttonAt(id),
  inRow:()=>false,rowHeading:p=>p.z>0?pi:0,socketIn:()=>V()
 },{world,cam,post,panel})
}
