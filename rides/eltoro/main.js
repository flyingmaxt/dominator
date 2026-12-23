// El Toro's app shell: shift selection, the operator's panel and the control
// desk (in the booth in 3D and in the side panel), the rear load attendant's
// checks and ENABLE, the camera views, the status line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {eltoro} from './ride.js'
import {newShift} from './shift.js'
import {view,views,viewNames} from './view.js'
import {controls,nameOf} from './desk.js'
import {pages} from './hmi.js'
import {station,crewSeats,seatName,inBooth} from './platform.js'
import {guestIssues,proven} from './guests.js'
import {at,carS,CARS,SEATS,PERCAR,ROWS,RAIL,P,frame as trackAt} from './track.js'
import {soundscape} from './sound.js'
import {step as walkStep} from './walk.js'

const id=k=>document.getElementById(k),pi=Math.PI
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,started=false
const ui={pressed:new Set(),page:0}
const sound=soundscape(v.debug.tw.winch.position)
const debug=new URLSearchParams(location.search).has('debug')
// What the course is doing at each place along it.
const elements=[[252,'over the top and around'],[362,'first drop · 76 degrees'],[467,'second hill'],[582,'third hill'],[702,'the far turnaround'],[832,'fourth hill'],[908,'low hill beside the lift'],[1050,'the near turnaround'],[1208,'the twister section'],[1294,'the last turns'],[1e9,'last hill and the trim brakes']]
const jobName={operator:'Operator',attendant:'Rear load attendant',staff:'Watching the crew'}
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
  attendants:over.career?4:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 afterRole();roles.close();sound.start()
}
function afterRole(){
 ui.page=0;pending=null;reported=false;expandDesk(false);focusOn('op');closeMenu()
 v.setMode(role==='operator'?'booth':role==='staff'?'station':'platform');syncViews()
 id('job').textContent=jobName[role];configureRole()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
function takePost(tower,job){releaseInputs();sim.handover(job);role=job;afterRole()}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:eltoro.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'}
id('settings').onclick=()=>{releaseInputs();id('prefs').showModal()}
id('prefsClose').onclick=()=>id('prefs').close()
id('quality').value=v.quality;id('quality').onchange=e=>v.setQuality(e.target.value)
for(let k=0;k<ROWS*SEATS;k++){const o=document.createElement('option');o.value=k;o.textContent=seatName(k)+(k%SEATS?' (right)':' (left)');id('seatChoice').append(o)}
id('seatChoice').value=1;id('seatChoice').onchange=e=>v.setSeat(+e.target.value)
id('trainChoice').onchange=e=>v.setTrain(+e.target.value)
id('steady').onchange=e=>{v.steady=e.target.checked}

// ---- Views.
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>showView(m);id('views').append(b)}
function showView(m){if(role==='operator'&&m==='booth')return goDesk();v.setMode(m);syncViews()}
function syncViews(){id('tip').hidden=true;for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}

// ---- Pointer: the consoles in the booth view, seats and the box on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
// Works whatever is at x, y of the picture (-1 to 1). False: nothing to press.
function touch(x,y){
 if(role==='operator'&&atDesk()){
  const c=v.pick(x,y,ui.page);if(c){down(c);drag={control:c};return true}
  const q=v.pickThing(x,y);if(q){openMenu(q.kind==='mic'?'pa':'phone');return true}
 }
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){if(isEnable(hit)){holdKey='pointer';drag={enable:true}}request(hit);return true}
 return false
}
function under(x,y){
 if(role==='operator'&&atDesk()){
  const c=v.pick(x,y,ui.page);if(c)return controlName(c)
  const q=v.pickThing(x,y);if(q)return q.kind==='mic'?'Microphone (P)':'Phone (Y)'
 }
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null;return hit?hitName(hit):''
}
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!blocked()&&touch(...ndc(e,canvas)))return
 drag={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointermove',e=>{
 if(drag?.enable)return
 if(drag&&!drag.control){v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const text=drag?'':under(...ndc(e,canvas)),tip=id('tip')
 canvas.classList.toggle('hot',!!text);tip.hidden=!text
 if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);if(drag?.enable&&holdKey==='pointer')holdKey=null;drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0045),...ndc(e,canvas))},{passive:false})
