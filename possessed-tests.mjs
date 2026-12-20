// Possessed: track geometry from the published figures, the launch program
// against the POV timing, and the station operations.
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/possessed/track.js')
const L=await import('./rides/possessed/launch.js')
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e

// Track: 629.9 ft long, 185 ft high, both spikes vertical, the front spike
// twisted, the rear straight.
{
 const {geo,frame,height,slope,LENGTH,HEIGHT}=T
 assert(near(2*geo.half,629.9*.3048,.01),'629.9 ft of track')
 let top=0;for(let s=0;s<=geo.half;s+=.05)top=Math.max(top,height(s))
 assert(top<HEIGHT&&top>HEIGHT-1,'rails top out just under 185 ft')
 assert(near(height(geo.half),height(-geo.half),1e-9),'both spikes the same height')
 for(const s of [geo.verticalFrom+.5,(geo.verticalFrom+geo.verticalTo)/2,geo.verticalTo-.5])assert(near(slope(s),1,1e-3)&&near(slope(-s),-1,1e-3),'vertical at '+s)
 // Unit, orthogonal frames everywhere.
 for(let s=-geo.half;s<=geo.half;s+=1.7){
  const {t,u,b}=frame(s),dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
  assert(near(dot(t,t),1,1e-6)&&near(dot(u,u),1,1e-6)&&near(dot(b,b),1,1e-6)&&near(dot(t,u),0,1e-6)&&near(dot(t,b),0,1e-6)&&near(dot(u,b),0,1e-6),'frame at '+s)
 }
 // Tangent matches the path.
 for(const s of [-80,-40,-5,5,40,80]){const a=frame(s-.01).p,c=frame(s+.01).p,t=frame(s).t;assert(t.every((v,i)=>near(v,(c[i]-a[i])/.02,1e-3)),'tangent at '+s)}
 // The station is flat and level, the rails over the cars.
 assert(near(height(0),T.railY)&&near(height(geo.stationHalf),T.railY)&&frame(0).u[1]===1)
 // Twisted front spike: the rails roll a quarter turn on the way up; the
 // rear spike never rolls.
 assert(near(T.roll(geo.verticalTo),T.twistAngle)&&T.roll(-geo.verticalTo)===0&&T.roll(0)===0)
 assert(frame(-geo.verticalTo).u[2]===0&&Math.abs(frame(geo.verticalTo).u[2])>.99)
 assert(geo.limFrom<-geo.stationHalf&&geo.limTo>geo.stationHalf,'stators run through the station')
}

// The launch program against the front-seat POV: the first climb tops out
// about 6.8 s after the train moves, then a turn every 9 s; five passes,
// five crossings of the station after leaving it; never off the end.
{
 for(const riders of [28,14,0]){
  const r=new L.Launch(riders);r.start()
  let crossings=0,last=r.s,maxLead=0
  while(!r.done&&r.t<120){
   r.update(1/60)
   if(last<0!==r.s<0&&Math.abs(r.s)>0)crossings++
   last=r.s
   maxLead=Math.max(maxLead,Math.abs(r.s)+(T.CARS-1)/2*T.pitch)
  }
  assert(r.done,'train home with '+riders+' riders')
  assert(Math.abs(r.s)<.4&&r.v===0,'stopped on the mark')
  const a=r.apexes
  assert.equal(a.length,6,'five launch passes and the return')
  assert(a[0].s>0&&a[1].s<0&&a[2].s>0&&a[3].s<0&&a[4].s>0,'twisted spike first, then alternate')
  assert(Math.abs(a[0].t-6.75)<.8,'first climb tops out at '+a[0].t.toFixed(2))
  for(let i=1;i<5;i++){const d=a[i].t-a[i-1].t;assert(d>8.3&&d<9.5,'pass '+i+' takes '+d.toFixed(2))}
  for(let i=1;i<5;i++)assert(a[i].top>a[i-1].top-1e-9||i===3,'climbs build')
  assert(maxLead<T.geo.half-1.5,'lead car stays on the track ('+maxLead.toFixed(1)+')')
  assert(r.maxSpeed*2.237>64&&r.maxSpeed*2.237<70.5,'top speed '+(r.maxSpeed*2.237).toFixed(1)+' mph')
  assert(crossings>=5,'crosses the station at least five times')
  assert(r.stopAt>50&&r.stopAt<75,'ride time '+r.stopAt.toFixed(1))
 }
 // E-stop mid-cycle: the stators drop out and the spring brakes in the
 // station catch the train as it swings back through.
 const r=new L.Launch(28);r.start()
 while(r.t<20)r.update(1/60)
 r.estop=true
 while(r.t<200&&!(r.v===0&&r.inStation))r.update(1/60)
 assert(r.v===0&&r.inStation,'stopped in the station after an E-stop')
}
console.log('possessed tests passed')
