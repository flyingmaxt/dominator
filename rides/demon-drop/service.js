// Fictional service game. The observed symptom and the component are kept
// separate so a wrong choice costs diagnostic time without clearing a fault.
// Times are kept short so the wait does not drag (the player).
import {radio,record} from '../../engine/messages.js'
export const jobs={
 gate:['Gate closed contact missing','Station gate switch','gates',15],
 prox:['Harness latch and closed contact disagree','Seat sensor','seats',18],
 short:['Cabin stopped before tyre pickup','Brake-run recovery','brakes',38],
 tyre:['End drive running without vehicle progress','Drive tyre','tyres',26],
 tilt:['Return frame alignment missing','Frame alignment','tilt',24],
 home:['Frame up contact intermittent','Home switch','tilt',16],
 lift:['Cabin present without pickup confirmation','Cradle switch','lift',20]
}
export function schedule(s){
 if(s.tech)return false
 const open=s.faults.filter(f=>f.active&&jobs[f.id])
 const f=open.find(x=>x.id==='short')||open[0]
 if(!f)return false
 const arrive=s.time+10+Math.random()*8
 s.tech={f,phase:'Travel',start:s.time,until:arrive,manual:!!s.manualService,attempts:0}
 radio(s,'Maint','On the way. '+f.text)
 return true
}
export function repair(s,id){
 const t=s.tech
 if(!t||t.phase!=='Inspect'||t.until>s.time||!jobs[id])return false
 const f=t.f
 if(f.id!==id){
  t.attempts++;t.until=s.time+8
  radio(s,'Maint','No defect found there. Rechecking the fault history.')
  return false
 }
 const stock=s.stock[id]??1
 t.phase=stock?'Repair':'Waiting for parts'
 t.start=s.time;t.until=s.time+(stock?jobs[id][3]:25)
 s.stock[id]=Math.max(0,stock-1)
 radio(s,'Maint',(stock?'Working on ':'Getting a spare for ')+jobs[id][1].toLowerCase()+'.')
 return true
}
export function serviceStep(s){
 const t=s.tech
 if(!t||s.time<t.until)return
 const f=t.f,c=s.cars[f.car]
 const next=(phase,duration)=>{t.phase=phase;t.start=s.time;t.until=s.time+duration}
 switch(t.phase){
  case 'Travel':next('Inspect',7);return
  case 'Inspect':
   if(!t.manual)repair(s,f.id)
   return
  case 'Waiting for parts':next('Repair',jobs[f.id][3]);return
  case 'Repair':
   next('Verify',5)
   if(f.id==='short'&&c)c.recovering=true
   radio(s,'Maint','Repair complete. Checking feedback.')
   return
  case 'Verify':{
   if(f.id==='short'&&c){
    if(c.stuck)return
    c.recovering=false
   }
   if(f.id==='prox'&&c){
    const x=c.seats[f.seat]
    x.closed=x.locked&&x.bar>.97
    x.wear=0
   }
   const field=jobs[f.id][2]
   if(f.gate)s.gateWear[f.gate]=0
   if(f.bank)s.bankWear[f.bank]=0
   if(field!=='seats')s.wear[field]=0
   f.active=false;f.cleared=s.time;f.attempts=t.attempts
   // One empty circuit through the affected machinery. Occupied cars
   // already on the circuit must first be allowed to come back and unload.
   s.proofPending=true
   radio(s,'Maint','Feedback restored. Empty proof run due.')
   record(s,'FAULT CLEARED '+f.id.toUpperCase())
   s.tech=null;s.callTech()
  }
 }
}
