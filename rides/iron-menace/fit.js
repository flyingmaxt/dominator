// How the vest and lap piece lie on each rider (engine/seatfit.js works out
// how they sit): how far the restraint comes down on them, and the vest's way
// over their chest and shoulders. Seat space as in train.js (y up, z forward).
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {hinge,harness,lap,pan,hornCurve,horn,bibRest,bibTop,bibOut,RAKE,KNOTS,vestTurn} from './train.js'

const V=(...a)=>new T.Vector3(...a),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
// The skin inside the lap piece or a horn, metres, with the restraint at turn.
const hornLine=[...Array(15).keys()].map(i=>hornCurve.getPointAt(i/14)).map(p=>[p.x,p.y+hinge.y,p.z+hinge.z]),hornIn=Math.min(...hornLine.map(p=>p[0]))-horn.r
function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let most=0
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i]),y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,y=y0*c+z0*s+hinge.y,z=z0*c-y0*s+hinge.z
  if(x<lap.half&&z>lap.back&&z<lap.front){const d=Math.min(lap.top-y,y-lap.under(x),z-lap.back);if(d>most)most=d}
  else if(x>hornIn&&y>1.3)for(const p of hornLine){
   const a=x-p[0],b=y-p[1],e=z-p[2],q=a*a+b*b+e*e
   if(q<horn.r*horn.r){const d=horn.r-Math.sqrt(q);if(d>most)most=d}
  }
 }
 return most
}
// A vest pulled taut: the shortest way from the lap piece over whatever is
// under it to its fixed end by the headrest. pts [y,z].
function taut(from,to,pts){
 const dy=to[0]-from[0],dz=to[1]-from[1],ll=dy*dy+dz*dz
 const all=[...pts.filter(p=>{const t=((p[0]-from[0])*dy+(p[1]-from[1])*dz)/ll;return t>.01&&t<.995}),to]
 // The outer hull from the bottom to the back, going up and over.
 const way=[from];let at=from
 for(let guard=0;guard<200&&at!==to;guard++){
  let best=to
  for(const p of all){if(p===at)continue;const cross=(best[1]-at[1])*(p[0]-at[0])-(best[0]-at[0])*(p[1]-at[1]);if(cross<-1e-9)best=p}
  if(way.includes(best))break
  way.push(best);at=best
 }
 if(way.at(-1)!==to)way.push(to)
 return way
}
// Evenly spaced knots along a way, its corners eased: [y,z, y,z, ...].
function along(way){
 const l=[0];for(let i=1;i<way.length;i++)l.push(l[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]))
 const at=u=>{const d=clamp(u)*l.at(-1);let i=1;while(i<l.length-1&&l[i]<d)i++;const t=(d-l[i-1])/(l[i]-l[i-1]||1);return [mix(way[i-1][0],way[i][0],t),mix(way[i-1][1],way[i][1],t)]}
 const out=new Float32Array(2*KNOTS)
 for(let i=0;i<KNOTS;i++){const u=i/(KNOTS-1),w=Math.min(.035,u,1-u);let y=0,z=0;for(const [d,k] of [[-1,.2],[-.5,.2],[0,.2],[.5,.2],[1,.2]]){const p=at(u+d*w);y+=k*p[0];z+=k*p[1]}out[2*i]=y;out[2*i+1]=z}
 return out
}
// What of a body the bib can lie on: [y, z] of the skin under it, lifted
// where the cloth is held off by the shoulders' slope.
function under(pts,wide){
 const out=[]
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i])/wide,y=pts[i+1],z=pts[i+2]
  // Not the thighs, hair, or what shows in the neck opening.
  if(pts[i+3]||x>.2||y>pts.neck+.26||x<.085&&y>pts.neck)continue
  out.push([y+.22*Math.max(0,x-.1)*clamp((y-pts.neck)/.1)+.004,z+.85*x*x*clamp(1-(y-pts.neck)/.16)+.005])
 }
 return out
}
// The bib over a body (or over nothing), in the restraint's own axes at turn.
// Its lower edge goes with the lap piece; its top is fixed to the seat beside
// the headrest and never moves, whoever sits there and however the restraint
// stands (the player). Only what lies between follows the body.
function drape(body,turn){
 const c=Math.cos(turn),s=Math.sin(turn),into=([y,z])=>[(y-hinge.y)*c+(z-hinge.z)*s,(z-hinge.z)*c-(y-hinge.y)*s]
 const from=bibRest.foot,to=into(bibTop)
 // The bolts hold its end flat as well as in place: the last of it leaves
 // them the same way, whatever the rest does.
 const held=out=>{
  const n=KNOTS-1,h=Math.hypot(to[0]-from[0],to[1]-from[1])/n,g=[bibOut[0]*c+bibOut[1]*s,bibOut[1]*c-bibOut[0]*s]
  for(const [i,k] of [[1,1],[2,.55]])for(let a=0;a<2;a++)out[2*(n-i)+a]=mix(out[2*(n-i)+a],to[a]+g[a]*h*i,k)
  return out
 }
 if(body)return held(along(taut(from,to,body.map(into))))
 // Empty it stands off a little by its own stiffness.
 const dy=to[0]-from[0],dz=to[1]-from[1],l=Math.hypot(dy,dz)
 return held(along([0,.2,.4,.6,.8,1].map(u=>{const o=.05*Math.sin(Math.PI*u**.8);return [from[0]+dy*u-dz/l*o,from[1]+dz*u+dy/l*o]})))
}
// Paths by the restraint's turn, kept while it moves.
const ways=body=>{const kept=new Map();return turn=>{const k=Math.round(turn*60);let q=kept.get(k);if(!q){if(kept.size>130)kept.clear();kept.set(k,q=drape(body,k/60))}return q}}
const empty=ways(null)

// Hands at rest with the lap piece down: the wrist over its front edge, outside
// the horn's foot, the hand down on the thigh beyond. w: how much of that holds at a turn; above
// it the hands lie on the thighs as anywhere.
function restOn(legs,shut,thick,k){
 const [hy,hz]=legs.hip,[ky,kz]=legs.knee,slope=(ky-hy)/(kz-hz),at=V(),fdir=V(),palm=V()
 return (d,turn)=>{
  const w=smooth((turn-shut+.4)/.32);if(!w)return null
  at.set(d*(.192+.034*k),lap.top-.012-hinge.y,lap.front-.018-hinge.z).applyAxisAngle(sideways,turn)
  at.y+=hinge.y+.03*k;at.z+=hinge.z
  // The palm's middle on the thigh, or past a short leg's knee.
  const reach=.085*k,over=hy+(at.z+reach-hz)*slope+thick+.012,dip=Math.asin(clamp((at.y-over)/reach,-.1,.8))
  fdir.set(-.24*d,-Math.sin(dip),Math.cos(dip)).normalize();palm.set(-.1*d,-Math.cos(dip),-Math.sin(dip))
  return {at,fdir,palm,w}
 }
}
const sideways=V(1,0,0)
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,harness,depth,open:1.7,turnOf:vestTurn,more(q,{f,pts,sh,k}){
 const wide=clamp(Math.abs(sh.x)*k[0]/.178,.7,1.08)
 Object.assign(q,{wide,way:ways(under(pts,wide))});q.harness.rest=restOn(q.legs,q.turn,f.thighRadius()*k[2],k[1])
}})
// The bib's way at this turn of the restraint, over the rider if there is one.
export const bibAt=(fit,turn)=>({knots:(fit?.way??empty)(turn),wide:fit?.wide??1})
