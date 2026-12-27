// Hydra's app shell: shift selection, the operator panel (in the booth in 3D
// and in the side panel), the panels out along the ride, the load attendant's
// gates and checks, the camera views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {needsDesk} from '../../engine/away.js'
import {hydra} from './ride.js'
import {newShift} from './shift.js'
import {swingGone} from './sim.js'
import {view,views,viewNames,panelViews} from './view.js'
import {controls} from './desk.js'
import {pages} from './hmi.js'
import {fieldPanels} from './equipment.js'
import {fieldSpots,deckAt,landingY} from './footway.js'
import {station,crewSeats,sideSeats,seatName} from './platform.js'
import {at,carS,CARS,SEATS,RAIL,P,tableZ,frame as trackAt} from './track.js'
import {soundscape} from './sound.js'
import {step as walkStep,carry} from './walk.js'
import {guestIssues} from './guests.js'
import {cabinets,cabinetSpot} from './power.js'
import {jobPanel} from './job.js'
import {points as lockPoints,lockSteps} from './lockout.js'

const id=k=>document.getElementById(k)
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,page=0,started=false
const ui={pressed:new Set(),page:0,alarmOffset:0,eventOffset:0}
const sound=soundscape()
const debug=new URLSearchParams(location.search).has('debug')
// What the course is doing at each place along it.
const elements=[[104,'JoJo roll'],[166,'the turn to the lift'],[325,'the first drop'],[380,'inclined dive loop'],[448,'zero-g roll'],[530,'first flat spin'],[650,'cobra roll'],[782,'over the hill'],[815,'second flat spin'],[1e9,'last turn']]
const jobName={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew'}
let pending=null   // the attendant's walk-then-act request
let holdKey=null   // what is holding ENABLE down: a key, 'pointer' or null
let reported=false // the report of a finished day has been shown

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const pick=k=>id(k).value
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:job==='staff'?'staff':job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  attendants:over.career?2:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},practice:over.career?null:over.practice??(pick('practice')||null),
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 afterRole()
 roles.close();sound.start()
}
function afterRole(){
 page=0;ui.page=0;pending=null;stroll=null;reported=false;expandDesk(false);focusTablet(false);job.close()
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
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:hydra.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
id('settings').onclick=()=>{releaseInputs();id('prefs').showModal()}
id('prefsClose').onclick=()=>id('prefs').close()
id('quality').value=v.quality
id('quality').onchange=e=>v.setQuality(e.target.value)
for(let i=0;i<SEATS;i++){const o=document.createElement('option');o.value=i;o.textContent='Row 1 seat '+(i+1);id('seatChoice').append(o)}
id('seatChoice').value=1;id('seatChoice').onchange=e=>v.setSeat(+e.target.value)
id('trainChoice').onchange=e=>v.setTrain(+e.target.value)
id('steady').onchange=e=>{v.steady=e.target.checked}

// ---- Views.
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>showView(m);id('views').append(b)}
// The operator's own eyes are the booth view; choosing it puts them back at
// the desk; the views of the panels out on the ride put them at that panel when
// they may be out there.
function showView(m){
 if(role==='operator'&&m==='booth')return goDesk()
 // Down to the cabinets: with the ride stopped, straight there.
 if(role==='operator'&&m==='power'&&!sim.run&&!sim.inCabinets(sim.op)){letGo();Object.assign(sim.op,{...cabinetSpot(sim.nextSwitch?.at??'plc'),heading:Math.PI})}
 const w=Object.keys(panelViews).find(k=>panelViews[k]===m)
 if(role==='operator'&&w){
  if(sim.mayEnter('op')){letGo();Object.assign(sim.op,{...walls[w].spot(),heading:fieldSpots[w].face})}
  else note(w==='transfer'?'To go out there yourself, stop the trains and turn TRANSFER MODE (R) to ENABLE, or lock the ride out.':'To go out there yourself, give the local panels control first (RIDE STOP, MANUAL, then LOCAL PANELS on the PanelView\'s BRAKES or LIFT HILL screen), or lock the ride out.',4600)
 }
 v.setMode(m);syncViews()
}
// The four panels out on the ride: where their operator stands, what is on them.
const nice=t=>t[0]+t.slice(1).toLowerCase()
const walls=Object.fromEntries(Object.entries(fieldPanels).map(([k,p])=>[k,{name:nice(p.name),ops:p.ops,spot(){const q=fieldSpots[k].stand;return {x:q.x,y:k==='lift'?landingY:deckAt(q.x),z:q.z+(k==='transfer'?tableZ*sim.table.pos:0)}}}]))
// The one in reach.
const atPanel=()=>Object.keys(walls).find(k=>{const q=walls[k].spot();return Math.hypot(sim.op.x-q.x,sim.op.z-q.z)<1.15&&Math.abs(sim.op.y-q.y)<1})
const pickWall=(x,y)=>{const w=role==='operator'&&atPanel(),c=w&&v.pickWall(w,x,y);return c?{...c,wall:w}:null}
// The switches in the electrical room.
const pickCabinet=(x,y)=>role==='operator'&&sim.inCabinets(sim.op)?v.pickCabinet(x,y):null
const cabinetName=k=>cabinets.find(c=>c.id===k).name+' · '+(sim.supply[k]?'ON, switch off':'OFF, switch on')
// ---- The LOCKOUT switches with their hasps and padlocks (lockout.js): a few
// steps to the switch or the holder, then the next thing a hand does there.
const who=()=>role==='operator'?'op':sim.playerCrew
const lockPlace=()=>{const q=role==='operator'?sim.op:role==='attendant'?sim.crews[sim.playerCrew]:null;return q?sim.inCabinets(q)?'room':sim.inBooth(q)?'booth':null:null}
const pickLock=(x,y)=>{const at=lockPlace(),q=at&&v.pickLock(x,y);return q?.at===at?q:null}
function lockGo(at,step){
 const q=lockPoints[at][lockSteps[step].where]
 stroll={to:q.spot,face:q.face,eye:q.at,then(){const why=sim.lockDo(at,step,who());if(why)note(why,4200)}}
}
function lockName({at,what}){
 const q=sim.lockout[at],me=who(),step=sim.lockTouch(at,what,me),mine=q.locks.some(l=>l.who===me),h=q.hands[me],small=lockSteps[step].label
 if(what==='holder')return 'Lockout station · '+(h?'hang it back':mine?'your padlock is on the hasp':q.hasp?'take a padlock':'take the hasp and a padlock')
 const other=q.locks.find(l=>l.who!==me)
 if(other&&!mine&&!h?.lock)return (other.who==='maintenance'?"Maintenance's":other.who==='op'?"The operator's":"An attendant's")+' lock · only they take it off'
 return 'E STOP LOCKOUT · '+(q.on?'ON · '+(sim.run?'turning it OFF stops the ride':'turn it OFF'):'OFF · '+small[0].toLowerCase()+small.slice(1))
}
// The booth's light switch, on the wall beside its door.
const lightSpot={x:station.booth.x0+.45,z:5.35},flip=()=>{sim.boothLight=!sim.boothLight;sim.events.push('lightSwitch')}
const byLight=()=>role==='operator'&&!atDesk()&&sim.inBooth(sim.op)&&Math.hypot(sim.op.x-lightSpot.x,sim.op.z-lightSpot.z)<.55
function lightGo(){if(role!=='operator'||byLight())flip();else stroll={to:lightSpot,face:-Math.PI/2,eye:v.lightAt,then:flip}}
// A few steps by itself to where a hand reaches, then what it came for.
let stroll=null
function syncViews(){id('tip').hidden=true;for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}

