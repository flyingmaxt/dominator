// An Iron Menace shift: the ride, its queue and the park day together.
import {IronMenace} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=hour<10?2:0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},attendants=4,practice=null,seed}={}){
 const s=new IronMenace({role,faultRate,issueRate,testCycles,attendants,seed})
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 if(hour>10&&crowd>0)for(let n=0;n<1600;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 if(testCycles)s.opening={}
 // Practice: the crew runs the ride until a loaded train is stranded there,
 // then the player takes the post.
 if(practice){
  s.handover('staff')
  s.breakdown(practice==='lift'?(s.random()<.5?'gearbox':'guide'):'clampAir')
  for(let i=0;i<24000&&!s.activeFaults.some(f=>f.major);i++){s.tick(.05);s.events.length=0}
  s.handover(role);s.radio.length=s.feed.length=s.conduct.length=0
 }
 return s
}
