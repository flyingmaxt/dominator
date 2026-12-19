import {splash} from './hardware.js'
import {soundscape} from './sound.js'
// Demon Drop app shell: shift selection, the operator console, the
// attendant's platform panel, the career clock and the render loop.
import '../index.js'
import {careerScreens} from '../../engine/careerui.js'
import {clock} from '../../engine/park.js'
import {newShift} from './shift.js'
import {view} from './view.js'
import {carPose,geo} from './sim.js'
import {demonDrop} from './ride.js'
import {consoleHTML,consoleCSS,lamps,panelView} from './console.js'

const id=k=>document.getElementById(k)
const roles=id('roles'),canvas=id('scene'),v=view(canvas)
let sim=newShift({role:'staff',hour:11,crowd:.8}),role='staff',started=false,paused=false,speed=1
const pvHeld=new Set()
const debug=new URLSearchParams(location.search).has('debug')

// ---- Shift selection.
function startShift(job,over={}){
 const pick=k=>id(k).value
 roles.close();started=true;paused=false;pvUntil=0;zoom(false);soundBank.start();id("overlay").hidden=true
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job
 sim=newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),day:over.day||{}})
 sim.onEvent=sound
 v.setMode(job==='staff'?'tower':'post');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}[job]
 id('opPanel').hidden=job==='attendant';id('attPanel').hidden=job!=='attendant';id('feed').hidden=job!=='attendant'
 pvHeld.clear();pv.page='login'
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
id('newShift').onclick=()=>roles.showModal()
id('cancelShift').onclick=()=>roles.close()
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('help').onclick=()=>id('guide').showModal()
id('pause').onclick=()=>{paused=!paused;id('overlay').hidden=!paused}
id('resume').onclick=()=>{paused=false;id('overlay').hidden=true}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}

// ---- Career.
function takePost(tower,job){
 role=job;sim.role=job
 id('job').textContent={operator:'Operator',attendant:'Load attendant'}[job]
 id('opPanel').hidden=job==='attendant';id('attPanel').hidden=job!=='attendant';id('feed').hidden=job!=='attendant'
 pvHeld.clear()
}
// A relief can take over when no car in the station holds guests.
const postFree=s=>s.held.length>0&&!s.held.some(c=>c.seats.some(x=>x.p))&&!s.marker
const dayDone=s=>s.closing&&s.closed&&!s.weatherHold&&!s.cars.some(c=>c.seats.some(x=>x.p))
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree,getSim:()=>sim,roles,ride:demonDrop.id,dayDone})