// ---- Pointer: the console in the booth view, gates and seats on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
// Works whatever is at x, y of the picture (-1 to 1). False when there is
// nothing to press.
function touch(x,y){
 const c=role==='operator'&&atDesk()?v.pick(x,y,page):null
 if(c){down(c);drag={control:c};return true}
 const q=pickWall(x,y)
 if(q){panelDown(q);drag={panel:q};return true}
 const b=pickCabinet(x,y)
 if(b){stroll={to:cabinetSpot(b.id),then:()=>sim.throwSwitch(b.id)};return true}
 const l=pickLock(x,y)
 if(l){lockGo(l.at,sim.lockTouch(l.at,l.what,who()));return true}
 const m=v.pickMonitor(x,y)
 if(m){if(m.kind==='cctv')v.toggleMonitor(m.i);else if(m.kind==='light')lightGo();else if(role==='operator'){if(m.kind==='key'){if(atDesk())sim.putKey(m.id)}else job.open(m.kind==='mic'?'pa':'phone')}return true}
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){if(isEnable(hit)){holdKey='pointer';drag={enable:true}}request(hit);return true}
 return false
}
// What it is called, and what sort of thing.
function under(x,y){
 const c=role==='operator'&&atDesk()?v.pick(x,y,page):null;if(c)return {text:controlName(c),kind:'desk'}
 const q=pickWall(x,y);if(q)return {text:panelLabel(q),kind:'wall'}
 const b=pickCabinet(x,y);if(b)return {text:cabinetName(b.id),kind:'cabinet'}
 const l=pickLock(x,y);if(l)return {text:lockName(l),kind:'lock'}
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null;if(hit)return {text:hitName(hit),kind:'platform'}
 const c2=v.readCabinet(x,y,sim);if(c2)return {text:c2,kind:'io'}
 const m=v.pickMonitor(x,y);return m?{text:m.label,kind:m.kind==='cctv'?'cctv':'thing'}:{text:''}
}
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!blocked()&&touch(...ndc(e,canvas)))return
 drag={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointermove',e=>{
 if(drag?.enable)return
 if(drag&&!drag.control&&!drag.panel){if(stroll)stroll.eye=null;v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const text=drag?'':under(...ndc(e,canvas)).text
 canvas.classList.toggle('hot',!!text)
 const tip=id('tip');tip.hidden=!text
 if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);if(drag?.panel)panelUp(drag.panel);if(drag?.enable&&holdKey==='pointer')holdKey=null;drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0045),...ndc(e,canvas))},{passive:false})
const keyHint=c=>c.kind!=='key'?'':!sim.desk.keys[c.id]?' · no key in it: click to put it in':(c.id==='panelPower'?sim.desk.panelKey:c.id==='mode'?false:sim.desk[c.id])?' · click to turn it OFF, then the key comes out':' · click to turn it, hold to take the key out'
const controlName=c=>c.kind==='page'?'PanelView · '+pages[c.page]:c.kind==='hmi'?'PanelView · '+c.label:c.kind==='scroll'?'PanelView · scroll':(c.label||c.name||'').replace(/\n/g,' ')+(c.id==='floor'?' · no legend on the real one; in MANUAL it moves the floor':'')+(c.key?' ('+c.key+')':'')+keyHint(c)

// ---- The panels out on the ride. Nobody is at one while the ride can run.
const panelLabel=c=>walls[c.wall].name+' · '+c.label.replace(/\s+/g,' ')+(c.hold?' · hold':'')+(c.key?' ('+c.key+')':'')
function panelDown(c){
 if(blocked())return
 if(c.wall==='transfer'){
  if(c.id!=='estop'&&sim.desk.mode!=='transfer')return note('The transfer panel is dead until TRANSFER MODE in the booth is on ENABLE (R: key in, then turn).')
  if(!sim.panelPress(c.id,true)&&c.hold)note(sim.history[0]?.message)
 }else if(!sim.localPress(c.wall,c.id,true)&&c.hold)note(sim.local.enabled?sim.history[0]?.message:'The panel is dead until the booth gives it control: with the ride stopped in MANUAL, hold PANELVIEW ENABLE (H) and touch LOCAL PANELS on the BRAKES (3) or LIFT HILL (4) screen.')
}
function panelUp(c){if(!c.hold)return;if(c.wall==='transfer')sim.panelPress(c.id,false);else sim.localPress(c.wall,c.id,false)}