const keyText={Escape:'Esc'}
const controlName=c=>c.kind==='page'?'Screen · '+c.label:(c.id==='unlock'+c.car?'HARNESS UNLOCK CAR '+(c.car+1):nameOf(c))+(c.hold?' · hold':'')+(c.key?' ('+(keyText[c.key]??c.key)+')':'')

// ---- The two consoles.
const deskEl=id('desk'),panelWrap=id('opPanel'),faces={op:'Operator panel',desk:'Control desk',screen:'Screen'}
function focusOn(k){v.panel.focus(k);for(const b of id('faces').children)b.setAttribute('aria-pressed',b.dataset.face===k)}
for(const [k,t] of Object.entries(faces)){const b=document.createElement('button');b.textContent=t;b.dataset.face=k;b.onclick=()=>focusOn(k);id('faces').append(b)}
function expandDesk(on){panelWrap.classList.toggle('large',on);id('expand').textContent=on?'Shrink':'Enlarge'}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
const logParts=[id('log').previousElementSibling,id('log')]
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status'),id('choices')],before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()})
// In reach of the panel or the desk.
const atDesk=()=>role!=='operator'||inBooth(sim.op.x,sim.op.z)&&Math.abs(sim.op.z-station.console.z)<.62&&sim.op.x>station.console.x-.9&&sim.op.x<station.desk.x+.95
function goDesk(){Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0,to:null});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
const nextMode={auto:'man',man:'reset',reset:'auto'}
function down(c){
 if(blocked())return
 if(c.kind==='page'){ui.page=c.page;return}
 if(role!=='operator')return
 if(!atDesk())return note('You are away from the panel. Walk back, or press G.')
 const s=sim
 ui.pressed.add(c.id);s.standFor(c.id)
 if(c.kind==='pilot')return
 if(c.id==='mode'){s.turn('mode',nextMode[s.desk.mode]);return}
 if(c.id==='gates'||c.id==='warmUp'||c.id==='maint'){s.turn(c.id);return}
 if(c.car!=null){s.press('unlockCar',c.car);return}
 if(!s.press(c.id,true)&&c.id.startsWith('m:')&&s.manualBlock)note('The manual buttons work with BLOCK RESET / MAN / AUTO on MAN (M) and the ride stopped: '+s.manualBlock.toLowerCase()+'.')
}
function up(c){if(!c?.id)return;ui.pressed.delete(c.id);if(c.hold)sim.press(c.id,false)}
let deskDrag=null
deskEl.addEventListener('pointermove',e=>{const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.page);deskEl.title=c?controlName(c):'';deskEl.style.cursor=c?'pointer':'default'})
deskEl.addEventListener('pointerdown',e=>{const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.page);if(!c)return;deskEl.setPointerCapture(e.pointerId);down(c);deskDrag=c})
const deskUp=()=>{if(deskDrag)up(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)

// ---- The microphone and the phone.
let menu=null,menuKey='',emptyAt=0
const entries=()=>menu==='pa'?sim.speechList:menu==='phone'?sim.phoneList:[]
function openMenu(kind){
 if(role!=='operator')return
 if(!atDesk())return note('The '+(kind==='pa'?'microphone':'phone')+' is in the booth.')
 if(menu===kind)return choose(0)
 menu=kind;menuKey='';emptyAt=0;paintMenu()
}
function closeMenu(){menu=null;menuKey='';emptyAt=0;id('choices').hidden=true}
function choose(i){const q=entries()[i];if(q){if(menu==='pa'){sim.announce(q.id);speak()}else sim.phone(q.id)}closeMenu()}
let voice=false
function speak(){
 if(!voice||!sim.pa||!('speechSynthesis' in window))return
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(sim.pa.text);u.rate=.98;u.pitch=.95;u.volume=+id('volume').value/100;speechSynthesis.speak(u)
}
id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
id('paOpen').onclick=()=>openMenu('pa');id('phoneOpen').onclick=()=>openMenu('phone')
let callKey=''
function paintMenu(){
 const s=sim,op=role==='operator';id('jobBar').hidden=!op
 id('paOpen').classList.toggle('lit',op&&s.stranded.length>0&&s.time-s.paAt>25);id('phoneOpen').classList.toggle('lit',op&&s.phoneList.some(q=>q.id==='down'||q.id==='up'))
 const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text},...s.radio.slice(0,2).map(q=>({at:q.at,from:q.from==='Booth'?(op?'You, on the phone':'Booth, on the phone'):q.from+', on the phone',text:q.text})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who==='Maintenance'?'Maintenance':'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<14).sort((a,b)=>b.at-a.at).slice(0,2)
 const ck=said.map(q=>q.at+q.text).join('|')
 if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=q.from+' ';d.append(b,q.text);return d}))}
 if(!menu)return
 const q=entries(),k=menu+q.map(e=>e.id).join()
 if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
  const head=document.createElement('span');head.textContent=menu==='pa'?'Microphone':q.length?'Phone':'Nobody to call right now.'
  box.replaceChildren(head,...q.map((e,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+e.label;b.onclick=()=>choose(i);return b}))}
 if(!q.length&&menu==='phone'){emptyAt||=performance.now()+2200;if(performance.now()>emptyAt)closeMenu()}
}

