import pages from './pa/messages.json'
import {jobs} from './service.js'
import {controls,lampKey} from './hardware.js'
import {recordings} from './recordings.js'
import {soundscape} from './sound.js'
// Demon Drop app shell: shift selection, the operator console, the
// attendant's platform panel, the career clock and the render loop.
import '../index.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {clock} from '../../engine/park.js'
import {newShift} from './shift.js'
import {view} from './view.js'
import {carPose,geo} from './sim.js'
import {demonDrop} from './ride.js'
import {consoleHTML,consoleCSS,lamps} from './console.js'

const id=k=>document.getElementById(k)
const roles=id('roles'),canvas=id('scene'),v=view(canvas)
let sim=newShift({role:'staff',hour:11,crowd:.8}),role='staff',started=false,paused=false,speed=1
const debug=new URLSearchParams(location.search).has('debug')

// ---- Shift selection.
function startShift(job,over={}){
 const pick=k=>id(k).value
 const passenger=job==='guest'
 if(passenger){job='staff';id('manualService').checked=false}
 soundBank.silence()
 enableKey=enableLatch=false
 roles.close();started=true;paused=false;zoom(false);soundBank.start();id("overlay").hidden=true
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job
 sim=newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),day:over.day||{}})
 sim.onEvent=sound;sim.reducedMotion=id('steady').checked;sim.manualService=job!=='attendant'&&id('manualService').checked
 v.setMode(passenger?'guest':job==='staff'?'tower':'post');syncViews()
 id('job').textContent=passenger?'Guest':{operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}[job]
 id('opPanel').hidden=job==='attendant';id('attPanel').hidden=job!=='attendant';id('feed').hidden=job!=='attendant'
 releaseDesk();page='login'
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
id('newShift').onclick=()=>roles.showModal()
id('cancelShift').onclick=()=>roles.close()
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('help').onclick=()=>{releaseDesk();releaseEnable();id('guide').showModal()}
id('pause').onclick=()=>{paused=!paused;releaseDesk();releaseEnable();id('overlay').hidden=!paused}
id('resume').onclick=()=>{paused=false;id('overlay').hidden=true}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}

// ---- Career.
function takePost(tower,job){
 sim.handover();role=job;sim.role=job;enableKey=enableLatch=false;v.setMode('post');syncViews()
 sim.manualService=job!=='attendant'&&id('manualService').checked
 if(sim.tech)sim.tech.manual=sim.manualService
 id('job').textContent={operator:'Operator',attendant:'Load attendant'}[job]
 id('opPanel').hidden=job==='attendant';id('attPanel').hidden=job!=='attendant';id('feed').hidden=job!=='attendant'
 releaseDesk()
}
// A relief can take over when no car in the station holds guests.
const postFree=s=>s.held.length>0&&!s.held.some(c=>c.seats.some(x=>x.p))&&!s.marker
const dayDone=s=>s.closing&&s.closed&&!s.weatherHold&&!s.cars.some(c=>c.seats.some(x=>x.p))
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree,getSim:()=>sim,roles,ride:demonDrop.id,dayDone})

