// The lap bar's ratchet on Jersey Devil Coaster, as samples: a pawl on a spring
// dropping from one steel tooth to the next while the bar comes down, and the
// bar coming to rest in the lap. DOM-free; sound.js plays one click for every
// tooth the bar really passes, at the seat it belongs to.
//
// None of the videos has a bar being shut within earshot (REALISM.md): in the
// off-ride one the crew only lifts them. So this is built from what such a
// ratchet does: the pawl scrapes off one tooth and strikes the next about 4 ms
// later, both ring high and short, and the car's shell answers lower.
export const clickKinds=6
const tau=2*Math.PI
// The same numbers every time, so that a click is always one of the six.
const dice=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const level=(a,to)=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));for(let i=0;i<a.length;i++)a[i]*=to/m;return a}
// modes: [hertz, seconds to die away to a third, strength]
function strike(a,sr,at,modes,rnd,power=1){
 const i0=Math.floor(at*sr)
 for(const [f,d,g] of modes){
  const w=tau*f*(1+.05*(rnd()-.5))/sr,p=rnd()*.6,k=Math.exp(-1/(d*sr));let e=g*power*(.85+.3*rnd())
  for(let i=i0;i<a.length&&e>1e-4;i++,e*=k)a[i]+=e*Math.sin(w*(i-i0)+p)
 }
 // The blow itself: under a millisecond of noise.
 for(let i=i0,e=.9*power,last=0;i<a.length&&e>1e-3;i++,e*=Math.exp(-1/(.0005*sr))){const n=rnd()*2-1;a[i]+=e*(n-last*.6);last=n}
}
const steel=[[2280,.0062,1],[3410,.0047,.85],[4870,.0034,.7],[7050,.002,.42]],shell=[[560,.011,.5],[930,.008,.42],[1420,.0055,.34]]
export function clickWave(sr,kind){
 const a=new Float32Array(Math.floor(.075*sr)),rnd=dice(97+kind*7919)
 strike(a,sr,0,steel,rnd,.22)
 strike(a,sr,.0035+.0015*rnd(),[...steel,...shell],rnd)
 // It bounces once.
 strike(a,sr,.0125+.004*rnd(),steel,rnd,.14)
 return level(a,.8)
}
// The bar at rest: padded, so more of a thud, with the play in its joints.
export function homeWave(sr){
 const a=new Float32Array(Math.floor(.24*sr)),rnd=dice(4211)
 strike(a,sr,0,[[165,.034,1],[290,.024,.75],[610,.013,.45],[1180,.008,.25]],rnd,.9)
 strike(a,sr,.021,[[1730,.006,.3],[2900,.004,.22]],rnd,.45)
 return level(a,.8)
}
