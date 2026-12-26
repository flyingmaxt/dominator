// Jersey Devil Coaster's people: engine/cast.js with this ride's single seats,
// the railings on its platform and its one panel.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {fitOf,fitted,holdPoints} from './fit.js'
import {station,levelAt,seatX,sit} from './platform.js'
import {stairs,ramp} from './stairs.js'
import {bodyOf,verify} from './guests.js'
import {path as queuePath} from './queue.js'
import {walk,outAt,strips} from './outside.js'
import {climbPose} from './climb.js'
import {climbs} from './platform.js'
import {P,frame,sAt,wrap,crestS,brakes,tires,sensors,half} from './track.js'
import {cabinets,cabinetSpot,room} from './power.js'
import {spots} from './outside.js'
import {fieldPanels} from './equipment.js'
import {fieldButton} from './fieldpanels.js'
import {face,controls,screen} from './desk.js'
import {points as lockPoints,lockSteps} from './lockout.js'
import {buttonAt} from './unloadbox.js'
import {hook,barLength} from './releasebar.js'
import {tipAt} from './lever.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// ---- The handrails a hand can slide along: straight in plan, u meters from
// one end, top(u) the height of the rail's middle there.
const rails=[]
{
 const add=(x0,z0,x1,z1,top)=>{const l=Math.hypot(x1-x0,z1-z0);rails.push({x:x0,z:z0,ex:(x1-x0)/l,ez:(z1-z0)/l,l,top})}
 for(const st of Object.values(stairs))for(const f of st.flights)for(const e of [-1,1]){const z=f.z+e*(f.w/2+.02),l=(f.n-1)*f.g;if(f.dx>0)add(f.x,z,f.x+l,z,u=>f.y+f.h+f.h*u/f.g+1.02);else add(f.x-l,z,f.x,z,u=>f.y+f.h+f.h*(l-u)/f.g+1.02)}
 // Along the walkways out on the ride: on their outer edge.
 for(const {pts,rail} of strips)for(let i=0;i+1<pts.length;i+=3){const a=pts[i],b=pts[Math.min(pts.length-1,i+3)],l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=[-(b[2]-a[2])/l*rail.off,(b[0]-a[0])/l*rail.off];add(a[0]+n[0],a[2]+n[1],b[0]+n[0],b[2]+n[1],u=>a[1]+(b[1]-a[1])*u/l+rail.up)}
 for(const z of [ramp.z0,ramp.z1])add(ramp.x0,z,ramp.x1,z,u=>P*(1-u/(ramp.x1-ramp.x0))+1.02)
}
function handrail(f,x,y,z,heading,ahead){
 const sc=f.root.scale,fx=Math.sin(heading),fz=Math.cos(heading),px=x+fx*ahead,pz=z+fz*ahead
 let best=null
 for(const r of rails){
  const dx=px-r.x,dz=pz-r.z,u=dx*r.ex+dz*r.ez;if(u<-.1||u>r.l+.1)continue
  const along=fx*r.ex+fz*r.ez;if(Math.abs(along)<.85)continue
  const nx=u*r.ex-dx,nz=u*r.ez-dz,left=nx*fz-nz*fx,off=Math.abs(left);if(off>.62||best&&off>=best.off)continue
  const top=r.top(u);if(Math.abs(top-1.05-y)>.55)continue
  best={off,d:left>0?1:-1,top,rise:(r.top(Math.min(r.l,u+.25))-r.top(Math.max(0,u-.25)))/.5*Math.sign(along)}
 }
 if(!best)return null
 const {off,d,top,rise}=best,n=Math.hypot(1,rise),axis=V(0,rise/n,1/n)
 return {k:d>0?'L':'R',arm:{hand:V(d*off/sc.x,(top-.005-y)/sc.y,ahead/sc.z),bar:{r:.023,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),elbow:V(d*.7,-.7,-.5),fingers:'grip'}}
}
// A place on the walkway beside the rail at s, facing it.
const beside=(s,low=true)=>{const {p,t}=frame(wrap(s)),l=Math.hypot(t[0],t[2]),out=(walk.in+outAt(wrap(s)))/2+.12;return {x:p[0]-t[2]/l*out,y:p[1]+walk.top,z:p[2]+t[0]/l*out,h:Math.atan2(t[2],-t[0]),low}}
const door={x:5.02,y:P,z:-1.6,h:2.5}
export function makeCast({world,cam,post,panel,micTop,cabinet}){
 // Where maintenance works. For what needs the key they wait at the booth's
 // door until they have it.
 const part=(f,list)=>list.find(q=>q.id===f.part)
 const near=(s,set)=>set==='launch'||set==='lift'?{x:21.6,y:0,z:-1.9,h:.35,low:true}
  :set==='station'?{x:frame(s).p[0],y:P,z:-.95,h:0,low:true}
  :set==='course'||set==='course2'?beside(601.6):beside(s)
 const at=place=>(f,s)=>f.key&&!s.keyAway?door:place(f,s)
 const byPart=(f,rest)=>{const t=part(f,tires),b=part(f,brakes),q=part(f,sensors);return t?near(t.s,t.set):b?near(b.s,b.area):q?near(q.s,q.group):rest}
 const calls={
  visit:(_,s)=>{
   const job=s.plant.job
   if(!job||job.seconds-job.left<4)return door
   return ({table:beside(sAt(-23.4)),chain:{x:21.6,y:0,z:-1.9,h:.35,low:true},drive:{x:21.6,y:0,z:-1.9,h:.35,low:true},
    air:{...cabinetSpot('air'),y:room.floor,h:0,stand:true},brake:beside(857.4),block:beside(611)})[job.unit.id]??{x:-6.4,y:P,z:-1,h:0,low:true}
  },
  brakes:at(f=>byPart(f,beside(857.4))),block:at(f=>byPart(f,beside(611))),station:at(f=>byPart(f,{x:-6.4,y:P,z:-.95,h:0,low:true})),
  lift:at(()=>({x:21.6,y:0,z:-1.9,h:.35,low:true})),table:at(()=>beside(sAt(-23.4))),
  seat:(f,s)=>{const t=s.trains[f.train];return !t||t.phase!=='station'?door:{x:seatX(t,f.seat)+sit,y:P,z:1.03,h:pi}}
 }
 // Maintenance at one of the panels out on the ride.
 const bench=id=>{
  const slide=s=>id==='transfer'?s.table.z:0,ops=fieldPanels[id].ops.filter(o=>o.kind!=='pilot').map(o=>o.id)
  return {on:s=>s.field?.at===id,hidden:()=>false,held:s=>ops.find(k=>s.at(id)[k]===true&&(k==='estop'||k==='forward'||k==='reverse'||k==='move')),
   at:s=>{const p=spots[id];return {x:p.stand.x,y:p.stand.y,z:p.stand.z+slide(s),h:p.heading}},
   spot:(s,button)=>{const p=fieldButton(id,button,slide(s));return V(p.x,p.y,p.z)}}
 }
 const spot=V(),knobs=[...controls,{id:'screen',u:screen.u,v:screen.v}]
 return castFor({
  station,P,SEATS:1,levelAt,bodyOf,fitOf,fitted,handrail,climbing:(x,z)=>x>17.4&&x<62&&z>.4&&z<1.5,holdPoints,calls,down:verify-.03,
  charger:null,points:lockPoints,lockSteps,outside:new Set(),cabinets,cabinetSpot,cabinetHandle:cabinet,cabinetHeading:0,room,benches:[...Object.keys(fieldPanels).map(bench),{on:s=>!!s.plant.job&&!s.stationTrain,hidden:()=>false,at:s=>calls.visit(null,s),held:()=>false}],
  queueAt:d=>queuePath.at(d),desk:{W:face.w*1000,H:face.h*1000,controls:knobs},deskMic:micTop,
  // Out of the window at the rail: the bars go up to the right, the lift is to
  // the left.
  deskHeading:0,deskLooks:[-1.05,-.8,0,-.25,-1.1,.6],atDesk:o=>Math.hypot(o.x-station.console.x,o.z-station.console.z)<.36,
  player:(s,mode)=>s.role==='maintenance'&&mode!=='mech'?s.fitter:null,
  controlSpot:q=>panel.mount.localToWorld(spot.set((q.u-.5)*face.w*1000,(.5-q.v)*face.h*1000,26)),
  along:u=>.35+.45*u,
  phases:{home:['brakes','turn'],fast:['course','course2'],top:t=>t.phase==='lift'&&t.s>crestS-24,edge:t=>t.phase==='lift'&&t.s>crestS-half},
  // On and off a car: up from the load side, down to the unload side.
  climb:(f,p,q)=>{
   const off=p.outT>0,progress=off?1-p.outT/climbs.out:p.state==='seated'?p.sitT/climbs.in:1;if(!(progress<1))return false
   // Vary the transfer of weight without moving either contact endpoint.
   const u=progress+.036*Math.sin(Math.PI*progress)*Math.sin(p.id*1.17)
   // Whoever came up the exit ramp gets in from the unload side.
   climbPose(f,{...q,u,side:off||p.ramp?-1:1,turn:off||!p.ramp?-.67:.67,id:p.id});return true
  },
  bar:{length:barLength,hook,tip:tipAt},button:(_,id)=>buttonAt(id),inRow:()=>false,rowHeading:p=>p.heading,socketIn:()=>V()
 },{world,cam,post,panel})
}
