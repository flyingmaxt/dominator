// A Jersey Devil Coaster shift: the ride, its queue and the park day together.
import {JerseyDevil} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
import {startOpening} from './openclose.js'
import {profile} from '../../engine/guests.js'
import {CARS} from './track.js'
import {newPlant} from './machinery.js'
import {startUpkeep} from './upkeep.js'
export function newShift({role='operator',hour=11,testCycles=0,crowd=1,weather='fair',faultRate=0,issueRate=0,day={},attendants=4,post,seed,practice=null,trains=4,plant=null}={}){
 // both: the operator does the maintenance as well.
 const hands=role==='both';if(hands)role='operator'
 const workshop=practice==='service'
 if(workshop){hour=10.5;crowd=0;faultRate=issueRate=0;weather='fair';practice=null}
 const s=new JerseyDevil({role,faultRate,issueRate,testCycles,attendants,post,seed,running:trains})
 s.servicePractice=workshop
 if(plant)s.plant=newPlant(plant)
 const own=()=>{if(hands||role==='maintenance')startUpkeep(s,hands);return s}
 s.date=day.date??new Date().toLocaleDateString('sv-SE')
 s.line=makeLine()
 s.line.random=()=>s.random()
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 // An afternoon shift inherits guests already walking from the midway.
 const opening=hour<(day.openHour??10)&&!practice
 if(hour>10&&crowd>0&&!opening)for(let n=0;n<1900;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 // Before the park opens the ride still has to be opened: from the dark
 // cabinets up, or, for an attendant, from where maintenance and the booth hand
 // it over.
 if(opening){startOpening(s,role!=='attendant');return own()}
 // It takes over a running ride whose station the last shift has just stopped,
 // with riders on every train; in the morning the trains stand empty, and
 // RIDE START and LIFT START are still to be pressed too.
 if(!testCycles&&hour>=11){
  s.run=s.liftOn=true
  if(crowd>0)for(const t of s.trains)if(!t.stored)for(let k=0;k<CARS;k++){
   const id=s.line.nextId++,p={id,party:++s.line.party,joined:0,...profile(id,s.line.party),v:0,d:0,sitT:9,state:t.id?'riding':'seated',rode:t.id>0}
   s.prepareGuest(p,true)
   const x=t.seats[k];x.p=p;x.h=Math.max(.87,Math.floor(p.stop/.03)*.03);if(t.id)x.cycled=true
  }
 }
 // Practice: riders will have to be walked off a train before long.
 if(practice){
  s.due=practice
  if(practice==='motor'&&s.run){const t=s.trains[0];Object.assign(t,{s:44,phase:'lift',v:2,dispatchedAt:0});for(const x of t.seats)if(x.p)Object.assign(x.p,{state:'riding',rode:true})}
 }
 return own()
}
