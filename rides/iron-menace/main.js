// Iron Menace app shell: shift selection, the operator console (in the booth
// in 3D and in the side panel), the load attendant's gates and checks, the
// camera views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {needsDesk} from '../../engine/away.js'
import {ironMenace} from './ride.js'
import {newShift} from './shift.js'
import {slideGone} from './sim.js'
import {view,views,viewNames,storageZ,transferSpot} from './view.js'
import {deckY} from './trackwork.js'
import {controls} from './desk.js'
import {pages} from './hmi.js'
import {transferPanel,liftPanel} from './equipment.js'
import {station,crewSeats,sideSeats,seatName} from './platform.js'
import {at,carS,CARS,SEATS,RAIL,P,L,frame as trackAt} from './track.js'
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
const elements=[[222,'the drop'],[322,'Immelmann'],[352,'under the lift'],[430,'zero-g roll'],[512,'inclined loop'],[590,'corkscrew'],[1e9,'last turn']]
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
  attendants:over.career?4:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},practice:over.career?null:over.practice??(pick('practice')||null),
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
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>showView(m);id('views').append(b)}
// The operator's own eyes are the booth view; choosing it puts them back at
// the desk; Transfer panel and Lift panel put them at those panels when nobody
// has to be off the ride.
function showView(m){
 if(role==='operator'&&m==='booth')return goDesk()
 // Down to the cabinets: with the ride stopped, straight there.
 if(role==='operator'&&m==='power'&&!sim.run&&!sim.inCabinets(sim.op)){letGo();Object.assign(sim.op,{...cabinetSpot(sim.nextSwitch?.at??'plc'),heading:Math.PI})}
 const go=m==='transfer'?sim.desk.mode==='transfer':m==='crest'&&!sim.run&&sim.mayEnter('op')
 if(role==='operator'&&m==='crest'&&!sim.run&&!go)note('To go up there yourself, enable the lift panel first (MANUAL, HMI LIFT page 4), or lock the ride out.',4200)
 if(role==='operator'&&go){letGo();Object.assign(sim.op,{...walls[m].spot(),heading:0})}
 v.setMode(m);syncViews()
}
// The two maintenance panels: where their operator stands, what is on them.
const walls={
 transfer:{name:'Transfer panel',ops:transferPanel,spot:()=>({x:transferSpot.x-.15,y:deckY,z:transferSpot.z-.72+storageZ*sim.table.pos})},
 crest:{name:'Lift panel',ops:liftPanel,spot:()=>({x:v.liftSpot.x-.12,y:v.walk.stairY(v.liftSpot.x),z:2.62})}
}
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
const lightSpot={x:4.6,z:4.92},flip=()=>{sim.boothLight=!sim.boothLight;sim.events.push('lightSwitch')}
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
const keyHint=c=>c.kind!=='key'?'':!sim.desk.keys[c.id]?' · no key in it: click to put it in':(c.id==='panelPower'?sim.desk.panelKey:c.id==='bypass'&&sim.desk.bypass)?' · click to turn it OFF, then the key comes out':' · click to turn it, hold to take the key out'
const controlName=c=>c.kind==='page'?'HMI · '+pages[c.page]:c.kind==='hmi'?'HMI · '+c.label:c.kind==='scroll'?'HMI · scroll':(c.label||'').replace(/\n/g,' ')+(c.key?' ('+c.key+')':'')+keyHint(c)

