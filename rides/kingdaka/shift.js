// A Ka shift: the ride, its queue and the park day together.
import {KingdaKa} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},trains=4,seed}={}){
 const s=new KingdaKa({role,faultRate,issueRate,testCycles,trains,seed})
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 if(hour>10&&crowd>0)for(let n=0;n<1600;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 if(hour<11&&!testCycles){s.run=s.autoRun=false}
 return s
}
