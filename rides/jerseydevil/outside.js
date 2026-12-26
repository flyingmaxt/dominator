// Where the panels out on Jersey Devil Coaster hang and where somebody stands
// to work them, and the walkways they are reached from. DOM-free.
//
// Read off the player's back-seat video: every door faces the track, just
// outside the walkway's handrail, its foot a hand above the top rail. How far
// along the track each one is, is good to about half a meter.
import {frame,wrap,sAt,P,RAIL,L,table,crestS} from './track.js'
import {station} from './platform.js'
import {ramp} from './stairs.js'
// The walkway to a rider's right: from, to (across), how far its floor is
// below the rail's top; where its handrail runs.
export const walk={in:.225,out:1.4,top:-.03}
// It is narrower at the head of the final brakes, where the track comes down
// close by outside it.
export const outAt=s=>walk.out-.35*Math.max(0,Math.min(1,(846.6-s)/.7))*(s>830?1:0)
// The lift's own stairs lie lower: level plates on from the platform, then
// treads with their noses `drop` below the rail's top, square to the rail, up
// to the crest. in, out: the treads' ends; rail: the handrail; high: its
// height straight up from the noses. Solved from the front-seat video.
export const liftWay={drop:.55,in:.375,out:1.14,rail:1.265,mid:.77,high:1.075,post:1.63,tread:.263}
export const liftStairs={from:sAt(17.3),to:crestS-1.4}
const nose=s=>{const {p,u}=frame(s);return {x:p[0]-u[0]*liftWay.drop,y:p[1]-u[1]*liftWay.drop}}
// Where the plates end and the treads begin.
export const liftFoot=(()=>{let a=sAt(station.front),b=50;for(let i=0;i<40;i++){const m=(a+b)/2;nose(m).y<P?a=m:b=m}return a})()
export const onLift=s=>s>sAt(station.front-.05)&&s<crestS
export const box={w:.61,h:.61,d:.203,up:1.455,out:1.66,lift:1.525}   // the four enclosures: 24 x 24 x 8 in; middle of the door over the floor, its face from the rail, at the lift
export const panelAt={lift:sAt(17.9),block:604.3,brakes:857.4,transfer:wrap(sAt(-20.2))}
// A point beside the rail at s: out to the rider's right, up from the rail.
export function beside(s,out,up=0){
 const {p,t,u}=frame(wrap(s)),b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]
 return {x:p[0]+b[0]*out+u[0]*up,y:p[1]+b[1]*out+u[1]*up,z:p[2]+b[2]*out+u[2]*up,heading:Math.atan2(b[0],b[2])}
}
// The floor beside the rail at s, straight down from there: on the lift the
// middle of a tread.
export function floorAt(s){
 if(s>=crestS||s<sAt(-15))return beside(s,.8,walk.top).y
 const {p,u}=frame(s);if(s<=sAt(station.front))return P
 let k=s;for(let i=0;i<9;i++)k+=(p[0]-nose(k).x)*u[1]
 return Math.max(P,nose(k).y-.125*Math.abs(u[0]))
}
// Door: the middle of its face, heading: the way somebody at it looks; stand:
// their feet.
export const spots=Object.fromEntries(Object.entries(panelAt).map(([k,s])=>{const y=floorAt(s),d=beside(s,k==='lift'?box.lift:box.out),q=beside(s,k==='lift'?.8:.95);return [k,{s,heading:d.heading,door:{x:d.x,y:y+box.up,z:d.z},stand:{x:q.x,y,z:q.z}}]}))
// ---- The walkways as places to walk on: a line along each with half its
// width to either side, clear of the train.
const lane={mid:.93,half:.29}
const midAt=s=>onLift(s)?liftWay.mid:lane.mid-(walk.out-outAt(wrap(s)))*.45
const strip=(id,a,b)=>{const n=Math.ceil((b-a)/.8),lift=id==='lift',pts=Array.from({length:n+1},(_,i)=>{const s=a+(b-a)*i/n,q=beside(s,midAt(s));return [q.x,floorAt(s),q.z]});return {id,pts,rail:lift?{off:liftWay.rail-liftWay.mid,up:1.15}:{off:.52,up:1.09}}}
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
// The spiral stairs down from the block brake: middle, height, treads and how
// far each turns. The first tread is on the side away from the track, the last
// beside the landing.
export const spiral=(()=>{const {p}=frame(601),top=p[1]+walk.top,n=Math.round(top/.2);return {s:601,x:p[0]-.4,z:p[2]+walk.out+.98,top,n,h:top/n,step:8.5*Math.PI/n,start:Math.PI/2,r:.58}})()
// ---- The ways along the walkways. Behind the final brakes S counts on past
// the end of the lap, up to the platform.
export const along=(s,site)=>site==='brakes'&&s<L/2?s+L:s
export function laneAt(S,out=null){
 const x=S-(S>L-20?L:0)-sAt(0)
 if((S<L/2||S>L-20)&&x>=station.rear&&x<=station.front-.1)return {x,y:P,z:.95}
 const q=beside(S,out??midAt(S));return {x:q.x,y:floorAt(S),z:q.z}
}
const run=(a,b)=>{const n=Math.max(1,Math.ceil(Math.abs(b-a)/.8));return Array.from({length:n},(_,i)=>laneAt(a+(b-a)*(i+1)/n))}
// Off a train and to the station: end, where the walkway is left; dir, which
// way along the track that is.
export const trails={lift:{end:sAt(15.3),dir:-1},block:{end:601.7,dir:-1},brakes:{end:L+sAt(-14),dir:1}}
const at=(x,y,z)=>({x,y,z}),ground=[[72.8,-1.8],[71.6,3],[60,7],[15,7.6]].map(([x,z])=>at(x,0,z))
const down=()=>{const q=spiral;return [at(77.6,q.top,-5.05),...Array.from({length:q.n},(_,j)=>{const i=q.n-j,a=q.start+i*q.step;return at(q.x+Math.cos(a)*q.r,i*q.h,q.z+Math.sin(a)*q.r)}),at(q.x+.1,0,q.z+1.2),at(q.x+.42,0,q.z+1.3),at(q.x+.42,0,q.z+2.3)]}
// The way off from S: along the walkway, at the block brake down the stairs.
export const wayOff=(site,S)=>[...run(S,trails[site].end),...site==='block'?down():[]]
// From there on to the unload side of the platform, for the crew.
const home={lift:[at(14.6,P,1.75)],brakes:[at(-13.4,P,1.75)],block:[...ground,at(13.2,0,6.2),at(ramp.foot[0],0,ramp.foot[1]),at(ramp.top[0],P,ramp.top[1]),at(-9.4,P,4.75),at(-10.6,P,3.3),at(-10.4,P,1.75)]}
export const wayHome=(site,S)=>[...wayOff(site,S),...home[site]]
export const wayBetween=run
// Riders from the block brake never come back to the platform.
export const groundOut=[...ground,at(13.3,0,12),at(16,0,24)]
// Where on a walkway x, z is, as S, or null beside it.
export function onLane(site,p){
 const [a,b]={lift:[sAt(station.rear),liftStairs.to+.4],block:[600.9,627.6],brakes:[838.2,L+sAt(station.front-.1)]}[site];let best=null,bd=.75
 for(let S=a;S<=b;S+=.5){const q=laneAt(S),d=Math.hypot(q.x-p.x,q.z-p.z,(q.y-(p.y??P))*.5);if(d<bd){bd=d;best=S}}
 if(best==null)return null
 for(const k of [.25,.12,.06])for(const S of [best-k,best+k]){const q=laneAt(S),d=Math.hypot(q.x-p.x,q.z-p.z,(q.y-(p.y??P))*.5);if(d<bd){bd=d;best=S}}
 return best
}
export const tableLane={x0:table.x1+.1,x1:station.rear+.4,z0:lane.mid-lane.half,z1:lane.mid+lane.half,y:RAIL+walk.top}
