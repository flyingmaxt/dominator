// A Possessed shift: the ride, its queue and the park day together.
import {roster} from './staffing.js'
import {Possessed} from './sim.js'
import {makeLine} from './queue.js'
import {startDay,updateDay} from './day.js'
export function newShift({role='operator',hour=11,testCycles=hour<10?2:0,crowd=1,weather='fair',faultRate=0,day={},scenario,manualService,seed,staffing='normal'}={}){
 const s=new Possessed({role,faultRate,testCycles})
 s.roster=roster(staffing)
 s.line=makeLine()
 s.line.random=()=>s.random()
 s.seed=seed
 startDay([s],hour,crowd,weather,{...day,random:()=>s.random()})
 s.setup({scenario,manualService,seed:s.seed});s.initialSeed=seed
 // An afternoon shift inherits guests already walking from the midway.
 if(hour>10&&crowd>0)for(let n=0;n<1600;n++)s.line.update(.1,null,1)
 s.updateDay=()=>updateDay(s)
 return s
}
