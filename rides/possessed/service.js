// Training scenarios and equipment wear are game assumptions. The maintenance
// log lives outside the PanelView. All times and limits are estimates.
import {record,radio} from '../../engine/messages.js'
import {motorCount} from './track.js'

export const drills={
 normal:'Normal service',cold:'Opening inspection',gate:'Magnet misalignment',switch:'Harness switch',
 contact:'Contact head stalls',pump:'Pump trip',fan:'Cooling fan trip',lim:'LIM bank offline',
 curtain:'Blocked rear curtain',stop:'Emergency recovery',wind:'Wind hold',phone:'Late phone',
 fit:'Restraint fit',exit:'Guest changes mind',belt:'Twisted belt',closing:'Last train'
}
export const inspections=['Walk the station and check clearances','Inspect gates and keepers','Inspect webbing and restraint contacts','Check brake run and cooling plant']
export const steps=['Take call','Secure work area','Inspect equipment','Correct cause','Prove repair','Return to service']

export const procedures={
 gate:['Keeper and return spring','Realign keeper','Verify closed contact'],
 switch:['Harness switch circuit','Replace switch','Verify closed limit'],
 contact:['Retracting contact head','Free stalled head','Verify contact travel'],
 curtain:['Rear or front curtain','Remove obstruction','Verify beam clear'],
 fan:['Cooling airflow','Replace failed fan','Verify airflow'],
 lim:['Drive bank diagnostics','Restore offline bank','Verify bank ready'],
 high:['Spike position history','Inspect height sensor','Verify position reading'],
 speed:['Swing sensor history','Inspect speed sensor','Verify pulse reading']
}
export const service={
 random(){
  if(this.seed==null)return Math.random()
  this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
  return this.seed/4294967296
 },
 setup({scenario='normal',manualService=false,seed}={}){
  this.seed=this.initialSeed=seed
  this.manualService=manualService;this.scenario=scenario
  this.checklist=0;this.journal=[];this.logbook=[];this.workHold=false
  this.plant={thermal:0,fan:true,wear:0,pressure:1,scan:0,down:0,cycles:0}
  if(scenario==='cold'){
   this.turn('power',false);this.workHold=true;this.testCycles=2
   this.plant.pressure=0
  }else if(scenario==='closing')this.closeHour=this.startHour+5/60
  else if(scenario==='wind')this.gustUntil=70
  else if(['contact','stop','phone','fit','exit','belt'].includes(scenario))this.pendingDrill=scenario
  else if(scenario!=='normal')this.damage(scenario)
 },
 inspect(){
  if(this.scenario!=='cold'||this.checklist>=inspections.length||this.desk.power)return false
  radio(this,'Opening',inspections[this.checklist++]+' · complete')
  if(this.checklist===inspections.length)this.workHold=false
  return true
 },
 damage(id){
  if(this.fault(id))return
  const p=this.plant
  const trip=(text,o={})=>this.addFault(id,text,{needsTech:true,equipment:true,...o})
  if(id==='gate'){
   const r=Math.floor(this.random()*this.gates.rows.length),leaf=this.gates.rows[r]
   leaf.jam=true;leaf.proved=false;this.gates.entrance=1
   this.resetChecks()
   trip('ENTRANCE GATE '+(r+1)+' NOT PROVEN CLOSED',{leaf})
  }else if(id==='switch'){
   const x=this.all[Math.floor(this.random()*this.all.length)]
   x.switchFault=true;this.enabled=false
   trip('HARNESS ROW '+(x.r+1)+' SEAT '+(x.a+1)+' SWITCH',{seat:x})
  }else if(id==='pump'){
   this.desk.pump=false;p.pressure=0
   this.addFault(id,'HYDRAULIC PRESSURE LOW · PUMP OFF',{cause:()=>!this.desk.pump})
  }else if(id==='curtain')this.breakCurtain(this.curtain[1].name)
  else if(id==='fan'){p.fan=false;trip('LIM COOLING AIR FLOW LOW')}
  else if(id==='lim'){
   this.train.failedBank=Math.floor(this.random()*motorCount)
   trip('LIM BANK '+(this.train.failedBank+1)+' NOT READY')
  }else if(id==='contact'){
   this.cancelDispatch();this.headStall=true;trip('RESTRAINT CONTACTS · TRAVEL TIME EXCEEDED')
  }
 },
 serviceAction(part){
  const job=this.tech,f=job?.fault
  if(!job||!f.active||job.until>this.time||!this.manualService)return false
  if(job.step===1){
   if(this.train.phase!=='stopped')return false
   this.workHold=true;this.enabled=false;this.resetChecks()
  }
  if(job.step===2&&procedures[f.id]&&part!==f.id){
   if(!part)return false
   job.errors=(job.errors||0)+1
   radio(this,job.who,'No fault found there. Check the alarm and try another component.')
   job.until=this.time+3;return false
  }
  if(job.step===3)this.repair(f)
  if(job.step===4&&(f.cause?.()||f.leaf&&!f.leaf.proved||f.seat?.switchFault||f.id==='contact'&&(this.headStall||this.contacts!==(this.run&&this.parked?0:1))))return false
  radio(this,job.who,(procedures[f.id]?.[job.step-2]||steps[job.step])+' · '+f.text)
  if(++job.step===steps.length){this.finishJob(job);return true}
  job.until=this.time+[0,2,3,8,2,1][job.step]
  return true
 },
 repair(f){
  if(f.curtain)this.curtain.find(c=>c.name===f.curtain).blocked=false
  if(f.seat)f.seat.switchFault=false
  if(f.leaf){f.leaf.jam=false;f.leaf.sensorFault=false}
  if(f.id==='fan')this.plant.fan=true
  if(f.id==='lim')this.train.failedBank=-1
  if(f.id==='contact')this.headStall=false
  f.repaired=true
 },
 finishJob(job){
  const {who,fault:f}=job
  if(!f.repaired)this.repair(f)
  this.logbook.unshift({errors:job.errors||0,at:f.at,text:f.text,who,seconds:Math.round(this.time-f.at)})
  this.logbook.length=Math.min(50,this.logbook.length)
  this.tech=null;this.workHold=false
  this.troubleReset(who)
  radio(this,who,f.text+' · repair verified, hold released.')
 },
 plantStep(dt){
  const p=this.plant,t=this.train,d=this.desk
  if(!p)return
  if(this.tech||!this.run||this.weatherHold||this.windy||this.faults.length)p.down+=dt
  if(this.pendingDrill==='contact'&&this.dispatching&&this.time-this.dispatchAt>.1){
   this.pendingDrill=null;this.damage('contact')
  }
  if(this.pendingDrill==='stop'&&t.phase==='launch'&&t.pass===2){
   this.pendingDrill=null;this.press('estop0');this.practiceStop=true
  }
  // In the practice scenario only, an AI booth operator also handles
  // the physical reset. A player-pressed E-stop always stays latched.
  if(this.practiceStop&&this.player!=='operator'&&t.phase==='stopped'){
   this.stoppedSince??=this.time
   if(this.time-this.stoppedSince>=3){this.pullEstop(0);this.practiceStop=false}
  }
  if(this.weatherHold&&this.ai)this.ai.sealed=null
  if(this.weatherHold&&this.home&&this.all.some(x=>x.p&&!x.p.rode)){
   for(const x of this.all)if(x.p)x.p.rode=true
   this.resetChecks()
  }
  if(this.scenario==='cold'&&this.checklist===inspections.length&&this.player!=='operator'&&!d.power)this.turn('power',true)
  if(this.scenario==='cold'&&this.workHold&&!this.manualService&&this.player!=='operator'&&this.time>(this.checklist+1)*5)this.inspect()
  p.pressure=Math.min(1,Math.max(0,p.pressure+dt*(d.power&&d.pump?.8:-1.5)))
  p.thermal=Math.max(0,p.thermal*Math.exp(-dt/(this.fans?85:400))+Math.max(0,t.heat-(p.prevHeat||0)))
  p.prevHeat=t.heat
  p.wear+=Math.abs(t.v)*dt/1000
  if(d.test&&this.run&&this.home&&!this.faults.length&&!this.all.some(x=>x.p)){
   const prev=p.scan
   p.scan=Math.min(motorCount,p.scan+dt*4)
   if(prev<motorCount&&p.scan===motorCount){p.tested=true;record(this,'LIM TEST COMPLETE')}
  }else p.scan=0
  if(this.inFlight){
   if(!this.trace||this.trace.number!==this.cycles)this.trace={number:this.cycles,points:[],next:0,start:this.time,riders:this.all.filter(x=>x.p).map(x=>{
    const {seat,bagged,...p}=x.p
    return {r:x.r,a:x.a,p}
   })}
   if(t.t>=this.trace.next&&this.trace.points.length<2400){
    this.trace.points.push([t.t,t.s,t.v,t.pass,t.phase,t.thrust,t.brake])
    this.trace.next=t.t+.1
   }
  }
 },
 closeCycle(){
  if(!this.plant)return
  const t=this.train
  this.journal.unshift({at:this.time,n:this.cycles,riders:this.all.filter(x=>x.p).length,
   peak:t.maxSpeed*2.237,seconds:this.time-this.cycleAt,g:t.maxG,energy:t.heat,
   passes:t.apexes.map(a=>a.t),mass:t.mass,misses:t.misses||0,complete:t.apexes.length===5&&!this.interrupted})
  this.journal.length=Math.min(300,this.journal.length)
  this.plant.cycles++;this.lastTrace=this.trace;this.trace=null
 }
}
