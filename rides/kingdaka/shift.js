// A Ka shift: the ride, its queue and the park day together.
import {KingdaKa} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
import {startOpening} from './openclose.js'
import {startUpkeep} from './upkeep.js'
import {newPlant} from './service.js'
export function newShift({role='operator',hour=11,testCycles=0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},trains=4,plant=null,seed}={}){
 // both: the operator does the maintenance as well.
 const hands=role==='both';if(hands)role='operator'
 const wrench=hands||role==='maintenance'
 const s=new KingdaKa({role,faultRate,issueRate,testCycles,trains,seed})
 if(plant)s.plant=newPlant(plant)
 s.date=day.date??new Date().toLocaleDateString('sv-SE')
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 const opening=hour<(day.openHour??10)
 if(hour>10&&crowd>0&&!opening)for(let n=0;n<1600;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 // Before the park opens the ride still has to be opened: from the dark
 // cabinets up, or, for an attendant, from where maintenance and the booth
 // hand it over.
 if(opening)startOpening(s,role!=='attendant',wrench)
 else if(hour<11&&!testCycles)s.run=s.autoRun=false
 if(wrench)startUpkeep(s,hands)
 return s
}
