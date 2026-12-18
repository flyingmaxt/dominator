import {startPost,rounds,announce,acknowledge} from './operations.js'
import {zones,work,jobs,instruments,parts,ticket} from './workshop.js'
import {speaker} from './public-address.js'
import {clock} from './day.js'

const $=id=>document.getElementById(id)
const button=(name,label,v='',style='')=>'<button data-op="'+name+'" data-arg="'+v+'" class="'+style+'">'+label+'</button>'
const row=(name,value)=>'<div class="stat"><span>'+name+'</span><b>'+value+'</b></div>'
const check=(ok,label)=>row(label,ok?'✓':'—')
const grid=(k,options)=>'<div class="toolgrid">'+options.map(v=>button(k,v,v)).join('')+'</div>'
const heading=text=>'<h3>'+text+'</h3>'
const info=text=>'<p>'+text+'</p>'
const num=n=>String(n).padStart(2,'0')
// The air model runs in °C. The rack shows °F like the compressor readings.
const f=c=>(c*9/5+32).toFixed(1)+' °F'
const seats=(op,ok)=>'<div class="seatgrid">'+Array.from({length:12},(_,i)=>button(op,num(i+1),i,ok(i)?'marked':'')).join('')+'</div>'
const memory=['ledger','hours','cycles','wear','locks','valves','overheat','maxTemp','compressors']
const key=s=>'dominator-service-v1-'+Number(s.drop)
function store(s){
 try{localStorage.setItem(key(s),JSON.stringify(Object.fromEntries(memory.map(k=>[k,s.shop[k]]))))}catch{}
}
function restore(s){
 try{
  const data=JSON.parse(localStorage.getItem(key(s)))
  if(data)for(const k of memory)if(typeof data[k]===typeof s.shop[k]&&(!Array.isArray(s.shop[k])||Array.isArray(data[k])&&(k==='ledger'||data[k].length===s.shop[k].length)))s.shop[k]=data[k]
 }catch{}
}
function test(s){
 const next=!s.power?'Power on':s.stop?'Check E-stop':s.faults.length?'Reset alarms · Z':s.phase==='weighed'?'Fill · F':s.phase==='armed'?'Hold BOOST · Space':s.phase!=='idle'?'Cycle in progress':s.done||(!s.testRequired&&s.bar)?'Release · R':!s.testRequired?'Complete':s.bar?'Weigh · V':'Lock · R'
 return heading('Empty test')+row('Cycles remaining',s.testRequired)+row('Station',s.phase.toUpperCase())+(!s.expert?info('Use the booth controls in MAINT. '+next+'.'):'')
}
function roundsView(s){
 const r=s.duty
 if(r.stage==='opening')return heading('Morning inspection')+button('lights',s.lights?'✓ Work lights on · L':'Turn on work lights · L')+check(s.power&&s.time>=s.bootUntil,'Control power and self-test')+check(r.lamps,'Lamp test · white button')+
  button('walk',r.walk?'✓ Platform and gates inspected':'Inspect platform and gates')+
  heading('Seat inspection')+info('Check each empty harness and buckle.')+seats('seat',i=>r.checks&1<<i)+
  (r.shop?test(s)+info('Return the key to RUN once tests are complete.'):button('handoff','Sign inspection and request test','','primary'))
 if(r.stage==='filed')return heading('Closing report')+Object.entries(r.report).map(([name,n])=>row(({held:'Held · seconds',removed:'Removed guests',alarms:'Alarm events'})[name]||name,n)).join('')+info('Shift complete. Start a new shift to return to the park.')
 if(r.stage==='close')return heading('Closing walk')+row('Items to collect',s.binItems.length+(s.lostItems||0))+button('sweep',r.sweep?'✓ Exit sweep complete':'Check station and collect items')+check(!s.power,'Control power off')+button('lights',s.lights?'Turn off work lights · L':'✓ Work lights off · L')+button('file','File night report','','primary')
 const lead=s.line.people[0]
 return heading(r.stage==='drain'?'Last riders':'Station roster')+row('Load attendant',s.roster.name)+row('Guests in line',s.line.people.length+s.line.overflow.length)+row('On board',s.count+' / 12')+row('Items in storage',s.binItems.length)+row('Unclaimed',s.lostItems||0)+
 (s.role==='attendant'&&lead?row('Front of line',lead.heightIn+' in · party '+lead.party):'')+
 (s.role==='operator'?(r.stage==='drain'?info('Admissions closed. Finish the line and unload the final car.'):button('last','Stop admissions after this line'))+
 heading('Crew rotation')+info('Rotate at an empty station with the gate secured.')+button('rotate','Relieve attendant'):'')+
 heading('Seat assignments')+info('Select seats to keep empty in MAINT. All twelve still need full restraint proof.')+seats('clearSeat',i=>s.shop.blocked.includes(i))
}
function shopView(s){
 const h=s.shop,f=h.job||s.faults.find(f=>f.active&&ticket(f)),j=h.spec||ticket(f),t=s.tech
 let html=heading(f?'Work order · F'+f.code:'Maintenance shop')
 if(!j)return html+info(t?'Maintenance is handling the call. See the booth phone for updates.':h.phase==='complete'?'Test accepted. Return the key to RUN.':'No open bench orders. Choose a maintenance shift to practice a repair.')+button('phone','Call maintenance')
 html+=info(f.text)+row('Assignment',h.player?'You':'Shop crew')
 if(!h.player&&(!h.job||h.phase==='reported')&&t?.stage!=='working')html+=button('take','Take work order','','primary')
 if(t)html+=row('Technician',t.stage.toUpperCase())+'<div id="duration"></div>'
 if(h.phase==='testing')return html+(f.id==='valve'&&s.faults.includes(f)?info('Valve test on MAINT, then use the maintenance reset key.'):'')+test(s)+(h.player?button('sign','Sign off and return to operations','','primary'):info('Return to RUN after the test.'))
 if(!h.player||!t||t.stage==='enroute'||t.stage==='working')return html+info(t?.stage==='enroute'?'Meet the crew with the empty car at home in MAINT.':!t?'Take the job or call maintenance from the booth.':'The technician needs the empty car at home in MAINT.')
 html+=heading('01  /  Inspect a location')+grid('visit',zones)
 if(h.zone)html+=heading('02  /  '+h.zone)+grid('measure',instruments)
 if(h.finding)html+=info(h.finding)+heading('03  /  Replacement')+grid('fit',parts)
 return html
}
function logView(s){
 const h=s.shop
 return heading('Shop history')+row('Operating hours',h.hours.toFixed(2))+row('Passenger cycles',h.cycles)+row('Fill actuations',h.valves)+row('Peak compressor',Math.round(h.maxTemp)+' °F')+
 zones.map((v,i)=>row(v+' wear',Math.min(100,h.wear[i]).toFixed(2)+'%')).join('')+heading('Repair log')+
 (h.ledger.slice(0,20).map(e=>row(num(Math.floor(+e.hour)%24)+':'+num(Math.floor(+e.hour*60)%60),String(e.text).replace(/[&<>]/g,''))).join('')||info('No service entries.'))
}
export function stationBook(get,io){
 const box=$('book'),body=$('bookBody'),pa=speaker()
 let tab='Rounds',previous='',saved=0,prior,value=''
 const note=text=>{$('bookNote').textContent=text||''}
 for(const [id,j] of Object.entries(jobs))$('workPick').add(new Option(j[1],id))
 function open(target){
  box.hidden=!target;$('bookToggle').setAttribute('aria-expanded',String(!!target))
  if(!target){pa.cancelMic();return}
  if(tab==='PA'&&target!=='PA')pa.cancelMic()
  tab=target;previous='';value='';note('');body.scrollTop=0;paint()
 }
 function paint(){
  const s=get(),r=s.duty,h=s.shop
  $('bookToggle').hidden=!r||s.role==='staff'
  if(!r)return
  if(s.time>=saved||prior!==h.revision){store(s);saved=s.time+30;prior=h.revision}
  $('bookToggle').classList.toggle('attention',!!h.job||s.faults.some(f=>f.active&&ticket(f))||['close','opening'].includes(r.stage))
  if(box.hidden)return
  $('bookTime').textContent=(s.drop?'T2':'T1')+'  /  '+clock(s)
  $('bookSpeed').textContent=$('timeScale').value+'×'
  const mark=[tab,s.role,r.stage,r.checks,r.shop,r.lamps,r.walk,r.sweep,s.lights,s.key,s.phase,s.time>=s.bootUntil,s.bar===1,s.bar===0,s.testRequired,s.done,s.stop,s.faults.length,s.tech?.stage,h.revision,h.player,h.zone,h.phase,h.finding,s.roster.name,s.confirmedAt,s.handSignal,s.count,s.binItems.length,s.line.people.length,s.line.overflow.length,s.line.people[0]?.id,pa.recording].join('|')
  if(mark!==previous){
   previous=mark
   for(const b of box.querySelectorAll('[data-op="tab"]')){
    b.setAttribute('aria-pressed',String(b.dataset.arg===tab))
    b.hidden=s.role!=='operator'&&['Service','PA'].includes(b.dataset.arg)
   }
   const old=body.scrollTop
   body.innerHTML=tab==='Rounds'?roundsView(s):tab==='Service'?shopView(s):tab==='History'?logView(s):tab==='Plant'?'<div id="plant"></div>':
    heading('Public address')+info('Recorded announcements for guests.')+
    Object.entries({welcome:'Boarding instructions',items:'Stow loose articles',wait:'Temporary delay',exit:'Welcome back',last:'Queue closed'}).map(([k,v])=>button('pa',v,k)).join('')+
    heading('Local microphone')+info('Record up to 12 seconds. Playback stays in this browser. No upload or saved file.')+button('mic',pa.recording?'Stop and play':'Record announcement')+
    heading('Hand signals')+button('nod',s.handSignal&&s.confirmedAt!=null?'✓ Acknowledged':'Acknowledge signal · N')
   body.scrollTop=old
  }
  if($('duration')&&s.tech&&['enroute','working'].includes(s.tech.stage))$('duration').textContent=Math.max(0,Math.ceil(s.tech.until-s.time))+' s remaining'
  if($('plant')&&value!==Math.floor(s.time*4)){
   value=Math.floor(s.time*4)
   const c=s.plc,a=s.pneumatics
   $('plant').innerHTML=heading('Control rack')+row('Scan · 60 Hz',c.scans)+row('Safety relay',c.k2?'ON':'OFF')+row('Terminal',c.link?'LINKED':'NO LINK')+row('Input word',c.inputs.toString(2).padStart(5,'0'))+row('Output word',c.out.toString(2).padStart(7,'0'))+row('Seat contacts',c.closed.toString(2).padStart(12,'0'))+row('Lock contacts',c.locked.toString(2).padStart(12,'0'))+
   heading('Air plant')+row('Ambient',f(a.ambient))+row('Receiver',f(a.receiver))+row(s.drop?'Turbo tank':'Shot tank',f(a.tank))+row('Full charge equivalents',a.used.toFixed(2))+
   s.comps.map((c,i)=>row('Compressor '+(i+1),Math.round(c.temp)+' °F · '+a.starts[i]+' starts')).join('')+
   heading('Output changes')+c.edges.slice(0,5).map(e=>row(e.at.toFixed(2)+' s',e.bits.toString(2).padStart(7,'0'))).join('')
  }
 }
 $('bookToggle').onclick=()=>open(box.hidden?(get().shop.job?'Service':'Rounds'):null)
 $('bookClose').onclick=()=>open(null)
 $('bookSpeed').onclick=()=>{$('timeScale').value=({1:'3',3:'6',6:'1'})[$('timeScale').value];paint()}
 box.addEventListener('click',event=>{
  const b=event.target.closest('[data-op]')
  if(!b)return
  const s=get(),k=b.dataset.op,v=b.dataset.arg
  if(k==='tab'){open(v);return}
  if(io.blocked())return
  note('')
  if(k==='pa'){
   if(!io.enabled())return note('Enable sound first.')
   pa.play(v).then(()=>{if(get()===s){announce(s,v);note('Announcement playing.')}}).catch(()=>note('Audio unavailable.'))
  }else if(k==='mic'){
   if(!io.enabled())return note('Enable sound first.')
   pa.mic(note)
  }else if(k==='nod')note(acknowledge(s)?'Acknowledged.':'No new signal in view.')
  else if(k==='lights')s.action('lights')
  else if(k==='phone')io.phone()
  else if(k==='rotate'){
   if(s.role!=='operator'||!s.run||s.count||s.phase!=='idle'||s.bar||s.gate||!s.magnet||s.done||s.stop)return note('Wait for an empty station and locked load gate.')
   s.roster=roster(s.roster.index+1);s.crewPace=s.roster.pace;note('Relief attendant on duty.')
  }else if(['visit','measure','fit','take','sign'].includes(k)){
   work(s,k,v);note(s.shop.note)
  }else{rounds(s,k,v);note(s.duty.note)}
  paint()
 })
 window.addEventListener('pagehide',()=>{if(get().duty)store(get());pa.silence()})
 return {paint,open,stop:pa.silence,start(s,role,expert){
  restore(s);prior=null;saved=0
  s.roster=roster(Number(s.drop));s.crewPace=s.roster.pace
  s.expert=expert??$('expert').checked
  startPost(s,role,$('workPick').value)
  open(role==='maintenance'?'Service':s.duty.stage==='opening'?'Rounds':null)
 }}
}
function roster(i){
 const index=i%3
 return {index,name:['Alex','Jess','Sam'][index],pace:[1.45,1.58,1.34][index],delay:[0,-.35,.75][index]}
}
