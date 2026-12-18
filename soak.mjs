// Scripted booth operator with random faults on. Fails if the ride sticks.
// Usage: node soak.mjs [fault rate multiplier, default 4] [hours of sim time, default 2]
// Set SEED to replay an incident. AUTO=1 exercises automatic dispatch.
let seed=Number(process.env.SEED??Date.now())>>>0
console.log('Soak seed',seed)
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const dir=new URL('./',import.meta.url).href
const {Shift}=await import(dir+'rides/dominator/shift.js')
const {inhibit,touchKey,maint}=await import(dir+'rides/dominator/console.js')
const {find,entryLocked}=await import(dir+'rides/dominator/faults.js')
const {seen:sees}=await import(dir+'rides/dominator/riders.js')
const {restricted}=await import(dir+'rides/dominator/platform.js')
const rate=Number(process.argv[2]||4),hours=Number(process.argv[3]||2)
for(const drop of [false,true]){
 const s=new Shift(drop,()=>{});s.faultRate=rate;s.issueRate=Number(process.env.ISSUES??1)
 if(process.env.AUTO==='1')s.program='auto'
 const seen={},log=[];let lastCycle=0,lastProgress=0,wait=0,holdFor=0,stuck=null
 const press=k=>{const ok=s.action(k);if(!ok&&s.notice)log.push(s.time.toFixed(0)+' '+s.notice);return ok}
 const total=()=>s.cycles+s.testCycles
 for(let step=0;step<hours*3600*4;step++){
  const hold=holdFor>0
  s.tick(.25,hold);if(hold)holdFor-=.25
  // Nobody in the restricted area while the ride operates.
  if(s.inOperation&&restricted(s.crewPos)){stuck=s;log.push(s.time.toFixed(0)+' CREW IN RESTRICTED AREA '+s.phase);break}
  for(const f of s.faults)if(!f._seen){f._seen=true;const k=f.id+(f.cause?':'+f.cause:'');seen[k]=(seen[k]||0)+1}
  if(total()!==lastCycle){lastCycle=total();lastProgress=s.time}
  if(s.time-lastProgress>1500){stuck=s;break}
  if((wait-=.25)>0)continue
  wait=.75
  if(s.faults.some(f=>!f.acked))touchKey(s,'ack')
  if(s.stop){if(s.stopPressed)press('stop');else if(find(s,'relay')?.active&&s.phase==='idle'){press('power');s.tick(1);press('power');wait=5}else press('reset');continue}
  const act=s.faults.filter(f=>f.active),idle=s.phase==='idle'
  if(s.faults.some(f=>!f.active&&f.id!=='valve'))press('fault')
  for(const f of act){
   if(f.id==='comp'){touchKey(s,'compReset')}
   if(f.id==='relay'&&idle){press('power');s.tick(1);press('power');wait=5}
   if(f.id==='home'&&idle)press('return')
   if(f.id==='fill'&&s.phase==='fillhold'){if(!s.cover.vent)press('vent');press('vent')}
   if(['prox','pawl','weigh','valve','brake'].includes(f.id)&&!s.tech&&!f.repaired&&(f.id!=='prox'||f.cause==='sensor')&&(f.id!=='weigh'||f.cause==='cell')&&(f.id!=='pawl'||f.cause==='switch'))s.callMaint()
  }
  if(s.ventOpen&&s.tank===0&&(idle||s.phase==='weighed')){if(!s.cover.vent)press('vent');press('vent');continue}
  // Maintenance needs the car empty and the key in MAINT.
  const tech=s.tech?.stage==='waiting'||s.tech?.stage==='working'
  const valve=find(s,'valve')
  if(valve?.repaired&&valve.active&&maint(s)&&idle&&s.bar&&!s.done&&!inhibit(s,'bars')){press('bars');continue}
  if(valve?.repaired&&valve.active&&maint(s)&&idle&&!s.bar){touchKey(s,'valveTest');press('mreset')}
  if(maint(s)){
   if(s.tech?.stage==='waiting'&&['weighed','armed','fillhold','charging'].includes(s.phase))press('return')
   if(tech||s.tech)continue
   // A problem on an empty test must also be cleared by release and relock.
   if(idle&&s.bar===1&&(find(s,'pawl')?.cause==='sticky'||find(s,'prox')?.cause==='harness')){press('bars');continue}
   if(s.testRequired>0){
    if(idle&&!s.bar&&!s.done)press('bars')
    else if(idle&&s.bar===1&&!s.done)press('weigh')
    else if(s.phase==='weighed'&&find(s,'weigh'))touchKey(s,'lcCal')
    else if(s.phase==='weighed')press('fill')
    else if(s.ready)holdFor=1.2
    else if(idle&&s.done&&s.bar)press('bars')
    continue
   }
   if(idle&&s.bar)press('bars')
   if(!inhibit(s,'mode'))press('mode')
   continue
  }
  if(s.tech?.stage==='waiting'){
   if(s.count&&idle&&s.height<.006){if(s.bar&&!inhibit(s,'bars'))press('bars');continue}
   if(['armed','fillhold','charging','weighed'].includes(s.phase))press('return')
   if(!inhibit(s,'mode'))press('mode')
   continue
  }
  // Restart a cancelled automatic program only from the dock.
  if(s.program==='auto'&&!s.sequence&&['weighed','armed','fillhold'].includes(s.phase)){
   if(s.phase==='weighed'&&find(s,'weigh')?.cause==='rider')press('weigh')
   else press('return')
   continue
  }
  // Watch the attendant through the glass. Hand signals only count once seen:
  // arms crossed overhead cancels the cycle, an opening and closing fist frees the bars.
  if(sees(s,'stop',.8)&&['weighing','weighed','charging','armed','fillhold'].includes(s.phase)){press('return');continue}
  if(sees(s,'release',1)&&idle&&s.bar&&!inhibit(s,'bars')){press('bars');continue}
  if(s.crewSignal)continue
  if(s.sequence)continue
  // Normal run.
  if(idle&&s.done&&s.bar&&!inhibit(s,'bars')){press('bars');continue}
  // Lock once the load gate shows locked (a closed fist first after an issue).
  // A thumbs up while holding ENABLE: weigh.
  if(idle&&s.task==='lower'&&(s.relock?sees(s,'lock',.5):entryLocked(s))){press('bars');continue}
  if(idle&&s.bar===1&&!s.done&&s.crewClear&&sees(s,'clear',.5)&&!inhibit(s,'weigh')){press('weigh');continue}
  if(idle&&s.bar===1&&!s.done&&s.crewClear&&find(s,'pawl')?.cause==='sticky'){press('bars');continue}
  if(s.phase==='weighed'&&find(s,'weigh')?.cause==='rider'){press('weigh');continue}
  if(s.phase==='weighed'&&!inhibit(s,'fill')){press('fill');continue}
  if(s.ready){holdFor=1.2;continue}
  if(s.phase==='armed'&&find(s,'brake')){press('return');continue}
 }
 const name=drop?'Turbo Drop':'Space Shot'
 if(stuck){
  console.log(name,'STUCK at',s.time.toFixed(0),JSON.stringify({phase:s.phase,task:s.task,key:s.key,bar:s.bar,count:s.count,done:s.done,tech:s.tech&&{stage:s.tech.stage,job:s.tech.job?.id},faults:s.faults.map(f=>[f.id,f.cause,f.active,f.repaired]),test:s.testRequired,unload:s.unloadRequested,stop:s.stop,hint:s.hint,vent:s.ventOpen,tank:s.tank,height:s.height}))
  console.log(log.slice(-12).join('\n'))
  process.exitCode=1
 }else console.log(name,'cycles',s.cycles,'tests',s.testCycles,'riders',s.riders,'faults',JSON.stringify(seen),'guests',JSON.stringify(s.riderStats))
}
