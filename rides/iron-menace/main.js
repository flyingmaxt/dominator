// Iron Menace app shell: shift selection, the operator console (in the booth
// in 3D and in the side panel), the load attendant's gates and checks, the
// camera views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {ironMenace} from './ride.js'
import {newShift} from './shift.js'
import {gateShare} from './sim.js'
import {view,views,viewNames} from './view.js'
import {controls} from './desk.js'
import {pages} from './hmi.js'
import {transferPanel} from './equipment.js'
import {station,crewSeats,seatName} from './platform.js'
import {at,carS,CARS,SEATS,RAIL,P,courseLength} from './track.js'
import {soundscape} from './sound.js'

const id=k=>document.getElementById(k)
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,page=0,started=false
const ui={pressed:new Set(),page:0,alarmOffset:0,eventOffset:0}
const sound=soundscape()
const debug=new URLSearchParams(location.search).has('debug')
const jobName={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}
let pending=null   // the attendant's walk-then-act request
let holdKey=null   // what is holding ENABLE down: a key, 'pointer' or null

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const pick=k=>id(k).value
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:job==='staff'?'staff':job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  attendants:over.career?4:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),day:over.day||{},
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 afterRole()
 roles.close();sound.start()
}
function afterRole(){
 page=0;ui.page=0;pending=null;expandDesk(false);focusTablet(false)
 v.setMode(role==='operator'?'booth':role==='staff'?'station':'platform');syncViews()
 id('job').textContent=jobName[role]
 configureRole()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
function takePost(tower,job){releaseInputs();sim.handover(job);role=job;afterRole()}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:ironMenace.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
id('settings').onclick=()=>{releaseInputs();id('prefs').showModal()}
id('prefsClose').onclick=()=>id('prefs').close()
id('quality').value=v.quality
id('quality').onchange=e=>v.setQuality(e.target.value)
for(let i=0;i<SEATS;i++){const o=document.createElement('option');o.value=i;o.textContent='Row 1 seat '+(i+1);id('seatChoice').append(o)}
id('seatChoice').value=3;id('seatChoice').onchange=e=>v.setSeat(+e.target.value)
id('trainChoice').onchange=e=>v.setTrain(+e.target.value)
id('steady').onchange=e=>{v.steady=e.target.checked}

// ---- Views.
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>{v.setMode(m);syncViews()};id('views').append(b)}
function syncViews(){id('tip').hidden=true;for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}

// ---- Pointer: the console in the booth view, gates and seats on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!blocked()){
  const c=role==='operator'?v.pick(...ndc(e,canvas),page):null
  if(c){down(c);drag={control:c};return}
  const q=role==='operator'?v.pickTransfer(...ndc(e,canvas)):null
  if(q){panelDown(q);drag={panel:q};return}
  const hit=role==='attendant'?v.pickPlatform(sim,...ndc(e,canvas)):null
  if(hit){if(isEnable(hit)){holdKey='pointer';drag={enable:true}}request(hit);return}
 }
 drag={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointermove',e=>{
 if(drag?.enable)return
 if(drag&&!drag.control&&!drag.panel){v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const c=role==='operator'&&!drag?v.pick(...ndc(e,canvas),page):null
 const hit=role==='attendant'&&!drag?v.pickPlatform(sim,...ndc(e,canvas)):null
 const q=role==='operator'&&!drag?v.pickTransfer(...ndc(e,canvas)):null
 const text=c?controlName(c):q?panelLabel(q):hit?hitName(hit):''
 canvas.classList.toggle('hot',!!text)
 const tip=id('tip');tip.hidden=!text
 if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);if(drag?.panel)panelUp(drag.panel);if(drag?.enable&&holdKey==='pointer')holdKey=null;drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(e.deltaY>0?1.08:1/1.08)},{passive:false})
const controlName=c=>c.kind==='page'?'HMI · '+pages[c.page]:c.kind==='hmi'?'HMI · '+c.label:c.kind==='scroll'?'HMI · scroll':(c.label||'').replace(/\n/g,' ')+(c.key?' ('+c.key+')':'')

