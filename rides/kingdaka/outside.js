// What only the crew walks on at Kingda Ka, DOM-free: the steps off the ends of
// the middle platform down between the two switches' arms, the steps up to the
// walkways along the launch track, the walkway along the brake run and round
// the turn with its cage, the platform between the two storage tracks, the
// workshop in the shed beside them, the electrical room in the building next to
// the launch, and the hoist up the tower's mast to a landing at the top.
//
// The walkways along the launch track, the shed, the building, the mast and the
// platform at 126 m are in photographs or the laser scan (launchtrack.js,
// scene.js, tower.js), and a mechanic rode a service elevator up to push a
// train over the top. The rest is an estimate after what has to be reached on a
// ride like this, and so is what each building is used for (REALISM.md).
import {frame,sAt,ground,brakeRun,turnFrom,storage,marks,P,L} from './track.js'
import {winchHall} from './scene.js'
import {floorY as hallY} from './towerplan.js'
import {station} from './layout.js'
import {switchPlan} from '../../engine/switchplan.js'

const {hypot,min,max,round,floor,abs}=Math,r2=v=>Math.round(v*1000)/1000
// Straight stairs: along x or z from foot [x, z, y] to top.
export const flight=(foot,top,w)=>{const l=hypot(top[0]-foot[0],top[1]-foot[1]),h=top[2]-foot[2],n=max(2,round(h/.178));return {foot,top,w,l,n,h:h/n,g:l/n,ux:(top[0]-foot[0])/l,uz:(top[1]-foot[1])/l}}
export const onFlight=(f,x,z,over=.1)=>{const u=(x-f.foot[0])*f.ux+(z-f.foot[1])*f.uz,v=(x-f.foot[0])*f.uz-(z-f.foot[1])*f.ux;return u>=0&&u<=f.l&&abs(v)<=f.w/2+over?f.foot[2]+min(f.n,floor(u/f.g)+1)*f.h:null}
const g=(x,z)=>r2(ground(x,z))
// ---- A way beside the track as a line in plan with its height: lat meters to a
// rider's right of the rails, dy over them.
function beside(from,to,lat,dy,step=.5){
 const l=[];for(let s=from;;s=min(to,s+step)){const {p,t}=frame(((s%L)+L)%L),n=hypot(t[0],t[2])||1;l.push({x:p[0]-t[2]/n*lat,z:p[2]+t[0]/n*lat,y:p[1]+dy,s});if(s>=to)break}
 return l
}
// The nearest place on such a line: how far off it, how high, which s.
export function nearLine(l,x,z){
 let best=null
 for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz,t=max(0,min(1,((x-a.x)*dx+(z-a.z)*dz)/n)),e=hypot(x-a.x-dx*t,z-a.z-dz*t);if(!best||e<best.e)best={e,y:a.y+(b.y-a.y)*t,s:a.s+(b.s-a.s)*t,i}}
 return best
}
// ---- Off the ends of the middle platform: a landing across behind the gates,
// a flight down its middle to the ground between the two tracks.
const {front,rear}=station
export const ends={
 front:{x0:front,x1:front+.84,z:4.28,y:P,gateZ:3.92,stairs:flight([front+3.5,0,g(front+3.5,0)],[front+.84,0,P],1.1)},
 rear:{x0:rear-.84,x1:rear,z:4.28,y:P,gateZ:3.92,stairs:flight([rear-3.5,0,g(rear-3.5,0)],[rear-.84,0,P],1.1)}
}
// ---- The walkways along the launch track (launchtrack.js) and the steps up to
// their near ends. lat: from, to, off the rails' middle.
const railAt=(()=>{const q=[];for(let x=44;x<=252;x+=1)q.push(frame(sAt(x)).p[1]);return x=>{const u=max(0,min(q.length-1.001,x-44)),i=floor(u);return q[i]+(q[i+1]-q[i])*(u-i)}})()
export const aisle={x0:45.2,x1:251,dy:-1.05,left:[-1.38,-.52],right:[.66,1.66]}
export const aisleY=x=>railAt(x)+aisle.dy
export const launchSteps={
 left:flight([43.55,-.95,g(43.55,-.95)],[45.2,-.95,r2(aisleY(45.2))],.86),
 right:flight([43.55,1.16,g(43.55,1.16)],[45.2,1.16,r2(aisleY(45.2))],1)
}
// ---- Along the brake run on the station's side and round the inside of the
// turn, down by a few steps into a cage on the ground.
export const brakeWalk=(()=>{
 const from=brakeRun.to-22,to=turnFrom+31.2,lat=-1.55,half=.5,dy=-1.05,line=beside(from,to,lat,dy),e=line.at(-1),low=g(e.x+2,e.z),n=max(2,round((e.y-low)/.178))
 return {from,to,lat,half,dy,line,steps:flight([e.x+n*.27,e.z,low],[e.x,e.z,r2(e.y)],.96)}
})()
// The cage round the foot of those steps; its gate is in the side away from
// the track.
export const cage=(()=>{const [x,z,y]=brakeWalk.steps.foot,a=x-.5,b=x+1.15,c=z+.58,d=z-.75;return {h:2.3,y,x0:a,x1:b,z0:d,z1:c,pts:[[a,c],[b,c],[b,d],[a,d]],gate:[x+.45,d]}})()
// ---- Between the two storage tracks: a platform at the height of the trains'
// floors, stairs at its far end.
export const bay={x0:storage.x0+.5,x1:storage.x1+.8,z0:-7,z1:-5.06,z:(storage.z[0]+storage.z[1])/2,y:1.06}
bay.stairs=flight([bay.x1+2.1,bay.z,g(bay.x1+2.1,bay.z)],[bay.x1,bay.z,bay.y],1.2)
// ---- The shed beside the storage tracks, by its walls: the workshop with the
// spare parts. Its door is in the end toward the station.
export const shop=(()=>{const x0=44.45,x1=58.55,z0=-14.05,z1=-10.35,low=r2(max(ground(x0,-12.2),ground(x1,-12.2))+.1)
 return {x0,x1,z0,z1,low,head:2.75,wall:.12,door:{z:-12.2,w:.98,h:2.08},stores:{x:49.3,y:low,z:-12.55},
  // Shelves along the back wall, a bench along the front one, tool chest, parts washer: [x0, x1, z0, z1].
  shelves:[[46.2,54.6,-14.05,-13.45]],bench:[46.4,52.2,-11.05,-10.35],chest:[53.1,54.3,-10.95,-10.35],press:[56.1,57.3,-13.9,-13.1],washer:[56.6,58,-11.15,-10.4]}})()
