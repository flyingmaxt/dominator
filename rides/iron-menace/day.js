// Iron Menace's park day on the shared engine. The station closes once the
// queue, the corrals and the platform are empty and the last riders are off.
import {record} from '../../engine/messages.js'
import {startPark,updatePark} from '../../engine/park.js'
export {clock} from '../../engine/park.js'
const hooks={
 step(s){
  // Nobody is let in before the ride is open.
  if(!s.opened)s.line.demand=0
  if(!s.closing||s.closed)return
  const waiting=s.line.people.length+s.line.overflow.length+s.line.fast.length+s.lanes.reduce((n,l)=>n+l.length,0)+s.walkers.length
  if(!waiting&&s.stationTrain&&!s.trains.some(t=>t.seats.some(x=>x.p))){
   s.lostFound.push(...s.binItems.splice(0))
   s.closed=true;record(s,'CLOSED FOR DAY')
  }
 }
}
export const startDay=(states,hour,demand,weather,options={})=>startPark(states,hour,demand,weather,options,hooks)
export const updateDay=s=>updatePark(s,{},hooks)
