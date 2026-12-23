// The course between the drop and the brake run: Immelmann, zero-g roll beside
// the lift, inclined loop next to the brake run, corkscrew and the last left
// turn. One smooth curve, DOM-free.
//
// How it was found (see REALISM.md): OpenStreetMap has the whole track in
// plan; the player's front-row video gives the height of the horizon and the
// tilt of the picture ten times a second. A single quintic spline for the
// riders' heartline and one for the roll were fitted to all of it at once,
// with the speed from the train's own energy, the published 2,169 ft along
// the rails and 152 ft drop, no sideways force to speak of and at most about
// 4 g. The fit passes the map's points within .6 m (rms) and the pictures'
// angles within a few degrees, and reaches the published 64 mph by itself.
// Heights are not published: about 115 ft for the Immelmann, 98 ft for the
// roll, 77 ft for the loop and 63 ft for the corkscrew come out of the fit.
export const heartline=1.3      // the curve runs this far above the rails
export const drag={roll:.16,air:.95e-3}   // m/s2, and per meter: 26 s round the course as in the video
// The map's plan and the fit were laid out from a mark 1.6 m ahead of where
// the train really stops (f60X7NhdKTY; track.js): x of the map's own zero.
export const mapX=1.6
const reach=.675,turn=.06376
const heart=[
 [74.7513,41.2536,0],[74.6105,39.6447,0],[74.3297,36.4347,0],[73.3699,31.683,.0393],[72.4427,25.2382,.0932],
 [74.0641,17.04,.2118],[79.0754,10.31,.436],[86.0771,5.8476,.6521],[94.0692,3.7282,.8229],[102.2861,3.959,.9701],
 [110.0962,6.6182,1.091],[116.6208,11.7426,.9986],[120.6,19.4168,.1808],[118.9865,28.0884,-1.2383],[111.9732,33.4499,-1.66],
 [103.7463,34.6747,-1.4153],[95.7116,32.0328,-1.7097],[89.0118,27.6909,-3.3832],[83.5248,21.9171,-4.9885],[78.0307,15.8757,-5.3178],
 [71.75,10.7115,-4.211],[64.5151,7.3687,-2.0479],[56.7212,6.4791,.5078],[49.0488,7.9951,3.1843],[41.9789,11.1118,5.5811],
 [35.0759,15.3712,7.0478],[29.1147,20.8593,7.5048],[23.8224,26.6095,9.4726],[16.5459,30.2508,13.0189],[9.04,26.2951,16.3636],
 [3.9411,20.7706,18.5668],[-1.4731,14.6864,19.5632],[-7.9195,9.7808,20.4516],[-15.3851,6.5669,21.0074],[-23.6499,5.5501,20.3263],
 [-31.4461,7.073,17.8891],[-37.4979,11.0057,13.7991],[-39.313,18.1947,7.5737],[-30.9752,24.7811,5.109],[-23.2783,21.083,11.5673],
 [-25.2157,14.2954,17.7771],[-30.287,9.4733,21.584],[-37.6254,5.9149,23.5681],[-45.8161,4.4455,22.6908],[-53.2708,5.5097,19.4634],
 [-59.3798,9.6915,15.4883],[-62.8114,15.2794,10.9913],[-65.176,18.9026,3.4939],[-68.2791,17.7165,-4.0125],[-70.0301,14.3359,-11.4156],
 [-72.1632,9.2947,-16.9758],[-77.9347,5.2187,-21.7754],[-85.3913,3.956,-24.9568],[-93.7555,4.3318,-24.9374],[-101.1255,5.4321,-20.8209],
 [-104.5487,7.3669,-12.7204],[-100.9411,9.302,-4.7059],[-93.159,10.0136,-1.1724],[-85.3757,10.081,-.2342],[-78.9598,9.7171,-.0568],
 [-74.2096,9.4433,-0],[-71.0792,8.9754,-0],[-69.5078,8.7406,-0]
].map(([x,y,z])=>{
 // With the station at its real height (track.js) the lift is 1.8 m shorter
 // than in the fit; the last turn reaches that much farther out to keep the
 // published length.
 const f=Math.max(0,Math.min(1,(-x-74)/14));
 // Past the brake-run end of the bay's roof it keeps an arm's reach away.
 const b=z>16?Math.max(0,1-((x+6)/20)**2):0
 return [x+mapX-reach*f*f*(3-2*f),y,z+1.35*b*b]
})
const roll=[
 0,-0,.0002,-.0036,.0552,.017,.0153,.043,.0203,-.2052,.0162,.224,.4152,1.3069,2.1131,2.3222,
 2.6552,2.717,2.6272,3.3329,2.4523,.5911,-.7221,-2.4272,-3.4097,-2.97,-2.7542,-2.6979,-2.6258,-3.0057,-3.0758,-3.3158,
 -3.1198,-2.9554,-3.6549,-3.1657,-1.2123,-.183,.8765,1.5616,.8277,.6041,.8,.6059,1.6647,2.2428,2.204,2.2058,
 2.2058
].map((r,i)=>r+turn*Math.max(0,Math.min(1,(i-22)/6)))   // the twist the bay's detour adds, taken out along it
const D=5
// A uniform quintic B-spline with clamped ends: value and first derivative.
function spline(points,dim){
 const n=points.length,K=n-D,get=dim>1?(i,k)=>points[i][k]:i=>points[i]
 const knot=i=>i<=D?0:i>=n?1:(i-D)/K
 return u=>{
  let j=Math.min(n-1,D+Math.floor(Math.max(0,Math.min(1,u))*K))
  const d=Array.from({length:D+1},(_,i)=>Array.from({length:dim},(_,k)=>get(j-D+i,k)))
  let v=null
  for(let r=1;r<=D;r++){
   if(r===D)v=d[D].map((x,k)=>(x-d[D-1][k])*D/(knot(j+1)-knot(j)))
   for(let i=D;i>=r;i--){const a=knot(j-D+i),b=knot(j+1+i-r),w=(u-a)/(b-a);for(let k=0;k<dim;k++)d[i][k]=(1-w)*d[i-1][k]+w*d[i][k]}
  }
  return {p:d[D],v}
 }
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const along=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=a=>{const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l]}
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// Tables every quarter of a meter along the rails: position, direction, the
// car's up, and the height of the riders' mass. first and last are the frames
// of the track on either side, {p, t, u}.
// firstLast: over how many of the 2400 samples each end is eased onto it.
export function layCourse(first,last,length,[n0,n1]=[200,200]){
 const H=spline(heart,3),Q=spline(roll,1),N=2400,rails=[],dirs=[],ups=[]
 let v=first.u,prev=null
 for(let i=0;i<=N;i++){
  const u=i/N,h=H(u),t=unit(h.v)
  // A frame that never twists by itself (double reflection); the roll goes on top.
  if(prev){
   const a=sub(h.p,prev.p),c=2/dot(a,a),r=along(v,a,-c*dot(a,v)),tl=along(prev.t,a,-c*dot(a,prev.t)),b=sub(t,tl),e=dot(b,b)
   v=e>1e-20?along(r,b,-2/e*dot(b,r)):r
  }
  v=unit(along(v,t,-dot(v,t)))
  const f=Q(u).p[0],w=cross(t,v),up=[0,1,2].map(k=>v[k]*Math.cos(f)+w[k]*Math.sin(f))
  prev={p:h.p,t};rails.push(along(h.p,up,-heartline));dirs.push(t);ups.push(up)
 }
 // What rounding is left at the ends is spread over the last meters.
 const e0=sub(first.p,rails[0]),e1=sub(last.p,rails[N]),ease=x=>x>=1?0:(1-x)**3*(1+3*x+6*x*x)
 for(let i=0;i<=N;i++){const a=ease(i/n0),b=ease((N-i)/n1);rails[i]=along(along(rails[i],e0,a),e1,b)}
 const s=[0];for(let i=1;i<=N;i++)s.push(s[i-1]+Math.hypot(...sub(rails[i],rails[i-1])))
 const k=length/s[N],M=Math.round(length*4),P=[],U=[],Hm=[]
 for(let i=0,j=0;i<=M;i++){
  const x=i/M*s[N];while(j<N-1&&s[j+1]<x)j++
  const w=(x-s[j])/(s[j+1]-s[j]),mix=(a)=>a[j].map((q,n)=>q+(a[j+1][n]-q)*w)
  P.push(mix(rails));U.push(mix(ups))
 }
 P[0]=first.p.slice();P[M]=last.p.slice()
 const step=length/M,T=P.map((p,i)=>i===0?first.t:i===M?last.t:unit(sub(P[i+1],P[i-1])))
 for(let i=0;i<=M;i++){U[i]=unit(along(U[i],T[i],-dot(U[i],T[i])));Hm.push(P[i][1]+U[i][1])}
 return {
  length,scale:k,step,count:M,
  frame(d){
   const x=Math.max(0,Math.min(M,d/step)),i=Math.min(M-1,Math.floor(x)),w=x-i,w2=w*w,w3=w2*w
   const a=2*w3-3*w2+1,b=(w3-2*w2+w)*step,c=3*w2-2*w3,e=(w3-w2)*step
   const p=[0,1,2].map(n=>a*P[i][n]+b*T[i][n]+c*P[i+1][n]+e*T[i+1][n]),t=unit([0,1,2].map(n=>T[i][n]*(1-w)+T[i+1][n]*w)),u=[0,1,2].map(n=>U[i][n]*(1-w)+U[i+1][n]*w)
   return {p,t,u:unit(along(u,t,-dot(u,t)))}
  },
  // How steeply the riders' mass climbs per meter of rail.
  rise(d){const x=Math.max(0,Math.min(M-1e-6,d/step-.5)),i=Math.floor(x),w=x-i,g=n=>(Hm[Math.min(M,n+1)]-Hm[Math.min(M-1,n)])/step;return g(i)*(1-w)+g(i+1)*w}
 }
}
