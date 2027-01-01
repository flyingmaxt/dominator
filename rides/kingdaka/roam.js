// Where whoever does the maintenance walks at Kingda Ka: everywhere the crew
// does (walk.js), and over the grounds between what stands there (fences.js),
// down the steps off the platform's ends, along the walkways of the launch
// track and the brakes, onto the platform between the storage tracks, into the
// workshop, the electrical room and the winch's hall, and up the tower with the
// hoist (outside.js). Nothing but the gates stops them, and those open only
// with the right key. DOM-free.
//
// The ways are rectangles in plan, each with its height and where needed a test
// of its own; they touch or overlap where one leads to the next, and leave room
// for the walker's shoulders. What lies one over the other is told apart by the
// height somebody is at.
import {list as crewWays,posts as crewPosts,step as crewStep,footing as crewFooting} from './walk.js'
import {levelAt} from './layout.js'
import {P,ground} from './track.js'
import {corner} from './towerplan.js'
import {gates,gateById,leavesOf,offLine,deepIn,bounds,indoors} from './fences.js'
import {ends,launchSteps,aisle,aisleY,brakeWalk,nearLine,bay,shop,room,leaf,turned,hall,hallThings,hoist,deckTop,crest,onFlight} from './outside.js'
const {min,max,abs,hypot}=Math,body=.19
const box=(x0,x1,z0,z1,o={})=>({x0:min(x0,x1),x1:max(x0,x1),z0:min(z0,z1),z1:max(z0,z1),...o})
// Up or down a flight, a little past its ends.
const along=(f,over=.3)=>{const w=f.w/2-.19,[a,c]=f.foot,[d,e]=f.top,x=f.ux?over:w,z=f.ux?w:over;return box(min(a,d)-x,max(a,d)+x,min(c,e)-z,max(c,e)+z,{y:(x,z)=>onFlight(f,x,z)??(hypot(x-f.foot[0],z-f.foot[1])<hypot(x-f.top[0],z-f.top[1])?f.foot[2]:f.top[2])})}
const flat=(q,y,k=.2,o)=>box(q.x0+k,q.x1-k,q.z0+k,q.z1-k,{y:()=>y,...o}),clear=(things,x,z,r=body)=>!things.some(q=>x>q[0]-r&&x<q[1]+r&&z>q[2]-r&&z<q[3]+r)
const shopThings=[...shop.shelves,shop.bench,shop.chest,shop.press,shop.washer]
const around=(l,m)=>[min(...l.map(p=>p.x))-m,max(...l.map(p=>p.x))+m,min(...l.map(p=>p.z))-m,max(...l.map(p=>p.z))+m]
// The tower's columns where they lean through the platform at the top.
const lean=k=>[126.3,128.1].map(y=>{const a=corner[k](117.5),u=(y-117.5)/(133.4-117.5);return [a[0]+(316.6-a[0])*u,a[2]+(-14.1-a[2])*u]}),leaning=['A','B','C'].map(k=>lean(k).flat())
const inHole=(x,z,k=.17)=>{const h=deckTop.hole;return x>h.x0-k&&x<h.x1+k&&z>h.z0-k&&z<h.z1+k}
const mirror=f=>[1,-1].map(f)
const cabinetFloor=box(room.x0+.22,room.x1-.25,room.z0+.42,room.front-.3,{y:()=>room.floor})
const fixed=[
 // Through the gates at the platform's ends, the landing behind them, down.
 ...Object.values(ends).flatMap(e=>{const k=e.stairs.top[0]>0?1:-1,edge=k>0?e.x0:e.x1;return [
  ...mirror(s=>box(edge-k*.3,edge+k*.35,s*e.gateZ-.16,s*e.gateZ+.16,{y:()=>P})),flat({...e,z0:-e.z,z1:e.z},e.y,.18),along(e.stairs)]}),
 ...Object.values(launchSteps).map(f=>along(f)),
 box(aisle.x0-.1,aisle.x1-.25,-1.2,-.7,{y:aisleY}),box(aisle.x0-.1,aisle.x1-.25,.85,1.48,{y:aisleY}),
 // Along the brakes and round the turn.
 (([a,b,c,d])=>box(a,b,c,d,{in:(x,z)=>nearLine(brakeWalk.line,x,z).e<=brakeWalk.half-.14,y:(x,z)=>nearLine(brakeWalk.line,x,z).y}))(around(brakeWalk.line,.6)),along(brakeWalk.steps),
 flat(bay,bay.y),along(bay.stairs),
 // Indoors.
 box(shop.x0+.24,shop.x1-.22,shop.z0+.22,shop.z1-.22,{y:()=>shop.low,in:(x,z)=>clear(shopThings,x,z)}),box(shop.x0-.5,shop.x0+.4,shop.door.z-shop.door.w/2+.21,shop.door.z+shop.door.w/2-.21,{y:x=>x<shop.x0-.1?ground(x,shop.door.z):shop.low}),
 cabinetFloor,box(room.wall-.5,room.x0+.3,room.door.z0+.2,room.door.z1-.2,{y:x=>x<room.wall-.05?ground(x,(room.door.z0+room.door.z1)/2):room.floor}),
 box(hall.x0+.28,hall.x1-.28,hall.z0+.28,hall.z1-.28,{y:()=>hall.y,in:(x,z)=>clear(hallThings,x,z)}),box(hall.x0-.5,hall.x0+.4,hall.door.z-hall.door.w/2+.21,hall.door.z+hall.door.w/2-.21,{y:x=>x<hall.x0-.1?max(ground(x,hall.door.z),x>hall.x0-.44?hall.y-.15:-9):hall.y}),
 // Up on the tower.
 flat(deckTop,deckTop.y,.24,{in:(x,z)=>!inHole(x,z)&&!leaning.some(l=>offLine(x,z,l)<.42+body)}),flat(crest,crest.y,.22)
]
// The hoist's car, and out of it where it stands: to the cage at the bottom, to
// the platform or the landing at the top.
const carWay=s=>{
 const y=s.hoist?.y??hoist.low,h=hoist.half-.17,at=v=>abs(y-v)<.01,o={y:()=>y},q=[box(hoist.x-h,hoist.x+h,hoist.z-h,hoist.z+h,o)]
 if(at(hoist.low))q.push(box(hoist.x-.24,hoist.x+.24,hoist.z+h-.05,hoist.z+hoist.half+.75,{y:()=>hoist.low}))
 if(at(deckTop.y))q.push(box(deckTop.hole.x0-.45,hoist.x-h+.05,hoist.z-.26,hoist.z+.26,{y:()=>deckTop.y}))
 if(at(crest.y))q.push(box(crest.x1-.45,hoist.x-h+.05,hoist.z-.26,hoist.z+.26,{y:()=>crest.y}))
 return q
}
export const inCar=(s,o=s.mech)=>abs((o.y??P)-(s.hoist?.y??hoist.low))<.3&&abs(o.x-hoist.x)<hoist.half&&abs(o.z-hoist.z)<hoist.half
// The crew's ways on the ground are open ground to somebody who goes round the
// fences by themselves.
const upstairs=crewWays.slice(0,-4)
export const areas=s=>[...upstairs,...fixed,...carWay(s)]
// In the hoist's cage only its car and the sill before it: with the car away
// there is a shaft.
const inCage=(x,z)=>abs(x-hoist.x)<hoist.half+.3&&abs(z-hoist.z)<hoist.half+.34
const openGround=(x,z)=>x>bounds.x0&&x<bounds.x1&&z>bounds.z0&&z<bounds.z1&&!indoors(x,z)&&!inCage(x,z)
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9&&(!a.in||a.in(x,z))
const heightIn=(a,x,z)=>a.y?a.y(x,z):levelAt(x,z)
// Leaves of the gates near them, as lines: shut, or where they stand open.
const barred=(s,me,y)=>gates.filter(g=>abs(g.y-y)<1&&hypot(g.at[0]-me.x,g.at[1]-me.z)<3.2+g.w&&!(g.lock==='door'&&s.gates[g.id].open)).flatMap(g=>{const u=s.gates[g.id].u;return leavesOf(g,u<.55&&!s.gates[g.id].open?0:u).map(l=>({l,now:offLine(me.x,me.z,l)}))})
// The transfer piece where it lies aside, with or without a train on it.
const pieceAt=(s,x,z)=>s.table?.z&&x>22.2&&x<38.5?max(0,.95-abs(z-s.table.z)):0
// Whether they stand where trains run: nothing may move then.
export function outThere(o){
 const y=o.y??P
 if(o.x>aisle.x0-1.8&&o.x<aisle.x1&&abs(o.z)<1.75&&abs(y-aisleY(max(aisle.x0,o.x)))<1)return true
 const q=nearLine(brakeWalk.line,o.x,o.z);if(q.e<brakeWalk.half+.1&&abs(q.y-y)<.6)return true
 const e=o.x>0?ends.front:ends.rear;if((o.x>e.x0&&o.x<e.x1||onFlight(e.stairs,o.x,o.z)!=null)&&abs(o.z)<e.z)return true
 return y>deckTop.y-1
}
const posts=crewPosts.map(p=>({...p})),bridgePosts=[[14.07,-3.4],[14.07,3.45],[-15.02,-3.2],[-15.02,3.2],[-17.08,-3.2],[-17.08,3.2]].map(([x,z])=>({x,z,hx:.09,hz:.09,y:P}))
const inPost=(x,z,y)=>{let d=0;for(const p of [...posts,...bridgePosts])if(abs(p.y-y)<1.2)d=max(d,min(p.hx+.18-abs(x-p.x),p.hz+.18-abs(z-p.z)));return d}
const leafLine=s=>s.openCabinet?leaf(s.openCabinet).map(turned):null
// The floor under somebody at x, z whose feet are now at y.
export function footing(s,x,z,y=P,o){
 if(!o?.mech)return crewFooting(s,x,z,y)
 let best=null
 if(openGround(x,z)&&deepIn(x,z)<=0)best=ground(x,z)
 for(const a of areas(s))if(within(a,x,z)){const h=heightIn(a,x,z);if(best==null||abs(h-y)<abs(best-y))best=h}
 return best
}
// One step of dx, dz for me {x, z, y}: straight on, along whatever is in the
// way, or past its end when that is close by. others: people to step round.
export function step(s,me,dx,dz,others=[]){
 // Somebody else at the cabinets stays at the cabinets: between them and the
 // station lie gates that are not theirs to open.
 const self=s.wrench&&me===s.mech,inside=!self&&s.inCabinets(me);if(!self&&!inside)return crewStep(s,me,dx,dz,others)
 const list=inside?[cabinetFloor]:areas(s),y=me.y??P,deep=inPost(me.x,me.z,y),bars=barred(s,me,y),stuck=deepIn(me.x,me.z),door=indoors(me.x,me.z)==='house'?leafLine(s):null,near=door?offLine(me.x,me.z,[door[0].x,door[0].z,door[1].x,door[1].z]):0,under=pieceAt(s,me.x,me.z)
 const floor=(x,z,from=y)=>{
  const c=inPost(x,z,from);if(c>1e-9&&c>=deep)return null
  if(door){const d=offLine(x,z,[door[0].x,door[0].z,door[1].x,door[1].z]);if(d<body&&d<=near)return null}
  for(const q of bars){const d=offLine(x,z,q.l);if(d<body+.02&&d<=q.now)return null}
  const hits=list.filter(a=>within(a,x,z)).map(a=>heightIn(a,x,z)).filter(h=>abs(h-from)<.45)
  if(hits.length)return hits.reduce((p,q)=>abs(q-from)<abs(p-from)?q:p)
  if(openGround(x,z)){const h=ground(x,z),d=deepIn(x,z),p=pieceAt(s,x,z);if(abs(h-from)<.45&&(d<=0||d<stuck)&&(p<=0||p<under))return h}
  return null
 }
 const to=(x,z)=>{const h=floor(x,z);if(h==null)return false;me.x=x;me.z=z;me.y=h;return true}
 const len=hypot(dx,dz);if(!len)return null
 for(const p of others){
  const rx=me.x+dx-p.x,rz=me.z+dz-p.z,d=hypot(rx,rz)
  if(d>=.46||abs((p.y??P)-y)>1||rx*dx+rz*dz>0&&d>hypot(me.x-p.x,me.z-p.z))continue
  const k=d>.01?.46/d:1,sx=p.x+rx*k-me.x,sz=p.z+rz*k-me.z,q=min(1,len*1.2/(hypot(sx,sz)||1));let tx=sx*q,tz=sz*q
  if(hypot(tx,tz)<len*.15){tx=-dz;tz=dx}
  to(me.x+tx,me.z+tz)||to(me.x+dz,me.z-dx);return null
 }
 if(to(me.x+dx,me.z+dz))return null
 for(const [ax,az] of abs(dx)>abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]])if(hypot(ax,az)>.4*len&&to(me.x+ax,me.z+az))return null
 const ux=dx/len,uz=dz/len
 for(let k=.05;k<.61;k+=.05)for(const side of [1,-1]){
  const nx=-uz*side,nz=ux*side,h=floor(me.x+nx*k,me.z+nz*k)
  if(h==null||floor(me.x+nx*k+ux*.12,me.z+nz*k+uz*.12,h)==null)continue
  const q=min(k,len);if(to(me.x+nx*q,me.z+nz*q))return null
 }
 for(const [ax,az] of [[dx,0],[0,dz]])if((ax||az)&&to(me.x+ax,me.z+az))return null
 return inside?'The way out is through the gates, and those are maintenance\'s. G goes back to the panel.':'There is no way through here.'
}
export {gateById}
