// Hydra's people: engine/cast.js with this ride's seats, rails, boxes and
// panels, and what an evacuation needs on its trains.
import * as T from 'three'
import {castFor} from '../../engine/cast.js'
import {cabinets,cabinetSpot,room} from './power.js'
import {points,lockSteps,outside} from './lockout.js'
import {fitOf,fitted,holdPoints} from './fit.js'
import {buttonAt} from './boxes.js'
import {fieldButton} from './fieldpanels.js'
import {station,levelAt} from './platform.js'
import {stairs} from './stairs.js'
import {bodyOf} from './guests.js'
import {path as queuePath} from './queue.js'
import {P,CAR,CARS,SEATS,rowX,seatZ,at,carS,marks,crestS,tableZ,joints,beforeRow} from './track.js'
import {landing,landingY,topS,liftPlace,liftPlane,treadY,upHeading,nearLift,deckAt,rampY,treads,fieldSpots} from './footway.js'
import {charger} from './evac.js'
import {W,H,controls} from './desk.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI
// ---- The handrails a hand can slide along: straight in plan, u meters from
// one end, top(u) the height of the rail's middle there.
const rails=[]
{
 const add=(x0,z0,x1,z1,top)=>{const l=Math.hypot(x1-x0,z1-z0);rails.push({x:x0,z:z0,ex:(x1-x0)/l,ez:(z1-z0)/l,l,top})}
 for(const z of [-2.46,2.46]){add(-55,z,joints[0]-.1,z,u=>deckAt(-55+u)+1.07);add(joints[0]+.1,z,joints[1]-.1,z,u=>deckAt(joints[0]+.1+u)+1.07)}
 for(const k of [-1,1]){
  const a=liftPlace(landing.s1,k*(treads.outer+.03)),b=liftPlace(topS,k*(treads.outer+.03)),n=60,tops=Array.from({length:n+1},(_,i)=>liftPlane(landing.s1+(topS-landing.s1)*i/n)+1.1),l=Math.hypot(b.x-a.x,b.z-a.z)
  add(a.x,a.z,b.x,b.z,u=>{const q=Math.max(0,Math.min(n-1e-6,u/l*n)),i=Math.floor(q);return tops[i]+(tops[i+1]-tops[i])*(q-i)})
  const c=liftPlace(landing.s0,k*(landing.wide-.03)),d=liftPlace(k<0?landing.jog:164,k*(landing.wide-.03));add(c.x,c.z,d.x,d.z,()=>landingY+1.1)
 }
 for(const st of Object.values(stairs))for(const f of st.flights)for(const e of [-1,1]){const z=f.z+e*(f.w/2+.03),l=(f.n-1)*f.g;add(f.x,z,f.x+l,z,u=>f.y+f.h+f.h*u/f.g+1.08)}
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
 return {k:d>0?'L':'R',arm:{hand:V(d*off/sc.x,(top-.005-y)/sc.y,ahead/sc.z),bar:{r:.026,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),elbow:V(d*.7,-.7,-.5),fingers:'grip'}}
}
const climbing=(x,z)=>{const q=nearLift(x,z);return q?q.s>landing.s1+.35:x>38.5&&x<43.9&&Math.abs(z-stairs.lift.flights[0].z)<.8}

// ---- On a train away from the station: the pack's socket on the side of each
// car's frame (assumed; car axes), a strap round the rear car and the track,
// a grated board across the rails in front of a row.
export const socketAt=side=>V(-.36,.71,side*1.03)
export function dress(strap,board,{M,canvasTex}){
 const webM=M(0xe25a12,.75,.02,null),steel=M(0xb4b9bd,.35,.8,null),red=M(0xc4161c,.35,.15,null)
 const band=(a,b,w=.05)=>{const p=V(...a),q=V(...b),o=new T.Mesh(new T.BoxGeometry(p.distanceTo(q),.005,w),webM);o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(V(1,0,0),q.clone().sub(p).normalize());o.castShadow=true;strap.add(o)}
 for(const s of [-1,1]){band([-.62,.42,s*.17],[-1.5,-.18,s*.3]);band([-1.5,-.18,s*.3],[-1.5,-.95,s*.3])}
 band([-1.5,-.95,-.3],[-1.5,-.95,.3]);band([-1.5,-.18,.3],[-1.42,.12,1.1]);band([-1.42,.12,1.1],[-1.36,.14,1.6])
 const box=(w,h,d,m,x,y,z,p=strap)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 box(.075,.04,.13,steel,-1.35,.16,1.64);box(.06,.016,.13,red,-1.335,.2,1.71).rotation.x=-.3
 const plate=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#a9aeb0';c.fillRect(0,0,w,h);c.fillStyle='#8b9194';for(let y=8;y<h;y+=16)for(let x=(y/16&1)*10+6;x<w;x+=20)c.fillRect(x,y,10,4);c.fillStyle='#e6b800';c.fillRect(0,0,w,9);c.fillRect(0,h-9,w,9)})
 box(.72,.04,2.95,new T.MeshStandardMaterial({map:plate,roughness:.5,metalness:.45}),.79,.125,.06,board)
 for(const z of [-.62,.62])box(.6,.05,.05,steel,.79,.08,z*.8,board)
}

