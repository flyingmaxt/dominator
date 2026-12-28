// A Superman shift: the ride, its queue and the park day together.
import {Superman} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
import {startOpening} from './openclose.js'
import {startUpkeep} from './upkeep.js'
import {newPlant} from './service.js'
export function newShift({role='operator',hour=11,testCycles=0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},attendants=2,trains=2,practice=null,plant=null,seed}={}){
 // both: the operator does the maintenance as well.
 const hands=role==='both';if(hands)role='operator'
 const wrench=hands||role==='maintenance'
 const s=new Superman({role,faultRate,issueRate,testCycles,attendants,trains,seed})
 if(plant)s.plant=newPlant(plant)
 s.date=day.date??new Date().toLocaleDateString('sv-SE')
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 const opening=hour<(day.openHour??10)&&!practice
 if(hour>10&&crowd>0&&!opening)for(let n=0;n<2500;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 s.opening=null
 // Before the park opens the ride still has to be opened: from the dark
 // cabinets up, or, for an attendant, from where maintenance and the booth
 // hand it over.
 if(opening)startOpening(s,role!=='attendant',wrench)
 // Any other shift takes over a train standing open at the platform.
 else if(!practice&&!testCycles){s.locked=false;const t=s.trains[0];for(const x of t.seats)Object.assign(x,{h:0,cmd:0,pin:0,lock:false,flapOpen:true,flapTo:0,flap:0,sensed:false,flapIn:false});t.unlocked=t.flapsOut=true}
 // Practice: the crew runs the ride until a loaded train is stranded there,
 // then the player takes the post.
 if(practice){
  s.handover('staff')
  s.breakdown(practice==='lift'?(s.random()<.5?'gearbox':'guide'):'clampAir')
  for(let i=0;i<24000&&!s.activeFaults.some(f=>f.major);i++){s.tick(.05);s.events.length=0}
  s.handover(role);s.radio.length=s.feed.length=s.conduct.length=0
 }
 if(wrench)startUpkeep(s,hands)
 return s
}
