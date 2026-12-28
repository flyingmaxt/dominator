// Superman's people: engine/cast.js with this ride's seats, rails, boxes and
// panels, and the keys and the platform an evacuation needs.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {cabinets,cabinetSpot,room} from './power.js'
import {points,lockSteps,outside} from './lockout.js'
import {stool,seatedBy,deskStep} from './stool.js'
import {fitOf,fitted,holdPoints} from './fit.js'
import {buttonAt} from './boxes.js'
import {fieldButton} from './fieldpanels.js'
import {makeTools} from './relkeys.js'
import {station,levelAt,beforeRow} from './platform.js'
import {stairs,ramps} from './stairs.js'
import {bodyOf} from './guests.js'
import {kit} from './evac.js'
import {path as queuePath} from './queue.js'
import {P,SEATS,rowX,seatZ,marks,crestS,walks,liftWalk,liftDrive,clamps,tyreSets,sensors,frame,wrap,sAt} from './track.js'
import {liftPlace,underTrack,onWay,footAt,rearY,rear,rearSide,fieldSpots,stairFoot,topS} from './footway.js'
import {W,H,controls} from './desk.js'
import {calf} from './seat.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// ---- The handrails a hand can slide along: straight in plan, u meters from
// one end, top(u) the height of the rail's middle there.
const rails=[]
{
 const add=(x0,z0,x1,z1,top)=>{const l=Math.hypot(x1-x0,z1-z0);rails.push({x:x0,z:z0,ex:(x1-x0)/l,ez:(z1-z0)/l,l,top})}
 for(const st of Object.values(stairs))for(const f of st.flights)for(const k of [-1,1]){const o=k*(f.w/2-.02),x=f.x-f.dz*o,z=f.z+f.dx*o,l=(f.n-1)*f.g;add(x,z,x+f.dx*l,z+f.dz*l,u=>f.y+f.h*(u/f.g+.7)+1.05)}
 for(const r of ramps)for(const z of [r.z0,r.z1])add(r.x0,z,r.x1,z,u=>r.y0+(r.y1-r.y0)*u/(r.x1-r.x0)+1.07)
 // Beside the lift: on both edges of the stairs, dead straight.
 for(const k of [liftWalk.z0-.08,-2.1]){const a=liftPlace(stairFoot,k),b=liftPlace(144,k),l=Math.hypot(b.x-a.x,b.z-a.z);add(a.x,a.z,b.x,b.z,u=>a.y+(b.y-a.y)*u/l+1.16)}
 // The red walkway in front of the station, in short pieces round the turn,
 // and the ones behind it.
 for(const k of [-1,1])for(let s=walks.front[0]+.6;s<walks.front[1]-2;s+=1.8){const a=underTrack(s,k*(walks.turn.w-.04)),b=underTrack(s+1.8,k*(walks.turn.w-.04));add(a.x,a.z,b.x,b.z,()=>walks.turn.y+1.1)}
 add(rear.sf,walks.transfer.w-.04,rear.x1-.1,walks.transfer.w-.04,()=>walks.transfer.y+1.08)
 for(const z of [-walks.beside+.04,walks.brake.w-.04])add(rear.x0,z,-34,z,u=>rearY(rear.x0+u)+1.08)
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
 return {k:d>0?'L':'R',arm:{hand:V(d*off/sc.x,(top-.005-y)/sc.y,ahead/sc.z),bar:{r:.024,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),elbow:V(d*.7,-.7,-.5),fingers:'grip'}}
}
// On the lift: how far along the track and across, and which way it climbs.
const up=(()=>{const a=liftPlace(110),b=liftPlace(130);return Math.atan2(b.x-a.x,b.z-a.z)})()
const onLift=(x,z)=>{const q=onWay(x,z);return q?.s!=null&&q.s>stairFoot+.4?q:null}

