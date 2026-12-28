// Superman: the track against the measurements.
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/superman/track.js')
const {supports}=await import('./rides/superman/supports.js')

// ---- The track.
{
 const {frame,L,g,drag,slope,marks,speeds,sAt}=T;let hi=-99,lo=99,over=0
 for(let s=0;s<L;s+=.5){
  const p=frame(s).p,f=frame((s+.5)%L),q=f.p,d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
  assert(Math.abs(d-.5)<.03||s+.5>L,'no jump at '+s+': '+d)
  hi=Math.max(hi,p[1]);lo=Math.min(lo,p[1]);if(f.u[1]<-.9)over++
 }
 assert(Math.abs(L-852.2)<1,'length as surveyed '+L)
 assert(hi>36&&hi<36.8,'top of the lift '+hi);assert(lo<-1&&lo>-1.5,'the pit '+lo)
 assert(over>20,'riders are over the track in the loop and the roll')
 // The lift is dead straight, the station and the transfer track level.
 const a=frame(95).p,b=frame(139).p
 for(let s=95;s<=139;s+=2){const p=frame(s).p,k=(s-95)/44;for(const i of [0,1,2])assert(Math.abs(p[i]-a[i]-(b[i]-a[i])*k)<.09,'lift straight at '+s)}
 for(let x=-30;x<=9;x++)assert(Math.abs(frame(sAt(x)).p[1]-T.RAIL)<.09&&Math.abs(frame(sAt(x)).p[2])<.06,'level at '+x)
 // Let go at the top: the published 51 mph, and enough left for the brakes.
 let s=T.crestS-3,v=speeds.chain,top=0,t=0
 while(s<776+T.half){const m=-g*slope(s)-drag.roll-drag.air*v*v;v=Math.max(v+m*.01,s<T.chainEnd+4?speeds.chain:0);s+=v*.01;t+=.01;top=Math.max(top,v);assert(v>2&&t<90,'it keeps moving at '+s)}
 assert(top*2.23694>50&&top*2.23694<54,'top speed '+top*2.23694);assert(t>45&&t<58,'top to brakes '+t)
 assert(v<13&&v>8,'into the brakes '+v)
}
// ---- The columns stand clear of every train on the lap, on the ground.
{
 const rows=[];for(let s=0;s<T.L;s+=.4){const {p,t,u}=T.frame(s);rows.push({p,t,u,r:[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]})}
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 for(const c of supports)for(const [x,y,z,fx,fz] of c.legs){
  const fy=T.ground(fx,fz)
  for(let k=0;k<=1;k+=.02){
   const q=[x+(fx-x)*k,y+(fy-y)*k,z+(fz-z)*k]
   for(const f of rows){const d=[q[0]-f.p[0],q[1]-f.p[1],q[2]-f.p[2]];if(Math.abs(d[0])+Math.abs(d[2])>5)continue
    assert(!(Math.abs(dot(d,f.t))<.35&&Math.abs(dot(d,f.r))<1.8&&dot(d,f.u)<.15&&dot(d,f.u)>-2.7),'column at s '+c.s+' in the train\'s way')}
  }
 }
}
// ---- Blocks: once round without a hole, each long enough for a train.
{
 const B=T.blocks,len=b=>b.from<b.to?b.to-b.from:T.L-b.from+b.to
 assert(Math.abs(B.reduce((a,b)=>a+len(b),0)-T.L)<.01,'the blocks add up to the lap')
 for(const b of B){assert(len(b)>19,b.id+' holds a train');assert.equal(B.filter(c=>Math.abs(c.from-b.to)<.01).length,1,b.id+' has one next')}
 for(const [k,id] of [['sf','sf'],['station','station'],['sv','sv']]){const m=T.marks[k],b=B.find(b=>b.id===id);assert(T.between(T.wrap(m-T.half+.4),b.from,b.to)&&T.between(m+T.half-.4,b.from,b.to),'a train standing in '+k+' is all in it')}
}
// ---- The seats' swing, as measured in the off-ride video: about 88 degrees, the
// rider's back level under the track; and the maintenance points on a seat are
// where the seat's own parts are.
{
 const {pin,swing,tiltPoint}=await import('./rides/superman/seat.js'),{lap,flap}=await import('./rides/superman/defects.js')
 assert(swing>86*Math.PI/180&&swing<89*Math.PI/180,'swing '+swing*180/Math.PI)
 for(const [q,at] of [[lap,[.73,-.95]],[flap,[.85,-1.4]]])for(const [k,u] of [['sit',0],['fly',1]]){
  const [x,y]=tiltPoint(at,u*swing);assert(Math.hypot(pin.x+x-q[k][0],pin.y+y-q[k][1])<.04,'maintenance point '+k+' '+[pin.x+x,pin.y+y].map(v=>v.toFixed(2)))
 }
 // Sitting, the feet hang clear of the floor; flying, everything over the walkways.
 assert(pin.y+tiltPoint([.9,-1.82],0)[1]+T.RAIL>T.P,'feet over the floor')
}
console.log('superman: all passed')
