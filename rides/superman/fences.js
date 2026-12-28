// What closes Superman's grounds off, DOM-free: the blue pickets beside the
// walks, the chain link round the ride and round the yard at the storage shed,
// the gates in them with their locks, and everything on the ground nobody walks
// through (columns, buildings, rails, low track). gates.js opens and locks
// them, walk.js walks between them, gateworks.js and grounds.js build them.
//
// The walks, the long wall and the buildings are measured (layout.js, track.js).
// The course crosses the walks, so they cut the grounds into cells of their own;
// how those are closed and reached, where the gates are and what locks them are
// estimates after what a ride like this has to have: nobody gets to where
// trains run without the lock that keeps them from running.
import {frame,L,P,ground,shed} from './track.js'
import {station} from './platform.js'
import {stairs,ramps} from './stairs.js'
import {columns,svcStairs} from './outside.js'
import {room} from './power.js'
import {shop} from './shed.js'
import {trees} from './survey.js'
import * as at from './layout.js'
import {gate as G,setGates,piecesOf,makeField,heights,within} from '../../engine/fences.js'
export {sideOf,leavesOf,offLine} from '../../engine/fences.js'
export {heights}

const {hypot,min,max,round,abs,cos,sin,PI}=Math
// ---- Pickets on both sides of every walk, broken where another walk joins,
// under the tunnels and at the shelters. Drawn from here (grounds.js).
export const inside=within
// A line of points moved sideways, mitered at its corners.
export const aside=(pts,d)=>pts.map((p,i)=>{const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],n=(u,v)=>{const l=hypot(v[0]-u[0],v[1]-u[1])||1;return [-(v[1]-u[1])/l,(v[0]-u[0])/l]},m=i?n(a,p):n(p,b),k=i<pts.length-1?n(p,b):m,q=[m[0]+k[0],m[1]+k[1]],l=hypot(...q)||1,c=max(.5,(m[0]*q[0]+m[1]*q[1])/l);return [p[0]+q[0]/l*d/c,p[1]+q[1]/l*d/c]})
export const shelterPad=o=>{const k=1.1,c=cos(o.a),s=sin(o.a);return o.pad?[[o.pad[0],o.pad[2]],[o.pad[1],o.pad[2]],[o.pad[1],o.pad[3]],[o.pad[0],o.pad[3]]]:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const u=a*(o.w/2+k),v=b*(o.d/2+k*.4);return [o.x+u*c-v*s,o.z+u*s+v*c]})}
const near=(pts,x,z)=>{let d=1e9;for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,e]=pts[i],t=max(0,min(1,((x-a)*(c-a)+(z-b)*(e-b))/((c-a)**2+(e-b)**2)));d=min(d,hypot(a+(c-a)*t-x,b+(e-b)*t-z))}return d}
export const ways=[[at.queuePath,at.width.queue],[at.exitPath,at.width.exit],...at.sidePaths.map(p=>[p,at.width.side])]
export const roofed=(x,z)=>at.tunnels.some(t=>{const u=(x-t.x)*cos(t.a)+(z-t.z)*sin(t.a),v=-(x-t.x)*sin(t.a)+(z-t.z)*cos(t.a);return abs(u)<t.l/2&&abs(v)<1.55})
const pads=at.shelters.map(shelterPad)
export {pads}
// ---- Chain link. The ring follows the edge of the plot from the entrance
// round the south and east to the long wall; the wall closes the rest.
const {x0:sx,x1:sf,z0:sz0,z1:sz1}=shed,yardX=-25.9
export const fences={
 ring:{kind:'mesh',step:4.2,pts:[[-88.3,49],[-93.4,47.3],[-100.4,43.4],[-104,14],[-90,2],[-76,-9],[-66,-15.5],[-56,-18.4],[-37,-20],[-17,-20.3],[3,-18.8],[13,-16.6],[21,-11.8],[26.6,-2],[29.2,10],[29.4,28],[31.6,44],[34.6,58],[32,78],[24,94],[12,103],[-4,105.4],[-21.4,100.4],[-23.1,97.6]]},
 // Between the way out and the ring: what lies behind the station apart from
 // the ground under the pretzel loop and the brakes.
 cross:{kind:'mesh',pts:[[-25.95,-14.9],[-27,-20.14]]},
 // Where the walk behind the station ends: beyond it only the crew goes, round
 // to the electrical room.
 crew:{kind:'mesh',pts:[[3.1,-12.25],[3.1,-14.6]]},
 // The yard in front of the storage shed, under the transfer track.
 yard:{kind:'mesh',pts:[[sf,sz1-.08],[sf,-1.5],[yardX,-1.5],[yardX,-11.9],[sf,-11.9],[sf,sz0+.1]]}
}
const foot=svcStairs.place(.45,1.4)
// The cage round the foot of the stairs to the service brake: its corners, the
// gate in the last side.
export const cage={h:2.6,pts:[svcStairs.place(1.25,2.42),svcStairs.place(-.55,2.42),svcStairs.place(-.55,.94),svcStairs.place(1.25,.94)]}
const railY={y:P,kind:'rail'}
// ---- Gates; engine/fences.js says what each field is.
export const gates=[
 G('lift','Gate to the lift','guard',{at:[station.front-.2,2.05],turn:PI/2,w:.62,opens:'out',inside:[14,2.05],short:'lift gate',...railY}),
 G('liftX','Gate to the lift, beside the booth','guard',{at:[station.front-.04,-1.96],turn:PI/2,w:.44,opens:'out',inside:[14,-1.96],short:'gate beside the booth',...railY}),
 G('rear','Gate to the transfer track and the safety brake','guard',{at:[station.rear+.12,2.07],turn:PI/2,w:.66,opens:'out',inside:[-14,2.07],short:'transfer gate',...railY}),
 G('rearX','Gate to the transfer track, exit side','guard',{at:[station.rear+.12,-2.07],turn:-PI/2,w:.66,opens:'out',inside:[-14,-2.07],short:'transfer gate, exit side',...railY}),
 G('mcbr','Gate to the service brake (MCBR) and the pretzel loop','guard',{at:[-37.2,18.4],turn:0,kind:'mesh',w:1.1,inside:[-39,16],short:'MCBR gate'}),
 G('cage','Cage at the service brake stairs','padlock',{at:svcStairs.place(-.55,1.68),turn:0,w:.92,h:2.05,kind:'cage',opens:'out',inside:foot,short:'stair cage'}),
 G('field','Gate to the ground under the turns','guard',{at:[-38.2,22.4],turn:0,kind:'mesh',w:1.1,inside:[-36,24],short:'field gate'}),
 G('back','Gate behind the shed','guard',{fence:'cross',at:[-26.4,-17.4],turn:0,kind:'mesh',inside:[-28,-17.4],short:'gate behind the shed'}),
 G('crew','Crew gate at the end of the walk','padlock',{fence:'crew',at:[3.1,-13.45],turn:PI/2,kind:'mesh',both:true,inside:[5,-13.45],short:'crew gate'}),
 G('yard','Gate of the shed\'s yard','padlock',{fence:'yard',at:[yardX,-4.2],turn:PI/2,kind:'mesh',inside:[yardX-1.4,-4.2],short:'yard gate'}),
 G('road','Gate from the ride area to the service road','padlock',{fence:'ring',at:[-46,null],turn:PI,w:3.3,kind:'mesh',leaves:2,from:'inside',opens:'out',short:'service road gate'}),
 G('stores','Door of the spare parts store','door',{y:shop.low,at:[sf,shop.door.z],turn:PI/2,w:shop.door.w,h:shop.door.h,kind:'door',opens:'out',inside:[sf-.6,shop.door.z],short:'store door'}),
 G('power','Door of the electrical room','door',{at:[room.wall,(room.door.z0+room.door.z1)/2],turn:-PI/2,w:room.door.z1-room.door.z0-.04,kind:'own',opens:'out',inside:[room.wall-.6,(room.door.z0+room.door.z1)/2],short:'electrical room door'})
]
// ---- The pickets, piece by piece: [ax, az, bx, bz].
const pathLines=ways.flatMap(([p,w],i)=>[-1,1].map(k=>({pts:aside(p,k*(w/2+.12)),of:p,i,k})))
// The three gates in or behind a picket stand square in it.
const onLine=(g,i,k)=>{const l=pathLines.find(q=>q.i===i&&q.k===k).pts;let best=null
 for(let n=1;n<l.length;n++){const [a,b]=l[n-1],[c,e]=l[n],len=hypot(c-a,e-b),t=max(0,min(1,((g.at[0]-a)*(c-a)+(g.at[1]-b)*(e-b))/len/len)),x=a+(c-a)*t,z=b+(e-b)*t,d=hypot(x-g.at[0],z-g.at[1]);if(!best||d<best.d)best={d,x,z,a:Math.atan2(e-b,c-a)}}
 g.at=[best.x,best.z];g.turn=-best.a;g.y=ground(best.x,best.z);g.cut=[best.x,best.z,g.w/2+.05]}