export function makeCast({world,cam,post,panel,cabinet,deskMic}){
 const reach=new T.Vector3()
 // Where maintenance works on a fault, looking at the track from beside it.
 const toTrack=(s,lat)=>{const p=underTrack(s,lat),{p:o}=frame(wrap(s));return Math.atan2(o[0]-p.x,o[2]-p.z)}
 const stairsAt=s=>({...liftPlace(s,-2.5),h:up-pi/2})
 const edge=x=>({x,y:P,z:2.12,h:pi,low:true})
 // Beside a part of the ride, wherever on foot is nearest to it.
 function beside(s){
  s=wrap(s);const x=frame(s).p[0],z=frame(s).p[2]
  if(s>=walks.sv[0]-3&&s<=walks.sv[1]+2){const k=Math.max(walks.sv[0]+1,Math.min(walks.sv[1]-1,s)),q=underTrack(k,1.55);return {...q,y:frame(k).p[1]+walks.brake.y,h:toTrack(k,1.55),low:true}}
  if(s>70&&s<stairFoot+2){const k=Math.min(walks.front[1]-1.5,Math.max(walks.front[0]+1,s)),q=underTrack(k,1.7);return {...q,y:walks.turn.y,h:toTrack(k,1.7),low:true}}
  if(s>=stairFoot+2&&s<200)return {...stairsAt(Math.min(topS-1,s)),low:true}
  if(Math.abs(z)<1&&x>station.rear&&x<station.front)return edge(Math.max(station.rear+.6,Math.min(station.front-.6,x)))
  const u=Math.max(rear.x0+1,Math.min(rear.x1-.8,x)),lat=rearSide(u)[1]-.12;return {x:u,y:rearY(u),z:lat,h:pi,low:true}
 }
 const part=f=>[...clamps,...tyreSets,...sensors].find(q=>q.id===f.part)
 const calls={
  lift:()=>stairsAt(95.5),
  // Up on the drive's own platform, between the gearbox and the rail.
  drive:()=>{const {p,t}=frame(liftDrive.s),n=Math.hypot(t[0],t[2]),[a,b]=[t[0]/n,t[2]/n],d=-.35,k=1.22;return {x:p[0]+a*d-b*k,y:liftDrive.y,z:p[2]+b*d+a*k,h:Math.atan2(b,-a)}},
  top:()=>({...stairsAt(topS-1.2),stand:true}),room:()=>({...cabinetSpot('plc'),h:pi}),
  floor:()=>edge(rowX(0)+.9),sam:()=>edge(rowX(4)+1.1),comm:()=>({x:station.front-.5,y:P,z:2.12,h:pi,stand:true}),
  gate:f=>({x:station.gate(f.r??0)+.35,y:P,z:station.gateZ-.42,h:0}),
  brakes:f=>beside(part(f)?.s??12),transfer:()=>beside(sAt(-19.6)),
  visit:(f,s)=>({...s.visitSpot(s.visit),y:P,h:s.visit.kind==='wheel'?0:-pi/2,low:s.visit.kind==='wheel'}),
  seat:f=>{const r=f.r??Math.floor((f.seat??0)/SEATS);return {x:rowX(r)+beforeRow,y:P,z:Math.max(-1.1,Math.min(1.1,seatZ((f.seat??0)%SEATS))),h:-pi/2}}
 }
 // Maintenance at one of the panels out on the ride.
 const bench=(id,on)=>({on,hidden:o=>o.mode===(id==='lift'?'liftPanel':id),held:s=>{const q=id==='transfer'?s.transfer:s.local[id];return ['estop','ride','storage','forward','reverse','lift','feeder'].find(k=>q[k]===true)},
  at:s=>{const p=fieldSpots[id];return {x:p.stand.x,z:p.stand.z,y:footAt(p.stand.x,p.stand.z),h:p.face}},
  spot:(s,button)=>{const p=fieldButton(id,button);return V(p.x,p.y,p.z)}})
 return castFor({
  station:{...station,crew:station.crews[4]},P,SEATS,levelAt:(x,z,y)=>{const f=footAt(x,z);return f===levelAt(x,z)?levelAt(x,z,y):f},bodyOf,fitOf,fitted,handrail,climbing:(x,z)=>!!onLift(x,z),charger:kit,points,lockSteps,outside,cabinets,cabinetSpot,room,calls,deskMic,tools:makeTools,
  // Feet in front of the flaps: sitting, a little ahead of them; flying, the
  // legs hang from the knees and swing (seat space, y and z).
  // On the platform's step: down from the knees until they stand on it.
  feetOut(k,tr,t,p,seat){
   if(p?.step&&seat){seat.updateWorldMatrix(true,false);const q=seat.worldToLocal(V(p.step.x,p.step.y+.09,p.step.z)),n=p.legs??0,m=n*n*(3-2*n),b=Math.sin(pi*n)*.12;return [calf.at[0]+(q.y-calf.at[0])*m+b,calf.at[1]+(q.z-calf.at[1])*m]}
   const u=tr.up[Math.floor(k/SEATS)],w=u*(.03+.004*Math.min(12,Math.abs(tr.v)))*Math.sin(t*2.3+k);return [.23+.17*u+.8*w,1.0+.18*u+.6*w]},
  // Out from under the seats: how far they bend, and up again at the end.
  bend(p){
   if(p.walkway)return null
   const lift=onLift(p.x,p.z),r=p.rise>0?Math.min(1,p.rise*1.4):0,k=(1-r)*Math.max(0,Math.min(1,(1.66-Math.abs(p.lat??0))/.3)),a=lift?.6:1.1,b=lift?.95:1.15
   return {lean:a*r+b*k,drop:.06*r+.3*k,nod:-.35*(r+k)}
  },
  queueAt:d=>queuePath.at(d),desk:{W,H,controls},cabinetHandle:cabinet,holdPoints,
  // The operator looks down the platform, the train to their left.
  sitting:s=>s.op.sit>0?{top:stool.top,back:stool.back+deskStep,u:seatedBy(s)}:null,
  controlSpot:q=>panel.root.localToWorld(reach.set(q.x,q.y,26)),
  deskStep,deskHeading:station.console.face,deskLooks:[.75,.3,0,.12,1.05,-.3],atDesk:o=>Math.abs(o.x-station.console.x)<.3&&Math.abs(o.z-station.console.z)<.5,
  player:(s,mode)=>s.role==='maintenance'&&mode!=='mech'?s.fitter:null,
  along:(u,tall)=>Math.max(.12,Math.min(.88,.5+.5*(u-.5)+(tall?(1.72-tall)*.6:0))),
  phases:{home:['turn','sf','sfHold','tableHold','advance'],fast:['course'],top:t=>t.phase==='lift'&&t.s>marks.lift-26,edge:t=>t.phase==='lift'&&t.s>marks.lift-3},
  button(id,which){const q=buttonAt(station.panels[id],which);return {p:V(q.x,q.y,q.z),into:which==='airGates'?null:V(-q.nx,-q.ny,-q.nz)}},
  inRow:p=>!p.walkway,rowHeading:p=>onLift(p.x,p.z)?up+pi:-pi/2,socketIn:()=>V(),
  benches:[bench('transfer',s=>s.field?s.field.at==='transfer':s.transfer.enabled),bench('lift',s=>s.field?.at==='lift'||s.field?.at==='liftPanel')]
 },{world,cam,post,panel})
}
export {up as liftHeading}
