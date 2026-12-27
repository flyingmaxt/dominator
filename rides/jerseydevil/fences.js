// What closes Jersey Devil Coaster's grounds off, DOM-free: the fences round
// the ride area, the gates in them with their locks, and everything on the
// ground nobody walks through (columns, buildings, rails, low track). gates.js
// opens and locks them, walk.js walks between them, gateworks.js builds them.
//
// The gray boards, the cedar fence round the transfer table and the chain link
// along the service road are in the pictures (scene.js, grounds.js). How the
// ring closes at both ends, where the gates are and what locks them are
// estimates after what a ride like this has to have: nobody gets to where
// trains run without the key that keeps them from running.
import {frame,L,P,bay,beam,RAIL} from './track.js'
import {supports} from './supports.js'
import {station} from './platform.js'
import {stairs,ramp} from './stairs.js'
import {spiral} from './outside.js'
import {room} from './power.js'
import {shop} from './defects.js'
import {turns} from './queue.js'
import * as land from './scene.js'
import {gate as G,setGates,piecesOf,makeField,heights,within} from '../../engine/fences.js'
export {sideOf,leavesOf,offLine} from '../../engine/fences.js'
export {heights}

const {hypot,min,max,floor,ceil,abs,round,cos,sin,PI}=Math
export const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2],p[1]])}
const feet=supports.flatMap(p=>p.feet)
// ---- Chain link along the service road, out round the footings.
const road=[];for(let x=132;x>=-38;x-=4){let z=-13;for(const p of plan)if(abs(p[0]-x)<5&&p[2]<9)z=min(z,p[1]-1.5);for(const f of feet)if(abs(f[0]-x)<4.2)z=min(z,f[1]-1.1);road.push([x,z])}
const {x:cx,z:cz}=spiral,west=[[100.8,2.75],[109,2.7],[118.5,2.9],[128,3.7],[137,5.4],[144.5,5.2],[149.6,1],[151.2,-6],[149.4,-13.4],[142,-16.2]]
export const fences={
 // Round the far turnaround, along the service road, round the turn behind the
 // station to the storage building.
 ring:{kind:'mesh',step:4.2,pts:[...west,...road,[-43.6,-13],[-46.6,-7.5],[-46.6,1.98]]},
 // From the boards beside the lift to behind the platform.
 front:{kind:'mesh',pts:[[31.7,2.55],[31.7,-6.6],[16.75,-6.6],[16.75,-5.55]]},
 // The yard at the foot of the crew's stairs, open to the storage building.
 yard:{kind:'mesh',pts:[[-15.3,-5.62],[-27.2,-5.62],[-27.2,1.78],[-30.55,1.98]]},
 // The lift's drive under the first of the climb.
 drive:{kind:'mesh',pts:[[16.75,1.72],[27.9,1.72],[27.9,-2.88],[16.75,-2.88]]},
 stockade:{kind:'stockade',pts:land.fences.stockade[0]},
 cedar:{kind:'cedar',pts:[[-13.05,5.82],...land.fences.cedar[0].slice(1)]},
 picket1:{kind:'picket',pts:land.fences.picket[0]},picket2:{kind:'picket',pts:land.fences.picket[1]}
}
// The cage round the foot of the stairs at the block brake.
export const cage={x0:cx-1.34,x1:cx+1.62,z0:cz-1.34,z1:cz+1.5,h:2.6}
// ---- Gates; engine/fences.js says what each field is.
export const gates=[
 G('lift','Gate to the lift','guard',{at:[station.front-.25,.98],turn:PI/2,w:.76,y:P,opens:'out',kind:'rail',inside:[17.6,.8],short:'lift gate'}),
 G('rear','Gate to the transfer table and the final brakes','guard',{at:[station.rear+.06,.98],turn:PI/2,w:.76,y:P,opens:'out',kind:'rail',inside:[-16.6,.9],short:'transfer gate'}),
 G('drive','Gate to the lift drive','prosafe',{fence:'drive',at:[24.4,-2.88],turn:PI,kind:'mesh',inside:[24.4,-1.6],short:'lift drive gate'}),
 G('mcbr','Gate to the block brake (MCBR)','prosafe',{fence:'stockade',at:[71.7,2.55],turn:0,kind:'stockade',inside:[71.9,1.4],short:'MCBR gate'}),
 G('back','Gate from the yard to the ride area','prosafe',{fence:'yard',at:[-27.2,-4.62],turn:-PI/2,kind:'mesh',inside:[-28.4,-4.9],short:'yard gate'}),
 G('cage','Cage at the block brake stairs','padlock',{at:[cx+.42,cage.z1],turn:0,w:.92,h:2.05,kind:'cage',opens:'out',inside:[cx+.42,cz+1],short:'stair cage'}),
 G('road','Gate from the ride area to the service road','padlock',{fence:'ring',at:[-33.6,null],turn:PI,kind:'mesh',from:'inside',opens:'out',short:'service road gate'}),
 G('truck','Truck gate at the block brake','padlock',{fence:'ring',at:[74,null],turn:PI,w:3.3,kind:'mesh',leaves:2,from:'inside',opens:'out',short:'truck gate'}),
 G('stores','Door of the storage building','door',{at:[bay.x,shop.door.z],turn:PI/2,w:shop.door.w,h:shop.door.h,kind:'door',opens:'out',inside:[bay.x-.6,shop.door.z],short:'storage door'}),
 G('power','Door of the power room','door',{at:[room.wall,(room.door.z0+room.door.z1)/2],turn:-PI/2,w:room.door.z1-room.door.z0-.04,kind:'own',opens:'out',inside:[room.wall+.6,(room.door.z0+room.door.z1)/2],short:'power room door'})
]
setGates(fences,gates)
export const gateById=Object.fromEntries(gates.map(g=>[g.id,g]))
// ---- The queue's white rails: lines of [x, height, z], one between two runs.
export const queueRails=(()=>{
 const up=turns.slice(6),out=[],side=(from,to,k)=>{const o=[];for(let i=from;i<=to;i++){const p=up[i],a=up[max(from,i-1)],b=up[min(to,i+1)],d=(m,n)=>{const l=hypot(n[0]-m[0],n[1]-m[1])||1;return [(n[0]-m[0])/l,(n[1]-m[1])/l]},u=i>from?d(a,p):d(p,b),v=i<to?d(p,b):u,n=[-(u[1]+v[1]),u[0]+v[0]],s=hypot(...n),c=s/2;o.push([p[0]+n[0]/s*k/max(.5,c),.02,p[1]+n[1]/s*k/max(.5,c)])}return o}
 const first=up.findIndex(p=>p[1]>9),last=up.findIndex((p,i)=>i>first&&p[0]===32.4)
 // From the stairs to the pavilion; the runs in it; back out to the plaza.
 {const a=side(0,first-1,.72),b=side(0,first-1,-.72);out.push(a.slice(0,-1).concat([[31.8,.02,a.at(-1)[2]]]),b)}
 for(let i=first;i<last;i+=2){const z=up[i][1],odd=((i-first)/2)%2;for(const k of i===first?[-1,1]:[1])out.push(k<0?[[33,.02,z-.575],[50.6,.02,z-.575]]:odd?[[33.1,.02,z+.575],[50.7,.02,z+.575]]:[[34.5,.02,z+.575],[52.1,.02,z+.575]])}
 out.push([[52.1,.02,up[first][1]-1.7],[52.1,.02,up[last-1][1]+.575]],[[31.75,.02,16.8],[31.75,.02,8.95],[19.45,.02,8.35],[19.45,.02,11.8]],[[33.1,.02,16.2-.575],[33.1,.02,8.72]],[[26.4,.02,7.25],[17.95,.02,6.85],[17.95,.02,11.8]])
 // On along the beds to the second pavilion, for the busiest days.
 out.push([[53.2,.02,5.75],[82.6,.02,4.15]],[[53.2,.02,8.05],[82.6,.02,6.45]])
 return out
})()
export const pieces=piecesOf(fences,gates)
// ---- What stands on the ground.
const field=makeField(),{line,block,tube}=field
export const deepIn=field.deepIn
for(const id of Object.keys(fences))for(const l of pieces(id))for(let i=1;i<l.length;i++)line(...l[i-1],...l[i],.05)
for(const l of queueRails)for(let i=1;i<l.length;i++)line(l[i-1][0],l[i-1][2],l[i][0],l[i][2],.03)
// Columns up to over a head; the footings they stand on are stepped over.
for(const p of supports)for(const q of p.tubes)tube(q)
// Track nobody gets under upright: its beam and what hangs from it.
export const headroom=2.05
for(let s=0;s<L;s+=.5){const {p}=frame(s);if(p[1]-beam.h<headroom&&!(p[2]===0&&p[0]>station.rear-16&&p[0]<station.front))line(p[0],p[2],p[0],p[2],beam.w/2+.12)}
{const {x0,x1,z0,z1}=land.buildings.bay;block(x0,x1,z0,z1);const a=land.buildings.annex;block(a.x0,a.x1,z1,a.z1);const f=land.buildings.flat;block(f.x0,f.x1,f.z0,f.z1)
 for(const [x,z,w,d,t] of land.buildings.shops){const c=abs(cos(t)),q=abs(sin(t));block(x-(w*c+d*q)/2,x+(w*c+d*q)/2,z-(d*c+w*q)/2,z+(d*c+w*q)/2)}
 for(const p of land.buildings.pavilions)for(const x of p.posts)for(const z of p.lines)block(x-.13,x+.13,z-.13,z+.13)}
