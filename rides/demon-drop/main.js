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
// A relief can take over when the car at the platform holds no guests.
const postFree=s=>{const st=s.station;return !!st&&!st.leaving&&!st.seats.some(x=>x.p)&&!s.marker}
const dayDone=s=>s.closing&&s.closed&&!s.cars.some(c=>c.sec!=='station'&&c.sec!=='return'&&c.seats.some(x=>x.p))
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree,getSim:()=>sim,roles,ride:demonDrop.id,dayDone})

// ---- Operator console.
function press(k){
 if(role!=='operator'||paused)return
 if(sim.command(k)){sim.commandAt=sim.time}
}
for(const b of document.querySelectorAll('[data-cmd]'))b.onclick=()=>press(b.dataset.cmd)
function lamps(s){
 const st=s.station,seats=st?.seats||[],riders=seats.filter(x=>x.p),back=riders.length&&riders.every(x=>x.p.rode)
 const seated=riders.length&&riders.every(x=>x.sit>=1)&&!s.marker
 const anyLocked=seats.some(x=>x.locked),allLocked=seats.length&&seats.every(x=>x.locked)
 const fault=s.faults.some(f=>f.active&&f.resettable)
 return {
  reset:{on:false,flash:s.estop&&!s.cars.some(c=>c.v>.05)||fault},
  entry:{on:s.entry,flash:!s.entry&&!!st&&!st.leaving&&!riders.length&&!s.exit&&!s.closed&&s.run},
  exit:{on:s.exit,flash:!s.exit&&back&&!anyLocked},
  release:{on:!!st&&!anyLocked,flash:!!st&&anyLocked&&!st.leaving},
  lock:{on:allLocked&&!st?.leaving,flash:!!seated&&!allLocked&&!s.entry},
  dispatch:{on:s.occupied('transfer'),flash:s.canDispatch()},
  enableLamp:{on:s.enable,flash:false}
 }
}
function paintConsole(s){
 const L=lamps(s)
 for(const b of document.querySelectorAll('[data-cmd]')){
  const st=L[b.dataset.cmd];if(!st)continue
  b.classList.toggle('on',!!st.on);b.classList.toggle('flash',!st.on&&!!st.flash)
 }
 id('enableLamp').classList.toggle('on',s.enable)
 s.lampStates=[s.estop,L.reset.flash,L.entry.on,L.exit.on,L.release.on,L.lock.on,L.dispatch.flash||L.dispatch.on]
 // Status display: sensed signals only.
 const n=s.sensed,on=(x,t)=>'<span class="'+(x?'':'off')+'">'+t+'</span>'
 const seatRow=n.locked.map((l,i)=>'S'+(i+1)+' '+(l?'LOCK':'----')+' '+(n.closed[i]?'CLSD':'OPEN')).join('<br>')
 id('hmi').innerHTML=
  '<span class="full">'+(n.estop?'<span class="bad">E-STOP ACTIVE</span>':n.fault?'<span class="bad">FAULT '+n.fault.toUpperCase()+'</span>':n.windHold?'<span class="warn">WIND HOLD '+Math.round(n.wind)+' MPH</span>':'SYSTEM READY')+'</span>'+
  on(n.station,'CAR AT STATION')+on(n.transfer,'TRANSFER')+on(n.lift,'LIFT')+on(n.top,'TOP · HOLD')+on(n.drop,'DROP · BRAKE RUN')+on(n.right,'RIGHTING')+
  '<span>RETURN LINE '+n.returnCount+'</span>'+on(n.enable,'CREW ENABLE')+
  on(n.entry,'ENTRY UNLOCKED')+on(n.exit,'EXIT UNLOCKED')+
  '<span class="full">'+seatRow+'</span>'+
  '<span class="full">WIND '+Math.round(n.wind)+' MPH · '+clock(s)+'</span>'
 const log=s.radio.slice(0,4).map(r=>'<li><b>'+r.from+'</b> · '+r.text+'</li>').join('')
 if(id('radioLog').dataset.v!==log){id('radioLog').innerHTML=log;id('radioLog').dataset.v=log}
}
id('callMaint').onclick=()=>{
 const f=sim.faults.find(f=>f.active)
 if(!sim.tech&&f&&f.id!=='wind')sim.raise(f.id,{seat:f.seat})
 else if(!sim.tech)sim.radio.unshift({at:sim.time,from:'Maint',text:'Nothing on our board. Call back if it faults.'})
}

