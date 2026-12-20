// Possessed app shell: shift selection, the operator desk (drawn in the side
// panel and on the booth desk in 3D), the attendant's checks, the camera
// views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {possessed} from './ride.js'
import {newShift} from './shift.js'
import {view,views} from './view.js'
import {controls,pages} from './desk.js'
import {ROWS} from './sim.js'
import {carAt,height,railY,CARS} from './track.js'
import {soundscape} from './sound.js'

const id=k=>document.getElementById(k)
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,page=0,started=false
const pressed=new Set()
const sound=soundscape()
const debug=new URLSearchParams(location.search).has('debug')

// ---- Shift selection.
function startShift(job,over={}){
 const pick=k=>id(k).value
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job;started=true;paused=false;id('overlay').hidden=true
 sim=newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),weather:over.weather??pick('weather'),
  faultRate:Number(over.risk??pick('risk')),day:over.day||{}})
 expandDesk(false);focusTerminal(false);page=0;pressed.clear()
 v.setMode(job==='operator'?'booth':job==='attendant'?'platform':'offride');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}[job]
 id('opPanel').hidden=job==='attendant';id('att').hidden=job!=='attendant'
 roles.close();sound.start()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>roles.showModal()
// ---- Career: rotations hand the post over when the train is home and empty.
function takePost(tower,job){
 sim.handover(job);role=job;expandDesk(false);focusTerminal(false);page=0;pressed.clear()
 v.setMode(job==='operator'?'booth':'platform');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant'}[job]
 id('opPanel').hidden=job==='attendant';id('att').hidden=job!=='attendant'
}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:possessed.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>id('guide').showModal()
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
id('deskShow').onclick=()=>{expandDesk(false);const d=id('desk'),k=id('keys');d.hidden=!d.hidden;k.hidden=d.hidden;id('expand').hidden=id('terminal').hidden=d.hidden;id('deskShow').textContent=d.hidden?'Show desk':'Hide desk'}

