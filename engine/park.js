// The shared park day: clock, arrivals, wind, thunderstorms and closing time.
// Any ride's state plugs in if it has: time, role, closed, tech, run (true
// while the ride can operate), line (a Line from line.js), history, radio,
// feed and event(name). Ride-specific steps come in through hooks:
//  open(s):        once at the start of the day, after the park fields are set,
//  step(s,other):  every update, after the park has set demand and closing.
// Times and staffing are game scenarios, not a park's actual schedule.
import {record,radio,feed} from './messages.js'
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
// until thirty minutes pass without another strike. Every ride shares it.
export function planStorm(startIn,rand=Math.random){
 const start=startIn??(300+rand()*1500),length=420+rand()*780,strikes=[]
 for(let t=start;t<start+length;t+=50+rand()*190)strikes.push(Math.round(t))
 return {strikes,clearAfter:1800}
}
export function startPark(states,hour,demand,weather,options={},hooks={}){
 const storm=weather==='storm'?options.storm||planStorm(undefined,options.random):null
 for(const s of states){
  Object.assign(s,{startHour:hour,hour,weather,demand,parkDay:true,opening:hour<10,closing:false,closeHour:options.closeHour??22,storm,weatherHold:null})
  s.line.fastShare=options.fastShare??.16
  s.line.demand=demand
  hooks.open?.(s)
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
// other is a neighbouring ride or unit whose line guests compare against,
// or {} when there is none.
export function updatePark(s,other={},hooks={}){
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
   s.leaveAt=s.time+7+(s.line.random||Math.random)()*11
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
 hooks.step?.(s,other)
}
