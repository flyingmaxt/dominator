// What stays with Superman from day to day: how worn each train is, what is
// still wrong with the ride, and what maintenance has done. Kept apart from the
// career; no lock, train or half-done repair comes back on another shift.
// Nothing touches the page or its storage until a function is called.
import {keepOpen,openFrom} from '../../engine/repair.js'
import {kindById,pointById} from './defects.js'
import {CARS,SEATS} from './track.js'
const key='superman-service-v1'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// w: wheels, c: chassis pins and release valves, row by row; b: harnesses and
// foot flaps, seat by seat. 0 new, 1 worn out.
const sizes={w:CARS,c:CARS,b:CARS*SEATS}
export const newCare=saved=>({trains:[0,1].map(n=>Object.fromEntries(Object.entries(sizes).map(([k,l])=>[k,Array.from({length:l},(_,i)=>clamp(Number(saved?.trains?.[n]?.[k]?.[i])||0,0,1))])))})
export const newOpen=openFrom(kindById,pointById)
export const newPlant=saved=>({log:Array.isArray(saved?.log)?saved.log.filter(t=>typeof t==='string').slice(0,50):[],care:newCare(saved?.care),open:newOpen(saved?.open),revision:0})
const stamp=s=>{const m=Math.floor(((s.startHour??0)*60+s.time/60)%1440);return (s.date??'')+' '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function logService(s,text){const p=s.plant;p.log.unshift(stamp(s)+'  '+text);p.log.length=Math.min(50,p.log.length);p.revision++}
export const savedPlant=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
export function savePlant(s,force=false){
 if(!s.keepPlant||!force&&s.time-(s.savedAt??0)<60&&s.savedRevision===s.plant.revision)return
 const {log,care,revision}=s.plant,open=s.wrench&&s.faultRate?keepOpen(s):s.plant.open
 s.savedAt=s.time;s.savedRevision=revision
 try{localStorage.setItem(key,JSON.stringify({log,care,open}))}catch{s.noStorage=true}
}
