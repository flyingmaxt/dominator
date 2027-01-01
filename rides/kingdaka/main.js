// Ka's app shell: shift selection, the launch panel upstairs (in the booth in
// 3D and in the side panel), the station panel and the checks of the attendant
// on right station 1, maintenance on foot with its card and sheet, the camera
// views, the status line and the render loop. What the hints say and which key
// does what: status.js. Menus, lists and the report: job.js. The player's own
// steps to cabinets, locks and jobs: onsite.js.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {kingdaka} from './ride.js'
import {newShift} from './shift.js'
import {view,views,viewNames} from './view.js'
import {controlOf,held as isHeld} from './controls.js'
import {statusOf,upkeepLine,deskKeys,deskHold,deskTurn,keyOf,boxKeys,boxNames,nextReset,place,trainText} from './status.js'
import {seatName,panelButtons} from './platform.js'
import {seatsOf,seatSpot,crewSpots,station} from './layout.js'
import {guestIssues} from './guests.js'
import {carS,SEATCOUNT,P,docks,frame as trackAt,mph} from './track.js'
import {soundscape} from './sound.js'
import {drum,floorY} from './winch.js'
import {step as walkStep} from './roam.js'
import {savePlant,savedPlant} from './service.js'
import {workCard} from '../../engine/fixcard.js'
import * as sheetData from './defects.js'
import {gateById} from './fences.js'
import {room,hoist} from './outside.js'
import {points as lockPoints} from './lockout.js'
import {jobPanel} from './job.js'
import {onSite} from './onsite.js'

const id=k=>document.getElementById(k),pi=Math.PI
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,started=false
const ui={pressed:new Set()}
const sound=soundscape({x:drum.x,y:floorY+1.6,z:drum.z},{room:{x:(room.x0+room.x1)/2,y:room.floor+1.3,z:(room.z0+room.z1)/2},hoist,locks:lockPoints})
const debug=new URLSearchParams(location.search).has('debug')
const jobName={operator:'Launch operator',attendant:'Station panel · right 1',staff:'Watching the crew',maintenance:'Maintenance',both:'Operator and maintenance'}
let pending=null   // the attendant's walk-then-act request
let reported=false // the report of a finished day has been shown
let torch=false    // maintenance's flashlight

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const pick=k=>id(k).value,both=job==='both',keep=!!over.career||pick('keepPlant')==='yes';if(both)job='operator'
 if(careerMode?.active&&!over.career)careerMode.leave()
 savePlant(sim,true)
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:both?'both':job,plant:keep?savedPlant():null,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),trains:over.career?4:Number(pick('fleet')),
  weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 sim.keepPlant=keep
 afterRole();roles.close();sound.start()
}
function afterRole(){
 pending=null;reported=false;expandDesk(false);job.close();site.stop()
 torch=!!sim.wrench&&!!sim.opening?.full;card.reset();if(id('sheet').open)id('sheet').close()
 v.setMode(role==='staff'?'station':site.own());if(role==='maintenance')v.turnTo(sim.fitter.heading??0,-.12);syncViews()
 id('job').textContent=jobName[sim.hands?'both':role];configureRole()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
function takePost(tower,job){releaseInputs();sim.handover(job);role=job;afterRole()}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:kingdaka.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
id('settings').onclick=()=>{releaseInputs();id('prefs').showModal()}
id('prefsClose').onclick=()=>id('prefs').close()
id('quality').value=v.quality;id('quality').onchange=e=>v.setQuality(e.target.value)
for(let k=0;k<SEATCOUNT;k++){const o=document.createElement('option');o.value=k;o.textContent=seatName(k)+(k%2?' (right)':' (left)');id('seatChoice').append(o)}
id('seatChoice').value=1;id('seatChoice').onchange=e=>v.setSeat(+e.target.value)
let watched=0
id('trainChoice').onchange=e=>{watched=+e.target.value;v.setTrain(watched)}
id('steady').onchange=e=>{v.steady=e.target.checked}
// Motion blur and camera shake: on, unless turned off here or the computer is
// set to reduce motion.
{let want=null;try{want=localStorage.getItem('dominator-motion')}catch{}v.moving=id('moving').checked=want?want==='on':!matchMedia('(prefers-reduced-motion: reduce)').matches}
id('moving').onchange=e=>{v.moving=e.target.checked;try{localStorage.setItem('dominator-motion',e.target.checked?'on':'off')}catch{}}

// ---- Views.
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>showView(m);id('views').append(b)}
// The booth view is the operator's own eyes: choosing it puts them back at the
// panel. Down at the cabinets maintenance is on foot, and the operator too once
// the ride stands.
function showView(m){
 if(role==='operator'&&m==='booth')return goDesk()
 if(m==='power'){if(sim.wrench&&!(site.below()&&v.mode===site.own()))return site.travel('room');site.toCabinets()}
 v.setMode(m);syncViews()
}
const shownViews=()=>views.filter(m=>m!=='mech'||role==='maintenance')
function syncViews(){id('tip').hidden=true;for(const b of id('views').children){b.setAttribute('aria-pressed',b.dataset.mode===v.mode);b.hidden=!shownViews().includes(b.dataset.mode)}}

