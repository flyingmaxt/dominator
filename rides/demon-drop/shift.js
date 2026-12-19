// A Demon Drop shift: the ride, its queue and the park day together.
import {DemonDrop} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=hour<10?6:0,crowd=1,weather='fair',faultRate=0,issueRate=1,day={}}={}){
 const s=new DemonDrop({role,faultRate,testCycles})
 s.issueRate=issueRate
 s.line=makeLine()
 startDay([s],hour,crowd,weather,day)
 const tick=s.tick.bind(s)
 // The park updates once per sim step batch.
 s.tick=dt=>{updateDay(s);tick(dt)}
 return s
}
