// Where a person can walk around Hydra: the station, the operator's booth, the
// walkways beside the brake run, the lift's stairs up to the crest, the way
// out and the path from it to the foot of the lift. DOM-free. The areas are
// rectangles in plan (or, along the lift, which runs at an angle, a test of
// their own) that touch or overlap where one leads to the next; each already
// leaves room for the walker's shoulders.
//
// Everything beyond the station's ends is the ride's restricted area: closed
// to everybody who has not locked the ride out with a padlock of their own
// (the player, for Iron Menace; lockout.js), but for the operator on the way
// to the transfer panel with TRANSFER MODE enabled, or to the brake and lift
// panels once the PanelView has given them control.
import {station,levelAt} from './platform.js'
import {tableZ,joints,CARS,rowX,P,RAIL,carS,wrap,carBox,girth,at,ground} from './track.js'
import {stairs,onStairs} from './stairs.js'
import {rampY,nearLift,treadY,landing,topS} from './footway.js'
import {room} from './power.js'
const closed='Restricted area. Lock the ride out first: LOCKOUT switch OFF (on the rear wall of the booth), hasp on, your padlock closed and its key out. With the power on it is only open for the transfer panel, with TRANSFER MODE on ENABLE, or for the brake and lift panels, with the ride stopped in MANUAL and LOCAL PANELS on at the PanelView.'
const gateShut='The front gate is shut. It only opens from the operator panel: OPERATION MODE SELECTION to MANUAL, then the station floor selector.'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
const table=s=>tableZ*s.table.pos
// Whoever stands on the transfer section's walkway rides across with it.
export function carry(s,me){
 const z=table(s),was=me.table??z;me.table=z
 if(z!==was&&me.x>joints[0]&&me.x<joints[1]&&Math.abs(Math.abs(me.z-was)-1.95)<.8)me.z+=z-was
}
const front=rowX(0)+carBox.shins+girth,away='Stay clear of the track while a train is moving.'
// who: 'op' or an attendant's number; left out, the closed areas are closed.
export function areas(s,{who}={}){
 const t=s.stationTrain,parked=!!t&&!t.v&&s.floor>.995&&!s.sequence,off=!s.run||s.desk.mode==='transfer'
 const open=parked?null:'The floor is away or a train is moving. Cross only with a train parked and the floor up.'
 const near=parked||off?null:away,between=t&&!t.v&&!s.sequence&&off?null:open
 const no=s.mayEnter?.(who)?null:closed,b=station.booth,z=table(s),wall=s.floor>.02?gateShut:null
 const land=(x0,x1,z0,z1,o)=>box(x0,x1,z0,z1,{y:ground,...o})
 // The lift's right side faces the station; ends of a stretch in s.
 const lift=(s0,s1,l0,l1)=>({x0:-30,x1:54,z0:9,z1:23,no,in:(x,z)=>{const q=nearLift(x,z);return !!q&&q.s>=s0&&q.s<=s1&&q.lat>=l0&&q.lat<=l1},y:(x,z)=>treadY(nearLift(x,z)?.s??s0)})
 const flight=stairs.exit,low=stairs.lift
 return [
  // The booth, up to what stands along its window (desks), and its door.
  box(b.x0+.29,b.x1-.29,4.09,b.z1-.29),box(b.door.x0+.2,b.door.x1-.2,b.z1-.4,7.05),box(6.4,8.38,6.7,7.05),box(b.door.x0+.2,8.38,b.z1+.2,7.05),
  // The exit platform up to the cubbies, the corner in front of the booth,
  // between the cubbies, behind them to the booth's door and to the stairs.
  box(-7.9,6.68,2.25,4.34),box(6.5,7.12,2.62,2.98),
  ...Array.from({length:CARS-1},(_,i)=>station.gap(i+1)).map(g=>box(g-.27,g+.27,4.2,5.6)),
  box(-8,6.68,5.4,7.12),box(4.55,5.3,7,9.05),box(flight.flights[0].x-.6,4.7,8.25,9.05,{y:(x,z)=>onStairs(flight,x,z)??(x>1?P:ground(x,z))}),
  // Load side: up to the loading gates, and forward past the front gate's
  // post to the front load box.
  box(-7.9,6.7,-3.12,-2.25),box(6.5,8.42,-2.82,-2.2),
  // Along the train, and across on the floor between its cars.
  ...[1,-1].map(k=>box(-7.9,7,k>0?1.05:-2.3,k>0?2.3:-1.05,{no:near})),
  ...Array.from({length:CARS-1},(_,i)=>box(rowX(i+1)+carBox.front+girth,rowX(i)+carBox.back-girth,-1.2,1.2,{no:between})),
  // Out through the front gate to the end of the platform.
  ...[1,-1].map(k=>box(6.9,8.42,k>0?1.6:-1.75,k>0?1.98:-1.6,{no,wall})),
  // Off the back beside the rail's end posts, and the walkways either side of
  // the brakes with a way across the rails behind the transfer section.
  ...[1,-1].flatMap(k=>{const r=(a,b)=>k>0?[a,b]:[-b,-a]
   return [box(joints[1]+(z>.02?.35:-.05),-7.8,...r(1.6,2.1),{no,y:rampY}),box(-51.8,joints[0]+.05,...r(1.6,k>0?2.95:2.3),{no,y:rampY}),
    box(joints[0]+(z>.02?.3:-.05),joints[1]-(z>.02?.3:-.05),z+r(1.6,2.3)[0],z+r(1.6,2.3)[1],{no,y:rampY})]}),
  box(-24.7,-23.3,-1.7,1.7,{no,y:rampY}),
  // From the foot of the exit stairs: the way out, and round the corner of
  // the platform to the electrical room under the booth, in front of its
  // cabinets (the compressor stands at the far end).
  land(-14,-.1,8.2,11),land(-3,12.6,9.1,11.5),land(room.wall+.25,12.6,room.door.z0+.2,11.5),box(room.x1-.3,room.wall+.5,room.door.z0+.2,room.door.z1-.2,{y:(x,z)=>x>room.wall?ground(x,z):room.floor}),
  box(room.x0+.25,room.x1-.22,room.front+.3,5,{y:()=>room.floor}),box(room.x0+1.9,room.x1-.22,4.9,room.z1-.42,{y:()=>room.floor}),
  // Down the slope to the lift: its landing's steps, the landing, across the
  // rails at the foot and up either side.
  land(12,23,10,12.8,{no}),land(22,32,11.2,14,{no}),land(31,38.7,12.8,15.5,{no}),
  box(low.flights[0].x-.3,44.1,14.5,15.3,{no,y:(x,z)=>onStairs(low,x,z)??ground(x,z)}),box(43.8,45.8,14.5,17,{no,y:()=>treadY(landing.s0)}),
  lift(landing.s0+.2,topS-.3,1.6,2.35),lift(landing.s0+.2,landing.jog,-2.42,-1.5),lift(landing.s0+.2,topS-.3,-2.35,-1.6),lift(landing.s0+.2,landing.s0+1.4,-2,2)
 ]
}
// Every car on the ground's level or on the lift, where it stands now.
export function cars(s){
 const out=[]
 for(const t of s.trains){
  const side=s.besides(t),here=at(wrap(t.s)),off=side?{x:side.x-here.x,z:side.z}:{x:0,z:0}
  // The front row's shins reach out farther: nobody has to squeeze past them.
  carS(t.s).forEach((c,r)=>{const q=at(wrap(c));if(q.seg!=='course'||q.y<P+.8)out.push({x:q.x+off.x,y:q.y-RAIL+P,z:(q.z??0)+off.z,front:r?carBox.front:carBox.shins,s:wrap(c)})})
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
  if(l>1e-6){x=nx+a/l*body;z=nz+b/l*body}else z=d.z1+body
 }
 return [x,z]
}
// How far x,z is inside a car with room for the walker's body; 0 when clear.
const inCar=(list,x,z,y,room=girth)=>{
 let d=0
 const up=nearLift(x,z)
 for(const c of list)if(up){if(c.s>120)d=Math.max(d,Math.min(up.s-c.s-carBox.back+room,c.s+c.front+room-up.s,carBox.side+room-Math.abs(up.lat)))}
 else if(Math.abs(c.y-y)<2&&!(c.s>120))d=Math.max(d,Math.min(x-c.x-carBox.back+room,c.x+c.front+room-x,carBox.side+room-Math.abs(z-c.z)))
 return d
}
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9&&(!a.in||a.in(x,z))
const heightIn=(a,x,z)=>a.y?a.y(x,z):levelAt(x,z)
// The floor under someone at x,z whose feet are now at y.
export function footing(s,x,z,y=P,o){
 let best=null
 for(const a of areas(s,o))if(within(a,x,z)){const h=heightIn(a,x,z);if(best==null||Math.abs(h-y)<Math.abs(best-y))best=h}
 return best
}
// One step of dx, dz for me {x,z,y}: straight on, sliding along whatever is
// in the way, or round the corner of it when the way past is within reach.
// others: people to step round. Returns why not, if a closed area is what
// stopped it.
export function step(s,me,dx,dz,o,others=[]){
 const i=s.crews.indexOf(me),list=areas(s,{...o,who:i<0?'op':i}),y=me.y??P,here=list.filter(a=>within(a,me.x,me.z)&&Math.abs(heightIn(a,me.x,me.z)-y)<.45),inside=here.length>0&&here.every(a=>a.no)
 const train=cars(s),deep=inCar(train,me.x,me.z,y)
 let why=null
 // The floor at x,z, or null where there is no way to be.
 const floor=(x,z,from=y)=>{
  const c=inCar(train,x,z,from);if(c>1e-9&&c>=deep)return null
  const hits=list.filter(a=>within(a,x,z)&&Math.abs(heightIn(a,x,z)-from)<.45)
  // Whoever is out there when an area closes can still walk back in, but
  // nobody walks through a gate that is shut.
  const ok=hits.filter(a=>(!a.no||inside)&&(!a.wall||here.every(b=>b.wall)))
  if(!ok.length){why??=hits.find(a=>a.wall)?.wall??hits.find(a=>a.no)?.no??null;return null}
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
const G={x0:-7.95,z0:-3.2,n:166,m:105,d:.1},grids={}
const parkedCars=Array.from({length:CARS},(_,r)=>({x:rowX(r),y:P,z:0,front:r?carBox.front:carBox.shins}))
function platformGrid(s){
 const t=s.stationTrain,up=!!t&&!t.v&&s.floor>.995,key=(up?1:0)+(t?2:0)
 if(grids[key])return grids[key]
 const as=areas({stationTrain:up?{v:0}:null,floor:up?1:0,sequence:null,run:true,desk:{mode:'auto'},table:{pos:0}}).filter(a=>!a.y&&!a.wall&&a.x1<8.5&&(!a.no||a.no===away&&!t))
 const free=(x,z)=>as.some(a=>within(a,x,z))&&!(t&&inCar(parkedCars,x,z,P)>1e-6)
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