for(const [x,z,r] of land.rounds)line(x,z,x,z,r)
for(const [x,z,,k] of land.trees)line(x,z,x,z,k===0?.3:k===1?.22:.45)
for(const x of [15.6,21])line(x,11.7,x,11.7,.34);for(const x of [15.5,21.2])block(x-.46,x+.46,10.14,11.06)
// The devil on its rock, the sign beside the pavilion, the lift's drive.
line(25.6,3.75,25.6,3.75,1.75);line(30.95,4.35,32.2,5,.08);block(21.4,25.15,-1.12,.3)
// The platform with what hangs from it, its stairs and ramp, from below.
block(station.rear,station.front,station.south,station.north);block(station.exitDeck.x0,station.exitDeck.x1,station.north,station.exitDeck.z1);block(ramp.x0,ramp.x1-.05,ramp.z0,ramp.z1)
{const q=stairs.queue.flights[0],c=stairs.crew.flights[0];block(station.front,q.x-.05,q.z-q.w/2-.06,q.z+q.w/2+.06);block(c.x+.05,station.rear,c.z-c.w/2-.08,c.z+c.w/2+.08);block(-17.1,station.rear,c.z+c.w/2,-.62)}
// The transfer table's posts, as trackwork.js stands them.
for(const x of [-17.6,-21.4,-25.2,-29])for(const z of [-1.9,1.4,4.55,7.7])line(x,z,x,z,.14)
// The stairs to the block brake and the cage round their foot.
line(cx,cz,cx,cz,spiral.r+.4);{const {x0,x1,z0,z1}=cage,g=gateById.cage;for(const q of [[x0,z0,x1,z0],[x0,z0,x0,z1],[x1,z0,x1,z1],[x0,z1,g.hinge[0],z1],[g.latch[0],z1,x1,z1]])line(...q,.04)}
void RAIL;void ceil;void round;void max;void floor;void hypot
// As far as anybody walks out there: the woods and the river begin beyond.
export const bounds={x0:-68,x1:158,z0:-46,z1:47}
// Inside the ring: under and beside the running track.
const ring=[...fences.ring.pts,[-30.6,1.98],[-30.55,1.98],[-27.2,1.78],[-27.2,-5.62],[-15.3,-5.62],[16.75,-5.55],[16.75,-6.6],[31.7,-6.6],[31.7,2.55],[100.8,2.75]]
const pen=fences.drive.pts
export const inRing=(x,z)=>within(ring,x,z),inPen=(x,z)=>within(pen,x,z)