// ---- Operator console: the 3D desk. The station view and the angled
// render beside it are the same model; both are worked by pointing at it.
id('consoleMount').innerHTML=consoleHTML
document.head.insertAdjacentHTML('beforeend','<style>'+consoleCSS+'</style>')
const plate=id('ddPlate'),pressed=new Set()
const soundBank=soundscape()
recordings(id,soundBank)
function zoom(state){
 id('opPanel').classList.toggle('zoom',state)
 id('deskZoom').setAttribute('aria-pressed',String(state))
 id('deskZoom').textContent=state?'Return to station':'Enlarge panel'
}
let muted=false
id('mute').onclick=()=>{
 muted=!muted
 if(muted)soundBank.silence()
 id('mute').setAttribute('aria-pressed',String(muted))
 id('mute').textContent=muted?'Unmute':'Mute'
}
id('coaching').onclick=()=>{
 const active=document.body.classList.toggle('expert')
 id('coaching').setAttribute('aria-pressed',String(active))
 id('coaching').textContent=active?'Show tips':'Expert'
}
id('broadcast').onclick=()=>{if(!paused&&role==='operator')sim.announce(id('pageText').value)}
id('deskZoom').onclick=()=>zoom(!id('opPanel').classList.contains('zoom'))
// The side render of the desk duplicates the 3D desk in the Post view.
// Auto hides it there and shows it in the other views; Always and Hidden
// override. The choice is kept between visits.
const deskModes=['auto','on','off'],deskNames={auto:'Panel: Auto',on:'Panel: Always',off:'Panel: Hidden'}
let deskMode=deskModes.includes(localStorage.getItem('ddDeskPanel'))?localStorage.getItem('ddDeskPanel'):'auto'
function deskShown(){return deskMode==='on'||deskMode==='auto'&&v.mode!=='post'}
function syncDesk(){
 id('opPanel').classList.toggle('deskHidden',!deskShown())
 id('deskShow').textContent=deskNames[deskMode]
}
id('deskShow').onclick=()=>{
 deskMode=deskModes[(deskModes.indexOf(deskMode)+1)%3]
 try{localStorage.setItem('ddDeskPanel',deskMode)}catch{}
 syncDesk()
}
screenTools({stage:document.querySelector('main'),side:document.querySelector('aside'),consoles:[],low:true,before(){releaseDesk();releaseEnable()}})
// Track contacts independently, so lifting one finger never releases another.
// Keep short taps visible even if both events arrive in the same render frame.
const contacts=new Map(),pulses=new Map(),drags=new Map()
let pvUntil=0,page='login',deniedUntil=0
function releaseDesk(){
 contacts.clear();pulses.clear();drags.clear()
 pvUntil=deniedUntil=0
}
function down(id,c){
 const key=lampKey(c)
 contacts.set(id,key)
 pulses.set(key,performance.now()+115)
}
// Only a real hold or a completed click grants touch access, never a visual pulse.
const enabled=()=>role==='operator'&&sim.power&&!paused&&([...contacts.values()].includes('pv')||performance.now()<pvUntil)
function activate([name,,,,type,,k]){
 if(role!=='operator'||paused)return
 const sound=type==='stop'||type==='dome'?'mushroom':type==='key'||type==='tag'||type==='lock'?'selector':'button'
 soundBank.play(sound)
 if(name==='pv'){pvUntil=performance.now()+10000;return}
 if(sim.command(name,k))sim.commandAt=sim.time
}
function touch(hit){
 if(!hit.go)return
 if(enabled()){deniedUntil=0;page=hit.go;soundBank.play('button');if(performance.now()<pvUntil)pvUntil=performance.now()+10000}
 else deniedUntil=performance.now()+2500
}
// Shift information is separate from the physical PanelView.
for(const [key,[symptom,part]] of Object.entries(jobs)){
 id('parts').add(new Option(part,key))
 id('scenario').add(new Option(symptom,key))
}
id('scenario').add(new Option('Toggle control power','power'))
id('inject').onclick=()=>{
 if(careerMode.active||paused)return
 const code=id('scenario').value
 if(code==='power'){sim.setPower(!sim.power);return}
 const c=sim.held.find(c=>c.seats.some(x=>x.closed))
 if(code==='short'){
  sim.forceShort=true
  sim.radio.unshift({from:'Scenario',text:'Next cabin to enter the brakes will stop short.'})
 }else if(code==='prox'){
  if(c)sim.raise(code,{car:c.id,seat:c.seats.findIndex(x=>x.closed)})
  else sim.radio.unshift({from:'Scenario',text:'Wait for a closed harness in the station.'})
 }else sim.raise(code)
}
id('repair').onclick=()=>{if(!paused)sim.repair(id('parts').value)}
id('manualService').onchange=e=>{
 sim.manualService=e.target.checked
 if(sim.tech)sim.tech.manual=sim.manualService
}
id('steady').onchange=e=>sim.reducedMotion=e.target.checked
id('handover').onclick=()=>{if(!paused)sim.handover()}
const repeatButtons=['repeatLoad','repeatUnload']
repeatButtons.forEach((key,side)=>id(key).onclick=()=>{if(!paused&&role==='operator')sim.repeatSignal(side)})
id('evac').onclick=()=>{if(!paused)sim.clearStranded()}
id('measure').onclick=()=>!paused&&sim.decideHeight('measure')
id('assist').onclick=()=>!paused&&sim.resolveGuest('assist')
id('offload').onclick=()=>!paused&&sim.resolveGuest('unload')
function paintWorkshop(s){
 if(!id('workshop').open)return
 const t=s.tech
 id('fleet').textContent=s.cars.map(c=>'V'+(c.id+1)+'   '+(c.mode==='held'?'Bay '+(c.slot+1):c.sec==='right'?'Transfer':c.sec==='track'?c.mode:c.sec)+'   ·   '+(c.cycles||0)+' trips'+(s.tested.has(c.id)?'  ✓ '+s.testSeats.get(c.id).filter(Boolean).length+'/4 tested':'')).join('\n')
 repeatButtons.forEach((key,i)=>{
  const a=s.crews[i]
  id(key).disabled=role!=='operator'||!a.enable||!a.signal||a.signal==='stop'
 })
 id('equipment').textContent='Cycles since service · gate in '+s.gateWear.entry+' / out '+s.gateWear.exit+
  '\nTyre banks · pickup '+s.bankWear.pickup+' / reverse '+s.bankWear.reverse+
  '\nProperty · '+s.binItems.length+' stored · '+s.recovered+' returned · '+s.lostFound.length+' unclaimed'
 id('workOrder').textContent=t?t.f.text+'\n'+t.phase+' · '+(t.phase==='Inspect'&&t.manual&&s.time>=t.until?'Choose a repair':Math.max(0,Math.ceil(t.until-s.time))+' s'):
  s.proofPending?s.proving?'Proof run · vehicle '+(s.proving.id+1):'Empty proof run due':'No open work orders'
 id('historyText').textContent=s.faults.slice(-4).reverse().map(f=>Math.floor(f.at)+' s · '+f.text+' · '+(f.active?'open':'cleared')).join('\n')
 id('repair').disabled=!t||!t.manual||t.phase!=='Inspect'||t.until>s.time
 id('evac').disabled=!s.tripped||!s.cars.some(c=>c.supervised&&c.waiting>=180)
 id('inject').disabled=!!careerMode.active
}
function paintConsole(s){
 paintWorkshop(s)
 const now=performance.now()
 pressed.clear()
 for(const key of contacts.values())pressed.add(key)
 for(const [key,until] of pulses)if(until>now)pressed.add(key);else pulses.delete(key)
 const L=lamps(s)
 const keyed={mode:s.mode==='manual',parkKey:s.parkEnable,lockout:s.lockout,estop:s.estop}
 const changed=v.updateDesk(s,L,keyed,pressed,page,{enabled:enabled(),denied:performance.now()<deniedUntil})
 v.renderPanel(plate,changed)
 const log=s.radio.slice(0,4).map(r=>'<li><b>'+r.from+'</b> · '+r.text+'</li>').join('')
 if(id('radioLog').dataset.v!==log){id('radioLog').innerHTML=log;id('radioLog').dataset.v=log}
}
// Pointer on a view of the desk: the station canvas or the side panel.
function deskInput(el,pickAt,{look}={}){
 const at=e=>{
  if(paused||role!=='operator'&&!(role==='attendant'&&el===canvas))return null
  const r=el.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2
  return role==='attendant'?v.platformHit(x,y,sim):pickAt(x,y)
 }
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  el.setPointerCapture(e.pointerId)
  const hit=at(e)
  // A stop takes effect on contact. Pulling it out requires a separate click.
  const trip=hit?.control?.[0]==='estop'&&!sim.estop
  drags.set(e.pointerId,{x:e.clientX,y:e.clientY,hit,trip})
  if(hit?.action){
   if(hit.action==='hold'){syncEnable();sound('button')}
   if(hit.action==='stop'&&!sim.crew.stop){
    drags.get(e.pointerId).trip=true;sim.attendantStop(0)
   }
   return
  }
  if(trip)activate(hit.control)
  if(hit?.screen)touch(hit)
  else if(hit)down(e.pointerId,hit.control)
 })
 el.addEventListener('pointermove',e=>{
  const drag=drags.get(e.pointerId)
  if(!drag){const h=at(e);el.style.cursor=h&&(h.control||h.go||h.action)?'pointer':'';el.title=h?.label||'';return}
  if(look&&(!drag.hit||drag.hit.action&&!['stop','hold'].includes(drag.hit.action))){
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(drag.hit&&Math.hypot(dx,dy)<5)return
   drag.hit=null;look(dx,dy)
  }
  drag.x=e.clientX;drag.y=e.clientY
 })
 function release(e){
  const drag=drags.get(e.pointerId),control=drag?.hit?.control
  contacts.delete(e.pointerId);drags.delete(e.pointerId)
  const hit=drag?.hit
  if(hit?.action==='hold')syncEnable()
  if(e.type==='pointerup'&&hit?.action&&!drag.trip&&at(e)?.action===hit.action){
   if(hit.action==='summit'){v.setMode('summit');syncViews()}
   if(hit.action==='zone')sim.attendTo(0,'zone')
   if(hit.action==='entry')sim.gate('entry')
   if(hit.action==='stop'&&sim.crew.stop)sim.attendantStop(0)
   if(hit.k!=null)check(hit.k,hit.i)
  }
  if(e.type==='pointerup'&&control&&!drag.trip&&at(e)?.control===control)activate(control)
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,release)
}
deskInput(plate,(x,y)=>v.pickPanel(x,y))
id('callMaint').onclick=()=>{
 if(sim.tech)sim.radio.unshift({at:sim.time,from:'Maint',text:'Still working the '+sim.tech.f.id+' fault.'})
 else if(!sim.callTech())sim.radio.unshift({at:sim.time,from:'Maint',text:'Nothing on our board. Call back if it faults.'})
}

