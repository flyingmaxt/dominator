// Platform travel, in metres. Simulation and renderer share one route per
// guest so waiting for a gate actually stops their feet on its approach.
import {route} from '../../engine/line.js'

export const seatedAt=.72,standingAt=.32
function path(points){
 points=points.filter((q,i)=>!i||Math.hypot(q[0]-points[i-1][0],q[1]-points[i-1][1])>1e-6)
 const r=route(points.reverse(),()=>.38)
 return {length:r.total,at:d=>r.at(r.total-d)}
}
const speed=p=>(p.pace||1.5)*(p.assistance?.74:1)
// Where each guest of a group waits outside load position k's entry gate:
// two abreast, two deep, facing the gate.
export const rowSpot=(gx,j,fence)=>[gx+(j%2?.3:-.3),-fence-1.25-(j>>1)*.6]
// The height marker stands outside the fence between the first two gates.
export const markerSpot=(fence,gates)=>[(gates[0]+gates[1])/2,-fence-1.15]
// From the queue head to a place in the row at a gate, behind the rows
// already standing there.
export function toRow(s,p,gx,j,fence){
 const q=s.line.path.at(0)
 const from=p.fastLane?s.line.fastSpot(p.d):s.line.path.at(p.d)
 const [sx,sz]=rowSpot(gx,j,fence),lane=-fence-2.1
 const pts=[[from.x,from.z]]
 if(p.d>.1)pts.push([q.x,from.z])
 pts.push([q.x,lane],[sx,lane],[sx,sz])
 const r=path(pts)
 return {...r,d:0,v:0,speed:speed(p)}
}
export function rowWalk(row,h){
 for(const g of row.guests)walk(g.r,h,g.r.length)
}
export const rowArrived=row=>row.guests.every(g=>g.r.d>=g.r.length)
// From a place in the row through the entry gate to the seat.
export function approach(s,x,gx,z,fence,from,gates){
 const p=x.p
 const pts=[from,[gx,-fence-.95]]
 let r,markerAt
 if(s.marker?.p===p){
  const mark=markerSpot(fence,gates)
  const before=path([from,mark]),after=path([mark,[gx,-fence-.95],[gx,z]])
  markerAt=before.length
  r={length:before.length+after.length,at:d=>d<markerAt?before.at(d):after.at(d-markerAt)}
 }else r=path([...pts,[gx,z]])
 x.inbound={...r,markerAt,gate:r.length-z-fence,d:0,v:0,speed:speed(p)}
 x.outbound=null
 x.sit=x.leave=0
 x.sitTime=1.75+p.fear*.85+(p.assistance?1.4:0)
}
// A closing gate waits while a guest is inside its sweep. A guest on the
// approach waits outside the sweep until that gate is fully open again.
export function crossing(cars,side){
 for(const c of cars)if(c.mode==='held')for(const x of c.seats){
  if(!x.p)continue
  const r=side==='entry'?!x.p.rode&&x.inbound:x.p.rode&&x.outbound
  if(r&&r.d>r.gate-(side==='entry'?.42:1.32)&&r.d<r.gate+(side==='entry'?1.32:.42))return true
 }
 return false
}
function walk(r,h,limit){
 const gap=Math.max(0,Math.min(limit,r.length)-r.d)
 r.v=Math.min(r.speed,r.v+2.9*h,Math.sqrt(5.8*gap))
 r.d+=Math.min(gap,r.v*h)
 if(gap<.0001){r.d=Math.min(limit,r.length);r.v=0}
}
export function enter(s,c,x,i,h){
 const r=x.inbound
 if(!r||x.sit>=seatedAt){
  x.sit=Math.min(1,x.sit+h*(r?1-seatedAt:1)/x.sitTime)
  return
 }
 let limit=r.length
 if(s.marker?.p===x.p)limit=r.markerAt
 if((!s.entry||s.gates.entry<1)&&r.d<=r.gate-.42)limit=Math.min(limit,r.gate-.42)
 // Guests enter far seat first. Preserve headway through the gate even
 // when the guest in front is slower or stops for a measurement.
 for(let j=i-1;j>=0;j--){
  const a=c.seats[j]
  if(!a.p||a.p.rode||!a.inbound)continue
  limit=Math.min(limit,r.gate+(a.inbound.d-a.inbound.gate)-.63)
  break
 }
 walk(r,h,Math.max(r.d,limit))
 if(s.marker?.p===x.p&&r.d>=r.markerAt&&s.marker.at==null)s.marker.at=s.time
 x.sit=r.d>=r.length?seatedAt:seatedAt*r.d/r.length
}
export function leave(s,c,x,i,h,gx,z,fence){
 const p=x.p
 if(!x.outbound){
  if(!s.exit||s.gates.exit<1)return
  for(let j=0;j<i;j++){
   const a=c.seats[j]
   if(a.p?.rode&&(!a.outbound||a.outbound.d<.53))return
  }
  const r=path([[gx,z],[gx,fence+.95]])
  x.outbound={...r,gate:fence-z,d:0,v:0,speed:speed(p)}
 }
 const r=x.outbound
 if(x.leave<standingAt){
  x.leave=Math.min(standingAt,x.leave+h*standingAt/(1.55+(p.assistance?1.4:0)))
  return
 }
 let limit=r.length
 if((!s.exit||s.gates.exit<1)&&r.d<=r.gate-1.32)limit=r.gate-1.32
 for(let j=i-1;j>=0;j--){
  const a=c.seats[j]
  if(!a.p?.rode||!a.outbound)continue
  limit=Math.min(limit,r.gate+a.outbound.d-a.outbound.gate-.66)
  break
 }
 walk(r,h,Math.max(r.d,limit))
 x.leave=standingAt+(1-standingAt)*r.d/r.length
 if(r.d<r.length)return
 if(p.stored){
  const idx=s.binItems.findIndex(o=>o.id===p.id)
  if(idx!==-1){s.binItems.splice(idx,1);s.recovered++;p.returned=true}
 }
 // A guest clears the seat well before they leave the scene. Continue at
 // walking speed instead of stretching the entire exit over the unload timer.
 const away=path([[gx,fence+.95],[gx,fence+2.05],[30,fence+2.05]])
 s.departures.push({...away,p,d:0,v:r.v,speed:speed(p)})
 x.p=null;x.leave=x.sit=0;x.issue=null;x.checked=false
 x.outbound=x.inbound=null
}
export function returnToMidway(s,x){
 const at=x.inbound.at(x.inbound.d)
 const away=path([[at.x,at.z],[21.5,-5.95],[24,-7.15],[34,-8]])
 s.departures.push({...away,refused:true,p:x.p,d:0,v:0,speed:speed(x.p)})
}
export function walkAway(s,h){
 for(let i=s.departures.length-1;i>=0;i--){
  const r=s.departures[i]
  let target=r.length
  for(const other of s.departures){
   const gap=r.length-r.d-(other.length-other.d)
   if(other.refused===r.refused&&gap>0&&gap<1.25&&r.length-r.d<30-17)target=Math.min(target,r.d+Math.max(0,gap-.72))
  }
  walk(r,h,target)
  if(r.d>=r.length)s.departures.splice(i,1)
 }
}
