// Demon Drop app shell: shift selection, the operator console, the
// attendant's platform panel, the career clock and the render loop.
import '../index.js'
import {careerScreens} from '../../engine/careerui.js'
import {clock} from '../../engine/park.js'
import {newShift} from './shift.js'
import {view} from './view.js'
import {carPose,geo} from './sim.js'
import {demonDrop} from './ride.js'

const id=k=>document.getElementById(k)
const roles=id('roles'),canvas=id('scene'),v=view(canvas)
let sim=newShift({role:'staff',hour:11,crowd:.8}),role='staff',started=false,paused=false,speed=1
const enableHeld=new Set()
const debug=new URLSearchParams(location.search).has('debug')

// ---- Shift selection.
function startShift(job,over={}){
 const pick=k=>id(k).value
 roles.close();started=true;paused=false
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job
 sim=newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),day:over.day||{}})
 sim.onEvent=sound
 v.setMode(job==='staff'?'tower':'post');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}[job]
 id('opPanel').hidden=job==='attendant';id('attPanel').hidden=job!=='attendant';id('feed').hidden=job!=='attendant'
 enableHeld.clear()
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
 enableHeld.clear();sim.setEnable(false)
}
// A relief can take over when no car in the station holds guests.
const postFree=s=>s.held.length>0&&!s.held.some(c=>c.seats.some(x=>x.p))&&!s.marker
const dayDone=s=>s.closing&&s.closed&&!s.cars.some(c=>c.mode!=='held'&&c.seats.some(x=>x.p))
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree,getSim:()=>sim,roles,ride:demonDrop.id,dayDone})