// ---- Attendant panel.
function paintSeats(s){
 const st=s.station
 const html=(st?st.seats:[0,0,0,0]).map((x,i)=>{
  if(!st)return '<div class="seat"><b>'+(i+1)+'</b>No car</div>'
  const who=x.p?(x.p.rode?'Unloading':x.sit<1?'Boarding':'Seated'):'Empty'
  const state=x.locked?(x.closed?'Locked · closed':'Locked · not down'):'Unlocked'
  const can=!st.leaving&&(x.p?x.sit>=1&&!x.p.rode:true)&&x.locked&&!x.checked
  return '<div class="seat'+(x.checked?' done':'')+(x.issue?' issue':'')+'"><b>'+(i+1)+'</b>'+who+'<br>'+state+(x.issue?'<br>'+x.issue:'')+
   '<button data-check="'+i+'" '+(can?'':'disabled')+'>'+(x.checked?'Checked':'Check · '+(i+1))+'</button></div>'
 }).join('')
 if(id('seats').dataset.v!==html){id('seats').innerHTML=html;id('seats').dataset.v=html}
 const m=s.marker
 id('markerBox').hidden=!m
 if(m)id('markerText').textContent='At the '+demonDrop.minHeight+' in marker: '+heightText(m.p.heightIn)
 id('enable').classList.toggle('on',s.enable)
 const feed=s.feed.slice(0,6).map(f=>'<li>'+(f.who?'<b>'+f.who+'</b> · ':'')+f.text+'</li>').join('')
 if(id('feed').dataset.v!==feed){id('feed').innerHTML=feed;id('feed').dataset.v=feed}
}
function heightText(inches){
 const d=inches-demonDrop.minHeight
 return d<=-2?'head clearly below the bar':d===-1?'top of head about an inch under the bar':d===0?'head just touches the bar':d===1?'head just clears the bar':'head well above the bar'
}
id('seats').onclick=e=>{const b=e.target.closest('[data-check]');if(b)check(Number(b.dataset.check))}
function check(i){
 if(role!=='attendant'||paused)return
 const r=sim.check(i);if(!r)return
 sim.crew.seat=i;sim.crew.until=sim.time+2
 sim.feed.unshift({at:sim.time,text:'Seat '+(i+1)+': '+r,who:'',heard:false,seat:i})
}
const signal=k=>{if(role==='attendant'&&!paused)sim.handSignal(k)}
id('thumbs').onclick=()=>signal('clear');id('fist').onclick=()=>signal('fist');id('stopSig').onclick=()=>signal('stop')
id('admit').onclick=()=>role==='attendant'&&sim.decideHeight('admit');id('refuse').onclick=()=>role==='attendant'&&sim.decideHeight('refuse')
const holdEnable=(src,on)=>{if(on)enableHeld.add(src);else enableHeld.delete(src)}
id('enable').onpointerdown=e=>{e.preventDefault();holdEnable('pointer',true)}
for(const ev of ['pointerup','pointerleave','pointercancel'])id('enable').addEventListener(ev,()=>holdEnable('pointer',false))

// ---- Keyboard.
const keys={x:'estop',f:'reset',m:'entry',u:'exit',r:'release',l:'lock',d:'dispatch'}
addEventListener('keydown',e=>{
 if(e.target.closest('input,select,textarea')||document.querySelector('dialog[open]'))return
 const k=e.key.toLowerCase()
 if(role==='operator'&&keys[k]){press(keys[k]);return}
 if(k==='t'&&role==='operator')id('callMaint').click()
 if(role==='attendant'){
  if('1234'.includes(k)&&k)check(Number(k)-1)
  if(k==='h')signal('clear');if(k==='j')signal('fist');if(k==='s')signal('stop')
  if(k==='i')sim.decideHeight('admit');if(k==='r')sim.decideHeight('refuse')
  if(k==='c')holdEnable('key',true)
 }
 if(k===' '){e.preventDefault();id('pause').click()}
})
addEventListener('keyup',e=>{if(e.key.toLowerCase()==='c')holdEnable('key',false)})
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
 const st=s.station,seats=st?.seats||[],riders=seats.filter(x=>x.p)
 let title='Running',hint=''
 if(s.weatherHold){title='Weather hold';hint='Lightning in the area. Unload the station and do not dispatch until Park Ops lifts the hold.'}
 else if(s.estop){title='E-STOP';hint='Make it safe, then FAULT RESET.'}
 else if(s.faults.some(f=>f.active&&f.id!=='wind')){title='Fault';hint=s.tech?'Maintenance is working on it.':'Call maintenance.'}
 else if(!st){title='Waiting for a car';hint='The next car is on its way back.'}
 else if(riders.length&&riders.every(x=>x.p.rode)){title='Unloading';hint=role==='operator'?'RESTRAINT RELEASE, then EXIT GATE.':'Guests are getting off.'}
 else if(!riders.length){title=s.closed?'Closed':'Car empty';hint=role==='operator'&&!s.closed?'Lock the EXIT, unlock the ENTRY for the next group.':''}
 else if(s.marker){title='Height marker';hint=role==='attendant'?'Decide at the marker: I rides, R too short.':'The attendant is measuring a guest.'}
 else if(riders.some(x=>x.sit<1)){title='Boarding';hint='Guests are taking their seats.'}
 else if(!seats.every(x=>x.locked)){title='Seated';hint=role==='operator'?'Lock the ENTRY, then RESTRAINT LOCK.':'Wait for the restraints to lock.'}
 else if(!s.checkedAll()){title='Restraint check';hint=role==='attendant'?'Check every seat: 1 to 4.':'The attendant is checking the harnesses.'}
 else if(!s.enable){title='Waiting for ENABLE';hint=role==='attendant'?'Thumbs up (H), then hold ENABLE (C).':'Watch for the thumbs up.'}
 else{title='Ready to dispatch';hint=role==='operator'?'DISPATCH (D).':'Hold ENABLE until the car moves.'}
 id('title').textContent=title;id('hint').textContent=hint
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const moving=['drop','top','lift','transfer'].map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)
 if(moving){const p=carPose(moving);id('carNo').textContent=moving.id+1;id('height').textContent=Math.round((p.y-geo.lowY)*3.281);id('speedo').textContent=Math.round(moving.v*2.237)}
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&!careerMode.blocked()&&!document.querySelector('dialog#roles[open]')){
  if(role==='attendant')sim.setEnable(enableHeld.size>0&&sim.signal!=='stop')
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
