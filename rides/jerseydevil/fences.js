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

const {hypot,min,max,floor,ceil,abs,round,cos,sin,PI}=Math
export const plan=[];for(let s=0;s<L;s+=1.5){const {p}=frame(s);plan.push([p[0],p[2],p[1]])}
const feet=supports.flatMap(p=>p.feet)
// ---- Chain link along the service road, out round the footings.
const road=[];for(let x=132;x>=-38;x-=4){let z=-13;for(const p of plan)if(abs(p[0]-x)<5&&p[2]<9)z=min(z,p[1]-1.5);for(const f of feet)if(abs(f[0]-x)<4.2)z=min(z,f[1]-1.1);road.push([x,z])}
const {x:cx,z:cz}=spiral,west=[[100.8,2.75],[109,2.7],[118.5,2.9],[128,3.7],[137,5.4],[144.5,5.2],[149.6,1],[151.2,-6],[149.4,-13.4],[142,-16.2]]
export const fences={
 // Round the far turnaround, along the service road, round the turn behind the
 // station to the storage building.
 ring:{kind:'mesh',pts:[...west,...road,[-43.6,-13],[-46.6,-7.5],[-46.6,1.98]]},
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
export const heights={mesh:1.86,stockade:1.95,cedar:1.95,picket:1.04}
// The cage round the foot of the stairs at the block brake.
export const cage={x0:cx-1.34,x1:cx+1.62,z0:cz-1.34,z1:cz+1.5,h:2.6}
// ---- Gates. at: middle of the opening; turn: which way the closed leaf runs
// from its hinge (0 along +x); w; opens: to the closed side (in) or away from
// it; y: the floor there;
// lock: 'prosafe' takes the PROSAFE KEY and keeps it while the gate is open;
// 'guard' a bolt with a key switch that lets go only while trains cannot be
// sent; 'padlock' and 'door' for the keys on the ring. inside: a point on the
// side that is kept closed.
const G=(id,name,lock,o)=>({id,name,lock,y:0,w:1.1,opens:'in',leaves:1,...o})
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
// Those in a fence stand square in it.
for(const g of gates)if(g.fence){
 const l=fences[g.fence].pts;let best=null
 for(let i=1;i<l.length;i++){const [ax,az]=l[i-1],[bx,bz]=l[i],n=hypot(bx-ax,bz-az),z=g.at[1],u=z==null?(g.at[0]-ax)/(bx-ax):((g.at[0]-ax)*(bx-ax)+(z-az)*(bz-az))/n/n;if(!(u>=0&&u<=1))continue
  const x=ax+(bx-ax)*u,q=az+(bz-az)*u,d=z==null?0:hypot(x-g.at[0],q-z);if(!best||d<best.d)best={d,x,z:q,i,u,l:n,a:Math.atan2(bz-az,bx-ax)}}
 g.at=[best.x,best.z];g.seg=best.i;g.u=best.u;g.span=[best.u-g.w/2/best.l,best.u+g.w/2/best.l]
 const near=(a,b)=>Math.cos(a-b)>0;g.turn=near(-g.turn,best.a)?-best.a:-best.a+PI
 if(g.from==='inside')g.inside=[best.x,best.z+1.2]
}
// ax: the way from the hinge to the latch, in plan.
for(const g of gates){g.ax=[cos(g.turn),-sin(g.turn)];g.hinge=[g.at[0]-g.ax[0]*g.w/2,g.at[1]-g.ax[1]*g.w/2];g.latch=[g.at[0]+g.ax[0]*g.w/2,g.at[1]+g.ax[1]*g.w/2]
 // Across the opening, towards the inside.
 const n=[-g.ax[1],g.ax[0]],k=(g.inside[0]-g.at[0])*n[0]+(g.inside[1]-g.at[1])*n[1]<0?-1:1;g.in=[n[0]*k,n[1]*k]
 g.swing=1.58;{const a=g.turn+g.swing,k=(cos(a)*g.in[0]-sin(a)*g.in[1])*(g.opens==='in'?1:-1);if(k<0)g.swing=-g.swing}
 // Where the lock is and where somebody at it stands.
 const out=g.from==='inside'?1:-1,m=g.leaves>1?g.at:g.latch,b=g.leaves>1?0:.06
 g.lockAt={x:m[0]-g.ax[0]*b+g.in[0]*out*.07,y:g.y+1.04,z:m[1]-g.ax[1]*b+g.in[1]*out*.07}
 g.stand={x:m[0]-g.ax[0]*.3+g.in[0]*out*.57,y:g.y,z:m[1]-g.ax[1]*.3+g.in[1]*out*.57,heading:Math.atan2(-g.in[0]*out,-g.in[1]*out)}}
export const gateById=Object.fromEntries(gates.map(g=>[g.id,g]))
export const sideOf=(g,x,z)=>(x-g.at[0])*g.in[0]+(z-g.at[1])*g.in[1]          // meters past the gate, inside is positive
// The leaves as lines on the ground, u from 0 shut to 1 open.
export function leavesOf(g,u){
 const one=(h,a,w)=>{const c=[cos(a),-sin(a)];return [h[0],h[1],h[0]+c[0]*w,h[1]+c[1]*w]}
 if(g.leaves<2)return [one(g.hinge,g.turn+g.swing*u,g.w)]
 return [one(g.hinge,g.turn+g.swing*u,g.w/2),one(g.latch,g.turn+PI-g.swing*u,g.w/2)]
}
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
// A fence's pieces between its gates.
export function pieces(id){
 const l=fences[id].pts,mine=gates.filter(g=>g.fence===id),out=[];let run=[l[0]]
 for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
  for(const g of mine.filter(g=>g.seg===i).sort((p,q)=>p.u-q.u)){run.push(at(g.span[0]));out.push(run);run=[at(g.span[1])]}
  run.push(b)}
 out.push(run);return out
}
// ---- What stands on the ground, as lines [ax, az, bx, bz, half thickness] and
// boxes [x0, x1, z0, z1], in cells of 2 m.
const cell=2,grid=new Map(),key=(i,j)=>i*4096+j
const put=(o,x0,x1,z0,z1)=>{for(let i=floor((x0-.6)/cell);i<=floor((x1+.6)/cell);i++)for(let j=floor((z0-.6)/cell);j<=floor((z1+.6)/cell);j++){const k=key(i,j);(grid.get(k)??grid.set(k,[]).get(k)).push(o)}}
const line=(ax,az,bx,bz,r)=>put({l:[ax,az,bx,bz],r},min(ax,bx)-r,max(ax,bx)+r,min(az,bz)-r,max(az,bz)+r)
const block=(x0,x1,z0,z1)=>put({b:[x0,x1,z0,z1]},x0,x1,z0,z1)
for(const id of Object.keys(fences))for(const l of pieces(id))for(let i=1;i<l.length;i++)line(...l[i-1],...l[i],.05)
for(const l of queueRails)for(let i=1;i<l.length;i++)line(l[i-1][0],l[i-1][2],l[i][0],l[i][2],.03)
// Columns up to over a head; the footings they stand on are stepped over.
for(const p of supports)for(const [ax,ay,az,bx,by,bz,r] of p.tubes){const [x0,y0,z0,x1,y1,z1]=ay<by?[ax,ay,az,bx,by,bz]:[bx,by,bz,ax,ay,az];if(y0>2)continue;const u=y1>2?(2-y0)/(y1-y0):1;line(x0,z0,x0+(x1-x0)*u,z0+(z1-z0)*u,r)}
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
void RAIL;void ceil;void round
// How deep somebody of half a width r stands in anything at x, z: 0 when clear.
const segment=(x,z,[ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,n=dx*dx+dz*dz,t=n?max(0,min(1,((x-ax)*dx+(z-az)*dz)/n)):0;return hypot(x-ax-t*dx,z-az-t*dz)}
export const offLine=segment
export function deepIn(x,z,r=.2){
 let d=0;for(const o of grid.get(key(floor(x/cell),floor(z/cell)))??[]){if(o.l)d=max(d,o.r+r-segment(x,z,o.l));else{const [a,b,c,e]=o.b;d=max(d,min(x-a+r,b+r-x,z-c+r,e+r-z))}}
 return d
}
// As far as anybody walks out there: the woods and the river begin beyond.
export const bounds={x0:-68,x1:158,z0:-46,z1:47}
// Inside the ring: under and beside the running track.
const ring=[...fences.ring.pts,[-30.6,1.98],[-30.55,1.98],[-27.2,1.78],[-27.2,-5.62],[-15.3,-5.62],[16.75,-5.55],[16.75,-6.6],[31.7,-6.6],[31.7,2.55],[100.8,2.75]]
const pen=fences.drive.pts
const within=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
export const inRing=(x,z)=>within(ring,x,z),inPen=(x,z)=>within(pen,x,z)
