// Where a person can walk around Superman: the station, the operator's booth,
// the walkways in front of and behind it, the stairs up the lift, and the way
// down the emergency stairs and round the front to the electrical room under
// the platform. DOM-free. The areas are rectangles in plan (or, up the lift, a
// test of their own) that touch or overlap where one leads to the next; each
// already leaves room for the walker's shoulders.
//
// Everything beyond the station's ends is the ride's restricted area: closed
// to everybody who has not locked the ride out with a padlock of their own
// (lockout.js), but for the operator on the way to the transfer panel with
// TRANSFER on, or to the box at the lift with the ride stopped in MANUAL.
//
// Whoever does the maintenance (upkeep.js) walks everywhere else as well: over
// the grounds between what stands there (fences.js), up into the storage shed,
// up the ladder to the lift's drive and out along the service brake. Nothing
// but the gates stops them, and those open only with the right key.
import {station,levelAt} from './platform.js'
import {CARS,CAR,rowX,P,RAIL,carS,wrap,carBox,girth,at,ground,frame,walks} from './track.js'
import {stairs,onStairs} from './stairs.js'
import {onWay,footAt,rear,rearY,rearSide,underTrack,driveAt,driveOf,driveDeck,ladder} from './footway.js'
import {lup,deckPlane,floorBy,depth,boxes} from './lup.js'
import {room,leaf,turned} from './power.js'
import {middle} from './cross.js'
import {gates,leavesOf,offLine,deepIn,bounds} from './fences.js'
import {svcStairs,onSvc} from './outside.js'
import {shop,stairY,yardY} from './shed.js'
const closed='Restricted area. Lock the ride out first: LOCKOUT switch OFF (in the booth), hasp on, your padlock closed and its key out. With the power on it is only open for the transfer panel, with TRANSFER on, or for the box at the lift, with the ride stopped in MANUAL.'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
const away='Stay clear of the track while a train is moving.'
// The steel posts on both sides of the track.
const posts=station.columns.flatMap(x=>[1,-1].map(k=>({x,y:P,z:k*station.columnZ,front:.13,back:-.13,side:.13})))
const onDeck=s=>{
 const p=deckPlane(s.lup.s),e=s.evac?.site==='lift'&&s.evac.board!=null?s.stepAhead(s.evac.board):null,end=e==null?0:boxes('lift',s.lup.s,1).at(-1)[0]-.12
 return (x,z)=>{const q=p.at(x,z);return Math.abs(q.d)<lup.half-.1&&q.lat>-2.16&&q.lat<lup.lat[1]-.22&&(e==null||q.d<e+depth[0]-.16||q.d>e+depth[1]+.16||q.lat<end-.1)}
}
// ---- Maintenance's own ways. The service brake's walkway as a line, and how
// high it is beside it.
const svcLine=(()=>{const l=[];for(let q=walks.sv[0];q<=walks.sv[1]+.01;q+=.5){const {p}=frame(q);l.push([p[0],p[2],p[1]+walks.brake.y])}return l})()
export function svcWalk(x,z,half=walks.brake.w-.25){
 let best=null
 for(let i=1;i<svcLine.length;i++){const [a,b,h]=svcLine[i-1],[c,d,k]=svcLine[i],dx=c-a,dz=d-b,n=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/n)),e=Math.hypot(x-a-dx*t,z-b-dz*t);if(e<=half&&(!best||e<best.e))best={e,y:h+(k-h)*t}}
 return best?.y??null
}
const around=(l,m=1)=>[Math.min(...l.map(p=>p[0]))-m,Math.max(...l.map(p=>p[0]))+m,Math.min(...l.map(p=>p[1]))-m,Math.max(...l.map(p=>p[1]))+m]
const hall={x0:shop.cellar.x0-.05,x1:shop.front+.42,z0:shop.cellar.z0-.1,z1:shop.cellar.z1-.05},deckHalf=shop.deckW-.17,stepHalf=shop.stair.w/2-.19,{up}=shop
const deckAt=[[-1.4,.74],[1.62,.74],[1.62,1.52],[-1.4,1.52]].map(([u,v])=>{const q=driveAt(u,v);return [q.x,q.z]})
const own=[
 // Up from the yard into the shed, round the trains, up to the walkway
 // between them; the store room below its floor.
 box(up.x1-.25,up.x0+.42,up.z-up.w/2+.2,up.z+up.w/2-.2,{y:yardY}),
 box(hall.x0,hall.x1,hall.z0,hall.z1,{y:()=>shop.floor,in:(x,z)=>!(x<shop.stair.x0+.17&&x>shop.walk.x1-.35&&Math.abs(z-shop.deckZ)<shop.stair.w/2+.17)}),
 box(shop.stair.x1-.05,shop.stair.x0+.3,shop.deckZ-stepHalf,shop.deckZ+stepHalf,{y:stairY}),
 box(shop.walk.x1+.16,shop.walk.x0+.02,shop.deckZ-deckHalf,shop.deckZ+deckHalf,{y:()=>shop.deck}),
 box(-32.95,-31.85,shop.door.z-shop.door.w/2+.21,shop.door.z+shop.door.w/2-.21,{y:()=>shop.low}),
 box(shop.room.x0+.24,shop.room.x1-.2,shop.room.z0+.24,shop.room.z1-.24,{y:()=>shop.low,in:(x,z)=>!shop.shelves.some(q=>x>q[0]-.2&&x<q[1]+.2&&z>q[2]-.2&&z<q[3]+.2)}),
 // The lift's drive on its platform, over the walkway.
 (([a,b,c,d])=>box(a,b,c,d,{y:()=>ladder.high,in:(x,z)=>{const [u,v]=driveOf(x,z);return u>=driveDeck.u[0]&&u<=driveDeck.u[1]&&v>=driveDeck.v[0]&&v<=driveDeck.v[1]}}))(around(deckAt,0)),
 // At the foot of its ladder, a little nearer to the rail than the crew goes.
 (([a,b,c,d])=>box(a,b,c,d,{y:()=>ladder.low,in:(x,z)=>{const [u,v]=driveOf(x,z);return Math.abs(u-ladder.u)<.32&&v>1.9&&v<=ladder.v+.06}}))(around([driveAt(ladder.u,1.9),driveAt(ladder.u,2.3)].map(q=>[q.x,q.z]),.4)),
 // The stairs to the service brake and its walkway.
 (([a,b,c,d])=>box(a,b,c,d,{y:(x,z)=>onSvc(x,z),in:(x,z)=>{const [u,v]=svcStairs.local(x,z),{w,top,run,land}=svcStairs;return onSvc(x,z)!=null&&u>.16&&u<top+run+land-.18&&(v<w-.18&&(u<top+run||v>.16||v<0)||v>w+.28&&v<2*w-.06||u>top+run+.1&&v>.16&&v<2*w-.06)}}))(around([[0,-.3],[7,-.3],[7,1.9],[0,1.9]].map(q=>svcStairs.place(...q)),.2)),
 (([a,b,c,d])=>box(a,b,c,d,{y:(x,z)=>svcWalk(x,z,walks.brake.w+.3),in:(x,z)=>{const [u,v]=svcStairs.local(x,z);return svcWalk(x,z)!=null||u>.2&&u<svcStairs.top-.1&&v>-.5&&v<.1}}))(around(svcLine.map(q=>[q[0],q[1]]),2.3))
]
// Somebody on the ladder to the lift's drive, or null: up or down as they walk
// toward it or away from it.
export const onLadder=o=>{const [u,v]=driveOf(o.x,o.z);return Math.abs(u-ladder.u)<.34&&v>ladder.v-.16&&v<ladder.v+.12&&(o.y??P)>ladder.low+.02&&(o.y??P)<ladder.high-.02}
function climb(me,dx,dz){
 const [u,v]=driveOf(me.x,me.z),[u1,v1]=driveOf(me.x+dx,me.z+dz),y=me.y??P,go=v-v1,on=onLadder(me)
 // From the platform's edge out onto it, backward.
 if(!on){
  if(Math.abs(y-ladder.high)<.06&&go<0&&v1>ladder.edge&&Math.abs(u-ladder.u)<.3){const q=driveAt(ladder.u,ladder.v);Object.assign(me,{x:q.x,z:q.z,y:ladder.high-.1});return true}
  if(!(Math.abs(y-ladder.low)<.06&&go>.2*Math.hypot(dx,dz)&&v<=ladder.v+.1&&v>ladder.rungs-.05&&Math.abs(u-ladder.u)<.32))return false
  const q=driveAt(ladder.u,ladder.v);me.x=q.x;me.z=q.z
 }
 me.y=y+go*.62
 if(me.y>=ladder.high-.03){const q=driveAt(ladder.u,ladder.edge-.06);Object.assign(me,{x:q.x,z:q.z,y:ladder.high})}
 else if(me.y<=ladder.low+.03){const q=driveAt(ladder.u,ladder.v+(go<0?.02:0));Object.assign(me,{x:q.x,z:q.z,y:ladder.low});return go>=0}
 return true
}
const openGround=(x,z)=>x>bounds.x0&&x<bounds.x1&&z>bounds.z0&&z<bounds.z1
// Leaves of the gates near them, as lines: shut, or where they stand open.
const barred=(s,me,y)=>gates.filter(g=>Math.abs(g.y-y)<1&&Math.hypot(g.at[0]-me.x,g.at[1]-me.z)<4.5&&!(g.lock==='door'&&s.gates[g.id].open)).flatMap(g=>{const u=s.gates[g.id].u;return leavesOf(g,u<.55&&!s.gates[g.id].open?0:u).map(l=>({l,now:offLine(me.x,me.z,l)}))})
// Whether they stand where trains run, or by the lift, the brakes, the
// transfer track: nothing may move then.
export function outThere(o){
 const y=o.y??P
 if(o.x<station.rear-.15&&o.x>rear.x0&&Math.abs(o.z)<2.6&&Math.abs(y-rearY(o.x))<.6)return true
 if(o.x>station.front+.15&&o.z>-3&&(()=>{const q=onWay(o.x,o.z);return !!q&&Math.abs(y-footAt(o.x,o.z))<.6})())return true
 if(onLadder(o)||y>ladder.high-.1&&y<ladder.high+.3&&own.some(a=>a.y()===ladder.high&&within(a,o.x,o.z)))return true
 return y>3&&svcWalk(o.x,o.z,walks.brake.w+.3)!=null&&Math.abs(svcWalk(o.x,o.z,walks.brake.w+.3)-y)<.6
}
// who: 'op', 'maintenance' or an attendant's number; left out, the closed areas
// are closed. mech: whoever does the maintenance with their own hands.
export function areas(s,{who,mech=false}={}){
 const t=s.stationTrain,parked=!!t&&!t.v&&s.floor>.995&&t.tilt<.01&&!s.sequence,off=!s.run||s.desk.mode==='transfer'
 const open=parked?null:'The floor is away or a train is moving. Cross only with a train parked and the floor up.'
 const near=parked||off?null:away,between=!t&&off&&s.floor>.995?null:open
 // The gates stop maintenance, not a word.
 const no=mech||s.mayEnter?.(who)?null:closed,b=station.booth
 const land=(x0,x1,z0,z1,o)=>box(x0,x1,z0,z1,{y:ground,...o})
 const out=stairs.out
 return [
  // The booth up to its desks, and the way in beside the panel.
  box(b.x0+.27,b.x1-.27,b.z0+.27,b.z1-.27),box(b.x0-.45,b.x0+.4,b.door.z0+.2,b.door.z1-.2),
  // The exit platform up to the fence, and past the booth beside the train.
  box(-8.9,9.1,-7.5,-1.92),box(9,11.25,-1.98,-1.74),
  // The load side up to the gates; round their front end to the emergency stairs.
  box(-8.9,11.2,1.92,2.95),box(10.65,11.1,2.8,7.75),box(2.65,11.1,7.5,7.8),box(2.7,3.4,7.7,9.1),
  {...box(2.5,8.1,8,10.8),in:(x,z)=>onStairs(out,x,z)!=null,y:(x,z)=>onStairs(out,x,z)},
  // Along the train, and across on the floor between its cars.
  ...[1,-1].map(k=>box(-8.9,11.2,k>0?1.4:-1.98,k>0?1.98:-1.4,{no:near})),
  // Its middle, over the track, only by hand signal (cross.js).
  ...Array.from({length:CARS},(_,i)=>i).flatMap(i=>[[-1.6,-middle+.05],[middle-.05,1.6],[-middle,middle]].map(([a,b],n)=>box(rowX(i)+carBox.front+girth,rowX(i)+CAR+carBox.back-girth,a,b,{no:between??(n===2?s.crossNo?.(who,i)??null:null)}))),
  // Off the front onto the walkway under the track and up beside the lift; off
  // the back to the transfer track and the safety brake.
  ...[1,-1].map(k=>box(10.9,12,k>0?1.74:-1.98,k>0?1.98:-1.74,{no,y:x=>x<=station.front?P:footAt(x,0)})),
  {...box(station.front,22,-3,80),no,in:(x,z)=>{const q=onWay(x,z);return !!q&&Math.abs(q.lat)<=q.w},y:footAt},
  // On the platform for the evacuation, wherever it stands, round the step on it.
  ...(s.lup?[{...box(station.front,24,-3,80),no,in:onDeck(s),y:(x,z)=>floorBy(s.lup.s,x,z)}]:[]),
  ...[1,-1].map(k=>box(-9.6,-8.7,k>0?1.6:-1.98,k>0?1.98:-1.6,{no,y:x=>x>=station.rear?P:rearY(x)})),
  {...box(rear.x0+.3,station.rear,-2.3,2.3),no,in:(x,z)=>{const [a,b]=rearSide(x);return z>=a&&z<=b},y:rearY},
  // Down on the ground, round the corner of the platform to the electrical
  // room under it, in front of its cabinets.
  land(2.4,3.7,9.7,12),land(2.4,13.2,11.1,12),land(room.wall+.25,13.2,room.door.z0+.2,12),
  box(room.x1-.3,room.wall+.5,room.door.z0+.2,room.door.z1-.2,{y:(x,z)=>x>room.wall?ground(x,z):room.floor}),
  box(room.x0+.25,room.x1-.22,room.front+.3,room.z1-.42,{y:()=>room.floor}),
  ...mech?own:[]
 ]
}
// Every car near the platform's level, where it stands now.
export function cars(s){
 const out=[]
 for(const t of s.trains){
  const side=s.besides(t),shed=side&&t.phase!=='tableHold',here=at(wrap(t.s)),off=side?{x:side.x-here.x,z:side.z}:{x:0,z:0}
  carS(t.s).forEach(c=>{const q=at(wrap(c));if(q.y<RAIL+.8&&q.x<station.front&&Math.abs(q.z??0)<1)out.push({x:q.x+off.x,y:q.y-RAIL+P,z:(q.z??0)+off.z,front:carBox.front,back:carBox.back,side:carBox.side-(shed?.12:0),s:wrap(c)})})
 }
 return out
}
// The nearest place to x,z where a person's body, r in radius, is clear of
// the furniture in the booth. Its corners are rounded off, so that walking
// into one leads round it.
const body=.19
function clearOfDesks(x,z,y){
 const b=station.booth;if(x<b.x0||x>b.x1||z>b.z1||z<b.z0||Math.abs(y-P)>.5)return [x,z]
 for(let n=0;n<2;n++)for(const d of Object.values(station.desks)){
  const nx=Math.max(d.x0,Math.min(d.x1,x)),nz=Math.max(d.z0,Math.min(d.z1,z)),a=x-nx,b=z-nz,l=Math.hypot(a,b)
  if(l>=body)continue
  if(l>1e-6){x=nx+a/l*body;z=nz+b/l*body}else z=d.z0-body
 }
 return [x,z]
}
// How far x,z is inside a car or a post with room for the walker's body; 0 when clear.
const inCar=(list,x,z,y,room=girth)=>{
 let d=0
 for(const c of list)if(Math.abs(c.y-y)<2)d=Math.max(d,Math.min(x-c.x-c.back+room,c.x+c.front+room-x,c.side+room-Math.abs(z-c.z)))
 return d
}
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9&&(!a.in||a.in(x,z))
const heightIn=(a,x,z)=>a.y?a.y(x,z):levelAt(x,z)
// The floor under someone at x,z whose feet are now at y.
export function footing(s,x,z,y=P,o){
 let best=null
 if(o?.mech&&openGround(x,z)&&deepIn(x,z)<=0)best=ground(x,z)
 for(const a of areas(s,o))if(within(a,x,z)){const h=heightIn(a,x,z);if(best==null||Math.abs(h-y)<Math.abs(best-y))best=h}
 return best
}
// A cabinet's door that stands open in the electrical room.
const leafOf=s=>s.openCabinet?leaf(s.openCabinet).map(turned):null
const atLeaf=([a,b],x,z)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)}
// One step of dx, dz for me {x,z,y}: straight on, sliding along whatever is
// in the way, or round the corner of it when the way past is within reach.
// others: people to step round. Returns why not, if a closed area is what
// stopped it.
export function step(s,me,dx,dz,o,others=[]){
 const i=s.crews.indexOf(me),mech=!!s.wrench&&me===s.mech
 if(mech&&climb(me,dx,dz))return null
 const list=areas(s,{...o,mech,who:me===s.fitter?'maintenance':i<0?'op':i}),y=me.y??P,here=list.filter(a=>within(a,me.x,me.z)&&Math.abs(heightIn(a,me.x,me.z)-y)<.45),inside=here.length>0&&here.every(a=>a.no)
 const solid=[...cars(s),...posts],deep=inCar(solid,me.x,me.z,y),bars=mech?barred(s,me,y):[],stuck=mech?deepIn(me.x,me.z):0,door=y<1?leafOf(s):null,near=door?atLeaf(door,me.x,me.z):0
 let why=null
 // The floor at x,z, or null where there is no way to be.
 const floor=(x,z,from=y)=>{
  const c=inCar(solid,x,z,from);if(c>1e-9&&c>=deep)return null
  if(door){const d=atLeaf(door,x,z);if(d<body&&d<=near)return null}
  for(const q of bars){const d=offLine(x,z,q.l);if(d<body+.02&&d<=q.now)return null}
  const hits=list.filter(a=>within(a,x,z)&&Math.abs(heightIn(a,x,z)-from)<.45)
  // Whoever is out there when an area closes can still walk back in.
  const ok=hits.filter(a=>!a.no||inside)
  if(!ok.length&&mech&&openGround(x,z)){const h=ground(x,z),d=deepIn(x,z);if(Math.abs(h-from)<.45&&(d<=0||d<stuck))return h}
  if(!ok.length){why??=hits.find(a=>a.no)?.no??null;return null}
  return ok.map(a=>heightIn(a,x,z)).reduce((p,q)=>Math.abs(q-from)<Math.abs(p-from)?q:p)
 }
 const to=(x,z)=>{[x,z]=clearOfDesks(x,z,y);const h=floor(x,z);if(h==null)return false;me.x=x;me.z=z;me.y=h;return true}
 const len=Math.hypot(dx,dz);if(!len)return null
 // Somebody in the way: along their side, never through them.
 for(const p of others){
  const rx=me.x+dx-p.x,rz=me.z+dz-p.z,d=Math.hypot(rx,rz)
  if(d>=.46||Math.abs((p.y??P)-y)>1||rx*dx+rz*dz>0&&d>Math.hypot(me.x-p.x,me.z-p.z))continue
  const k=d>.01?.46/d:1,sx=p.x+rx*k-me.x,sz=p.z+rz*k-me.z,q=Math.min(1,len*1.2/(Math.hypot(sx,sz)||1))
  let tx=sx*q,tz=sz*q
  // Dead ahead: round them to the right.
  if(Math.hypot(tx,tz)<len*.15){tx=-dz;tz=dx}
  to(me.x+tx,me.z+tz)||to(me.x+dz,me.z-dx);return null
 }
 if(to(me.x+dx,me.z+dz))return null
 const first=why
 for(const [ax,az] of Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]])if(Math.hypot(ax,az)>.4*len&&to(me.x+ax,me.z+az))return null
 // Square into a wall: if there is a way past within a short step to either
 // side, drift to it.
 const ux=dx/len,uz=dz/len
 for(let k=.05;k<.61;k+=.05)for(const side of [1,-1]){
  const nx=-uz*side,nz=ux*side,h=floor(me.x+nx*k,me.z+nz*k)
  if(h==null||floor(me.x+nx*k+ux*.12,me.z+nz*k+uz*.12,h)==null)continue
  const q=Math.min(k,len);if(to(me.x+nx*q,me.z+nz*q))return null
 }
 for(const [ax,az] of [[dx,0],[0,dz]])if((ax||az)&&to(me.x+ax,me.z+az))return first
 return first??why
}
// ---- The platform crew's way from one spot to another, round the train and
// everything standing on the platform: a search over a 10 cm grid of the same
// areas, pulled straight. Each layout of the platform is worked out once.
const G={x0:-8.9,z0:-7.5,n:202,m:106,d:.1},grids={}
const parkedCars=Array.from({length:CARS},(_,r)=>({x:rowX(r),y:P,z:0,front:carBox.front,back:carBox.back,side:carBox.side}))
function platformGrid(s){
 const t=s.stationTrain,up=!!t&&!t.v&&s.floor>.995&&t.tilt<.01,key=(up?1:0)+(t?2:0)
 if(grids[key])return grids[key]
 const as=areas({stationTrain:up?{v:0,tilt:0}:null,floor:up?1:0,sequence:null,run:true,desk:{mode:'auto'}}).filter(a=>!a.y&&(!a.no||a.no===away&&!t))
 const free=(x,z)=>as.some(a=>within(a,x,z))&&!(inCar(t?[...parkedCars,...posts]:posts,x,z,P)>1e-6)&&clearOfDesks(x,z,P)[1]===z
 const open=new Uint8Array(G.n*G.m);for(let j=0;j<G.m;j++)for(let i=0;i<G.n;i++)open[j*G.n+i]=free(G.x0+i*G.d,G.z0+j*G.d)?1:0
 return grids[key]={free,open,found:new Map()}
}
export function route(s,from,to){
 const {free,open,found}=platformGrid(s),key=[from.x,from.z,to.x,to.z].map(v=>Math.round(v*50)).join()
 const clear=(a,b)=>{const l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(l/.04);for(let i=1;i<n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
 if(clear(from,to))return [{x:to.x,z:to.z}]
 const known=found.get(key);if(known)return [...known.map(p=>({...p})),{x:to.x,z:to.z}]
 const cell=p=>[Math.max(0,Math.min(G.n-1,Math.round((p.x-G.x0)/G.d))),Math.max(0,Math.min(G.m-1,Math.round((p.z-G.z0)/G.d)))]
 const [si,sj]=cell(from),[ti,tj]=cell(to),goal=tj*G.n+ti,start=sj*G.n+si
 const cost=new Float64Array(G.n*G.m).fill(Infinity),came=new Int32Array(G.n*G.m).fill(-1),done=new Uint8Array(G.n*G.m)
 const guess=k=>{const a=Math.abs(k%G.n-ti),b=Math.abs(Math.floor(k/G.n)-tj);return Math.max(a,b)+.4142*Math.min(a,b)}
 // A binary heap of [estimate, cell].
 const heap=[[guess(start),start]];cost[start]=0
 const push=e=>{let i=heap.push(e)-1;while(i){const q=(i-1)>>1;if(heap[q][0]<=e[0])break;heap[i]=heap[q];i=q}heap[i]=e}
 const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=e[0])break;heap[i]=heap[c];i=c}heap[i]=e}return top}
 while(heap.length){
  const k=pop()[1];if(done[k])continue;done[k]=1;if(k===goal)break
  const i=k%G.n,j=(k-i)/G.n
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
   if(!a&&!b)continue
   const x=i+a,y=j+b;if(x<0||y<0||x>=G.n||y>=G.m)continue
   // Where there is no way at all the shortest cut has to do.
   const n=y*G.n+x,c=cost[k]+(a&&b?1.4142:1)*(open[n]?1:60)
   if(c<cost[n]-1e-9){cost[n]=c;came[n]=k;push([c+guess(n),n])}
  }
 }
 const way=[];for(let k=came[goal];k>=0&&k!==start;k=came[k])way.unshift({x:G.x0+(k%G.n)*G.d,z:G.z0+Math.floor(k/G.n)*G.d})
 // Pulled straight: from each corner to the farthest point in plain sight.
 const all=[...way,{x:to.x,z:to.z}],out=[];let p={x:from.x,z:from.z}
 for(let i=0;i<all.length;){let n=i;for(let k=all.length-1;k>i;k--)if(clear(p,all[k])){n=k;break}out.push(all[n]);p=all[n];i=n+1}
 out.pop();if(found.size>600)found.clear();found.set(key,out.map(q=>({...q})))
 return [...out,{x:to.x,z:to.z}]
}
export const walkMethods={
 // Round the train and whatever else stands on the platform.
 walk(c,x,z,face){c.path=route(this,c,{x,z});c.face=face??null},
 // Half a step to the side for a guest who comes close.
 makeRoom(c){
  const {free}=platformGrid(this),room=.5
  for(const w of this.walkers){
   const dx=c.x-w.x,dz=c.z-w.z,d=Math.hypot(dx,dz);if(d>=room||d<.01)continue
   const k=Math.min(.08,room-d)/d
   // Straight back, or along whatever stands behind them.
   for(const [ax,az] of [[dx*k,dz*k],[dx*k-dz*k,dz*k+dx*k],[dx*k+dz*k,dz*k-dx*k]])if(free(c.x+ax,c.z+az)){c.x+=ax;c.z+=az;break}
  }
 }
}
export {underTrack}