// ---- Attendant panel: three cars of four seats.
function paintSeats(s){
 const html=[0,1,2].map(k=>{
  const c=s.stationCars[k]
  const head='<div class="carhead">Position '+(k+1)+(c?' · car '+(c.id+1):' · no car')+'</div>'
  if(!c)return '<div class="car">'+head+'</div>'
  return '<div class="car">'+head+'<div class="seats">'+c.seats.map((x,i)=>{
   const who=x.p?(x.p.rode?'Off':x.sit<1?'Boarding':'Seated'):'Empty'
   const state=x.locked?(x.closed?'Down':'Not down'):'Open'
   const can=mine.includes(i)&&!s.releasing(c)&&!x.checked&&(!x.p||x.locked&&x.sit>=1&&!x.p.rode)
   return '<button class="seat'+(x.checked?' done':'')+(x.issue?' issue':'')+'" data-check="'+k+','+i+'" '+(can?'':'disabled')+' title="'+(x.issue||'')+'"><b>'+(i+1)+'</b>'+who+'<br>'+state+'</button>'
  }).join('')+'</div></div>'
 }).join('')
 if(id('seats').dataset.v!==html){id('seats').innerHTML=html;id('seats').dataset.v=html}
 const incident=s.incident
 id('incident').hidden=!incident||!mine.includes(incident.seat)
 if(incident){
  id('guestText').textContent='Position '+(incident.car.slot+1)+' · Seat '+(incident.seat+1)+' · '+(incident.awaitRelease?'Waiting for operator release':incident.reason)
  id('assist').disabled=id('offload').disabled=incident.awaitRelease
 }
 const m=s.marker
 id('gateEntry').classList.toggle('on',s.entry);id('gateExit').classList.toggle('on',s.exit)
 id('gateEntry').textContent=(s.entry?'Close':'Open')+' entry gates · G';id('gateExit').textContent='Exit gates '+(s.exit?'open':'closed')+' · unload side'
 // ENABLE only holds in the safe zone; walking out lets go of it.
 if(enableLatch&&!s.crew.enable)enableLatch=false
 id('enable').classList.toggle('on',s.crew.enable);id('enable').textContent=(s.crew.enable?'Holding ENABLE':'Hold ENABLE')+' · N'
 id('toZone').disabled=s.inZone(0);id('toZone').textContent=s.inZone(0)?'In the safe zone':'Go to safe zone · Z'
 id('attStop').classList.toggle('on',s.crew.stop);id('attStop').textContent=(s.crew.stop?'Pull out E-STOP':'E-STOP')+' · X'
 id('markerBox').hidden=!m||m.at==null
 if(m)id('markerText').textContent='At the '+demonDrop.minHeight+' in marker: '+(m.measured?m.p.heightIn+' inches':heightText(m.p.heightIn))
 const feed=s.feed.slice(0,6).map(f=>'<li>'+(f.who?'<b>'+f.who+'</b> · ':'')+f.text+'</li>').join('')
 if(id('feed').dataset.v!==feed){id('feed').innerHTML=feed;id('feed').dataset.v=feed}
}
function heightText(inches){
 const d=inches-demonDrop.minHeight
 return d<=-2?'head clearly below the bar':d===-1?'top of head about an inch under the bar':d===0?'head just touches the bar':d===1?'head just clears the bar':'head well above the bar'
}
id('seats').onclick=e=>{const b=e.target.closest('[data-check]');if(b){const [k,i]=b.dataset.check.split(',').map(Number);check(k,i)}}
// The load attendant checks seats 3 and 4 of each car: they walk to the car
// and check on arrival. The unload-side partner checks seats 1 and 2.
const mine=[2,3]
function check(k,i){
 if(role!=='attendant'||paused||!mine.includes(i))return
 sim.attendTo(0,{k,i})
}
// K: the next of your seats that still needs checking, front car first.
function checkNext(){
 for(const k of [0,1,2]){const c=sim.stationCars[k];if(!c||sim.releasing(c))continue;const i=mine.find(i=>!c.seats[i].checked&&(!c.seats[i].p||c.seats[i].locked&&c.seats[i].sit>=1&&!c.seats[i].p.rode));if(i!=null)return check(k,i)}
}
let enableKey=false,enableLatch=false
function releaseEnable(){
 enableKey=enableLatch=false
 if(role==='attendant')sim.enableHold(0,false)
}
const syncEnable=()=>{if(role==='attendant'&&!paused)sim.enableHold(0,enableKey||enableLatch||[...drags.values()].some(d=>d.hit?.action==='hold'))}
id('toZone').onclick=()=>{if(role==='attendant'&&!paused)sim.attendTo(0,'zone')}
id('enable').onclick=()=>{if(role==='attendant'&&!paused&&sim.inZone(0)){enableLatch=!enableLatch;syncEnable()}}
id('attStop').onclick=()=>{if(role==='attendant'&&!paused)sim.attendantStop(0)}
const signal=k=>{if(role==='attendant'&&!paused)sim.handSignal(k)}
id('thumbs').onclick=()=>signal('clear');id('fist').onclick=()=>signal('fist');id('stopSig').onclick=()=>signal('stop')
id('gateEntry').onclick=()=>role==='attendant'&&!paused&&sim.gate('entry');id('gateExit').onclick=()=>role==='attendant'&&!paused&&sim.gate('exit')
id('admit').onclick=()=>role==='attendant'&&!paused&&sim.decideHeight('admit');id('refuse').onclick=()=>role==='attendant'&&!paused&&sim.decideHeight('refuse')

