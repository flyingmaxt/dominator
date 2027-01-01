// Superman's app shell: shift selection, the operator panel (in the booth in 3D
// and in the side panel), the panels out along the ride, the load attendant's
// gates and checks, the camera views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {needsDesk} from '../../engine/away.js'
import {superman} from './ride.js'
import {newShift} from './shift.js'
import {view,views,viewNames,panelViews} from './view.js'
import {controls} from './desk.js'
import {pageName,pages,stepMenu} from './hmi.js'
import {fieldPanels} from './equipment.js'
import {fieldSpots,footAt} from './footway.js'
import {station,crewSeats,seatName,callName} from './platform.js'
import {at,carS,CARS,SEATS,RAIL,P,frame as trackAt} from './track.js'
import {soundscape} from './sound.js'
import {step as walkStep} from './walk.js'
import {guestIssues} from './guests.js'
import {cabinets,cabinetSpot,doorSpot,shutSpot,lookSpot,clearZ,cab,turned,room as plant} from './power.js'
import {savePlant,savedPlant} from './service.js'
import {workCard} from '../../engine/fixcard.js'
import * as sheetData from './defects.js'
import {gateById} from './fences.js'
import {jobPanel} from './job.js'
import {points as lockPoints,lockSteps} from './lockout.js'
import {deskTries} from './release.js'
import {lightSpot} from './booth.js'
const {pointById,placeOf,doorOf}=sheetData

const id=k=>document.getElementById(k)
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,started=false
// page: what the PanelView shows; menu: the marked line of its menu; logOffset:
// how many screens back the operator log is.
const ui={pressed:new Set(),page:'main',menu:0,logOffset:0}
const sound=soundscape()
const debug=new URLSearchParams(location.search).has('debug')
// What the course is doing at each place along it.
const elements=[[88,'the turn to the lift'],[154,'the lift'],[250,'the first drop'],[306,'up into the pretzel loop'],[398,'the pretzel loop'],[498,'the high turn'],[590,'the first overbanked turn'],[655,'the second overbanked turn'],[736,'the last turn'],[770,'the inline roll'],[1e9,'the brakes']]
const jobName={operator:'Operator',attendant:'Load attendant',staff:'Watching the crew',maintenance:'Maintenance',both:'Operator and maintenance'}
let pending=null   // the attendant's walk-then-act request
let holdKey=null   // what is holding ENABLE down: a key, 'pointer' or null
let reported=false // the report of a finished day has been shown
let torch=false    // maintenance's flashlight

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const pick=k=>id(k).value,both=job==='both',keep=!!over.career||pick('keepPlant')==='yes';if(both)job='operator'
 if(careerMode?.active&&!over.career)careerMode.leave()
 savePlant(sim,true)
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:both?'both':job,plant:keep?savedPlant():null,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  trains:over.career?2:Number(pick('trains')),attendants:over.career?2:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},practice:over.career?null:over.practice??(pick('practice')||null),
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 sim.keepPlant=keep
 afterRole()
 roles.close();sound.start()
}
function afterRole(){
 Object.assign(ui,{page:'main',menu:0,logOffset:0});pending=null;stroll=null;reported=false;expandDesk(false);focusTablet(false);job.close()
 torch=!!sim.wrench&&!!sim.opening?.full;card.reset();if(id('sheet').open)id('sheet').close()
 v.setMode(role==='staff'?'station':own());if(role==='maintenance')v.turnTo(sim.fitter.heading??0,-.12);syncViews()
 id('job').textContent=jobName[sim.hands?'both':role]
 configureRole()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
function takePost(tower,job){releaseInputs();sim.handover(job);role=job;afterRole()}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:superman.id,dayDone:s=>s.dayDone})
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
 // Maintenance goes to the electrical room on foot; the panels out there are
 // places of their own under Go to.
 if(role==='maintenance'&&m==='power'&&!(below()&&v.mode==='mech'))return travel('room')
 if(role==='operator'&&m==='booth')return goDesk()
 // Down to the cabinets: with the ride stopped, straight there.
 if(role==='operator'&&m==='power'&&!sim.run&&!sim.inCabinets(sim.op)){letGo();Object.assign(sim.op,{...cabinetSpot(sim.nextSwitch?.at??'plc'),heading:Math.PI})}
 const w=Object.keys(panelViews).find(k=>panelViews[k]===m)
 if(role==='operator'&&w){
  if(sim.mayEnter('op')){letGo();Object.assign(sim.op,{...walls[w].spot(),heading:fieldSpots[w].face})}
  else note(w==='transfer'?'To go out there yourself, stop the trains and turn TRANSFER (R) to ENABLE, or lock the ride out.':'To go out there yourself, stop the ride and turn OPERATION (M) to MANUAL, or lock the ride out.',4600)
 }
 v.setMode(m);syncViews()
}
// The two panels out on the ride: where their operator stands, what is on them.
const nice=t=>t[0]+t.slice(1).toLowerCase()
const walls=Object.fromEntries(Object.entries(fieldPanels).map(([k,p])=>[k,{name:nice(p.name),ops:p.ops,spot(){const q=fieldSpots[k].stand;return {x:q.x,z:q.z,y:footAt(q.x,q.z)}}}]))
// The one in reach.
const atPanel=()=>Object.keys(walls).find(k=>{const q=walls[k].spot();return Math.hypot(sim.op.x-q.x,sim.op.z-q.z)<1.15&&Math.abs(sim.op.y-q.y)<1})
const pickWall=(x,y)=>{const w=role==='operator'&&atPanel(),c=w&&v.pickWall(w,x,y);return c?{...c,wall:w}:null}
// The player's own body and view: the operator's, maintenance's or an
// attendant's; and whether it walks as its player likes.
const body=()=>role==='maintenance'?sim.fitter:role==='operator'?sim.op:sim.crews[sim.playerCrew],own=()=>role==='operator'?'booth':role==='maintenance'?'mech':'platform'
const free=()=>role==='operator'||role==='maintenance',below=()=>free()&&sim.inCabinets(body())
// The switches and doors in the electrical room; from the camera in its corner
// only the doors.
const roomView=()=>below()||v.mode==='power'
const pickCabinet=(x,y)=>{const c=roomView()?v.pickCabinet(x,y):null;return c&&(below()||c.kind==='door')?c:null}
const cabinetName=k=>cabinets.find(c=>c.id===k).name+' · '+(sim.supply[k]?'ON, switch off':'OFF, switch on')
// An open door is shut first: nobody works a switch round it.
function cabinetGo(id){
 if(!below())return
 if(sim.openCabinet)return doorGo(sim.openCabinet,()=>cabinetGo(id))
 stroll={to:cabinetSpot(id),eye:v.cabinetHandle(id),then:()=>sim.throwSwitch(id)}
}
// A cabinet's door: up to its handle, open it and step in front of it; or to
// its edge, and shut it. From the camera in the corner it goes by itself.
function doorGo(id,then){
 if(!below()){const why=sim.cabinetDoor(id);if(why)note(why,4200);return}
 const open=sim.cabDoors[id];if(!open&&sim.openCabinet)return doorGo(sim.openCabinet,()=>doorGo(id))
 const to=(open?shutSpot:doorSpot)(id),o=body()
 // Round a door that stands open.
 const via=sim.openCabinet&&Math.abs(to.x-o.x)>.25?[{x:o.x,z:Math.max(o.z,clearZ)},{x:to.x,z:Math.max(o.z,clearZ)}]:null
 stroll={to,via,eye:v.cabinetLatch(id,open),then(){
  const why=sim.cabinetDoor(id);if(why)return note(why,4200)
  if(sim.cabDoors[id]){const c=cab[id];stroll={to:lookSpot(id),eye:{...turned({x:c.left+c.door/2,z:0}),y:1.18,z:plant.front-.4},then(){}}}
  else then?.()
 }}
}
// What C does in the electrical room: {label,key}, for the button.
const doorHere=()=>{if(!below())return null;const id=nearDoor(),c=cabinets.find(c=>c.id===id);return {label:(sim.cabDoors[id]?'Shut the ':'Open the ')+(id==='plc'?'PLC cabinet':c.text+(id==='main'?'':' cabinet')),key:'C',go:()=>doorGo(id)}}
// The door for the key: the one the work is behind, the open one, or the nearest
// that can be opened.
const jobDoor=()=>{const d=sim.fixing,q=d?.kind.steps[d.step],p=sim.checking,i=p&&sim.nextItem(p),c=q?.k==='cab'?q.cab:i?doorOf(p,i):null;return c&&!sim.cabDoors[c]&&(c==='plc'||!sim.supply[c])&&!(q?.k==='cab'&&q.on)?c:null}
const nearDoor=()=>sim.wrench&&jobDoor()||sim.openCabinet||(below()?cabinets.filter(c=>c.id==='plc'||!sim.supply[c.id]).sort((a,b)=>Math.abs(doorSpot(a.id).x-body().x)-Math.abs(doorSpot(b.id).x-body().x))[0].id:'plc')
const doorName=id=>{const c=cabinets.find(c=>c.id===id);return c.name+' · '+(!sim.cabDoors[id]&&id!=='plc'&&sim.supply[id]?'door held shut while its disconnect is ON':(sim.cabDoors[id]?'shut the door':'open the door')+(nearDoor()===id?' (C)':''))}
// ---- The LOCKOUT switches with their hasps and padlocks (lockout.js): a few
// steps to the switch or the holder, then the next thing a hand does there.
const who=()=>role==='operator'?'op':role==='maintenance'?'maintenance':sim.playerCrew
const lockPlace=()=>{const q=role==='staff'?null:body();return q?sim.inCabinets(q)?'room':sim.inBooth(q)?'booth':null:null}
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
// The booth's light switch, on the post at the way in.
const flip=()=>{sim.boothLight=!sim.boothLight;sim.events.push('lightSwitch')}
const byLight=()=>role==='operator'&&!atDesk()&&sim.inBooth(sim.op)&&Math.hypot(sim.op.x-lightSpot.x,sim.op.z-lightSpot.z)<.55
function lightGo(){if(role!=='operator'||byLight())flip();else stroll={to:lightSpot,face:Math.atan2(v.lightAt.x-lightSpot.x,v.lightAt.z-lightSpot.z),eye:v.lightAt,then:flip}}
// The stool: over to the panel if need be, then down on it; or up again.
function sitGo(){
 if(role!=='operator')return
 if(sim.op.sits)return sim.standUp()
 const c=station.console,there=()=>{const why=sim.sitDown();if(why)note(why)}
 if(Math.abs(sim.op.y-P)>.3||!sim.inBooth(sim.op))return note('The stool is in the booth, at the panel (G goes there).')
 if(v.mode!=='booth'){v.setMode('booth');syncViews()}
 if(Math.hypot(sim.op.x-c.x,sim.op.z-c.z)<.05)there();else stroll={to:{x:c.x,z:c.z},face:c.face,then:there}
}
id('sitOpen').onclick=sitGo
// A few steps by itself to where a hand reaches, then what it came for.
let stroll=null
function syncViews(){id('tip').hidden=true;for(const b of id('views').children){b.setAttribute('aria-pressed',b.dataset.mode===v.mode);if(b.dataset.mode==='mech')b.hidden=role!=='maintenance'}}

