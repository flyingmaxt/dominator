// Lumped temperature and pressure model. All coefficients are gameplay estimates.
// Air quantities are expressed as equivalent full tank charges, not physical volumes.
export function newAir(){
 return {ambient:22,receiver:22,tank:22,used:0,leak:0,brake:0,starts:[0,0],
  posts:[0,0,0,0],valve:0,vibration:0,exhaust:0}
}
export function airStep(s,dt){
 const a=s.pneumatics
 const clock=s.hour??13
 a.ambient=19+7*Math.sin((clock-9)*Math.PI/12)+(s.weather==='hot'?10:s.weather==='rain'||s.weather==='storm'?-6:0)
 const duty=Number(s.comps[0].run)+Number(s.comps[1].run)
 a.receiver+=(a.ambient+8*duty-a.receiver)*dt/88
 a.tank+=(a.ambient-a.tank)*dt/44
 if(a.leak)s.air=Math.max(0,s.air-dt*a.leak)
 a.brake+=((s.phase==='summit'?1:0)-a.brake)*dt*14
 a.valve+=((s.phase==='charging'||s.phase==='summit'&&s.refilledAt==null?1:0)-a.valve)*dt*21
 a.exhaust=Math.max(0,a.exhaust-dt*3)
 a.vibration=Math.abs(s.v)*.0003*Math.sin(9*s.height)+.004*(s.g-1)
 for(let i=0;i<4;i++){
  const flex=s.phase==='weighing'?Math.sin(Math.PI*Math.min(1,s.t/2.4))*(.003*Math.sin(i+s.t*16)-.000006*(s.cells[i]-500)):0
  a.posts[i]=Math.max(0,s.posts+flex)
 }
}
export function thermalFlow(s,flow){
 const a=s.pneumatics
 a.used+=flow
 a.tank+=flow*(18+.17*(a.receiver-a.tank))
 a.receiver-=flow*1.8
 s.air=Math.max(0,s.air-.057*flow*(273+a.receiver)/(273+a.tank))
}