// ---- Keyboard.
const shortcuts=new Map(controls.map(c=>[c[5].toLowerCase(),c]))
addEventListener('keydown',e=>{
 if(e.target.closest?.('input,select,textarea')||document.querySelector('dialog[open]'))return
 const k=e.key.toLowerCase()
 if(k==='escape'){zoom(false);return}
 if(paused&&k!==' ')return
 if(role==='operator'){
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  const control=shortcuts.get(k)
  if(control){
   down(k,control)
   if(k==='p')soundBank.play('button')
   else activate(control)
   return
  }
  if(k==='t')id('callMaint').click()
 }
 if(role==='attendant'){
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(k==='k')checkNext()
  if(k==='g')sim.gate('entry')
  if(k==='z')sim.attendTo(0,'zone')
  if(k==='n'){enableKey=true;syncEnable()}
  if(k==='x')sim.attendantStop(0)
  if(k==='h')signal('clear');if(k==='j')signal('fist');if(k==='s')signal('stop')
  if(k==='i')sim.decideHeight('admit');if(k==='r')sim.decideHeight('refuse')
 }
 if(k===' '){e.preventDefault();id('pause').click()}
})
addEventListener('keyup',e=>{const k=e.key.toLowerCase();contacts.delete(k);if(k==='n'){enableKey=false;syncEnable()}})
addEventListener('blur',()=>{releaseDesk();releaseEnable()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  releaseDesk();releaseEnable();soundBank.update(sim,v.cam,true,true)
 }
})

