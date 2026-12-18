import {feed,seen} from './riders.js'
import {journal,benchReady,work,jobs} from './workshop.js'
import {raise} from './faults.js'

export function startPost(s,job,incident){
 s.duty={stage:'open',checks:0,report:null,lights:false,walk:false,shop:false}
 if(job==='maintenance'){
  s.key=s.modeKey='maint';s.group=0;s.opening=false
  const id=jobs[incident]?incident:'intermittent'
  raise(s,id);work(s,'take')
 }else if(s.opening&&s.role==='operator'){
  s.duty.stage='opening';s.lights=false;s.setKey('off')
  journal(s,'Morning crew signed in')
 }
}
export function rounds(s,k,value){
 const r=s.duty
 if(!r||s.role!=='operator')return false
 const fail=msg=>{r.note=msg;return false}
 r.note=''
 if(k==='clearSeat'){
  if(!benchReady(s))return fail('Seat assignment changes require an empty station in MAINT.')
  const a=s.shop.blocked,i=Number(value)
  if(!Number.isInteger(i)||i<0||i>=12)return false
  if(a.includes(i))a.splice(a.indexOf(i),1)
  else if(a.length<4)a.push(i)
  else return fail('Four seats already reserved.')
  journal(s,'Seat '+(i+1)+(a.includes(i)?' reserved empty':' released for assignment'))
  return true
 }
 if(k==='last'&&r.stage==='open'&&s.run&&!s.opening&&!s.shop.job){
  s.closing=true
  s.closed=s.closed&&!s.line.people.length&&!s.line.overflow.length
  r.stage='drain';journal(s,'Last group announced');return true
 }
 if(r.stage==='opening'){
  if(!s.lights||!benchReady(s))return fail('Turn on work lights and control power. Wait for the station to return to MAINT.')
  if(k==='seat'){
   const i=Number(value),b=s.bankSeats[i]
   if(!b||b.bar||b.belt||s.plc.badBelt&&i===3)return fail('Seat check failed. Review the maintenance record.')
   r.checks|=1<<i;s.event('snap')
  }else if(k==='walk'){
   if(!s.magnet||!s.exitMagnet||s.plc.magnetFault)return fail('Gate proof missing.')
   r.walk=true;journal(s,'Gate and platform inspection complete')
  }else if(k==='handoff'){
   if(r.checks!==4095||!r.walk||!r.lamps||s.faults.length)return fail('Finish the station inspection and lamp check first.')
   r.shop=true;journal(s,'Morning inspection signed · empty test requested')
  }else return false
  return true
 }
 if(r.stage==='close'){
  if(s.count||s.bar||s.tank||s.phase!=='idle'||s.height>.006||s.shop.job||s.tech||s.testRequired)return fail('Wait for the empty car at home.')
  if(k==='sweep'){r.sweep=true;s.binItems=[];s.lostItems=0;journal(s,'Belongings collected and station swept')}
  else if(k==='file'){
   if(!r.sweep||s.power||s.lights)return fail('Finish the sweep, then switch power and work lights off.')
   r.stage='filed';r.report={cycles:s.cycles,riders:s.riders,tests:s.testCycles,held:Math.round(s.stats.downtime),alarms:s.history.filter(e=>e.alarm).length,removed:s.riderStats.removed}
   journal(s,'Night report filed · tower secured')
  }else return false
  return true
 }
 return false
}
export function dutyStep(s){
 const r=s.duty
 if(!r)return
 if(r.stage==='opening'&&s.run&&r.shop&&!s.testRequired){
  r.stage='open';journal(s,'Test passed · admissions open')
 }
 if((r.stage==='open'||r.stage==='drain')&&s.closing&&s.run){
  r.stage='drain'
  if(s.closed&&!s.count&&!s.bar&&s.phase==='idle'&&!s.gate&&s.magnet&&!s.exit&&s.exitMagnet){
   r.stage='close';journal(s,'Last group clear · closing walk due')
  }
 }
}
export function acknowledge(s){
 if(s.role!=='operator'||!s.handSignal||!seen(s,s.handSignal)||s.confirmedAt===s.shownAt)return false
 s.confirmedAt=s.shownAt;s.nodAt=s.time
 feed(s,'Booth acknowledges the '+s.handSignal.toUpperCase()+' signal.')
 return true
}
export function announce(s,kind){
 s.pa={kind,at:s.time}
 if(kind==='items'){
  for(const issue of s.issues)if(issue.kind==='item'&&issue.stage==='pending'&&!issue.refuse){
   delete issue.p.item;s.binItems.push(issue.item);issue.stage='done';s.riderStats.items++
   feed(s,'Seat '+(issue.seat+1)+' hands an item to the attendant.',{seat:issue.seat})
  }
 }
 if(kind==='wait'&&s.leaveAt)s.leaveAt=Math.max(s.leaveAt,s.time+32)
 if(kind==='exit'&&s.done)s.collectAt=s.time
}