// The yellow ladder on legs that stands by the storage tracks.
export const stepladder=[41.1,-9.72]
// ---- The building beside the launch with the electrical room in it; where the
// zero of the room's own plan is (engine/switchplan.js). It stands turned half
// round: its door faces the station.
export const house={x0:91.2,x1:105.8,z0:-17.8,z1:-6.2}
// The floor lies just over the ground where that is highest, a step up at the door.
const roomY=r2(max(...[91.4,98.4].flatMap(x=>[-13.2,-10.7].map(z=>ground(x,z))))+.035-.06)
export const here={x:98.75,y:roomY,z:-7.3}
export const plan={x0:.4,x1:7.43,z0:3.42,z1:5.92,floor:.06,ceil:2.68,front:3.92,wall:7.55,door:{z0:4.8,z1:5.75}}
export const cabinets=[
 {id:'main',kind:'main',x:6.1,w:.8,name:'MAIN DISCONNECT',text:'main disconnect'},
 {id:'plc',kind:'plc',x:4.98,w:1.3,name:'RIDE CONTROL · PLC',text:'PLC cabinet'},
 {id:'lift',kind:'lift',x:3.82,w:.9,name:'WINCH PUMPS',text:'winch pump starter'},
 {id:'tires',kind:'bank',x:2.88,w:.9,name:'TIRE DRIVES',text:'tire drives'},
 {id:'switches',kind:'bank',x:1.94,w:.9,name:'TRACK SWITCHES AND TRANSFER',text:'switch and transfer drives'},
 {id:'air',kind:'air',x:.98,w:.94,name:'BRAKE AIR',text:'air compressor'}
]
const made=switchPlan({plan,at:here,half:true,cabinets,doors:{main:[.22,2.8],plc:[.37,2.42],lift:[.2,2.8],tires:[0,2.8],switches:[0,2.8],air:[0,1.62]}})
const lift=q=>({...q,y:here.y+plan.floor})
// The same spots on the floor where it lies.
export const layout={...made,doorSpot:id=>lift(made.doorSpot(id)),lookSpot:id=>lift(made.lookSpot(id)),shutSpot:id=>lift(made.shutSpot(id)),cabinetSpot:id=>lift(made.cabinetSpot(id)),room:{...made.room,floor:here.y+plan.floor,ceil:here.y+plan.ceil}}
export const {cab,leaf,turned,doorSpot,lookSpot,shutSpot,clearZ,cabinetSpot,room}=layout
// ---- The winch's hall: a door for people in the wall toward the launch, wire
// mesh behind the two roll-up doors that stand open for the air.
export const hall={...winchHall,y:hallY,door:{z:7.7,w:.95,h:2.05}}
// What stands in it, as boxes [x0, x1, z0, z1] (winch.js).
export const hallThings=[[295.34,296.04,-7.5,-5.7],[295.34,296.1,-4.95,-3.2],[298.1,299.9,-12.3,-3],[300.9,305.2,-4.3,1.95],[306.3,308.2,-12.3,-4.95],[295.2,296.35,-12.2,-8.6],[297,297.4,5.2,5.6],[306.4,307.2,7.8,8.6],[304.3,306.9,10.5,11.3]]
// ---- The hoist up the mast: its car's middle, its stops. The landing at the
// top lies beside the rails there, a little under them.
export const hoist={x:318.4,z:-15.45,half:.47,low:r2(ground(318.4,-15.45)+.12),high:136.24,speed:5.2}
export const deckTop={y:126.2,x0:313.2,x1:320.8,z0:-21,z1:-7.4,hole:{x0:hoist.x-.72,x1:hoist.x+.72,z0:-17.4,z1:hoist.z+.66}}
export const crest={y:hoist.high,x0:314.5,x1:hoist.x-hoist.half-.06,z0:-19.2,z1:-11.8,gateZ:hoist.z}
