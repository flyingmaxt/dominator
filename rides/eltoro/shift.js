// An El Toro shift: the ride, its queue and the park day together.
import {ElToro} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},attendants=4,seed}={}){
 const s=new ElToro({role,faultRate,issueRate,testCycles,attendants,seed})
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 if(hour>10&&crowd>0)for(let n=0;n<1600;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 // It takes over a running ride with a train standing open at the platform; in
 // the morning AUTO START is still to be pressed.
 if(!testCycles){s.run=hour>=11;s.locked=false;for(const x of s.trains[0].seats)x.lock=false;s.trains[0].unlocked=true}
 return s
}
