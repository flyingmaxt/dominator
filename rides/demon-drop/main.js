import {controls,lampKey} from './hardware.js'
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
import {consoleHTML,consoleCSS,lamps} from './console.js'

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
 pvHeld.clear();page='login'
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

// ---- Operator console: the 3D desk. The station view and the straight-on
// render beside it are the same model; both are worked by pointing at it.
id('consoleMount').innerHTML=consoleHTML
document.head.insertAdjacentHTML('beforeend','<style>'+consoleCSS+'</style>')
const plate=id('ddPlate'),pressed=new Set()
const soundBank=soundscape()
function zoom(state){
 id('opPanel').classList.toggle('zoom',state)
 id('deskZoom').setAttribute('aria-pressed',String(state))
 id('deskZoom').textContent=state?'Return to station':'Enlarge panel'
}
id('deskZoom').onclick=()=>zoom(!id('opPanel').classList.contains('zoom'))
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>pressed.clear())
function press(k,arg){
 if(role!=='operator'||paused)return
 soundBank.play('button')
 const token=k+(arg??'')
 pressed.add(token);setTimeout(()=>pressed.delete(token),140)
 if(sim.command(k,arg)){sim.commandAt=sim.time}
}
// PANELVIEW ENABLE is held while touching the screen. With a mouse one hand is
// busy, so a click enables touch for ten seconds, and each touch accepted in
// that time keeps it enabled; the P key holds it for real.
let pvUntil=0,deskHold=false,page='login',deniedUntil=0
const enabled=()=>role==='operator'&&!paused&&(pressed.has('pv')||deskHold||pvHeld.size>0||performance.now()<pvUntil)
// Work one control of the desk: down on press, up on release over the same control.
function operate(c,down){
 const [name,,,,,,k]=c,key=lampKey(c)
 if(role!=='operator'||paused)return
 if(down){pressed.add(key);if(name==='pv')deskHold=true;return}
 if(name==='pv'){pvUntil=performance.now()+10000;soundBank.play('button');return}
 press(name,k)
}
function touch(hit){
 if(!hit.go)return
 if(enabled()){page=hit.go;soundBank.play('button');if(performance.now()<pvUntil)pvUntil=performance.now()+10000}
 else deniedUntil=performance.now()+2500
}
function paintConsole(s){
 const L=lamps(s)
 const keyed={mode:s.mode==='manual',parkKey:s.parkEnable,lockout:s.lockout,estop:s.estop}
 const changed=v.updateDesk(s,L,keyed,pressed,page,{enabled:enabled(),denied:performance.now()<deniedUntil})
 if(!id('opPanel').hidden)v.renderPanel(plate,changed)
 const log=s.radio.slice(0,4).map(r=>'<li><b>'+r.from+'</b> · '+r.text+'</li>').join('')
 if(id('radioLog').dataset.v!==log){id('radioLog').innerHTML=log;id('radioLog').dataset.v=log}
}
// Pointer on a view of the desk: the station canvas or the side panel.
function deskInput(el,pickAt,{look}={}){
 let hit=null,drag=null
 const at=e=>{
  if(role!=='operator'||paused)return null
  const r=el.getBoundingClientRect()
  return pickAt((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)
 }
 el.addEventListener('pointerdown',e=>{
  drag={x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)
  hit=at(e)
  if(hit?.screen)touch(hit)
  else if(hit)operate(hit.control,true)
 })
 el.addEventListener('pointermove',e=>{
  if(!drag){const h=at(e);el.style.cursor=h&&(h.control||h.go)?'pointer':'';el.title=h?.label||'';return}
  if(!hit&&look)look(e.clientX-drag.x,e.clientY-drag.y)
  drag={x:e.clientX,y:e.clientY}
 })
 el.addEventListener('pointerup',e=>{
  if(hit?.control){const h=at(e);if(h?.control===hit.control)operate(hit.control,false)}
  hit=null;deskHold=false;drag=null
 })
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
 const m=s.marker
 id('gateEntry').classList.toggle('on',s.entry);id('gateExit').classList.toggle('on',s.exit)
 id('gateEntry').textContent=(s.entry?'Close':'Open')+' entry gates · G';id('gateExit').textContent='Exit gates '+(s.exit?'open':'closed')+' · unload side'
 // ENABLE only holds in the safe zone; walking out lets go of it.
 if(enableLatch&&!s.crew.enable&&!s.inZone(0))enableLatch=false
 id('enable').classList.toggle('on',s.crew.enable);id('enable').textContent=(s.crew.enable?'Holding ENABLE':'Hold ENABLE')+' · N'
 id('toZone').disabled=s.inZone(0);id('toZone').textContent=s.inZone(0)?'In the safe zone':'Go to safe zone · Z'
 id('attStop').classList.toggle('on',s.crew.stop);id('attStop').textContent=(s.crew.stop?'Pull out E-STOP':'E-STOP')+' · X'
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
const syncEnable=()=>{if(role==='attendant'&&!paused)sim.enableHold(0,enableKey||enableLatch)}
id('toZone').onclick=()=>{if(role==='attendant'&&!paused)sim.attendTo(0,'zone')}
id('enable').onclick=()=>{enableLatch=!enableLatch;syncEnable()}
id('attStop').onclick=()=>{if(role==='attendant'&&!paused)sim.attendantStop(0)}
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
  if(k==='g')sim.gate('entry')
  if(k==='z')sim.attendTo(0,'zone')
  if(k==='n'){enableKey=true;syncEnable()}
  if(k==='x')sim.attendantStop(0)
  if(k==='h')signal('clear');if(k==='j')signal('fist');if(k==='s')signal('stop')
  if(k==='i')sim.decideHeight('admit');if(k==='r')sim.decideHeight('refuse')
 }
 if(k===' '){e.preventDefault();id('pause').click()}
})
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='p')pvHeld.delete('key');if(k==='n'){enableKey=false;syncEnable()}})
addEventListener('blur',()=>{pvHeld.clear();pvUntil=0})

