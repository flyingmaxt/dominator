// Fictional work orders. Symptoms belong on the terminal, findings and work
// records belong on the shop clipboard. The same jobs support NPC and player.
export const jobs={
 intermittent:['Carriage','Seat contact dropout','Contact trace','Switch 07 opens intermittently during a steady pull.','Proximity switch',19],
 leak:['Air plant','Receiver pressure decay','Pressure trend','Pressure falls with both fill outlets shut.','Receiver seal',27],
 link:['Booth','PanelView link loss','Link monitor','Cabinet traffic is normal. Terminal link has no heartbeat.','Terminal adapter',14],
 magnet:['Platform','Gate feedback fault','Contact trace','The closed contact repeats. Magnet feedback stays open.','Magnet assembly',21],
 belt:['Carriage','Buckle will not retain','Pull test','Seat 04 buckle releases under the test load.','Buckle assembly',16],
 drive:['Air plant','Compressor starter fault','Current trace','Start command present. Motor 1 draws no current.','Motor starter',28],
 lamp:['Booth','WEIGH lamp dark','Lamp test','Output proved. Green lamp stays dark under test.','Lamp module',9],
 spool:['Air plant','Fill valve sluggish','Pressure trend','The fill command leads the pressure rise by several seconds.','Metering valve',24],
 cellDrift:['Platform','Weigh bridge drift','Zero trace','Post 3 does not return to tare after unloading.','Load transducer',22],
 returnSensor:['Carriage','Unstable home indication','Contact trace','Home input chatters while the car is stationary.','Home switch',18],
 keyContact:['Booth','Selector input fault','Contact trace','Selector moves but the program input never changes.','Contact block',12]
}
// Existing faults can also be handed to a player when they require a bench repair.
export function ticket(f){
 if(!f)return null
 const j=jobs[f.id]
 if(j)return j
 if(f.id==='prox'&&f.cause==='sensor')return ['Carriage','Closed input fault','Contact trace','Seat '+(f.seat+1)+' remains open on the test trace.','Proximity switch',19]
 if(f.id==='pawl'&&f.cause==='switch')return ['Carriage','Lock indication','Contact trace','Seat '+(f.seat+1)+' pawl is down. The switch is out of position.','Contact block',18]
 if(f.id==='weigh'&&f.cause==='cell')return ['Platform','Weigh error','Zero trace','Post '+(f.cell+1)+' is below the reference.','Load transducer',22]
 if(f.id==='valve'&&!f.repaired)return ['Air plant','Launch position','Contact trace','Travel ends before feedback changes.','Contact block',26]
 if(f.id==='brake')return ['Air plant','Brake pressure','Pressure trend','Pressure decays during the hold.','Receiver seal',30]
 return null
}
export const zones=['Booth','Carriage','Platform','Air plant']
// The intermittent work order is on seat 07's closed switch (index 6). While
// the fault is active the contact drops out for 12 of every 41 PLC scans.
export const intermittentSeat=6
export const intermittentOpen=(s,i)=>i===intermittentSeat&&s.faults.some(f=>f.active&&f.id==='intermittent')&&s.plc.scans%41<=11
export const parts=Object.values(jobs).map(j=>j[4])
export const instruments=[...new Set(Object.values(jobs).map(j=>j[2]))]
export const newShop=()=>({ledger:[],hours:0,cycles:0,wear:[0,0,0,0],locks:Array(12).fill(0),valves:0,overheat:0,maxTemp:0,compressors:[0,0],blocked:[],job:null,player:false})
export function journal(s,text){
 const h=s.shop
 h.ledger.unshift({hour:s.hour??11,at:s.time,text})
 h.ledger.length=Math.min(40,h.ledger.length)
 h.revision=(h.revision||0)+1
}
export function effect(s,id,on){
 if(id==='link')s.plc.link=!on
 if(id==='leak')s.pneumatics.leak=on?.0065:0
 if(id==='drive')s.comps[0].failed=on
 if(id==='lamp')s.plc.dark=on
 if(id==='spool')s.pneumatics.stuck=on
 if(id==='returnSensor')s.plc.homeFault=on
 if(id==='magnet')s.plc.magnetFault=on
 if(id==='cellDrift')s.plc.drift=on
 if(id==='keyContact')s.plc.keyFault=on
 if(id==='belt')s.plc.badBelt=on
}
export function jobOpened(s,f){
 const h=s.shop
 h.job=f;h.finding='';h.part='';h.zone='';h.verified=false;h.phase='reported'
 effect(s,f.id,true);journal(s,'F'+f.code+' · '+f.text)
}
export function repaired(s,f){
 const h=s.shop,j=h.spec||jobs[f.id]
 effect(s,f.id,false)
 h.wear[zones.indexOf(j[0])]*=.36
 h.phase='testing'
 journal(s,j[4]+' replaced · empty test due')
}
export function benchReady(s){
 return s.key==='maint'&&s.phase==='idle'&&s.height<.006&&!s.tank&&!s.count&&!s.bar&&!s.stop&&s.time>=s.bootUntil&&!s.gate&&!s.exit
}
export function work(s,k,value){
 const h=s.shop,t=s.tech
 if(s.role!=='operator')return false
 if(k==='take'&&!h.job){
  const candidate=s.faults.find(f=>f.active&&ticket(f))
  if(candidate&&(!t||!t.job||t.job===candidate)&&t?.stage!=='working'){
   h.job=candidate;h.phase='reported';h.spec=ticket(candidate);h.zone=h.finding=''
  }
 }
 const j=h.spec||ticket(h.job)
 const note=text=>{h.note=text;return false}
 if(k==='take'&&j&&h.phase==='reported'){
  if(!t)s.callMaint()
  if(s.tech.stage==='working')return note('An automatic repair is already in progress.')
  h.player=true;h.note='Meet the crew at the reported tower.';return true
 }
 if(!h.player||!j)return note('Select an active work order first.')
 if(k==='sign'){
  if(h.phase!=='testing'||!benchReady(s)||s.testRequired||s.faults.length)return note('Clear alarms and complete the empty test. Release at home in MAINT.')
  journal(s,'Work order signed · '+j[1]);h.job=h.spec=null;h.phase='complete';h.player=false;h.note='Returned to operations. Select RUN when ready.'
  return true
 }
 if(!t||t.stage==='enroute')return note('Technician en route.')
 if(!benchReady(s))return note('Waiting for an empty car at home in MAINT with restraints released.')
 if(t.stage==='working'||h.phase==='testing')return note('Finish the current work first.')
 if(k==='visit'&&zones.includes(value)){
  if(h.zone!==value)h.finding=''
  h.zone=value;h.note='Inspecting '+value.toLowerCase()+'.';t.stage='inspecting'
  return true
 }
 if(k==='measure'&&instruments.includes(value)){
  if(h.zone!==j[0]||value!==j[2])return note(value+' · readings normal here. Try another location or instrument.')
  h.finding=j[3];h.note='Fault reproduced. Select a replacement.';journal(s,h.zone+' · '+value+' · fault confirmed')
  return true
 }
 if(k==='fit'&&h.finding&&h.zone===j[0]){
  if(value!==j[4])return note('Part does not match the failed component. Review the measurement.')
  t.stage='working';t.until=s.time+j[5];h.phase='repair';h.part=value;h.note='Replacement in progress.'
  journal(s,'Work started · '+value);return true
 }
 return note('Confirm the symptom before replacing parts.')
}
export function wear(s,kind){
 const h=s.shop
 if(kind==='locking'){
  for(let i=0;i<12;i++)h.locks[i]++
  h.wear[1]+=.007
 }
 if(kind==='charging'){h.valves++;h.wear[3]+=.009}
 if(kind==='latched')h.wear[2]+=.008
 if(kind==='docked')h.cycles++
}
export function hourMeter(s,dt){
 const h=s.shop
 h.hours+=dt/3600
 const hot=Math.max(s.comps[0].temp,s.comps[1].temp)
 h.maxTemp=Math.max(h.maxTemp,hot)
 if(hot>212)h.overheat+=dt
 h.wear[0]+=(s.power?.000038:0)*dt
 h.wear[3]+=(hot>212?.002:.00004)*dt
 for(let i=0;i<2;i++)if(s.comps[i].run)h.compressors[i]+=dt/3600
}
