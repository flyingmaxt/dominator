import {dutyStep} from './operations.js'
import {Trace} from './trace.js'
// Shared park clock. Times and staffing are game scenarios.
import {record} from './console.js'
import {raise,settle} from './faults.js'
import {radio} from './console.js'
import {feed} from './riders.js'
import {noteConduct} from './conduct.js'
const pad=n=>String(Math.floor(n)).padStart(2,'0')
export function clock(s){
 const m=Math.floor(s.hour*60)%1440
 return pad(m/60)+':'+pad(m%60)
}
// Arrivals through the day: a slow first hour, the early-afternoon peak, a
// dinner dip and an evening bump. A game curve, not measured park data.
export function hourly(h){
 const bell=(c,w)=>Math.exp(-(((h-c)/w)**2))
 return Math.max(.35,.42+.78*bell(14.2,2.6)+.32*bell(19.3,1.4)+.12*bell(11.2,.9))
}
// A thunderstorm cell. Lightning within ten miles holds every outdoor ride
// until thirty minutes pass without another strike. Both towers share it.
export function planStorm(startIn,rand=Math.random){
 const start=startIn??(300+rand()*1500),length=420+rand()*780,strikes=[]
 for(let t=start;t<start+length;t+=50+rand()*190)strikes.push(Math.round(t))
 return {strikes,clearAfter:1800}
}
export function startDay(states,hour,demand,weather,options={}){
 const storm=weather==='storm'?options.storm||planStorm():null
 for(const s of states){
  Object.assign(s,{startHour:hour,hour,weather,demand,parkDay:true,opening:hour<10,closing:false,closeHour:options.closeHour??22,storm,weatherHold:null})
  s.line.fastShare=options.fastShare??.16
  s.trace=new Trace()
  s.line.demand=demand
  if(s.opening){
   s.key=s.modeKey='maint';s.group=0;s.testRequired=1
   record(s,'OPENING · ONE EMPTY TEST DUE')
  }
  if(demand<.65&&!s.opening)s.group=5
 }
}
function weatherStep(s){
 const storm=s.storm
 if(!storm)return
 const struck=storm.strikes.filter(t=>t<=s.time),last=struck.at(-1)
 if(last!=null&&s.time-last<storm.clearAfter){
  if(!s.weatherHold){
   s.weatherHold={since:s.time,closedBefore:s.closed}
   s.closed=true
   const msg='Lightning within 10 miles. All outdoor rides on weather hold. Unload and clear your station.'
   radio(s,'Park Ops',msg)
   if(s.role==='attendant')feed(s,'Lead · '+msg)
   record(s,'ADMISSION HELD')
  }
  s.weatherHold.until=last+storm.clearAfter
 }else if(s.weatherHold&&last!=null){
  s.closed=s.weatherHold.closedBefore
  s.weatherHold=null
  radio(s,'Park Ops','Thirty minutes since the last strike. Weather hold lifted. Resume operations when ready.')
  if(s.role==='attendant')feed(s,'Lead · Weather hold lifted. Resume loading.')
  record(s,'ADMISSION OPEN')
 }
 // The flash and thunder for the renderer and sound.
 const recent=struck.at(-1)
 if(recent!=null&&recent!==s.lastStrike){s.lastStrike=recent;s.flashAt=s.time;s.event('thunder')}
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
 weatherStep(s)
 if(h>=(s.closeHour??22)&&!s.closing){
  s.closing=true
  record(s,'LAST GROUP · QUEUE CLOSED')
 }
 const open=!s.closed&&!s.closing&&s.run
 const preference=Math.min(1.25,Math.max(.68,1+((other.line?.people.length??0)-s.line.people.length)/90))
 const load=s.demand*hourly(h%24)*(.93+.07*Math.sin(h*3))*(other.closed?1.45:preference)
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
