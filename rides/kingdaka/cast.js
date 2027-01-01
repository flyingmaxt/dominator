// Ka's people: engine/cast.js with this ride's seats, rails, station panels
// and the launch panel upstairs.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {handrails,railFrom} from '../../engine/handrail.js'
import {fitOf,fitted,holdPoints} from './fit.js'
import {buttonAt} from './boxes.js'
import {station,stairs,levelAt,seatSpot,inBooth} from './layout.js'
import {bodyOf} from './guests.js'
import {path as queuePath} from './queue.js'
import {drum,floorY} from './winch.js'
import {P,docks,tyreSets,sensors,frame,launch,ground,top,sAt} from './track.js'
import {desk,controls} from './desk.js'
import {cabinets,cabinetSpot,room} from './outside.js'
import {points,lockSteps,outside} from './lockout.js'
import {standAt,pointById} from './defects.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
const rails=Object.values(stairs).flatMap(f=>[-1,1].map(e=>{
 const v=e*(f.w/2+.03),x=f.foot[0]+f.uz*v,z=f.foot[1]-f.ux*v
 return railFrom(x,z,x+f.ux*f.l,z+f.uz*f.l,u=>f.foot[2]+f.h*(u/f.g+.5)+1.05)
}))
// On the ground beside the track, out meters from its middle, facing it.
const beside=(s,side,out)=>{const {p,t}=frame(s,side),l=Math.hypot(t[0],t[2]),x=p[0]-t[2]/l*out,z=p[2]+t[0]/l*out;return {x,z,y:ground(x,z),h:Math.atan2(p[0]-x,p[2]-z)}}
const reach=s=>({...s,stand:s.stand??false,low:!s.stand})
export function makeCast({world,cam,post,panel,micTop,cabinet}){
 // By a part of the ride: on the platform where it lies in the station.
 const at=q=>{
  const side=q.side??1,x=q.x
  if(x>station.rear&&x<station.front&&q.s<sAt(station.front))return {x,z:side*(station.middle-.35),y:P,h:side>0?0:pi,low:true}
  return reach(beside(q.s,side,1.5))
 }
 const calls={
  brakes:f=>{const q=[...tyreSets,...sensors].find(q=>q.id===f.part);return at(q??sensors[0])},
  front:()=>reach(beside(sAt(18.6),1,1.6)),rear:()=>reach(beside(sAt(-19.4),1,1.6)),
  launch:()=>reach(beside(launch.home-1,1,1.35)),pulleys:()=>reach(beside(launch.stop-6,1,1.4)),
  room:()=>({...cabinetSpot('plc'),h:0}),
  // Beside the transfer piece, between the storage track and the launch track.
  transfer:(f,s)=>{const q=standAt(s,pointById.table,pointById.table.items[0]);return {x:q.x,z:q.z,y:q.y,h:q.heading,low:true}},
  winch:()=>({x:drum.x-2.1,z:drum.z+3.1,y:floorY,h:pi*.62}),
  // The mast's plug: up on the platform under the crown.
  tower:()=>({x:315.4,y:126.22,z:-9.3,h:pi*.5,stand:true}),
  seat:(f,s)=>{const D=s.docks.find(d=>d.train?.id===f.train);return D?{...seatSpot(D,f.seat,'panel'),y:P,h:D.side>0?0:pi}:null}
 }
 const spot=V()
 return castFor({
  station:{...station,
   // The one at the gates shows the thumb to the one with the panel across the
   // train; signs for the whole ride go up to the booth.
   signalTo:c=>c.post==='gates'?station.panels[docks[c.dock].id].spot:null},
  P,SEATS:4,levelAt,bodyOf,fitOf,fitted,handrail:handrails(rails,.026),climbing:()=>false,holdPoints,calls,
  charger:null,points,lockSteps,outside,cabinets,cabinetSpot,cabinetHandle:cabinet,cabinetHeading:0,room,benches:[],
  player:(s,mode)=>s.role==='maintenance'&&mode!=='mech'?s.fitter:null,
  queueAt:d=>queuePath.at(d),desk:{W:desk.W,H:desk.H,controls},deskMic:micTop,
  // The operator looks out along the launch track; behind them the platforms.
  deskHeading:station.console.face,deskLooks:[0,.2,-.3,.5,-1.2,1.2],atDesk:o=>inBooth(o.x,o.z)&&Math.abs(o.x-station.console.x)<.35&&Math.abs(o.z-station.console.z)<.45,
  controlSpot:q=>panel.mount.localToWorld(spot.set(q.x,q.y,26)),
  along:u=>.32+.4*u,
  phases:{docked:'dock',slow:['out','ready','seq','settle','brakes','held'],home:['brakes','held','home','advance'],fast:['run','free'],top:t=>t.phase==='free'&&t.v>0&&t.s>top-60&&t.s<top+4,edge:t=>t.phase==='free'&&t.s>top-14&&t.s<top+16},
  button:buttonAt,inRow:()=>false,rowHeading:p=>p.z>0?pi:0,socketIn:()=>V()
 },{world,cam,post,panel})
}
