// Keep completed work and condition separate from career saves. No live lock,
// train, or unfinished work order is restored on a different shift.
import {newPlant,workBlock,assign} from './machinery.js'
const key='jerseydevil-service-v1'
const id=k=>document.getElementById(k)
export const savedPlant=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
export function loadPlant(s,keep){
 s.keepPlant=keep
 if(keep)try{s.plant=newPlant(JSON.parse(localStorage.getItem(key)))}catch{s.noStorage=true}
}
export function savePlant(s,force=false){
 if(!s.keepPlant||!force&&s.time-(s.savedAt??0)<60&&s.savedRevision===s.plant.revision)return
 const {units,log,revision,care}=s.plant
 // What is still wrong with the ride is so tomorrow. A shift without faults
 // leaves it as it was.
 const open=s.wrench&&s.faultRate?s.defects.filter(d=>!d.done&&d.kind.w>0).map(d=>({id:d.id,p:d.p,item:d.item,level:+d.level.toFixed(2)})):s.plant.open
 s.savedAt=s.time;s.savedRevision=revision
 // A reload cancels unfinished work. Never credit it as completed.
 const pending=s.plant.job
 const savedLog=pending?[pending.unit.name+' · shift ended before completion',...log].slice(0,50):log
 try{localStorage.setItem(key,JSON.stringify({units,log:savedLog,care,open}))}catch{s.noStorage=true}
}
export function service(s){
 const p=s.plant,job=p.job,why=s.role!=='operator'?s.role==='maintenance'?'What you repair yourself is in the history below':'Only the booth operator assigns work':workBlock(s)
 const node=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n}
 id('workState').textContent=job?job.unit.name+' · '+(job.replace?'Replacement':'Inspection')+' · '+Math.ceil(job.left)+' s left. Resume to continue.':why||'Equipment isolated. Select a work order.'
 id('parts').replaceChildren()
 for(const u of Object.values(p.units)){
  const row=document.createElement('tr'),wear=node('td',' '+(100*u.wear).toFixed(2)+'%'),meter=document.createElement('meter')
  meter.max=1;meter.low=.4;meter.high=.8;meter.optimum=0;meter.value=u.wear;wear.prepend(meter)
  const actions=document.createElement('td')
  for(const replace of [false,true]){
   const btn=node('button',replace?'Replace · 3 min':'Inspect · 45 s')
   btn.disabled=!!why
   btn.onclick=()=>{if(assign(s,u.id,replace)){savePlant(s);id('work').close()}}
   actions.append(btn)
  }
  const name=node('td',u.name),usage=u.since<1?Math.floor(u.since*60)+' min':u.since.toFixed(1)+' h'
  name.append(node('small',u.checked?usage+' since '+u.checked:usage+' · no inspection'))
  if(u.wear>=.8)name.append(node('strong','Replacement advised'))
  row.append(name,wear,node('td',u.repairs),actions);id('parts').append(row)
 }
 id('workLog').replaceChildren(...(p.log.length?p.log:['No service calls yet.']).map(t=>node('div',t)))
 id('workSave').textContent=s.noStorage?'Browser storage unavailable.':s.keepPlant?'Wear and completed work carry over on this device.':'Temporary shift. This record will not carry over.'
 id('work').showModal();id('work').scrollTop=0
}
