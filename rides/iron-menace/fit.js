// How each rider sits: where the hips, knees and feet of their body go on
// the seat, how far the restraint comes down on them, and the vest's way over
// their chest and shoulders. Worked out from the skin of the body itself and
// remembered by size. Seat space as in train.js (y up, z forward).
import * as T from 'three'
import {hinge,harness,lap,pan,hornCurve,horn,bibRest,bibTop,bibOut,RAKE,KNOTS,vestTurn} from './train.js'

const V=(...a)=>new T.Vector3(...a),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
// Of a body as it stands: from the hip joint to the seat of the trousers and
// the small of the back, the half thickness of the leg along the thigh, at the
// knee and the calf (behind the bone).
const builds=new Map()
function build(f){
 let q=builds.get(f.variant);if(q)return q
 const {position:P,skinIndex:I}=f.mesh.geometry.attributes,B=f.mesh.skeleton.bones,hip=f.at('thigh.L'),knee=f.at('shin.L'),down=hip.y-knee.y
 const back=[],under=[],kneeR=[],calf=[]
 for(let i=0;i<P.count;i++){
  const b=B[I.getX(i)].name,y=P.getY(i),z=P.getZ(i),t=(hip.y-y)/down
  if((b==='hips'||b==='spine')&&t<.05&&t>-.3)back.push(hip.z-z)
  if(b==='thigh.L'){if(t<.35)under.push(hip.z-z);if(t>.75&&t<.95)kneeR.push(knee.z-z)}
  if(b==='shin.L'&&knee.y-y>.18*f.len['shin.L']&&knee.y-y<.5*f.len['shin.L'])calf.push(knee.z-z)
 }
 const far=l=>{l.sort((a,b)=>a-b);return l[Math.floor(l.length*.97)]??.09}
 q={back:far(back),under:far(under),knee:far(kneeR),calf:far(calf),thigh:f.len['thigh.L'],shin:f.len['shin.L'],heel:f.rest[11].y,x:Math.abs(f.at('thigh.L').x)}
 builds.set(f.variant,q);return q
}
// From a point to a segment, in the seat's side plane.
const off=(y,z,a,b)=>{const dy=b[0]-a[0],dz=b[1]-a[1],u=clamp(((y-a[0])*dy+(z-a[1])*dz)/(dy*dy+dz*dz||1));return [Math.hypot(y-a[0]-u*dy,z-a[1]-u*dz),u]}
// Hips against the back and down on the pan; the thighs lie on the pan and
// its lip; the shins hang from there, as straight down as the lip and the
// row's beam let them. Someone with short legs slides down in the seat, as
// far as brings their knees to the lip, their shoulders still on its back.
export function seatLegs(f,scale){
 let best=null
 for(let slide=0;slide<=.121;slide+=.01){
  const l=legsAt(f,scale,slide),cost=Math.max(0,l.bend-.1)+3*slide
  if(!best||cost<best.cost-1e-6)best={...l,cost,slide}
  if(l.bend<=.1)break
 }
 return best
}
function legsAt(f,scale,slide){
 const q=build(f),[,sy,sz]=scale,s=(sy+sz)/2
 const hip=[pan.top+q.under*sz-.012,pan.back+q.back*sz-.016+slide],lip=pan.lip,thigh=q.thigh*sy,shin=q.shin*sy
 const rough=[q.under*sz,q.knee*sz,q.calf*sz,.045*s]
 let b=-.12,knee
 for(;b<.5;b+=.01){
  knee=[hip[0]+Math.sin(b)*thigh,hip[1]+Math.cos(b)*thigh]
  const [d,u]=off(lip.y,lip.z,hip,knee)
  if(u<.999&&d<lip.r+mix(rough[0],rough[1],u)-.012)continue
  // Knees that end short of the lip still lie on the pan.
  if(knee[1]<lip.z&&knee[0]-rough[1]<pan.top-.008)continue
  break
 }
 let a=-RAKE+.1,foot
 for(;a<1.75;a+=.02){
  foot=[knee[0]-Math.cos(a)*shin,knee[1]+Math.sin(a)*shin]
  const [d,u]=off(lip.y,lip.z,knee,foot),r=u<.35?mix(rough[1],rough[2],u/.35):mix(rough[2],rough[3],(u-.35)/.65)
  if(d<lip.r+r-.01)continue
  if(knee[1]<lip.z&&foot[1]<lip.z+.1)continue
  // The heel, clear of the beam under the seats (level, not raked).
  const [y,z]=level(foot[0],foot[1]);if(y<.68&&z<pan.beam+.085*s)continue
  break
 }
 return {hip,knee,foot,bend:a}
}
// Seat space to the level car's and back: the seat leans back about the pan.
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
export const level=(y,z)=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}

