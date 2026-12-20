// Possessed: an Intamin Impulse coaster (model Twist & Spike, 56 m), a
// suspended U shuttle. Published figures (RCDB, Coasterpedia): 629.9 ft
// (192.0 m) of track, 185 ft (56.4 m) high, 70 mph, 90° vertical, a twisted
// vertical spike and a straight vertical spike, one train of seven cars.
// The shape of the two pull-ups (how the curvature builds from the flat
// track into each vertical) comes from an Intamin Impulse modelled in
// NoLimits 2 by JAKool1 ("Intamin Impulse", credit asked for in the
// package): 200.3 m of track, 59.9 m high, read from its spline and scaled
// by 0.958, which lands it on Possessed's published length and height. The
// twist angle and where it sits (above the tower, as the off-ride video
// shows), the station height and the scroll at the twisted top are a
// reconstruction from POV and off-ride video frames; see REALISM.md.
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
const spine=1.25                // rails to the top of the truss
export const twistAngle=pi/2    // front spike: a quarter turn about the rails
// In the side view at 10 s (mKlszrH1-AQ) the hinge spacing across
// the joint at rows 12/13 matches that within rows 13/14. Estimated
// scale from the seat depth and spine height, in metres. Checked against
// the seated rider in row 14 at 12.5 s (head, shoes, seated height): the
// rows are about 1.35 to 1.5 m apart, so 1.52 m is not too close.
export const rowPitch=1.52
export const pitch=2*rowPitch
export const rowOffset=r=>(r&1?-.5:.5)*rowPitch
export const CARS=7,ROWS=2,ACROSS=2,SEATS=CARS*ROWS*ACROSS
export const scale=.958         // the NoLimits model to Possessed

// Curvature (radians turned per metre of the model) every metre of each
// pull-up, from the end of the flat to the start of the vertical, smoothed
// over three samples. Both turn a right angle; the small residue left by
// sampling is spread over the table.
const pullups={
 front:[0.0067,0.0121,0.016,0.0195,0.0235,0.0276,0.0312,0.0336,0.0343,0.0343,0.0352,0.0368,0.0385,0.0392,0.0392,0.0399,0.0412,0.042,0.0423,0.0431,0.044,0.0444,0.0446,0.045,0.0456,0.0457,0.0456,0.0462,0.0463,0.0463,0.0465,0.0462,0.0468,0.0472,0.0448,0.0435,0.0437,0.0391,0.0311,0.0243,0.0195,0.0162,0.0139,0.0098,0.0037],
 rear:[0.0045,0.01,0.0139,0.0166,0.0203,0.0249,0.0301,0.0344,0.0361,0.0365,0.0382,0.0402,0.0408,0.0401,0.0395,0.0392,0.039,0.0395,0.0411,0.0424,0.0425,0.0423,0.0426,0.0432,0.0433,0.0428,0.0421,0.0421,0.0428,0.0435,0.0444,0.0462,0.0481,0.0484,0.0496,0.054,0.0533,0.045,0.0365,0.0305,0.0267,0.0204,0.0095]
}
// Segments [length, curvature at start, curvature at end], curvature linear
// along each; a pull-up as one segment per sample of the table.
function pullup(table){
 const node=table.map((k,i)=>i?(table[i-1]+k)/2:0).concat(0)
 // Trapezoids under the node curvatures, normalised to a right angle.
 let sum=0;for(let i=0;i<table.length;i++)sum+=(node[i]+node[i+1])/2
 const n=pi/2/sum
 return table.map((k,i)=>[scale,node[i]*n/scale,node[i+1]*n/scale])
}
function integrate(segs,step=.01){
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
// The same points every .01 m of s, so a lookup is a division.
function even(pts,ds=.01){
 const out=[],end=pts.at(-1).s
 let j=0
 for(let s=0;s<end+ds/2;s+=ds){
  const u=Math.min(s,end)
  while(j<pts.length-2&&pts[j+1].s<u)j++
  const a=pts[j],b=pts[j+1],f=(u-a.s)/(b.s-a.s)
  out.push({s:u,x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+(b.a-a.a)*f})
 }
 return out
}
export const railTop=HEIGHT-.6 // rail head at the top of each vertical
// One half of the track from the station centre outwards: flat, the
// pull-up, the vertical to the top. Both halves are half the track long and
// top out at the same height, so the flat on each side takes up the rest.
function half(table){
 const curve=pullup(table)
 const bend=integrate(curve),curveLen=bend.at(-1).s,rise=bend.at(-1).y-railY,run=bend.at(-1).x
 const vertical=railTop-railY-rise
 const flat=LENGTH/2-curveLen-vertical
 const pts=even(integrate([[flat,0,0],...curve,[vertical,0,0]]))
 return {flat,curveLen,vertical,run,rise,pts,
  curveFrom:flat,verticalFrom:flat+curveLen,verticalTo:flat+curveLen+vertical,end:pts.at(-1).s}
}
const F=half(pullups.front),Rr=half(pullups.rear)
const strip=h=>({flat:h.flat,curveLen:h.curveLen,vertical:h.vertical,run:h.run,rise:h.rise,curveFrom:h.curveFrom,verticalFrom:h.verticalFrom,verticalTo:h.verticalTo,end:h.end})
export const geo={
 front:strip(F),rear:strip(Rr),half:LENGTH/2,spine,
 // The shorter flat (the station is centred on the track's length).
 flat:Math.min(F.flat,Rr.flat),
 // The twist starts above the tower at the front spike (about 33 m up) and
 // is done 3 m below the top.
 twistFrom:F.verticalFrom+(33.5-(railY+F.rise)),twistTo:F.verticalTo-3,
 // Front POV 27.55–27.62 s: the paired plates give way to open
 // bracing before the rear threshold. At 18.2 s the front bank ends
 // beside the last straight portal. Endpoints estimated from those cues.
 limFrom:-CARS*pitch/2,limTo:F.flat-1.5,
 // Station: the train stops centred on s = 0.
 stationHalf:CARS*pitch/2+.46
}
// Where each pull-up starts, as an address on its own side (positive).
geo.curveFrom=geo.flat
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function sample(u,side){
 const pts=side.pts,ds=pts[1].s-pts[0].s
 const t=Math.max(0,Math.min(pts.length-1.0001,u/ds)),i=Math.floor(t),f=t-i
 const a=pts[i],b=pts[i+1]
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,a:a.a+(b.a-a.a)*f}
}
const sideOf=s=>s<0?Rr:F
export function roll(s){return s>0?twistAngle*smooth((s-geo.twistFrom)/(geo.twistTo-geo.twistFrom)):0}
// Rail centreline position, unit tangent (direction of increasing s), the
// up vector (rails to spine) and the lateral vector, as plain arrays.
export function frame(s){
 const m=s<0?-1:1,q=sample(Math.abs(s),sideOf(s)),c=Math.cos(q.a),n=Math.sin(q.a)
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
export function height(s){return sample(Math.abs(s),sideOf(s)).y}
export function slope(s){const q=sample(Math.abs(s),sideOf(s));return (s<0?-1:1)*Math.sin(q.a)}
export function curvature(s){
 const a=Math.abs(s),h=.25
 const d=sideOf(s)
 return Math.abs(sample(a+h,d).a-sample(Math.max(0,a-h),d).a)/(2*h)
}
// Car k (0 at the front, towards +x) centred at this track address when the
// train is centred at s.
export const carAt=(s,k)=>s+((CARS-1)/2-k)*pitch
export const ends=[-Rr.end,F.end]
