// Possessed app shell: shift selection, the operator desk (drawn in the side
// panel and on the booth desk in 3D), the attendant's checks, the camera
// views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {possessed} from './ride.js'
import {newShift} from './shift.js'
import {view,views} from './view.js'
import {controls,pages} from './desk.js'
import {atDesk,walk} from './walk.js'
import {station,ROWS,coolDown} from './sim.js'
import {partName} from './checks.js'
import {carAt,height,railY,CARS,curvature,slope} from './track.js'
import {operations} from './operations.js'
import {multiplayer} from './multiplayer.js'
import {claim,releasePost} from './network.js'
import {restore,snapshot} from './session.js'
import {soundscape} from './sound.js'

const id=k=>document.getElementById(k)
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,page=0,started=false
let joined=null,replay=null
const windows=new Map()
const pressed=new Set()
const sound=soundscape()
const debug=new URLSearchParams(location.search).has('debug')

// ---- Shift selection.
function startShift(job,over={}){
 if(net.active)net.stop()
 releaseInputs()
 const pick=k=>id(k).value
 if(careerMode?.active&&!over.career)careerMode.leave()
 document.body.classList.remove('immersive')
 role=job;started=true;paused=false;id('overlay').hidden=true
 stopReplay()
 for(const win of windows.values())win.close()
 windows.clear()
 id('pause').textContent='Pause'
 sim=over.saved||newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),weather:over.weather??pick('weather'),
  faultRate:Number(over.risk??pick('risk')),day:over.day||{},
  staffing:over.career?'normal':pick('staffing'),scenario:over.career?'normal':pick('scenario'),manualService:!over.career&&pick('service')==='manual',
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 expandDesk(false);focusTerminal(false);page=0;pressed.clear()
 v.setMode(job==='operator'?'booth':job==='staff'?'offride':'platform');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant',unload:'Unload attendant',staff:'Watching the crew'}[job]
 configureRole()
 roles.close();sound.start()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
// ---- Career: rotations hand the post over when the train is home and empty.
function takePost(tower,job){
 releaseInputs();sim.handover(job);role=job;expandDesk(false);focusTerminal(false);page=0;pressed.clear()
 v.setMode(job==='operator'?'booth':job==='staff'?'offride':'platform');syncViews()
 id('job').textContent={operator:'Operator',attendant:'Load attendant',unload:'Unload attendant',staff:'Watching the crew'}[job]
 configureRole()
}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:possessed.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{if(replay){stopReplay();return}releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{if(net.active)return;speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[id('opPanel'),id('att')],log:[id('log').previousElementSibling,id('log')],float:['status','call','choices','work'].map(id),before(){releaseInputs();expandDesk(false)},blocked:()=>!!replay||!!joined?.blocked()||careerMode.blocked()})

