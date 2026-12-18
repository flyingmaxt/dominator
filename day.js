import {dutyStep} from './operations.js'
import {Trace} from './trace.js'
// Shared park clock. Times and staffing are game scenarios.
import {record} from './console.js'
import {raise,settle} from './faults.js'
const pad=n=>String(Math.floor(n)).padStart(2,'0')
export function clock(s){
 const m=Math.floor(s.hour*60)%1440
 return pad(m/60)+':'+pad(m%60)
}
export function startDay(states,hour,demand,weather){
 for(const s of states){
  Object.assign(s,{startHour:hour,hour,weather,demand,parkDay:true,opening:hour<10,closing:false})
  s.trace=new Trace()
  s.line.demand=demand
  if(s.opening){
   s.key=s.modeKey='maint';s.group=0;s.testRequired=1
   record(s,'OPENING · ONE EMPTY TEST DUE')
  }
  if(demand<.65&&!s.opening)s.group=5
 }
}
export function updateDay(s,other){
 const h=s.hour=s.startHour+s.time/3600
 const local=h%24
 s.daylight=Math.min(1,Math.max(0,Math.min(local-5.5,20.5-local)/2))
 const gust=s.weather==='gusts'?Math.sin(s.time*.029)*7+23:0
 s.sharedWind=Math.max(0,(gust||9)+Math.sin(s.time*.37)*1.6+Math.sin(s.time*1.13)+Math.sin(s.time*2.9)*.6)
 if(s.closed||s.tech){
  // Prolonged holds disperse the queue from the back, in parties.
  s.leaveAt??=s.time+Math.min(88,(s.line.overflow.at(-1)||s.line.people.at(-1))?.patience*.55||37)
  if(s.time>=s.leaveAt){
   const line=s.line.overflow.length?s.line.overflow:s.line.people
   const party=line.at(-1)?.party
   while(line.length&&line.at(-1).party===party){line.pop();s.line.departed++}
   s.leaveAt=s.time+7+Math.random()*11
  }
 }else s.leaveAt=null
 if(h>=22&&!s.closing){
  s.closing=true
  record(s,'LAST GROUP · QUEUE CLOSED')
 }
 const open=!s.closed&&!s.closing&&s.run
 const preference=Math.min(1.25,Math.max(.68,1+((other.line?.people.length??0)-s.line.people.length)/90))
 const load=s.demand*(.86+.14*Math.sin(h*3))*(other.closed?1.45:preference)
 s.line.demand=open?load:0
 if(!s.called&&s.phase==='idle'&&s.run&&!s.count&&!s.done&&!s.closed){
  if(s.closing&&!s.line.people.length&&!s.line.overflow.length){s.closed=true;record(s,'CLOSED FOR DAY')}
  else if(s.closing)s.group=Math.min(12,s.line.people.length+s.line.overflow.length)
  else if(s.demand<.65)s.group=Math.min(s.group,4+s.cycles%4)
 }
 if(s.closing&&s.called&&!s.count&&s.phase==='idle'){
  if(!s.line.people.length&&!s.line.overflow.length){
   s.admit=false;s.closed=true
   if(s.gate||!s.magnet)s.closingCall=true
   else s.called=false
  }
  else s.group=Math.min(s.group,s.line.people.length+s.line.overflow.length)
 }
 if(s.opening&&s.run)s.opening=false
 dutyStep(s)
 if(s.weather==='gusts'&&s.windHigh>3&&!s.faults.some(f=>f.id==='wind'&&f.active))raise(s,'wind')
 if(s.windLow>20)settle(s,'wind')
}
// Stop admissions after the current group. Let guests already aboard finish.
export function toggleTower(s){
 s.closed=!s.closed
 if(s.closed&&s.called&&!s.count&&s.phase==='idle'){
  s.admit=false;s.closingCall=true
 }
 if(!s.closed)s.closing=false
 record(s,s.closed?'ADMISSION HELD':'ADMISSION OPEN')
}
export function scenario(s,id){
 if(id==='gate')s.scenario={trigger:'latched',id,info:{}}
 if(id==='prox')s.scenario={trigger:'locked',id,info:{cause:'harness',seat:3}}
 if(id==='pawl')s.scenario={trigger:'locked',id,info:{cause:'sticky',seat:6}}
 if(id==='weigh')s.scenario={trigger:'weighed',id,info:{cause:'rider',cell:2}}
 if(id==='sensor')s.scenario={trigger:'locked',id:'prox',info:{cause:'sensor',seat:1}}
}
