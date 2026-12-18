import {smooth} from './sim.js'

// Travel is normalized. The switch closes only at the final detent.
// The observer's two tug checks live separately in inspection.js.
export function newBank(){
 return Array.from({length:12},()=>({bar:0,belt:0,reach:0,thread:0,waiting:false}))
}
export function planBoarding(n,first,random=Math.random){
 const bank=newBank()
 // Keep the first shift interactive. Later groups can finish unassisted.
 const misses=first?1+Number(random()<.42):Number(random()<.8)+Number(random()<.25)
 const order=Array.from({length:n},(_,i)=>i)
 for(let k=0;k<Math.min(n,misses);k++){
  const i=order.splice(Math.floor(random()*order.length),1)[0]
  bank[i].miss=k?(bank.find(b=>b.miss)?.miss==='bar'?'belt':'bar'):random()<.4?'bar':'belt'
 }
 for(const b of bank.slice(0,n)){
  b.waiting=true
  b.pause=.19+random()*.68
  b.speed=.86+random()*.43
 }
 return bank
}
export function seatGuests(s){
 const age=s.time-s.arrival
 for(let i=0;i<s.group;i++){
  const b=s.bankSeats[s.places?.[i]??i]
  if(!b.waiting)continue
  const seatedAt=s.reboarding?i*.08:s.manifest.finish[i]
  const t=(age-Math.max(seatedAt,b.resumeAt??0)-b.pause)/b.speed
  if(t<=0)continue
  const short=b.miss==='bar',skip=!!b.miss
  b.reach=smooth(t/.38)*(1-smooth((t-1.45)/.45))
  b.thread=skip?0:smooth((t-1.46)/.44)*(1-smooth((t-2.73)/.46))
  const bar=Math.min(b.fitStop??1,smooth((t-.34)/1.08)*(short?.55:1))
  const belt=skip?0:smooth((t-1.98)/.75)
  if(Math.floor(bar*8)>Math.floor(b.bar*8))s.event('detent')
  if(belt===1&&b.belt<1)s.event('snap')
  b.bar=bar;b.belt=belt
  if(t>(skip?1.91:3.21))b.waiting=false
 }
}
export function correction(b){
 return b?.bar<1?'lower':b?.belt<1?'buckle':''
}
export function autoRepair(s){
 const p=s.crew,b=s.bankSeats[p.seat]
 if(!b||!p.repair)return
 const prev=correction(b)
 b.bar=Math.min(b.fitStop??1,p.fromBar+(1-p.fromBar)*p.lower)
 if(b.bar===1)b.belt=p.fromBelt+(1-p.fromBelt)*p.buckle
 if(prev!==correction(b))s.event(prev==='lower'?'ratchet':'snap')
}
export const readInputs=bank=>bank.map(b=>b.bar===1?'VERIFY':'NO VERIFY')

// Party members prefer adjacent seats on the same face. Keep queue order
// separate from the physical seat index throughout the entire ride.
export function allocateSeats(s,first=false){
 const bank=planBoarding(s.group,first)
 if(!s.places){
  const faces=[[0,1,2,3],[4,5],[6,7,8,9],[10,11]].map(a=>a.filter(i=>!s.shop?.blocked.includes(i)))
  s.places=[]
  for(let rank=0;rank<s.group;){
   let n=1
   while(rank+n<s.group&&s.passengers[rank+n]?.party===s.passengers[rank]?.party)n++
   const choices=faces.filter(f=>f.length>=n)
   const face=rank===0&&faces[s.preferred]?.length>=n?faces[s.preferred]:choices.length?choices[Math.floor(Math.random()*choices.length)]:faces.find(f=>f.length)
   const seats=face.splice(0,n)
   s.places.push(...seats);rank+=seats.length
  }
  if(s.swapFriends&&s.places.length>1)[s.places[0],s.places[1]]=[s.places[1],s.places[0]]
  s.ranks=Array.from({length:12},(_,i)=>s.places.indexOf(i))
 }
 s.bankSeats=newBank()
 s.places.forEach((seat,i)=>{
  const b=s.bankSeats[seat]=bank[i],rider=s.passengers[i]
  b.fit=Math.round((rider.kg-60)/8)*.012
  b.releaseDelay=Math.random()*.35
  b.checkTime=.24*Math.random()+(rider.assistance?.46:0)
  if(rider.assistance)b.pause+=.85
  b.pause+=(rider.fear||0)*.46
  if(rider.demo){b.miss='';b.pause+=.8}
  if(rider.repeat)b.speed*=.91
 })
}