// ---- Views and camera.
const cars=id('viewCar'),seats=id('viewSeat')
for(let i=0;i<6;i++)cars.add(new Option('Vehicle '+(i+1),String(i)))
cars.onchange=seats.onchange=()=>v.track(cars.value===''?null:Number(cars.value),Number(seats.value))
id('platformView').onchange=e=>{v.platform=e.target.value;v.setMode('platform')}
function syncViews(){
 const guest=v.mode==='guest',follow=['ride','follow'].includes(v.mode)
 for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v.mode))
 document.body.classList.toggle('passenger',guest&&role==='staff')
 if(role==='staff')id('job').textContent=guest?'Guest':'Watching the crew'
 id('paSection').hidden=role!=='operator'
 id('ticket').hidden=!guest;cars.hidden=seats.hidden=!follow
 const atPlatform=role==='attendant'&&v.mode==='platform'
 id('platformView').hidden=!atPlatform
 id('cameraChoice').hidden=!guest&&!follow&&!atPlatform
 if(!follow){cars.value='';seats.value='0'}
 syncDesk()
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{v.setMode(b.dataset.view);syncViews()}
deskInput(canvas,(x,y)=>v.pick(x,y),{look:(dx,dy)=>v.drag(dx,dy)})
canvas.onwheel=e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:.93)}

