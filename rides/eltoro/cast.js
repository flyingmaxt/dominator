// El Toro's people: engine/cast.js with this ride's seats, rails, box and two
// consoles.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {handrails,railFrom} from '../../engine/handrail.js'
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
// ---- The handrails a hand can slide along: engine/handrail.js.
const rails=[]
{
 const add=(...a)=>rails.push(railFrom(...a))
 for(const st of Object.values(stairs))for(const f of st.flights)for(const e of [-1,1]){const z=f.z+e*(f.w/2+.02),l=(f.n-1)*f.g;if(f.dx>0)add(f.x,z,f.x+l,z,u=>f.y+f.h+f.h*u/f.g+1.02);else add(f.x-l,z,f.x,z,u=>f.y+f.h+f.h*(l-u)/f.g+1.02)}
}
const handrail=handrails(rails)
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