// The posed body's skin round the restraint, in seat space.
const skin=V()
const trunk=/^(hips|spine|chest|neck|shoulder\.[LR]|thigh\.[LR])$/
function outline(f){
 const {position:P,skinIndex:I}=f.mesh.geometry.attributes,B=f.mesh.skeleton.bones,keep=B.map(b=>trunk.test(b.name)),o=f.root.position,k=f.root.scale,out=[]
 f.root.updateMatrixWorld(true);f.mesh.skeleton.update?.()
 const world=f.root.matrixWorld.clone().invert()
 for(let i=0;i<P.count;i++){
  if(!keep[I.getX(i)])continue
  f.mesh.applyBoneTransform(i,skin.fromBufferAttribute(P,i))
  const leg=B[I.getX(i)].name.startsWith('thigh')
  out.push(skin.x*k.x+o.x,skin.y*k.y+o.y,skin.z*k.z+o.z,leg?1:0)
 }
 return out
}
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
// Everything about one body in the seat. f: a figure to measure on;
// pose(harness) must put it in the seat with its hands down.
const fits=new Map()
export const fitted=size=>fits.get(size.fit??=size.variant+':'+size.scale.map(v=>v.toFixed(2)).join())
export function fitOf(f,size,pose){
 let q=fitted(size);if(q)return q
 f.setVariant(size.variant);f.root.scale.set(...size.scale)
 const legs=seatLegs(f,size.scale),own={...harness,hip:legs.hip,foot:legs.foot,bend:legs.bend}
 // Lean back from the hips that have slid forward.
 const k=size.scale,rise=(f.at('upperarm.L').y-f.at('thigh.L').y)*k[1];own.slouch=Math.asin(Math.min(.4,legs.slide/(.86*rise)))
 f.transition=null;pose(own)
 const pts=outline(f),sh=f.joint('upperarm.L',V()),neck=sh.y*k[1]+f.root.position.y-.12;pts.neck=neck
 // Down from the top to the first touch (further on the lap piece would be
 // through the skin and out of it again).
 let lo=-.75,hi=lo;while(hi<.23&&depth(pts,hi)<=.012){lo=hi;hi+=.03}
 if(hi>=.23)lo=.23;else for(let i=0;i<5;i++){const m=(lo+hi)/2;if(depth(pts,m)>.012)hi=m;else lo=m}
 const wide=clamp(Math.abs(sh.x)*k[0]/.178,.7,1.08)
 q={harness:own,legs,turn:lo,wide,way:ways(under(pts,wide)),shoulder:neck+.12}
 own.rest=restOn(legs,lo,f.thighRadius()*k[2],k[1])
 if(fits.size>600)fits.clear()
 fits.set(size.fit,q);return q
}

// The restraint's turn for a seat: down on this very body once closed (x.h
// is its travel in the sim, p.stop where the sim's own body stops it).
export function closedOn(x,fit){
 const turn=vestTurn(x);if(!fit)return turn
 const stop=x.p?.stop??1,rest=(stop-1)*1.7
 return turn+Math.min(.2,fit.turn-rest)*smooth((x.h/stop-.45)/.5)
}
// The bib's way at this turn of the restraint, over the rider if there is one.
export const bibAt=(fit,turn)=>({knots:(fit?.way??empty)(turn),wide:fit?.wide??1})