// ---- Pointer: the launch panel in the booth view, seats and the station
// panel on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
const atDesk=()=>role!=='operator'||sim.atPanel
// Works whatever is at x, y of the picture (-1 to 1). False: nothing to press.
function touch(x,y){
 if(role==='operator'&&atDesk()){
  const c=v.pick(x,y);if(c){down(c);drag={control:c};return true}
  const q=v.pickThing(x,y);if(q){job.open(q.kind==='mic'?'pa':'phone');return true}
 }
 if(site.touch(x,y))return true
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){request(hit);return true}
 return false
}
function under(x,y){
 if(role==='operator'&&atDesk()){
  const c=v.pick(x,y);if(c)return controlName(c)
  const q=v.pickThing(x,y);if(q)return q.kind==='mic'?'Microphone (P)':'Phone (Y)'
 }
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null;return hit?hitName(hit):site.under(x,y)
}
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!blocked()&&touch(...ndc(e,canvas)))return
 drag={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointermove',e=>{
 if(drag&&!drag.control){site.looksAway();v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const text=drag?'':under(...ndc(e,canvas)),tip=id('tip')
 canvas.classList.toggle('hot',!!text);tip.hidden=!text
 if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0045),...ndc(e,canvas))},{passive:false})

// ---- The launch panel.
const keyText={Escape:'Esc'},shown=k=>k?' ('+(keyText[k]??k)+')':''
const launchId=c=>c.id==='dispatchL'||c.id==='dispatchR'
function controlName(c){
 if(launchId(c))return 'LAUNCH · both hands, hold (Space)'
 const at=c.id==='power'?' · E-STOP RESET (T), OFF and ON (O)':shown(keyOf[c.id])||(c.id.startsWith('reset:')&&nextReset(sim)===c.id.slice(6)?' (B)':'')
 const key=c.id in sim.desk.keys?sim.desk.keys[c.id]?' · hold: take the key out':' · click: put the key in':''
 return c.label+(isHeld(c.id)?' · hold':'')+at+key
}
const deskEl=id('desk'),panelWrap=id('opPanel')
function expandDesk(on){panelWrap.classList.toggle('large',on);id('expand').textContent=on?'Shrink':'Enlarge'}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
const logParts=[id('log').previousElementSibling,id('log')]
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status'),id('choices')],before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()})
function goDesk(){site.stop();Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:station.console.face,stride:0,to:null});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
// A key held down on its switch comes out; let go before that, it turns.
let keyPress=null
const holdOut=480
function keyHold(){if(keyPress&&!keyPress.done&&performance.now()-keyPress.at>holdOut){keyPress.done=true;sim.takeKey(keyPress.id)}}
function down(c){
 if(blocked()||role!=='operator')return
 if(!atDesk())return note('You are away from the panel. Walk back, or press G.')
 const s=sim
 if(launchId(c)){for(const k of ['dispatchL','dispatchR']){ui.pressed.add(k);s.press(k)}return}
 if(c.kind==='dome')return
 ui.pressed.add(c.id)
 if(c.kind==='key'){if(!s.putKey(c.id))keyPress={id:c.id,at:performance.now()};return}
 s.press(c.id,true)
}
function up(c){
 if(!c?.id)return
 if(launchId(c)){for(const k of ['dispatchL','dispatchR']){ui.pressed.delete(k);sim.press(k,false)}return}
 ui.pressed.delete(c.id)
 if(c.kind==='key'){const k=keyPress;keyPress=null;if(k&&!k.done&&k.id===c.id){if(k.id==='power')sim.turn('power',sim.desk.power?'reset':'on');else sim.turn(k.id)}return}
 if(isHeld(c.id))sim.press(c.id,false)
}
let deskDrag=null
deskEl.addEventListener('pointermove',e=>{const c=v.panel.pick(...ndc(e,deskEl));deskEl.title=c?controlName(c):'';deskEl.style.cursor=c?'pointer':'default'})
deskEl.addEventListener('pointerdown',e=>{const c=v.panel.pick(...ndc(e,deskEl));if(!c)return;deskEl.setPointerCapture(e.pointerId);down(c);deskDrag=c})
const deskUp=()=>{if(deskDrag)up(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)
// A key of the keyboard: most push one control, some do the obvious next step.
function deskKey(k){
 const hold=deskHold(k);if(hold)return controlOf[hold]
 if(!atDesk())note('You are away from the panel. Walk back, or press G.')
 else{const says=deskTurn(sim,k);if(says)note(says)}
 return null
}

// ---- The microphone, the phone, the trains and the places; the lists: job.js.
// The steps to cabinets, locks and jobs: onsite.js. What maintenance's hands are
// at: the work card, and the sheet with its lines.
const site=onSite({v,getSim:()=>sim,getRole:()=>role,atDesk,note:(t,ms)=>note(t,ms),show(m){v.setMode(m);syncViews()},goDesk,release(){releaseInputs()}})
const job=jobPanel({getSim:()=>sim,getRole:()=>role,atDesk,note:(t,ms)=>note(t,ms),clockAt:(s,t)=>clockAt(s,t),releaseInputs:()=>releaseInputs(),volume:()=>+id('volume').value/100,lockGo:site.lockGo,cabinetGo:site.cabinetGo,jobSwitch:site.jobSwitch,doorHere:site.doorHere,
 places:()=>card.places(),goTo:k=>k==='next'?site.goNext():site.travel(k)})
const card=workCard({ride:{go:['booth','station','room','front','rear','transfer','launch','fins','pulley','hall','tower','top','brakes','turn','ground','bay','stores'],title:'KINGDA KA',keyName:'The ride has to stand',storesName:'In the workshop',closed:'your own lock first'},data:sheetData,gateById,box:id('fixCard'),sheetBox:id('sheetBody'),sheetDialog:id('sheet'),sim:()=>sim,travel:z=>site.travel(z),visit:p=>site.visit(p)})
function openSheet(){if(!sim.wrench)return;releaseInputs();job.close();card.sheet()}
id('sheetOpen').onclick=openSheet;id('torch').onclick=()=>{torch=!torch};id('callOpen').onclick=()=>sim.doKey();id('closeSheet').onclick=()=>id('sheet').close()
function paintWrench(){
 const s=sim,q=s.keyOffer,b=id('callOpen');for(const k of ['goOpen','sheetOpen','torch'])id(k).hidden=!s.wrench
 id('torch').classList.toggle('lit',torch)
 b.hidden=!q;b.disabled=q?.do==='wait';b.classList.toggle('lit',!!q&&!q.soft&&q.do!=='wait');if(q&&b.textContent!==q.label)b.textContent=q.label
}

// ---- Keyboard.
const held=new Map(),moves=new Set()
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 endDrag();deskUp();moves.clear();keyPress=null
 if(sim.wrench){sim.work(false);sim.turnIt(0)}
 for(const c of held.values())up(c)
 held.clear();ui.pressed.clear()
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(blocked()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 const k=keyName(e),go=arrows[k]||k
 if(k==='Shift'){moves.add(k);return}
 if(role!=='staff'&&['W','A','S','D'].includes(go)){
  e.preventDefault()
  // With a nut, a screw or a turnbuckle in hand, left and right turn it.
  if(sim.wrench&&tuning()&&(go==='A'||go==='D')){sim.turnIt(go==='D'?1:-1);return}
  moves.add(go);pending=null;sim.op.to=null
  if(v.mode!==site.own()){const h=site.body()?.heading??0;v.setMode(site.own());if(role==='maintenance')v.turnTo(h,-.12);syncViews()}
  return
 }
 if(k==='['||k===']'){const l=shownViews();showView(l[(l.indexOf(v.mode)+(k===']'?1:l.length-1))%l.length]);return}
 if(sim.wrench&&wrenchKey(k,e))return
 if(role==='operator'){
  if(k==='P'){job.open('pa');return}
  if(k==='Y'){job.open('phone');return}
  if(k==='/'){e.preventDefault();job.open('trains');return}
  if(job.digit(k))return
  if(job.menu&&e.key==='Escape'){job.close();return}
  if(k==='G'){goDesk();return}
  if(k==='C'&&site.below()){site.doorGo(site.nearDoor());return}
  if(k==='F'&&(!atDesk()||job.locking())){job.use();return}
 }
 if(e.key==='Escape'&&screen.ownsEscape())return
 if(role==='attendant'){
  if(k==='F'){const n=nearest();if(n)request(n);return}
  if(k==='H')return sim.signal('clear')
  if(k==='X')return sim.signal('stop')
  if(k==='O')return sim.signal('open')
  if(k==='B')return goPost()
  if(boxKeys[k]){e.preventDefault();request({kind:'panel',k:boxKeys[k]})}
  return
 }
 if(role==='operator'&&deskKeys[k]){e.preventDefault();const c=deskKey(k);if(c){held.set(k,c);down(c)}}
})
// Maintenance's own keys: they work at the desk too, where none of them is a
// key of the panel. True: used.
const tuning=()=>sim.fixing?.kind.steps[sim.fixing.step]?.k==='tune'&&!sim.stepWhy(sim.fixing)
function wrenchKey(k,e){
 const mech=role==='maintenance',desk=!mech&&atDesk()
 if(k==='.'||mech&&k==='G'){job.open('go');return true}
 if(k===','){openSheet();return true}
 if(k==='\\'||!desk&&k==='V'){torch=!torch;return true}
 if(job.digit(k))return true
 if(job.menu&&e.key==='Escape'){job.close();return true}
 if(k==='H'){const q=sim.keyOffer;if(q&&!q.soft)sim.doKey();else sim.work(true);return true}
 if(desk)return false
 if(k==='E'||k==='Q')return job.ride(k==='E'?1:-1)||mech
 if(k==='Tab'&&sim.around.length>1){e.preventDefault();card.cycle();return true}
 if(k==='Enter'){if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();e.preventDefault();card.confirm();return true}
 if(/^[1-9]$/.test(k)&&card.digit(+k-1))return true
 if(!mech)return false
 if(k==='F'){job.use();return true}
 if(k==='C'&&(site.below()||v.mode==='power')){site.doorGo(site.nearDoor());return true}
 if(k==='/'){e.preventDefault();job.open('trains');return true}
 return false
}
addEventListener('keyup',e=>{
 const k=keyName(e)
 if(sim.wrench){if(k==='H')sim.work(false);if(['A','D'].includes(arrows[k]||k))sim.turnIt(0)}
 moves.delete(arrows[k]||k)
 const c=held.get(k);if(c){held.delete(k);up(c)}
})