const side=i=>{const g=gates.find(g=>g.id===i);return g}
onLine(side('mcbr'),1,near([pathLines.find(q=>q.i===1&&q.k===1).pts[6],pathLines.find(q=>q.i===1&&q.k===1).pts[7]],-37.2,18.4)<near([pathLines.find(q=>q.i===1&&q.k===-1).pts[6],pathLines.find(q=>q.i===1&&q.k===-1).pts[7]],-37.2,18.4)?1:-1)
onLine(side('field'),1,near([pathLines.find(q=>q.i===1&&q.k===1).pts[7],pathLines.find(q=>q.i===1&&q.k===1).pts[8]],-38.2,22.4)<near([pathLines.find(q=>q.i===1&&q.k===-1).pts[7],pathLines.find(q=>q.i===1&&q.k===-1).pts[8]],-38.2,22.4)?1:-1)
{const g=side('cage');g.y=svcStairs.low;const a=svcStairs.place(-.55,1),b=svcStairs.place(-.55,2);g.turn=-Math.atan2(b[1]-a[1],b[0]-a[0])}
setGates(fences,gates)
for(const g of gates)if(g.fence)g.y=ground(...g.at)
for(const g of gates)if(g.fence){g.lockAt.y=g.y+1.04;g.stand.y=g.y}
export const gateById=Object.fromEntries(gates.map(g=>[g.id,g]))
// The tunnels' sides, open where the walk comes in beside the end.
export const tunnelSides=[]
export const pickets=(()=>{
 const pieces=[],cuts=gates.filter(g=>g.cut).map(g=>g.cut)
 // The parts of a line where nothing speaks against one, in panels of 2.2 m.
 const add=(l,gap,out=pieces)=>{for(let i=1;i<l.length;i++){
  const a=l[i-1],b=l[i],len=hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len,at=t=>[a[0]+dx*t,a[1]+dz*t],n=max(1,round(len/.05)),no=t=>{const [x,z]=at(t);return gap(x,z)||cuts.some(([p,q,r])=>hypot(x-p,z-q)<r)}
  for(let k=0,from=null;k<=n+1;k++){const t=k/n*len,ok=k<=n&&!no(t);if(ok)from??=t;else if(from!=null){const to=(k-1)/n*len,m=max(1,round((to-from)/2.2));if(to-from>.12)for(let q=0;q<m;q++)out.push([...at(from+(to-from)*q/m),...at(from+(to-from)*(q+1)/m)]);from=null}}}}
 for(const {pts,of} of pathLines)add(pts,(x,z)=>ways.some(([q,v])=>q!==of&&near(q,x,z)<v/2+.05)||roofed(x,z)||pads.some(f=>inside(f,x,z))||inside(at.pad,x,z)||near([at.wall[0],at.wall[1]],x,z)<.12||x<-25.5&&x>-26.3&&z>-11.95&&z<-1.45)
 // Round the shelters, open where a walk leads in and at the foot of the
 // stairs; and from a tunnel's sides in to the walk.
 for(const f of pads)add([...f,f[0]],(x,z)=>ways.some(([q,v])=>near(q,x,z)<v/2+.1)||x>-7.8&&x<-5.2&&z<18.4)
 for(const t of at.tunnels)for(const e of [-1,1])for(const k of [-1,1]){const c=cos(t.a),s=sin(t.a),p=v=>[t.x+e*(t.l/2+.03)*c-k*v*s,t.z+e*(t.l/2+.03)*s+k*v*c];add([p(1.6),p(.2)],(x,z)=>ways.some(([q,v])=>near(q,x,z)<v/2+.1))}
 for(const t of at.tunnels)for(const k of [-1,1]){const c=cos(t.a),s=sin(t.a),e=q=>[t.x+q*t.l/2*c-k*1.55*s,t.z+q*t.l/2*s+k*1.55*c];add([e(-1),e(1)],(x,z)=>ways.some(([q,v])=>near(q,x,z)<v/2+.05),tunnelSides)}
 // Beside the foot of the stairs, up to the first shelter.
 add([[-7.8,17.47],[-7.8,18.2]],()=>false);add([[-5.45,15.9],[-5.2,18.2]],()=>false)
 return pieces
})()
export const pieces=piecesOf(fences,gates)
// ---- The queue's zinc rails under the shelters: they stop 1.2 m short at one
// end and the other in turn.
export const queueRails=at.shelters.flatMap((o,i)=>{const runs=i?7:8,a=o.w/2-.2+(i?0:.6),step=(o.d-1)/runs,c=cos(o.a),s=sin(o.a),put=(x,z)=>[o.x+x*c-z*s,o.z+x*s+z*c]
 return Array.from({length:runs+1},(_,r)=>{const z=-o.d/2+.5+r*step,open=r===0||r===runs?0:r%2?1:-1;return [...put(-a+(open>0?1.2:0),z),...put(a-(open<0?1.2:0),z)]})})
