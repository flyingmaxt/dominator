// How Superman's harness comes down on each rider, how their legs lie in the
// flaps, and where hands take the harness. How a body sits:
// engine/seatfit.js. Seat space as in seat.js (y up from the raised floor, z
// forward, leaning back with the seat); the seat tilts as a whole, so none of
// it changes when the row flies.
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {axle,pan,RAKE,openTurn,turnOf,lapLine,lapHalf,vestPieces,vestFrom,grip,raked,calf} from './seat.js'

const V=(...a)=>new T.Vector3(...a),axis=V(1,0,0)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
export const harness={hinge:axle,hip:[.68,.44],foot:[.2,.85],feet:calf.x,splay:.06,rake:RAKE,lane:.33,hang:[-.59,.8],clap:.66,bar:{r:grip.r,slant:.1,palm:.62},gripCentre:grip.centre,gripAxis:grip.axis}

const plate=lapLine.map(([l,y])=>raked([l,y]))                     // [y,z]
const inside=(y,z)=>{let odd=false;for(let i=0,j=plate.length-1;i<plate.length;j=i++){const [a,b]=plate[i],[c,d]=plate[j];if((b>z)!==(d>z)&&y<(c-a)*(z-b)/(d-b)+a)odd=!odd}return odd}
const edge=(y,z)=>{let m=9;for(let i=0;i<plate.length;i++){const [a,b]=plate[i],[c,d]=plate[(i+1)%plate.length],e=c-a,f=d-b,u=clamp(((y-a)*e+(z-b)*f)/(e*e+f*f));m=Math.min(m,Math.hypot(y-a-u*e,z-b-u*f))}return m}
const [py0,py1,pz0,pz1]=[0,1].flatMap(k=>[Math.min(...plate.map(p=>p[k])),Math.max(...plate.map(p=>p[k]))])
// How deep the skin is inside the lap plate.
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let most=0
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i]);if(x>.24)continue
  const y0=pts[i+1]-axle.y,z0=pts[i+2]-axle.z,y=y0*c+z0*s+axle.y,z=z0*c-y0*s+axle.z
  if(x<lapHalf-.01&&y>py0&&y<py1&&z>pz0&&z<pz1&&inside(y,z)){const d=Math.min(.05,edge(y,z));if(d>most)most=d}
 }
 return Math.max(0,most-.02)                                       // clothes and flesh give
}
// The vest is soft: it lies on whatever chest is under it. How far that pushes
// each of its stations out (or lets it sink in), with the harness at a turn.
function vestOn(pts,turn){
 const out=[]
 vestPieces.forEach((p,n)=>{
  const t=turn*p.take,c=Math.cos(t),s=Math.sin(t);let most=-.05
  for(let i=0;i<pts.length;i+=4){
   const x=Math.abs(pts[i]);if(pts[i+3]||x<p.x-p.w-.01||x>p.x+p.w)continue
   const y0=pts[i+1]-axle.y,z0=pts[i+2]-axle.z,a=y0*c+z0*s+axle.y-p.y,b=z0*c-y0*s+axle.z-p.z
   if(Math.abs(a*p.ty+b*p.tz)>p.half+.02)continue
   const e=-(a*p.ny+b*p.nz);if(e<.16&&e>most)most=e
  }
  out[n+vestFrom]=clamp(most+.012,-.035,.13)
 })
 // No sharper dents than rubber takes; its two ends stay where they are held.
 const n=out.length;for(let i=0;i<vestFrom;i++)out[i]=0
 for(let r=0;r<2;r++){const o=[...out];for(let i=vestFrom;i<n;i++)out[i]=Math.max(o[i],.5*((o[i-1]??0)+(o[i+1]??0)))}
 return out
}
// Hips against the back and down on the pan, the thighs on it, the shins
// through the flaps: the calf on the red pad behind it.
const off=(y,z,a,b)=>{const dy=b[0]-a[0],dz=b[1]-a[1],u=clamp(((y-a[0])*dy+(z-a[1])*dz)/(dy*dy+dz*dz||1));return [Math.hypot(y-a[0]-u*dy,z-a[1]-u*dz),u]}
function legs(q,[,sy,sz]){
 const s=(sy+sz)/2,lip=pan.lip,thigh=q.thigh*sy,shin=q.shin*sy,at=[calf.at[0],calf.at[1]-.055+q.calf*sz]
 let best=null
 for(let slide=0;slide<=.1001;slide+=.01){
  const hip=[pan.top+q.under*sz-.012,pan.back+q.back*sz-.016+slide];let knee
  for(let b=-.1;b<.6;b+=.01){
   knee=[hip[0]+Math.sin(b)*thigh,hip[1]+Math.cos(b)*thigh]
   const [d,u]=off(lip.y,lip.z,hip,knee);if(u<.999&&d<lip.r+mix(q.under*sz,q.knee*sz,u)-.012)continue
   if(knee[1]<lip.z&&knee[0]-q.knee*sz<pan.top-.008)continue
   break
  }
  // Straight on through the pad's place, never bent back under the seat.
  const a=clamp(Math.atan2(at[1]-knee[1],Math.max(.05,knee[0]-at[0])),-.35,.9),foot=[knee[0]-Math.cos(a)*shin,knee[1]+Math.sin(a)*shin],cost=Math.max(0,a-.35)+3*slide
  if(!best||cost<best.cost-1e-6)best={hip,knee,foot,bend:a,slide,cost}
  if(a<=.35)break
 }
 return best
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,harness,depth,open:openTurn,most:.14,turnOf,legs,more:(q,{pts})=>{q.vest=vestOn(pts,q.turn)}})

// Where hands take the harness at a turn, d 1 the rider's left: the padded
// tube beside the chest, and the lap plate's upper edge.
export function holdPoints(turn,d,tug=0){
 const at=grip.centre(d,.55).applyAxisAngle(axis,turn).add(axle),r=raked([.7,1.07+.02*tug]),lap=V(d*.1,r[0],r[1]).sub(axle).applyAxisAngle(axis,turn).add(axle)
 return {bar:{at,axis:grip.axis(d,.55).applyAxisAngle(axis,turn),r:grip.r},belt:{at:lap,axis:V(-d,0,0),r:.03}}
}