// ---- Operator console.
function press(k,arg){
 if(role!=='operator'||paused)return
 if(sim.command(k,arg)){sim.commandAt=sim.time}
}
for(const b of document.querySelectorAll('[data-cmd]'))b.onclick=()=>press(b.dataset.cmd,b.dataset.pos==null?undefined:Number(b.dataset.pos))
// DISPATCH ENABLE is held down while a car's dispatch button is pressed.
const holdEnable=(src,on)=>{if(on)enableHeld.add(src);else enableHeld.delete(src)}
id('enableBtn').onpointerdown=e=>{e.preventDefault();holdEnable('pointer',true)}
for(const ev of ['pointerup','pointerleave','pointercancel'])id('enableBtn').addEventListener(ev,()=>holdEnable('pointer',false))
function lamps(s){
 const held=s.held,seats=held.flatMap(c=>c.seats),riders=seats.filter(x=>x.p)
 const back=riders.some(x=>x.p.rode),toSend=riders.filter(x=>!x.p.rode)
 const seated=toSend.length&&toSend.every(x=>x.sit>=1)&&!s.marker&&!back
 const anyLocked=seats.some(x=>x.locked),allLocked=seats.length&&seats.every(x=>x.locked)
 const fault=s.faults.some(f=>f.active&&f.resettable)
 const empty=held.some(c=>!c.seats.some(x=>x.p))
 const L={
  reset:{on:false,flash:s.estop&&!s.cars.some(c=>c.v>.05&&c.sec!=='drop')||fault},
  entry:{on:s.entry,flash:!s.entry&&empty&&!back&&!anyLocked&&!s.exit&&!s.closed&&s.run},
  exit:{on:s.exit,flash:!s.exit&&back&&!anyLocked},
  release:{on:held.length&&!anyLocked,flash:held.length&&anyLocked&&back},
  lock:{on:allLocked,flash:!!seated&&!allLocked&&!s.entry},
  enable:{on:s.dispatchEnable,flash:false}
 }
 for(const k of [0,1,2]){
  // Every permissive but the held ENABLE.
  const p=s.permissives(k)
  L['dispatch'+k]={on:false,flash:p.car&&p.restraints&&p.gates&&p.ahead&&p.power&&p.wind&&p.fault}
 }
 return L
}
function paintConsole(s){
 const L=lamps(s)
 for(const b of document.querySelectorAll('[data-lamp]')){
  const st=L[b.dataset.lamp];if(!st)continue
  b.classList.toggle('on',!!st.on);b.classList.toggle('flash',!st.on&&!!st.flash)
 }
 s.lampStates=[s.estop,L.reset.flash,L.entry.on,L.exit.on,L.release.on,L.lock.on,L.dispatch0.flash||L.dispatch1.flash||L.dispatch2.flash,s.dispatchEnable]
 // Status display: sensed signals only.
 const n=s.sensed,on=(x,t)=>'<span class="'+(x?'':'off')+'">'+t+'</span>'
 const carRow=k=>'<span class="full">POS '+(k+1)+' '+(n.slots[k]?n.locked[k].map((l,i)=>(l?(n.closed[k][i]?'■':'▣'):'□')).join(''):'---- NO CAR')+'</span>'
 id('hmi').innerHTML=
  '<span class="full">'+(n.estop?'<span class="bad">E-STOP ACTIVE</span>':n.fault?'<span class="bad">FAULT '+n.fault.toUpperCase()+'</span>':n.windHold?'<span class="warn">WIND HOLD '+Math.round(n.wind)+' MPH</span>':'SYSTEM READY')+'</span>'+
  carRow(0)+carRow(1)+carRow(2)+
  '<span>TOWER BASE '+n.base+'</span>'+on(n.lift,'LIFT')+on(n.top,'TOP · HOLD')+on(n.drop,'DROP · BRAKES')+on(n.transfer,'TRANSFER RAMP')+
  '<span>RETURN LINE '+n.returnCount+'</span>'+on(n.enable,'DISPATCH ENABLE')+
  on(n.entry,'ENTRY UNLOCKED')+on(n.exit,'EXIT UNLOCKED')+
  '<span class="full">■ LOCK+CLSD &nbsp;▣ LOCK OPEN &nbsp;□ UNLOCKED</span>'+
  '<span class="full">WIND '+Math.round(n.wind)+' MPH · '+clock(s)+'</span>'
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
   const can=(x.p?x.sit>=1&&!x.p.rode:true)&&x.locked&&!x.checked
   return '<button class="seat'+(x.checked?' done':'')+(x.issue?' issue':'')+'" data-check="'+k+','+i+'" '+(can?'':'disabled')+' title="'+(x.issue||'')+'"><b>'+(i+1)+'</b>'+who+'<br>'+state+'</button>'
  }).join('')+'</div></div>'
 }).join('')
 if(id('seats').dataset.v!==html){id('seats').innerHTML=html;id('seats').dataset.v=html}
 const m=s.marker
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
 for(const k of [0,1,2]){const c=sim.stationCars[k];if(!c)continue;const i=c.seats.findIndex(x=>x.locked&&!x.checked&&(x.p?x.sit>=1&&!x.p.rode:true));if(i>=0)return check(k,i)}
}
const signal=k=>{if(role==='attendant'&&!paused)sim.handSignal(k)}
id('thumbs').onclick=()=>signal('clear');id('fist').onclick=()=>signal('fist');id('stopSig').onclick=()=>signal('stop')
id('admit').onclick=()=>role==='attendant'&&sim.decideHeight('admit');id('refuse').onclick=()=>role==='attendant'&&sim.decideHeight('refuse')

// ---- Keyboard.
const keys={x:'estop',f:'reset',m:'entry',u:'exit',r:'release',l:'lock'}
addEventListener('keydown',e=>{
 if(e.target.closest('input,select,textarea')||document.querySelector('dialog[open]'))return
 const k=e.key.toLowerCase()
 if(role==='operator'){
  if(keys[k]){press(keys[k]);return}
  if('123'.includes(k)&&k){press('dispatch',Number(k)-1);return}
  if(k==='e')holdEnable('key',true)
  if(k==='t')id('callMaint').click()
 }
 if(role==='attendant'){
  if(k==='k')checkNext()
  if(k==='h')signal('clear');if(k==='j')signal('fist');if(k==='s')signal('stop')
  if(k==='i')sim.decideHeight('admit');if(k==='r')sim.decideHeight('refuse')
 }
 if(k===' '){e.preventDefault();id('pause').click()}
})
addEventListener('keyup',e=>{if(e.key.toLowerCase()==='e')holdEnable('key',false)})
addEventListener('blur',()=>enableHeld.clear())