// ---- Pointer: the console in the booth view, gates and seats on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
// Works whatever is at x, y of the picture (-1 to 1). False when there is
// nothing to press.
function touch(x,y){
 const c=role==='operator'&&atDesk()?v.pick(x,y,ui.page,ui):null
 if(c){grab(c);drag={control:c};return true}
 const q=pickWall(x,y)
 if(q){panelDown(q);drag={panel:q};return true}
 const b=pickCabinet(x,y)
 if(b){b.kind==='door'?doorGo(b.id):cabinetGo(b.id);return true}
 const l=pickLock(x,y)
 if(l){lockGo(l.at,sim.lockTouch(l.at,l.what,who()));return true}
 const m=v.pickMonitor(x,y)
 if(m){if(m.kind==='cctv')v.toggleMonitor(m.i);else if(m.kind==='light')lightGo();else if(m.kind==='stool')sitGo();else if(role==='operator'){if(m.kind==='key'){if(atDesk())sim.putKey(m.id)}else job.open(m.kind==='mic'?'pa':'phone')}return true}
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){if(isEnable(hit)){holdKey='pointer';drag={enable:true}}request(hit);return true}
 return false
}
// What it is called, and what sort of thing.
function under(x,y){
 const c=role==='operator'&&atDesk()?v.pick(x,y,ui.page,ui):null;if(c)return {text:controlName(c),kind:'desk'}
 const q=pickWall(x,y);if(q)return {text:panelLabel(q),kind:'wall'}
 const b=pickCabinet(x,y);if(b)return {text:(b.kind==='door'?doorName:cabinetName)(b.id),kind:'cabinet'}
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
const endDrag=()=>{if(drag?.control)drop(drag.control);if(drag?.panel)panelUp(drag.panel);if(drag?.enable&&holdKey==='pointer')holdKey=null;drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0045),...ndc(e,canvas))},{passive:false})
const keyHint=c=>c.kind!=='key'?'':!sim.desk.keys[c.id]?' · no key in it: click to put it in':(c.id==='panelPower'?sim.desk.panelKey:c.id==='mode'?false:sim.desk[c.id])?' · click to turn it OFF, then the key comes out':' · click to turn it, hold to take the key out'
const onScreen=c=>['page','hmi','menu','scroll'].includes(c.kind)
const controlName=c=>onScreen(c)?'PanelView · '+(c.label||'')+(c.kind==='hmi'?' · with PANELVIEW ENABLE (H) held':''):(c.label||c.name||'').replace(/\n/g,' ')+(c.key?' ('+c.key.replace('Digit','')+(c.hold?', hold':'')+')':c.hold?' · hold':'')+keyHint(c)

