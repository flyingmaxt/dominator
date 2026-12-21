import {drills,steps,inspections,procedures} from './service.js'
import {checkpoint,restore} from './session.js'
import {clock} from '../../engine/park.js'
const id=k=>document.getElementById(k)
const sec=t=>Math.round(t)+' s'
const when=(s,t)=>clock({hour:s.startHour+t/3600})
const fmt=(x,n=1)=>Number(x||0).toFixed(n)
const channels=['Shift','Train','Service','Crew','Events']
function report(s,tab){
 const t=s.train,p=s.plant,cycles=s.journal
 if(tab==='Train')return [
  'Estimated loads · '+fmt(t.mass,0)+' kg   /   '+fmt(t.maxSpeed*2.237)+' mph peak   /   '+fmt(t.maxG,2)+' g peak',
  'Car          1     2     3     4     5     6     7',
  'Load g  '+t.loads.map(n=>fmt(n,2).padStart(6)).join(''),
  'Mass kg '+t.weights.map(n=>fmt(n,0).padStart(6)).join(''),
  'LIM fin coverage · '+t.banks.map((n,i)=>i===t.failedBank?'×':n>.75?'█':n>.25?'▅':n>0?'▂':'·').join(' '),
  'Pulse       Elapsed       Speed       Flag time',
  ...t.pulses.map((a,i)=>String(i+1).padStart(4)+fmt(a.time,2).padStart(13)+' s'+fmt(a.velocity*2.237).padStart(9)+' mph'+fmt(a.ms).padStart(10)+' ms'),
  'Apex times  '+t.apexes.map(a=>fmt(a.t,2)+' s').join('  '),
  'Speed by elapsed time · above zero moves toward the twist'
 ]
 if(tab==='Service')return [
  'Simulation estimates   /   '+fmt(p.wear,2)+' km travel   /   '+sec(p.down)+' on hold',
  'Pump '+fmt(p.pressure*100,0)+'%   ·   Fans '+(s.fans?'running':'off')+'   ·   Residual energy '+fmt(p.thermal,2)+' MJ',
  'Headers '+(s.headStall?'stalled':s.contacts===1?'clear':s.contacts===0?'engaged':'in travel')+'   ·   LIM test '+(p.tested?'complete':Math.floor(p.scan)+' / '+t.banks.length),
  'Load proof   '+s.gates.rows.map(l=>l.proved?'■':'·').join(' ')+'   Exit   '+s.gates.out.map(l=>l.proved?'■':'·').join(' '),
  ...(s.scenario==='cold'?inspections.map((v,i)=>(i<s.checklist?'✓ ':'· ')+v):[]),
  s.tech?steps[s.tech.step]+' · '+s.tech.fault.text:'No open work order',
  ...s.faults.map(f=>(f.ack?'ACK  ':'NEW  ')+f.text),
  ...s.logbook.map(j=>when(s,j.at)+'  '+j.who+'   '+sec(j.seconds)+'   '+j.text)
 ]
 if(tab==='Events')return s.history.map(e=>when(s,e.at)+(e.alarm?'   !   ':'       ')+e.message)
 if(tab==='Crew')return [
  s.staffingText+'   /   '+sec(s.roster?.delay||0)+' waiting for relief',
  ...s.crews.map((c,i)=>(i?'Exit':'Load')+'  '+(s.controlled(i)?'Human':'Auto')+'   '+c.pulls.filter(Boolean).length+'/'+c.pulls.length+' gates   '+s.seats.filter(r=>r[i].checked).length+'/14 checks   '+s.signals[i].state),
  'For local co-op, start a free shift as operator or spectator over HTTP. Open one crew window per post. Keep the host visible. Closing a crew window returns its post to the simulated crew.',
  ...[...s.feed,...s.radio].sort((a,b)=>b.at-a.at).map(e=>when(s,e.at)+'   '+(e.from||e.who)+'   '+e.text)]
 return [
  drills[s.scenario]+'   /   Seed '+s.initialSeed+'   /   '+when(s,s.time),
  s.dayDone?'Closed for the day':s.weatherHold?'Lightning hold':s.closing?'Queue closed':s.opening&&s.hour<10?'Opening':'In service',
  s.riders+' riders   ·   '+s.cycles+' dispatches   ·   '+s.testsDone+'/'+s.testCycles+' empty cycles',
  'Standby '+(s.line.people.length+s.line.overflow.length)+'   Fast Lane '+s.line.fast.length+'   Left line '+s.line.departed,
  'Mean wait '+fmt(s.stats.wait/Math.max(1,s.stats.served)/60)+' min   ·   '+Math.round(s.riders*3600/Math.max(1,s.time))+' riders/h',
  (s.turnedAway||0)+' height checks declined   ·   '+s.riderStats.removed+' left before launch',
  s.riderStats.items+' items handled   ·   '+s.lostItems+' lost   ·   '+(s.beltRefits||0)+' belt refits',
  s.conduct.length+' conduct reports   ·   '+s.denied+' refused actions',
  'Time    Train    Riders    Duration    Peak mph    Result',
  ...cycles.map(j=>when(s,j.at)+String(j.n).padStart(7)+String(j.riders).padStart(9)+sec(j.seconds).padStart(12)+fmt(j.peak).padStart(11)+'    '+(j.complete?'Complete':'Interrupted'))
 ]
}
function plot(trace){
 const c=document.createElement('canvas');c.width=960;c.height=190
 const g=c.getContext('2d'),points=trace.points
 g.strokeStyle='#3c5466';g.beginPath();g.moveTo(0,95);g.lineTo(960,95);g.stroke()
 g.strokeStyle='#ffcf6d';g.lineWidth=3;g.beginPath()
 for(const [t,,v] of points)g.lineTo(960*t/Math.max(1,points.at(-1)[0]),95-v*3)
 g.stroke();return c
}
export function operations({state,view,load,openCrew,playback,locked,release}){
 const panel=id('ops'),work=id('work'),call=id('call'),result=id('result')
 let tab='Shift',captionUntil=0
 for(const [k,v] of Object.entries(drills))id('scenario').add(new Option(v,k))
 for(let n=0;n<28;n++)id('seatChoice').add(new Option('Row '+(1+(n>>1))+' · '+(n%2?'Exit':'Load'),n))
 id('seatChoice').value='1';id('quality').value=view.quality
 for(const name of channels){
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>{tab=name;paint()};id('tabs').append(b)
 }
 function paint(){
  const s=state()
  for(const b of id('tabs').children)b.setAttribute('aria-pressed',b.textContent===tab)
  id('report').textContent=report(s,tab).join('\n');id('report').scrollTop=0
  if(tab==='Train'&&(s.trace||s.lastTrace))id('report').append(plot(s.trace||s.lastTrace))
  for(const key of ['joinLoad','joinUnload','saveGame','replay'])id(key).hidden=locked()||key==='replay'&&!s.lastTrace
 }
 id('opsOpen').onclick=()=>{release();result.textContent='';paint();panel.showModal()}
 id('opsClose').onclick=()=>panel.close()
 id('quality').onchange=e=>view.setQuality(e.target.value)
 id('guidance').onchange=e=>document.body.classList.toggle('minimal',e.target.selectedIndex===1)
 id('seatChoice').onchange=e=>{const n=+e.target.value;view.setSeat(n%2,n>>1);view.setMode('pov');id('views').querySelector('[data-mode="pov"]').click()}
 id('steady').onchange=e=>view.steady=e.target.checked
 id('joinLoad').onclick=()=>result.textContent=openCrew(0)
 id('joinUnload').onclick=()=>result.textContent=openCrew(1)
 id('replay').onclick=()=>{panel.close();playback()}
 id('saveGame').onclick=async()=>{
  try{await checkpoint(state());result.textContent='Shift saved on this device.'}
  catch{result.textContent='Storage unavailable. Check browser storage permissions.'}
 }
 id('resume').onclick=async()=>{
  try{
   const data=await checkpoint()
   if(!data){id('resumeNote').textContent='No shift saved on this device.';return}
   load(restore(data))
  }catch{ id('resumeNote').textContent='Unable to read saved shift.' }
 }
 id('exportLog').onclick=()=>{
  const s=state()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({scenario:s.scenario,seed:s.initialSeed,riders:s.riders,cycles:s.journal,events:s.history,service:s.logbook,conduct:s.conduct,trace:s.lastTrace},null,2)],{type:'application/json'}))
  a.download='Possessed-shift.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 work.onclick=()=>{
  const s=state()
  if(s.scenario==='cold'&&s.checklist<inspections.length)s.inspect()
  else s.serviceAction()
 }
 return (s,events)=>{
  const j=s.tech,opening=s.scenario==='cold'&&s.checklist<inspections.length
  const choose=id('choices')
  const diagnosis=!opening&&s.manualService&&j?.step===2&&procedures[j.fault.id]
  choose.hidden=!diagnosis
  if(diagnosis){
   if(choose.dataset.job!==j.fault.id){
    choose.dataset.job=j.fault.id
    choose.replaceChildren()
    for(const [part,[name]] of Object.entries(procedures)){
     const b=document.createElement('button')
     b.textContent=name;b.onclick=()=>state().serviceAction(part)
     choose.append(b)
    }
   }
   for(const b of choose.children)b.disabled=j.until>s.time
  }
  work.hidden=!(opening||s.manualService&&j)
  if(!work.hidden){
   const delay=j?j.until-s.time:0
   const reason=opening&&s.desk.power?'Switch control power off':j?.step===1&&s.train.phase!=='stopped'?'Wait for the train to stop':j?.step===4&&j.fault.leaf&&!j.fault.leaf.proved?'Close entrance and wait for proof':''
   work.disabled=!!reason||delay>0||!!diagnosis
   work.textContent=reason||(opening?inspections[s.checklist]:j.who+' · '+(diagnosis?'Choose inspection above':procedures[j.fault.id]?.[j.step-2]||steps[j.step])+(delay>0?' · '+Math.ceil(delay)+' s':''))
  }
  const msg=[s.radio[0],s.feed[0]].filter(Boolean).sort((a,b)=>b.at-a.at)[0]
  call.hidden=!msg||s.time-msg.at>12
  if(!call.hidden)call.textContent=msg.text.startsWith(msg.who+':')?msg.text:(msg.from||msg.who)+'  /  '+msg.text
  const text=events.includes('contact')?'Restraint contacts retract':events.includes('curtain')?'Light curtain alarm':events.includes('horn')?'Startup horn':events.includes('dispatch')?'Train departs':events.includes('home')?'Train at mark':''
  if(text){id('caption').textContent=text;captionUntil=s.time+1.3}
  id('caption').hidden=!id('captions').checked||s.time>captionUntil||!captionUntil
 }
}