function sound(name){if(!muted)soundBank.play(name,sim)}
// ---- Status line.
function status(s){
 if(v.mode==='guest'){
  const a=v.guest
  id('ticket').textContent=!a?(s.closed?'Closed':'Waiting for arrivals'):a.phase+(a.c?' · Vehicle '+(a.c.id+1)+' · Seat '+(a.i+1):'')
 }
 if(v.tracked)cars.options[0].text='Auto · V'+(v.tracked.id+1)
 const message=s.pa&&s.time<s.pa.until?pages[s.pa.key]:''
 id('caption').hidden=!message
 if(id('caption').textContent!==message)id('caption').textContent=message

 const held=s.held,seats=held.flatMap(c=>c.seats),riders=seats.filter(x=>x.p),toSend=riders.filter(x=>!x.p.rode)
 const op=role==='operator'
 let title='Running',hint=''
 if(!s.power){title='Control power lost';hint='Restore control power in the sandbox scenarios.'}
 else if(s.tripped){
  title='Emergency stop'
  if(!op)hint=s.crew.stop&&role==='attendant'?'Pull out your E-STOP (X).':'The operator is resetting the ride.'
  else if(s.estop)hint='Pull out the ESTOP (X).'
  else if(s.lockout)hint='Turn the E-STOP LOCKOUT off (L).'
  else if(!s.parkEnable)hint='Turn PARK RIDE ENABLE on (K).'
  else if(!s.canReset)hint='Waiting for the '+(s.crews[0].stop?'load':'unload')+' side E-STOP to be released.'
  else hint='Press EMERGENCY RESET (F).'
 }
 else if(s.weatherHold){title='Weather hold';hint='Lightning in the area. Release the loaded cars so the guests come off, and do not dispatch until Park Ops lifts the hold.'}
 else if(!s.parkEnable){title='Ride disabled';hint=op?'Turn the PARK RIDE ENABLE key on (K).':''}
 else if(!s.rideOn||!s.stationOn){title='Stopped';hint=op?'RIDE START (Z) and STATION START (V).':'The ride is stopped.'}
 else if(s.tech?.manual&&s.tech.phase==='Inspect'){title='Inspection';hint='Select a repair under Shift log & maintenance.'}
 else if(s.alarm){title='Alarm';hint=op?'Check the PanelView, then ACKNOWLEDGE (A).':'The operator has an alarm.'}
 else if(s.faults.some(f=>f.active&&f.id!=='wind')){title='Fault';hint=s.tech?'Maintenance is working on it.':'Call maintenance.'}
 else if(s.mode!=='auto'){title='Manual mode';hint=op?'Turn OPERATION MODE to AUTO (O) to dispatch.':''}
 else if(s.incident){const m=s.incident;title='Guest assistance · position '+(m.car.slot+1);hint=m.awaitRelease?(op?'Press RESTRAINT RELEASE ('+'QWE'[m.car.slot]+') for this position.':'Waiting for the operator to release the harnesses.'):op?'Hold dispatch. Wait for the attendants.':m.reason}
 else if(s.proofRun){title='Empty proof run';hint=s.signal==='clear'?'Dispatch the empty cars in order.':s.proving?'Waiting for vehicle '+(s.proving.id+1)+' to return. Cycle the cars ahead of it.':'Check empty seats and give the all-clear.'}
 else if(!held.length){title='Waiting for cars';hint='The next cars are on their way back from the tower.'}
 else if(s.arriving&&!riders.some(x=>!x.p.rode)){title='Cars pulling in';hint='Keep the gates closed until every car has stopped in its position.'}
 else if(riders.some(x=>x.p.rode)){title='Unloading';hint=s.heldUp?(op?'A fault is holding the next car. Press RESTRAINT RELEASE (Q, W, E) for the cars already in.':'A fault is holding the next car. The operator releases the cars already in.'):s.held.length<3||s.held.some(c=>c.fresh)?'The harnesses release on their own once all three cars are stopped in the station.':op?'The attendant opens the exit gates. RESTRAINT RELEASE (Q, W, E) opens a car still locked.':'The unload attendant opens the exit gates.'}
 else if(s.testsLeft&&!riders.length){title='Opening test cycles';hint=(s.testCycles-s.testsLeft)+' of '+s.testCycles+' cars cycled empty. '+(s.signal==='clear'?(op?'Dispatch the checked empty cars.':'The operator sends the empty cars.'):op?'Wait for the attendants to check the empty seats and give the all clear.':'Pull every empty harness down, check it, then hold ENABLE and give the thumbs up.')}
 else if(s.clearing){title='Last riders returning';hint=s.signal==='clear'?'Dispatch the checked empty cars to clear the station.':op?'Wait for the attendant to check the empty cars.':'Check every empty seat, then give the all clear.'}
 else if(!toSend.length){title=s.closed?'Closed':'Station empty';hint=s.closed?'All riders have left the station.':op?'Release any car still locked so the next groups can board.':(s.entry?'':'Open the entry gates (G) for the next groups.')}
 else if(role==='attendant'&&s.boarding&&!s.entry){title='Guests waiting';hint='Reopen the entry gates (G) to finish boarding.'}
 else if(s.marker?.at!=null){title='Height marker';hint=role==='attendant'?'Decide at the marker: I rides, R too short.':'The attendant is measuring a guest.'}
 else if(toSend.some(x=>x.sit<1)||s.boarding){title='Boarding';hint='Guests are taking their seats and pulling the harnesses down.'}
 else if(s.entry||s.exit){title='Gates open';hint=role==='attendant'?'Close the entry gates (G) and wait for the unload side.':'The attendant closes the gates.'}
 else if(s.sensed.entry||s.sensed.exit){title='Gates closing';hint='Waiting for the gate switches.'}
 else if(!s.checkedAll()){title='Restraint check';hint=role==='attendant'?(s.checkedSide(0)?(s.inZone(0)?(s.crew.enable?'Thumbs up (H); your partner is still checking the unload side.':'Hold ENABLE (N) and give the thumbs up (H).'):'Your seats are done: go back to your safe zone (Z).'):'Check seats 3 and 4 of every car (K, or click).'):'The attendants are checking the harnesses.'}
 else if(s.signal!=='clear'||!s.sensed.enables.every(Boolean)){title='Waiting for the all clear';hint=role==='attendant'?(s.checkedSide(0)?(s.inZone(0)?(s.crew.enable?'Thumbs up (H) to the operator.':'Hold ENABLE (N), then thumbs up (H).'):'Go back to your safe zone (Z).'):'Check seats 3 and 4 of every car (K, or click).'):'Both attendants return to their safe zones, hold ENABLE and give the thumbs up.'}
 else{title='Ready to dispatch';hint=op?'DISPATCH CAR 1, then 2, then 3 (keys 1, 2, 3).':'The operator sends the cars.'}
 id('title').textContent=title;id('hint').textContent=hint
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const moving=v.tracked||['drop','top','lift','right'].map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)
 if(!moving){id('carNo').textContent='–';id('height').textContent=id('speedo').textContent='0'}
 if(moving){const p=carPose(moving);id('carNo').textContent=moving.id+1;id('height').textContent=Math.round((p.y-geo.lowY)*3.281);id('speedo').textContent=Math.round(moving.v*2.237)}
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&!careerMode.blocked()&&!document.querySelector('dialog#roles[open],dialog#guide[open]')){
  sim.tick(dt*speed)
  careerMode.step()
 }
 paintConsole(sim)
 if(role==='attendant')paintSeats(sim)
 const frozen=paused||document.hidden||!!document.querySelector('dialog[open]')
 soundBank.update(sim,v.cam,muted||frozen,frozen,speed)
 v.draw(sim,role)
 status(sim)
 requestAnimationFrame(frame)
}
if(debug)window.__dd={get sim(){return sim},view:v,startShift,get desk(){return {page,enabled:enabled(),denied:performance.now()<deniedUntil}}}
roles.showModal()
requestAnimationFrame(frame)