// ---- Operator console, after the photograph of the real panel.
id('consoleMount').innerHTML=consoleHTML
document.head.insertAdjacentHTML('beforeend','<style>'+consoleCSS+'</style>')
const plate=id('ddPlate'),pressed=new Set()
const soundBank=soundscape()
id('pvScreen').style.setProperty('--logo','url('+splash()+')')
function zoom(state){
 id('opPanel').classList.toggle('zoom',state)
 id('deskZoom').setAttribute('aria-pressed',String(state))
 id('deskZoom').textContent=state?'Return to station':'Enlarge panel'
}
id('deskZoom').onclick=()=>zoom(!id('opPanel').classList.contains('zoom'))
const contact=e=>{const b=e.target.closest('button');if(b)pressed.add(b.dataset.lamp||b.dataset.cmd)}
id('ddc').addEventListener('pointerdown',contact)
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>pressed.clear())
function press(k,arg){
 if(role!=='operator'||paused)return
 soundBank.play('button')
 const token=k+(arg??'')
 pressed.add(token);setTimeout(()=>pressed.delete(token),140)
 if(sim.command(k,arg)){sim.commandAt=sim.time}
}
for(const b of document.querySelectorAll('#ddc [data-cmd]'))b.onclick=()=>press(b.dataset.cmd,b.dataset.pos==null?undefined:Number(b.dataset.pos))
// PANELVIEW ENABLE is held while touching the screen. With a mouse one hand is
// busy, so a click holds it for five seconds; the P key holds it for real.
let pvUntil=0,deskHold=false
id('pvEnable').onclick=()=>{if(role==='operator'&&!paused)pvUntil=performance.now()+5000}
const enabled=()=>role==='operator'&&!paused&&(pressed.has('pv')||deskHold||pvHeld.size>0||performance.now()<pvUntil)
const pv=panelView(id('pvScreen'),{enabled})
function paintConsole(s){
 const L=lamps(s)
 for(const b of document.querySelectorAll('#ddc [data-lamp]')){
  const st=L[b.dataset.lamp]||{}
  b.classList.toggle('on',!!st.on);b.classList.toggle('flash',!st.on&&!!st.flash)
 }
 id('pvEnable').classList.toggle('held',enabled())
 const keyed={mode:s.mode==='manual',park:s.parkEnable,lockout:s.lockout,estop:s.estop}
 for(const b of document.querySelectorAll('#ddc [data-key]'))b.classList.toggle('on',!!keyed[b.dataset.key])
 keyed.parkKey=keyed.park
 const changed=v.updateDesk(s,L,keyed,pressed,pv.page)
 if(!id('opPanel').hidden)v.renderPanel(plate,changed)
 pv.paint(s)
 const log=s.radio.slice(0,4).map(r=>'<li><b>'+r.from+'</b> · '+r.text+'</li>').join('')
 if(id('radioLog').dataset.v!==log){id('radioLog').innerHTML=log;id('radioLog').dataset.v=log}
}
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
   const can=!s.releasing(c)&&!x.checked&&(!x.p||x.locked&&x.sit>=1&&!x.p.rode)
   return '<button class="seat'+(x.checked?' done':'')+(x.issue?' issue':'')+'" data-check="'+k+','+i+'" '+(can?'':'disabled')+' title="'+(x.issue||'')+'"><b>'+(i+1)+'</b>'+who+'<br>'+state+'</button>'
  }).join('')+'</div></div>'
 }).join('')
 if(id('seats').dataset.v!==html){id('seats').innerHTML=html;id('seats').dataset.v=html}
 const m=s.marker
 id('gateEntry').classList.toggle('on',s.entry);id('gateExit').classList.toggle('on',s.exit)
 id('gateEntry').textContent=(s.entry?'Close':'Open')+' entry gates · G';id('gateExit').textContent=(s.exit?'Close':'Open')+' exit gates · U'
 id('markerBox').hidden=!m
 if(m)id('markerText').textContent='At the '+demonDrop.minHeight+' in marker: '+heightText(m.p.heightIn)
 const feed=s.feed.slice(0,6).map(f=>'<li>'+(f.who?'<b>'+f.who+'</b> · ':'')+f.text+'</li>').join('')
 if(id('feed').dataset.v!==feed){id('feed').innerHTML=feed;id('feed').dataset.v=feed}
}
function heightText(inches){
 const d=inches-demonDrop.minHeight
 return d<=-2?'head clearly below the bar':d===-1?'top of head about an inch under the bar':d===0?'head just touches the bar':d===1?'head just clears the bar':'head well above the bar'
}
id('seats').onclick=e=>{const b=e.target.closest('[data-check]');if(b){const [k,i]=b.dataset.check.split(',').map(Number);check(k,i)}}
function check(k,i){
 if(role!=='attendant'||paused)return
 const r=sim.check(k,i);if(!r)return
 sim.crew.slot=k;sim.crew.seat=i;sim.crew.until=sim.time+2
 sim.feed.unshift({at:sim.time,text:'Car '+(sim.stationCars[k].id+1)+' seat '+(i+1)+': '+r,who:'',heard:false})
}
// K: the next seat that still needs checking, front car first.
function checkNext(){
 for(const k of [0,1,2]){const c=sim.stationCars[k];if(!c||sim.releasing(c))continue;const i=c.seats.findIndex(x=>!x.checked&&(!x.p||x.locked&&x.sit>=1&&!x.p.rode));if(i>=0)return check(k,i)}
}
const signal=k=>{if(role==='attendant'&&!paused)sim.handSignal(k)}
id('thumbs').onclick=()=>signal('clear');id('fist').onclick=()=>signal('fist');id('stopSig').onclick=()=>signal('stop')
id('gateEntry').onclick=()=>role==='attendant'&&sim.gate('entry');id('gateExit').onclick=()=>role==='attendant'&&sim.gate('exit')
id('admit').onclick=()=>role==='attendant'&&sim.decideHeight('admit');id('refuse').onclick=()=>role==='attendant'&&sim.decideHeight('refuse')

