// Demon Drop's park day on the shared engine. The station closes after the
// last group once the queue is empty.
import {record} from '../../engine/messages.js'
import {startPark,updatePark} from '../../engine/park.js'
import {SEATS} from './sim.js'
export {clock} from '../../engine/park.js'
const hooks={
 step(s){
  const waiting=s.line.people.length+s.line.overflow.length+s.line.fast.length
  const atGates=(s.rows||[]).reduce((n,r)=>n+(r?r.guests.length:0),0)
  if(s.closing){
   s.group=Math.max(1,Math.min(SEATS,waiting))
   if(!waiting&&!atGates&&!s.closed&&s.cars.every(c=>!c.seats.some(x=>x.p))){
    s.lostFound.push(...s.binItems.splice(0))
    record(s,'FINAL SWEEP · '+s.recovered+' returned · '+s.lostFound.length+' for lost property')
    s.closed=true;record(s,'CLOSED FOR DAY')
   }
  }else s.group=SEATS
 }
}
export const startDay=(states,hour,demand,weather,options={})=>startPark(states,hour,demand,weather,options,hooks)
export const updateDay=s=>updatePark(s,{},hooks)