// ---- The attendant: walk to a seat or the panel, then act.
const me=()=>sim.crews[sim.playerCrew],mine=()=>{const c=me();return seatsOf(docks[c.dock],c.post)}
function hitName(hit){
 if(hit.kind==='panel')return boxNames[hit.k]+shown(Object.keys(boxKeys).find(k=>boxKeys[k]===hit.k))
 return seatName(hit.k)+(hit.kind==='clean'?' · clean the seat':' · push the lap bar down, pull on the belt')
}
const homeSpot=()=>crewSpots[sim.playerCrew]
const spotFor=hit=>hit.kind==='panel'?homeSpot():seatSpot(docks[me().dock],hit.k,me().post)
function request(hit){
 const c=me();if(!c||c.action)return
 const q=spotFor(hit)
 if(Math.hypot(c.x-q.x,c.z-q.z)<(hit.kind==='panel'?.8:.3)){act(hit);return}
 const t=sim.docks[c.dock].train
 if(hit.kind!=='panel'&&!(t&&!t.v))return note('No train standing at your place.')
 sim.walk(c,q.x,q.z,docks[c.dock].side>0?0:pi);pending=hit
}
function act(hit){
 if(sim.attendantAction(hit.kind,hit.k))return
 const D=sim.docks[me().dock]
 note(hit.kind==='check'?(!D.parked?'PARK TRAIN first (U).':D.letUp>0?'Wait until the restraints are up.':'Too far from '+seatName(hit.k).toLowerCase()+'.'):hit.kind==='clean'?'Nothing to clean there.':'Too far from the panel.')
}
function goPost(){const c=me();if(c){pending=null;sim.home(c)}}
function nearest(){
 const c=me();if(!c)return null
 const D=sim.docks[c.dock],t=D.train;let best=null,bd=1
 if(t)for(const k of mine()){const x=t.seats[k],q=seatSpot(D,k,c.post),kind=x.dirty&&!x.p?'clean':'check',d=Math.hypot(c.x-q.x,c.z-q.z)-(kind==='clean'?.4:0);if(d<bd){bd=d;best={kind,k}}}
 return best
}
// WASD or the arrows walk the player's own person: the attendant on the
// platform, the operator out of the booth and around the station, maintenance
// wherever its keys open.
let walkNote=0
function move(dt){
 const on=site.free(),c=site.body();if(!c)return
 // On the way along a line by themselves, hand over hand.
 if(on&&c.path?.length)return
 if(!on){
  if(c.action)return
  if(c.path.length&&!pending)return
  if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 if(!f&&!r){if(site.walk(dt))return letGo();if(on)c.stride=c.to!=null?1:0;return}
 site.stop();if(!on)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...sim.lanes.flat(),...role==='operator'?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz)
 if(on){c.stride=1;letGo()}
}
// Walking off lets go of everything on the panel.
function letGo(){if(role==='operator'&&!atDesk()&&held.size)releaseHeld()}
function releaseHeld(){for(const q of held.values())up(q);held.clear();ui.pressed.clear()}
const seatButtons=[],boxButtons={}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att
 if(!att)return
 const box=id('boxButtons');box.replaceChildren()
 for(const b of panelButtons){const e=boxButtons[b]=document.createElement('button');e.className='box '+b;e.onclick=()=>request({kind:'panel',k:b});box.append(e)}
 const seats=id('attSeats');seats.replaceChildren();seatButtons.length=0
 for(const k of mine()){const b=document.createElement('button');b.textContent='Row '+(Math.floor(k/2)+1);b.title=seatName(k);b.onclick=()=>request({kind:sim.docks[me().dock].train?.seats[k].dirty?'clean':'check',k});seats.append(b);seatButtons.push([b,k])}
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('stopSig').onclick=()=>sim.signal('stop')
id('openSig').onclick=()=>sim.signal('open')
function paintAttendant(){
 const s=sim,c=me(),D=s.docks[c.dock],t=D.train,q=s.dockLamps(D),beat=s.time*1.7%1<.5
 for(const b of panelButtons){
  const e=boxButtons[b],on=b==='estop'?D.estop:q[b]==='on'||q[b]==='flash'&&beat,text=(b==='gates'?'ENTRANCE GATES · '+(D.gates==='open'?'OPEN':'CLOSE'):boxNames[b])+shown(Object.keys(boxKeys).find(k=>boxKeys[k]===b))
  e.classList.toggle('lit',!!on);if(e.textContent!==text)e.textContent=text
 }
 for(const [b,k] of seatButtons){const x=t?.seats[k];b.className=c.checked.has(k)?'done':pending?.k===k?'current':x?.p?.issue?.found&&guestIssues[x.p.issue.kind]?.off?'open':'';b.disabled=!t||!D.parked;b.dataset.empty=x&&!x.p?'1':''}
 id('seatTitle').textContent='Your seats · '+mine().filter(k=>c.checked.has(k)).length+' / 9 checked'
 id('clear').classList.toggle('lit',c.signal==='clear');id('stopSig').classList.toggle('lit',c.signal==='stop');id('openSig').classList.toggle('lit',c.signal==='open')
}