// ---- Keyboard.
const keys={x:'estop',l:'lockout',f:'reset',a:'ack',k:'parkKey',o:'mode',z:'rideStart',c:'rideStop',v:'stationStart',b:'stationStop'}
const releaseKeys={q:0,w:1,e:2}
addEventListener('keydown',e=>{
 if(e.target.closest?.('input,select,textarea')||document.querySelector('dialog[open]'))return
 const k=e.key.toLowerCase()
 if(k==='escape'){zoom(false);return}
 if(paused&&k!==' ')return
 if(role==='operator'){
  if(e.repeat&&k!=='p')return
  if(keys[k]){press(keys[k]);return}
  if('123'.includes(k)&&k){press('dispatch',Number(k)-1);return}
  if(k in releaseKeys){press('release',releaseKeys[k]);return}
  if(k==='p')pvHeld.add('key')
  if(k==='t')id('callMaint').click()
 }
 if(role==='attendant'){
  if(k==='k')checkNext()
  if(k==='g')sim.gate('entry');if(k==='u')sim.gate('exit')
  if(k==='h')signal('clear');if(k==='j')signal('fist');if(k==='s')signal('stop')
  if(k==='i')sim.decideHeight('admit');if(k==='r')sim.decideHeight('refuse')
 }
 if(k===' '){e.preventDefault();id('pause').click()}
})
addEventListener('keyup',e=>{if(e.key.toLowerCase()==='p')pvHeld.delete('key')})
addEventListener('blur',()=>{pvHeld.clear();pvUntil=0})

// ---- Views and camera.
function syncViews(){for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v.mode))}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{v.setMode(b.dataset.view);syncViews()}
let drag=null
// In the operator's own view the desk is live: click a control to work it, the
// PanelView to touch it (with PANELVIEW ENABLE held). Dragging looks around.
function deskAt(e){
 if(role!=='operator'||paused)return null
 const r=canvas.getBoundingClientRect()
 return v.pick((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)
}
function useDesk(hit,down){
 if(hit.screen){
  if(!down)return
  if(!hit.go)return
  if(enabled())pv.page=hit.go
  else{const h=id('pvScreen').querySelector('.hint');h?.classList.add('show');setTimeout(()=>h?.classList.remove('show'),1400)}
  return
 }
 const b=[...document.querySelectorAll('#ddc>button')].find(b=>b.getAttribute('aria-label')===hit.label)
 if(!b)return
 if(down){pressed.add(b.dataset.lamp||b.dataset.cmd);if(b.id==='pvEnable')deskHold=true}
 else b.click()
}
let deskHit=null
canvas.onpointerdown=e=>{
 drag={x:e.clientX,y:e.clientY,moved:0};canvas.setPointerCapture(e.pointerId)
 deskHit=deskAt(e);if(deskHit)useDesk(deskHit,true)
}
canvas.onpointermove=e=>{
 if(!drag){const h=deskAt(e);canvas.style.cursor=h&&(h.label||h.go)?'pointer':'';canvas.title=h?.label||'';return}
 drag.moved+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)
 if(!deskHit)v.drag(e.clientX-drag.x,e.clientY-drag.y)
 drag={...drag,x:e.clientX,y:e.clientY}
}
canvas.onpointerup=e=>{
 if(deskHit&&!deskHit.screen){const h=deskAt(e);if(h?.label===deskHit.label)useDesk(deskHit,false)}
 deskHit=null;deskHold=false;drag=null
}
canvas.onwheel=e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:.93)}

