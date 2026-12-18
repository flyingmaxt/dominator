import {intermittentOpen} from './workshop.js'
// A simulated input card sampled every four 240 Hz steps. Contacts drop on
// loss of proof. Pick-up needs consecutive good scans. The physical stops
// and raw permissives still take effect between scans.
export function newController(){
 return {tick:0,scans:0,online:true,link:true,k2:true,pickup:3,gate:0,exit:0,
  contacts:new Uint8Array(24),ratchets:new Uint8Array(12),out:0,inputs:0,
  keys:{},edges:[],starts:0,relayCount:0}
}
const contact=(last,on,max=3)=>on?Math.min(max,last+1):0
export function scan(s){
 const c=s.plc
 if(++c.tick%4)return
 c.scans++
 c.online=s.power&&s.time>=s.bootUntil
 const relay=c.online&&!s.stop&&!s.platformStop&&!s.stopPressed&&!s.faults.some(f=>f.id==='relay'&&f.active)
 c.pickup=contact(c.pickup,relay)
 if(c.k2!==(c.pickup===3)){
  c.k2=c.pickup===3;c.relayCount++;s.event(c.k2?'pickup':'dropout')
 }
 const gate=s.entrance===0&&s.magnet&&!c.magnetFault&&!s.faults.some(f=>f.id==='gate')
 c.gate=contact(c.gate,c.online&&gate)
 c.exit=contact(c.exit,c.online&&s.exitMagnet&&s.exit===0)
 let closed=0,locked=0
 for(let i=0;i<12;i++){
  const b=s.bankSeats[i],teeth=8+(i%3)
  c.ratchets[i]=Math.floor(b.bar*teeth)
  let prox=c.online&&c.ratchets[i]===teeth,pawl=c.online&&s.bar===1
  for(const f of s.faults)if(f.active&&f.seat===i){
   if(f.id==='prox')prox=false
   if(f.id==='pawl')pawl=false
  }
  if(intermittentOpen(s,i))prox=false
  c.contacts[i]=contact(c.contacts[i],prox,4)
  c.contacts[12+i]=contact(c.contacts[12+i],pawl,4)
  if(c.contacts[i]>=2+(i%3))closed|=1<<i
  if(c.contacts[12+i]>=2+((i+1)%3))locked|=1<<i
 }
 c.closed=closed;c.locked=locked
 const p=s.phase
 c.inputs=Number(c.k2)|Number(c.gate===3)<<1|Number(c.exit===3)<<2|Number(s.clearHeld)<<3|Number(s.height<.006&&!c.homeFault)<<4
 const out=c.online?Number(!s.lockSelected)|Number(p==='weighing')<<1|Number(p==='charging'||p==='summit'&&s.refilledAt==null)<<2|Number(s.ventOpen||p==='lower'||p==='vent')<<3|Number(p==='flight'&&s.t<.6||p==='lift')<<4|Number(s.comps[0].run)<<5|Number(s.comps[1].run)<<6:0
 if(out!==c.out){
  if((out^c.out)&30)s.event(out&~c.out?'pickup':'dropout')
  c.edges.unshift({at:s.time,bits:out});c.edges.length=Math.min(24,c.edges.length)
  c.out=out
 }
}
export function proof(s){
 const c=s.plc
 if(!c.k2)return 'K2 NOT READY'
 if(s.run&&(c.gate!==3||c.exit!==3))return 'GATE PROOF PENDING'
 if(c.closed!==4095||c.locked!==4095)return 'SEAT PROOF PENDING'
 return ''
}