// ---- The console.
const deskEl=id('desk'),panelWrap=id('opPanel')
function focusTablet(on){
 v.panel.focusTablet(on)
 id('tabletZoom').setAttribute('aria-pressed',String(on))
 id('tabletZoom').textContent=on?'Whole panel':'Screen'
}
id('tabletZoom').onclick=()=>focusTablet(id('tabletZoom').getAttribute('aria-pressed')!=='true')
function expandDesk(on){panelWrap.classList.toggle('large',on);id('expand').textContent=on?'Shrink':'Enlarge'}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
const logParts=[id('log').previousElementSibling,id('log')]
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status')],before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()})
// Away from the console only the platform is in reach.
const atDesk=()=>role!=='operator'||Math.abs(sim.op.x-station.console.x)<.95&&Math.abs(sim.op.z-station.console.z)<.75&&Math.abs(sim.op.y-P)<.3
function goDesk(){Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:P,heading:Math.PI,stride:0});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
// The key switches: a click puts the key in, the next ones turn it, and
// holding it takes it out again (but for AUTO/MANUAL, only at OFF).
let keyPress=null
const holdOut=480
function keyHold(){if(keyPress&&!keyPress.done&&performance.now()-keyPress.at>holdOut){keyPress.done=true;sim.takeKey(keyPress.id)}}
function down(c){
 if(blocked())return
 if(!atDesk())return note('You are away from the desk. Walk back, or press G.')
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
 if(c.kind==='key'){
  if(!s.putKey(c.id))keyPress={id:c.id,at:performance.now()}
  return
 }
 if(c.kind==='mush'){s.press('estop');return}
 if(c.kind==='sel'){s.turn(c.id);return}
 if(c.kind==='pilot')return
 s.press(c.id,true)
}
function up(c){
 if(!c?.id)return
 ui.pressed.delete(c.id)
 if(keyPress?.id===c.id){keyHold();if(!keyPress.done)sim.turn(c.id);keyPress=null}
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
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 keyPress=null;endDrag();deskUp();moves.clear();holdKey=null;job.use(false)
 for(const c of held)up(c)
 held.clear();ui.pressed.clear();for(const c of heldPanel)panelUp(c);heldPanel.clear();sim.releasePanel()
 sim.press('dispatchL',false);sim.press('dispatchR',false);sim.press('hmiEnable',false)
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(blocked()||e.repeat)return
 const k=keyName(e)
 const go=arrows[k]||k
 if(k==='Shift'){moves.add(k);return}
 if(role!=='staff'&&['W','A','S','D'].includes(go)){
  moves.add(go);pending=null;e.preventDefault()
  const own=role==='operator'?'booth':'platform';if(v.mode!==own){v.setMode(own);syncViews()}
  return
 }
 if(role==='operator'){
  // The microphone and the phone; a digit picks from an open menu.
  if(k==='P'){job.open('pa');return}
  if(k==='Y'&&!walls[atPanel()]?.ops.some(c=>c.key==='Y')){job.open('phone');return}
  if(job.digit(k))return
  if(job.menu&&e.key==='Escape'){job.close();return}
  if(k==='G'){goDesk();return}
  if(k==='F'&&byLight()){flip();return}
  if(k==='F'&&(!atDesk()||job.locking())){job.use(true);return}
 }
 if(role==='attendant'){
  if(k==='F'){if(job.use(true))return;const n=nearest();if(n){if(isEnable(n))holdKey=k;request(n)}return}
  if(k==='H'){sim.signal('clear');return}
  if(k==='G'){request({kind:'panel',k:{id:'backLoad',button:'airGates'}});return}
  if(k==='N'){holdKey=k;request({kind:'panel',k:{id:myPanel(),button:'enable'}});return}
  if(k==='X'){sim.signal('stop');return}
  if(k==='O'){sim.signal('open');return}
  if(k==='C'){sim.signal('fist');return}
  if(k==='T'){turnAway();return}
  if(k==='B'){goPost();return}
 }
 if(k==='V'){const m=views[(views.indexOf(v.mode)+(e.shiftKey?views.length-1:1))%views.length];v.setMode(m);syncViews();return}
 if(role==='operator'&&/^[1-7]$/.test(k)){page=ui.page=Number(k)-1;return}
 const w=role==='operator'&&atPanel(),q=w&&walls[w].ops.find(c=>c.key===k)
 if(q){const c={...q,wall:w};e.preventDefault();heldPanel.add(c);panelDown(c);return}
 if(e.key==='Escape'&&screen.ownsEscape())return
 const c=controls.find(c=>c.key===k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
addEventListener('keyup',e=>{
 const k=keyName(e)
 moves.delete(arrows[k]||k);if(holdKey===k)holdKey=null;if(k==='F')job.use(false)
 for(const c of [...held])if(c.key===k){held.delete(c);up(c)}
 for(const c of [...heldPanel])if(c.key===k){heldPanel.delete(c);panelUp(c)}
})

// ---- The load attendant: walk to a seat or a wall panel, then act.
const isEnable=hit=>hit.kind==='panel'&&hit.k.button==='enable'
const panelName=id=>station.panels[id].name.toLowerCase()
function hitName(hit){
 if(hit.kind==='check')return seatName(hit.k)+' · push the harness down, check the belt'
 if(hit.kind==='open')return seatName(hit.k)+' · belt off, harness up'
 if(hit.kind==='belt')return seatName(hit.k)+' · open the jammed buckle'
 if(hit.kind==='clean')return seatName(hit.k)+' · clean the seat'
 if(hit.kind==='measure')return 'Guest at gate '+(hit.k.r+1)+' · height stick'
 const {id,button}=hit.k,p=sim.panels[id]
 if(button==='estop')return (p.estop?'Pull out':'Press')+' the '+panelName(id)+' E-stop'
 if(button==='enable')return 'ENABLE · '+panelName(id)+' panel · hold it down'
 return 'LOADING GATES · turn to '+(p.airGates?'HOLD':'RELEASE')
}
function spotFor(hit){
 return hit.kind==='panel'?station.panels[hit.k.id].spot:hit.kind==='measure'?{x:station.gate(hit.k.r),z:station.gateZ+.45}:sim.seatSpot(hit.k,me().side)
}
const me=()=>sim.crews[sim.playerCrew]
function request(hit){
 const c=sim.crews[sim.playerCrew];if(!c||c.action||isEnable(hit)&&c.holding)return
 const spot=spotFor(hit)
 if(Math.hypot(c.x-spot.x,c.z-spot.z)<.3){act(hit);return}
 // Into the train's aisles only with a train standing in the station.
 if(hit.kind==='check'&&!(sim.stationTrain&&!sim.stationTrain.v))return note('No train standing in the station.')
 sim.walk(c,spot.x,spot.z,hit.kind==='panel'?station.panels[hit.k.id].face:hit.kind==='measure'?Math.PI:-Math.PI/2);pending=hit
}
function act(hit){
 if(isEnable(hit)&&!holdKey){note('Hold ENABLE down: keep N (or the button) pressed.');return}
 const ok=sim.attendantAction(hit.kind,hit.k)
 if(!ok)note(hit.kind==='check'?(sim.locked?'Too far from '+seatName(hit.k)+'.':'Wait for the lock before checking.'):hit.kind!=='panel'?'Too far away.':'Too far from the '+panelName(hit.k.id)+' panel.')
 else if(isEnable(hit)&&!sim.enableWanted(hit.k.id))note('ENABLE is dark until every harness is verified. Let go, and press it when it flashes.')
}
const myPanel=()=>me().panel
function goPost(){const c=sim.crews[sim.playerCrew],h=c&&station.panels[c.panel],q=h?.post??h?.spot;if(c){pending=null;sim.walk(c,q.x,q.z,h.watch)}}
function turnAway(){
 const q=sim.measuring,w=q&&sim.lanes[q.r]?.find(g=>g.id===q.id)
 if(!w)return note('Hold the height stick to a guest at a gate first: click them.')
 sim.turnAway(w,q.r);sim.measuring=null
}
id('turnAway').onclick=turnAway
function nearest(){
 const c=sim.crews[sim.playerCrew];if(!c)return null
 let best=null,bd=1.4
 // Beside a panel: ENABLE when it is wanted, else the gate switch.
 for(const [id,p] of Object.entries(station.panels)){
  const d=Math.hypot(c.x-p.spot.x,c.z-p.spot.z)
  if(d>=Math.min(bd,1))continue
  const button=id===c.panel&&sim.enableWanted(id)?'enable':p.airGates?'airGates':null
  if(button){bd=d;best={kind:'panel',k:{id,button}}}
 }
 const shut=sim.shutSeats
 if(sim.stationTrain)for(let k=0;k<CARS*SEATS;k++){
  const x=sim.stationTrain.seats[k],mine=sim.seatsFor(c).includes(k),kind=mine&&sim.jammed(x)?'belt':mine&&x.dirty&&!x.p?'clean':mine&&shut.includes(k)?'open':null;if(!kind)continue
  const q=spotFor({kind,k}),d=Math.hypot(c.x-q.x,c.z-q.z);if(d<Math.min(bd,1)){bd=d;best={kind,k}}
 }
 if(sim.stationTrain&&!['belt','clean','open'].includes(best?.kind))for(const k of sim.seatsFor(c)){const q=spotFor({kind:'check',k}),d=Math.hypot(c.x-q.x,c.z-q.z);if(d<Math.min(bd,1)){bd=d;best={kind:'check',k}}}
 return best
}
// WASD or the arrows walk the player's own person: the attendant on the
// platform, the operator out of the booth and around the ride.
let walkNote=0
function move(dt){
 const op=role==='operator',c=op?sim.op:sim.crews[sim.playerCrew];if(!c)return
 if(!op){
  if(c.holding&&!holdKey)sim.releaseEnable(c)
  if(c.action)return
  if(c.path.length&&!pending)return
  if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 if(op)carry(sim,c)
 if(!f&&!r&&stroll){
  const q=stroll,dx=q.to.x-c.x,dz=q.to.z-c.z,d=Math.hypot(dx,dz),k=Math.min(d,1.9*dt),away=q.eye?v.face(q.eye,1-Math.exp(-7*dt)):0
  if(d>.04){const x=c.x,z=c.z;walkStep(sim,c,dx/d*k,dz/d*k);c.stride=1;c.heading=Math.atan2(dx,dz);if(Math.hypot(c.x-x,c.z-z)<k*.2)stroll=null}
  else{c.stride=0;c.heading=q.face??Math.PI;if(away<.12){stroll=null;q.then()}}
  return
 }
 if(!f&&!r){if(op)c.stride=0;return}
 stroll=null
 if(!op)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 // Other people are stepped round.
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...op?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,undefined,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz);if(op){c.stride=1;if(!atDesk())letGo()}
}
// Walking off lets go of everything on the desk.
function letGo(){
 if(!held.size&&!ui.pressed.size)return
 for(const c of held)up(c)
 held.clear();ui.pressed.clear();sim.press('dispatchL',false);sim.press('dispatchR',false);sim.press('hmiEnable',false)
}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att
 if(!att)return
 const gates=id('attGates');gates.replaceChildren()
 for(const [label,button] of [['Loading gates','airGates'],['ENABLE','enable'],['E-stop','estop']]){
  const b=document.createElement('button');b.textContent=label;b.dataset.button=button
  if(button==='enable'){
   // Held like the real button: down while the pointer is down.
   b.style.touchAction='none'
   b.onpointerdown=e=>{if(blocked())return;b.setPointerCapture(e.pointerId);holdKey='pointer';request({kind:'panel',k:{id:myPanel(),button}})}
   b.onpointerup=b.onpointercancel=()=>{if(holdKey==='pointer')holdKey=null}
  }else b.onclick=()=>request({kind:'panel',k:{id:button==='airGates'?'backLoad':myPanel(),button}})
  gates.append(b)
 }
 const seats=id('attSeats');seats.replaceChildren()
 for(const k of attSeats(me())){
  const b=document.createElement('button');b.textContent=(Math.floor(k/SEATS)+1)+'·'+(k%SEATS+1);b.title=seatName(k);b.onclick=()=>request({kind:sim.shutSeats.includes(k)?'open':'check',k});seats.append(b)
 }
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('stopSig').onclick=()=>sim.signal('stop')
id('openSig').onclick=()=>sim.signal('open')
id('fistSig').onclick=()=>sim.signal('fist')
// Their own rows and the shared one, whoever has it.
const attSeats=c=>(c.shared==null?c.own:[...c.own,c.shared]).slice().sort().flatMap(r=>sideSeats[c.side].map(i=>r*SEATS+i))
function paintAttendant(){
 const s=sim,c=s.crews[s.playerCrew],st=s.stationTrain
 const sw=s.panels.backLoad
 ;[...id('attGates').children].forEach(b=>{
  const k=b.dataset.button
  if(k==='airGates'){b.className=sw.airGates?'open':'';b.textContent='Gates · '+(sw.airGates?'RELEASED':'HELD')+' (G)'}
  if(k==='enable'){b.className=s.enables[c.panel]?'done':s.enableWanted(c.panel)?'current':'';b.textContent='ENABLE · '+(s.enables[c.panel]?'HELD':s.enableWanted(c.panel)?'hold down':'dark')+' (N)'}
  if(k==='estop'){const on=s.panels[myPanel()].estop;b.className=on?'open':'';b.textContent=on?'Pull out E-stop':'E-stop'}
 })
 const mine=crewSeats(c),all=attSeats(c),by=s.sharedBy(c),theirs=by&&by!==c
 const closed=s.shutSeats
 ;[...id('attSeats').children].forEach((b,n)=>{const k=all[n],x=st?.seats[k],gone=theirs&&!c.own.includes(Math.floor(k/SEATS));b.className=c.checked.has(k)?'done':pending?.k===k&&['check','open'].includes(pending.kind)?'current':closed.includes(k)?'open':'';b.disabled=!closed.includes(k)&&(!st||!s.locked||gone);b.dataset.empty=x&&!x.p?'1':''})
 const toOpen=closed.filter(k=>all.includes(k)).length
 id('seatTitle').textContent=toOpen?'Your seats · '+toOpen+' empty, still closed: open '+(toOpen>1?'them':'it'):'Your seats · '+mine.filter(k=>c.checked.has(k)).length+' / '+mine.length+' checked'+(theirs?' · row '+(c.shared+1)+': '+panelName(by.panel):c.shared!=null&&!by?' · row '+(c.shared+1)+': whoever is done first':'')
 id('clear').classList.toggle('lit',c.signal==='clear');id('stopSig').classList.toggle('lit',c.signal==='stop');id('openSig').classList.toggle('lit',c.signal==='open');id('fistSig').classList.toggle('lit',c.signal==='fist')
 id('turnAway').hidden=!s.measuring||!s.lanes[s.measuring.r]?.some(g=>g.id===s.measuring.id)
}

// ---- The microphone, the phone, the battery pack and the lists: job.js.
const job=jobPanel({getSim:()=>sim,getRole:()=>role,atDesk,note:(t,ms)=>note(t,ms),clockAt:(s,t)=>clockAt(s,t),releaseInputs,volume:()=>+id('volume').value/100,walkTo:(to,then)=>{stroll={to,then}},lockGo})
// ---- Status.
let noteText='',noteUntil=0,lastNotice=null
function note(t,ms=2600){noteText=t;noteUntil=performance.now()+ms}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
const waitingOn=s=>s.enablePanels.filter(k=>!s.enables[k]).map(panelName).join(', ')
const phaseText={depart:'leaving the station',entry:'in the JoJo roll and the turn to the lift',lift:'on the lift',course:'on the course',
 br1:'on the service brake',br1Hold:'held at the end of the service brake',br2:'rolling to the safety brake',br2Hold:'waiting on the safety brake behind the station',advance:'moving into the station',
 tableHold:'on the transfer track',storage:'on the storage track',shunt:'moving on or off the storage track',stopped:'stopped',station:'in the station'}
// What to do next in TRANSFER.
// Guests still getting off, or walking through released gates.
const toLoad=(s,st)=>s.panels.backLoad.airGates||st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z<2.4)
function transferHint(s,op){
 const q=s.transfer,b=s.table,w=s.onTransfer,wait=s.trains.find(t=>t.phase==='br2Hold')
 if(!op)return ['Transfer','The ride is down while a train is moved onto or off the storage track.']
 if(b.moving||b.lock<1&&b.pos>0&&b.pos<1)return ['Transfer track moving','Hold TRACK TO '+(b.cmd?'STORAGE (Y)':'RIDE (Q)')+' all the way: it stops where you let go. Then the lock pins drive in.']
 if(b.lock<1)return ['Transfer track · lock pins',(q.ride||q.storage)&&b.pos===b.cmd?'At the end of its travel. Let go and the pins drive in.':'The pins are moving.']
 if(s.trains.some(t=>t.phase==='shunt'))return ['Train between the transfer track and storage','TRAIN REVERSE (Z) takes it into storage, TRAIN FORWARD (C) brings it out. Hold until it stops by itself.']
 if(s.trains.some(t=>t.phase==='advance'))return ['Train moving to or from the transfer track','TRAIN FORWARD (C) toward the station, TRAIN REVERSE (Z) back. Hold until it stops by itself.']
 if(s.tableStored)return ['Transfer track at storage',w&&!s.stored?'Hold TRAIN REVERSE (Z) to roll the train into storage, or TRACK TO RIDE (Q) to take it back.':s.stored&&!w?'Hold TRAIN FORWARD (C) to bring the stored train out, or TRACK TO RIDE (Q) to go back empty.':'Hold TRACK TO RIDE (Q).']
 const back=' Go back to the desk and turn TRANSFER MODE to OFF (R) when the track is home and locked.'
 if(w)return ['Transfer track at the ride','Train '+(w.id+1)+' is on it. Hold TRACK TO STORAGE (Y) to put it away'+(s.stationTrain?'.':', or TRAIN FORWARD (C) to send it into the station.')+back]
 const from=[wait&&'TRAIN FORWARD (C) rolls the waiting train onto it.',!wait&&s.stationTrain&&(s.floor>.005?'With the floor away (harnesses locked, then the floor selector at the desk, E), TRAIN REVERSE (Z) backs the empty station train onto it.':'TRAIN REVERSE (Z) backs the empty station train onto it.'),s.stored&&'TRACK TO STORAGE (Y) fetches the stored train.'].filter(Boolean)
 return ['Transfer track at the ride',from.join(' ')+back]
}
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const live=s.trains.filter(t=>t.phase!=='storage')
 id('speedo').textContent=Math.round(Math.max(0,...live.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>t.phase==='lift')
 id('height').textContent=lift?Math.round((at(carS(lift.s)[0]).y-RAIL)*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain,inh=s.inhibits,crews=s.crews
 const sig=c=>({clear:'thumbs up',stop:'STOP',open:'opening and closing a hand',fist:'closed fist'})[c.signal]||(c.action?'checking':'—')
 let title='Hydra the Revenge',hint=''
 const fault=s.activeFaults[0]
 if(!d.power){title='Control power off';hint=d.panelKey?'The desk is dark.':d.keys.panelPower?'The CONTROL POWER key is at OFF: click it to turn it on.':'The CONTROL POWER key is out: click its switch to put it in, again to turn it on.'}
 else if(d.estop){title='Emergency stop';hint=op?'Trains hold where they are; one out on the course runs on to the lift or the brakes. Pull EMERGENCY STOP out (Esc or click it), then EMERGENCY RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':'The operator has the E-stop in.'}
 else if(s.lockedOff&&!s.stopPressed){
  const tech=fault&&s.lockBusy('room','maintenance'),left=tech&&fault.needsTech&&fault.fixAt!=null?Math.ceil(fault.fixAt-s.time):0
  title=tech?'Fault · '+fault.text:'Locked out · '+s.lockedOff.toLowerCase()
  hint=tech?(fault.needsTech?'Maintenance locked the ride out for the repair'+(left>0?', about '+left+' s to go':'')+'. ':'Repaired: maintenance is taking its lock off. ')+(op?(s.alarms.includes(fault.text)?'ACKNOWLEDGE (N). ':'')+'Once the lock is off: EMERGENCY RESET (T), ACKNOWLEDGE (N), RIDE START (I).':'')
   :!op&&role!=='attendant'?'The LOCKOUT switch is OFF. Nothing on the ride can move until every lock is off.'
   :s.lockedOut(who())?'Your lock is on and its key is in your pocket: you may go into the restricted area. When you are back, take the lock off again (F at the switch).'
   :s.lockBusy(s.lockout.booth.on?'room':'booth',who())?'Next: '+(job.locking()?.label.toLowerCase()??'finish it at the switch')+' (F). '+(s.lockout[s.lockout.booth.on?'room':'booth'].hands[who()]?.back?'With every lock and the hasp off, the switch goes back ON.':'Nobody goes out before their own padlock is closed and its key is out.')
   :'The LOCKOUT switch is OFF. '+(op?'To go out: hasp on, your padlock closed, key out. To run again: locks and hasp off, switch ON (F or click them).':'The operator turns it back ON.')
 }
 else if(s.estopIn){title='Emergency stop · '+s.estopWhere.toLowerCase();hint=op?(s.localEstop||s.transfer.estop?'Pull it out at that panel (click it) once it is safe':'The E-stop on the rear load panel is in. Whoever pressed it pulls it out')+'; then EMERGENCY RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':role==='attendant'&&s.panels.backLoad.estop?'Pull your E-stop out once it is safe (click it on the panel).':'An E-stop out by the ride is in.'}
 else if(s.latched){title='Emergency reset needed';hint=op?'Press EMERGENCY RESET (T), acknowledge the alarm (N), then RIDE START (I).':'The booth is re-arming the ride.'}
 else if(fault&&!fault.major){title='Fault · '+fault.text;const left=fault.needsTech?Math.max(1,Math.ceil((fault.fixAt??s.time+30)-s.time)):0,seen=!s.alarms.includes(fault.text)
  hint=(fault.needsTech?(fault.here?'Maintenance is working on it':'Maintenance is on the way')+', about '+left+' s to go. ':fault.cause()?'It clears by itself in a moment. ':'Repaired. ')+(op?(seen?'':'Press ACKNOWLEDGE (N). ')+(s.run&&!s.stopping?'':'RIDE START (I) once it is clear.'):'')}
 else if(s.alarms.length){title='Alarm';hint=op?'Read it on the ALARMS screen (6) and press ACKNOWLEDGE (N).':'The operator is acknowledging an alarm.'}
 else if(d.mode==='transfer'){[title,hint]=transferHint(s,op)}
 else if(s.weatherHold){title='Weather hold';hint='Park Ops has the ride on hold: unload, no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='No more dispatches. Trains out on the ride run home to their brakes, then the drives stop.'}
 else if(!s.run){title='Ride stopped';hint=op?'Press RIDE START (I). In MANUAL, LIFT START (K) starts the chain.':'The operator restarts the ride.'}
 else if(st){
  const riders=st.seats.some(x=>x.p),lanes=s.lanes.some(l=>l.length)
  if(!st.unlocked&&(riders||lanes||s.testing||!s.closing)){title='Train in station';hint=op?(s.floor<.995?(d.mode==='auto'?'The front gate swings shut and the floor comes up by itself in AUTO. Then UNLOCK HARNESSES (U).':'Floor selector (E), then UNLOCK HARNESSES (U) once the floor is up.'):'UNLOCK HARNESSES (U).'):'The floor comes up and the harnesses release.'}
  else if(!s.locked&&s.testing&&!riders){title='Empty test train · '+s.testCycles+' to go';hint=op?'Nobody boards until the empty trains have been round. '+(s.shutSeats.length?'The attendants take every belt off and bring the harnesses up; then ':'')+'LOCK ALL HARNESSES (L), then the checks and the dispatch as always.':'Nobody boards until the empty trains have been round. The loading gates stay held.'}
  else if(s.stuckSeats.length){const k=s.stuckSeats[0],q=st.seats[k].stuck,name=s.stuckName(k);title=name+' did not open';hint=!op?'The booth sends the release again from the PanelView.':q.checkAt?'RELEASE sent. Watch the '+(q.row?'row':'seat')+' on the PanelView.':(q.tries?'Still locked. Try it once more: ':'')+'PanelView HARNESSES (2): touch '+name.toUpperCase()+', hold PANELVIEW ENABLE (H) and touch RELEASE.'}
  else if(!s.locked&&s.shutSeats.length&&!s.closing){const n=s.shutSeats.length;title='Opening the empty seats';hint='The attendants take the belts off and bring the harnesses up on '+n+' empty seat'+(n>1?'s':'')+'. '+(op?'Do not lock before that: a harness only verifies again once it has been open.':'Then the loading gates are released.')}
  else if(!s.locked){title='Unloading and loading';hint=op?'Riders off to the cubbies, new riders in through the gates. LOCK ALL HARNESSES (L) when everyone is seated and the gates are shut.':'The load attendant releases the loading gates once the riders are off and holds them shut behind the new ones.'}
  else if(s.sequence){title='Dispatch sequence';hint=s.floor>swingGone?'The floor drops and swings away under the platform. The ENABLEs stay held.':'The front gate is opening; the train goes when it is open.'}
  else if(crews.some(c=>c.signal==='open')){const c=crews.find(c=>c.signal==='open');title='Attendant asks: open row '+(c.row+1);hint=op?'A hand opening and closing at row '+(c.row+1)+'. On the PanelView\'s HARNESSES screen (2) touch ROW '+(c.row+1)+', hold PANELVIEW ENABLE (H) and touch RELEASE.':'The booth opens that row on the touchscreen.'}
  else if(s.reopened){const c=crews.find(c=>c.signal==='fist');title=c?'Closed fist: lock row '+(c.row+1):'Harness open';hint=c?(op?'The guest is clear. LOCK ALL HARNESSES (L), or LOCK on the PanelView.':'The booth locks it again; then the row is checked again.'):'Wait for the attendant\'s closed fist before locking it again.'}
  else if(crews.some(c=>c.signal==='stop')){title='Attendant signalling STOP';hint=crews.filter(c=>c.signal==='stop').map(c=>panelName(c.panel)).join(', ')+': hold the train until it is sorted out.'}
  else if(crews.some(c=>c.signal!=='clear')||!s.allEnabled){const all=crews.length,n=s.enablePanels.filter(k=>s.enables[k]).length;title='Harness checks';hint='Thumbs up '+crews.filter(c=>c.signal==='clear').length+' of '+all+' · ENABLEs held '+n+' of '+all+(n<all?' · waiting on '+waitingOn(s):'')+'.'+(op?' Every one has to be held before you can dispatch.':'')}
  else if(d.mode!=='auto'&&s.floor>.005){title='Every ENABLE held';hint=op?'MANUAL: the floor selector (E) takes the floor away and opens the front gate.':'The floor goes away and the front gate opens.'}
  else if(inh.length){title='Not ready';hint=inh[0]}
  else{title='Ready to dispatch';hint=op?'ADVANCE & DISPATCH is flashing: hold both (F and Space).'+(d.mode==='auto'?' The floor goes away, the front gate opens and the train leaves.':''):'Waiting for the booth.'}
 }else{
  const t=s.trains.find(x=>x.phase==='advance')||s.waiting||s.trains[0]
  title='Station empty';hint='Train '+(t.id+1)+' '+phaseText[t.phase]+'.'
 }
 if(s.local.enabled&&!s.estopIn){title='The panels out on the ride have control';hint=op?(s.localBlock?s.localBlock.toLowerCase()+'.':'Go to one of them (the Service brake, Safety brake and Lift panel views). Brakes: hold BRAKES OPEN (Y). Lift: hold CHAIN FORWARD (C) or REVERSE (Z). When you are done, hold PANELVIEW ENABLE (H) and touch LOCAL PANELS again on screen 3 or 4, then RIDE START (I).'):'Maintenance has the brakes and the lift.'}
 if(d.mode!=='auto'&&d.power)title+=' · '+d.mode.toUpperCase()
 if(role==='attendant'){
  const c=crews[s.playerCrew],halted=s.estopIn
  if(st&&!st.v&&!st.unlocked&&!halted&&!s.closed){title='Train in station';hint=s.floor<.995?'Wait for the front gate to close and the floor to come up, then the harnesses release.':'Wait for the harnesses to release.'}
  if(st&&!s.locked&&!halted&&s.testing&&!st.seats.some(x=>x.p)){title='Empty test train · '+s.testCycles+' to go';hint='Nobody boards yet: keep the loading gates held. Once the booth locks, check your seats as always.'}
  else if(st&&!s.locked&&!halted){
   const riding=st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z<2.4)
   const toBoard=s.lanes.some((l,r)=>l.length&&s.seatsFree(st,r))
   title='Load the train'
   hint=s.panels.backLoad.airGates?(toBoard||s.boardingNow()?'Riders boarding. Turn LOADING GATES back (G) once everyone is through: each gate is held when it has swung shut.':'Everyone is through: turn LOADING GATES back (G).'):riding?'Riders unloading. Keep the gates held until the train is clear.':toBoard&&s.shutSeats.length?'Empty seats are still being opened. Keep the gates held until every harness is up.':toBoard?'Train clear: release the loading gates at your panel (G).':'Riders seating. The operator locks when everyone is in.'
  }
  const trouble=st&&!st.v?crewSeats(c).find(k=>{const i=st.seats[k].p?.issue;return i?.found&&guestIssues[i.kind]?.off}):undefined
  const stuck=s.stuckSeats[0]??-1,busy=k=>crews.some(o=>o!==c&&(o.task?.k===k||o.action?.k===k)),jam=st&&!st.v?s.seatsFor(c).find(k=>s.jammed(st.seats[k])&&!busy(k)):undefined,dirty=st&&!st.v?s.seatsFor(c).find(k=>st.seats[k].dirty&&!st.seats[k].p&&!busy(k)):undefined
  const mineShut=st&&!st.v?s.shutSeats.filter(k=>s.seatsFor(c).includes(k)):[],shut=mineShut.find(k=>!busy(k)&&!s.comingOut(Math.floor(k/SEATS)))
  if(stuck>=0&&!halted){title=s.stuckName(stuck)+' will not open';hint=busy(stuck)?'It stayed locked when the others opened. The attendant at the row is asking the booth to send the release again.':'It stayed locked when the others opened. Stand in front of row '+(Math.floor(stuck/SEATS)+1)+' and open and close your hand to the booth (O): the booth sends the release again from the PanelView.'}
  else if(jam!=null&&!halted){title='Jammed buckle · '+seatName(jam);hint='The rider cannot get the belt open. Go to the seat and open it for them (F).'}
  else if(shut!=null&&!halted){title='Open the empty seats · '+seatName(shut);hint='Take the belt off and bring the harness up (F, or click the seat): '+mineShut.length+' to go on your side. A harness only verifies again once it has been open since the train came in.'}
  else if(dirty!=null&&!halted){title=seatName(dirty)+' needs cleaning';hint='Keep the gates held and clean the seat (F).'}
  else if(st&&s.locked&&trouble!=null&&!halted){title='Take the guest off · '+seatName(trouble);hint=st.seats[trouble].lock?'Stand in front of row '+(Math.floor(trouble/SEATS)+1)+' and open and close your hand to the booth (O).':'The seat is open; the guest is getting out.'}
  else if(s.reopened&&!halted){title='Harness open';hint=c.signal==='fist'?'Closed fist held up to the booth: wait for the lock, then check the row again.':'Once the guest is clear, stand at the row and point a closed fist at the booth (C).'}
  else if(st&&s.locked&&st.unlocked&&c.signal!=='clear'&&!halted){
   const left=crewSeats(c).filter(k=>!c.checked.has(k))
   const mine=s.enables[c.panel]
   title=left.length?'Check your seats':mine?'Give the thumbs up':s.enableWanted(c.panel)?'Thumb up, and hold your ENABLE':'Back to your ENABLE'
   hint=left.length?left.length+' left · '+seatName(left[0])+' next. Click a seat or press F beside it.':mine?'Thumb up to the booth (H) and keep holding.':s.enableWanted(c.panel)?'Every harness is verified and the green ENABLE is flashing. Hold it down (N) with your thumb up (H) until the train has cleared the station.':'Your seats are checked. The ENABLE flashes once every harness on the train is verified.'
  }
  if(st&&s.locked&&c.signal==='clear'&&!halted&&!s.enables[c.panel]&&s.enablePermit){title='Hold your ENABLE';hint=s.sequence?'':'The booth cannot dispatch until you hold the green ENABLE (N). Keep it down until the train has cleared the station.'}
  else if(st&&s.enables[c.panel]&&c.signal==='clear'){title='Holding ENABLE';hint=s.sequence?'Keep holding: the floor is going away. Letting go stops the dispatch.':s.allEnabled?'Keep holding. The booth has its flashing ADVANCE & DISPATCH.':'Keep holding. Every ENABLE has to be held; still waiting on '+waitingOn(s)+'.'}
  else if(s.clearing&&c.signal==='clear'){title='Train leaving';hint=s.enables[c.panel]?'Keep holding ENABLE with your thumb up until the train has cleared the station.':'You let go early: hold ENABLE until the train has cleared the station.'}
  else if(!st&&s.panels[c.panel].enable){title='Station clear';hint='Let go of ENABLE. The next train is on its way in.'}
  // The booth cannot lock or send anything while the ride is stopped.
  if(st&&!s.run&&!s.locked&&!halted&&!c.action&&!toLoad(s,st))hint='The ride is stopped'+(fault?' ('+fault.text.toLowerCase()+')':'')+', so the booth is not locking yet. Keep the gates held and let your guests know.'
  if(c.action)hint=c.action.kind==='panel'?(c.action.button==='airGates'?'Turning the LOADING GATES switch.':c.action.button==='enable'?'Pressing ENABLE.':'Hitting the E-stop.'):({check:c.action.t<c.action.len*.55?'Pushing the harness down.':'Pulling on the belt.',open:c.action.t<c.action.len*.36?'Taking the belt off.':'Bringing the harness up.',belt:'Working the jammed buckle open.',clean:'Cleaning the seat.',measure:'Height stick.'})[c.action.kind]
 }
 // Riders stranded or being walked off comes before everything else.
 const lead=job.guide();if(lead)[title,hint]=lead
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(op&&!atDesk()&&performance.now()>=noteUntil&&(!lead&&s.run&&!s.shutdown||needsDesk(hint)))hint='Away from the desk (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint=op?'The ride is locked out for the night. Open New shift for another.':'The last riders are off and the train is closed up. Open New shift for another.';if(!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;job.report()}}
 id('title').textContent=title;id('hint').textContent=hint
 const away=s.trains.find(t=>t.phase==='course')??s.trains.find(t=>t.phase==='entry')
 id('caption').hidden=!away
 if(away){
  const part=elements.find(e=>away.s<e[0])[1],b=trackAt(away.s)
  id('caption').textContent='Train '+(away.id+1)+' · '+part+' · '+Math.round((b.p[1]+b.u[1])*3.281)+' ft up · '+Math.round(away.v*2.237)+' mph'
 }
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 const stop=blocked()
 keyHold()
 if(!stop){
  if(role!=='staff')move(dt)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 sound.update(sim,{quiet:stop||document.hidden||speed!==1,camera:v.cam,events,volume:+id('volume').value/100})
 v.draw(sim,role,ui)
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 job.paint();status(sim)
 requestAnimationFrame(frame)
}
syncViews();configureRole()
if(debug)window.__hy={get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