function sound(name){soundBank.play(name)}
// ---- Status line.
function status(s){
 const held=s.held,seats=held.flatMap(c=>c.seats),riders=seats.filter(x=>x.p),toSend=riders.filter(x=>!x.p.rode)
 const op=role==='operator'
 let title='Running',hint=''
 if(s.weatherHold){title='Weather hold';hint='Lightning in the area. Release the loaded cars so the guests come off, and do not dispatch until Park Ops lifts the hold.'}
 else if(s.tripped){title='Emergency stop';hint=op?(s.estop?'Pull out the ESTOP (X)':s.lockout?'Turn the E-STOP LOCKOUT off (L)':!s.parkEnable?'Turn PARK RIDE ENABLE on (K)':'EMERGENCY RESET (F)')+', then RIDE START and STATION START.':'The operator is resetting the ride.'}
 else if(!s.parkEnable){title='Ride disabled';hint=op?'Turn the PARK RIDE ENABLE key on (K).':''}
 else if(!s.rideOn||!s.stationOn){title='Stopped';hint=op?'RIDE START (Z) and STATION START (V).':'The ride is stopped.'}
 else if(s.alarm){title='Alarm';hint=op?'Check the PanelView, then ACKNOWLEDGE (A).':'The operator has an alarm.'}
 else if(s.faults.some(f=>f.active&&f.id!=='wind')){title='Fault';hint=s.tech?'Maintenance is working on it.':'Call maintenance.'}
 else if(s.mode!=='auto'){title='Manual mode';hint=op?'Turn OPERATION MODE to AUTO (O) to dispatch.':''}
 else if(!held.length){title='Waiting for cars';hint='The next cars are on their way back from the tower.'}
 else if(riders.some(x=>x.p.rode)){title='Unloading';hint=op?'Press each returned car\'s RESTRAINT RELEASE (Q, W, E for cars 1, 2, 3). The attendant opens the exit gates.':'Open the exit gates (U) once the harnesses are up.'}
 else if(s.clearing){title='Last riders returning';hint=s.signal==='clear'?'Dispatch the checked empty cars to clear the station.':op?'Wait for the attendant to check the empty cars.':'Check every empty seat, then give the all clear.'}
 else if(!toSend.length){title=s.closed?'Closed':'Station empty';hint=s.closed?'All riders have left the station.':op?'Release any car still locked so the next groups can board.':(s.entry?'':'Open the entry gates (G) for the next groups.')}
 else if(s.marker){title='Height marker';hint=role==='attendant'?'Decide at the marker: I rides, R too short.':'The attendant is measuring a guest.'}
 else if(toSend.some(x=>x.sit<1)||s.boarding){title='Boarding';hint='Guests are taking their seats and pulling the harnesses down.'}
 else if(s.entry||s.exit){title='Gates open';hint=role==='attendant'?'Close the gates (G, U).':'The attendant closes the gates.'}
 else if(s.gates.entry||s.gates.exit){title='Gates closing';hint='Waiting for the gate switches.'}
 else if(!s.checkedAll()){title='Restraint check';hint=role==='attendant'?'Check every seat in every car (K, or click).':'The attendant is checking the harnesses.'}
 else if(s.signal!=='clear'){title='Waiting for the all clear';hint=role==='attendant'?'Thumbs up (H) when every seat is checked.':'Watch for the thumbs up.'}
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
 if(!paused&&!careerMode.blocked()&&!document.querySelector('dialog#roles[open]')){
  sim.tick(dt*speed)
  careerMode.step()
 }
 paintConsole(sim)
 if(role==='attendant')paintSeats(sim)
 soundBank.update(sim,v.cam.position,paused||document.hidden||!!document.querySelector('dialog[open]'))
 v.draw(sim,role)
 status(sim)
 requestAnimationFrame(frame)
}
if(debug)window.__dd={get sim(){return sim},view:v,startShift}
roles.showModal()
requestAnimationFrame(frame)