// A crew radio belongs to the platform, separate from the simulated PLC.
const radioDesk=id('radioDesk')
function toggleHud(){
 releaseInputs()
 if(id('ops').open)id('ops').close()
 document.body.classList.toggle('immersive')
}
id('immersive').onclick=toggleHud
canvas.addEventListener('dblclick',()=>document.body.classList.remove('immersive'))
let lastTraffic
function paintRadio(){
 const s=sim,r=s.roster
 id('rotatePosts').hidden=!!joined||!!windows.size||net.active||careerMode.active
 for(const b of id('rotatePosts').querySelectorAll('button'))
  b.disabled=b.dataset.rotate===role||!s.changeSafe||s.shortHanded||!!s.radioHold
 id('coverage').textContent=(s.radioHold?s.radioHold+' hold · ':'')+s.staffingText
 if(s.radio[0]!==lastTraffic){
  lastTraffic=s.radio[0]
  id('traffic').replaceChildren(...s.radio.slice(0,12).map(m=>{
   const p=document.createElement('p')
   p.textContent=clockAt(s,m.at)+'  '+m.from+' · '+m.text
   return p
  }))
 }
 const caller=s.playerSide<0?'Booth':s.playerSide?'Exit':'Load'
 const disabled={load:r?.reply,exit:r?.reply,relief:r?.job||r?.due!=null||s.closed,cover:!s.shortHanded||r?.job?.expedited,
  hold:s.shortHanded||s.radioHold||!s.home,resume:caller!==s.radioHold||!s.home}
 for(const b of radioDesk.querySelectorAll('[data-call]'))b.disabled=!!disabled[b.dataset.call]||!!joined?.blocked()
}
for(const b of id('rotatePosts').querySelectorAll('button'))b.onclick=()=>{
 if(joined||windows.size||net.active||careerMode.active||!sim.changeSafe||sim.shortHanded||sim.radioHold)return
 radioDesk.close()
 takePost(0,b.dataset.rotate)
}
function toggleRadio(){
 if(radioDesk.open){radioDesk.close();return}
 if(replay||paused||joined?.blocked())return
 releaseInputs();paintRadio();radioDesk.showModal()
}
id('radioKey').onclick=id('radioEnd').onclick=toggleRadio
for(const b of radioDesk.querySelectorAll('[data-call]'))b.onclick=()=>{
 if(!joined?.blocked())sim.callPost(b.dataset.call)
 paintRadio()
}
// ---- Views.
const names={booth:'Booth',platform:'Platform',cctv:'CCTV',queue:'Queue',trackside:'Trackside',pov:'Seat POV',offride:'Off-ride',follow:'Follow',free:'Orbit'}
for(const m of views){const b=document.createElement('button');b.textContent=names[m];b.dataset.mode=m;b.onclick=()=>{v.setMode(m);syncViews()};id('views').append(b)}
function syncViews(){for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}
let drag=null
// Attendants: press on a harness and drag down to push it; press on the
// seatbelt and drag to yank it (the first pull fastens an open belt).
function seatAt(e,post=false){
 const r=canvas.getBoundingClientRect()
 return sim.playerSide>=0?(post?v.pickPost:v.pickSeat)(sim,(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1):null
}
canvas.addEventListener('pointerdown',e=>{
 const c=pickAt(e)
 if(c&&(role==='operator'||c.kind==='page')){canvas.setPointerCapture(e.pointerId);down(c);drag={control:c};return}
 const post=paused||replay||joined?.blocked()?null:seatAt(e,true)
 if(post){
  canvas.setPointerCapture(e.pointerId)
  if(post.stop)sim.postStop(!sim.desk.estop[1])
  else if(post.enable){sim.attendantHold(true);drag={enable:true}}
  else sim.attendantAction(post.kind,post.r,true)
  return
 }
 const h=paused||replay||joined?.blocked()?null:seatAt(e)
 if(h&&sim.beginPull(h.r,h.part)){canvas.setPointerCapture(e.pointerId);drag={pull:sim.pull.part,x:e.clientX,y:e.clientY};return}
 if(h)note(sim.note)
 drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
})
canvas.addEventListener('pointermove',e=>{
 if(drag?.enable)return
 if(drag?.pull){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,h=canvas.clientHeight
  sim.tension(drag.pull==='bar'?dy/(.09*h):drag.pull==='lift'?-dy/(.09*h):Math.hypot(dx,dy)/(.09*h))
  return
 }
 if(drag&&!drag.control){v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const c=pickAt(e),tip=id('tip'),post=!c&&seatAt(e,true),h=!c&&!post&&seatAt(e)
 canvas.classList.toggle('hot',!!c&&role==='operator'||!!h||!!post)
 const text=post?(post.stop?(sim.desk.estop[1]?'Pull out E STOP':'E STOP'):post.enable?'Hold ENABLE':'Pull gate'):c&&role==='operator'?controlName(c):h?'Row '+(h.r+1)+' · '+(h.part==='bar'?(sim.handsOn(h.r)==='lift'?'Pull the harness up ↑':'Push the harness down ↓'):sim.seats[h.r][sim.playerSide].buckled?'Yank the seatbelt':'Fasten the seatbelt'):''
 tip.hidden=!text;if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=(e)=>{
 if(drag?.enable)sim.attendantHold(false)
 if(drag?.control)up(drag.control)
 if(drag?.pull){sim.endPull(e?.type!=='pointerup');note(sim.note)}
 drag=null
}
let noteText='',noteUntil=0
function note(t){if(t){noteText=t;noteUntil=performance.now()+2600;sim.note=''}}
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
 if(replay||paused||joined?.blocked())return
 if(c.kind==='page'){
  if(c.page!=null)page=c.page
  if(c.id==='◄'||c.id==='►')page=(page+(c.id==='◄'?-1:1)+pages.length)%pages.length
  if(c.id==='↵'&&page===2&&role==='operator'&&atDesk(sim.boothOp))for(const f of sim.faults)f.ack=true
  if(c.id==='←')page=0
  const step=c.id==='▼'?1:c.id==='▲'?-1:0
  if(page===4)sim.eventOffset=Math.max(0,Math.min(sim.history.length-9,(sim.eventOffset||0)+step))
  if(page===2)sim.alarmOffset=Math.max(0,Math.min(sim.faults.length-1,(sim.alarmOffset||0)+step))
  return
 }
 if(role!=='operator')return
 if(!atDesk(sim.boothOp)&&c.id!=='estop0')return
 const s=sim,d=s.desk
 pressed.add(c.id)
 if(c.kind==='pb'){
  if(c.hold)s.press(c.id,true)
  else if(['dispatch','dispatchLeft','release','home','troubleReset','rideOn'].includes(c.id))s.press(c.id)
 }else if(c.kind==='mush'){
  if(c.id==='estop0'&&d.estop[0])s.pullEstop(0);else s.press(c.id)
 }else if(c.kind==='sel')s.turn(c.id,!d[c.id])
 else if(c.id==='reset')s.turn('reset')
 else if(c.id==='mode')s.turn('mode',d.mode==='auto'?'manual':'auto')
 else if(c.id==='power')s.turn('power',!d.power)
 // START AUTO from AUTO or OFF; a turn during the start horn goes to OFF.
 else if(c.id==='system')s.turn('system',d.system==='start'||d.system==='auto'&&s.run?'off':'start')
}
function up(c){
 pressed.delete(c.id)
 if(c.hold)sim.press(c.id,false)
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
 if(deskEl.clientWidth)v.panel.render(deskEl)
}
// ---- Keyboard.
const held=new Set(),moves=new Set()
const blockedInput=()=>paused||!!replay||joined?.blocked()||!!document.querySelector('dialog[open]')
for(const name of ['att','opPanel','work','choices']){
 for(const type of ['pointerdown','click'])id(name).addEventListener(type,e=>{
  if(blockedInput()||['work','choices'].includes(name)&&joined){e.stopImmediatePropagation();e.preventDefault()}
 },true)
}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function move(dt){
 const axis=(a,b)=>Number(moves.has(a))-Number(moves.has(b))
 const forward=axis('W','S'),right=axis('D','A'),turn=axis('ArrowRight','ArrowLeft'),tilt=axis('ArrowDown','ArrowUp')
 const mode=role==='operator'?'booth':'platform'
 if((forward||right||turn||tilt)&&v.mode!==mode){v.setMode(mode);syncViews()}
 if(turn||tilt)v.drag(turn*dt*410,tilt*dt*450)
 if(net.remote)net.remote.move(v.yaw,v.mode===mode?forward:0,v.mode===mode?right:0,moves.has('Shift'),performance.now())
 else if(v.mode===mode)walk(sim,v.yaw,forward,right,dt,moves.has('Shift'))
}
function back(){
 moves.clear()
 if(role==='operator'){
  Object.assign(sim.boothOp,{x:station.booth.x,z:station.booth.z+.39,heading:Math.PI,moving:false})
  v.setMode('booth');syncViews()
 }else if(sim.playerSide>=0)sim.attendantAction('return')
}
function releaseInputs(){
 sim.endPull(true);sim.attendantHold(false)
 endDrag();deskUp();moves.clear()
 for(const c of held)up(c)
 held.clear();pressed.clear();net.remote?.release()
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(!e.repeat&&e.key.toUpperCase()==='Q'&&radioDesk.open){toggleRadio();return}
 if(!e.repeat&&e.key.toUpperCase()==='J'&&!document.querySelector('dialog[open]')){toggleHud();return}
 if(replay){if(e.key==='Escape')stopReplay();return}
 if(paused||joined?.blocked()||document.querySelector('dialog[open]')||e.repeat)return
 const k=keyName(e)
 if(document.activeElement?.tagName==='BUTTON'&&k==='Enter'&&page!==2)return
 if(sim.player&&['W','A','S','D','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Shift'].includes(k)){
  e.preventDefault();moves.add(k);return
 }
 if(e.key==='Escape'&&screen.ownsEscape())return
 if(k==='Q'){toggleRadio();return}
 if(k==='B'){back();return}
 if(k==='F'&&sim.playerSide>=0){
  const near=sim.nearest()
  if(near?.kind==='checking'){
   const part=sim.handsOn(near.r)
   if(part==='item'){sim.attendantTake();return}
   if(part&&!sim.beginPull(near.r,part,true))note(sim.note)
  }else if(near)sim.attendantAction(near.kind,near.r,true)
  return
 }
 if(sim.playerSide>=0){
  if(k==='I'){if(!sim.attendantTake())note('No loose article in reach.');return}
  if(k==='H'){sim.attendantSignal('clear');return}
  if(k==='X'){sim.attendantSignal('stop');return}
 }
 if(k==='V'){const i=views.indexOf(v.mode);v.setMode(views[(i+1)%views.length]);syncViews();return}
 if(k==='Enter'&&page===2&&role==='operator'){e.preventDefault();down({kind:'page',id:'↵'});return}
 if(/^F?[1-5]$/.test(k)){e.preventDefault();page=Number(k.at(-1))-1;return}
 if(k==='C'&&role==='operator'&&atDesk(sim.boothOp)){sim.pullEstop(0);return}
 if(k==='E'&&role==='attendant'){sim.attendantHold(true);return}
 const c=controls.find(c=>c.key===k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
addEventListener('keyup',e=>{
 const k=keyName(e)
 moves.delete(k)
 if(k==='F'&&sim.pull?.key){sim.endPull();note(sim.note)}
 if(k==='E'&&role==='attendant')sim.attendantHold(false)
 for(const c of [...held])if(c.key===k){held.delete(c);up(c)}
})

// ---- Attendant.
function configureRole(){
 moves.clear()
 const side=sim.playerSide
 id('opPanel').hidden=side>=0;id('att').hidden=side<0
 if(side<0)return
 id('loadStop').hidden=id('facePost').hidden=id('enableBtn').hidden=side!==0
 for(const [idName,kind,n] of [['attGates','gates',side?1:ROWS],['attRows','checking',ROWS]]){
  const box=id(idName);box.replaceChildren()
  for(let r=0;r<n;r++){
   const b=document.createElement('button')
   b.textContent=kind==='checking'?'Row '+(r+1):side?'Pull exit gate':'Gate '+(r+1)
   b.onclick=()=>{sim.attendantAction(kind,r)}
   box.append(b)
  }
 }
}
id('post').onclick=back
id('facePost').onclick=()=>{v.setMode('platform');v.face(-Math.PI/2,-.63);syncViews()}
id('loadStop').onclick=()=>sim.postStop(!sim.desk.estop[1])
id('clear').onclick=()=>sim.attendantSignal('clear')
id('stopSig').onclick=()=>sim.attendantSignal('stop')
// ENABLE is held for hold-to-run after a stop.
id('enableBtn').onpointerdown=()=>{sim.attendantHold(true)}
for(const ev of ['pointerup','pointerleave','pointercancel'])id('enableBtn').addEventListener(ev,()=>sim.attendantHold(false))
function paintRows(){
 const s=sim,side=s.playerSide,c=s.crews[side],near=s.nearest(),ready=s.groupBoarded&&!s.fault('gate')&&(s.testsDone<s.testCycles||s.all.some(x=>x.p))
 const checked=s.seats.map(row=>row[side].checked)
 id('gateTitle').textContent=(side?'Exit gate':'Load gates')+' · '+c.pulls.filter(Boolean).length+' / '+c.pulls.length
 id('seatTitle').textContent=(side?'Exit-side seats':'Load-side seats')+' · '+checked.filter(Boolean).length+' / '+ROWS
 for(const [name,kind,done] of [['attGates','gates',c.pulls],['attRows','checking',checked]]){
  ;[...id(name).children].forEach((b,r)=>{
   b.disabled=!ready||(kind==='checking'&&c.pulls.includes(false))
   b.className=done[r]?'done':c.action===kind&&r===c.row?'current':near?.kind===kind&&near.r===r?'near':''
  })
 }
 id('clear').disabled=!ready||!s.atPost(c)||!s.sideClear(c)||!!c.action
 id('enableBtn').disabled=!s.recovering&&(s.enabled||!s.signals.every(sg=>sg.state==='clear')||!!s.enableBlocks.length)
 id('post').disabled=s.away
 id('loadStop').disabled=!s.atPost(c)
 id('loadStop').textContent=s.desk.estop[1]?'Pull out E STOP':'E STOP'
 id('enableBtn').classList.toggle('lit',s.enableLamp)
}

// ---- Status.
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const tr=s.train
 id('speedo').textContent=Math.round(Math.abs(tr.jogSpeed||tr.v)*2.237)
 const lead=Math.max(height(carAt(tr.s,0)),height(carAt(tr.s,CARS-1)))
 id('height').textContent=Math.round((lead-railY)*3.281)
 let title='Possessed',hint=''
 const op=role==='operator',inh=s.inhibits
 const fault=s.faults.find(f=>f.active)
 if(s.desk.estop.some(Boolean)){title='Emergency stop';hint=op?'Fans off. Wait for the train to stop and verify its location. Pull out the E-stop (click it or C), RIDE RESET (K), RIDE ON (O), then START AUTO (U).':'The operator has an E-stop in.'}
 else if(tr.phase==='coast'){title=s.stop?.text||'Ride stopped';hint='Coasting with the drive off. Check the final position before recovery.'}
 else if(s.desk.latched){title='E-stop circuit tripped';hint=op?'Turn RIDE RESET (K), then press RIDE ON (O), then START AUTO (U).':'The booth is re-arming the ride.'}
 else if(!s.desk.rideOn&&s.desk.power){title='Ride off';hint=op?'Press RIDE ON (O), then START AUTO (U).':'The booth is turning the ride back on.'}
 else if(s.tech?.fault.leaf&&s.desk.entrance){title='Entrance gate fault';hint='Set the entrance selector to LOCK so the keeper can be checked.'}
 else if(fault&&(fault.supervisor||fault.needsTech)){title='Fault: '+fault.text;hint=(fault.supervisor?'A supervisor':'Maintenance')+' is on the way to reset it. Then START AUTO'+(op?' (U)':'')+'.'}
 else if(s.horn){title='Starting';hint='Startup horn'+(s.horn.long?' (full start after an E-stop or power up)':'')+'. The ride runs when it ends.'}
 else if(!s.run&&s.desk.power&&tr.phase==='creep'){title='Auto park';hint='After a quick stop the stators bring the train back to the mark.'}
 else if(!s.run&&s.desk.power&&!s.faults.some(f=>f.active)){title=s.stop?.text||'Ride stopped';hint=op?(s.desk.exit&&!s.parked?'Exit selector to LOCK first, then ':'')+'Turn the key to START AUTO (U).':'The operator restarts the ride.'}
 else if(s.recovering){title='Hold to run';hint=op?'Hold DISPATCH (Space) while the load attendant holds ENABLE. Let go before the station if it is coming in fast, or it misses park.':role==='attendant'?'Hold ENABLE (E) at your post while the operator holds DISPATCH.':'The crew is bringing the train back by hold-to-run.'}
 else if(s.dispatching){title='Dispatch';hint=s.contacts<1?'Restraint contacts retracting.':'Contacts clear. Waiting for launch.'}
 else if(s.parked&&s.contacts){title='Train at mark';hint='Restraint contacts reconnecting.'}
 else if(s.away&&tr.phase!=='stopped'){title='Train in cycle · pass '+Math.min(5,tr.pass+1)+' of 5';hint=tr.phase==='creep'?'Jogging to the platform mark.':tr.phase==='return'?'Braking back into the station.':'Launching between the spikes.'}
 else if(!s.home&&op&&tr.phase==='stopped'){title='Train off its mark';hint='Hold DISPATCH with the attendant on ENABLE, or in MAN (M) hold HOME POSITION (H).'}
 else if(s.faults.some(f=>f.active)){title='Fault: '+s.faults.find(f=>f.active).text;hint=s.tech?'Maintenance is on the way. Wait for their call, then TROUBLE RESET.':op?'Clear the cause, then TROUBLE RESET (T). RIDE ON (O) restarts the pump.':'The operator is working the fault.'}
 else if(s.releasing){title='Harnesses unlocked';hint=op?'They lock again after 15 s; hold HARNESS RELEASE (R) to keep them open. Open the exit gate (X) and entrance gates (G).':'Hydraulic release active.'}
 else if(op&&s.canRelease&&!s.gates.entrance&&s.lanes.some(l=>l.length)&&!s.all.some(x=>x.p)){title='Harnesses closed';hint='Hold HARNESS RELEASE (R) before opening the gates for the next riders.'}
 else if(s.canRelease&&s.unloading){title='Riders still held';hint=op?'Hold HARNESS RELEASE (R) until the harnesses are up.':'The booth releases the harnesses.'}
 else if(s.loading||s.gates.entrance||s.gates.exit){title='Loading';hint=op?'Set entrance and exit to LOCK to lock the magnets once guests are through.':'Riders swapping.'}
 else if(inh.length===1&&inh[0]==='NO DISPATCH ENABLE'){title='Waiting for ENABLE';hint=role==='attendant'?(s.signals[1].state==='clear'?'Both sides are clear: press ENABLE at your post (E) and keep the thumbs up.':'Wait at your post for the exit side\'s thumbs up, then ENABLE.'):'The load attendant presses ENABLE at the post once both sides give the thumbs up.'}
 else if(inh.length===1&&inh[0].startsWith('COOL DOWN')){title='Cool-down · '+Math.ceil(s.coolLeft)+' s';hint='The LIMs need '+coolDown+' s from park before the next launch.'}
 else if(inh.length){title='Not ready';hint=inh[0]+(s.signals.some(x=>x.state==='clear')?'':' · crew checks in progress')}
 else{const ok=s.signals.every(x=>x.state==='clear');title=ok?'Ready: both thumbs up':'Ready to dispatch';hint=op?(ok?'Press DISPATCH (Space).':'Wait for both attendants to give the thumbs up.'):''}
 const c=s.crews[s.playerSide]
 if(s.home&&s.groupBoarded&&!s.all.some(x=>x.p)&&s.testsDone>=s.testCycles&&!s.faults.length&&s.desk.rideOn&&!s.canRelease){
  title='Train home';hint=op?'Turn ENTRANCE GATES to UNLOCK (G) to release the magnets.':'Waiting for guests and magnetic gate release.'
 }
 if(op&&!atDesk(s.boothOp))hint='Away from the console · B to return to the desk.'
 else if(op&&s.groupBoarded&&!s.faults.length&&s.desk.rideOn&&s.all.some(x=>x.p)){
  const n=s.crews[0].pulls.filter(Boolean).length
  if(n<ROWS||!s.crews[1].pulls[0]){
   title='Magnetic gate checks'
   hint='Load gates '+n+' / '+ROWS+' · Exit gate '+(s.crews[1].pulls[0]?'checked':'pending')+' · Watch on CCTV.'
  }
 }
 if(c&&s.groupBoarded&&!s.faults.length&&(s.testsDone<s.testCycles||s.all.some(x=>x.p))){
  const near=s.nearest(),gates=c.pulls.includes(false)
  title=gates?'Pull the locked gates':!s.sideClear(c)?'Check the harnesses':!s.atPost(c)?'Return to your post':s.signals[c.side].state!=='clear'?'Give the thumbs up':s.enabled?'Dispatch enabled':'Waiting for clear'
  const part=near&&!gates?s.handsOn(near.r):null
  const phone=s.seats.find(row=>row[c.side].p?.phoneOut)
  if(phone&&s.signals[c.side].state==='clear'){title='Phone out in row '+(phone[c.side].r+1);hint='Put up a stop (X), take it (I), recheck the seat and give the thumbs up again.'}
  else if(s.pull)hint='Row '+(s.pull.r+1)+' · '+(s.pull.part==='bar'?'Pushing the harness down':s.pull.part==='lift'?'Pulling up on the harness':s.pull.part==='buckle'?'Fastening the seatbelt':'Yanking the seatbelt')+(s.pull.taut?' · solid, let go':'')
  else if(c.action)hint=c.action==='return'?'Walking to your post.':(c.action==='gates'?'Pulling '+(c.side?'exit gate':'gate '+(c.row+1)):'Walking to row '+(c.row+1))+'. WASD to take over.'
  else if(near)hint=gates?'F · '+(c.side?'Pull exit gate':'Pull gate '+(near.r+1)):'Row '+(near.r+1)+' · '+(part==='item'?'I · ':'Hold F or drag · ')+partName[part==='belt'&&!s.seats[near.r][c.side].buckled?'buckle':part]
  else if(!s.sideClear(c))hint='Use F nearby or select '+(gates?'a gate':'a row')+' to walk there and check it.'
  else if(!s.atPost(c))hint='Walk back or press B to return.'
  else if(s.signals[c.side].state!=='clear')hint='Confirm your side is clear from inside your post.'
  else hint=!c.side&&s.signals[1].state==='clear'&&!s.enabled?'Press ENABLE (E).':'Hold your signal until dispatch.'
 }
 if(s.home&&s.run&&s.groupBoarded&&!s.faults.length&&(s.testsDone<s.testCycles||s.all.some(x=>x.p))){
  const ready=s.crews.every(c=>s.atPost(c)&&s.sideClear(c))&&s.signals.every(sg=>sg.state==='clear')
  if(s.desk.operatorGates&&ready){
   title='Operator gates';hint=op?'Both attendants are clear. Turn OPERATOR GATES to LOCK (L).':'Waiting for the booth to lock the operator gates.'
  }else if(!s.desk.operatorGates&&!ready&&!s.enabled){
   title='Operator gates locked';hint=op?'Turn OPERATOR GATES to UNLOCK (L) for the platform checks.':'The booth must unlock the operator gates for crew access.'
  }
 }
 if(s.desk.estop[1]){title='Load post E-stop';hint=s.playerSide===0?'Pull out the red mushroom at the back of your post.':'Wait for the load attendant to pull out the E-stop.'}
 if(s.weatherHold){title='Lightning hold';hint='Clear arriving riders through the exit. Waiting for Park Ops.'}
 if(s.tech&&s.manualService){title='Work order · '+s.tech.fault.text;hint='Use the service controls below the desk.'}
 if(!s.desk.power){title='Control power off';hint=s.workHold?'Complete the opening inspection.':'Switch on control power at the red strip.'}
 if(s.shortHanded||s.radioHold){
  title=s.radioHold?s.radioHold+' hold':'Short staffed'
  hint=s.radioHold?'Use Q at the calling post to lift the hold.':s.staffingText+' · Q to call for a float.'
 }
 if(s.dayDone){title='Shift complete';hint='Open Shift for the day’s report.'}
 if(s.dispatching&&s.all.some(x=>x.p?.phoneOut)){title='Phone out during dispatch';hint=op?'Ride stop.':'Give the stop signal (X).'}
 if(performance.now()<noteUntil&&s.playerSide>=0)hint=noteText
 id('title').textContent=title;id('hint').textContent=hint
 // Event log.
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{
   const row=document.createElement('div');row.className=e.alarm?'alarm':''
   row.textContent=clockAt(s,e.at)+' '+e.message
   return row
  }))}
}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})

