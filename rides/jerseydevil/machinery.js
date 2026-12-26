// Simulation estimates. Normalize the existing video fit to a 12-car train
// with 70 kg per seat. A car's tare includes its share of the running gear.
import {CARS,carOffset,rise,g,frame,drag,speeds} from './track.js'
import {newCare,newOpen} from './upkeep.js'
const tare=340,reference=(tare+70)*CARS
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const follow=(x,y,dt,tau)=>x+(y-x)*(1-Math.exp(-dt/tau))
export function coast(s,t){
 let mass=0,grade=0
 for(let k=0;k<CARS;k++){
  const m=tare+(t.seats[k].p?.kg??0)
  mass+=m;grade+=m*rise(t.s+carOffset(k))
 }
 t.mass=mass
 const [x,,z]=frame(t.s).t
 // Wind reading is in mph. A sheltered site and a fixed crosswind direction.
 const wind=(s.sharedWind??0)*.44704*.26*(.6*x+.8*z)
 const relative=t.v+wind
 const cold=clamp((34-t.wheelC)/22,-.3,1)
 // Bad bearings and flat spots hold a train back (upkeep.js).
 const roll=drag.roll*(1+.55*cold+(s.weatherHold?.4:0)+1.5*(s.wheelDrag?.(t)??0))
 return -g*grade/mass-roll-drag.air*reference/mass*relative*Math.abs(relative)
}
// A metered application during normal trims. Emergency and occupied-block
// stops retain their own stopping envelopes.
export function trim(s,t,target,limit,dt){
 const pressure=clamp(s.airBase/104,.82,1.04)
 const fraction=clamp((t.v-target)/1.6,.2,1)
 t.application=follow(t.application,fraction,dt,.13)
 t.v=Math.max(target,t.v-dt*limit*t.application*pressure*clamp(reference/t.mass,.86,1.12))
 t.braking=true
}
export const parts=[
 ['drive','Lift motor','driveTemp',260],['chain','Chain take-up','chain',350],
 ['air','Air compressor','air',220],['brake','Brake valves','blockBrake',300],
 ['tire','Station tires','tire',170],['contact','Release contacts','contact',180],
 ['prox','Restraint switches','prox',180],['block','Track switches','block',320],
 ['table','Table lock','table',80]
]
export function newPlant(saved){
 const units={}
 for(const [id,name,fault,hours] of parts){
  const p=saved?.units?.[id]
  const checked=typeof p?.checked==='string'?p.checked.slice(0,16):null
  units[id]={id,name,fault,hours,checked,since:clamp(Number(p?.since)||0,0,1e6),wear:clamp(Number(p?.wear)||0,0,1),repairs:clamp(Number(p?.repairs)||0,0,1000)}
 }
 return {units,log:Array.isArray(saved?.log)?saved.log.filter(x=>typeof x==='string').slice(0,50):[],care:newCare(saved?.care),open:newOpen(saved?.open),current:0,motorC:22,job:null,revision:0}
}
function stamp(s){
 const m=Math.floor(((s.startHour??0)*60+s.time/60)%1440)
 return s.date+' '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
export function logService(s,text){
 const p=s.plant
 p.log.unshift(stamp(s)+'  '+text)
 p.log.length=Math.min(50,p.log.length);p.revision++
}
export function repair(s,f){
 const part=Object.values(s.plant.units).find(q=>q.fault===f.id||q.id===f.id)
 if(part){part.repairs++;part.wear*=.88}
 logService(s,f.text+' · cleared after '+Math.ceil(s.time-(f.callAt??s.time))+' s')
}
export function workBlock(s,ongoing=false){
 if(!ongoing&&s.plant.job)return 'Crew already assigned'
 if(s.run||s.stationOn||s.liftOn||s.trains.some(t=>Math.abs(t.v)>.01))return 'Stop all drives first'
 if(s.trains.some(t=>t.seats.some(x=>x.p)))return 'Riders still aboard'
 if(s.desk.prosafe||s.keyAway||!s.lockedOut())return 'Simulation requires PROSAFE off and panel locked out'
 if(s.activeFaults.length||s.evac||s.brakeTest||s.table.v)return 'Finish the current recovery or test'
 return null
}
export function assign(s,id,replace){
 const unit=s.plant.units[id]
 if(!Object.hasOwn(s.plant.units,id)||workBlock(s))return false
 const seconds=replace?180:45
 s.plant.job={unit,replace,seconds,left:seconds}
 s.visit={here:true}
 logService(s,unit.name+' · '+(replace?'replacement':'inspection')+' assigned')
 return true
}
export function plantStep(s,dt){
 const p=s.plant,ambient=15+10*Math.max(0,Math.sin(((s.hour??12)-7)*Math.PI/15))-(s.weatherHold?4:0)
 const lift=s.trains.find(t=>t.phase==='lift')
 const load=lift?lift.seats.reduce((n,x)=>n+tare+(x.p?.kg??0),0)/reference:0
 const rpm=Math.min(1,s.chainV/speeds.lift)
 p.current=follow(p.current,s.chainV>0?8+rpm*(7+load*83):0,dt,.4)
 p.motorC=follow(p.motorC,ambient+61*(p.current/100)**2+(s.fault('driveTemp')?94:0),dt,320)
 let tires=false,braking=false
 for(const t of s.trains){
  t.wheelC=follow(t.wheelC??ambient,ambient+Math.min(39,t.v*2.4),dt,185)
  if(!t.braking)t.application=0
  if(t.braking)braking=true
  if(['launch','station','pre'].includes(t.phase)&&t.v>.01)tires=true
 }
 const duty={drive:p.current/100,chain:rpm,air:+s.pumping,brake:+braking,tire:+tires,contact:+s.contactsLive,prox:+tires,block:+s.run,table:+!!s.table.v}
 for(const u of Object.values(p.units)){
  if(p.job?.unit===u)continue
  const run=dt*duty[u.id]/3600
  u.since+=run
  u.wear=Math.min(1,u.wear+run/u.hours)
 }
 const j=p.job
 if(!j)return
 if(workBlock(s,true)){
  logService(s,j.unit.name+' · service interrupted');p.job=null;s.visit=null;return
 }
 j.left-=dt
 if(j.left<=0){
  j.unit.checked=stamp(s);j.unit.since=0
  s.servicePractice=false
  if(j.replace){j.unit.wear=0;j.unit.repairs=0}
  logService(s,j.unit.name+(j.replace?' · replaced':' · inspection, '+(j.unit.wear*100).toFixed(2)+'% wear'+(j.unit.wear>=.8?' · replacement advised':j.unit.wear>=.4?' · monitor':' · satisfactory')))
  p.job=null;s.visit=null;s.record('SERVICE COMPLETE · '+j.unit.name.toUpperCase())
 }
}
