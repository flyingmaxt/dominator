// Where a person can walk around Iron Menace: the station, the operator's
// booth, the decks beside the brake run, the lift's stairs up to the crest
// platform, the way out, the grounds and the maintenance bay. DOM-free. The
// areas are rectangles in plan that touch or overlap where one leads to the
// next; each already leaves room for the walker's shoulders.
//
// Everything beyond the station's ends is the ride's restricted area: closed
// unless OPERATION MODE is in TRANSFER or the ride is stopped (the player:
// nobody in it while the ride operates).
import {station,levelAt} from './platform.js'
import {joints,lipS,at,CARS,rowOffset,P} from './track.js'
import {transferTravel} from './equipment.js'
const deckY=P-.13,lipX=at(lipS).x
const closed='Restricted area: nobody goes past the gate while the ride can run. Stop the ride (X) or turn OPERATION MODE to TRANSFER (M) first.'
const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
// Whoever stands on the transfer section's deck rides across with it.
export function carry(s,me){
 const z=transferTravel*s.table.pos,was=me.table??z;me.table=z
 if(z!==was&&me.x>joints[0]&&me.x<joints[1]&&Math.abs(Math.abs(me.z-was)-2.35)<1.1)me.z+=z-was
}
export function areas(s,{stairX=6.5,stairY=()=>P}={}){
 const t=s.stationTrain,parked=!!t&&!t.v&&s.floor>.995&&!s.sequence,off=!s.run||s.desk.mode==='transfer'
 const open=parked?null:'The floor is away or a train is moving. Cross only with a train parked and the floor up.'
 const no=off?null:closed,e=station.stairs.exit,g=station.exitGate,z=transferTravel*s.table.pos
 const list=[
  // The booth, its door and the exit platform with the cubbies.
  box(4.1,6.35,3.58,5.1),box(3.05,4.4,3.42,3.72),
  box(-5.3,3.55,1.05,3.05),box(.95,2.1,3,3.9),box(-2.3,-.95,3,3.9),box(3.05,3.6,3,3.8),
  // Through the gate in the fence, out along the wall, down the stairs.
  box(g.x-.32,g.x+.32,3,4.75),box(-3.7,3.35,4.45,5.12),box(e.door[0]-.36,e.door[0]+.36,4.4,6.2),
  box(2.4,e.top[0]+.1,5.7,6.35),box(e.top[0],e.foot[0]+.3,5.7,6.35),
  // Load side: the platform up to the fence.
  box(-4.6,3.55,-3.45,-1.05),box(-5.3,-4.5,-3,-1.05),
  // Across: the floor in front of the front row and the rows' own floors.
  box(rowOffset(0)+.45,3.75,-1.2,1.2,{no:open}),
  ...Array.from({length:CARS-1},(_,i)=>box(rowOffset(i+1)+.45,rowOffset(i+1)+1.55,-1.2,1.2,{no:open})),
  // The front landing beside the gate leaves and the lift's stairs.
  box(3.5,4.2,1.65,2.25,{no}),box(3.9,stairX+.2,1.6,2.55,{no}),box(3.5,4.2,-1.9,-1.55,{no}),box(3.9,stairX+.2,-1.85,-1.5,{no}),
  ...[1,-1].map(k=>box(stairX,lipX-.1,k>0?1.6:-3.3,k>0?3.3:-1.6,{no,y:stairY})),
  // Off the back: the ramp and the decks either side of the brakes.
  ...[1,-1].flatMap(k=>{const r=(a,b)=>k>0?[1.5,3.2]:[-3.2,-1.5]
   return [box(-6.7,-5.1,...(k>0?[1.5,2.75]:[-2.75,-1.5]),{no,y:x=>x>-5.72?P:x<-6.3?deckY:deckY+.13*(x+6.3)/.58}),
    box(joints[1]-.25,-6.2,...r(),{no,y:()=>deckY}),box(-23.1,joints[0]+.25,...r(),{no,y:()=>deckY})]}),
  // The transfer section's own deck, wherever it stands.
  ...[1,-1].map(k=>box(joints[0]+(z>.02?.35:-.05),joints[1]-(z>.02?.35:-.05),z+(k>0?1.5:-3.2),z+(k>0?3.2:-1.5),{no,y:()=>deckY})),
  // The way out past the foot of the exit stairs. The rest of the grounds
  // lies under the course, closed like the track: round behind the
  // maintenance bay, along the loop and out to the pit.
  box(e.foot[0]-.1,15.2,5.2,26),
  box(15,60,9.6,30,{no}),box(-60,34,18.6,30,{no}),box(-34,-6.4,13.9,30,{no}),box(-34,-16,4.2,30,{no}),box(39.5,118,-9,8.3,{no}),box(39.5,60,8,10,{no}),
  // The bay: in from the back, its floor, its steps and work platform.
  box(-7,8.2,14.3,17.3,{y:()=>.06}),box(6.4,8.2,11.4,17.3,{y:()=>.06}),
  box(5.3,7.9,transferTravel+2.75,transferTravel+3.3,{y:x=>x>7.8?.06:Math.max(.06,deckY-(x-5.4)*deckY/2.43)}),box(-5.2,5.5,transferTravel+2.75,transferTravel+3.95,{y:()=>deckY})
 ]
 return list
}
const within=(a,x,z)=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1
const heightIn=(a,x,z)=>a.y?a.y(x,z):levelAt(x,z)
// The floor under someone at x,z whose feet are now at y.
export function footing(s,x,z,y=P,o){
 let best=null
 for(const a of areas(s,o))if(within(a,x,z)){const h=heightIn(a,x,z);if(best==null||Math.abs(h-y)<Math.abs(best-y))best=h}
 return best
}
// One step of dx, dz for me {x,z,y}: straight on, or sliding along whatever
// is in the way. Returns why not, if a closed area is what stopped it.
export function step(s,me,dx,dz,o){
 const list=areas(s,o),y=me.y??P,here=list.filter(a=>within(a,me.x,me.z)&&Math.abs(heightIn(a,me.x,me.z)-y)<.45),inside=here.length>0&&here.every(a=>a.no)
 let why=null
 for(const [ax,az] of [[dx,dz],[dx,0],[0,dz]]){
  if(!ax&&!az)continue
  const x=me.x+ax,z=me.z+az,hits=list.filter(a=>within(a,x,z)&&Math.abs(heightIn(a,x,z)-y)<.45)
  // Whoever is out there when an area closes can still walk back in.
  const ok=hits.filter(a=>!a.no||inside)
  if(ok.length){me.x=x;me.z=z;me.y=ok.map(a=>heightIn(a,x,z)).reduce((p,q)=>Math.abs(q-y)<Math.abs(p-y)?q:p);return Math.hypot(ax,az)<.4*Math.hypot(dx,dz)?why:null}
  why??=hits.find(a=>a.no)?.no??null
 }
 return why
}
