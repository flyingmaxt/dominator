// A Demon Drop shift: the ride, its queue and the park day together.
import {DemonDrop} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=hour<10?6:0,crowd=1,weather='fair',faultRate=0,issueRate=1,incidents=true,day={}}={}){
 const s=new DemonDrop({role,faultRate,testCycles})
 s.issueRate=issueRate;s.incidents=incidents
 s.line=makeLine()
 startDay([s],hour,crowd,weather,day)
 // Park clock, arrivals and weather run at fixed 100 ms intervals.
 s.updateDay=()=>updateDay(s)
 return s
}