// ---- What stands on the ground.
const field=makeField(),{line,block,tube}=field
export const deepIn=field.deepIn
for(const id of Object.keys(fences))for(const l of pieces(id))for(let i=1;i<l.length;i++)line(...l[i-1],...l[i],.05)
for(const p of pickets)line(...p,.05)
for(const r of queueRails)line(...r,.03)
line(...at.wall[0],...at.wall[1],.16)
for(const q of columns)tube([...q.top,...q.foot,q.r],q.foot[1])
// Track nobody gets under upright: the rails and what hangs from them.
export const headroom=2.05
for(let s=0;s<L;s+=.5){const {p}=frame(s);if(p[1]-.2-ground(p[0],p[2])<headroom)line(p[0],p[2],p[0],p[2],.62)}
// The shed on its plinth, the stairs up to it, the station with what hangs
// from it, its stairs and ramps, seen from below.
block(sx,sf,sz0,sz1);block(shop.up.x1,shop.up.x0,shop.up.z-shop.up.w/2-.04,shop.up.z+shop.up.w/2+.04)
block(station.rear,station.front,station.side.exit,station.side.load)
{const f=stairs.load.flights[0];block(f.x-f.w/2-.05,f.x+f.w/2+.05,station.side.load,f.z);const o=stairs.out;for(const l of o.landings)block(l.x0-.05,l.x1+.05,l.z0,l.z1+.05);for(const q of o.flights)block(min(q.x,q.x+q.dx*q.n*q.g),max(q.x,q.x+q.dx*q.n*q.g),q.z-q.w/2-.05,q.z+q.w/2+.05)
 const [r1,r2,r3]=ramps;block(r1.x0,r1.x1,r1.z0-.06,r1.z1);block(r2.x0,r2.x1+.06,r2.z0-.06,r2.z1);block(r3.x0+.1,r3.x1,r3.z0-.06,r3.z1);const l=stairs.exit.landings[0];block(l.x0,l.x1,l.z0,l.z1)}
