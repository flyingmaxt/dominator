// The Dominator's park day. The clock, demand, weather holds and closing time
// are shared (engine/park.js); this file adds what the towers do with them:
// the opening test run, group sizes, the last group, duties and wind faults.
import {dutyStep} from './operations.js'
import {Trace} from './trace.js'
import {record} from './console.js'
import {raise,settle} from './faults.js'
import {startPark,updatePark} from '../../engine/park.js'
export {clock,hourly,planStorm} from '../../engine/park.js'
const hooks={
 open(s){
  s.trace=new Trace()
  if(s.opening){
   s.key=s.modeKey='maint';s.group=0;s.testRequired=1
   record(s,'OPENING · ONE EMPTY TEST DUE')
  }
  if(s.demand<.65&&!s.opening)s.group=5
 },
 step(s){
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
}
export const startDay=(states,hour,demand,weather,options={})=>startPark(states,hour,demand,weather,options,hooks)
export const updateDay=(s,other)=>updatePark(s,other,hooks)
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
