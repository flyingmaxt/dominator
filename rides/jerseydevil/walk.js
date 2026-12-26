// Where the player can walk around Jersey Devil Coaster: the booth, the
// landing outside its door and from there the platform or the pen in front with
// its gate to the queue; both sides of the platform, the exit ramp, round under
// the lift to the queue's stairs, the crew's stairs at the rear. DOM-free.
// Rectangles in plan that touch where one leads to the next, each already
// leaving room for the walker's shoulders. The slot the trains run in is never
// crossed: the way to the other side is down and round, as for the real crew.
// The walkways along the track (outside.js) are open only while no train can
// be sent; from the platform one leads to the lift's stairs and one over the
// transfer table to the final brakes. Beside the foot of the crew's stairs is
// the door of the power room.
// Whoever does the maintenance walks anywhere on the ground as well, between
// what stands there (fences.js), and only the gates stop them.
import {station,levelAt} from './platform.js'
import {P,carS,wrap,at} from './track.js'
import {strips,stripLevel,tableLane,spiral} from './outside.js'
import {gates,leavesOf,offLine,deepIn,bounds} from './fences.js'
import {stairs,pad} from './stairs.js'
import {room,leaf,turned} from './power.js'
import {shop,stairY} from './defects.js'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o}),crew=stairs.crew.flights[0]
const b=station.booth,rail=station.rail,[chest,chest2]=station.chests,L0=station.landing,line=station.line,[g0,g1]=line.queue
const list=[
 // The booth, clear of the panel under its window, its door and the landing;
 // off it between the corner of the booth and the rail to the platform.
 box(b.x0+.3,b.x1-.3,b.z0+.32,-2.8),box(b.x1-.4,b.x1+.4,b.door.z0+.2,b.door.z1-.2),box(L0.x0+.2,L0.x1-.2,-3.0,L0.z1-.16),box(L0.x0+.2,L0.x0+.36,-3.0,-.72),
 // The load side: from the rear to the deck box beside the booth, past both,
 // and round the bollard at the line close to the cars.
 box(-14.9,chest2[0]-.2,rail.load+.24,-.72),box(chest2[0]-.25,b.x0-.1,chest2[3]+.2,-.72),box(b.x0-.3,6.06,b.z1+.26,-.72),box(5.7,6.06,-1,-.5),box(6,6.62,-.6,-.5),box(6.56,6.9,-1.5,-.5),box(6.56,16.1,rail.side+.22,-.72),
 // The pen in front of the booth and its gate to the queue.
 box(L0.x1-.34,L0.x1+.4,-2.72,rail.side-.22),box(L0.x1+.3,16.05,rail.far+.22,rail.side-.22),box(g0+.24,g1-.24,rail.far-.3,rail.far+.3),
 // Through the queue's opening, along the back and past the booth to the stairs.
 box(station.queueGap[0]+.2,station.queueGap[1]-.2,-3.3,-2.7),box(-13.2,b.x0-.26,-5.02,-3.26),box(b.x0-.3,b.x1+.3,-5.02,b.z0-.26),box(b.x1+.26,15.6,-5.02,rail.far-.22),
 box(15.5,21.9,-5.0,-3.9),
 // The unload side, the wide part at the exit and the ramp down.
 // It narrows beside the white deck box; past the line between the bollard and
 // the rail, or through the gate.
 box(-14.9,chest[0]-.2,.78,rail.unload-.32),box(chest[0]-.25,chest[1]+.25,.78,chest[2]-.2),box(chest[1]+.2,6.02,.78,rail.unload-.32),box(5.9,6.7,.78,.97),box(5.9,6.7,line.z0+.24,line.z1-.24),box(6.5,16.1,.78,rail.unload-.32),box(station.exitGap[0]+.24,station.exitGap[1]-.24,2.9,5.5),box(-8.6,12.3,4.3,5.42),
 // On the ground: from the ramp's foot round under the lift.
 box(11.9,14.6,4.3,8.4),box(14.5,29.8,6.9,8.4),box(28.3,29.8,-5.1,7),box(21.6,28.4,-5.1,-3.8),
 // The crew's stairs at the rear and the pad at their foot.
 box(stairs.crew.foot[0]-.2,-14.7,crew.z-.4,crew.z+.4),box(pad.x0+.3,crew.x-.25,pad.z0+.3,pad.z1-.3),box(crew.x-.4,pad.x1-.1,pad.z0+.3,crew.z-crew.w/2-.32),
 // The power room: its doorway, the aisle in front of the cabinets, round the
 // column of the roof that stands in it, past the shelf up to the compressor.
 ...[[room.wall-.3,room.x0+.3,room.door.z0+.24,room.door.z1-.24],[room.x0+.24,room.x1-.24,-4.42,-3.44],[room.x0+.24,-14.24,room.z0+.24,-4.3],[-13.56,-12.2,room.z0+.24,-4.3],[-12.3,-11.05,-4.62,-4.3]].map(q=>box(...q,{level:()=>room.floor}))
]
// Maintenance's own ways: to the lift's drive, and from the foot of the crew's
// stairs under the track and the transfer table to the door of the storage
// building; inside along its front, up to the walkways between the trains and
// under the last train to the spare parts.
const ground=()=>0,floor=()=>shop.floor,drive=box(22.6,26.6,-4,-1.72,{level:ground}),half=shop.walk.w/2-.13,yard=[
 box(-24.1,pad.x0+.5,-4.9,pad.z1-.35,{level:ground}),box(-24.1,-22.1,-4.9,3.05,{level:ground}),box(-30.5,-22.1,2.05,3.05,{level:ground}),
 box(shop.hall.x1-.1,-30.4,shop.door.z-.24,shop.door.z+.24,{level:floor}),box(shop.hall.x0,shop.hall.x1,2.25,10.3,{level:floor}),box(-32.7,shop.hall.x0+.1,9.95,10.18,{level:floor}),box(-34.9,-32.35,9.2,9.5,{level:floor}),box(-35.05,-32.35,9.95,10.18,{level:floor}),box(-34.9,-32.35,9.2,10.18,{level:floor}),
 ...shop.walks.flatMap(z=>[box(shop.stair.x1-.02,shop.stair.x0+.14,z-half,z+half,{level:x=>stairY(x)}),box(shop.walk.x1+.25,shop.walk.x0,z-half,z+half,{level:()=>shop.deck})])
]
const staff='Only maintenance goes in there.'
const closed='Trains can run out there. RIDE STOP first, then RIDE MODE off AUTO, or the EMERGENCY STOP in.'
const outer=strips.map(q=>{const X=q.pts.map(p=>p[0]),Z=q.pts.map(p=>p[2]);return {...box(Math.min(...X)-.3,Math.max(...X)+.3,Math.min(...Z)-.3,Math.max(...Z)+.3),level:(x,z)=>stripLevel(q,x,z)}})
// The spiral stairs to the block brake: how high its treads are at x, z near a
// height y; the way in at their foot; the landing at the top.
const turn=2*Math.PI/spiral.step
const treadAt=(x,z,y)=>{const i0=(Math.atan2(z-spiral.z,x-spiral.x)-spiral.start)/spiral.step,k=Math.round((y/spiral.h-i0)/turn),i=[k-1,k,k+1].map(k=>i0+k*turn).filter(i=>i>-.2&&i<spiral.n+.8).sort((a,b)=>Math.abs(a*spiral.h-y)-Math.abs(b*spiral.h-y))[0];return i==null?null:Math.max(0,Math.min(spiral.top,i*spiral.h))}
const {x:sx,z:sz}=spiral,ringed=(x,z)=>{const r=Math.hypot(x-sx,z-sz);return r>.36&&r<.8}
const spiralWay=[
 box(sx-.8,sx+.8,sz-.8,sz+.8,{level:(x,z,y)=>ringed(x,z)?treadAt(x,z,y):null}),
 box(sx+.02,sx+.95,sz+.4,sz+1.4,{level:(x,z)=>{const a=Math.atan2(z-sz,x-sx);return a<Math.PI/2&&a>.72?0:null}}),
 box(sx-.72,sx+.92,sz-.95,sz-.42,{level:()=>spiral.top}),box(sx+.42,sx+1,sz-1.4,sz-.5,{level:()=>spiral.top}),box(sx-.8,sx-.38,sz-.5,sz-.12,{level:()=>spiral.top})
]
export const onSpiral=o=>o.y>-.01&&o.y<spiral.top-.02&&ringed(o.x,o.z)&&treadAt(o.x,o.z,o.y)!=null&&Math.abs(treadAt(o.x,o.z,o.y)-o.y)<.3
// Up or down it with a view that turns along: v meters, forward for the way
// somebody looks (yaw). Returns how far the view turns.
export function climb(me,v,yaw){
 const a=Math.atan2(me.z-sz,me.x-sx),up=Math.sin(yaw)*-Math.sin(a)+Math.cos(yaw)*Math.cos(a)>=0?1:-1,i=me.y/spiral.h,to=Math.max(-1.1,Math.min(spiral.n,i+up*v/.6/spiral.step)),b=spiral.start+to*spiral.step
 const r=.6;me.x=sx+Math.cos(b)*r;me.z=sz+Math.sin(b)*r;me.y=Math.max(0,to*spiral.h)
 if(to<=-1.05){me.z+=.3;me.x+=.1}
 return -(to-i)*spiral.step
}
export function areas(s){
 // The gates stop maintenance, not a word.
 const no=s.mayEnter()||s.wrench?undefined:closed,z=s.table.z||0
 const own=s.wrench?undefined:staff
 return [...list,...s.wrench?[]:[{...drive,no}],...yard.map(q=>({...q,no:own})),{...tableLane,z0:tableLane.z0+z,z1:tableLane.z1+z,no,level:()=>tableLane.y},...outer.map(q=>({...q,no})),...s.wrench?spiralWay:[],...s.crossLane?.()??[]]
}
// Leaves of gates near somebody, as lines: shut, or where they stand open.
const barred=(s,me,y)=>s.wrench?gates.filter(g=>Math.abs(g.y-y)<1&&Math.hypot(g.at[0]-me.x,g.at[1]-me.z)<4.5&&!(g.lock==='door'&&s.gates[g.id].open)).flatMap(g=>{const u=s.gates[g.id].u;return leavesOf(g,u<.55&&!s.gates[g.id].open?0:u).map(l=>({l,now:offLine(me.x,me.z,l)}))}):[]
export function cars(s){
 return s.trains.filter(t=>!t.lane&&!t.back).flatMap(t=>carS(t.s).map((c,k)=>{const q=at(wrap(c));return {x:q.x,y:q.y,z:q.z??0,first:!k}})).filter(c=>c.x>-18&&c.x<20&&Math.abs(c.z)<3&&c.y<P+1)
}
const CAR=1.2
const body=.19,side=.4
const inCar=(list,x,z)=>list.reduce((d,c)=>Math.max(d,Math.min(CAR/2+body-Math.abs(x-c.x)+(c.first&&x>c.x?.75:0),side+body-Math.abs(z-c.z))),0)
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9&&(!a.level||a.level(x,z,0)!=null)
const height=(a,x,z,y)=>a.level?a.level(x,z,y):levelAt(x,z)
// A cabinet's door that stands open in the power room.
const leafOf=s=>s.openCabinet?leaf(s.openCabinet).map(turned):null
const atLeaf=([a,b],x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
// What one stands on at x, z; the power room lies under the platform, so there
// near a height y.
export function footing(s,x,z,y=P){const l=areas(s).filter(a=>within(a,x,z)).map(a=>height(a,x,z,y));if(s.wrench&&openGround(x,z)&&deepIn(x,z)<=0)l.push(0);return l.length?l.reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a):null}
const openGround=(x,z)=>x>bounds.x0&&x<bounds.x1&&z>bounds.z0&&z<bounds.z1
// One step of dx, dz for me {x,z,y}: straight on, sliding along whatever is in
// the way, or past it when the way is within reach. Returns why not, if a
// closed area is what stopped it.
export function step(s,me,dx,dz,others=[]){
 const list=areas(s),y=me.y??P,here=list.filter(a=>within(a,me.x,me.z)),inside=here.length>0&&here.every(a=>a.no),train=y>P-.6?cars(s):[],deep=inCar(train,me.x,me.z),door=y<1?leafOf(s):null,near=door?atLeaf(door,me.x,me.z):0,bars=barred(s,me,y),free=s.wrench&&y<.45,stuck=free?deepIn(me.x,me.z):0
 let why=null
 const floor=(x,z)=>{
  const c=inCar(train,x,z);if(c>1e-9&&c>=deep)return null
  if(door){const d=atLeaf(door,x,z);if(d<body&&d<=near)return null}
  for(const q of bars){const d=offLine(x,z,q.l);if(d<body+.02&&d<=q.now)return null}
  const hits=list.filter(a=>within(a,x,z)),ok=hits.filter(a=>!a.no||inside),h=ok.map(a=>height(a,x,z,y)).find(h=>h!=null&&Math.abs(h-y)<.5)
  if(h!=null)return h
  if(free&&openGround(x,z)){const d=deepIn(x,z);if(d<=0||d<stuck)return 0}
  if(!ok.length)why??=hits.find(a=>a.no)?.no??null
  return null
 }
 const to=(x,z)=>{const h=floor(x,z);if(h==null)return false;me.x=x;me.z=z;me.y=h;return true}
 const len=Math.hypot(dx,dz);if(!len)return null
 for(const p of others){
  const rx=me.x+dx-p.x,rz=me.z+dz-p.z,d=Math.hypot(rx,rz)
  if(d>=.46||Math.abs((p.y??P)-y)>1||rx*dx+rz*dz>0&&d>Math.hypot(me.x-p.x,me.z-p.z))continue
  const k=d>.01?.46/d:1,sx=p.x+rx*k-me.x,sz=p.z+rz*k-me.z,q=Math.min(1,len*1.2/(Math.hypot(sx,sz)||1));let tx=sx*q,tz=sz*q
  if(Math.hypot(tx,tz)<len*.15){tx=-dz;tz=dx}
  to(me.x+tx,me.z+tz)||to(me.x+dz,me.z-dx);return null
 }
 if(to(me.x+dx,me.z+dz))return null
 const first=why
 for(const [ax,az] of Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]])if(Math.hypot(ax,az)>.4*len&&to(me.x+ax,me.z+az))return null
 const ux=dx/len,uz=dz/len
 for(let k=.05;k<.61;k+=.05)for(const d of [1,-1]){
  const nx=-uz*d,nz=ux*d;if(floor(me.x+nx*k,me.z+nz*k)==null||floor(me.x+nx*k+ux*.12,me.z+nz*k+uz*.12)==null)continue
  const q=Math.min(k,len);if(to(me.x+nx*q,me.z+nz*q))return null
 }
 for(const [ax,az] of [[dx,0],[0,dz]])if((ax||az)&&to(me.x+ax,me.z+az))return first
 return first??why
}
