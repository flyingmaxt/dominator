// Iron Menace's people: engine/cast.js with this ride's seats, rails, panels
// and benches.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {cabinets,cabinetSpot,room} from './power.js'
import {points,lockSteps,outside} from './lockout.js'
import {holdPoints} from './train.js'
import {fitOf,fitted} from './fit.js'
import {panelAt,pressSpot} from './wallpanels.js'
import {station,levelAt} from './platform.js'
import {bodyOf} from './guests.js'
import {path as queuePath} from './queue.js'
import {P,CAR,SEATS,rowOffset,seatZ,at,carS,zones,liftA,beforeRow} from './track.js'
import {stairX,plane} from './footway.js'
import {charger} from './evac.js'
import {W,H,controls} from './desk.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI

export function makeCast({world,cam,post,panel,transfer,crest,cabinet,deskMic}){
 // ---- One hand sliding along the handrail beside a walkway, as long as the
 // rail is within reach.
 const lift=x=>x>stairX+.35
 function railArm(f,d,x,y,z,ahead){
  const side=z<0?-1:1,up=lift(x),rail=up?3.53:3.37,dir=-side*d,sc=f.root.scale,fx=x+dir*ahead            // d*side: which way along x they face
  const top=up?plane(fx)+1.075+.03:plane(Math.max(4.6,fx))+1.08+.025,off=rail-Math.abs(z);if(off>.62)return null
  const slope=up?-Math.sign(-dir)*1:0,axis=V(0,slope*Math.sin(liftA),slope?Math.cos(liftA):1)                              // the rail, forward in the walker's own axes
  return {hand:V(d*off/sc.x,(top-.025-y)/sc.y,ahead/sc.z),bar:{r:.026,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),
   elbow:V(d*.7,-.7,-.5),fingers:'grip'}
 }
 const handrail=(f,x,y,z,heading,ahead)=>{const k=Math.sin(heading)*(z<0?-1:1);if(Math.abs(k)<.55)return null;const arm=railArm(f,k<0?1:-1,x,y,z,ahead);return arm&&{k:k<0?'L':'R',arm}}
 // On the brake run, clear of whichever trains stand there.
 const brakeSpot=s=>[-13.4,-11.6,-4.4,-19.9].find(x=>s.trains.every(t=>{const q=at(carS(t.s)[1]).x;return Math.abs(x-q)>CAR+1.35}))??-19.9
 const calls={
  lift:()=>({x:at(zones.chain[0]).x-1.2,y:P-.13,z:1.75,h:pi/2}),bay:()=>({x:3.6,y:P-.13,z:15.9,h:0}),
  floor:()=>({x:2.9,y:P,z:-1.7,h:0}),brakes:(f,s)=>f.major?{x:brakeSpot(s),y:P-.13,z:1.75,h:pi}:{x:-16.6,y:P-.13,z:1.75,h:pi},transfer:()=>({x:-5,y:P-.13,z:1.75,h:pi}),
  top:()=>({x:crest.x-.1,y:crest.deck,z:crest.z-.68,h:0,stand:true}),
  visit:(f,s)=>({...s.visitSpot(s.visit),y:P,h:s.visit.kind==='wheel'?pi:-pi/2,low:s.visit.kind==='wheel'}),
  seat:f=>({x:rowOffset(Math.floor((f.seat??0)/SEATS))+beforeRow(Math.floor((f.seat??0)/SEATS)),y:P,z:Math.max(-1.1,Math.min(1.1,seatZ((f.seat??0)%SEATS))),h:-pi/2})
 }
 const bench=(on,p,from,held)=>({on,hidden:o=>o.mode===from,held,at:s=>({x:p.x-.1,y:p.deck,z:p.z-p.off+(p.shift?.(s)??0),h:0}),spot:(s,id)=>{const [x,y]=p.spot(id);return V(p.x-x/1000,p.y+y/1000,p.z-.05+(p.shift?.(s)??0))}})
 return castFor({
  station,P,SEATS,levelAt,bodyOf,fitOf,fitted,handrail,climbing:lift,charger,points,lockSteps,outside,cabinets,cabinetSpot,room,calls,deskMic,
  queueAt:d=>queuePath.at(d),desk:{W,H,controls},cabinetHandle:cabinet,
  holdPoints:(turn,d,tug)=>{const h=holdPoints(turn,d,tug);return {bar:h.horn,belt:h.belt}},
  // Longer arms hold the horns lower down.
  along:(u,tall)=>Math.max(.46,Math.min(.85,.64+.34*(u-.5)+(tall?(1.72-tall)*.9:0))),
  phases:{home:['br1','br2','advance'],fast:['drop','course'],top:t=>['crest','hold'].includes(t.phase),edge:t=>t.phase==='hold'},
  button(id,which){
   const p=station.panels[id],out=id.startsWith('front')?-1:1,q=pressSpot(p,which)
   return {p:V(p.at.x+out*q.z,P+panelAt(p)+q.y,p.at.z),into:q.down?V(0,-1,0):which==='airGates'?null:V(-out,0,0)}
  },
  inRow:p=>p.z<2.25,rowHeading:()=>-pi/2,socketIn:z=>V(-.105,.865,z<0?-2.06:2.06),
  benches:[bench(s=>s.crest.enabled,{...crest,off:.68},'crest',s=>s.crest.forward?'forward':s.crest.reverse?'reverse':null),
   bench(s=>s.transfer.enabled,{...transfer,off:.62},'transfer',s=>['move','forward','reverse'].find(k=>s.transfer[k]))]
 },{world,cam,post,panel})
}