// ---- Views and camera.
function syncViews(){for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v.mode))}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{v.setMode(b.dataset.view);syncViews()}
deskInput(canvas,(x,y)=>v.pick(x,y),{look:(dx,dy)=>v.drag(dx,dy)})
canvas.onwheel=e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:.93)}

function sound(name){soundBank.play(name)}
// ---- Status line.
function status(s){
 const held=s.held,seats=held.flatMap(c=>c.seats),riders=seats.filter(x=>x.p),toSend=riders.filter(x=>!x.p.rode)
 const op=role==='operator'
 let title='Running',hint=''
 if(s.weatherHold){title='Weather hold';hint='Lightning in the area. Release the loaded cars so the guests come off, and do not dispatch until Park Ops lifts the hold.'}
 else if(s.tripped){title='Emergency stop';hint=s.crew.stop&&role==='attendant'?'Pull out your E-STOP (X); then the operator resets the ride.':op?(s.estop?'Pull out the ESTOP (X)':s.lockout?'Turn the E-STOP LOCKOUT off (L)':!s.parkEnable?'Turn PARK RIDE ENABLE on (K)':'EMERGENCY RESET (F)')+', then RIDE START and STATION START.':'The operator is resetting the ride.'}
 else if(!s.parkEnable){title='Ride disabled';hint=op?'Turn the PARK RIDE ENABLE key on (K).':''}
 else if(!s.rideOn||!s.stationOn){title='Stopped';hint=op?'RIDE START (Z) and STATION START (V).':'The ride is stopped.'}
 else if(s.alarm){title='Alarm';hint=op?'Check the PanelView, then ACKNOWLEDGE (A).':'The operator has an alarm.'}
 else if(s.faults.some(f=>f.active&&f.id!=='wind')){title='Fault';hint=s.tech?'Maintenance is working on it.':'Call maintenance.'}
 else if(s.mode!=='auto'){title='Manual mode';hint=op?'Turn OPERATION MODE to AUTO (O) to dispatch.':''}
 else if(!held.length){title='Waiting for cars';hint='The next cars are on their way back from the tower.'}
 else if(riders.some(x=>x.p.rode)){title='Unloading';hint=op?'Press each returned car\'s RESTRAINT RELEASE (Q, W, E for cars 1, 2, 3). The attendant opens the exit gates.':'Open the exit gates (U) once the harnesses are up.'}
 else if(s.testsLeft&&!riders.length){title='Opening test cycles';hint=(s.testCycles-s.testsLeft)+' of '+s.testCycles+' cars cycled empty. '+(s.signal==='clear'?(op?'Dispatch the checked empty cars.':'The operator sends the empty cars.'):op?'Wait for the attendants to check the empty seats and give the all clear.':'Pull every empty harness down, check it, then hold ENABLE and give the thumbs up.')}
 else if(s.clearing){title='Last riders returning';hint=s.signal==='clear'?'Dispatch the checked empty cars to clear the station.':op?'Wait for the attendant to check the empty cars.':'Check every empty seat, then give the all clear.'}
 else if(!toSend.length){title=s.closed?'Closed':'Station empty';hint=s.closed?'All riders have left the station.':op?'Release any car still locked so the next groups can board.':(s.entry?'':'Open the entry gates (G) for the next groups.')}
 else if(s.marker){title='Height marker';hint=role==='attendant'?'Decide at the marker: I rides, R too short.':'The attendant is measuring a guest.'}
 else if(toSend.some(x=>x.sit<1)||s.boarding){title='Boarding';hint='Guests are taking their seats and pulling the harnesses down.'}
 else if(s.entry||s.exit){title='Gates open';hint=role==='attendant'?'Close the gates (G, U).':'The attendant closes the gates.'}
 else if(s.gates.entry||s.gates.exit){title='Gates closing';hint='Waiting for the gate switches.'}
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
if(debug)window.__dd={get sim(){return sim},view:v,startShift,get desk(){return {page,enabled:enabled(),denied:performance.now()<deniedUntil}}}
roles.showModal()
requestAnimationFrame(frame)
