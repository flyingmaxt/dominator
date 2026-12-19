// Planar estimates in SI units. The two guide packs in cabin.js straddle
// the rail centreline. Solve the fixed wheelbase chord across both joins.
export const guides={offset:.45,lower:.263,upper:2.184}
const {offset,lower,upper}=guides
const base=upper-lower,g=9.80665
export function descent(geo){
 const {dropX,top,fall,R,curve,runStart,runY}=geo
 const radius=R+offset,length=radius*Math.PI/2,transition=curve+upper,end=fall+transition
 function rail(s){
  if(s<=0)return [dropX-offset,top-fall-s]
  if(s>=length)return [runStart+s-length,runY-offset]
  const a=s/radius
  return [runStart-radius*Math.cos(a),runY+R-radius*Math.sin(a)]
 }
 // d is a track address. Convert it to arc length at the mass centre
 // before integrating speed. Precompute the curve once for all six cars.
 function solve(d){
  if(d<=fall)return {x:dropX,y:top-d,tilt:0}
  if(d>=end)return {x:runStart+upper+d-end,y:runY,tilt:Math.PI/2}
  // The floor reference is already one upper-pack height beyond the
  // tangent by the time the trailing pack reaches the horizontal rail.
  const s=-lower+(d-fall)/transition*(length+base+lower)
  const [x,y]=rail(s)
  let lo=s-base-.04,hi=s-base
  for(let i=0;i<16;i++){
   const m=(lo+hi)/2,[u,v]=rail(m)
   if(Math.hypot(x-u,y-v)>base)lo=m
   else hi=m
  }
  const [u,v]=rail(hi),tilt=Math.atan2(x-u,v-y),a=Math.sin(tilt),b=Math.cos(tilt)
  return {x:x+offset*b+lower*a,y:y+offset*a-lower*b,tilt}
 }
 const N=2048,step=transition/N,table=[]
 let last
 for(let i=0;i<=N;i++){
  const p=solve(fall+i*step),a=Math.sin(p.tilt),b=Math.cos(p.tilt)
  const x=p.x+.54*b-1.15*a,y=p.y+.54*a+1.15*b
  const ds=last?Math.hypot(x-last.x,y-last.y):step
  table.push({...p,arc:last?last.arc+ds:fall,cy:y})
  last={x,y,arc:table[i].arc}
 }
 function pose(d){
  if(d<=fall||d>=end)return solve(d)
  const n=(d-fall)/step,i=Math.min(N-1,Math.floor(n)),a=table[i],b=table[i+1],f=n-i
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,tilt:a.tilt+(b.tilt-a.tilt)*f}
 }
 function coast(c,h){
  // Kinetic energy per unit mass. Gravity follows the tangent at the
  // mass centre, air drag scales with speed squared and bearing drag with load.
  let slope=1,scale=1
  if(c.d>=fall&&c.d<end){
   const i=Math.min(N-1,Math.floor((c.d-fall)/step)),a=table[i],b=table[i+1]
   scale=step/(b.arc-a.arc)
   slope=(a.cy-b.cy)/(b.arc-a.arc)
  }else if(c.d>=end)slope=0
  const a=g*slope-.034-.79*c.v*c.v/c.mass
  c.d+=(c.v+.5*a*h)*h*scale
  c.v=Math.max(0,c.v+a*h)
 }
 return {pose,coast}
}

// Speed ramps with a finite jerk limit, braking before a target.
export function drive(c,remaining,h,vmax,accel,brake=accel){
 const target=Math.min(vmax,Math.sqrt(2*brake*Math.max(0,remaining)))
 const request=Math.max(-brake,Math.min(accel,(target-c.v)/h))
 const old=c.accel||0
 c.accel=request<0?request:Math.max(0,Math.min(request,old+accel*h*3))
 c.v=Math.min(vmax,Math.max(0,c.v+c.accel*h))
 return Math.min(remaining,c.v*h)
}