// The stairs to the service brake: under both flights and the landing nobody
// stands; the cage round their foot but for its gate.
{const S=svcStairs,put=(a,b,r)=>line(...S.place(...a),...S.place(...b),r);put([.35,.42],[S.top+S.run+S.land,.42],.44);put([S.top+.35,1.42],[S.top+S.run+S.land,1.42],.44)
 const c=cage.pts,g=gateById.cage;line(...c[0],...c[1],.04);line(...c[1],...(hypot(c[1][0]-g.hinge[0],c[1][1]-g.hinge[1])<hypot(c[1][0]-g.latch[0],c[1][1]-g.latch[1])?g.hinge:g.latch),.04)}
{const h=at.hut,c=abs(cos(h.a)),s=abs(sin(h.a));block(h.x-(h.w*c+h.d*s)/2,h.x+(h.w*c+h.d*s)/2,h.z-(h.d*c+h.w*s)/2,h.z+(h.d*c+h.w*s)/2)}
for(const o of at.shelters)for(const x of [-o.w/2+.3,0,o.w/2-.3])for(const z of [-o.d/2+.3,0,o.d/2-.3]){const c=cos(o.a),s=sin(o.a),p=o.x+x*c-z*s,q=o.z+x*s+z*c;line(p,q,p,q,.13)}
for(const l of tunnelSides)line(...l,.05)
for(const t of at.tunnels)for(let i=0;i<=4;i++)for(const k of [-1,1]){const x=(i/4-.5)*(t.l-.3),z=k*1.55,c=cos(t.a),s=sin(t.a),p=t.x+x*c-z*s,q=t.z+x*s+z*c;line(p,q,p,q,.07)}
for(const [x,z] of at.lamps)line(x,z,x,z,.1)
for(const [x,z,h] of trees)if(h>2)line(x,z,x,z,.24)
// As far as anybody walks out there.
export const bounds={x0:-112,x1:60,z0:-34,z1:112}
// The two cells where trains run low and parts can fall, only for maintenance:
// between the way out and the ring (the pretzel loop, the service brake), and
// between the walks (the turns).
const lineOf=(i,x,z)=>pathLines.filter(q=>q.i===i).sort((a,b)=>near(a.pts,x,z)-near(b.pts,x,z))[0].pts
export const west=[...fences.ring.pts.slice(0,9),[-27,-20.14],[-25.95,-14.9],...lineOf(1,-50,40).slice(2)]
export const turns=[[-24.6,6.5],...lineOf(1,-20,40).slice(5),...lineOf(0,-40,60).slice(2),[-9,32.2],[-9,18.2],[-11.9,17.5],[-11.9,6.5]]
export const inWest=(x,z)=>within(west,x,z)&&!(x>sx&&x<yardX&&z>-11.95&&z<-1.45)
export const inTurns=(x,z)=>within(turns,x,z)&&!pads.some(f=>within(f,x,z))
