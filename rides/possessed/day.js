// Possessed's park day on the shared engine. The station closes after the
// last group once the queue and the row lanes are empty.
import {record} from '../../engine/messages.js'
import {startPark,updatePark} from '../../engine/park.js'
export {clock} from '../../engine/park.js'
const hooks={
 step(s){
  if(!s.closing)return
  const waiting=s.line.people.length+s.line.overflow.length+s.line.fast.length+s.lanes.reduce((n,l)=>n+l.length,0)+s.walkers.length
  if(!waiting&&!s.closed&&s.home&&!s.all.some(x=>x.p)){
   s.lostFound.push(...s.binItems.splice(0))
   s.closed=true;record(s,'CLOSED FOR DAY')
  }
 }
}
export const startDay=(states,hour,demand,weather,options={})=>startPark(states,hour,demand,weather,options,hooks)
export const updateDay=s=>updatePark(s,{},hooks)