// ---- Keyboard.
const held=new Set(),moves=new Set()
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 endDrag();deskUp();moves.clear();holdKey=null
 for(const c of held)up(c)
 held.clear();ui.pressed.clear()
}
addEventListener('blur',releaseInputs)
document.addEventListener('visibilitychange',releaseInputs)
addEventListener('keydown',e=>{
 if(blocked()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 const k=keyName(e),go=arrows[k]||k
 if(k==='Shift'){moves.add(k);return}
 if(role!=='staff'&&['W','A','S','D'].includes(go)){
  moves.add(go);pending=null;sim.op.to=null;e.preventDefault()
  const own=role==='operator'?'booth':'platform';if(v.mode!==own){v.setMode(own);syncViews()}
  return
 }
 if(k==='['||k===']'){showView(views[(views.indexOf(v.mode)+(k===']'?1:views.length-1))%views.length]);return}
 if(role==='operator'){
  if(k==='P'){openMenu('pa');return}
  if(k==='Y'){openMenu('phone');return}
  if(menu&&/^[1-7]$/.test(k)){if(entries()[+k-1])choose(+k-1);return}
  if(menu&&e.key==='Escape'){closeMenu();return}
  if(k==='G'){goDesk();return}
  if(/^[1-5]$/.test(k)){ui.page=+k-1;return}
 }
 if(role==='attendant'){
  if(k==='F'){const n=nearest();if(n){if(isEnable(n))holdKey=k;request(n)}return}
  if(k==='H'){sim.signal('clear');return}
  if(k==='N'){holdKey=k;request({kind:'panel',k:{id:me().post}});return}
  if(k==='X'){sim.signal('stop');return}
  if(k==='O'){sim.signal('open');return}
  if(k==='C'){sim.signal('fist');return}
  if(k==='T'){turnAway();return}
  if(k==='B'){goPost();return}
 }
 if(e.key==='Escape'&&screen.ownsEscape())return
 const c=controls.find(c=>c.key===k)
 if(c&&role==='operator'){e.preventDefault();held.add(c);down(c)}
})
addEventListener('keyup',e=>{
 const k=keyName(e)
 moves.delete(arrows[k]||k);if(holdKey===k)holdKey=null
 for(const c of [...held])if(c.key===k){held.delete(c);up(c)}
})

// ---- The attendant: walk to a seat or the box, then act.
const isEnable=hit=>hit.kind==='panel'
function hitName(hit){
 if(hit.kind==='check')return seatName(hit.k)+' · push the lap bar down, pull on the belt'
 if(hit.kind==='belt')return seatName(hit.k)+' · open the jammed buckle'
 if(hit.kind==='clean')return seatName(hit.k)+' · clean the seat'
 if(hit.kind==='measure')return 'Guest at gate '+(hit.k.r+1)+' · height'
 return 'DISPATCH ENABLE · hold it down'
}
const me=()=>sim.crews[sim.playerCrew]
const spotFor=hit=>hit.kind==='panel'?station.posts[hit.k.id].spot:hit.kind==='measure'?{x:station.gate(hit.k.r),z:station.gateZ-.45}:sim.seatSpot(hit.k,me().side)
function request(hit){
 const c=me();if(!c||c.action||isEnable(hit)&&c.holding)return
 const spot=spotFor(hit)
 if(Math.hypot(c.x-spot.x,c.z-spot.z)<.3){act(hit);return}
 if(!isEnable(hit)&&hit.kind!=='measure'&&!(sim.stationTrain&&!sim.stationTrain.v))return note('No train standing in the station.')
 sim.walk(c,spot.x,spot.z,hit.kind==='panel'?station.posts[hit.k.id].face:hit.kind==='measure'?0:c.side?0:pi);pending=hit
}
function act(hit){
 if(isEnable(hit)&&!holdKey){note('Hold ENABLE down: keep N (or the button) pressed.');return}
 const ok=sim.attendantAction(hit.kind,hit.k)
 if(!ok)note(hit.kind==='check'?(sim.locked?'Too far from '+seatName(hit.k)+'.':'Wait for the booth to lock the bars before checking.'):'Too far away.')
 else if(isEnable(hit)&&!sim.enableWanted(hit.k.id)&&!sim.clearing)note('ENABLE is dark until every bar is past its minimum. Let go, and press it when it flashes.')
}
function goPost(){const c=me(),q=c&&station.posts[c.post];if(c){pending=null;sim.walk(c,q.spot.x,q.spot.z,q.face)}}
function turnAway(){
 const q=sim.measuring,w=q&&sim.lanes[q.r]?.find(g=>g.id===q.id)
 if(!w)return note('Check a guest at a gate first: click them.')
 sim.turnAway(w,q.r);sim.measuring=null
}
id('turnAway').onclick=turnAway
function nearest(){
 const c=me();if(!c)return null
 const st=sim.stationTrain,box=station.posts[c.post],d0=Math.hypot(c.x-box.spot.x,c.z-box.spot.z)
 if(box.enable&&d0<.7&&sim.enableWanted(c.post))return {kind:'panel',k:{id:c.post}}
 let best=null,bd=1
 if(st)for(const k of crewSeats(c)){
  const x=st.seats[k],kind=sim.jammed(x)?'belt':x.dirty&&!x.p?'clean':'check',q=sim.seatSpot(k,c.side),d=Math.hypot(c.x-q.x,c.z-q.z)-(kind==='check'?0:.4)
  if(d<bd){bd=d;best={kind,k}}
 }
 return best
}
// WASD or the arrows walk the player's own person: the attendant on the
// platform, the operator out of the booth and around the station.
let walkNote=0
function move(dt){
 const op=role==='operator',c=op?sim.op:me();if(!c)return
 if(!op){
  if(c.holding&&!holdKey)sim.releaseEnable(c)
  if(c.action)return
  if(c.path.length&&!pending)return
  if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 if(!f&&!r){if(op)c.stride=c.to!=null?1:0;return}
 if(!op)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...op?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz)
 if(op){c.stride=1;if(!atDesk()&&(held.size||ui.pressed.size)){for(const q of held)up(q);for(const k of ui.pressed)if(k.startsWith('m:'))sim.press(k,false);held.clear();ui.pressed.clear()}}
}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att
 if(!att)return
 const b=id('enableBtn');b.style.touchAction='none'
 b.onpointerdown=e=>{if(blocked())return;b.setPointerCapture(e.pointerId);holdKey='pointer';request({kind:'panel',k:{id:me().post}})}
 b.onpointerup=b.onpointercancel=()=>{if(holdKey==='pointer')holdKey=null}
 const seats=id('attSeats');seats.replaceChildren()
 for(const k of crewSeats(me())){const b=document.createElement('button');b.textContent='Row '+(Math.floor(k/SEATS)+1);b.title=seatName(k);b.onclick=()=>request({kind:sim.jammed(sim.stationTrain?.seats[k]??{})?'belt':'check',k});seats.append(b)}
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('stopSig').onclick=()=>sim.signal('stop')
id('openSig').onclick=()=>sim.signal('open')
id('fistSig').onclick=()=>sim.signal('fist')
function paintAttendant(){
 const s=sim,c=me(),st=s.stationTrain,all=crewSeats(c),b=id('enableBtn'),on=s.enables[c.post]
 b.classList.toggle('lit',!!on||s.enableWanted(c.post)&&Math.floor(s.time*2.5)%2===0);b.textContent='DISPATCH ENABLE · '+(on?'held':s.enableWanted(c.post)?'hold down':'dark')+' (N)'
 ;[...id('attSeats').children].forEach((b,n)=>{const k=all[n],x=st?.seats[k];b.className=c.checked.has(k)?'done':pending?.k===k?'current':x&&s.locked&&!x.sensed?'open':'';b.disabled=!st||!s.locked;b.dataset.empty=x&&!x.p?'1':''})
 id('seatTitle').textContent='Your rows · '+all.filter(k=>c.checked.has(k)).length+' / '+all.length+' checked'
 id('clear').classList.toggle('lit',c.signal==='clear');id('stopSig').classList.toggle('lit',c.signal==='stop');id('openSig').classList.toggle('lit',c.signal==='open');id('fistSig').classList.toggle('lit',c.signal==='fist')
 id('turnAway').hidden=!s.measuring||!s.lanes[s.measuring.r]?.some(g=>g.id===s.measuring.id)
}

// ---- Status.
let noteText='',noteUntil=0,lastNotice=null
function note(t,ms=2600){noteText=t;noteUntil=performance.now()+ms}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
const phaseText={depart:'leaving the station',entrance:'going around to the lift',lift:'on the lift',main:'out on the course',brake:'coming into the brakes',brakeHold:'held in the brakes',roll:'rolling to the waiting brake',waitHold:'waiting right behind the station',advance:'moving into the station',stopped:'stopped',station:'in the station'}
const postName=k=>station.posts[k].name.toLowerCase()
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 id('speedo').textContent=Math.round(Math.max(0,...s.trains.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>t.phase==='lift')
 id('height').textContent=lift?Math.round(at(carS(lift.s)[0]).y*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain,inh=s.inhibits,crews=s.crews,fault=s.activeFaults[0]
 let title='El Toro',hint=''
 const stuck=!s.locked&&st?.unlocked?st.seats.findIndex(x=>x.stuck&&x.lock):-1
 if(d.estop||d.deskStop){title='Emergency stop';hint=op?'Trains hold where they are; one out on the course runs on to the brakes. Pull the red button out again ('+(d.estop?'Esc, or click it':'click it on the control desk')+'), then E-STOP RESET (T), FAULT RESET (N) if an alarm stands, and AUTO START (I).':'The operator has the E-STOP in.'}
 else if(s.latched&&!s.activeFaults.some(f=>f.needsTech||f.cause())){title='E-stop reset needed';hint=op?'On the control desk: E-STOP RESET (T)'+(s.alarms.length?', FAULT RESET (N)':'')+', then AUTO START (I).':'The booth is getting the ride going again.'}
 else if(fault){const left=fault.needsTech&&fault.fixAt!=null?Math.max(1,Math.ceil(fault.fixAt-s.time)):0;title='Fault · '+fault.text
  hint=(fault.needsTech?(fault.here?'Maintenance is working on it':'Maintenance is on the way')+(left?', about '+left+' s to go. ':'. '):fault.cause()?'It clears by itself in a moment. ':'Repaired. ')+(s.stranded.length&&op&&s.time-s.paAt>30?'Riders are stopped on the track: talk to them (P). ':'')+(op&&!fault.needsTech?(s.latched?'E-STOP RESET (T), ':'')+'FAULT RESET (N)'+(s.run&&!s.stopping?'.':', then AUTO START (I).'):'')}
 else if(s.alarms.length){title='Alarm';hint=op?s.alarms[0]+'. FAULT RESET (N) on the control desk.':'The operator is resetting an alarm.'}
 else if(d.mode!=='auto'){title=d.mode==='man'?'Manual mode':'Block reset';hint=op?(d.mode==='man'?(s.run?'The ride is stopping. ':'Hold a button on the desk to move a train or the catch car: it goes as long as you hold. ')+'When you are done turn the key on to BLOCK RESET and then AUTO (M), so the blocks are counted again.':'The blocks are counted again from the sensors. Turn on to AUTO (M), then AUTO START (I).'):'The operator has the ride in manual.'}
 else if(d.warmUp){title='Motor-drive warm up mode';hint=op?'The winch and the tires turn without a train. No dispatch until the key is back at OFF (B).':'The drives are warming up.'}
 else if(s.weatherHold){title='Weather hold';hint='Park Ops has the ride on hold: unload, no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='No more dispatches. Trains out on the ride run home to the brakes.'}
 else if(!s.run){title='Ride stopped';hint=op?'AUTO START (I) on the control desk'+(s.startBlock?': '+s.startBlock.toLowerCase()+' first.':'.'):'The operator restarts the ride.'}
 else if(!st){
  const t=s.trains.find(x=>x.phase==='advance')||s.waiting||s.trains[0]
  title='Station empty';hint='Train '+(t.id+1)+' is '+phaseText[t.phase]+'.'+(op&&s.canAdvance?' STATION ADVANCE is flashing (F): bring it in.':op&&s.waiting&&d.gates==='open'?' Shut the entrance gates first (O).':'')
 }else if(st.v){title='Train moving';hint='Train '+(st.id+1)+' is '+phaseText[st.phase]+'.'}
 else if(!st.unlocked){title='Train in station';hint=op?'HARNESS RELEASE (U) lets every lap bar go.':'The booth lets the lap bars go.'}
 else if(stuck>=0){title=seatName(stuck)+' did not open';hint=op?'On the control desk: MAINT. ENABLE on (E), then HARNESS UNLOCK CAR '+(Math.floor(stuck/SEATS/PERCAR)+1)+', and the key back off.':'It stayed locked when the others opened. The booth lets go of that car from the control desk.'}
 else if(!s.locked&&s.reopenedAt!=null){const c=crews.find(c=>c.signal==='fist');title=c?'Closed fist: lock again':'Lap bars open again';hint=c?(op?'The attendant is done: HARNESS RELEASE (U) shuts the valves.':'The booth locks, then the seat is checked again.'):'Everybody else holds their bar down. Wait for the attendant\'s closed fist before locking.'}
 else if(!s.locked){
  const riding=st.seats.some(x=>x.p?.state==='riding'),lanes=s.lanes.some(l=>l.length),boarding=s.boardingNow()
  title=riding?'Unloading':boarding||d.gates==='open'?'Loading':st.seats.some(x=>x.p)?'Riders seated':'Train empty and open'
  hint=riding?'Riders get out to the exit side and leave through the wall at the rear.'+(op?' Keep the entrance gates shut until they are clear.':'')
   :op?(d.gates==='open'?(boarding?'Riders are getting in. ':'Everybody is through. ')+'STATION ENTRANCE GATES to CLOSE (O) behind the last one.':s.gatesWanted?'STATION ENTRANCE GATES to OPEN (O): the lamp is flashing.':!st.seats.some(x=>x.p)?(lanes?'Next: the entrance gates (O).':'Nobody is at the gates yet. HARNESS RELEASE (U) locks an empty train for sending.'):'When everybody sits with the bar down: HARNESS RELEASE again (U) shuts the valves, and the attendants check.')
   :'The booth works the entrance gates and locks the bars once everybody sits.'
 }
 else if(crews.some(c=>c.signal==='open')){const c=crews.find(c=>c.signal==='open');title='Attendant asks: open, row '+(c.row+1);hint=op?'A hand opening and closing at row '+(c.row+1)+'. HARNESS RELEASE (U) lets go of the whole train; the attendants keep everybody seated. Lock again only on the closed fist.':'The booth lets the bars go.'}
 else if(crews.some(c=>c.signal==='stop')){title='Attendant signalling STOP';hint=crews.filter(c=>c.signal==='stop').map(c=>postName(c.post)).join(', ')+': hold the train until it is sorted out.'}
 else if(crews.some(c=>c.signal!=='clear')){title='Bar and belt checks';hint='Thumbs up '+crews.filter(c=>c.signal==='clear').length+' of '+crews.length+'.'+(op?' Wait for every thumb before you verify.':'')}
 else if(!s.verified){title='All checked';hint=op?(s.verifyReady?'Every thumb is up: push the red VERIFY button (V).':'VERIFY stays dark: '+(st.seats.filter(x=>!proven(x)).length||'no')+' bars not in their minimum position.'):'The booth verifies the restraints.'}
 else if(!s.allEnabled){title='Waiting for the ENABLE';hint='The rear load attendant holds DISPATCH ENABLE.'}
 else if(inh.length){title='Not ready';hint=inh[0][0]+inh[0].slice(1).toLowerCase()+'.'}
 else{title='Ready to dispatch';hint=op?'STATION DISPATCH is flashing (Space).':'Waiting for the booth.'}
 if(role==='attendant'&&s.run&&!s.estopIn&&!s.latched&&!fault){
  const c=me(),left=crewSeats(c).filter(k=>!c.checked.has(k)),trouble=st&&!st.v?crewSeats(c).find(k=>{const i=st.seats[k].p?.issue;return i?.found&&guestIssues[i.kind]?.off}):undefined,jam=st&&!st.v?crewSeats(c).find(k=>s.jammed(st.seats[k])):undefined
  if(c.action)hint=({panel:'Pressing ENABLE.',check:c.action.t<c.action.len*.55?'Pushing the lap bar down.':'Pulling on the belt.',belt:'Working the jammed buckle open.',clean:'Cleaning the seat.',measure:'Against the height gauge.'})[c.action.kind]
  else if(jam!=null){title='Jammed buckle · '+seatName(jam);hint='The rider cannot get the belt open. Go to the seat and open it for them (F).'}
  else if(trouble!=null&&st){title='Take the guest off · '+seatName(trouble);hint=st.seats[trouble].lock?'Stand beside row '+(Math.floor(trouble/SEATS)+1)+' and open and close your hand to the booth (O).':'The bar is open; the guest is getting out.'}
  else if(!s.locked&&s.reopenedAt!=null&&st){title='Lap bars open again';hint=c.signal==='fist'?'Closed fist held up to the booth: wait for the lock, then check the row again.':'Once the guest is clear, stand at the row and point a closed fist at the booth (C).'}
  else if(st&&!st.v&&s.locked&&st.unlocked){
   const mine=s.enables[c.post]
   if(left.length){title='Check your rows';hint=left.length+' left · '+seatName(left[0])+' next. Click a seat or press F beside it: push the bar down, pull on the belt.'}
   else if(c.signal!=='clear'){title='Give the thumbs up';hint='Your side is checked. Thumb up to the booth (H).'}
   else if(!mine){title='Hold your ENABLE';hint=s.enableWanted(c.post)?'DISPATCH ENABLE is flashing on your box: hold it down (N) until the train has left.':'ENABLE flashes once every bar on the train is past its minimum.'}
   else{title='Holding ENABLE';hint='Keep holding, thumb up, until the train has cleared the station.'}
  }else if(s.clearing){title='Train leaving';hint=s.enables[c.post]?'Keep holding until the train has cleared the station.':'Watch the train out of the station.'}
  else if(!st&&s.panels[c.post]?.enable){title='Station clear';hint='Let go of ENABLE. The next train is on its way in.'}
 }
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(op&&!atDesk())hint='Away from the panel (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint='The last riders are off and the ride is closed. Open New shift for another.';if(!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;report()}}
 id('title').textContent=title;id('hint').textContent=hint
 const away=s.trains.find(t=>t.phase==='main')??s.trains.find(t=>t.phase==='lift')
 id('caption').hidden=!away
 if(away){
  const front=carS(away.s)[0],part=away.phase==='lift'?'cable lift':elements.find(e=>front<e[0])[1],b=trackAt(front)
  id('caption').textContent='Train '+(away.id+1)+' · '+part+' · '+Math.round(b.p[1]*3.281)+' ft up · '+Math.round(away.v*2.237)+' mph'
 }
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}
// ---- The shift report.
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
function report(){
 releaseInputs()
 const s=sim,r=s.shiftReport,el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
 const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Trains sent',r.dispatches],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa]]
 const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
 const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
 const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
 id('reportBody').replaceChildren(el('div','eyebrow','EL TORO · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
  ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
  ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
  ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items handed in',String(r.found)]]),
  ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
 id('report').showModal()
}
id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 const stop=blocked()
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
 paintMenu();status(sim)
 requestAnimationFrame(frame)
}
focusOn('op');syncViews();configureRole()
if(debug)window.__et={get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