export function makeCast({world,cam,post,panel,cabinet,deskMic}){
 // Where maintenance works on a fault. On the brake run clear of whichever
 // trains stand there; at the lift beside its foot or on top.
 const brakeSpot=s=>[-27.5,-25,-37.5,-41.5,-46].find(x=>s.trains.every(t=>carS(t.s).every(c=>Math.abs(at(c).x-x)>CAR)))??-41.5
 const onLift=(s,lat,h)=>({...liftPlace(s,lat),y:treadY(s),h})
 const calls={
  lift:()=>onLift(166.2,1.75,upHeading-pi/2),top:()=>({...onLift(crestS+.6,1.75,upHeading-pi/2),stand:true}),
  floor:()=>({x:rowX(0)+.9,y:P,z:1.62,h:pi}),room:()=>({...cabinetSpot('plc'),h:pi}),
  brakes:(f,s)=>({x:brakeSpot(s),y:deckAt(brakeSpot(s)),z:1.72,h:pi}),transfer:s=>({x:-21.4,y:deckAt(-21.4),z:1.72,h:pi}),
  visit:(f,s)=>({...s.visitSpot(s.visit),y:P,h:s.visit.kind==='wheel'?pi:-pi/2,low:s.visit.kind==='wheel'}),
  seat:f=>{const r=Math.floor((f.seat??0)/SEATS);return {x:rowX(r)+beforeRow(r),y:P,z:Math.max(-1.1,Math.min(1.1,seatZ((f.seat??0)%SEATS))),h:-pi/2}}
 }
 // Maintenance at one of the panels out on the ride.
 const shift=(id,s)=>id==='transfer'?tableZ*s.table.pos:0
 const bench=(id,on)=>({on,hidden:o=>o.mode===(id==='lift'?'liftPanel':id),held:s=>{const q=id==='transfer'?s.transfer:s.local[id];return ['estop','ride','storage','forward','reverse','open'].find(k=>q[k])},
  at:s=>{const p=fieldSpots[id];return {x:p.stand.x,z:p.stand.z+shift(id,s),y:id==='lift'?landingY:deckAt(p.stand.x),h:p.face}},
  spot:(s,button)=>{const p=fieldButton(id,button,shift(id,s));return V(p.x,p.y,p.z)}})
 return castFor({
  station,P,SEATS,levelAt:(x,z)=>x<station.rear&&x>-60&&Math.abs(z)<3?rampY(x):levelAt(x,z),bodyOf,fitOf,fitted,handrail,climbing,charger,points,lockSteps,outside,cabinets,cabinetSpot,room,calls,deskMic,
  queueAt:d=>queuePath.at(d),desk:{W,H,controls},cabinetHandle:cabinet,
  holdPoints:(turn,d,tug)=>holdPoints(turn,d,tug),
  along:(u,tall)=>Math.max(.12,Math.min(.88,.5+.5*(u-.5)+(tall?(1.72-tall)*.6:0))),
  phases:{home:['br1','br1Hold','br2','br2Hold','advance'],fast:['course'],top:t=>t.phase==='lift'&&t.s>marks.lift-26,edge:t=>t.phase==='lift'&&t.s>marks.lift-3},
  button(id,which){const q=buttonAt(station.panels[id],which);return {p:V(q.x,q.y,q.z),into:which==='airGates'?null:V(-q.nx,-q.ny,-q.nz)}},
  inRow:p=>{const q=nearLift(p.x,p.z);return Math.abs(q?q.lat:p.z)<1.5},
  rowHeading:p=>nearLift(p.x,p.z)?upHeading+pi:-pi/2,socketIn:z=>socketAt(Math.sign(z)||1),
  benches:[bench('transfer',s=>s.field?s.field.at==='transfer':s.transfer.enabled),...['br1','br2','lift'].map(id=>bench(id,s=>s.field?.at===(id==='lift'?'liftPanel':id)))]
 },{world,cam,post,panel})
}
