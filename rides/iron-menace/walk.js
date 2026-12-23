// Where a person can walk around Iron Menace: the station, the operator's
// booth, the decks beside the brake run, the lift's stairs up to the crest
// platform, the way out, the grounds and the maintenance bay. DOM-free. The
// areas are rectangles in plan that touch or overlap where one leads to the
// next; each already leaves room for the walker's shoulders.
//
// Everything beyond the station's ends is the ride's restricted area: closed
// to everybody who has not locked the ride out with a padlock of their own
// (the player; lockout.js), but for the operator on the way to a maintenance
// panel the booth has handed the stopped ride over to.
import {station,levelAt} from './platform.js'
import {joints,lipS,at,CARS,rowOffset,P,RAIL,carS,wrap,carBox,girth} from './track.js'
import {transferTravel,storeTravel} from './equipment.js'
import {stairs,onStairs,bayFloor} from './stairs.js'
import {ramp,rampY} from './footway.js'
import {room} from './power.js'
const deckY=P-.13,lipX=at(lipS).x
const closed='Restricted area. Lock the ride out first: LOCKOUT switch OFF (on the right of the panel), hasp on, your padlock closed and its key out. With the power on it is only open for the Transfer panel (MODE in TRANSFER) and the Lift panel (enabled on the HMI).'
const gateShut='The front gate is shut. It only opens from the operator panel: OPERATION MODE to MANUAL, then PLATFORM RETRACT.'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
const up=(x,z)=>onStairs(stairs.bay,x,z)??0
// Whoever stands on the transfer section's deck rides across with it.
export function carry(s,me){
 const z=transferTravel*s.table.pos,was=me.table??z;me.table=z
 if(z!==was&&me.x>joints[0]&&me.x<joints[1]&&Math.abs(Math.abs(me.z-was)-2.35)<1.1)me.z+=z-was
}
const cornerIn=station.cornerZ+.3
const front=rowOffset(0)+carBox.shins+girth,away='Stay clear of the track while a train is moving.'
// who: 'op' or an attendant's number; left out, the closed areas are closed.
export function areas(s,{stairX=6.5,stairY=()=>P,who}={}){
 const t=s.stationTrain,parked=!!t&&!t.v&&s.floor>.995&&!s.sequence,off=!s.run||s.desk.mode==='transfer'
 const open=parked?null:'The floor is away or a train is moving. Cross only with a train parked and the floor up.'
 const near=parked||off?null:away,between=t&&!t.v&&!s.sequence&&off?null:open
 const no=s.mayEnter?.(who)?null:closed,e=station.stairs.exit,z=transferTravel*s.table.pos
 const list=[
  // The booth, up to what stands along its window (desks), and its door.
  box(4.36,6.99,4.4,5.69),box(3.6,4.5,5.02,5.4),
  // The exit platform up to the cubbies, between the first of them and the
  // column with the panel to the booth's door, the corner by the back panel,
  // and the bays between the cubbies.
  box(-2.72,3,2.44,3.48),box(-3.02,-2.6,2.44,3),box(2.1,3.22,3.4,4.36),box(2.8,3.88,4.25,5.72),box(-2.72,-2.49,3.4,3.9),
  box(.42,.97,3.4,4.36),box(-1.25,-.83,3.4,4.36),
  // Through the gates in the fence, out along the wall, round behind the
  // booth and down the stairs.
  ...station.exitGates.map(g=>box(g.x-g.w/2+.2,g.x+g.w/2-.2,3.4,5)),box(-3.1,station.jog.x-.24,4.86,6.1),
  box(1.9,station.jog.x-.24,6,6.64),box(2,e.top[0]+.1,station.jog.z+.24,6.64),box(e.top[0],e.foot[0]+.3,6.08,6.62),
  // Load side: the platform up to the corral fence, the alcoves with the
  // panels between the end rows' fences and the end walls.
  box(-2.14,3,-3.73,-2.44),box(2.84,3.92,cornerIn,-3.56),box(-2.98,-2.14,cornerIn,-3.7),box(-2.72,-1.9,-3.8,-2.44),box(-3.02,-2.6,-3,-2.44),
  // Along the train, between its cars, and across on the floor in front of
  // the front row and the rows' own floors.
  ...[1,-1].map(k=>box(-3.02,2.94,k>0?1.05:-2.5,k>0?2.5:-1.05,{no:near})),
  box(front,2.94,-1.2,1.2,{no:open}),
  ...Array.from({length:CARS-1},(_,i)=>box(rowOffset(i+1)+carBox.front+girth,rowOffset(i)+carBox.back-girth,-1.2,1.2,{no:between})),
  // Out through the front gate, onto the landing and up beside the lift.
  ...[1,-1].flatMap(k=>[box(2.85,3.6,k>0?1.65:-2.15,k>0?2.15:-1.65,{no,wall:s.floor>.02?gateShut:null}),box(3.3,stairX+.2,k>0?1.6:-2.15,k>0?2.15:-1.6,{no,y:x=>x>station.front?deckY:P})]),
  ...[1,-1].map(k=>box(stairX,lipX-.1,k>0?1.6:-3.08,k>0?3.08:-1.6,{no,y:stairY})),
  // Off the back: the ramp and the decks either side of the brakes.
  ...[1,-1].flatMap(k=>{const r=(a,b)=>k>0?[1.5,3.08]:[-3.08,-1.5]
   return [box(z>.02?ramp.x0+.25:ramp.x0-.4,-2.92,...(k>0?[1.5,2.58]:[-2.58,-1.5]),{no,y:rampY}),box(-21.5,joints[0]+.25,...r(),{no,y:()=>deckY})]}),
  // The transfer section's own deck, wherever it stands.
  ...[1,-1].map(k=>box(joints[0]+(z>.02?.35:-.05),joints[1]-(z>.02?.35:-.05),z+(k>0?1.5:-3.08),z+(k>0?3.08:-1.5),{no,y:()=>deckY})),
  // The way out past the foot of the exit stairs and in front of the
  // maintenance bay. The rest of the grounds lies under the course, closed
  // like the track: round behind the bay, along the loop and out to the pit.
  box(e.foot[0]-.4,17.4,5.05,9),box(10.6,17.4,7.2,9),box(10.6,15.2,7.2,26),
  // Back beside the stairs to the electrical room under the booth, and in
  // front of its cabinets (the compressor stands at the far end).
  box(room.wall+.25,e.foot[0]+.5,room.door.z0+.2,5.55,{y:()=>0}),box(room.x1-.3,room.wall+.5,room.door.z0+.2,room.door.z1-.2,{y:x=>x>room.wall?0:room.floor}),
  box(room.x0+.25,room.x1-.22,room.front+.3,5,{y:()=>room.floor}),box(3.2,room.x1-.22,4.9,room.z1-.42,{y:()=>room.floor}),
  box(15,61.6,9.6,30,{no}),box(-58.4,35.6,18.9,30,{no}),box(-32.4,-4.8,14.2,30,{no}),box(-32.4,-14.4,4.2,30,{no}),box(41.1,119.6,-9,8.3,{no}),box(41.1,61.6,8,10,{no}),
  // The bay: up the steps on its outer face to the floor at the platform's
  // height, and down inside to the one beside the storage track.
  box(7.6,11,18.5,18.94,{y:()=>0}),box(.6,7.9,18.5,18.94,{y:up}),box(-.16,.8,16.6,18.94,{y:()=>deckY}),
  box(-3.5,6.9,transferTravel+2.75,16.78,{y:()=>deckY}),box(6.7,9.9,transferTravel+3.8,16.78,{y:()=>deckY}),
  box(6.8,9.5,transferTravel+2.75,transferTravel+3.2,{y:x=>Math.max(bayFloor,deckY-Math.max(0,x-7)*(deckY-bayFloor)/2.4)}),box(9.4,9.85,7.6,transferTravel+3.2,{y:()=>bayFloor})
 ]
 return list
}
// Every car on the ground's level or on the lift, where it stands now.
export function cars(s){
 const out=[]
 for(const t of s.trains){
  const store=t.phase==='shunt'||t.phase==='storage',dz=store?transferTravel:t.phase==='br2Hold'?transferTravel*s.table.pos:0,dx=store?storeTravel*(t.st??1):0
  // The front row's shins reach out farther: nobody has to squeeze past them.
  carS(t.s).forEach((c,r)=>{const q=at(wrap(c));if(q.seg!=='course'||q.y-RAIL<.5)out.push({x:q.x+dx,y:q.y-RAIL+P,z:(q.z??0)+dz,front:r?carBox.front:carBox.shins})})
 }
 return out
}
// The nearest place to x,z where a person's body, r in radius, is clear of
// the furniture in the booth. Its corners are rounded off, so that walking
// into one leads round it.
const body=.19
function clearOfDesks(x,z,y){
 if(x<4.4||x>7.5||z>5.3||z<4||Math.abs(y-P)>.5)return [x,z]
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
 for(const c of list)if(Math.abs(c.y-y)<2)d=Math.max(d,Math.min(x-c.x-carBox.back+room,c.x+c.front+room-x,carBox.side+room-Math.abs(z-c.z)))
 return d
}
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9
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
const G={x0:-3.05,z0:-6.2,n:72,m:107,d:.1},grids={}
const parkedCars=Array.from({length:CARS},(_,r)=>({x:rowOffset(r),y:P,z:0,front:r?carBox.front:carBox.shins}))
function platformGrid(s){
 const t=s.stationTrain,up=!!t&&!t.v&&s.floor>.995,key=(up?1:0)+(t?2:0)
 if(grids[key])return grids[key]
 const as=areas({stationTrain:up?{v:0}:null,floor:up?1:0,sequence:null,run:true,desk:{mode:'auto'},table:{pos:0}}).filter(a=>!a.y&&a.x1<3.95&&(!a.no||a.no===away&&!t))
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
