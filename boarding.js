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
  const b=s.bankSeats[i]
  if(!b.waiting)continue
  const t=(age-(s.reboarding?i*.08:s.manifest.finish[i])-b.pause)/b.speed
  if(t<=0)continue
  const short=b.miss==='bar',skip=!!b.miss
  b.reach=smooth(t/.38)*(1-smooth((t-1.45)/.45))
  b.thread=skip?0:smooth((t-1.46)/.44)*(1-smooth((t-2.73)/.46))
  const bar=smooth((t-.34)/1.08)*(short?.55:1)
  const belt=skip?0:smooth((t-1.98)/.75)
  if(bar===1&&b.bar<1)s.event('ratchet')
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
 b.bar=p.fromBar+(1-p.fromBar)*p.lower
 if(b.bar===1)b.belt=p.fromBelt+(1-p.fromBelt)*p.buckle
 if(prev!==correction(b))s.event(prev==='lower'?'ratchet':'snap')
}
export const readInputs=bank=>bank.map(b=>b.bar===1?'VERIFY':'NO VERIFY')