// ---- Views and camera.
function syncViews(){for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===v.mode))}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{v.setMode(b.dataset.view);syncViews()}
let drag=null
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;v.drag(e.clientX-drag.x,e.clientY-drag.y);drag={x:e.clientX,y:e.clientY}}
canvas.onpointerup=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:.93)}

// ---- Sound: a few synthesized cues.
let audio=null
function tone(f,d,type='sine',gain=.06){
 try{audio??=new AudioContext()}catch{return}
 const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=f
 g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
 o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d)
}
function sound(name){
 if(name==='dispatch')tone(520,.5,'square',.04)
 if(name==='release')tone(90,.6,'sawtooth',.08)
 if(name==='alarm')tone(880,.8,'square',.05)
 if(name==='thunder'){tone(48,2.4,'sawtooth',.12);tone(36,3,'triangle',.1)}
}

// ---- Status line.
function status(s){
 const held=s.held,seats=held.flatMap(c=>c.seats),riders=seats.filter(x=>x.p),toSend=riders.filter(x=>!x.p.rode)
 let title='Running',hint=''
 if(s.weatherHold){title='Weather hold';hint='Lightning in the area. Unload the station and do not dispatch until Park Ops lifts the hold.'}
 else if(s.estop){title='E-STOP';hint='Make it safe, then FAULT RESET.'}
 else if(s.faults.some(f=>f.active&&f.id!=='wind')){title='Fault';hint=s.tech?'Maintenance is working on it.':'Call maintenance.'}
 else if(!held.length){title='Waiting for cars';hint='The next cars are on their way back from the tower.'}
 else if(riders.some(x=>x.p.rode)){title='Unloading';hint=role==='operator'?'RESTRAINT RELEASE, then EXIT GATE.':'Guests are getting off.'}
 else if(!toSend.length){title=s.closed?'Closed':'Station empty';hint=role==='operator'&&!s.closed?'Lock the EXIT, unlock the ENTRY for the next groups.':''}
 else if(s.marker){title='Height marker';hint=role==='attendant'?'Decide at the marker: I rides, R too short.':'The attendant is measuring a guest.'}
 else if(toSend.some(x=>x.sit<1)||s.boarding){title='Boarding';hint='Guests are taking their seats.'}
 else if(!seats.every(x=>x.locked)){title='Seated';hint=role==='operator'?'Lock the ENTRY, then RESTRAINT LOCK.':'Wait for the restraints to lock.'}
 else if(!s.checkedAll()){title='Restraint check';hint=role==='attendant'?'Check every seat in every car (K, or click).':'The attendant is checking the harnesses.'}
 else if(s.signal!=='clear'){title='Waiting for the all clear';hint=role==='attendant'?'Thumbs up (H) when every seat is checked.':'Watch for the thumbs up.'}
 else{title='Ready to dispatch';hint=role==='operator'?'Hold DISPATCH ENABLE (E) and press each car\'s DISPATCH, front first (1, 2, 3).':'The operator sends the cars.'}
 id('title').textContent=title;id('hint').textContent=hint
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const moving=['drop','top','lift'].map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)
 if(moving){const p=carPose(moving);id('carNo').textContent=moving.id+1;id('height').textContent=Math.round((p.y-geo.lowY)*3.281);id('speedo').textContent=Math.round(moving.v*2.237)}
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&!careerMode.blocked()&&!document.querySelector('dialog#roles[open]')){
  if(role==='operator')sim.setEnable(enableHeld.size>0)
  sim.tick(dt*speed)
  careerMode.step()
 }
 if(role==='operator')paintConsole(sim);else if(role==='attendant')paintSeats(sim);else paintConsole(sim)
 status(sim)
 v.draw(sim,role)
 requestAnimationFrame(frame)
}
if(debug)window.__dd={get sim(){return sim},view:v,startShift}
roles.showModal()
requestAnimationFrame(frame)