// Local co-op. Only the host steps time. A guest window can operate
// its own post while the other post remains automated or occupied.
function openCrew(side){
 if(net.active)return 'End the online room before using local windows.'
 if(location.protocol==='file:')return 'Serve this page over HTTP for local co-op.'
 if(sim.playerSide>=0)return 'Host as operator or spectator.'
 if(sim.dispatching||!sim.home)return 'Join with the train at home.'
 if(windows.has(side)){windows.get(side).focus();return 'Crew window already open.'}
 const url=new URL(location.href);url.searchParams.set('post',side)
 const w=window.open(url,'_blank','popup,width=1100,height=780')
 if(!w)return 'Allow popups for local crew windows.'
 windows.set(side,w)
 return 'Crew window opened. Return to the ride to resume.'
}
window.attachPost=(side,child)=>{
 if(!windows.has(side)||windows.get(side)!==child||!sim.home)return null
 const host=sim,job=side?'unload':'attendant'
 const view=claim(host,side)
 return view?{job,view,blocked:hostBlocked}:null
}
function dropPost(side){
 windows.delete(side)
 releasePost(sim,side)
}
function hostBlocked(){return paused||!!replay||!!document.querySelector('dialog[open]:not(#radioDesk)')}
const net=multiplayer({
 state:()=>sim,blocked:hostBlocked,release:releaseInputs,notify:note,
 hostShift(){
  startShift('operator')
  speed=1;id('speed').textContent='1×'
 },
 enter(view,job){
  for(const win of windows.values())win.close()
  windows.clear()
  if(careerMode.active)careerMode.leave()
  stopReplay();paused=false;sim=view;role=job;started=true
  joined={job,online:true,blocked:()=>net.remote?.paused}
  for(const k of ['newShift','speed','pause','work'])id(k).hidden=true
  id('job').textContent=job==='attendant'?'Load attendant':'Exit attendant'
  moves.clear();drag=null;held.clear();pressed.clear()
  expandDesk(false);roles.close();configureRole();v.setMode('platform');syncViews()
 },
 leave(){
  joined=null;started=false;paused=false;drag=null;moves.clear()
  for(const k of ['newShift','speed','pause'])id(k).hidden=false
  id('overlay').hidden=true;id('overlay').textContent='Paused'
  document.body.classList.remove('immersive')
  for(const dlg of document.querySelectorAll('dialog[open]'))dlg.close()
  sim=newShift({role:'staff',hour:12,crowd:1});role='staff'
  id('job').textContent='Watching the crew'
  configureRole();roles.showModal()
 }
})
id('joinRoom').addEventListener('click',()=>sound.start())
id('hostRoom').addEventListener('click',()=>sound.start())
function stopReplay(){
 if(!replay)return
 v.setMode(replay.mode);syncViews();replay=null
 id('overlay').hidden=!paused;id('overlay').textContent='Paused'
 id('pause').textContent=paused?'Resume':'Pause'
}
function playback(){
 if(!sim.lastTrace?.points.length)return
 const copy=restore(structuredClone(snapshot(sim)))
 replay={mode:v.mode,copy,at:0,index:0}
 copy.contacts=1;copy.run=true;copy.train.estop=false;copy.train.jogSpeed=0
 for(const x of copy.all){x.p=null;x.h=0;x.belt=1}
 for(const guest of copy.lastTrace.riders||[]){
  const x=copy.seats[guest.r][guest.a];x.p={...guest.p,st:'riding'}
 }
 copy.walkers=[];copy.lanes.forEach(l=>l.length=0);copy.binItems=[]
 v.setMode('follow');syncViews()
 id('overlay').hidden=true;id('pause').textContent='End replay'
}
function replayFrame(dt){
 const r=replay,s=r.copy,points=s.lastTrace.points,t=s.train
 r.at+=dt
 while(r.index+1<points.length&&points[r.index+1][0]<=r.at)r.index++
 const a=points[r.index],b=points[r.index+1]||a,k=b===a?0:(r.at-a[0])/(b[0]-a[0])
 Object.assign(t,{s:a[1]+k*(b[1]-a[1]),v:a[2]+k*(b[2]-a[2]),t:r.at,pass:a[3],phase:a[4],thrust:a[5],brake:a[6]})
 for(let i=0;i<CARS;i++){
  const c=carAt(t.s,i),grade=slope(c)
  t.loads[i]=Math.sqrt(Math.max(0,1-grade*grade))+t.v*t.v*curvature(c)/9.81
 }
 s.time=s.lastTrace.start+r.at
 sound.update(s,document.hidden,v.mode==='pov',[],v.mode,+id('volume').value/100)
 v.draw(s,'staff',{page});status(s)
 id('title').textContent='Replay · '+r.at.toFixed(1)+' s'
 id('hint').textContent='Switch views to follow the last train. Esc to return.'
 if(b===a)stopReplay()
}
const shiftUI=operations({state:()=>sim,view:v,load:s=>startShift(s.role,{saved:s}),openCrew,playback,
 locked:()=>joined||net.active||careerMode.active||!!replay,release:releaseInputs})
