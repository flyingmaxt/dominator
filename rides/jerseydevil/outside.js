// Where the panels out on Jersey Devil Coaster hang and where somebody stands
// to work them, and the walkways they are reached from. DOM-free.
//
// Read off the player's back-seat video: every door faces the track, just
// outside the walkway's handrail, its foot a hand above the top rail. How far
// along the track each one is, is good to about half a meter.
import {frame,wrap,sAt,P,RAIL,table,crestS} from './track.js'
import {station} from './platform.js'
// The walkway to a rider's right: from, to (across), how far its floor is
// below the rail's top; where its handrail runs.
export const walk={in:.225,out:1.4,top:-.03}
export const liftStairs={from:sAt(17.3),to:crestS-4.4}   // the lift's own stairs begin where the platform ends
export const box={w:.61,h:.61,d:.203,up:1.455,out:1.66}   // the four enclosures: 24 x 24 x 8 in; middle of the door over the floor, its face from the rail
export const panelAt={lift:sAt(17.9),block:604.3,brakes:857.4,transfer:wrap(sAt(-20.2))}
// A point beside the rail at s: out to the rider's right, up from the rail.
export function beside(s,out,up=0){
 const {p,t,u}=frame(wrap(s)),b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]
 return {x:p[0]+b[0]*out+u[0]*up,y:p[1]+b[1]*out+u[1]*up,z:p[2]+b[2]*out+u[2]*up,heading:Math.atan2(b[0],b[2])}
}
export const floorAt=s=>s<liftStairs.to&&s>sAt(-15)?Math.max(P,beside(s,.8,-.1).y):beside(s,.8,walk.top).y
// Door: the middle of its face, heading: the way somebody at it looks; stand:
// their feet.
export const spots=Object.fromEntries(Object.entries(panelAt).map(([k,s])=>{const y=floorAt(s),d=beside(s,box.out),q=beside(s,.95);return [k,{s,heading:d.heading,door:{x:d.x,y:y+box.up,z:d.z},stand:{x:q.x,y,z:q.z}}]}))
// ---- The walkways as places to walk on: a line along each with half its
// width to either side, clear of the train.
const lane={mid:.93,half:.29}
const strip=(id,a,b)=>{const n=Math.ceil((b-a)/.8),pts=Array.from({length:n+1},(_,i)=>{const s=a+(b-a)*i/n,q=beside(s,lane.mid);return [q.x,floorAt(s),q.z]});return {id,pts}}
export const strips=[strip('lift',sAt(station.front-.4),liftStairs.to),strip('block',601.2,627.6),strip('brakes',838.2,wrap(sAt(table.x1))-.1)]
// The height of a strip's floor at x, z, or null beside it.
export function stripLevel(strip,x,z){
 let best=null,bd=lane.half
 for(let i=1;i<strip.pts.length;i++){
  const [ax,ay,az]=strip.pts[i-1],[bx,by,bz]=strip.pts[i],dx=bx-ax,dz=bz-az,k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),d=Math.hypot(x-ax-dx*k,z-az-dz*k)
  if(d<=bd){bd=d;best=ay+(by-ay)*k}
 }
 return best
}
export const tableLane={x0:table.x1+.1,x1:station.rear+.4,z0:lane.mid-lane.half,z1:lane.mid+lane.half,y:RAIL+walk.top}
