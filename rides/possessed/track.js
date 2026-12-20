// Possessed: an Intamin Impulse coaster (model Twist & Spike, 56 m), a
// suspended U shuttle. Published figures (RCDB, Coasterpedia): 629.9 ft
// (192.0 m) of track, 185 ft (56.4 m) high, 70 mph, 90° vertical, a twisted
// vertical spike and a straight vertical spike, one train of seven cars.
// Everything else here (curve radius, transitions, the twist angle, the
// hooked tops, the station height) is a reconstruction from POV and off-ride
// video frames; see REALISM.md.
//
// Track address s runs along the rails in metres, 0 at the middle of the
// station, positive towards the front (twisted) spike at +x, negative towards
// the rear (straight) spike at -x. World: +y up, the station along x, the
// load platform on -z. The rails carry the train underneath them: up(s)
// points from the rails to the spine of the truss and the cars hang along
// -up(s).
const pi=Math.PI
export const LENGTH=191.99      // 629.9 ft
export const HEIGHT=56.39       // 185 ft, top of the structure above grade
export const floorY=.25         // station slab above grade
export const railY=floorY+3.32  // running rails above grade in the station
const spine=1.25                // rails to the top of the triangular truss
export const R=20             // pull-up radius at the foot of each spike
const ease=4                    // curvature ramps in and out over this length
const hookLength=6,hookAngle=.42 // each top curls back over the station side
export const twistAngle=pi/2    // front spike: a quarter turn about the rails
export const pitch=2.33         // car to car along the rails
export const CARS=7,ROWS=2,ACROSS=2,SEATS=CARS*ROWS*ACROSS

// One half of the track from the station centre outwards, as curvature
// against distance: flat, an eased pull-up into the vertical (curvature
// ramps linearly to 1/R over `ease`, holds, then ramps back, turning exactly
// a right angle), the vertical, then the hook. Solve the flat and vertical
// lengths so the whole track is LENGTH and the rails top out just under
// HEIGHT.
const curveLen=R*pi/2+ease
function half(flat,vertical){
 const k=1/R,kh=hookAngle/hookLength
 return [[flat,0,0],[ease,0,k],[curveLen-2*ease,k,k],[ease,k,0],[vertical,0,0],[hookLength,kh,kh]]
}
function integrate(segs,step=.02){
 const pts=[{s:0,x:0,y:railY,a:0}]
 let s=0,x=0,y=railY,a=0
 for(const [len,ka,kb] of segs){
  const n=Math.max(1,Math.ceil(len/step)),h=len/n
  for(let i=0;i<n;i++){
   const k=ka+(kb-ka)*(i+.5)/n
   const am=a+k*h/2
   x+=Math.cos(am)*h;y+=Math.sin(am)*h;a+=k*h;s+=h
   pts.push({s,x,y,a})
  }
 }
 return pts
}
export const railTop=HEIGHT-.6 // rail head under the top of the structure
function build(){
 // The curve and hook rise the same whatever the flat and vertical are.
 const rise=integrate(half(0,0)).at(-1).y-railY
 const vertical=railTop-railY-rise
 const flat=LENGTH/2-curveLen-vertical-hookLength
 const pts=integrate(half(flat,vertical),.01)
 return {flat,vertical,curveLen,pts,total:pts.at(-1).s}
}
const H=build()
export const geo={
 flat:H.flat,vertical:H.vertical,curveLen:H.curveLen,half:H.total,
 curveFrom:H.flat,verticalFrom:H.flat+H.curveLen,verticalTo:H.flat+H.curveLen+H.vertical,
 hookLength,hookAngle,spine,
 // The twist runs through the middle of the front vertical.
 twistFrom:H.flat+H.curveLen+4,twistTo:H.flat+H.curveLen+H.vertical-5,
 // LIM stators line the flat track through the station on both sides.
 limFrom:-(H.flat-1.5),limTo:H.flat-1.5,
 // Station: the train stops centred on s = 0.
 stationHalf:CARS*pitch/2+1.6
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const pts=H.pts,ds=pts[1].s-pts[0].s
function sample(u){
 const t=Math.max(0,Math.min(pts.length-1.0001,u/ds)),i=Math.floor(t),f=t-i
 const a=pts[i],b=pts[i+1]
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+(b.a-a.a)*f}
}
export function roll(s){return s>0?twistAngle*smooth((s-geo.twistFrom)/(geo.twistTo-geo.twistFrom)):0}
// Rail centreline position, unit tangent (direction of increasing s), the
// up vector (rails to spine) and the lateral vector, as plain arrays.
export function frame(s){
 const m=s<0?-1:1,q=sample(Math.abs(s)),c=Math.cos(q.a),n=Math.sin(q.a)
 const p=[m*q.x,q.y,0]
 // Tangent along increasing s: front half (c, n), rear half (c, -n).
 const t=[c,m*n,0]
 // Up: perpendicular to the tangent in the vertical plane, towards the
 // centre of the pull-up (over the station on the spikes).
 let u=[-m*n,c,0]
 let b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]
 const r=roll(s)
 if(r){
  const cr=Math.cos(r),sr=Math.sin(r)
  const u2=u.map((v,i)=>v*cr+b[i]*sr),b2=b.map((v,i)=>b[i]*cr-u[i]*sr)
  u=u2;b=b2
 }
 return {p,t,u,b}
}
// Height of the rails and the slope (dy/ds) along the track.
export function height(s){return sample(Math.abs(s)).y}
export function slope(s){const q=sample(Math.abs(s));return (s<0?-1:1)*Math.sin(q.a)}
export function curvature(s){
 const a=Math.abs(s),h=.25
 return Math.abs(sample(a+h).a-sample(Math.max(0,a-h)).a)/(2*h)
}
// Car k (0 at the front, towards +x) centred at this track address when the
// train is centred at s.
export const carAt=(s,k)=>s+((CARS-1)/2-k)*pitch
export const ends=[-geo.half,geo.half]