// ---- The transfer panel on the section behind the station, and the lift
// panel at the top of the lift. Nobody is out at either while the ride can run.
const panelLabel=c=>c.kind==='isolator'?'Lift panel · isolator for the lift and crest drives, '+(sim.crest.isolated?'OFF':'on'):walls[c.wall].name+' · '+c.label.replace(/\s+/g,' ').replace('RIDE STORAGE','RIDE / STORAGE')+(c.hold?' · hold':'')+(c.key?' ('+c.key+')':'')
function panelDown(c){
 if(blocked())return
 if(c.wall==='crest'){
  if(c.id==='isolator')return sim.isolate()
  if(!sim.liftPress(c.id,true)&&c.hold)note(sim.crest.enabled||sim.liftPanelBlock?sim.history[0]?.message:'The panel is dead until the booth enables it: in MANUAL with the ride stopped, hold HMI ENABLE (H) and touch ENABLE on the HMI\'s LIFT page (4).')
  return
 }
 if(sim.desk.mode!=='transfer'&&!(c.id==='estop'&&sim.transfer.estop))return note('Nobody goes out to the transfer track while the ride can run. Turn OPERATION MODE to TRANSFER (M: key in, then turn) in the booth first.')
 if(c.kind==='sel')return sim.panelTurn()
 if(!sim.panelPress(c.id,true)&&c.hold)note(sim.transfer.enabled?sim.history[0]?.message:'The panel is dead until the booth enables it: hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL on the HMI\'s TRANSFER page (5).')
}
function panelUp(c){if(!c.hold)return;if(c.wall==='crest')sim.liftPress(c.id,false);else sim.panelPress(c.id,false)}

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
const logParts=[id('log').previousElementSibling,id('log')]
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status')],before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()||v.vr.on})
// Away from the console only the platform is in reach.
const atDesk=()=>role!=='operator'||Math.abs(sim.op.x-station.console.x)<.95&&Math.abs(sim.op.z-station.console.z)<.75&&Math.abs(sim.op.y-P)<.3
function goDesk(){Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:P,heading:Math.PI,stride:0});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
// The three key switches: a click puts the key in, the next ones turn it, and
// holding it takes it out again (the bypass and PANEL POWER only at OFF).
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
  if(k==='Y'&&atPanel()!=='transfer'){job.open('phone');return}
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
  if(k==='Z'){request({kind:'panel',k:{id:myPanel(),button:'stationStop'}});return}
  if(k==='O'){sim.signal('open');return}
  if(k==='C'){sim.signal('fist');return}
  if(k==='T'){turnAway();return}
  if(k==='B'){goPost();return}
 }
 if(k==='V'){const m=views[(views.indexOf(v.mode)+(e.shiftKey?views.length-1:1))%views.length];if(v.vr.on)showView(m);else{v.setMode(m);syncViews()}return}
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
 if(hit.kind==='check')return seatName(hit.k)+' · pull the vest down, check the belt'
 if(hit.kind==='open')return seatName(hit.k)+' · belt off, vest up'
 if(hit.kind==='belt')return seatName(hit.k)+' · open the jammed buckle'
 if(hit.kind==='clean')return seatName(hit.k)+' · clean the seat'
 if(hit.kind==='measure')return 'Guest in the row '+(hit.k.r+1)+' corral · height stick'
 const {id,button}=hit.k,p=sim.panels[id]
 if(button==='estop')return (p.estop?'Pull out':'Press')+' the '+panelName(id)+' E-stop'
 if(button==='stationStop')return (p.stop?'Pull out':'Press')+' the '+panelName(id)+' STATION STOP'
 if(button==='enable')return 'ENABLE · '+panelName(id)+' panel · hold it down'
 return 'AIR GATES · turn to '+(p.airGates?'CLOSE':'OPEN')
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
 else if(isEnable(hit)&&!sim.enableWanted(hit.k.id))note('ENABLE is dark until every restraint is verified. Let go, and press it when it flashes.')
}
const myPanel=()=>{const c=sim.crews[sim.playerCrew];const ids=Object.keys(station.panels).filter(id=>station.panels[id].side===sim.playerCrew);return ids.sort((a,b)=>Math.hypot(c.x-station.panels[a].spot.x,c.z-station.panels[a].spot.z)-Math.hypot(c.x-station.panels[b].spot.x,c.z-station.panels[b].spot.z))[0]}
function goPost(){const c=sim.crews[sim.playerCrew],h=c&&station.panels[c.panel],q=h?.post??h?.spot;if(c){pending=null;sim.walk(c,q.x,q.z,h.watch)}}
function turnAway(){
 const q=sim.measuring,w=q&&sim.lanes[q.r]?.find(g=>g.id===q.id)
 if(!w)return note('Hold the height stick to a corral guest first: click them.')
 sim.turnAway(w,q.r);sim.measuring=null
}
id('turnAway').onclick=turnAway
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
  if(d>.04){const x=c.x,z=c.z;walkStep(sim,c,dx/d*k,dz/d*k,v.walk);c.stride=1;c.heading=Math.atan2(dx,dz);if(Math.hypot(c.x-x,c.z-z)<k*.2)stroll=null}
  else{c.stride=0;c.heading=q.face??Math.PI;if(away<.12){stroll=null;q.then()}}
  return
 }
 if(!f&&!r){if(op)c.stride=0;return}
 stroll=null
 if(!op)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 // The attendants share the corral side: through a gate only when it is open.
 // Other people are stepped round.
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...op?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,v.walk,others)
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
 for(const [label,button] of [['Air gates','airGates'],['ENABLE','enable'],['Station stop','stationStop'],['E-stop','estop']]){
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
  if(k==='airGates'){b.className=sw.airGates?'open':'';b.textContent='Air gates · '+(sw.airGates?'OPEN':'CLOSE')+' (G)'}
  if(k==='enable'){b.className=s.enables[c.panel]?'done':s.enableWanted(c.panel)?'current':'';b.textContent='ENABLE · '+(s.enables[c.panel]?'HELD':s.enableWanted(c.panel)?'hold down':'dark')+' (N)'}
  if(k==='stationStop'){const on=s.panels[myPanel()].stop;b.className=on?'open':'';b.textContent=(on?'Pull out station stop':'Station stop')+' (Z)'}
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
const phaseText={depart:'leaving the station',lift:'on the lift',crest:'over the crest',hold:'held at the edge by the chain',drop:'on the drop',course:'on the course',
 br1:'on the brake run',br1Hold:'held at the end of the brake run',br2:'rolling onto the transfer track',br2Hold:'waiting on the transfer track',advance:'moving between the transfer track and the station',
 storage:'in the maintenance bay',shunt:'moving in or out of the maintenance bay',stopped:'stopped',station:'in the station'}
// What to do next in TRANSFER.
// Guests still getting off, or waiting at open gates.
const toLoad=(s,st)=>s.panels.backLoad.airGates||st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z<2.4)
function transferHint(s,op){
 const q=s.transfer,b=s.table,w=s.onTransfer
 if(!op)return ['Transfer','The ride is down while a train is moved in or out of the maintenance bay.']
 if(!q.enabled)return ['Transfer · panel not enabled','On the HMI\'s TRANSFER page (5), hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL. Then go to the Transfer panel view.']
 if(b.moving||b.lock<1&&b.pos>0&&b.pos<1)return ['Transfer track moving','Hold TRACK MOVE (Y) all the way: it stops where you let go. Then the lock pins drive in.']
 if(b.lock<1)return ['Transfer track · lock pins',q.move&&b.pos===(q.select==='storage'?1:0)?'At the end of its travel. Let go of TRACK MOVE and the pins drive in.':'The pins are moving.']
 if(s.trains.some(t=>t.phase==='shunt'))return ['Train between the transfer track and the bay','TRAIN FORWARD (C) takes it into the bay, TRAIN REVERSE (Z) brings it out. Hold until it stops by itself.']
 if(s.trains.some(t=>t.phase==='advance'))return ['Train between the transfer track and the station','TRAIN FORWARD (C) to the station, TRAIN REVERSE (Z) back. Hold until it stops by itself.']
 if(s.tableStored)return ['Transfer track at the bay',w&&!s.stored?'Hold TRAIN FORWARD (C) to roll the train into the bay, or select RIDE (Q) and hold TRACK MOVE (Y) to take it back.':s.stored&&!w?'Hold TRAIN REVERSE (Z) to bring the stored train out, or select RIDE (Q) and hold TRACK MOVE (Y) to go back empty.':'Select RIDE (Q) and hold TRACK MOVE (Y).']
 return ['Transfer track at the ride',(w?'Train '+(w.id+1)+' is on it. To store it, select STORAGE (Q) and hold TRACK MOVE (Y).':s.stationTrain?(s.floor>.005?'PLATFORM RETRACT (R) in the booth, then hold TRAIN REVERSE (Z) to back the empty station train onto it.':'Hold TRAIN REVERSE (Z) to back the empty station train onto it.')+(s.stored?' Or select STORAGE (Q) and hold TRACK MOVE (Y) to fetch the stored train.':''):s.stored?'Select STORAGE (Q) and hold TRACK MOVE (Y) to fetch the stored train.':'Select STORAGE (Q) or RIDE.')+' Turn OPERATION MODE back (M) when the track is home and locked.']
}
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const live=s.trains.filter(t=>t.phase!=='storage')
 id('speedo').textContent=Math.round(Math.max(0,...live.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>['depart','lift','crest','hold'].includes(t.phase))
 id('height').textContent=lift?Math.round((at(carS(lift.s)[0]).y-RAIL)*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain,inh=s.inhibits,crews=s.crews
 const sig=c=>({clear:'thumbs up',stop:'STOP',open:'opening and closing a hand',fist:'closed fist'})[c.signal]||(c.action?'checking':'—')
 let title='Iron Menace',hint=''
 const fault=s.activeFaults[0]
 if(!d.power){title='Control power off';hint=d.panelKey?'The desk is dark.':d.keys.panelPower?'The PANEL POWER key is at OFF: click it to turn it on.':'The PANEL POWER key is out: click its switch to put it in, again to turn it on.'}
 else if(d.estop){title='Emergency stop';hint=op?'Every train holds where it is. Pull the E-STOP out (Esc or click it), then E-STOP RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':'The operator has the E-stop in.'}
 else if(s.lockedOff&&!s.stopPressed){
  const tech=fault&&s.lockBusy('room','maintenance'),left=tech&&fault.needsTech&&fault.fixAt!=null?Math.ceil(fault.fixAt-s.time):0
  title=tech?'Fault · '+fault.text:'Locked out · '+s.lockedOff.toLowerCase()
  hint=tech?(fault.needsTech?'Maintenance locked the ride out for the repair'+(left>0?', about '+left+' s to go':'')+'. ':'Repaired: maintenance is taking its lock off. ')+(op?(s.alarms.includes(fault.text)?'ACKNOWLEDGE (N). ':'')+'Once the lock is off: E-STOP RESET (T), ACKNOWLEDGE (N), RIDE START (I).':'')
   :!op&&role!=='attendant'?'The LOCKOUT switch is OFF. Nothing on the ride can move until every lock is off.'
   :s.lockedOut(who())?'Your lock is on and its key is in your pocket: you may go into the restricted area. When you are back, take the lock off again (F at the switch).'
   :s.lockBusy(s.lockout.booth.on?'room':'booth',who())?'Next: '+(job.locking()?.label.toLowerCase()??'finish it at the switch')+' (F). '+(s.lockout[s.lockout.booth.on?'room':'booth'].hands[who()]?.back?'With every lock and the hasp off, the switch goes back ON.':'Nobody goes out before their own padlock is closed and its key is out.')
   :'The LOCKOUT switch is OFF. '+(op?'To go out: hasp on, your padlock closed, key out. To run again: locks and hasp off, switch ON (F or click them).':'The operator turns it back ON.')
 }
 else if(s.estopIn){title='Emergency stop · '+s.estopWhere.toLowerCase();hint=op?(s.crest.estop||s.transfer.estop?'Pull it out at the panel (click it) once it is safe':'A wall E-stop is in on the platform. Whoever pressed it pulls it out')+'; then E-STOP RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':role==='attendant'&&s.panels.backLoad.estop?'Pull your E-stop out once it is safe (click it on the panel).':'A wall E-stop is in.'}
 else if(s.latched){title='E-stop reset needed';hint=op?'Press E-STOP RESET (T), acknowledge the alarm (N), then RIDE START (I).':'The booth is re-arming the ride.'}
 else if(s.stationHold){title='Station stop · '+s.stationHold.name.toLowerCase();hint=op?'Whatever moves in the station holds; trains out on the course run on to their brakes. '+(s.stationStopIn?'Once the platform is clear, the attendant pulls it out; then ACKNOWLEDGE (N) and RIDE START (I).':(s.alarms.length?'It is out again. ACKNOWLEDGE (N), then ':'It is out again: ')+'RIDE START (I).'):s.stationStopIn&&s.stationStopIn===s.crews[s.playerCrew]?.panel?'The train in the station holds. Once everybody is clear of it, pull your STATION STOP out (Z).':'The train in the station holds. The booth starts it again once the platform is clear.'}
 else if(s.leaning&&!s.leaning.back&&role==='attendant'){title='Guest over the air gate';hint='Row '+(s.leaning.r+1)+' corral, and the train is rolling in. STATION STOP on your panel (Z).'}
 else if(fault&&!fault.major){title='Fault · '+fault.text;const left=fault.needsTech?Math.max(1,Math.ceil((fault.fixAt??s.time+30)-s.time)):0,seen=!s.alarms.includes(fault.text)
  hint=(fault.needsTech?(fault.here?'Maintenance is working on it':'Maintenance is on the way')+', about '+left+' s to go. ':fault.cause()?'It clears by itself in a moment. ':'Repaired. ')+(op?(seen?'':'Press ACKNOWLEDGE (N). ')+(s.run&&!s.stopping?'':'RIDE START (I) once it is clear.'):'')}
 else if(s.alarms.length){title='Alarm';hint=op?'Read it on the ALARMS page and press ACKNOWLEDGE (N).':'The operator is acknowledging an alarm.'}
 else if(d.mode==='transfer'){[title,hint]=transferHint(s,op)}
 else if(s.weatherHold){title='Weather hold';hint='Park Ops has the ride on hold: unload, no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='Trains run on to their next stopping point: the lift to the edge, the brake run to its brakes.'}
 else if(!s.run){title='Ride stopped';hint=op?'Press RIDE START (I). In MANUAL, LIFT START (K) and DROP START (O) work each section.':'The operator restarts the ride.'}
 else if(st){
  const riders=st.seats.some(x=>x.p),lanes=s.lanes.some(l=>l.length)
  if(!st.unlocked&&(riders||lanes||s.testing||!s.closing)){title='Train in station';hint=op?(s.floor<.995?(d.mode==='auto'?'The front gate closes and the floor comes up by itself in AUTO. Then UNLOCK ALL RESTRAINTS (U).':'PLATFORM EXTEND (E), then UNLOCK ALL RESTRAINTS (U) once the floor is up.'):'UNLOCK ALL RESTRAINTS (U).'):'The floor comes up and the vests release.'}
  else if(!s.locked&&s.testing&&!riders){title='Empty test train · '+s.testCycles+' to go';hint=op?'Nobody boards until the empty trains have been round. '+(s.shutSeats.length?'The attendants take every belt off and bring the vests up; then ':'')+'LOCK ALL RESTRAINTS (L), then the checks and the dispatch as always.':'Nobody boards until the empty trains have been round. The air gates stay closed.'}
  else if(s.stuckSeats.length){const k=s.stuckSeats[0],q=st.seats[k].stuck,name=s.stuckName(k);title=name+' did not open';hint=!op?'The booth sends the release again from the HMI.':q.checkAt?'RELEASE sent. Watch the '+(q.row?'row':'seat')+' on the HMI.':(q.tries?'Still locked. Try it once more: ':'')+'HMI STATION page (2): touch '+name.toUpperCase()+', hold HMI ENABLE (H) and touch RELEASE.'}
  else if(!s.locked&&s.shutSeats.length&&!s.closing){const n=s.shutSeats.length;title='Opening the empty seats';hint='The attendants take the belts off and bring the vests up on '+n+' empty seat'+(n>1?'s':'')+'. '+(op?'Do not lock before that: a restraint only verifies again once it has been open.':'Then the air gates open.')}
  else if(!s.locked){title='Unloading and loading';hint=op?'Riders off to the cubbies, new riders in from the corrals. LOCK ALL RESTRAINTS (L) when everyone is seated and the air gates are closed.':'The load attendant opens the air gates once the riders are off and closes them behind the new ones.'}
  else if(s.sequence){title='Dispatch sequence';hint=s.floor>slideGone?'The floor goes under the concrete and the front gate creaks open. The ENABLEs stay held.':'The front gate is opening; the train goes when it is open.'}
  else if(crews.some(c=>c.signal==='open')){const c=crews.find(c=>c.signal==='open');title='Attendant asks: open row '+(c.row+1);hint=op?'A hand opening and closing at row '+(c.row+1)+'. On the HMI\'s STATION page (2) touch ROW '+(c.row+1)+', hold HMI ENABLE (H) and touch RELEASE.':'The booth opens that row on the touchscreen.'}
  else if(s.reopened){const c=crews.find(c=>c.signal==='fist');title=c?'Closed fist: lock row '+(c.row+1):'Restraint open';hint=c?(op?'The guest is clear. LOCK ALL RESTRAINTS (L), or LOCK on the HMI.':'The booth locks it again; then the row is checked again.'):'Wait for the attendant\'s closed fist before locking it again.'}
  else if(crews.some(c=>c.signal==='stop')){title='Attendant signalling STOP';hint=crews.filter(c=>c.signal==='stop').map(c=>panelName(c.panel)).join(', ')+': hold the train until it is sorted out.'}
  else if(crews.some(c=>c.signal!=='clear')||!s.allEnabled){const all=crews.length,n=s.enablePanels.filter(k=>s.enables[k]).length;title='Restraint checks';hint='Thumbs up '+crews.filter(c=>c.signal==='clear').length+' of '+all+' · ENABLEs held '+n+' of '+all+(n<all?' · waiting on '+waitingOn(s):'')+'.'+(op?' Every one has to be held before you can dispatch.':'')}
  else if(d.mode!=='auto'&&s.floor>.005){title='Every ENABLE held';hint=op?'MANUAL: PLATFORM RETRACT (R) sends the floor under the concrete and opens the front gate.':'The floor goes away and the front gate opens.'}
  else if(inh.length){title='Not ready';hint=inh[0]}
  else{title='Ready to dispatch';hint=op?'ADVANCE & DISPATCH is flashing: hold both (F and Space).'+(d.mode==='auto'?' The floor goes away, the front gate opens and the train leaves.':''):'Waiting for the booth.'}
 }else{
  const t=s.trains.find(x=>x.phase==='advance')||s.waiting||s.trains[0]
  title='Station empty';hint='Train '+(t.id+1)+' '+phaseText[t.phase]+'.'
 }
 if(s.crest.enabled&&!s.estopIn){title='Lift panel has control';hint=op?(s.liftPanelBlock?s.liftPanelBlock.toLowerCase()+'.':'At the Lift panel, hold LIFT JOG FORWARD (C) to creep the chain and a stopped train up to the edge, LIFT JOG REVERSE (Z) to run the chain back. When you are done: HMI LIFT page (4), hold HMI ENABLE (H) and touch DISABLE. Then RIDE START (I).'):'Maintenance has the lift.'}
 else if(s.crest.isolated){title='Lift drives isolated';hint='The isolator under the Lift panel at the top of the lift is off. Turn it back on before RIDE START.'}
 if(d.mode!=='auto'&&d.power)title+=' · '+d.mode.toUpperCase()
 if(role==='attendant'){
  const c=crews[s.playerCrew],halted=s.estopIn
  if(st&&!st.v&&!st.unlocked&&!halted&&!s.closed){title='Train in station';hint=s.floor<.995?'Wait for the front gate to close and the floor to come up, then the vests release.':'Wait for the vests to release.'}
  if(st&&!s.locked&&!halted&&s.testing&&!st.seats.some(x=>x.p)){title='Empty test train · '+s.testCycles+' to go';hint='Nobody boards yet: keep the air gates closed. Once the booth locks, check your seats as always.'}
  else if(st&&!s.locked&&!halted){
   const riding=st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z<2.4)
   const toBoard=s.lanes.some((l,r)=>l.length&&s.seatsFree(st,r))
   title='Load your rows'
   hint=s.panels.backLoad.airGates?(toBoard||s.boardingNow()?'Riders boarding. Turn the air gates to CLOSE (G) once everyone is through.':'Everyone is through: turn the air gates to CLOSE (G).'):riding?'Riders unloading. Keep the air gates closed until the train is clear.':toBoard&&s.shutSeats.length?'The other attendants are still opening empty seats. Keep the air gates closed until every vest is up.':toBoard?'Train clear: turn the air gates to OPEN at the back load panel (G).':'Riders seating. The operator locks when everyone is in.'
  }
  const trouble=st&&!st.v?crewSeats(c).find(k=>{const i=st.seats[k].p?.issue;return i?.found&&guestIssues[i.kind]?.off}):undefined
  const stuck=s.stuckSeats[0]??-1,busy=k=>crews.some(o=>o!==c&&(o.task?.k===k||o.action?.k===k)),jam=st&&!st.v?s.seatsFor(c).find(k=>s.jammed(st.seats[k])&&!busy(k)):undefined,dirty=st&&!st.v?s.seatsFor(c).find(k=>st.seats[k].dirty&&!st.seats[k].p&&!busy(k)):undefined
  const mineShut=st&&!st.v?s.shutSeats.filter(k=>s.seatsFor(c).includes(k)):[],shut=mineShut.find(k=>!busy(k)&&!s.comingOut(Math.floor(k/SEATS)))
  if(stuck>=0&&!halted){title=s.stuckName(stuck)+' will not open';hint=busy(stuck)?'It stayed locked when the others opened. The attendant at the row is asking the booth to send the release again.':'It stayed locked when the others opened. Stand in front of row '+(Math.floor(stuck/SEATS)+1)+' and open and close your hand to the booth (O): the booth sends the release again from the HMI.'}
  else if(jam!=null&&!halted){title='Jammed buckle · '+seatName(jam);hint='The rider cannot get the belt open. Go to the seat and open it for them (F).'}
  else if(shut!=null&&!halted){title='Open the empty seats · '+seatName(shut);hint='Take the belt off and bring the vest up (F, or click the seat): '+mineShut.length+' to go on your side. A restraint only verifies again once it has been open since the train came in.'}
  else if(dirty!=null&&!halted){title=seatName(dirty)+' needs cleaning';hint='Keep the air gates closed and clean the seat (F).'}
  else if(st&&s.locked&&trouble!=null&&!halted){title='Take the guest off · '+seatName(trouble);hint=st.seats[trouble].lock?'Stand in front of row '+(Math.floor(trouble/SEATS)+1)+' and open and close your hand to the booth (O).':'The seat is open; the guest is getting out.'}
  else if(s.reopened&&!halted){title='Restraint open';hint=c.signal==='fist'?'Closed fist held up to the booth: wait for the lock, then check the row again.':'Once the guest is clear, stand at the row and point a closed fist at the booth (C).'}
  else if(st&&s.locked&&st.unlocked&&c.signal!=='clear'&&!halted){
   const left=crewSeats(c).filter(k=>!c.checked.has(k))
   const mine=s.enables[c.panel]
   title=left.length?'Check your seats':mine?'Give the thumbs up':s.enableWanted(c.panel)?'Thumb up, and hold your ENABLE':'Back to your ENABLE'
   hint=left.length?left.length+' left · '+seatName(left[0])+' next. Click a seat or press F beside it.':mine?'Thumbs up overhead (H) and keep holding.':s.enableWanted(c.panel)?'Every restraint is verified and the green ENABLE is flashing. Hold it down (N) with your thumb up (H) until the train has cleared the station.':'Your seats are checked. The ENABLE flashes once every restraint on the train is verified.'
  }
  if(st&&s.locked&&c.signal==='clear'&&!halted&&!s.enables[c.panel]&&s.enablePermit){title='Hold your ENABLE';hint=s.sequence?'':'The booth cannot dispatch until you hold the green ENABLE (N). Keep it down until the train has cleared the station.'}
  else if(st&&s.enables[c.panel]&&c.signal==='clear'){title='Holding ENABLE';hint=s.sequence?'Keep holding: the floor is going away. Letting go stops the dispatch.':s.allEnabled?'Keep holding. The booth has its flashing ADVANCE & DISPATCH.':'Keep holding. Every ENABLE has to be held; still waiting on '+waitingOn(s)+'.'}
  else if(s.clearing&&c.signal==='clear'){title='Train leaving';hint=s.enables[c.panel]?'Keep holding ENABLE with your thumb up until the train has cleared the station.':'You let go early: hold ENABLE until the train has cleared the station.'}
  else if(!st&&s.panels[c.panel].enable){title='Station clear';hint='Let go of ENABLE. The next train is on its way in.'}
  // The booth cannot lock or send anything while the ride is stopped.
  if(st&&!s.run&&!s.locked&&!halted&&!c.action&&!toLoad(s,st))hint='The ride is stopped'+(fault?' ('+fault.text.toLowerCase()+')':'')+', so the booth is not locking yet. Keep the air gates closed and let your guests know.'
  if(c.action)hint=c.action.kind==='panel'?(c.action.button==='airGates'?'Turning the air gate switch.':c.action.button==='enable'?'Pressing ENABLE.':c.action.button==='stationStop'?(s.panels[c.action.id].stop?'Pulling STATION STOP out.':'Pressing STATION STOP.'):'Hitting the E-stop.'):({check:c.action.t<c.action.len*.55?'Pulling the vest down.':'Pulling on the belt.',open:c.action.t<c.action.len*.36?'Taking the belt off.':'Bringing the vest up.',belt:'Working the jammed buckle open.',clean:'Cleaning the seat.',measure:'Height stick.'})[c.action.kind]
 }
 // Riders stranded or being walked off comes before everything else.
 const lead=job.guide();if(lead)[title,hint]=lead
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(op&&!atDesk()&&performance.now()>=noteUntil&&(!lead&&s.run&&!s.shutdown||needsDesk(hint)))hint='Away from the desk (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint=op?'The ride is locked out for the night. Open New shift for another.':'The last riders are off and the train is closed up. Open New shift for another.';if(!reported&&role!=='staff'&&!careerMode.active&&!v.vr.on&&!blocked()){reported=true;job.report()}}
 id('title').textContent=title;id('hint').textContent=hint
 const away=s.trains.find(t=>t.phase==='course')
 id('caption').hidden=!away
 if(away){
  const part=elements.find(e=>away.s<e[0])[1],b=trackAt(away.s)
  id('caption').textContent='Train '+(away.id+1)+' · '+part+' · '+Math.round((b.p[1]+b.u[1])*3.281)+' ft up, '+Math.round(away.v*2.237)+' mph'
 }
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}

// ---- The headset (engine/headset.js): only for looking. Every key works as
// on the flat screen; Enter presses what the middle of the view is on.
let vrWarm=false,vrSeen=false
const vrButton=id('vr')
async function enterVR(){
 if(v.vr.on)return v.vr.leave()
 releaseInputs();vrButton.blur()
 const help=why=>{id('vrWhy').textContent=why;if(!id('vrHelp').open)id('vrHelp').showModal()}
 if(!navigator.xr)return help('This browser cannot reach a headset. Chrome and Edge on Windows can, on the online page or the downloaded file.')
 vrButton.disabled=true
 try{
  if(!await navigator.xr.isSessionSupported('immersive-vr'))return help('The browser does not see a headset yet.')
  if(await v.vr.ready())vrWarm=false
  if(!vrWarm){vrButton.textContent='Preparing…';await v.warm();vrWarm=true}
  // Browsers only start a headset straight after a click.
  if(navigator.userActivation&&!navigator.userActivation.isActive){vrButton.classList.add('ready');return}
  vrSeen=false;await v.vr.enter()
  // Some browsers stay on their own loading card in the headset.
  setTimeout(()=>{
   if(v.vr.on&&!vrSeen)help('The headset has not shown a single picture of the game yet. If it is stuck on the browser\'s loading card or says the page isn\'t responding, leave VR (End) and go through the last three steps below.')
   else if(v.vr.on&&!v.vr.tracked)help('The headset is on, but SteamVR does not know where it is yet: the picture stays dark until it does. Put it on, look around the room, and check that SteamVR shows it as tracking.')
  },15000)
 }catch(e){if(e.name==='SecurityError'||e.name==='NotAllowedError')vrButton.classList.add('ready');else help('The headset did not start: '+e.message)}
 finally{vrButton.disabled=false;vrButton.textContent=v.vr.on?'Leave VR':vrButton.classList.contains('ready')?'Ready · enter VR':'VR headset'}
}
vrButton.onclick=enterVR
id('vrLeave').onclick=()=>v.vr.leave()
id('vrHelpClose').onclick=()=>id('vrHelp').close()
id('vrPicture').onchange=e=>v.vr.setPicture(e.target.value)
v.vr.use({frame,
 start(){vrButton.classList.remove('ready');vrButton.textContent='Leave VR';id('vrNote').hidden=false;id('tip').hidden=true;document.activeElement?.blur?.()},
 end(){lastVisit();releaseInputs();vrButton.textContent='VR headset';id('vrNote').hidden=true;ui.aim=null;last=performance.now();requestAnimationFrame(frame)}})
// How it ran, under the picture's size in Settings.
function lastVisit(){
 const q=v.vr.report();if(!q)return
 id('vrLast').hidden=false;id('vrLast').textContent=`Last time in the headset: ${q.fps} of ${q.of} pictures a second, ${q.wide} points wide for each eye. Each took the game ${q.script.toFixed(1)} ms${q.card?` and the graphics card ${q.card.toFixed(1)} ms`:''}.${q.level||q.size?` Cut back to keep up: picture ${q.size} of 3, detail ${q.level} of 3.`:''}`
}
const waiting=()=>document.querySelector('dialog[open]')
addEventListener('keydown',e=>{
 if(!v.vr.on)return
 const k=e.key
 if(k==='Home')v.vr.recentre()
 else if(k==='End')v.vr.leave()
 else if(waiting())return
 else if(k==='Enter'){if(!e.repeat&&!blocked()&&!touch(0,0))note('Nothing to press there. Put the mark in the middle of your view on a button, a switch or the screen.')}
 else if(k==='ArrowLeft'||k==='ArrowRight'){if(!e.repeat)v.turn((k==='ArrowLeft'?1:-1)*Math.PI/6)}
 else if(k==='8'&&!job.menu){if(!e.repeat)v.vr.card.shown=!v.vr.card.shown}
 else return
 e.preventDefault();e.stopImmediatePropagation()
},true)
addEventListener('keyup',e=>{if(v.vr.on&&e.key==='Enter')endDrag()},true)
id('vrNote').addEventListener('pointerdown',e=>{if(v.vr.on&&!blocked()&&!e.target.closest('button')){id('vrNote').setPointerCapture(e.pointerId);touch(0,0)}})
id('vrNote').addEventListener('pointerup',endDrag)
// The side panel's words on the card in the headset.
function vrCard(){
 const text=k=>id(k).hidden?'':id(k).textContent,rows=[],box=waiting()
 if(!document.hasFocus())rows.push({text:'The keyboard is in another window. Click the game\'s window on the PC.',size:36,bold:true,color:'#ff9a86'})
 if(box)rows.push({text:box.querySelector('h2')?.textContent||'Iron Menace',size:44,bold:true,color:'#ffcb6d'},{text:'This is waiting for you on the PC screen.'})
 else if(paused)rows.push({text:'Paused',size:44,bold:true,color:'#ffcb6d'})
 else{
  rows.push({text:text('title'),size:42,bold:true,color:'#ffcb6d'},{text:text('hint'),size:34})
  if(job.menu)for(const [i,q] of [...id('choices').children].entries())rows.push({text:q.textContent,size:34,bold:true,color:i?'#fff':'#9fb0bd',gap:i?4:18})
  if(!id('work').hidden)rows.push({text:text('work'),bold:true,color:'#7fd1a0',gap:14})
  if(!id('call').hidden&&id('call').firstChild)rows.push({text:id('call').firstChild.textContent,size:29,color:'#a9c9e2',gap:14})
  if(!id('tasks').hidden){
   // From the last one done on.
   const all=[...id('taskList').children],from=Math.max(0,Math.min(all.length-7,all.findIndex(q=>!q.classList.contains('done'))-1))
   rows.push({text:text('taskTitle'),size:27,bold:true,color:'#ffcb6d',gap:18},...all.slice(from,from+7).map(q=>({text:q.textContent,size:28,mark:q.className||'open',color:q.className==='done'?'#7f929f':'#dbe4ea',gap:3})))
  }
 }
 rows.push({text:id('clock').textContent+' · Enter presses what you look at · ← → turn · Home straight ahead · 8 card · End leaves VR',size:26,color:'#8fa0ad',gap:18})
 v.vr.card.write(rows)
}
let painted=0

// ---- Loop.
let last=performance.now()
// f: the headset's own frame, when it is on.
function frame(now,f){
 const vr=v.vr.on;if(vr&&!f?.getViewerPose)return
 if(vr)vrSeen=true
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
 sound.update(sim,{quiet:stop||document.hidden&&!vr||speed!==1,camera:v.cam,events,volume:+id('volume').value/100})
 if(!vr||v.vr.begin(f))v.draw(sim,role,ui)
 // The page itself is not in the headset: only what the card needs, less often.
 if(vr){
  if(v.vr.turn!==2||now-painted<110)return
  painted=now;ui.aim=stop?null:under(0,0);job.paint();status(sim);vrCard();return
 }
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 job.paint();status(sim)
 requestAnimationFrame(frame)
}
syncViews();configureRole()
if(debug)window.__im={get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