// ---- Status.
let noteText='',noteUntil=0,lastNotice=null
function note(t,ms=2600){noteText=t;noteUntil=performance.now()+ms}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 const fast=s.trains.reduce((a,b)=>Math.abs(b.v)>Math.abs(a.v)?b:a),away=s.trains.find(t=>['run','free','fins'].includes(t.phase))
 id('speedo').textContent=Math.round(Math.abs(fast.v)/mph)
 id('height').textContent=away?Math.round((trackAt(carS(away.s)[0]).p[1]+.46)*3.281):0
 let {title,hint}=statusOf(s,role)
 const lead=upkeepLine(s,role,atDesk());if(lead)[title,hint]=lead
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(role==='operator'&&!atDesk()&&!lead)hint='Away from the panel (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if((s.shutdown?s.shutdown.done:s.dayDone)&&!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;job.report()}
 id('title').textContent=title;id('hint').textContent=hint
 id('caption').hidden=!away
 if(away)id('caption').textContent='Train '+(away.id+1)+' · '+place(s,away)+' · '+Math.round(trackAt(carS(away.s)[0]).p[1]*3.281)+' ft up · '+Math.round(Math.abs(away.v)/mph)+' mph'
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}
// Where every train is, for whoever wants to know at a glance.
let trainsKey=''
function paintTrains(){
 const s=sim,rows=s.trains.map(t=>[t.name??'Train '+(t.id+1),trainText(s,t)]),k=rows.join('|');if(k===trainsKey)return
 trainsKey=k;id('trains').replaceChildren(...rows.map(([a,b])=>{const d=document.createElement('div'),e=document.createElement('b');e.textContent=a;d.append(e,' '+b);return d}))
}

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 const stop=blocked()
 if(!stop){
  keyHold()
  if(role!=='staff'){move(dt);site.lead(dt,!!drag)}
  savePlant(sim)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 if(events.includes('spiel'))job.speak('Arms down, head back, hold on!')
 sound.update(sim,{quiet:stop||document.hidden||speed!==1,camera:v.cam,events,volume:+id('volume').value/100,riding:v.mode==='pov'?sim.trains[watched]:null})
 ui.still=stop
 ui.torch=torch&&!(role==='operator'&&atDesk());card.paint(role==='maintenance'||!atDesk());v.draw(sim,role,ui)
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 job.paint();paintWrench();paintTrains();status(sim)
 requestAnimationFrame(frame)
}
window.addEventListener('pagehide',()=>savePlant(sim,true))
syncViews();configureRole()
if(debug)window.__ka={site,job,places:sheetData,gateById,get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