// ---- Views.
const names={booth:'Booth',platform:'Platform',trackside:'Trackside',pov:'Front seat',offride:'Off-ride',follow:'Follow',free:'Orbit'}
for(const m of views){const b=document.createElement('button');b.textContent=names[m];b.dataset.mode=m;b.onclick=()=>{v.setMode(m);syncViews()};id('views').append(b)}
function syncViews(){for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}
let drag=null
canvas.addEventListener('pointerdown',e=>{
 const c=pickAt(e)
 if(c&&(role==='operator'||c.kind==='page')){canvas.setPointerCapture(e.pointerId);down(c);drag={control:c};return}
 drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(drag&&!drag.control){v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const c=pickAt(e),tip=id('tip')
 canvas.classList.toggle('hot',!!c&&role==='operator')
 tip.hidden=!(c&&role==='operator');if(c){tip.textContent=controlName(c);const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:1/1.08)},{passive:false})
function pickAt(e){
 const r=canvas.getBoundingClientRect()
 return v.pick((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)
}
const controlName=c=>(c.label||'').replace(/\n/g,' ').replace(/\s+/g,' ').trim()||(c.kind==='mush'?'EMERGENCY STOP':c.id)

// ---- The desk.
const deskEl=id('desk'),panelWrap=id('opPanel')
function focusTerminal(on){
 v.panel.focusTerminal(on)
 id('terminal').setAttribute('aria-pressed',String(on))
 id('terminal').textContent=on?'Whole desk':'PanelView'
}
id('terminal').onclick=()=>focusTerminal(id('terminal').getAttribute('aria-pressed')!=='true')
function expandDesk(on){
 panelWrap.classList.toggle('large',on)
 id('expand').textContent=on?'Shrink':'Enlarge'
}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
function down(c){
 if(c.kind==='page'){page=c.page??(page+1)%pages.length;return}
 if(role!=='operator')return
 const s=sim,d=s.desk
 pressed.add(c.id);sound.click(c.kind)
 if(c.kind==='pb'){
  if(c.id==='jogF'||c.id==='jogR')s.press(c.id,true)
  else if(['dispatch','release','pump','home','troubleReset','rideOn'].includes(c.id))s.press(c.id)
 }else if(c.kind==='mush'){
  const i=+c.id.at(-1)
  if(d.estop[i])s.pullEstop(i);else s.press(c.id)
 }else if(c.kind==='sel')s.turn(c.id,!d[c.id])
 else if(c.id==='reset')s.turn('reset')
 else if(c.id==='mode')s.turn('mode',d.mode==='auto'?'manual':'auto')
 else if(c.id==='power')s.turn('power',!d.power)
 else if(c.id==='system')s.turn('system',d.system==='off'?'start':'off')
}
function up(c){
 pressed.delete(c.id)
 if(c.id==='jogF'||c.id==='jogR')sim.press(c.id,false)
}
let deskDrag=null
function deskPick(e){
 const r=deskEl.getBoundingClientRect()
 return v.panel.pick(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
}
deskEl.addEventListener('pointermove',e=>{
 const c=deskPick(e)
 deskEl.title=c?controlName(c)+(c.key?' ('+c.key+')':''):''
 deskEl.style.cursor=c?'pointer':'default'
})
deskEl.addEventListener('pointerdown',e=>{
 const c=deskPick(e);if(!c)return
 deskEl.setPointerCapture(e.pointerId);down(c);deskDrag=c
})
const deskUp=()=>{if(deskDrag)up(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)
function paintDesk(){
 if(!deskEl.hidden&&!panelWrap.hidden)v.panel.render(deskEl)
}
// ---- Keyboard.
const held=new Set()
addEventListener('blur',()=>{
 endDrag();deskUp()
 for(const c of held)up(c)
 held.clear()
})
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.repeat)return
 const k=e.key.length===1?e.key.toUpperCase():e.key
 if(k==='V'){const i=views.indexOf(v.mode);v.setMode(views[(i+1)%views.length]);syncViews();return}
 if(/^F?[1-5]$/.test(k)){e.preventDefault();page=Number(k.at(-1))-1;return}
 if(k==='C'&&role==='operator'){sim.pullEstop(0);sim.pullEstop(1);return}
 if(k==='E'&&role==='attendant'){if(sim.attendantEnable())sound.click('pb');return}
 const c=controls.find(c=>c.key===k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
addEventListener('keyup',e=>{
 const k=e.key.length===1?e.key.toUpperCase():e.key
 for(const c of [...held])if(c.key===k){held.delete(c);up(c)}
})

// ---- Attendant.
const attRows=id('attRows')
for(let r=0;r<ROWS;r++){const b=document.createElement('button');b.textContent='Row '+(r+1);b.onclick=()=>{sim.attendantCheck(r);sound.click('pb')};attRows.append(b)}
id('clear').onclick=()=>sim.attendantSignal('clear')
id('stopSig').onclick=()=>sim.attendantSignal('stop')
id('enableBtn').onclick=()=>{if(sim.attendantEnable())sound.click('pb')}
function paintRows(){
 ;[...attRows.children].forEach((b,r)=>{const x=sim.seats[r][0];b.className=x.checked?'done':x.p&&!x.locked&&x.p.st==='seated'?'open':''})
}

// ---- Status.
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const tr=s.train
 id('speedo').textContent=Math.round(Math.abs(tr.v)*2.237)
 const lead=Math.max(height(carAt(tr.s,0)),height(carAt(tr.s,CARS-1)))
 id('height').textContent=Math.round((lead-railY)*3.281)
 let title='Possessed',hint=''
 const op=role==='operator',inh=s.inhibits
 if(s.desk.estop.some(Boolean)){title='Emergency stop';hint=op?'Pull out the E-stop (click it or C), then RIDE RESET (K) and RIDE ON (O).':'The operator has an E-stop in.'}
 else if(s.desk.latched&&!s.away){title='E-stop circuit tripped';hint=op?'Turn RIDE RESET (K), then press RIDE ON (O).':'The booth is re-arming the ride.'}
 else if(!s.desk.rideOn&&s.desk.power&&!s.away){title='Ride off';hint=op?'Press RIDE ON (O).':'The booth is turning the ride back on.'}
 else if(s.away){title='Train in cycle · pass '+Math.min(5,tr.pass+1)+' of 5';hint=tr.phase==='creep'?'Creeping back to the mark.':tr.phase==='return'?'Braking back into the station.':'Launching between the spikes.'}
 else if(!s.home&&op){title='Train off its mark';hint='Turn MAN/AUTO to MAN (M), press HOME POSITION (H), then back to AUTO.'}
 else if(s.faults.some(f=>f.active)){title='Fault: '+s.faults.find(f=>f.active).text;hint=s.tech?'Maintenance is on the way. Wait for their call, then TROUBLE RESET.':op?'Clear the cause, then TROUBLE RESET (T). PUMP ON (P) restarts the pump.':'The operator is working the fault.'}
 else if(op&&s.home&&!s.gates.entrance&&s.lanes.some(l=>l.length)&&s.all.some(x=>!x.p&&x.locked)&&!s.all.some(x=>x.p&&!x.p.rode)){title='Harnesses closed';hint='The crew closed the empty harnesses. Press HARNESS RELEASE (R) before opening the gates for the next riders.'}
 else if(s.all.some(x=>x.locked&&x.p?.rode)){title='Train home';hint=op?'Press HARNESS RELEASE (R), then open the exit gate (X) and the entrance gates (G).':'The booth releases the harnesses.'}
 else if(s.loading||s.gates.entrance||s.gates.exit){title='Loading';hint=op?'Close both gate selectors when the riders are seated and the platform is clear.':'Riders swapping.'}
 else if(inh.length===1&&inh[0]==='NO DISPATCH ENABLE'){title='Waiting for ENABLE';hint=role==='attendant'?(s.signals[1].state==='clear'?'Both sides are clear: press ENABLE in your cage (E) and keep the thumbs up.':'Wait in your cage for the exit side\'s thumbs up, then ENABLE.'):'The load attendant presses ENABLE in the cage once both sides give the thumbs up.'}
 else if(inh.length){title='Not ready';hint=inh[0]+(s.signals.some(x=>x.state==='clear')?'':' · attendants checking harnesses')}
 else{const ok=s.signals.every(x=>x.state==='clear');title=ok?'Ready: both thumbs up':'Ready to dispatch';hint=op?(ok?'Press DISPATCH (D).':'Wait for both attendants to give the thumbs up.'):''}
 if(role==='attendant'&&s.home&&s.groupBoarded&&!s.away&&s.seats.some(row=>!row[0].checked))hint='Check each load-side harness (Row buttons), then go back to your cage and give the thumbs up.'
 if(role==='attendant'&&s.away)hint='Stay in your cage while the train is out.'
 id('title').textContent=title;id('hint').textContent=hint
 // Event log.
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.innerHTML=s.history.slice(0,40).map(e=>'<div class="'+(e.alarm?'alarm':'')+'">'+clockAt(s,e.at)+' '+e.message+'</div>').join('')}
}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&!document.querySelector('dialog[open]')){
  const steps=Math.ceil(speed)
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 for(const e of sim.events.splice(0))sound.event(e)
 sound.update(sim,paused||document.hidden)
 v.draw(sim,role,{pressed,page})
 paintDesk();if(role==='attendant')paintRows()
 status(sim)
 requestAnimationFrame(frame)
}
syncViews()
if(debug)window.__p={get sim(){return sim},view:v,startShift}
roles.showModal()
requestAnimationFrame(frame)