// ---- The transfer panel on the section behind the station (the Transfer
// panel view). Nobody is out there unless the key is in TRANSFER.
const panelLabel=c=>'Transfer panel · '+c.label.replace(/\s+/g,' ').replace('RIDE STORAGE','RIDE / STORAGE')+(c.hold?' · hold':'')+(c.key?' ('+c.key+')':'')
function panelDown(c){
 if(blocked())return
 if(sim.desk.mode!=='transfer'&&!(c.id==='estop'&&sim.transfer.estop))return note('Nobody goes out to the transfer track while the ride can run. Turn OPERATION MODE to TRANSFER (M) in the booth first.')
 if(c.kind==='sel')return sim.panelTurn()
 if(!sim.panelPress(c.id,true)&&c.hold)note(sim.transfer.enabled?sim.history[0]?.message:'The panel is dead until the booth enables it: hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL on the HMI\'s TRANSFER page (5).')
}
function panelUp(c){if(c.hold)sim.panelPress(c.id,false)}

// ---- The console.
const deskEl=id('desk'),panelWrap=id('opPanel')
function focusTablet(on){
 v.panel.focusTablet(on)
 id('tabletZoom').setAttribute('aria-pressed',String(on))
 id('tabletZoom').textContent=on?'Whole desk':'Tablet'
}
id('tabletZoom').onclick=()=>focusTablet(id('tabletZoom').getAttribute('aria-pressed')!=='true')
function expandDesk(on){panelWrap.classList.toggle('large',on);id('expand').textContent=on?'Shrink':'Enlarge'}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
id('deskShow').onclick=()=>{const d=deskEl;d.hidden=!d.hidden;id('keys').hidden=d.hidden;id('expand').hidden=id('tabletZoom').hidden=d.hidden;id('deskShow').textContent=d.hidden?'Show desk':'Hide desk'}
function down(c){
 if(blocked())return
 const s=sim
 if(c.kind==='page'){page=ui.page=c.page;return}
 if(c.kind==='scroll'){
  if(page===6)ui.eventOffset=Math.max(0,Math.min(s.history.length-1,ui.eventOffset+c.step*12))
  if(page===5)ui.alarmOffset=Math.max(0,Math.min(s.history.length-1,ui.alarmOffset+c.step*12))
  return
 }
 if(role!=='operator')return
 if(c.kind==='hmi'){s.hmi(c.action);return}
 ui.pressed.add(c.id)
 if(c.kind==='key'){s.turn(c.id);return}
 if(c.kind==='mush'){s.press('estop');return}
 if(c.kind==='pilot')return
 s.press(c.id,true)
}
function up(c){
 if(!c?.id)return
 ui.pressed.delete(c.id)
 if(c.hold)sim.press(c.id,false)
}
let deskDrag=null
deskEl.addEventListener('pointermove',e=>{
 const c=v.panel.pick(...ndc(e,deskEl),undefined,page)
 deskEl.title=c?controlName(c):'';deskEl.style.cursor=c?'pointer':'default'
})
deskEl.addEventListener('pointerdown',e=>{
 const c=v.panel.pick(...ndc(e,deskEl),undefined,page);if(!c)return
 deskEl.setPointerCapture(e.pointerId);down(c);deskDrag=c
})
const deskUp=()=>{if(deskDrag)up(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)

// ---- Keyboard.
const held=new Set(),moves=new Set(),heldPanel=new Set()
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key
function releaseInputs(){
 endDrag();deskUp();moves.clear();holdKey=null
 for(const c of held)up(c)
 held.clear();ui.pressed.clear();for(const c of heldPanel)panelUp(c);heldPanel.clear();sim.releasePanel()
 sim.press('dispatchL',false);sim.press('dispatchR',false);sim.press('hmiEnable',false)
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(blocked()||e.repeat)return
 const k=keyName(e)
 if(role==='attendant'){
  if(['W','A','S','D'].includes(k)){moves.add(k);pending=null;e.preventDefault();return}
  if(k==='F'){const n=nearest();if(n){if(isEnable(n))holdKey=k;request(n)}return}
  if(k==='H'){sim.signal('clear');return}
  if(k==='G'){request({kind:'panel',k:{id:'backLoad',button:'airGates'}});return}
  if(k==='N'){holdKey=k;request({kind:'panel',k:{id:myPanel(),button:'enable'}});return}
  if(k==='X'){sim.signal('stop');return}
  if(k==='B'){goPost();return}
 }
 if(k==='V'){const i=views.indexOf(v.mode);v.setMode(views[(i+1)%views.length]);syncViews();return}
 if(role==='operator'&&/^[1-7]$/.test(k)){page=ui.page=Number(k)-1;return}
 const q=role==='operator'&&(sim.desk.mode==='transfer'||v.mode==='transfer')&&transferPanel.find(c=>c.key===k)
 if(q){e.preventDefault();heldPanel.add(q);panelDown(q);return}
 const c=controls.find(c=>c.key===k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
addEventListener('keyup',e=>{
 const k=keyName(e)
 moves.delete(k);if(holdKey===k)holdKey=null
 for(const c of [...held])if(c.key===k){held.delete(c);up(c)}
 for(const c of [...heldPanel])if(c.key===k){heldPanel.delete(c);panelUp(c)}
})

// ---- The load attendant: walk to a seat or a wall panel, then act.
const isEnable=hit=>hit.kind==='panel'&&hit.k.button==='enable'
const panelName=id=>station.panels[id].name.toLowerCase()
function hitName(hit){
 if(hit.kind==='check')return seatName(hit.k)+' · push the vest, check the belt'
 const {id,button}=hit.k,p=sim.panels[id]
 if(button==='estop')return (p.estop?'Pull out':'Press')+' the '+panelName(id)+' E-stop'
 if(button==='enable')return 'ENABLE · '+panelName(id)+' panel · hold it down'
 return 'AIR GATES · turn to '+(p.airGates?'CLOSE':'OPEN')
}
function spotFor(hit){
 return hit.kind==='panel'?station.panels[hit.k.id].spot:sim.seatSpot(hit.k,me().side)
}
const me=()=>sim.crews[sim.playerCrew]
function request(hit){
 const c=sim.crews[sim.playerCrew];if(!c||c.action||isEnable(hit)&&c.holding)return
 const spot=spotFor(hit)
 if(Math.hypot(c.x-spot.x,c.z-spot.z)<.3){act(hit);return}
 // Into the train's aisles only with a train standing in the station.
 if(hit.kind==='check'&&!(sim.stationTrain&&!sim.stationTrain.v))return note('No train standing in the station.')
 sim.walk(c,spot.x,spot.z,hit.kind==='panel'?station.panels[hit.k.id].face:-Math.PI/2);pending=hit
}
function act(hit){
 if(isEnable(hit)&&!holdKey){note('Hold ENABLE down: keep N (or the button) pressed.');return}
 const ok=sim.attendantAction(hit.kind,hit.k)
 if(!ok)note(hit.kind==='check'?(sim.locked?'Too far from '+seatName(hit.k)+'.':'Wait for the lock before checking.'):'Too far from the '+panelName(hit.k.id)+' panel.')
 else if(isEnable(hit)&&!sim.enableWanted(hit.k.id))note('ENABLE is dark until every restraint is verified. Let go, and press it when it flashes.')
}
const myPanel=()=>{const c=sim.crews[sim.playerCrew];const ids=Object.keys(station.panels).filter(id=>station.panels[id].side===sim.playerCrew);return ids.sort((a,b)=>Math.hypot(c.x-station.panels[a].spot.x,c.z-station.panels[a].spot.z)-Math.hypot(c.x-station.panels[b].spot.x,c.z-station.panels[b].spot.z))[0]}
function goPost(){const c=sim.crews[sim.playerCrew],h=c&&station.panels[c.panel].spot;if(c){pending=null;sim.walk(c,h.x,h.z,0)}}
function nearest(){
 const c=sim.crews[sim.playerCrew];if(!c)return null
 let best=null,bd=1.4
 // Beside a panel: ENABLE when it is wanted, else the air gate switch.
 for(const [id,p] of Object.entries(station.panels)){
  const d=Math.hypot(c.x-p.spot.x,c.z-p.spot.z)
  if(d>=Math.min(bd,1))continue
  const button=id===c.panel&&sim.enableWanted(id)?'enable':p.airGates?'airGates':null
  if(button){bd=d;best={kind:'panel',k:{id,button}}}
 }
 if(sim.stationTrain)for(const k of crewSeats(c)){const q=spotFor({kind:'check',k}),d=Math.hypot(c.x-q.x,c.z-q.z);if(d<Math.min(bd,1)){bd=d;best={kind:'check',k}}}
 return best
}
// WASD walking on the load side: the platform and corral walkway, and the
// train's floor with a train standing in the station.
function move(dt){
 const c=sim.crews[sim.playerCrew];if(!c)return
 if(c.holding&&!holdKey)sim.releaseEnable(c)
 if(c.action)return
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b))
 const f=ax('W','S'),r=ax('D','A')
 if(c.path.length&&!pending)return
 if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 if(!f&&!r)return
 c.path.length=0
 const yaw=v.yaw,sp=1.4*dt
 const dx=Math.sin(yaw)*f-Math.cos(yaw)*r,dz=Math.cos(yaw)*f+Math.sin(yaw)*r
 const n=Math.hypot(dx,dz)||1
 let x=c.x+dx/n*sp,z=c.z+dz/n*sp
 const st=sim.stationTrain,onTrain=st&&!st.v
 x=Math.max(station.rear+.6,Math.min(station.front+1.6,x))
 const edge=onTrain&&x>-4.6?2.1:-2.7
 z=Math.max(station.walkZ+.3,Math.min(edge,z))
 // The corral rails: cross only through an open gate or along the walkway.
 const between=z>station.cornerZ&&z<station.gateZ
 if(between){
  const lane=[...Array(CARS).keys()].find(k=>Math.abs(x-station.aisle(k))<.42)
  if(lane==null&&c.z<=station.cornerZ)z=station.cornerZ
  else if(lane==null&&c.z>=station.gateZ)z=station.gateZ
 }
 if(c.z>=station.gateZ&&z<station.gateZ){
  const lane=[...Array(CARS).keys()].find(k=>Math.abs(x-station.aisle(k))<.42)
  if(lane==null||!sim.gateCmd[lane]&&sim.gates[lane]<.5)z=station.gateZ
 }
 c.heading=Math.atan2(dx,dz);c.x=x;c.z=z
}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att
 if(!att)return
 const gates=id('attGates');gates.replaceChildren()
 for(const [label,button] of [['Air gates','airGates'],['ENABLE','enable'],['E-stop','estop']]){
  const b=document.createElement('button');b.textContent=label;b.dataset.button=button
  if(button==='enable'){
   // Held like the real button: down while the pointer is down.
   b.style.touchAction='none'
   b.onpointerdown=e=>{if(blocked())return;b.setPointerCapture(e.pointerId);holdKey='pointer';request({kind:'panel',k:{id:myPanel(),button}})}
   b.onpointerup=b.onpointercancel=()=>{if(holdKey==='pointer')holdKey=null}
  }else b.onclick=()=>request({kind:'panel',k:{id:'backLoad',button}})
  gates.append(b)
 }
 const seats=id('attSeats');seats.replaceChildren()
 for(const k of crewSeats(me())){
  const b=document.createElement('button');b.textContent=(Math.floor(k/SEATS)+1)+'·'+(k%SEATS+1);b.title=seatName(k);b.onclick=()=>request({kind:'check',k});seats.append(b)
 }
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('stopSig').onclick=()=>sim.signal('stop')
function paintAttendant(){
 const s=sim,c=s.crews[s.playerCrew],st=s.stationTrain
 const sw=s.panels.backLoad
 ;[...id('attGates').children].forEach(b=>{
  const k=b.dataset.button
  if(k==='airGates'){b.className=sw.airGates?'open':'';b.textContent='Air gates · '+(sw.airGates?'OPEN':'CLOSE')+' (G)'}
  if(k==='enable'){b.className=s.enables[c.panel]?'done':s.enableWanted(c.panel)?'current':'';b.textContent='ENABLE · '+(s.enables[c.panel]?'HELD':s.enableWanted(c.panel)?'hold down':'dark')+' (N)'}
  if(k==='estop'){b.className=sw.estop?'open':'';b.textContent=sw.estop?'Pull out E-stop':'E-stop'}
 })
 const mine=crewSeats(c)
 ;[...id('attSeats').children].forEach((b,n)=>{const k=mine[n],x=st?.seats[k];b.className=c.checked.has(k)?'done':pending?.k===k&&pending.kind==='check'?'current':'';b.disabled=!st||!s.locked;b.dataset.empty=x&&!x.p?'1':''})
 id('seatTitle').textContent='Your seats · '+mine.filter(k=>c.checked.has(k)).length+' / '+mine.length+' checked'
 id('clear').classList.toggle('lit',c.signal==='clear');id('stopSig').classList.toggle('lit',c.signal==='stop')
}

// ---- Status.
let noteText='',noteUntil=0
function note(t){noteText=t;noteUntil=performance.now()+2600}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
const waitingOn=s=>s.enablePanels.filter(k=>!s.enables[k]).map(panelName).join(', ')
const phaseText={depart:'leaving the station',lift:'on the lift',crest:'over the crest',hold:'on the holding brake',drop:'on the drop',course:'on the course (not modelled)',
 br1:'on the brake run',br1Hold:'held at the end of the brake run',br2:'rolling onto the transfer track',br2Hold:'waiting on the transfer track',advance:'moving between the transfer track and the station',
 storage:'in the maintenance bay',shunt:'moving in or out of the maintenance bay',stopped:'stopped',station:'in the station'}
// What to do next in TRANSFER.
function transferHint(s,op){
 const q=s.transfer,b=s.table,w=s.onTransfer
 if(!op)return ['Transfer','The ride is down while a train is moved in or out of the maintenance bay.']
 if(!q.enabled)return ['Transfer · panel not enabled','On the HMI\'s TRANSFER page (5), hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL. Then go to the Transfer panel view.']
 if(b.moving||b.lock<1&&b.pos>0&&b.pos<1)return ['Transfer track moving','Hold TRACK MOVE (W) all the way: it stops where you let go. Then the lock pins drive in.']
 if(b.lock<1)return ['Transfer track · lock pins',q.move&&b.pos===(q.select==='storage'?1:0)?'At the end of its travel. Let go of TRACK MOVE and the pins drive in.':'The pins are moving.']
 if(s.trains.some(t=>t.phase==='shunt'))return ['Train between the transfer track and the bay','TRAIN FORWARD (C) takes it into the bay, TRAIN REVERSE (Z) brings it out. Hold until it stops by itself.']
 if(s.trains.some(t=>t.phase==='advance'))return ['Train between the transfer track and the station','TRAIN FORWARD (C) to the station, TRAIN REVERSE (Z) back. Hold until it stops by itself.']
 if(s.tableStored)return ['Transfer track at the bay',w&&!s.stored?'Hold TRAIN FORWARD (C) to roll the train into the bay, or select RIDE (Q) and hold TRACK MOVE (W) to take it back.':s.stored&&!w?'Hold TRAIN REVERSE (Z) to bring the stored train out, or select RIDE (Q) and hold TRACK MOVE (W) to go back empty.':'Select RIDE (Q) and hold TRACK MOVE (W).']
 return ['Transfer track at the ride',(w?'Train '+(w.id+1)+' is on it. To store it, select STORAGE (Q) and hold TRACK MOVE (W).':s.stationTrain?(s.floor>.005?'PLATFORM RETRACT (R) in the booth, then hold TRAIN REVERSE (Z) to back the empty station train onto it.':'Hold TRAIN REVERSE (Z) to back the empty station train onto it.')+(s.stored?' Or select STORAGE (Q) and hold TRACK MOVE (W) to fetch the stored train.':''):s.stored?'Select STORAGE (Q) and hold TRACK MOVE (W) to fetch the stored train.':'Select STORAGE (Q) or RIDE.')+' Turn OPERATION MODE back (M) when the track is home and locked.']
}
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const live=s.trains.filter(t=>t.phase!=='course'&&t.phase!=='storage')
 id('speedo').textContent=Math.round(Math.max(0,...live.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>['depart','lift','crest','hold'].includes(t.phase))
 id('height').textContent=lift?Math.round((at(carS(lift.s)[0]).y-RAIL)*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain,inh=s.inhibits,crews=s.crews
 const sig=c=>c.signal==='clear'?'thumbs up':c.signal==='stop'?'STOP':c.action?'checking':'—'
 let title='Iron Menace',hint=''
 const fault=s.activeFaults[0]
 if(!d.power){title='Control power off';hint='The desk is dark.'}
 else if(d.estop){title='Emergency stop';hint=op?'Every train holds where it is. Pull the E-STOP out (Esc or click it), then E-STOP RESET (T), ACKNOWLEDGE (A) and RIDE START (S).':'The operator has the E-stop in.'}
 else if(s.estopIn){title='Emergency stop · '+s.estopWhere.toLowerCase();hint=op?'A wall E-stop is in on the platform. Whoever pressed it pulls it out; then E-STOP RESET (T), ACKNOWLEDGE (A) and RIDE START (S).':role==='attendant'&&s.panels.backLoad.estop?'Pull your E-stop out once it is safe (click it on the panel).':'A wall E-stop is in.'}
 else if(s.latched){title='E-stop reset needed';hint=op?'Press E-STOP RESET (T), acknowledge the alarm (A), then RIDE START (S).':'The booth is re-arming the ride.'}
 else if(fault){title='Fault · '+fault.text;hint='Maintenance has been called. '+(op?'Acknowledge the alarm (A); RIDE START (S) once they clear it.':'')}
 else if(s.alarms.length){title='Alarm';hint=op?'Read it on the ALARMS page and press ACKNOWLEDGE (A).':'The operator is acknowledging an alarm.'}
 else if(d.mode==='transfer'){[title,hint]=transferHint(s,op)}
 else if(s.weatherHold){title='Weather hold';hint='Park Ops has the ride on hold: unload, no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='Trains run on to their next stopping point: the lift to the holding brake, the brake run to its brakes.'}
 else if(!s.run){title='Ride stopped';hint=op?'Press RIDE START (S). In MANUAL, LIFT START (K) and DROP START (D) work each section.':'The operator restarts the ride.'}
 else if(st){
  const riders=st.seats.some(x=>x.p),lanes=s.lanes.some(l=>l.length)
  if(!st.unlocked&&(riders||lanes||s.testing||!s.closing)){title='Train in station';hint=op?(s.floor<.995?(d.mode==='auto'?'The front gate closes and the floor comes up by itself in AUTO. Then UNLOCK ALL RESTRAINTS (U).':'PLATFORM EXTEND (E), then UNLOCK ALL RESTRAINTS (U) once the floor is up.'):'UNLOCK ALL RESTRAINTS (U).'):'The floor comes up and the vests release.'}
  else if(!s.locked){title='Unloading and loading';hint=op?'Riders off to the cubbies, new riders in from the corrals. LOCK ALL RESTRAINTS (L) when everyone is seated and the air gates are closed.':'The load attendant opens the air gates once the riders are off and closes them behind the new ones.'}
  else if(s.sequence){title='Dispatch sequence';hint=s.floor>gateShare?'The floor goes under the concrete, then the front gate opens. The ENABLEs stay held.':'The front gate is opening; the train goes when it is open.'}
  else if(crews.some(c=>c.signal==='stop')){title='Attendant signalling STOP';hint=crews.filter(c=>c.signal==='stop').map(c=>panelName(c.panel)).join(', ')+': hold the train until it is sorted out.'}
  else if(crews.some(c=>c.signal!=='clear')||!s.allEnabled){const all=crews.length,n=s.enablePanels.filter(k=>s.enables[k]).length;title='Restraint checks';hint='Thumbs up '+crews.filter(c=>c.signal==='clear').length+' of '+all+' · ENABLEs held '+n+' of '+all+(n<all?' · waiting on '+waitingOn(s):'')+'.'+(op?' Every one has to be held before you can dispatch.':'')}
  else if(d.mode!=='auto'&&s.floor>.005){title='Every ENABLE held';hint=op?'MANUAL: PLATFORM RETRACT (R) sends the floor under the concrete and opens the front gate.':'The floor goes away and the front gate opens.'}
  else if(inh.length){title='Not ready';hint=inh[0]}
  else{title='Ready to dispatch';hint=op?'ADVANCE & DISPATCH is flashing: hold both (F and Space).'+(d.mode==='auto'?' The floor goes away, the front gate opens and the train leaves.':''):'Waiting for the booth.'}
 }else{
  const t=s.trains.find(x=>x.phase==='advance')||s.waiting||s.trains[0]
  title='Station empty';hint='Train '+(t.id+1)+' '+phaseText[t.phase]+'.'
 }
 if(d.mode!=='auto'&&d.power)title+=' · '+d.mode.toUpperCase()
 if(role==='attendant'){
  const c=crews[s.playerCrew],halted=s.estopIn
  if(st&&!st.v&&!st.unlocked&&!halted&&!s.closed){title='Train in station';hint=s.floor<.995?'Wait for the front gate to close and the floor to come up, then the vests release.':'Wait for the vests to release.'}
  if(st&&!s.locked&&!halted){
   const riding=st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z<2.4)
   const toBoard=s.lanes.some((l,r)=>l.length&&s.seatsFree(st,r))
   title='Load your rows'
   hint=s.panels.backLoad.airGates?(toBoard||s.boardingNow()?'Riders boarding. Turn the air gates to CLOSE (G) once everyone is through.':'Everyone is through: turn the air gates to CLOSE (G).'):riding?'Riders unloading. Keep the air gates closed until the train is clear.':toBoard?'Train clear: turn the air gates to OPEN at the back load panel (G).':'Riders seating. The operator locks when everyone is in.'
  }
  if(st&&s.locked&&st.unlocked&&c.signal!=='clear'&&!halted){
   const left=crewSeats(c).filter(k=>!c.checked.has(k))
   const mine=s.enables[c.panel]
   title=left.length?'Check your seats':mine?'Give the thumbs up':s.enableWanted(c.panel)?'Thumb up, and hold your ENABLE':'Back to your ENABLE'
   hint=left.length?left.length+' left · '+seatName(left[0])+' next. Click a seat or press F beside it.':mine?'Thumbs up overhead (H) and keep holding.':s.enableWanted(c.panel)?'Every restraint is verified and the green ENABLE is flashing. Hold it down (N) with your thumb up (H) until the train has cleared the station.':'Your seats are checked. The ENABLE flashes once every restraint on the train is verified.'
  }
  if(st&&s.locked&&c.signal==='clear'&&!halted&&!s.enables[c.panel]&&s.enablePermit){title='Hold your ENABLE';hint=s.sequence?'':'The booth cannot dispatch until you hold the green ENABLE (N). Keep it down until the train has cleared the station.'}
  else if(st&&s.enables[c.panel]&&c.signal==='clear'){title='Holding ENABLE';hint=s.sequence?'Keep holding: the floor is going away. Letting go stops the dispatch.':s.allEnabled?'Keep holding. The booth has its flashing ADVANCE & DISPATCH.':'Keep holding. Every ENABLE has to be held; still waiting on '+waitingOn(s)+'.'}
  else if(s.clearing&&c.signal==='clear'){title='Train leaving';hint=s.enables[c.panel]?'Keep holding ENABLE with your thumb up until the train has cleared the station.':'You let go early: hold ENABLE until the train has cleared the station.'}
  else if(!st&&s.panels[c.panel].enable){title='Station clear';hint='Let go of ENABLE. The next train is on its way in.'}
  if(c.action)hint=c.action.kind==='panel'?(c.action.button==='airGates'?'Turning the air gate switch.':c.action.button==='enable'?'Pressing ENABLE.':'Hitting the E-stop.'):'Pushing the vest and pulling the belt.'
 }
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint='The last riders are off. Open New shift for another.'}
 id('title').textContent=title;id('hint').textContent=hint
 // The omitted course.
 const away=s.trains.find(t=>t.phase==='course')
 id('caption').hidden=!away
 if(away)id('caption').textContent='Train '+(away.id+1)+' is on the course, which is not modelled ('+Math.round(courseLength*3.281)+' ft, about '+Math.max(0,Math.ceil(away.courseDur-away.courseT))+' s) · it returns on the brake run'
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 const stop=blocked()
 if(!stop){
  if(role==='attendant')move(dt)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 sound.update(sim,{quiet:stop||document.hidden||speed!==1,camera:v.cam.position,events,volume:+id('volume').value/100})
 v.draw(sim,role,ui)
 if(!deskEl.hidden&&!panelWrap.hidden)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 status(sim)
 requestAnimationFrame(frame)
}
syncViews();configureRole()
if(debug)window.__im={get sim(){return sim},view:v,startShift,ui}
roles.showModal()
requestAnimationFrame(frame)
