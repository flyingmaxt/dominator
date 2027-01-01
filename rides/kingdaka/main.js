// Ka's app shell: shift selection, the launch panel upstairs (in the booth in
// 3D and in the side panel), the station panel and the checks of the attendant
// on right station 1, the camera views, the status line and the render loop.
// What the hints say and which key does what: status.js.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {kingdaka} from './ride.js'
import {newShift} from './shift.js'
import {view,views,viewNames} from './view.js'
import {controlOf,held as isHeld} from './controls.js'
import {statusOf,deskKeys,deskHold,deskTurn,keyOf,boxKeys,boxNames,nextReset,place,trainText} from './status.js'
import {seatName,panelButtons} from './platform.js'
import {seatsOf,seatSpot,crewSpots,station} from './layout.js'
import {guestIssues} from './guests.js'
import {carS,SEATCOUNT,P,docks,frame as trackAt,mph} from './track.js'
import {soundscape} from './sound.js'
import {drum,floorY} from './winch.js'
import {step as walkStep} from './walk.js'

const id=k=>document.getElementById(k),pi=Math.PI
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,started=false
const ui={pressed:new Set()}
const sound=soundscape({x:drum.x,y:floorY+1.6,z:drum.z})
const debug=new URLSearchParams(location.search).has('debug')
const jobName={operator:'Launch operator',attendant:'Station panel · right 1',staff:'Watching the crew'}
let pending=null   // the attendant's walk-then-act request
let reported=false // the report of a finished day has been shown

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const pick=k=>id(k).value
 if(careerMode?.active&&!over.career)careerMode.leave()
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:job,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),trains:over.career?4:Number(pick('fleet')),
  weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 afterRole();roles.close();sound.start()
}
function afterRole(){
 pending=null;reported=false;expandDesk(false);closeMenu()
 v.setMode(role==='operator'?'booth':role==='staff'?'station':'platform');syncViews()
 id('job').textContent=jobName[role];configureRole()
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
function showView(m){if(role==='operator'&&m==='booth')return goDesk();v.setMode(m);syncViews()}
function syncViews(){id('tip').hidden=true;for(const b of id('views').children)b.setAttribute('aria-pressed',b.dataset.mode===v.mode)}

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
  const q=v.pickThing(x,y);if(q){openMenu(q.kind==='mic'?'pa':'phone');return true}
 }
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){request(hit);return true}
 return false
}
function under(x,y){
 if(role==='operator'&&atDesk()){
  const c=v.pick(x,y);if(c)return controlName(c)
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
 if(drag&&!drag.control){v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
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
function goDesk(){Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:station.console.face,stride:0,to:null});v.setMode('booth');syncViews()}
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
function choose(i){const q=entries()[i];if(q){if(menu==='pa'){sim.announce(q.id);speak(sim.pa.text)}else sim.phone(q.id)}closeMenu()}
let voice=false
function speak(text){
 if(!voice||!text||!('speechSynthesis' in window))return
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.98;u.pitch=.95;u.volume=+id('volume').value/100;speechSynthesis.speak(u)
}
id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
id('paOpen').onclick=()=>openMenu('pa');id('phoneOpen').onclick=()=>openMenu('phone')
let callKey=''
function paintMenu(){
 const s=sim,op=role==='operator';id('jobBar').hidden=!op
 id('paOpen').classList.toggle('lit',op&&s.stranded.length>0&&s.time-s.paAt>25);id('phoneOpen').classList.toggle('lit',op&&s.phoneList.some(q=>q.id==='down'||q.id==='up'))
 const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text},...s.radio.slice(0,2).map(q=>({at:q.at,from:q.from==='Booth'?(op?'You, on the phone':'Booth, on the phone'):q.from+', on the phone',text:q.text})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who||'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<14).sort((a,b)=>b.at-a.at).slice(0,2)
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
const held=new Map(),moves=new Set()
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 endDrag();deskUp();moves.clear();keyPress=null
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
addEventListener('keyup',e=>{
 const k=keyName(e)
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
// platform, the operator out of the booth and around the station.
let walkNote=0
function move(dt){
 const op=role==='operator',c=op?sim.op:me();if(!c)return
 if(!op){
  if(c.action)return
  if(c.path.length&&!pending)return
  if(pending&&!c.path.length){const h=pending;pending=null;act(h);return}
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 if(!f&&!r){if(op)c.stride=c.to!=null?1:0;return}
 if(!op)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...sim.lanes.flat(),...op?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz)
 if(op){c.stride=1;if(!atDesk()&&held.size)releaseHeld()}
}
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
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 if(role==='operator'&&!atDesk())hint='Away from the panel (G goes back). '+hint
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone&&!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;report()}
 id('title').textContent=title;id('hint').textContent=hint
 id('caption').hidden=!away
 if(away)id('caption').textContent='Train '+(away.id+1)+' · '+place(s,away)+' · '+Math.round(trackAt(carS(away.s)[0]).p[1]*3.281)+' ft up · '+Math.round(Math.abs(away.v)/mph)+' mph'
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}
// ---- The shift report.
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
function report(){
 releaseInputs()
 const s=sim,r=s.shiftReport,el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
 const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Launches',r.launches],['Rollbacks',r.rollbacks],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa]]
 const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
 const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
 const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
 id('reportBody').replaceChildren(el('div','eyebrow','KINGDA KA · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
  ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
  ...rows('Last launches',s.launchLog.map(q=>[clockAt(s,q.at)+' · '+q.riders+' riders',q.mph.toFixed(1)+' mph']),'None'),
  ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
  ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items handed in',String(r.found)]]),
  ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
 id('report').showModal()
}
id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()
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
  if(role!=='staff')move(dt)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 if(events.includes('spiel'))speak('Arms down, head back, and hold on.')
 sound.update(sim,{quiet:stop||document.hidden||speed!==1,camera:v.cam,events,volume:+id('volume').value/100,riding:v.mode==='pov'?sim.trains[watched]:null})
 ui.still=stop
 v.draw(sim,role,ui)
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 paintMenu();paintTrains();status(sim)
 requestAnimationFrame(frame)
}
syncViews();configureRole()
if(debug)window.__ka={get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
