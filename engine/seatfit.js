// How each rider sits: where the hips, knees and feet of their body go on a
// ride's seat, and how far its restraint comes down on them. Worked out from
// the skin of the body itself and remembered by size. Seat space: x across, y
// up, z forward.
import * as T from 'three'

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
// pan {top, back, pivot, lip {y,z,r}, beam, floor}, rake: the seat (see a
// ride's train.js); heel: how far in front of the beam feet hang; harness:
// rider-pose.js's; depth(pts,turn): how deep the skin is inside the restraint;
// open: its whole travel; most: how far past its closed place it goes;
// turnOf(x): its turn for a seat of the sim; more(q,{...}): what else a ride
// wants to know about a body.
// legs(build,scale): a ride whose feet stand on something works them out itself.
// settle(own,{f,size,pose,build,legs}): moves this body's hips, feet and lean
// (own: its harness, legs: hip, knee, foot) until its skin fits the seat.
export function seatFit({pan,rake:RAKE,heel=.085,harness,depth,open,most=.23,turnOf,more,legs,settle}){
 // Hips against the back and down on the pan; the thighs lie on the pan and
 // its lip; the shins hang from there, as straight down as the lip and the
 // row's beam let them. Someone with short legs slides down in the seat, as
 // far as brings their knees to the lip, their shoulders still on its back.
 function seatLegs(f,scale){
  if(legs)return legs(build(f),scale)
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
   const [y,z]=level(foot[0],foot[1]);if(y<(pan.floor??.68)&&z<pan.beam+heel*s)continue
   break
  }
  return {hip,knee,foot,bend:a}
 }
 // Seat space to the level car's and back: the seat leans back about the pan.
 const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
 const level=(y,z)=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
 // Everything about one body in the seat. f: a figure to measure on;
 // pose(harness,turn=0,hands='lap') must put it in the seat.
 const fits=new Map()
 const fitted=size=>fits.get(size.fit??=size.variant+':'+size.scale.map(v=>v.toFixed(2)).join())
 function fitOf(f,size,pose){
  let q=fitted(size);if(q)return q
  f.setVariant(size.variant);f.root.scale.set(...size.scale)
  const legs=seatLegs(f,size.scale),own={...harness,hip:legs.hip,foot:legs.foot,bend:legs.bend}
  // Lean back from the hips that have slid forward.
  const k=size.scale,rise=(f.at('upperarm.L').y-f.at('thigh.L').y)*k[1];own.slouch=Math.asin(Math.min(.4,legs.slide/(.86*rise)))
  f.transition=null;settle?.(own,{f,size,pose,build:build(f),legs});pose(own)
  const pts=outline(f),sh=f.joint('upperarm.L',V()),neck=sh.y*k[1]+f.root.position.y-.12;pts.neck=neck
  // Down from the top to the first touch (further on the lap piece would be
  // through the skin and out of it again).
  let lo=-.75,hi=lo;while(hi<most&&depth(pts,hi)<=.012){lo=hi;hi+=.03}
  if(hi>=most)lo=most;else for(let i=0;i<5;i++){const m=(lo+hi)/2;if(depth(pts,m)>.012)hi=m;else lo=m}
  q={harness:own,legs,turn:lo,shoulder:neck+.12};more?.(q,{f,pts,sh,k,pose})
  if(fits.size>600)fits.clear()
  fits.set(size.fit,q);return q
 }

 // The restraint's turn for a seat: down on this very body once closed (x.h
 // is its travel in the sim, p.stop where the sim's own body stops it).
 function closedOn(x,fit){
  const turn=turnOf(x);if(!fit)return turn
  const stop=x.p?.stop??1,rest=(stop-1)*open
  return turn+Math.min(.2,fit.turn-rest)*smooth((x.h/stop-.45)/.5)
 }
 return {level,seatLegs,fitted,fitOf,closedOn}
}