// ---- Loop.
let last=performance.now()
let arrivals=0
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 for(const [side,w] of windows)if(w.closed)dropPost(side)
 if(joined&&!joined.online&&(!window.opener||window.opener.closed)){window.close();return}
 const remote=net.remote
 if(remote){
  remote.animate(now)
  id('overlay').hidden=!remote.paused
  id('overlay').textContent='Host paused'
 }
 const blocked=paused||joined?.blocked()||!!document.querySelector('dialog[open]:not(#radioDesk)')
 if(replay){if(!document.querySelector('dialog[open]'))replayFrame(dt);else sound.update(sim,true,false,[]);requestAnimationFrame(frame);return}
 if(!blocked){
  net.step(dt,now);move(dt)
  if(sim.pull?.key)sim.tension((sim.time-sim.pull.start)/.46)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  if(!joined)for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 // Arriving at a seat, the attendant turns to face the harness.
 const me=sim.crews[sim.playerSide]
 if(me){if((me.arrivals||0)!==arrivals&&v.mode==='platform')v.face(me.side?Math.PI:0,-.5);arrivals=me.arrivals||0}
 if(!paused&&!joined&&!careerMode.blocked())careerMode.step()
 const quiet=paused||document.hidden||!remote&&speed!==1||!!document.querySelector('dialog[open]:not(#radioDesk)')
 const events=remote?remote.events.splice(0):joined?[]:sim.events.splice(0)
 net.publish(now,blocked,events)
 if(radioDesk.open)paintRadio()
 shiftUI(sim,events)
 if(joined)id('choices').hidden=id('work').hidden=true
 sound.update(sim,quiet||!!joined&&!remote||!!remote?.paused,v.mode==='pov',events,v.mode,+id('volume').value/100)
 v.draw(sim,role,{pressed,page})
 paintDesk();if(sim.playerSide>=0)paintRows()
 status(sim)
 requestAnimationFrame(frame)
}
syncViews()
if(debug)window.__p={get sim(){return sim},view:v,startShift,net}
const postId=new URLSearchParams(location.search).get('post')
if(window.opener&&['0','1'].includes(postId)){
 try{joined=window.opener.attachPost?.(+postId,window)}catch{}
}
if(joined){
 sim=joined.view;role=joined.job;started=true;configureRole()
 id('job').textContent=role==='attendant'?'Local · Load':'Local · Exit'
 for(const k of ['newShift','speed','pause','work'])id(k).hidden=true
 v.setMode('platform');syncViews()
}else roles.showModal()
requestAnimationFrame(frame)