// ---- The panels out on the ride. Nobody is at one while the ride can run.
const panelLabel=c=>walls[c.wall].name+' · '+c.label.replace(/\s+/g,' ')+(c.hold?' · hold':'')+(c.key?' ('+c.key+')':'')
function panelDown(c){
 if(blocked())return
 if(c.wall==='transfer'){
  if(c.id!=='estop'&&sim.desk.mode!=='transfer')return note('The transfer panel is dead until TRANSFER in the booth is on ENABLE (R: key in, then turn).')
  if(!sim.panelPress(c.id,true)&&c.hold)note(sim.history[0]?.message)
 }else if(!sim.localPress(c.wall,c.id,true)&&c.hold)note(sim.history[0]?.message)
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
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status'),id('choices')],keys:{console:'-',log:'=',full:'0'},before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()})
// Away from the console only the platform is in reach.
const atDesk=()=>role!=='operator'||Math.abs(sim.op.x-station.console.x)<.95&&Math.abs(sim.op.z-station.console.z)<.75&&Math.abs(sim.op.y-P)<.3
function goDesk(){Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:P,heading:station.console.face,stride:0});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
// The key switches: a click puts the key in, the next ones turn it, and
// holding it takes it out again (but for OPERATION, only at OFF).
let keyPress=null
const holdOut=480
function keyHold(){if(keyPress&&!keyPress.done&&performance.now()-keyPress.at>holdOut){keyPress.done=true;sim.takeKey(keyPress.id)}}
function down(c){
 if(blocked())return
 if(!atDesk())return note('You are away from the desk. Walk back, or press G.')
 const s=sim
 if(s.handsOff.on&&role==='operator')s.showHands(false,['estop','rideStop'].includes(c.id))
 if(c.kind==='page'){ui.page=c.page;ui.logOffset=0;return}
 if(c.kind==='menu'){const q=stepMenu(ui.menu,c);if(q.page)ui.page=q.page;else ui.menu=q.menu;return}
 if(c.kind==='scroll'){ui.logOffset=Math.max(0,Math.min(Math.ceil(s.history.length/15)-1,ui.logOffset+c.step));return}
 if(role!=='operator')return
 if(c.kind==='hmi'){if(!s.hmi(c.action)&&s.history[0]?.at===s.time)note(s.history[0].message);return}
 ui.pressed.add(c.id)
 if(c.kind==='key'){
  if(!s.putKey(c.id))keyPress={id:c.id,at:performance.now()}
  return
 }
 if(c.kind==='mush'){s.press('estop');return}
 if(c.speaker||c.spiel){s.press(c.id);return}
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
// The two ADVANCE DISPATCH take a hand each: a pointer on either one stands for
// both hands, the keys (Enter and Space) are one each.
const pair=c=>{const id={dispatchL:'dispatchR',dispatchR:'dispatchL'}[c.id];return id?[c,controls.find(q=>q.id===id)]:[c]}
const grab=c=>pair(c).forEach(down),drop=c=>pair(c).forEach(up)
let deskDrag=null
deskEl.addEventListener('pointermove',e=>{
 const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.page,false,ui)
 deskEl.title=c?controlName(c):'';deskEl.style.cursor=c?'pointer':'default'
})
deskEl.addEventListener('pointerdown',e=>{
 const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.page,false,ui);if(!c)return
 deskEl.setPointerCapture(e.pointerId);grab(c);deskDrag=c
})
const deskUp=()=>{if(deskDrag)drop(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)

// ---- Keyboard.
// Every button that counts only while it is down.
const deskFree=()=>{for(const c of controls)if(c.hold)sim.press(c.id,false)}
const held=new Set(),moves=new Set(),heldPanel=new Set()
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 keyPress=null;endDrag();deskUp();moves.clear();holdKey=null;job.use(false)
 for(const c of held)up(c)
 if(sim.wrench){sim.work(false);sim.turnIt(0)}
 held.clear();ui.pressed.clear();for(const c of heldPanel)panelUp(c);heldPanel.clear();sim.releasePanel()
 deskFree()
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(blocked()||e.repeat)return
 const k=keyName(e)
 const go=arrows[k]||k
 if(k==='Shift'){moves.add(k);return}
 if(role!=='staff'&&['W','A','S','D'].includes(go)){
  e.preventDefault()
  // With a nut, a screw or a turnbuckle in hand, left and right turn it.
  if(sim.wrench&&tuning()&&(go==='A'||go==='D')){sim.turnIt(go==='D'?1:-1);return}
  moves.add(go);pending=null
  if(v.mode!==own()){const h=body()?.heading??0;v.setMode(own());if(role==='maintenance')v.turnTo(h,-.12);syncViews()}
  return
 }
 if(sim.wrench&&wrenchKey(k,e))return
 if(role==='operator'){
  // The microphone and the phone; a digit picks from an open menu.
  if(k==='P'){job.open('pa');return}
  if(k==='Y'&&!walls[atPanel()]?.ops.some(c=>c.key==='Y')){job.open('phone');return}
  if(k==='/'){e.preventDefault();job.open('trains');return}
  if(k==='Q'&&atDesk()&&(sim.passage||sim.handsOff.on)){sim.showHands();return}
  if(job.digit(k))return
  if(job.menu&&e.key==='Escape'){job.close();return}
  if(k==='G'){goDesk();return}
  if(k===';'){sitGo();return}
  if(k==='F'&&byLight()){flip();return}
  if(k==='F'&&(!atDesk()||job.locking()||job.near())){job.use(true);return}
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
  if(k==='J'){askCross();return}
  if(k==='K'){sim.crouchDown();return}
  if(k==='B'){goPost();return}
 }
 if(k==='C'&&(role==='operator'?below():role!=='attendant'&&roomView())){doorGo(nearDoor());return}
 if(k==='V'){const l=views.filter(m=>m!=='mech'||role==='maintenance'),m=l[(l.indexOf(v.mode)+(e.shiftKey?l.length-1:1))%l.length];v.setMode(m);syncViews();return}
 if(role==='operator'&&(k===','||k==='.')){ui.page=pages[(pages.indexOf(ui.page)+(k==='.'?1:pages.length-1))%pages.length];ui.logOffset=0;return}
 const w=role==='operator'&&atPanel(),q=w&&walls[w].ops.find(c=>c.key===k)
 if(q){const c={...q,wall:w};e.preventDefault();heldPanel.add(c);panelDown(c);return}
 if(e.key==='Escape'&&screen.ownsEscape())return
 const c=controls.find(c=>c.key===k||c.key==='Digit'+k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
// Maintenance's own keys. Whoever does both jobs has a panel full of keys at
// the desk; there only [ ] and \ are the wrench's. True: used.
const tuning=()=>sim.fixing?.kind.steps[sim.fixing.step]?.k==='tune'&&!sim.stepWhy(sim.fixing)
function wrenchKey(k,e){
 const desk=role==='operator'&&atDesk(),mech=role==='maintenance'
 if(k==='['||!desk&&k==='.'||mech&&k==='G'){job.open('go');return true}
 if(k===']'||!desk&&k===','){openSheet();return true}
 if(k==='\\'||!desk&&k==='V'&&!e.shiftKey){torch=!torch;return true}
 if(desk)return false
 if(job.menu&&job.digit(k))return true
 if(job.menu&&e.key==='Escape'){job.close();return true}
 if(k==='H'){const q=sim.keyOffer;if(q&&!q.soft)sim.doKey();else sim.work(true);return true}
 if(k==='Tab'&&sim.around.length>1){e.preventDefault();card.cycle();return true}
 if(k==='Enter'){if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();e.preventDefault();card.confirm();return true}
 if(/^[1-9]$/.test(k)&&card.digit(+k-1))return true
 if(!mech)return false
 if(k==='J'){askCross();return true}
 if(k==='F'){job.use(true);return true}
 if(k==='/'){e.preventDefault();job.open('trains');return true}
 return false
}
addEventListener('keyup',e=>{
 const k=keyName(e)
 if(sim.wrench){if(k==='H')sim.work(false);if(['A','D'].includes(arrows[k]||k))sim.turnIt(0)}
 moves.delete(arrows[k]||k);if(holdKey===k)holdKey=null;if(k==='F')job.use(false)
 for(const c of [...held])if(c.key===k||c.key==='Digit'+k){held.delete(c);up(c)}
 for(const c of [...heldPanel])if(c.key===k){heldPanel.delete(c);panelUp(c)}
})

// ---- The load attendant: walk to a seat or their box, then act.
const isEnable=hit=>hit.kind==='panel'&&hit.k.button==='enable'
const panelName=id=>station.panels[id].name.toLowerCase(),postName=c=>station.posts[c.post].name.toLowerCase()
function hitName(hit){
 if(hit.kind==='check')return seatName(hit.k)+' · pull on the harness, look at the foot flaps'
 if(hit.kind==='pull')return seatName(hit.k)+' · called out by the booth: pull up on the harness'
 if(hit.kind==='clean')return seatName(hit.k)+' · clean the seat'
 if(hit.kind==='measure')return 'Guest at gate '+(hit.k.r+1)+' · height stick'
 const {id,button}=hit.k,p=sim.panels[id]
 if(button==='estop')return (p.estop?'Pull out':'Press')+' the '+panelName(id)+' E-stop'
 if(button==='enable')return 'ENABLE · '+panelName(id)+' box · hold it down'
 return 'QUEUE GATES · turn to '+(p.airGates?'CLOSE':'OPEN')
}
function spotFor(hit){
 return hit.kind==='panel'?station.panels[hit.k.id].spot:hit.kind==='measure'?{x:station.gate(hit.k.r),z:station.gateZ-.42}:sim.seatSpot(hit.k,me().side)
}
const me=()=>sim.crews[sim.playerCrew]
function request(hit){
 const c=me();if(!c||c.action||isEnable(hit)&&c.holding)return
 const spot=spotFor(hit)
 if(Math.hypot(c.x-spot.x,c.z-spot.z)<.3){act(hit);return}
 // Onto the floor between the cars only with a train standing there.
 if(['check','pull','clean'].includes(hit.kind)&&!(sim.stationTrain&&!sim.stationTrain.v&&sim.floor>.995))return note('No train standing in the station.')
 sim.walk(c,spot.x,spot.z,hit.kind==='panel'?station.panels[hit.k.id].face:hit.kind==='measure'?0:-Math.PI/2);pending=hit
}
function act(hit){
 if(isEnable(hit)&&!holdKey){note('Hold ENABLE down: keep N (or the button) pressed.');return}
 const ok=sim.attendantAction(hit.kind,hit.k)
 if(!ok)note(['check','pull'].includes(hit.kind)?(sim.locked?'Too far from '+seatName(hit.k)+'.':'Wait until the booth has latched the harnesses before checking.'):hit.kind!=='panel'?'Too far away.':'Too far from the '+panelName(hit.k.id)+' box.')
 else if(isEnable(hit)&&!sim.enableWanted(hit.k.id))note('ENABLE is dark until every harness is locked and every flap shut, or a train is coming in. Let go, and press it when it flashes.')
}
const myPanel=()=>me().panel
function goPost(){const c=me(),h=c&&station.posts[c.post];if(c){pending=null;sim.walk(c,h.spot.x,h.spot.z,h.watch)}}
// Across the track: ask the booth for its hands, or let it be.
function askCross(){
 if(sim.askCross()){if(sim.passage?.mine&&role==='maintenance'){v.setMode(own());syncViews();v.turnTo(body().heading,-.12)}return}
 note(sim.passage?'Somebody is crossing already: one at a time.':!sim.stands?'There is a pit under the floor: cross only between the cars of a parked train, with the floor up.':'Finish what your hands are at and stand between two cars, then ask.')
}
function turnAway(){
 const q=sim.measuring,w=q&&sim.lanes[q.r]?.find(g=>g.id===q.id)
 if(!w)return note('Hold the height stick to a guest at a gate first: click them.')
 sim.turnAway(w,q.r);sim.measuring=null
}
id('turnAway').onclick=turnAway
// What a seat asks of the attendant.
const seatJob=k=>{const x=sim.stationTrain?.seats[k];return !x?null:x.called&&x.pin<2?'pull':x.dirty&&!x.p?'clean':'check'}
function nearest(){
 const c=me();if(!c)return null
 let best=null,bd=1.4
 // Beside a box: ENABLE when it is wanted, else the gate switch.
 for(const [id,p] of Object.entries(station.panels)){
  const d=Math.hypot(c.x-p.spot.x,c.z-p.spot.z)
  if(d>=Math.min(bd,1))continue
  const button=id===c.panel&&sim.enableWanted(id)?'enable':p.airGates?'airGates':null
  if(button){bd=d;best={kind:'panel',k:{id,button}}}
 }
 // What is wrong with a seat before the ordinary check.
 if(sim.stationTrain)for(const plain of [false,true])for(const k of crewSeats(c)){
  const kind=seatJob(k);if(kind==='check'!==plain||plain&&best&&best.kind!=='panel'&&best.kind!=='check')continue
  const q=spotFor({kind,k}),d=Math.hypot(c.x-q.x,c.z-q.z);if(d<Math.min(bd,1)){bd=d;best={kind,k}}
 }
 return best
}
// WASD or the arrows walk the player's own person: the attendant on the
// platform, the operator out of the booth and around the ride.
let walkNote=0
// With the hands at work the eyes stay on what they are at, and on the next one
// on the way there.
let lifted=0,gateAt=null
function handLead(dt){
 if(!sim.wrench||v.mode!==own()||drag)return
 // A lock done: the eyes come up again, to the way through.
 if(sim.unlocking){lifted=performance.now()+900;gateAt=sim.unlocking.id}
 else if(lifted){if(performance.now()<lifted)v.lead(sim.wayThrough(gateAt,body())??v.heading,-.1,1-Math.exp(-dt*6));else lifted=0;return}
 if(!(sim.gripping||sim.turning))return
 const g=sim.gauge,o=body(),p=g?.kind==='check'?g.p:g?.d&&pointById[g.d.p],i=g?.item??(g?.d?p?.items.find(i=>i.id===g.d.item):null);if(!i&&!sim.unlocking)return
 const q=i?placeOf(sim,p,i):g.g.lockAt,d=Math.hypot(q.x-o.x,q.z-o.z);if(d<.05)return
 v.lead(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.35,Math.min(1.1,Math.atan2(q.y-(o.y??P)-v.eye,Math.max(.12,d-Math.hypot(v.lean.x,v.lean.z))))),1-Math.exp(-dt*5))
}
function move(dt){
 const op=free(),c=body();if(!c)return
 // On the way along a line by themselves, hand over hand.
 if(role!=='attendant'&&c.path?.length)return
 if(!op){
  if(c.holding&&!holdKey)sim.releaseEnable(c)
  if(c.action)return
  if(c.path.length&&!pending)return
  if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 // Up off the stool first.
 if(role==='operator'&&c.sit>0&&(f||r||stroll)){sim.standUp();return}
 if(!f&&!r&&stroll){
  const q=stroll,to=q.via?.[0]??q.to,dx=to.x-c.x,dz=to.z-c.z,d=Math.hypot(dx,dz),k=Math.min(d,1.9*dt),away=q.eye?v.face(q.eye,1-Math.exp(-7*dt)):0
  if(d>.04){const x=c.x,z=c.z;walkStep(sim,c,dx/d*k,dz/d*k);c.stride=1;c.heading=Math.atan2(dx,dz);if(Math.hypot(c.x-x,c.z-z)<k*.2)stroll=null}
  else if(q.via?.length)q.via.shift()
  else{c.stride=0;c.heading=q.face??Math.PI;if(away<.12){stroll=null;q.then()}}
  return
 }
 if(!f&&!r){if(op)c.stride=0;return}
 stroll=null
 if(!op){c.path.length=0;c.low=false;if(c.down>.3)return}
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 // Other people are stepped round.
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...role==='operator'?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,undefined,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz);if(op){c.stride=1;if(role==='operator'&&!atDesk())letGo()}
}
// Walking off lets go of everything on the desk.
function letGo(){
 if(!held.size&&!ui.pressed.size)return
 for(const c of held)up(c)
 held.clear();ui.pressed.clear();deskFree()
}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att
 if(!att)return
 const gates=id('attGates');gates.replaceChildren()
 for(const [label,button] of [['Queue gates','airGates'],['ENABLE','enable'],['E-stop','estop']]){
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
 for(const k of crewSeats(me())){
  const b=document.createElement('button');b.textContent=(Math.floor(k/SEATS)+1)+'·'+(k%SEATS+1);b.title=seatName(k);b.onclick=()=>request({kind:seatJob(k)??'check',k});seats.append(b)
 }
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('crossSig').onclick=askCross
id('stopSig').onclick=()=>sim.signal('stop')
id('openSig').onclick=()=>sim.signal('open')
id('fistSig').onclick=()=>sim.signal('fist')
id('crouch').onclick=()=>sim.crouchDown()
function paintAttendant(){
 const s=sim,c=me(),st=s.stationTrain,sw=s.panels.backLoad
 ;[...id('attGates').children].forEach(b=>{
  const k=b.dataset.button
  if(k==='airGates'){b.className=sw.airGates?'open':'';b.textContent='Gates · '+(sw.airGates?'OPEN':'CLOSED')+' (G)'}
  if(k==='enable'){b.className=s.enables[c.panel]?'done':s.enableWanted(c.panel)?'current':'';b.textContent='ENABLE · '+(s.enables[c.panel]?'HELD':s.enableWanted(c.panel)?'hold down':'dark')+' (N)'}
  if(k==='estop'){const on=s.panels[c.panel].estop;b.className=on?'open':'';b.textContent=on?'Pull out E-stop':'E-stop'}
 })
 const mine=crewSeats(c)
 ;[...id('attSeats').children].forEach((b,n)=>{const k=mine[n],x=st?.seats[k],todo=x&&seatJob(k)!=='check';b.className=todo?'open':c.checked.has(k)?'done':pending?.k===k?'current':'';b.disabled=!st||!s.locked&&!todo;b.dataset.empty=x&&!x.p?'1':''})
 id('seatTitle').textContent='Your seats · '+mine.filter(k=>c.checked.has(k)).length+' / '+mine.length+' checked'
 id('crouch').textContent=(c.low?'Stand up':'Crouch')+' · K';id('crouch').classList.toggle('lit',c.low)
 for(const [b,k] of [['clear','clear'],['stopSig','stop'],['openSig','open'],['fistSig','fist']])id(b).classList.toggle('lit',c.signal===k)
 {const b=id('crossSig'),q=sim.passage,u=q?.mine?'Let it be · J':'Cross the track · J';b.classList.toggle('lit',!!q?.mine);b.disabled=!q?.mine&&!sim.mayAsk;if(b.textContent!==u)b.textContent=u}
 id('turnAway').hidden=!s.measuring||!s.lanes[s.measuring.r]?.some(g=>g.id===s.measuring.id)
}

// ---- The microphone, the phone, the release keys, and the lists: job.js.
const job=jobPanel({getSim:()=>sim,getRole:()=>role,atDesk,note:(t,ms)=>note(t,ms),clockAt:(s,t)=>clockAt(s,t),releaseInputs,volume:()=>+id('volume').value/100,lockGo,cabinetGo,jobSwitch,doorHere,mechReport,
 places:()=>card.places(),goTo:k=>k==='next'?goNext():travel(k)})
// ---- Maintenance: the work card, the sheet and the ways between the places.
const card=workCard({ride:{go:['booth','station','room','foot','drive','lift','top','svc','brakes','transfer','ground','pit','bay','deck','stores'],title:'SUPERMAN: ULTIMATE FLIGHT',keyName:'The ride has to stand',storesName:'Under the storage shed',closed:'your own lock first'},data:sheetData,gateById,box:id('fixCard'),sheetBox:id('sheetBody'),sheetDialog:id('sheet'),sim:()=>sim,travel:z=>travel(z),visit:p=>{onFoot();arrive(sim.goItem(p),p)}})
// The switch a repair waits for, behind whose door it is.
function jobSwitch(){const d=sim.wrench&&below()?sim.fixing:null,q=d?.kind.steps[d.step];return q?.k==='cab'&&!!sim.supply[q.cab]!==!!q.on&&!(q.on&&(sim.lockout.room.locks.length||sim.lockBusy('room',sim.me)))?{id:q.cab,at:q.cab,label:(q.on?'Switch on: ':'Switch off: ')+cabinets.find(c=>c.id===q.cab).name}:null}
function arrive(why,p=null){
 stroll=null;moves.clear();if(why)return note(why,5200)
 v.setMode(own());syncViews();lookAt(p);noteUntil=0
}
// The eyes go to what is to be looked at there, or along the way they came.
function lookAt(p){
 const o=body(),q=p&&sim.spotOf(p);if(!q)return v.turnTo(o.heading??0,-.12)
 const y=(o.y??P)+1.66,d=Math.hypot(q.x-o.x,q.z-o.z);v.turnTo(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.1,Math.min(.9,Math.atan2(q.y-y,Math.max(.3,d)))))
}
function travel(z){if(!sim.wrench)return;releaseInputs();if(role==='operator'){letGo();if(z==='booth')return goDesk();onFoot()}arrive(sim.mechGo(z))}
const onFoot=()=>{if(role==='operator')Object.assign(sim.op,{sits:false,sit:0})}
function goNext(){const g=sim.upkeepHint?.go;if(!g)return note('Nothing is waiting anywhere right now.');if(!pointById[g])return travel(g);onFoot();arrive(sim.goItem(g),g)}
function openSheet(){if(!sim.wrench)return;releaseInputs();job.close();card.sheet()}
id('sheetOpen').onclick=openSheet;id('torch').onclick=()=>{torch=!torch};id('crossOpen').onclick=askCross;id('callOpen').onclick=()=>sim.doKey()
id('closeSheet').onclick=()=>id('sheet').close()
function paintWrench(){
 const s=sim,c=s.passage,q=s.keyOffer,mech=role==='maintenance'
 for(const [k,t] of [['goOpen','Go to · '+(mech?'.':'[')],['sheetOpen','Sheet · '+(mech?',':']')],['torch','Flashlight · '+(mech?'V':'\\')]]){const b=id(k);b.hidden=!s.wrench;if(b.textContent!==t)b.textContent=t}
 id('torch').classList.toggle('lit',torch)
 {const b=id('callOpen');b.hidden=!q;b.disabled=q?.do==='wait';b.classList.toggle('lit',!!q&&!q.soft&&q.do!=='wait');if(q&&b.textContent!==q.label)b.textContent=q.label}
 {const b=id('crossOpen'),t=(c?.mine?'Let it be':'Cross the track')+' · J';b.hidden=!mech||!s.mayAsk&&!c?.mine;b.classList.toggle('lit',!!c?.mine);if(b.textContent!==t)b.textContent=t}
}
function mechReport(s,rows){
 const r=s.upkeepReport,left=s.sheetLeft.length
 return [...rows('Maintenance',[['Sheet lines signed',(s.sheetPoints.length-left)+' of '+s.sheetPoints.length],['Repaired by you',String(r.mine)],...r.fixed>r.mine?[['Repaired by the second technician',String(r.fixed-r.mine)]]:[],...r.falseCalls?[['Good parts marked for repair',String(r.falseCalls)]]:[],...r.overTight?[['Bolts pulled past the mark',String(r.overTight)]]:[],...r.gatesOpen?[['Gates left open',String(r.gatesOpen)]]:[]]),
  ...rows('Repairs',r.list.map(q=>[clockAt(s,q.at)+' · '+q.name,q.by==='you'?'':q.by]),'None'),...r.open.length?rows('Still to do',r.open.map(t=>[t,''])):[],...r.missed.length?rows('Signed, but it was not right',r.missed.map(t=>[t,''])):[]]
}
// Whoever of maintenance is simulated.
const tech=()=>sim.wrench?'The second technician':'Maintenance'
// What maintenance has to do next. An operator who does both reads it only
// while hands are needed; what can wait shows on the sheet.
function mechHint(s){
 if(!s.wrench)return null
 const mech=role==='maintenance',h=s.upkeepHint
 if(!h)return mech?s.opening&&!s.opened||s.shutdown||s.activeFaults.length||s.closed||s.evac?null:[s.run?'The ride is running':'The ride stands','Nothing is reported. Look at any line of the sheet you like (,), spin the wheels of a train in the storage shed, or wait for the call.']:null
 const urgent=s.wantStop||s.isolated||s.activeFaults.some(f=>f.own&&f.needsTech)||s.opening?.full&&!s.opened&&!s.opening.lock||s.openDefects.some(d=>d.kind.stop)||!s.run&&s.opened&&!s.stopping
 return urgent||mech?[h.title,h.text.replace('?.','?')+(h.go&&h.go!==(s.fixing?.p??s.checking?.id)?' There: Go to ('+(mech?'.':'[')+').':'')]:null
}
// ---- Status.
let noteText='',noteUntil=0,lastNotice=null
function note(t,ms=2600){if(!t)return;noteText=t;noteUntil=performance.now()+ms}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
// Whose thumb is not up yet, but for the one who asks.
const waitingOn=(s,but)=>s.crews.filter(c=>c!==but&&c.signal!=='clear').map(postName).join(', ')
const phaseText={depart:'leaving the station',entry:'on its way to the lift',lift:'on the lift',course:'on the course',
 sv:'on the service brake',svHold:'held on the service brake',turn:'in the turn to the safety brake',sf:'rolling onto the safety brake',sfHold:'waiting on the safety brake behind the station',advance:'moving into the station',
 tableHold:'on the transfer track',storage:'on a storage track',shunt:'moving on or off a storage track',stopped:'stopped',station:'in the station'}
// Guests still getting off, or walking through open gates.
const toLoad=(s,st)=>s.panels.backLoad.airGates||st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z>-2.4)
const rowsText=l=>(l.length>1?'rows ':'row ')+l.map(r=>r+1).join(', ')
const seatsOf=(st,r)=>st.seats.slice(r*SEATS,r*SEATS+SEATS)
// Somebody at the edge who wants to cross: [title, hint], or null.
function crossHint(s,op){
 const c=s.passage,h=s.handsOff.on;if(!c)return op&&h?['Hands off the panel','Nobody is crossing. Hands back on it: Q.']:null
 if(c.mine)return c.phase==='ask'?['Asking to cross','Your arm points across the track. Wait on this side until the operator shows both hands off the panel. J: let it be.']:c.phase==='clear'?['Both hands are off the panel','Cross now, straight over between the cars (W). The operator keeps the hands up until you are on the other side.']:['Crossing the track','Straight over, do not stop in the middle.']
 if(!op||c.phase==='walk')return null
 const who='The '+(s.crews[c.by].side?'exit':'load')+' attendant',to=c.side?'exit':'load'
 if(c.phase==='ask')return h?['Hands off the panel',who+' sees them and crosses. Keep them up until they are over.']:[who+' wants to cross','They stand at row '+(c.r+1)+' with an arm out across the track. The train is parked and the floor is up: show both hands off the panel (Q).']
 if(c.phase==='go')return ['Somebody is on the track',who+' crosses to the '+to+' side. Touch nothing.']
 return h?['They are over','Hands back on the panel: Q.']:null
}
// A train that comes off or on during the day: {title, hint} instead of what
// stands there, {more} after it, or null.
function trainsHint(s,op){
 if(!s.opened||s.closed||s.shutdown||s.evac||s.estopIn||s.latched||s.activeFaults.length)return null
 const off=s.comingOff,on=off?null:s.goingOn,t=off??on,d=s.desk,st=s.stationTrain,busy=s.field&&['store','bring'].includes(s.field.kind)
 if(!t){const test=s.trains.find(t=>t.duty==='test');return test?{more:'Train '+(test.id+1)+' goes round empty once, then the crew loads it.'}:null}
 const N='Train '+(t.id+1),sits=t.seats.some(x=>x.p),title=N+(off?' comes off':' comes on')
 if(!op)return {more:off?t.lastLoad?N+' comes off after this ride.':N+' comes off: nobody loads it.':N+' comes on.'}
 if(d.mode==='transfer')return busy?{title,hint:tech()+' is at the transfer panel. They call when the track is home and locked.'}:{more:off?N+' belongs into storage.':N+' comes out of storage.'}
 if(off){
  if(t.phase==='station')return {more:t.lastLoad?N+' comes off: this ride still goes, then nobody gets on.':sits?N+' comes off: its riders get off, nobody gets on.':N+' is not loaded any more: latch it, lock it and dispatch it empty, once round to the safety brake.'}
  if(sits||t.phase==='advance')return {more:N+' comes off: '+(sits?'its riders get off first, then it goes round empty.':'the station was free, so it comes in. Send it round empty once more.')}
  if(!s.atTable(t))return {more:N+' is out empty. Keep the other train in the station until it hangs in the safety brake.'}
  if(!st)return null
  return {title,hint:s.run?s.stopping?'The ride is stopping.':'It hangs empty in the safety brake, one jog from the transfer track: RIDE STOP (X).':busy?tech()+' is on the way to the transfer panel: TRANSFER to ENABLE (R).':'TRANSFER to ENABLE (R). At the transfer panel: TRAIN FORWARD (C), TRACK TO STORAGE (Y), TRAIN REVERSE (Z), and the track home (Q). Or have '+tech().toLowerCase()+' do it: phone (Y).'}
 }
 if(s.run)return s.stopping?{title,hint:'The ride is stopping.'}:!st||st.v||s.sequence||s.arrival||st.seats.some(x=>x.p?.state==='riding')?{more:N+' comes on: RIDE STOP (X) once the other train stands in the station and its riders are off.'}:{title,hint:'The other train stands in the station: RIDE STOP (X), then '+N.toLowerCase()+' comes out of storage.'}
 return {title,hint:busy?tech()+' is on the way to the transfer panel: TRANSFER to ENABLE (R).':'TRANSFER to ENABLE (R). At the transfer panel: TRACK TO STORAGE (Y) to the train, TRAIN FORWARD (C), then the track home (Q). Or have '+tech().toLowerCase()+' do it: phone (Y).'}
}
// What to do next in TRANSFER.
function transferHint(s,op){
 const q=s.transfer,b=s.table,w=s.onTransfer,st=s.stationTrain,wait=s.trains.find(t=>t.phase==='sfHold'),lane=s.tableStored
 if(!op)return ['Transfer','The ride is down while a train is moved onto or off a storage track.']
 if(b.moving||s.tableStop<0)return ['Transfer track moving','Hold TRACK TO STORAGE (Y) or TRACK TO RIDE (Q): it stops by itself wherever it lines up, and goes on after a new press. Then the lock pins drive in.']
 if(b.lock<1)return ['Transfer track · lock pins',q.ride||q.storage?'It is lined up. Let go and the pins drive in.':'The pins are moving.']
 if(s.trains.some(t=>t.phase==='shunt'))return ['Train between the transfer track and storage','TRAIN REVERSE (Z) takes it into storage, TRAIN FORWARD (C) brings it out. Hold until it stops by itself.']
 if(s.trains.some(t=>t.phase==='advance'))return ['Train moving to or from the transfer track','TRAIN FORWARD (C) toward the station, TRAIN REVERSE (Z) back. Hold until it stops by itself.']
 if(lane!=null){
  const in1=s.storedIn(lane)
  return ['Transfer track at storage '+(lane+1),w?(in1?'This track is taken: hold TRACK TO '+(lane?'RIDE (Q)':'STORAGE (Y)')+' for the other one.':'Hold TRAIN REVERSE (Z) to roll the train in, or TRACK TO RIDE (Q) to take it back.'):in1?'Hold TRAIN FORWARD (C) to bring the stored train out, or TRACK TO RIDE (Q) to go back empty.':'Hold TRACK TO RIDE (Q)'+(lane?'.':', or TRACK TO STORAGE (Y) for the second track.')]
 }
 const back=' Go back to the desk and turn TRANSFER to OFF (R) when the track is home and locked.'
 if(w)return ['Transfer track at the ride','Train '+(w.id+1)+' is on it. Hold TRACK TO STORAGE (Y) to put it away'+(st?'.':', or TRAIN FORWARD (C) to send it into the station.')+back]
 const up=st&&st.up.every(u=>u===1)&&st.pins.every(p=>p===1)&&s.sam===0
 const from=[wait&&'TRAIN FORWARD (C) rolls the waiting train onto it.',
  !wait&&st&&(!up||s.floor>.005?'To put the station train away it has to hang like in flight: harnesses locked, then hold CHASSIS UP (E) at the desk until the seats are up and pinned and the floor is down.':'TRAIN REVERSE (Z) backs the empty station train onto it.'),
  s.stored&&'TRACK TO STORAGE (Y) fetches the stored train.'].filter(Boolean)
 return ['Transfer track at the ride',from.join(' ')+back]
}
// A train standing in the station, for the booth or somebody watching.
function stationText(s,st,op){
 const d=s.desk,crews=s.crews,riders=st.seats.some(x=>x.p),lanes=s.lanes.some(l=>l.length)
 if(s.arrival){
  const held=s.allEnabled,k=s.arrival.stage
  return ['Train in station',k==='link'||k==='unpin'?'The brace under each car takes hold of its chassis and the lock pins let go.':k==='wait'&&!held?'The seats come down once the rear load attendant holds ENABLE, with every thumb up.'+(waitingOn(s)?' Waiting on '+waitingOn(s)+'.':''):k==='floor'?'Seats down. The floor comes up under the riders.':'The seats swing down. ENABLE stays held until the floor is up.']
 }
 if(s.chassisStuck){
  const r=st.heavy
  if(crews.some(c=>c.stopFor==='legs'))return ['Legs hanging under the seats','The attendant who looks under the train has crossed their arms, and ENABLE was let go. '+(op?'Hold CHASSIS DOWN (C) until the seats are down and the floor is up. They put the feet back behind the flaps, then thumbs up and ENABLE again.':'The booth takes the seats down again; the feet go back behind the flaps.')]
  return [r!=null&&r>=0?'Row '+(r+1)+' did not come up':'Seats part of the way',(r!=null&&r>=0?'Too much weight on that car. ':'')+(op?'Hold CHASSIS DOWN (C) until the seats are down and the floor is up again.':'The booth takes the seats down again by hand.')+(r!=null&&r>=0?' Then the attendants move somebody to another row.':'')]
 }
 if(st.heavy!=null&&st.heavy>=0&&riders)return ['Row '+(st.heavy+1)+' is too heavy','The attendant at that row picks somebody to move. '+(op?'When they open and close a hand at the row: hold ROW '+(st.heavy+1)+' and press UNLOCK HARNESS (U), then FLAP UNLOCK (F).':'')]
 if(!st.unlocked&&(riders||lanes||s.testing||!s.closing))return ['Seats down, floor up',op?'Hold ALL ROWS (9) and press UNLOCK HARNESS (U), then FLAP UNLOCK (F).':'The booth unlocks the harnesses, then the foot flaps.']
 if(s.stuckSeats.length){
  const k=s.stuckSeats[0],q=st.seats[k].stuck,r=Math.floor(k/SEATS)+1
  return [s.stuckName(k)+' did not open',!op?'The booth unlocks that row once more.':q.checkAt?'Sent. Watch the seat on the TRAIN STATUS screen.':q.tries>=deskTries?'It takes the release keys.':(q.tries?'Still locked. Once more: ':'')+'hold ROW '+r+' ('+r+') and press UNLOCK HARNESS (U).']
 }
 if(!s.locked&&st.unlocked&&!st.flapsOut)return ['Harnesses open, feet still held',op?'Hold ALL ROWS (9) and press FLAP UNLOCK (F): until then nobody can get their feet out.':'The booth lets go of the foot flaps next.']
 if(!s.locked&&s.testing&&!riders)return ['Empty test train · '+s.testCycles+' to go',op?'Nobody boards until the empty trains have been round. Hold ALL ROWS (9) and LATCH HARNESS (K); the attendants push every harness and flap shut, then lock row by row and dispatch as always.':'Nobody boards until the empty trains have been round. The queue gates stay shut.']
 if(!s.locked){
  const busy=toLoad(s,st)||s.boardingNow()
  return ['Unloading and loading',op?busy?'Riders off to the left, new ones in through the queue gates. LATCH when everyone sits and the gates are shut.':'When everyone sits with the harness pulled down: hold ALL ROWS (9) and press LATCH HARNESS (K). It holds the harnesses where they are, so the attendants can go down the rows.':'The load attendant opens the queue gates once the riders are off, and shuts them behind the new ones.']
 }
 if(s.sequence){
  const k=s.sequence.stage
  return ['Dispatch sequence',k==='floor'?'The floor drops away. ENABLE stays held.':k==='up'?'The seats swing up behind the riders.':k==='pins'?'The lock pins drive in and hold the chassis up.':'The brace lets go of the cars; then the train rolls out.']
 }
 const ask=crews.find(c=>c.signal==='open'),fist=crews.find(c=>c.signal==='fist')
 if(ask){
  const r=ask.row,shut=seatsOf(st,r).some(x=>x.cmd>0&&!x.stuck)
  return ['Attendant asks: open row '+(r+1),op?'A hand opening and closing at row '+(r+1)+'. Hold ROW '+(r+1)+' ('+(r+1)+') and press '+(shut?'UNLOCK HARNESS (U), then FLAP UNLOCK (F).':'FLAP UNLOCK (F).'):'The booth opens that row.']
 }
 if(s.reopened)return [fist?'Closed fist: latch row '+(fist.row+1):'Harness open',fist?(op?'The guest is clear. Hold ROW '+(fist.row+1)+' ('+(fist.row+1)+') and press LATCH HARNESS (K); LOCK once it has been checked again.':'The booth latches it again; then the row is checked again.'):'Wait for the attendant\'s closed fist before closing it again.']
 if(crews.some(c=>c.signal==='stop'))return ['Attendant signalling STOP',crews.filter(c=>c.signal==='stop').map(postName).join(', ')+': hold the train until it is sorted out.']
 const open=s.openSeats
 if(open.length){
  const call=s.toCall
  return [(call.length?'Seat ':'Called out: ')+open.map(callName).join(', ')+(call.length?' shows OPEN':''),op?call.length?'Its pins did not go home. Call it out to the attendants: microphone (P), then 1.':'The attendant pulls up on the harness so the pins can go in.':'The pins of that seat did not go home. The attendant pulls up on the harness.']
 }
 const all=[...Array(CARS).keys()],ready=all.filter(r=>s.rowChecked(r)&&seatsOf(st,r).some(x=>x.cmd===1)),todo=all.filter(r=>seatsOf(st,r).some(x=>x.cmd===1))
 if(ready.length)return ['Checked: lock '+rowsText(ready),op?'Hold ROW '+(ready[0]+1)+' ('+(ready[0]+1)+') and press LOCK HARNESS (L). '+(ready.length>1?'Then the next one. ':'')+(todo.length-ready.length?rowsText(todo.filter(r=>!ready.includes(r)))+' still being checked.':''):'The booth locks each row right after both attendants have been over it.']
 if(todo.length)return ['Harness checks','The attendants go down the train and check every harness and every pair of flaps. '+(op?'Lock each row as soon as both of them have been over it. ':'')+'Left: '+rowsText(todo)+'.']
 if(crews.some(c=>c.signal!=='clear')||!s.allEnabled){
  return ['All rows locked','Thumbs up '+crews.filter(c=>c.signal==='clear').length+' of '+crews.length+' · ENABLE '+(s.allEnabled?'held':'not held')+(waitingOn(s)?' · waiting on '+waitingOn(s):'')+'.'+(op?' You need every thumb and the ENABLE before you can dispatch.':'')]
 }
 const inh=s.inhibits
 if(inh.length)return ['Not ready',inh[0][0]+inh[0].slice(1).toLowerCase()+'.']
 return ['Ready to dispatch',op?'Both ADVANCE DISPATCH buttons are flashing: press them together (Enter and Space). The floor drops, the seats swing up and lock, and the train leaves.':'Waiting for the booth.']
}
// The same train for the player on the load side.
function loadText(s,st,title,hint){
 const c=me(),crews=s.crews,mine=crewSeats(c),halted=s.estopIn
 if(halted)return [title,hint]
 if(s.arrivalPermit&&!s.enables[c.panel])return [s.arrival?'Hold ENABLE':'Train coming in','Look down the train: nobody near it, no feet or hands in the way. '+(waitingOn(s,c)?'Wait for the thumb of '+waitingOn(s,c)+', then':'Every other thumb is up:')+' hold the green ENABLE (N) until the seats are down and the floor is up.']
 if(s.arrivalPermit)return ['Holding ENABLE',s.arrival?.stage==='floor'?'Seats down, the floor is coming up. Keep holding until it is up.':'Keep holding while the seats swing down.']
 if(!st)return s.panels[c.panel].enable?['Station clear','Let go of ENABLE. The next train is on its way in.']:[title,hint]
 if(st.v)return s.clearing&&c.signal==='clear'?['Train leaving',s.enables[c.panel]?'Stay down, keep holding ENABLE with your thumb up until the last car is out. You stand up by yourself after that.':'You let go early: hold ENABLE until the train has cleared the station.']:[title,hint]
 if(s.chassisStuck)return [title,hint]
 const busy=k=>crews.some(o=>o!==c&&(o.task?.k===k||o.action?.k===k))
 const stuck=s.stuckSeats[0]
 if(stuck!=null&&!s.rescue)return [s.stuckName(stuck)+' will not open',busy(stuck)?'It stayed locked when the others opened. The attendant at the row is asking the booth to unlock it again.':'It stayed locked when the others opened. Stand in front of row '+(Math.floor(stuck/SEATS)+1)+' and open and close your hand to the booth (O).']
 const dirty=mine.find(k=>st.seats[k].dirty&&!st.seats[k].p&&!busy(k))
 if(dirty!=null)return [seatName(dirty)+' needs cleaning','Keep the queue gates shut and clean the seat (F).']
 if(!s.locked&&s.testing&&!st.seats.some(x=>x.p))return ['Empty test train · '+s.testCycles+' to go','Nobody boards yet: keep the queue gates shut. Once the booth latches the harnesses, check your seats as always.']
 const held=s.gateHeld
 if(!s.locked&&held&&!c.side&&c.rows.includes(held.r)&&c.action?.kind!=='talk')return ['Guest at the row '+(held.r+1)+' gate','They '+guestIssues[held.w.issue.kind].see.replace(/^is /,'are ').replace(/^wants /,'want ').replace(/ lets /,' let ').replace(/^does not /,'do not ').replace(/^comes /,'come ')+'. Click them to sort it out.']
 if(!s.locked){
  const riding=st.seats.some(x=>x.p?.state==='riding')||s.walkers.some(w=>w.state==='leave'&&w.z>-2.4),toBoard=s.lanes.some((l,r)=>l.length&&s.seatsFree(st,r))
  if(!s.run&&!toLoad(s,st))return ['Ride stopped','The booth is not latching yet. Keep the queue gates shut and let your guests know.']
  return ['Load the train',!st.unlocked||!st.flapsOut?'Wait for the booth to open the harnesses and the foot flaps.':s.panels.backLoad.airGates?(toBoard||s.boardingNow()?'Riders boarding. Turn QUEUE GATES back (G) once everyone is through.':'Everyone is through: turn QUEUE GATES back (G).'):riding?'Riders getting off on the other side. Keep the gates shut until the train is clear.':toBoard?'Train clear: open the queue gates at your box (G).':'Riders sitting down. The booth latches the harnesses when everyone is in.']
 }
 const trouble=mine.find(k=>{const i=st.seats[k].p?.issue;return i?.found&&guestIssues[i.kind]?.off})
 if(trouble!=null){const x=st.seats[trouble];return ['Take the guest off · '+seatName(trouble),x.lock||x.flap>.4?'Stand in front of row '+(Math.floor(trouble/SEATS)+1)+' and open and close your hand to the booth (O). It opens the harness first, then the foot flaps.':'The seat is open; the guest is getting out.']}
 if(s.reopened)return ['Harness open',c.signal==='fist'?'Closed fist held up to the booth: wait until it is latched, then check the row again.':'Once the guest is clear, stand at the row and point a closed fist at the booth (C).']
 if(s.panels.backLoad.airGates)return ['Queue gates still open',c.panel==='backLoad'?'Turn QUEUE GATES back at your box (G). The booth cannot dispatch while they are open.':'The rear load attendant has to shut them before the booth can dispatch.']
 const call=mine.find(k=>st.seats[k].called&&st.seats[k].pin<2)
 if(call!=null)return ['Booth calls '+callName(call),'The pins of '+seatName(call).toLowerCase()+' did not go home. Go to it and pull UP on the harness (F).']
 if(st.unlocked&&c.signal!=='clear'){
  const left=mine.filter(k=>!c.checked.has(k)),held=s.enables[c.panel]
  if(left.length)return ['Check your seats',left.length+' left · '+seatName(left[0])+' next. Click a seat or press F beside it: pull on the harness, look that the flaps hold both feet back. The booth locks each row once both sides are done.']
  if(held)return ['Give the thumbs up','Thumb up to the booth (H) and keep holding.']
  return s.enableWanted(c.panel)?['Thumb up, and hold ENABLE','Every harness is locked and the green ENABLE is flashing. '+(waitingOn(s,c)?'Wait for the thumb of '+waitingOn(s,c)+'. Then hold':'Every other thumb is up: hold')+' it down (N) with your own thumb up (H) until the train has cleared the station.']:['Back to the ENABLE box','Your seats are checked. The ENABLE flashes once every row is locked and every flap is shut.']
 }
 if(c.signal==='clear'&&!s.enables[c.panel]&&s.enablePermit)return ['Hold ENABLE',s.sequence?hint:(waitingOn(s,c)?'Wait for the thumb of '+waitingOn(s,c)+', then hold':'Hold')+' the green ENABLE (N). The booth cannot dispatch without it. Keep it down until the train has cleared the station.']
 if(s.enables[c.panel]&&c.signal==='clear')return ['Holding ENABLE',s.sequence?c.down<.5?'The floor drops and the seats swing up. Crouch down (K) and look along under the seats: no legs may hang. Keep holding.':'Look along under the seats. If legs hang down, let go of ENABLE and cross your arms (X): that stops the dispatch. Otherwise keep holding, thumb up.':waitingOn(s,c)?'Keep holding. The booth still waits for the thumb of '+waitingOn(s,c)+'.':'Keep holding. The booth has its flashing ADVANCE DISPATCH.']
 return [title,hint]
}
// Maintenance's hints come first for them. For whoever does both, the panel does
// while it says what to press before anybody may go out.
const mechLead=(s,op)=>{
 if(op&&atDesk()&&!s.isolated&&(s.alarms.length||(s.estopIn||s.latched)&&!s.needsLock&&!s.lockedOff))return null
 return (op||s.passage?.mine?null:crossHint(s,op))??mechHint(s)
}
const doing={check:'Pulling on the harness and looking at the flaps.',pull:'Pulling up on the harness.',clean:'Cleaning the seat.',talk:'Talking to the guest.',measure:'Height stick.',panel:{airGates:'Turning the QUEUE GATES switch.',enable:'Pressing ENABLE.',estop:'Hitting the E-stop.'}}
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const live=s.trains.filter(t=>t.phase!=='storage')
 id('speedo').textContent=Math.round(Math.max(0,...live.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>t.phase==='lift')
 id('height').textContent=lift?Math.round((at(carS(lift.s)[0]).y-RAIL)*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain
 let title='Superman: Ultimate Flight',hint=''
 const fault=s.activeFaults[0],tech1=tech()
 if(!d.power){title='Control power off';hint=d.panelKey?'The desk is dark.':d.keys.panelPower?'The PANEL key is at OFF: click it to turn it to ENABLE.':'The PANEL key is out: click its switch to put it in, again to turn it to ENABLE.'}
 else if(d.estop){title='Emergency stop';hint=op?'Trains hold where they are; one out on the course runs on to the service brake. Pull E-STOP out (Esc or click it), then E-STOP RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':'The operator has the E-stop in.'}
 else if(s.lockedOff&&!s.stopPressed){
  const tech=fault&&s.lockBusy('room',s.techId),left=tech&&fault.needsTech&&fault.fixAt!=null?Math.ceil(fault.fixAt-s.time):0
  title=tech?'Fault · '+fault.text:'Locked out · '+s.lockedOff.toLowerCase()
  hint=tech?(fault.needsTech?tech1+' locked the ride out for the repair'+(left>0?', about '+left+' s to go':'')+'. ':'Repaired: '+(s.wrench?'the second technician':'maintenance')+' is taking the lock off. ')+(op?(s.alarms.includes(fault.text)?'ACKNOWLEDGE (N). ':'')+'Once the lock is off: E-STOP RESET (T), ACKNOWLEDGE (N), RIDE START (I).':'')
   :role==='staff'?'The LOCKOUT switch is OFF. Nothing on the ride can move until every lock is off.'
   :s.lockedOut(who())?'Your lock is on and its key is in your pocket: you may go into the restricted area. When you are back, take the lock off again (F at the switch).'
   :s.lockBusy(s.lockout.booth.on?'room':'booth',who())?'Next: '+(job.locking()?.label.toLowerCase()??'finish it at the switch')+' (F). '+(s.lockout[s.lockout.booth.on?'room':'booth'].hands[who()]?.back?'With every lock and the hasp off, the switch goes back ON.':'Nobody goes out before their own padlock is closed and its key is out.')
   :'The LOCKOUT switch is OFF. '+(op?'To go out: hasp on, your padlock closed, key out. To run again: locks and hasp off, switch ON (F or click them).':'The operator turns it back ON.')
 }
 else if(s.estopIn){title='Emergency stop · '+s.estopWhere.toLowerCase();hint=op?(s.localEstop||s.transfer.estop?'Pull it out at that panel (click it) once it is safe':'The E-stop on the rear load box is in. Whoever pressed it pulls it out')+'; then E-STOP RESET (T), ACKNOWLEDGE (N) and RIDE START (I).':role==='attendant'&&s.panels[myPanel()]?.estop?'Pull your E-stop out once it is safe (click it on the box).':'An E-stop out by the ride is in.'}
 else if(s.latched){title='E-stop reset needed';hint=op?'Press E-STOP RESET (T), acknowledge the message (N), then RIDE START (I).':'The booth is re-arming the ride.'}
 else if(fault&&!fault.major){title=(fault.err==='train'?'Train error · ':'Ride error · ')+fault.text;const left=fault.needsTech?Math.max(1,Math.ceil((fault.fixAt??s.time+30)-s.time)):0,seen=!s.alarms.includes(fault.text)
  hint=(fault.needsTech&&fault.own?'It is yours: lock out, find the cause, repair it. ':fault.needsTech?tech1+(fault.here?' is working on it':' is on the way')+', about '+left+' s to go. ':fault.cause()?'It clears by itself in a moment. ':'Repaired. ')+(op?(seen?'':'Press ACKNOWLEDGE (N). ')+(s.run&&!s.stopping?'':'RIDE START (I) once it is clear.'):'')}
 else if(s.alarms.length){title='Message';hint=op?'Read it at the bottom of the PanelView and press ACKNOWLEDGE (N).':'The operator is acknowledging a message.'}
 else if(s.loggedOut){title='Operator logged out';hint='Logging out on the main screen takes the ride down until maintenance has entered its password. They are on the way.'}
 else if(d.mode==='transfer'){[title,hint]=transferHint(s,op)}
 else if(s.weatherHold){title='Weather hold';hint='Park Ops has the ride on hold: unload, no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='No more dispatches. Trains out on the ride run home to their brakes, then the drives stop.'}
 else if(s.manual.on){title='Manual ride activation';hint=op?'The PanelView can open the brakes one by one now: hold PANELVIEW ENABLE (H) and touch them. Turn it off again before RIDE START (I).':tech1+' is working the brakes by hand.'}
 else if(!s.run){title='Ride stopped';hint=op?'Press RIDE START (I). In MANUAL, LIFT START (O) starts the chain'+(d.mode==='manual'?'; at the box at the lift, hold JOG LIFT (C) or JOG FEEDER (Z) to creep a train on.':'.'):'The operator restarts the ride.'}
 else if(!s.liftRun){title='Lift stopped';hint=op?'Press LIFT START (O).':'The operator starts the lift.'}
 else if(st&&!st.v)[title,hint]=stationText(s,st,op)
 else if(s.trains.some(t=>t.phase==='advance')){title='Train coming in';hint='It hangs under the track with its seats up. The rear load attendant holds ENABLE so the seats can come down.'}
 else{
  const w=s.waiting,t=st??w??s.trains.find(t=>t.phase!=='storage')??s.trains[0]
  title=st?'Train leaving':'Station empty';hint='Train '+(t.id+1)+' '+phaseText[t.phase]+'.'+(op&&!st&&w&&d.mode==='manual'?' In MANUAL, both ADVANCE DISPATCH (Enter and Space) bring it in.':'')
 }
 if(d.mode==='manual'&&d.power)title+=' · MANUAL'
 if(role==='attendant'){
  const c=me()
  if(!(fault&&!fault.major)&&!s.latched&&d.power&&!s.lockedOff&&!s.stopping)[title,hint]=loadText(s,st,title,hint)
  if(c.action)hint=c.action.kind==='panel'?doing.panel[c.action.button]:doing[c.action.kind]??hint
 }
 // Riders stranded or being walked off comes before everything else.
 const lead=job.guide()??mechLead(s,op)??(s.estopIn||s.latched?null:crossHint(s,op)),swap=lead?null:trainsHint(s,op);if(lead)[title,hint]=lead
 if(swap?.title)[title,hint]=[swap.title,swap.hint];else if(swap?.more)hint=(hint?hint+' ':'')+swap.more
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(op&&!atDesk()&&performance.now()>=noteUntil&&(!lead&&s.run&&!s.shutdown&&!/back to the desk/i.test(hint)||needsDesk(hint)))hint='Away from the desk (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint=op?'The ride is locked out for the night. Open New shift for another.':'The last riders are off and the train is closed up. Open New shift for another.';if(!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;job.report()}}
 id('title').textContent=title;id('hint').textContent=hint
 const away=s.trains.find(t=>t.phase==='course')??s.trains.find(t=>t.phase==='entry')
 id('caption').hidden=!away
 if(away){
  const part=elements.find(e=>away.s<e[0])[1],b=trackAt(away.s)
  id('caption').textContent='Train '+(away.id+1)+' · '+part+' · '+Math.max(0,Math.round(b.p[1]*3.281))+' ft up · '+Math.round(away.v*2.237)+' mph'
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
  if(role!=='staff'){move(dt);handLead(dt)}
  savePlant(sim)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 sound.update(sim,{quiet:stop||document.hidden||speed!==1,camera:v.cam,events,volume:+id('volume').value/100})
 ui.torch=torch;card.paint(role==='maintenance'||!atDesk());v.draw(sim,role,ui)
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 job.paint();paintWrench();status(sim)
 requestAnimationFrame(frame)
}
window.addEventListener('pagehide',()=>savePlant(sim,true))
syncViews();configureRole()
if(debug)window.__su={places:sheetData,travel,visit:p=>arrive(sim.goItem(p),p),look:lookAt,gateById,get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
