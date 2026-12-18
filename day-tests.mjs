// Park day: the demand curve, Fast Lane merging, a lightning hold and the
// attendant's own calls (height marker and hand signals).
let seed=7
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const dir=new URL('./',import.meta.url).href
const {Shift}=await import(dir+'rides/dominator/shift.js')
const {startDay,hourly,planStorm}=await import(dir+'rides/dominator/day.js')
const {resolveParty,heightLook}=await import(dir+'rides/dominator/passengers.js')
const {conductPoints}=await import(dir+'engine/conduct.js')
const assert=(ok,msg)=>{if(!ok){console.error('FAIL',msg);process.exit(1)}}

assert(hourly(14)>hourly(10)*2,'afternoon peak is well above opening')
assert(hourly(18)<hourly(14)&&hourly(19.3)>hourly(18),'dinner dip then evening bump')
const st=planStorm(100,()=>.5)
assert(st.strikes[0]===100&&st.strikes.every((t,i)=>!i||t>st.strikes[i-1]),'storm strikes are ordered')

for(const drop of [false,true]){
 seed=11
 const states=[new Shift(false,()=>{},'staff'),new Shift(true,()=>{},'staff')]
 states.forEach(s=>{s.faultRate=0;s.issueRate=0})
 startDay(states,13,1.2,'storm',{storm:{strikes:[900,960,1020],clearAfter:1800},fastShare:.2})
 const s=states[Number(drop)],name=drop?'Turbo Drop':'Space Shot'
 let held=false,dispatchedInHold=0,lastCycles=0,emptied=false,lifted=false,afterLift=0
 for(let t=0;t<4200;t+=.25){
  states.forEach(x=>x.tick(.25))
  if(s.weatherHold){
   if(!held)held=true
   // A cycle already launched when the strike came finishes normally.
   if(s.time>s.weatherHold.since+120&&['flight','lift'].includes(s.phase))dispatchedInHold++
   if(!s.count&&s.phase==='idle'&&s.height<.006)emptied=true
  }else if(held&&!lifted){lifted=true;lastCycles=s.cycles}
  if(lifted)afterLift=s.cycles-lastCycles
 }
 assert(held,name+' weather hold called on the first strike')
 assert(dispatchedInHold===0,name+' no dispatch during the hold')
 assert(emptied,name+' station unloaded and empty during the hold')
 assert(lifted,name+' hold lifted 30 minutes after the last strike')
 assert(afterLift>2,name+' operation resumed after the hold ('+afterLift+' cycles)')
 assert(s.line.fastServed>0,name+' Fast Lane guests merged at the gate ('+s.line.fastServed+')')
 assert(!(s.conduct||[]).length,name+' simulated crew earns no conduct entries')
 console.log(name,'storm hold, unload, resume and Fast Lane merge passed ·',s.cycles,'cycles,',s.line.fastServed,'Fast Lane')
}

// The player attendant's call at the 48 in marker.
{
 const s=new Shift(false,()=>{},'attendant')
 Object.assign(s,{parkDay:true,issueRate:1})
 const guest=(h)=>{s.line.people=[{id:1,party:9,heightIn:h},{id:2,party:9,heightIn:60},{id:3,party:10,heightIn:62}];s.encounter={p:s.line.people[0],kind:'height',group:9,answer:''};s.phase='idle'}
 guest(47);resolveParty(s,'admit')
 assert(conductPoints(s)===8,'admitting a 47 in guest is a serious write-up')
 guest(49);resolveParty(s,'refuse')
 assert(s.conduct.at(-1).code==='heightRefused'&&s.line.people.length===1,'refusing a 49 in guest sends the party away and is noted')
 guest(48);resolveParty(s,'admit')
 assert(conductPoints(s)===8,'48 in exactly meets the minimum')
 assert(heightLook(46).includes('below')&&heightLook(50).includes('above'),'marker descriptions')
 console.log('Height marker decisions passed.')
}
