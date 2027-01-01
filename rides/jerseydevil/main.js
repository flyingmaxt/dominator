// Jersey Devil Coaster's app shell: shift selection, the operator's panel (in
// the booth in 3D and in the side panel) with its touchscreen, the load side
// attendant's checks beside the rolling trains, the camera views, the status
// line and the render loop.
import '../index.js'
import {clock} from '../../engine/park.js'
import {careerScreens} from '../../engine/careerui.js'
import {screenTools} from '../../engine/screen.js'
import {jerseydevil} from './ride.js'
import {newShift} from './shift.js'
import {view,views,viewNames} from './view.js'
import {controls,nameOf} from './desk.js'
import {loadPlant,savePlant,savedPlant,service} from './service.js'
import {workCard} from '../../engine/fixcard.js'
import * as sheetData from './defects.js'
import {gateById} from './fences.js'
import {syncDetail,modules} from './hmi.js'
import {station,seatX,seatName,inBooth,sit,atEnable} from './platform.js'
import {guestIssues,proven,verify} from './guests.js'
import {at,CARS,P,half,frame as trackAt} from './track.js'
import {soundscape} from './sound.js'
import {step as walkStep,onSpiral,climb} from './walk.js'
import {points as lockPoints,lockSteps} from './lockout.js'
import {spots} from './outside.js'
import {fieldPanels} from './equipment.js'
import {siteName} from './evac.js'
import {cabinets,cabinetSpot,doorSpot,lookSpot,shutSpot,clearZ,cab,turned as fromPlan,lowAir,chainLook,room as plant,jobNames} from './power.js'
const {pointById,placeOf,doorOf,eyesFor}=sheetData

const id=k=>document.getElementById(k),pi=Math.PI
const canvas=id('scene'),v=view(canvas),roles=id('roles')
let sim=newShift({role:'staff',hour:12,crowd:1}),role='staff',paused=false,speed=1,started=false
// hmi: the page on the touchscreen, the car touched there and which of two
// trains at the platform it shows.
const ui={pressed:new Set(),hmi:{page:0,seat:null,target:null,canSwap:false,slot:0,history:0,pending:[]}}
const sound=soundscape()
// A fresh user gesture may be needed after the OS interrupts Web Audio.
for(const name of ['pointerdown','keydown','touchend'])window.addEventListener(name,sound.resume,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sound.resume()})
const debug=new URLSearchParams(location.search).has('debug')
// What the course is doing at each place along it.
const elements=[[104,'over the top'],[152,'first drop · 87 degrees'],[236,'dive loop'],[318,'airtime hill'],[392,'zero-g stall'],[486,'the far turnaround'],[600,'zero-g roll'],[700,'the banked turnaround'],[1e9,'the last hills']]
const jobName={operator:'Operator',attendant:'Load check attendant',grouper:'Load attendant',unload:'Unload attendant',staff:'Watching the crew',maintenance:'Maintenance',both:'Operator and maintenance'}
// The panel's controls have no keys printed on them; these are the game's.
const keyOf={opAck:'Space',estop:'Escape',rideStart:'I',rideStop:'X',liftStart:'L',liftStop:'K',stationStart:'F',stationStop:'Q',estopReset:'T',ack:'N',mode:'M',enable:'E',bypass:'B',power:'O',prosafe:'J',lockout:'U'}
const keys=new Set(['mode','enable','bypass','power','prosafe','lockout'])
let pending=null   // the attendant's walk-then-act request
let torch=false    // maintenance's flashlight
let reported=false // the report of a finished day has been shown

// ---- Shift selection.
function startShift(job,over={}){
 releaseInputs()
 const crew=over.career?'4':id('attendants').value,post=job==='unload'?crew==='2'?'unload':'unloadCheck':crew==='3'?'grouper':'loadCheck';if(job==='unload')job='attendant'
 const pick=k=>id(k).value,both=job==='both',keep=!!over.career||pick('keepPlant')==='yes';if(both)job='operator'
 if(careerMode?.active&&!over.career)careerMode.leave()
 savePlant(sim,true)
 role=job;started=true;paused=false;id('overlay').hidden=true;id('pause').textContent='Pause'
 sim=newShift({role:both?'both':job,post,plant:keep?savedPlant():null,hour:over.startHour??Number(pick('startHour')),crowd:over.crowd??Number(pick('crowd')),
  trains:over.career?4:Number(pick('trains')),attendants:over.career?4:Number(pick('attendants')),weather:over.weather??pick('weather'),faultRate:Number(over.risk??pick('risk')),issueRate:Number(over.issues??pick('issues')),day:over.day||{},practice:over.career?null:pick('practice')||null,
  seed:pick('seed')===''?Math.random()*4294967296>>>0:Number(pick('seed'))>>>0})
 loadPlant(sim,keep)
 if(over.career)try{sim.date=JSON.parse(localStorage.getItem('dominator-career-v1'))?.plan?.date??sim.date}catch{}
 afterRole();roles.close();sound.start()
}
function afterRole(){
 hand=null;relief=null
 Object.assign(ui.hmi,{page:0,seat:null,target:null,canSwap:false,slot:0,history:0,pending:[]});pending=null;led=false;reported=false;expandDesk(false);focusOn('panel');closeMenu()
 torch=!!sim.wrench&&!!sim.opening?.full;card.reset();if(id('sheet').open)id('sheet').close()
 v.setMode(role==='staff'?'station':own());syncViews()
 id('job').textContent=jobName[sim.hands?'both':role!=='attendant'?role:me()?.side?'unload':me()?.post==='grouper'?'grouper':role];configureRole()
}
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>startShift(b.dataset.job)
roles.oncancel=e=>{if(!started)e.preventDefault()}
id('newShift').onclick=()=>{releaseInputs();roles.showModal()}
function takePost(tower,job){releaseInputs();sim.handover(job);role=job;afterRole()}
const careerMode=careerScreens({
 startShift:(job,o)=>startShift(job,{career:true,startHour:o.startHour,crowd:o.crowd,weather:o.weather,risk:o.risk,day:o.day}),
 takePost,postFree:s=>s.postFree,getSim:()=>sim,roles,ride:jerseydevil.id,dayDone:s=>s.dayDone})
id('help').onclick=()=>{releaseInputs();id('guide').showModal()}
id('closeGuide').onclick=()=>id('guide').close()
id('pause').onclick=()=>{releaseInputs();paused=!paused;id('overlay').hidden=!paused;id('pause').textContent=paused?'Resume':'Pause'}
id('speed').onclick=()=>{speed=speed===1?4:speed===4?10:1;id('speed').textContent=speed+'×'+(speed===1?'':' · muted')}
let relief=null
const postNames={loadCheck:'Load checks',unload:'Unload',unloadCheck:'Unload checks',grouper:'Grouper',operator:'Booth',staff:'Watch crew'}
id('settings').onclick=()=>{
 releaseInputs()
 const pick=id('relief'),why=careerMode.active?'Career manages post changes.':sim.wrench?'Maintenance stays with you for the whole shift.':sim.reliefBlock
 pick.replaceChildren(new Option(careerMode.active?'Career rotation':relief?'Waiting for '+postNames[relief]:'Change post…',''))
 if(relief)pick.add(new Option('Cancel relief request','cancel'))
 id('reliefWhy').textContent=why||'';id('reliefWhy').hidden=!why
 if(!sim.wrench)for(const post of ['operator',...sim.crews.map(c=>c.post),'staff']){
  if(post!==(me()?.post??role))pick.add(new Option(postNames[post],post))
 }
 pick.disabled=!!careerMode.active||sim.wrench
 id('prefs').showModal()
}
id('relief').onchange=e=>{
 if(careerMode.active||!e.target.value)return
 relief=e.target.value==='cancel'?null:e.target.value
 id('prefs').close()
 if(relief&&!changePost())note('Relief requested for '+postNames[relief]+'. Continue at your post until the crew is clear.',4200)
}
function changePost(){
 if(!relief||careerMode.active||hand||sim.reliefBlock||held.size||heldBox||heldPanel.size||drag||deskDrag||moves.size)return false
 const post=relief
 releaseInputs()
 role=['operator','staff'].includes(post)?post:'attendant'
 sim.handover(role,post);sim.record('RELIEF · '+postNames[post].toUpperCase())
 afterRole();note('Now at '+postNames[post]+'.');return true
}
id('prefsClose').onclick=()=>id('prefs').close()
id('quality').value=v.quality;id('quality').onchange=e=>v.setQuality(e.target.value)
for(let k=0;k<CARS;k++){const o=document.createElement('option');o.value=k;o.textContent=seatName(k)+(k?k===CARS-1?' (back)':'':' (front)');id('seatChoice').append(o)}
id('seatChoice').value=0;id('seatChoice').onchange=e=>v.setSeat(+e.target.value)
id('trainChoice').onchange=e=>v.setTrain(+e.target.value)
id('steady').onchange=e=>{v.steady=e.target.checked}

// ---- Views.
for(const m of views){const b=document.createElement('button');b.textContent=viewNames[m];b.dataset.mode=m;b.onclick=()=>showView(m);id('views').append(b)}
// The four panels out on the ride. Choosing one of their views puts the
// operator at the panel when they may be out there; choosing it again shows it
// from outside.
const nice=t=>t[0]+t.slice(1).toLowerCase()
const walls=Object.fromEntries(Object.entries(fieldPanels).map(([k,p])=>[k,{name:nice(p.name),ops:p.ops,spot(){const q=spots[k].stand;return {x:q.x,y:q.y,z:q.z+(k==='transfer'?sim.table.z:0)}}}]))
const atPanel=()=>role==='operator'?Object.keys(walls).find(k=>{const q=walls[k].spot();return Math.hypot(sim.op.x-q.x,sim.op.z-q.z)<1.15&&Math.abs(sim.op.y-q.y)<.7}):null
function goPanel(w){releaseInputs();Object.assign(sim.op,{...walls[w].spot(),heading:spots[w].heading,stride:0,to:null});v.setMode('booth');v.turnTo(spots[w].heading,-.24,.62);syncViews();noteUntil=0}
function showView(m){
 // Maintenance goes to the power room on foot; the panels out there are places
 // of their own in the menu.
 if(role==='maintenance'&&m==='power'&&!(below()&&v.mode==='mech'))return travel('room')
 if(role==='operator'&&m==='booth')return goDesk()
 // The power room: with the ride stopped the operator stands there, in front of
 // the next switch.
 if(role==='operator'&&m==='power'&&!sim.evac&&!(below()&&v.mode==='booth')){
  if(!sim.run){releaseInputs();hand=null;Object.assign(sim.op,{...cabinetSpot(sim.nextSwitch?.id??'plc'),heading:0,stride:0,to:null,path:[]});v.setMode('booth');v.turnTo(0,-.16);syncViews();noteUntil=0;return}
  note('To go down to the power room yourself, stop the ride first: RIDE STOP (X).',4200)
 }
 if(role==='operator'&&walls[m]&&!sim.evac&&!(atPanel()===m&&v.mode==='booth')){
  if(sim.mayEnter())return goPanel(m)
  note('To go to the '+walls[m].name.toLowerCase()+' yourself, stop the ride first: RIDE STOP (X), then RIDE MODE off AUTO (M).',4200)
 }
 v.setMode(m);syncViews()
}
const panelLabel=c=>walls[c.wall].name+' · '+c.label.replace(/\s+/g,' ')+(c.hold?' · hold':'')+(c.key?' ('+c.key+')':'')
const pickWall=(x,y)=>{const w=!atDesk()&&atPanel(),q=w&&v.pickField(x,y);return q&&q.where===w?{...q.op,wall:w}:null}
function panelDown(c){if(blocked())return;if(!sim.localPress(c.wall,c.id,true)&&c.hold)note((sim.history[0]?.message??'')+(sim.desk.mode==='auto'?'. The buttons out here work with RIDE MODE on '+(c.wall==='transfer'?'TRANSFER':'MANUAL')+'.':''))}
const panelUp=c=>{if(c.hold)sim.localPress(c.wall,c.id,false)}
function syncViews(){id('tip').hidden=true;for(const b of id('views').children){b.setAttribute('aria-pressed',b.dataset.mode===v.mode);if(b.dataset.mode==='mech')b.hidden=role!=='maintenance'}}

// ---- Pointer: the panel in the booth view, cars and guests on the platform.
let drag=null
const ndc=(e,el)=>{const r=el.getBoundingClientRect();return [(e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1]}
const blocked=()=>paused||!!document.querySelector('dialog[open]')
// ---- The LOCKOUT with its hasp and padlocks (lockout.js), in the booth or in
// the power room: a step to the switch or to the holder, then the next thing a
// hand does there. The cabinets' switches down there work the same way.
const inside=()=>role==='operator'&&inBooth(sim.op.x,sim.op.z)
// The player's own body and view: the operator's, maintenance's or an attendant's.
const body=()=>role==='maintenance'?sim.fitter:sim.op,own=()=>role==='operator'?'booth':role==='maintenance'?'mech':'platform'
const below=()=>(role==='operator'||role==='maintenance')&&sim.inCabinets(body())
const place=()=>role==='operator'||role==='maintenance'?sim.lockPlace:null
let hand=null
function reach(spot,face,job){
 closeMenu();pending=null;const o=body(),to={x:spot.x,z:spot.z}
 // Round a cabinet's door that stands open.
 o.path=below()&&sim.openCabinet&&Math.abs(to.x-o.x)>.25?[{x:o.x,z:Math.min(o.z,clearZ)},{x:to.x,z:Math.min(o.z,clearZ)},to]:[to]
 o.face=face;hand={...job,t:0};if(v.mode!==own()){v.setMode(own());syncViews()}
}
function lockGo(step){
 const where=place();if(!where)return note('The LOCKOUT is in the booth.')
 const q=lockPoints[where][lockSteps[step].where];reach(q.spot,q.face,{step,where,at:q.at})
}
const lockTouch=what=>lockGo(sim.lockTouch(place()??'booth',what,sim.me))
// An open door is shut first: nobody works a switch round it.
function cabinetGo(id){
 if(hand||!below())return
 if(sim.openCabinet)return doorGo(sim.openCabinet,()=>cabinetGo(id))
 reach(cabinetSpot(id),0,{cabinet:id,where:'room',at:v.cabinetHandle(id)})
}
// A cabinet's door: up to its handle, open it and step in front of it; or its
// edge, and shut it. From the camera in the corner it goes by itself.
function doorGo(id,then){
 if(hand)return
 if(!below()){const why=sim.cabinetDoor(id);if(why)note(why,4200);return}
 const open=sim.cabDoors[id];if(!open&&sim.openCabinet)return doorGo(sim.openCabinet,()=>doorGo(id))
 reach((open?shutSpot:doorSpot)(id),0,{door:id,then,where:'room',at:v.cabinetLatch(id,open)})
}
const roomView=()=>below()||v.mode==='power'
// The door for the key: the open one, or the nearest that can be opened.
const jobDoor=()=>{const d=sim.fixing,q=d?.kind.steps[d.step],p=sim.checking,i=p&&sim.nextItem(p),c=q?.k==='cab'?q.cab:i?doorOf(p,i):null;return c&&!sim.cabDoors[c]&&(c==='plc'||!sim.supply[c])&&!(q?.k==='cab'&&q.on)?c:null}
const nearDoor=()=>sim.wrench&&jobDoor()||sim.openCabinet||(below()?cabinets.filter(c=>c.id==='plc'||!sim.supply[c.id]).sort((a,b)=>Math.abs(doorSpot(a.id).x-body().x)-Math.abs(doorSpot(b.id).x-body().x))[0].id:'plc')
const doorText=(id,key=true)=>{const c=cabinets.find(c=>c.id===id);return (sim.cabDoors[id]?'Shut the ':'Open the ')+(id==='plc'?'PLC cabinet':c.text+(id==='main'?'':' cabinet'))+(key&&nearDoor()===id?' (C)':'')}
const doorName=id=>cabinets.find(c=>c.id===id).name+' · '+(!sim.cabDoors[id]&&id!=='plc'&&sim.supply[id]?'door held shut while its disconnect is ON':doorText(id))
function roomOffer(){
 if(!below())return null
 const n=sim.nextSwitch;if(n)return {label:n.label,key:' · F',go:()=>cabinetGo(n.id)}
 const id=nearDoor();return {label:doorText(id,false),key:' · C',go:()=>doorGo(id)}
}
const cabinetName=k=>cabinets.find(c=>c.id===k).name+' · '+(sim.supply[k]?'ON, switch off':'OFF, switch on')+(sim.nextSwitch?.id===k?' (F)':'')
function lockName(what){
 const at=place()??'booth',q=sim.lockout[at],h=q.hands[sim.me],mine=q.locks.some(l=>l.who===sim.me),t=lockSteps[sim.lockTouch(at,what,sim.me)].label,key=at==='booth'?' (U)':' (R)'
 if(what==='holder')return 'Lockout station · '+(h?'hang it back':mine?'your padlock is on the hasp':q.hasp?'take a padlock':'take the hasp and a padlock')
 return 'LOCKOUT · '+(q.on?'ON · '+(sim.run?'turning it OFF stops the ride':'turn it OFF'):'OFF · '+t[0].toLowerCase()+t.slice(1))+key
}
// The eyes turn to where the hands go, then the hands do it.
function lockHand(dt){
 if(!hand)return
 if(place()!==hand.where){hand=null;return}
 const o=body();if(o.path?.length)return
 hand.t+=dt;const dx=hand.at.x-o.x,dy=hand.at.y-o.y-1.66,dz=hand.at.z-o.z-.03
 v.lead(Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)),1-Math.exp(-8*dt));if(hand.t<(hand.wait??.45))return
 if(hand.look){hand=null;return}
 if(hand.wait){const {then}=hand;hand=null;then();return}
 const {step,where,cabinet,door,then}=hand;hand=null;if(cabinet){sim.throwSwitch(cabinet);return}
 if(door){
  const why=sim.cabinetDoor(door);if(why)return note(why,4200)
  if(sim.cabDoors[door]){const c=cab[door],q=fromPlan({x:c.left+c.door/2,z:plant.z1});reach(lookSpot(door),0,{look:true,where:'room',at:{x:q.x,y:1.18,z:plant.z1}})}
  else if(then)hand={then,where:'room',wait:.9,at:v.cabinetLatch(door),t:0}
  return
 }
 const why=sim.lockDo(where,step,sim.me);if(why)note(why,4200)
}
// Works whatever is at x, y of the picture (-1 to 1). False: nothing to press.
function touch(x,y){
 const b=pickBox(x,y);if(b){boxDown(b);drag={box:b};return true}
 const w=pickWall(x,y);if(w){panelDown(w);drag={panel:w};return true}
 if(inside()){
  const c=v.pick(x,y,ui.hmi);if(c&&(atDesk()||c.id==='lockout')){down(c);drag={control:c};return true}
  const q=v.pickThing(x,y);if(q?.kind==='holder'){lockTouch('holder');return true}
  if(q&&atDesk()){openMenu(q.kind==='mic'?'pa':'phone');return true}
 }
 if(below()){
  const l=v.pickLock(x,y);if(l){lockTouch(l.what);return true}
  const c=v.pickCabinet(x,y);if(c){c.kind==='door'?doorGo(c.id):cabinetGo(c.id);return true}
 }else if(v.mode==='power'){const c=v.pickCabinet(x,y);if(c?.kind==='door'){doorGo(c.id);return true}}
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null
 if(hit){request(hit);return true}
 return false
}
function under(x,y){
 const b=pickBox(x,y);if(b)return boxNames[b]+' ('+boxKey[b]+')'
 const w=pickWall(x,y);if(w)return panelLabel(w)
 if(inside()){
  const c=v.pick(x,y,ui.hmi);if(c&&(atDesk()||c.id==='lockout'))return controlName(c)
  const q=v.pickThing(x,y);if(q?.kind==='holder')return lockName('holder')
  if(q&&atDesk())return q.kind==='mic'?'Microphone (P)':'Phone (Y)'
 }
 if(below()){const l=v.pickLock(x,y);if(l)return lockName(l.what)}
 if(roomView()){const c=v.pickCabinet(x,y);if(c&&(below()||c.kind==='door'))return c.kind==='door'?doorName(c.id):cabinetName(c.id)}
 const read=v.readCabinet(x,y,sim);if(read)return read
 const hit=role==='attendant'?v.pickPlatform(sim,x,y):null;return hit?hitName(hit):''
}
canvas.addEventListener('pointerdown',e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!blocked()&&touch(...ndc(e,canvas)))return
 drag={x:e.clientX,y:e.clientY}
})
canvas.addEventListener('pointermove',e=>{
 if(drag&&!drag.control&&!drag.box&&!drag.panel){led=false;v.drag(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;return}
 const text=drag?'':under(...ndc(e,canvas)),tip=id('tip')
 canvas.classList.toggle('hot',!!text);tip.hidden=!text
 if(text){tip.textContent=text;const r=canvas.getBoundingClientRect();tip.style.left=e.clientX-r.left+'px';tip.style.top=e.clientY-r.top+'px'}
})
const endDrag=()=>{if(drag?.control)up(drag.control);if(drag?.box)boxUp(drag.box);if(drag?.panel)panelUp(drag.panel);drag=null}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag)
canvas.addEventListener('wheel',e=>{e.preventDefault();v.zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0045),...ndc(e,canvas))},{passive:false})
const keyText={Escape:'Esc'}
const isTouch=c=>c.kind&&!controls.some(q=>q.id===c.id)
const controlName=c=>c.id==='lockout'?lockName('switch'):isTouch(c)?c.label+(c.kind==='manual'?' · hold':''):nameOf(controls.find(q=>q.id===c.id))+' ('+(keyText[keyOf[c.id]]??keyOf[c.id])+')'

// ---- The box on the unload side: for the attendant, or the operator who has
// walked over to it.
const boxNames={estop:'Unload panel · EMERGENCY STOP',stationStop:'Unload panel · STATION STOP',enable:'Unload panel · DISPATCH ENABLE'},boxKey={estop:'Escape',stationStop:'Q',enable:'E'}
const atBox=()=>{const c=role==='operator'?!atDesk()&&sim.op:role==='attendant'&&me();return !!c&&Math.hypot(c.x-station.box.x,c.z-station.box.z)<1.15&&(c.y??P)>P-.4}
const pickBox=(x,y)=>atBox()?v.pickBox(x,y):null
function boxDown(b){
 if(blocked())return
 if(b==='enable'&&!atEnable(role==='operator'?sim.op:me()))return note('Stand in the yellow square to reach DISPATCH ENABLE.'+(role==='attendant'?' Press B to walk there.':''))
 const ready=sim.enableReady(sim.toSend)
 if(role==='attendant'){if(!sim.attendantAction('box',b))return}else sim.boxPress(b,true)
 if(b==='enable'&&!ready)note(boxWhy())
}
// DISPATCH ENABLE is held as long as the key or the mouse button is down.
const boxUp=b=>{if(role==='operator')sim.boxPress(b,false);else if(b==='enable'&&role==='attendant')sim.letGo(me())}
// The release bar, for walking riders off: off its hooks, out to the train, on
// a car's ratchet for as long as R is held, back on its hooks.
const leverBy=()=>role==='operator'?place()?null:'op':role==='attendant'&&me()?.side?sim.playerCrew:null
function leverDown(){
 const l=!hand&&place()&&sim.lockOffer;if(l){lockGo(l.step);return true}
 const by=leverBy(),q=by!=null&&sim.evacNear(by);if(!q)return false
 pending=null;const why=sim.evacUse(by);if(why)note(why,4200)
 if(q.id!=='work'){const own=role==='operator'?'booth':'platform';if(v.mode!==own){v.setMode(own);syncViews()}}
 led=true
 return true
}
const leverUp=()=>{const by=leverBy();if(by!=null&&sim.lever.by===by)sim.evacUse(by,false)}
// The player's eyes go along the way there and to the car once at it, until
// they look around themselves.
let led=false
function lead(dt){
 const by=led?leverBy():null;if(by==null){led=false;return}
 const c=sim.who(by),going=!!c.path?.length;if(!going&&sim.lever.by!==by&&!c.action){led=false;return}
 v.lead(c.heading,going?-.16:sim.lever.work?-.88:sim.outThere(c)?-.5:-.3,1-Math.exp(-dt*5))
}
id('barDo').onpointerdown=e=>{e.preventDefault();if(!blocked()&&!leverDown()&&below())roomOffer().go()};id('barDo').onpointerup=id('barDo').onpointerleave=id('barDo').onpointercancel=leverUp
function paintBar(){
 const s=sim,by=leverBy(),q=by!=null?s.evacNear(by):null,b=id('barDo'),c=by!=null&&s.who(by),mine=by!=null&&(s.lever.by===by||s.evac&&c.path?.length>0),l=place()?hand?hand.cabinet?{label:cabinetName(hand.cabinet)}:hand.door?{label:doorText(hand.door,false)}:lockSteps[hand.step]??roomOffer():s.lockOffer??roomOffer():null;b.hidden=!q&&!mine&&!l
 if(l){const t=l.label+(hand?'':l.key??' · R');if(b.textContent!==t)b.textContent=t;b.disabled=!!hand}else
 if(!b.hidden){const t=q?q.label+(q.id==='wait'||q.id==='up'?'':' · R'+(q.id==='work'?', hold':'')):c.path?.length?'On the way':'You have the release bar';if(b.textContent!==t)b.textContent=t;b.disabled=!q||q.id==='wait'}
 // The checklist: of an evacuation, of the morning, of the evening.
 const kind=s.evac||s.evacDue?'Evacuation':s.opening&&!s.opened?'Opening':s.shutdown&&!s.shut?'Closing':'',list=kind==='Evacuation'?s.evacList:kind==='Opening'?s.openingList:kind?s.closingList:[],k=kind+list.map(q=>q.text+q.done).join()
 if(k===listKey)return
 listKey=k;id('tasks').hidden=!list.length;id('taskTitle').textContent=kind
 const now=list.findIndex(q=>!q.done);id('taskList').replaceChildren(...list.map((q,i)=>{const d=document.createElement('div');d.className=q.done?'done':i===now?'now':'';d.textContent=q.text;return d}))
}
let listKey=''
function boxWhy(){
 const s=sim,t=s.toSend;if(!t)return 'No train at the platform.'
 if(t.auth)return 'Train '+(t.id+1)+' is authorized already.'
 return s.dispatchBlock?sentence(s.dispatchBlock)+'.':'The lamp is dark: not all twelve bars of train '+(t.id+1)+' are proven yet.'
}

// ---- The panel and its screen.
const deskEl=id('desk'),panelWrap=id('opPanel'),faces={panel:'Operator panel',screen:'Touchscreen'}
function focusOn(k){v.panel.focus(k);for(const b of id('faces').children)b.setAttribute('aria-pressed',b.dataset.face===k)}
for(const [k,t] of Object.entries(faces)){const b=document.createElement('button');b.textContent=t;b.dataset.face=k;b.onclick=()=>focusOn(k);id('faces').append(b)}
function expandDesk(on){panelWrap.classList.toggle('large',on);id('expand').textContent=on?'Shrink':'Enlarge'}
id('expand').onclick=()=>expandDesk(!panelWrap.classList.contains('large'))
const logParts=[id('log').previousElementSibling,id('log')]
const screen=screenTools({stage:id('stage'),side:document.querySelector('aside'),consoles:[panelWrap,id('att')],log:logParts,float:[id('status'),id('choices')],before(){releaseInputs();expandDesk(false)},blocked:()=>careerMode.blocked()})
// In reach of the panel.
const atDesk=()=>role!=='operator'||inBooth(sim.op.x,sim.op.z)&&Math.abs(sim.op.z-station.console.z)<.4&&Math.abs(sim.op.x-station.console.x)<.62
function goDesk(){if(sim.lever.by==='op')sim.leverHang('op');hand=null;sim.op.path=[];sim.op.face=null;Object.assign(sim.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0,to:null});v.setMode('booth');syncViews()}
id('toDesk').onclick=goDesk
id('lean').onclick=()=>{
 if(!atDesk())return note('Return to the booth first.')
 goDesk();v.turnTo(0,-.61,.54);expandDesk(false)
}
const nextMode={manual:'auto',auto:'transfer',transfer:'manual'}
function down(c){
 if(blocked())return
 const s=sim,h=ui.hmi
 if(isTouch(c)&&(!s.desk.power||s.time<s.screenBack))return note('Touchscreen unavailable.')
 if(role!=='operator')return
 if(isTouch(c)&&!atDesk())return note('Walk back to the desk or press G.')
 if(c.kind==='page'){Object.assign(h,{page:c.page,seat:null});return}
 if(c.kind==='test'){if(!s.startBrakeTest())note(s.brakeTest?'The brake test is running.':(s.history[0]?.message??'')+'. RIDE MODE on MANUAL (M), and no train on any brake.');return}
 if(c.id==='lockout')return lockTouch('switch')
 if(!atDesk())return note('You are away from the panel. Walk back, or press G.')
 if(['train','seat','act'].includes(c.kind)){
  const prev=h.target
  syncDetail(s,h)
  if(!prev||prev!==h.target)return note('Train changed. Select again.')
 }
 if(c.kind==='slot'){h.slot=((h.slot??0)+c.delta+modules.length)%modules.length;return}
 if(c.kind==='history'){h.history=Math.max(0,Math.min(Math.ceil(s.alarmLog.length/9)-1,(h.history??0)+c.delta));return}
 if(c.kind==='ackOne'){if(h.page===6&&s.alarms[c.i]===c.text)s.acknowledge(c.text);return}
 if(c.kind==='train'){if(h.canSwap)syncDetail(s,h,true);return}
 if(c.kind==='seat'){h.seat=h.seat===c.k?null:c.k;return}
 if(c.kind==='act'){
  const t=syncDetail(s,h);if(!t)return note('No train at the platform.')
  if(!c.all&&h.seat==null)return note('Touch a car on the screen first.')
  if(!s.screenSeat(t.id,c.all?'all':h.seat,c.act))note(s.history[0]?.message??'')
  return
 }
 if(c.kind==='manual'){ui.pressed.add(c.id);if(!s.manual(c.id,true))note('The touch buttons work with RIDE MODE on MANUAL or TRANSFER (M) and the ride stopped'+(s.manualBlock?': '+s.manualBlock.toLowerCase():'')+'.');return}
 ui.pressed.add(c.id)
 if(c.id==='mode')s.turn('mode',nextMode[s.desk.mode])
 else if(keys.has(c.id)){if(!s.turn(c.id)&&c.id==='prosafe')note('Maintenance has the PROSAFE KEY at the track gate. It comes back with them.')}
 else s.press(c.id)
}
function up(c){if(!c?.id)return;ui.pressed.delete(c.id);if(c.kind==='manual')sim.manual(c.id,false);else if(!isTouch(c))sim.release(c.id)}
let deskDrag=null
deskEl.addEventListener('pointermove',e=>{const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.hmi);deskEl.title=c?controlName(c):'';deskEl.style.cursor=c?'pointer':'default'})
deskEl.addEventListener('pointerdown',e=>{const c=v.panel.pick(...ndc(e,deskEl),undefined,ui.hmi);if(!c)return;deskEl.setPointerCapture(e.pointerId);down(c);deskDrag=c})
const deskUp=()=>{if(deskDrag)up(deskDrag);deskDrag=null}
deskEl.addEventListener('pointerup',deskUp);deskEl.addEventListener('pointercancel',deskUp)

// ---- The microphone and the phone.
let menu=null,menuKey='',emptyAt=0
const entries=()=>menu==='go'?card.places():menu==='pa'?sim.speechList:menu==='phone'?sim.phoneList:menu==='trains'?sim.trainList:[]
function openMenu(kind){
 if(kind==='go'?!sim.wrench:role!=='operator'&&!(role!=='attendant'&&kind==='trains'))return
 if(kind==='trains'||kind==='go'){if(menu===kind)return closeMenu()}
 else if(!atDesk())return note('The '+(kind==='pa'?'microphone':'phone')+' is in the booth.')
 if(menu===kind)return choose(0)
 menu=kind;menuKey='';emptyAt=0;paintMenu()
}
function closeMenu(){menu=null;menuKey='';emptyAt=0;id('choices').hidden=true}
function choose(i){const q=entries()[i];if(q&&menu==='go'){closeMenu();q.id==='next'?goNext():travel(q.id);return}if(q){if(menu==='pa'){sim.announce(q.id);speak()}else if(menu==='trains'){const why=sim.orderTrain(q.id);if(why)note(why,4200)}else sim.phone(q.id)}closeMenu()}
let voice=false
id('recorded').onchange=()=>{
 const only=id('recorded').checked
 id('speak').disabled=only
 if(only){voice=false;id('speak').checked=false;if('speechSynthesis' in window)speechSynthesis.cancel()}
}
function speak(){
 if(!voice||!sim.pa||!('speechSynthesis' in window))return
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(sim.pa.text);u.rate=.98;u.pitch=.95;u.volume=+id('volume').value/100;speechSynthesis.speak(u)
}
id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
id('paOpen').onclick=()=>openMenu('pa');id('phoneOpen').onclick=()=>openMenu('phone');id('trainsOpen').onclick=()=>openMenu('trains')
id('goOpen').onclick=()=>openMenu('go');id('sheetOpen').onclick=()=>openSheet();id('torch').onclick=()=>{torch=!torch}
id('crossOpen').onclick=id('crossSig').onclick=askCross;id('handsOpen').onclick=()=>sim.showHands()
// ---- Maintenance: the work card, the sheet and the ways between the places.
const card=workCard({ride:{go:['booth','station','room','motor','lift','top','block','brakes','table','ground','bay','stores'],title:'JERSEY DEVIL COASTER',keyName:'PROSAFE KEY',storesName:'Storage building',closed:'PROSAFE KEY needed'},data:sheetData,gateById,box:id('fixCard'),sheetBox:id('sheetBody'),sheetDialog:id('sheet'),sim:()=>sim,travel:z=>travel(z),visit:p=>arrive(sim.goItem(p),p)})
function arrive(why,p=null){
 hand=null;moves.clear();if(why)return note(why,5200)
 v.setMode(own());syncViews();lookAt(p);noteUntil=0
}
// The eyes go to what is to be looked at there, or along the way they came.
function lookAt(p){
 const o=body(),q=p&&sim.spotOf(p);if(!q)return v.turnTo(o.heading??0,-.12)
 const y=(o.y??P)+1.66,d=Math.hypot(q.x-o.x,q.z-o.z);v.turnTo(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.1,Math.min(.7,Math.atan2(q.y-y,Math.max(.3,d)))))
}
function travel(z){if(!sim.wrench)return;releaseInputs();if(z==='booth'&&role==='operator')return goDesk();arrive(sim.mechGo(z))}
// Across the track: ask the booth for its hands, or let it be.
function askCross(){
 if(sim.askCross()){if(sim.passage?.mine){const o=body();v.setMode(own());syncViews();v.turnTo(o.heading,-.12)}return}
 if(sim.passage)return note('Somebody is crossing already: one at a time.')
 const q=body();if(Math.abs(q.z)<1.75&&Math.abs((q.y??P)-P)<.3&&!sim.slotAt(q.x).clear)return note('A train is in the way there. Ask when the place in front of you is empty.')
 note(sim.role==='maintenance'?'You cross at the edge of the platform, where the train stands. Go to the yellow line and ask there.':'Finish what your hands are at and stand at the yellow line, then ask.')
}
function goNext(){const g=sim.upkeepHint?.go;if(!g)return note('Nothing is waiting anywhere right now.');pointById[g]?arrive(sim.goItem(g),g):travel(g)}
function openSheet(){if(!sim.wrench)return;releaseInputs();closeMenu();card.sheet()}
let callKey=''
function paintMenu(){
 const s=sim,op=role==='operator';id('jobBar').hidden=role==='attendant';id('paOpen').hidden=id('phoneOpen').hidden=!op;for(const k of ['goOpen','sheetOpen','torch'])id(k).hidden=!s.wrench;id('torch').classList.toggle('lit',torch)
 {const c=s.passage,h=id('handsOpen'),x=id('crossOpen');h.hidden=!op||!c&&!s.handsOff.on;h.classList.toggle('lit',!!c&&(c.phase==='ask'&&!s.handsOff.on||c.phase==='over'&&s.handsOff.on));const t=(s.handsOff.on?'Hands back':'Hands off')+' · H';if(h.textContent!==t)h.textContent=t
 x.hidden=role!=='maintenance'||!s.mayAsk&&!c?.mine;x.classList.toggle('lit',!!c?.mine);const u=(c?.mine?'Let it be':'Cross the track')+' · J';if(x.textContent!==u)x.textContent=u}
 id('trainsOpen').classList.toggle('lit',!!s.wish&&s.time-s.wish.at<120)
 id('paOpen').classList.toggle('lit',op&&(s.stranded.length>0&&s.time-s.paAt>25||s.speechList[0].id==='evac'));id('phoneOpen').classList.toggle('lit',op&&s.phoneList.some(q=>q.id==='down'||q.id==='up'||q.id==='evac'||q.id==='ready'||q.id==='closed'||q.id==='count'&&s.evacDone))
 const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text},...s.radio.slice(0,2).map(q=>({at:q.at,from:q.from==='Booth'?(op?'You, on the phone':'Booth, on the phone'):q.from+', on the phone',text:q.text})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who==='Maintenance'?'Maintenance':'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<14).sort((a,b)=>b.at-a.at).slice(0,2)
 const ck=said.map(q=>q.at+q.text).join('|')
 if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=q.from+' ';d.append(b,q.text);return d}))}
 if(!menu)return
 const q=entries(),k=menu+q.map(e=>menu==='trains'||menu==='go'?e.label:e.id).join()
 if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
  const head=document.createElement('span');head.textContent=menu==='pa'?'Microphone':menu==='trains'?'Trains running: '+s.inService.length:menu==='go'?'Go to':q.length?'Phone':'Nobody to call right now.'
  box.replaceChildren(head,...q.map((e,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+e.label;b.onclick=()=>choose(i);return b}))}
 if(!q.length&&menu==='phone'){emptyAt||=performance.now()+2200;if(performance.now()>emptyAt)closeMenu()}
}

// ---- Keyboard.
const held=new Set(),moves=new Set(),heldPanel=new Set();let heldBox=null
const arrows={ArrowUp:'W',ArrowDown:'S',ArrowLeft:'A',ArrowRight:'D'}
// Backspace is the E-STOP too: Escape leaves full screen.
const keyName=e=>e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key==='Backspace'?'Escape':e.key
function releaseInputs(){
 endDrag();deskUp();moves.clear();if(heldBox){boxUp(heldBox);heldBox=null}
 leverUp();heldPanel.clear();sim.releasePanels();if(sim.wrench){sim.work(false);sim.turnIt(0)}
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
  e.preventDefault()
  // With a nut, a screw or a turnbuckle in hand, left and right turn it.
  if(sim.wrench&&tuning()&&(go==='A'||go==='D')){sim.turnIt(go==='D'?1:-1);return}
  moves.add(go);pending=null;led=false;sim.op.to=null;if(v.mode!==own()){v.setMode(own());syncViews()}
  return
 }
 if(k==='['||k===']'){const l=views.filter(m=>m!=='mech'||role==='maintenance');showView(l[(l.indexOf(v.mode)+(k===']'?1:l.length-1))%l.length]);return}
 if(sim.wrench&&wrenchKey(k,e))return
 if(role!=='attendant'&&(k==='Z'||menu==='trains')){
  if(k==='Z'){openMenu('trains');return}
  if(/^[1-7]$/.test(k)){if(entries()[+k-1])choose(+k-1);return}
  if(e.key==='Escape'){closeMenu();return}
 }
 if(role==='operator'){
  if(k==='H'){sim.showHands();return}
  if(k==='P'){openMenu('pa');return}
  if(k==='Y'){openMenu('phone');return}
  if(menu&&/^[1-7]$/.test(k)){if(entries()[+k-1])choose(+k-1);return}
  if(menu&&e.key==='Escape'){closeMenu();return}
  if(k==='G'){goDesk();return}
  if(/^[1-7]$/.test(k)){down({kind:'page',page:+k-1});return}
 }
 if(role==='attendant'){
  if(k==='F'){const n=nearest();if(n)request(n);return}
  if(k==='H'){sim.signal('clear');return}
  if(k==='X'){sim.signal('stop');return}
  if(k==='O'){sim.signal('open');return}
  if(k==='C'){sim.signal('fist');return}
  if(k==='J'){askCross();return}
  if(k==='B'){goPost();return}
 }
 if(e.key==='Escape'&&screen.ownsEscape())return
 if(k==='R'&&leverDown())return
 if(k==='F'&&below()){const n=sim.nextSwitch;if(n)cabinetGo(n.id);return}
 if(k==='C'&&role!=='attendant'&&roomView()){doorGo(nearDoor());return}
 {const w=!atDesk()&&atPanel(),q=w&&walls[w].ops.find(c=>c.key===k);if(q){const c={...q,wall:w};e.preventDefault();heldPanel.add(c);panelDown(c);return}}
 {const b=atBox()&&Object.keys(boxKey).find(b=>boxKey[b]===k);if(b){e.preventDefault();boxDown(b);heldBox=b;return}}
 const c=role==='operator'&&controls.find(c=>keyOf[c.id]===k)
 if(c){const q={id:c.id};e.preventDefault();held.add(q);down(q)}
})
// Maintenance's own keys, before the panel's. True: used.
const tuning=()=>sim.fixing?.kind.steps[sim.fixing.step]?.k==='tune'&&!sim.stepWhy(sim.fixing)
function wrenchKey(k,e){
 if(menu==='go'){if(/^[1-9]$/.test(k)){choose(+k-1);return true}if(e.key==='Escape'){closeMenu();return true}}
 if(k==='.'||k==='G'&&role==='maintenance'){openMenu('go');return true}
 if(k===','){openSheet();return true}
 if(k==='V'){torch=!torch;return true}
 if(k==='J'&&role==='maintenance'){askCross();return true}
 if(k==='H'){if(sim.keyOffer)sim.doKey();else if(role==='operator'&&atDesk()&&(sim.handsOff.on||sim.passage||!sim.near))sim.showHands();else sim.work(true);return true}
 if(k==='Tab'&&sim.around.length>1){e.preventDefault();card.cycle();return true}
 if(k==='Enter'){if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();e.preventDefault();card.confirm();return true}
 return !menu&&/^[1-7]$/.test(k)&&card.digit(+k-1)
}
addEventListener('keyup',e=>{
 const k=keyName(e)
 if(sim.wrench){if(k==='H')sim.work(false);if(['A','D'].includes(arrows[k]||k))sim.turnIt(0)}
 moves.delete(arrows[k]||k)
 if(k==='R')leverUp()
 for(const c of [...heldPanel])if(c.key===k){heldPanel.delete(c);panelUp(c)}
 if(heldBox&&boxKey[heldBox]===k){boxUp(heldBox);heldBox=null}
 for(const c of [...held])if(keyOf[c.id]===k){held.delete(c);up(c)}
})

// ---- The attendant: walk to a car, along with it while it rolls, then act.
function hitName(hit){
 if(hit.kind==='check')return seatName(hit.k)+' · push the lap bar down and pull at it'
 if(hit.kind==='clean')return seatName(hit.k)+' · clean the seat'
 if(hit.kind==='open')return seatName(hit.k)+' · lift the lap bar'
 return 'Guest at the opening · '+(sim.atGate?.w.id===hit.k?'sort it out':'height')
}
const me=()=>sim.crews[sim.playerCrew]
const guestOf=hit=>sim.walkers.find(w=>w.id===hit.k&&(w.state==='gate'||w.state==='board'&&w.stage<2))
function spotFor(hit){
 if(hit.kind==='measure'){const w=guestOf(hit);return w?{x:w.x+.8,z:Math.max(-2.7,w.z+.5),v:0,face:-pi/2}:null}
 const t=sim.trains[hit.train];if(!t||t.phase!=='station')return null
 const q=sim.seatSpot(t,hit.k,me().side);return q.x<-14.6||q.x>16?null:{...q,v:t.v,face:me().side?pi:0}
}
function request(hit){
 const c=me();if(!c||c.action)return
 if(!spotFor(hit))return note(hit.kind==='measure'?'They have gone on to their seat.':'That car is out of reach.')
 pending={...hit,at:0};follow()
}
// Toward the car as it rolls: the way is set anew a few times a second.
function follow(){
 const c=me(),hit=pending,q=spotFor(hit);if(!q){pending=null;c.path.length=0;return}
 const d=Math.hypot(c.x-q.x,c.z-q.z)
 if(d<(hit.kind==='measure'?1.2:.4)){pending=null;c.path.length=0;c.heading=q.face;act(hit);return}
 if(sim.time-hit.at>.15){hit.at=sim.time;sim.walk(c,q.x+Math.min(.5,q.v*.7),q.z,q.face)}
}
function act(hit){
 if(sim.attendantAction(hit.kind,hit.k,hit.train))return
 if(hit.kind==='check'&&sim.trains[hit.train]?.seats[hit.k].lock)note('Too far from '+seatName(hit.k)+'.')
}
// Back to their spot; on the unload side that is the box first, from there
// back to the train.
function goPost(){const c=me(),q=c&&station.posts[c.post],b=station.box;if(!c)return;pending=null;if(c.side&&!atEnable(c))sim.walk(c,b.spot.x,b.spot.z,b.face);else sim.walk(c,q.spot.x,q.spot.z,q.watch)}
// The train the player still has cars to check on, the front one first.
// Without checks to do: on the unload side at the contacts, or at the opening.
const lifts=()=>!me()?.jobs.includes('check')
const myTrain=()=>{const c=me();if(lifts())return sim.platformTrains.at(-1)??null;return sim.platformTrains.find(t=>!t.clear[c.i])??sim.platformTrains[0]??null}
function nearest(){
 const c=me();if(!c)return null
 // A bar the booth has let go comes first: nothing rolls until it is shut.
 for(const t of sim.platformTrains){const k=t.seats.findIndex(x=>x.released&&(sim.handWork(c,x)!=='check'||x.h<verify&&!x.p?.off));if(k>=0)return {kind:sim.handWork(c,t.seats[k]),k,train:t.id}}
 if(c.jobs.includes('open')||lifts()){const n=sim.openNext(c);if(n)return {kind:'open',k:n.k,train:n.t.id};if(!c.jobs.includes('check'))return null}
 let best=null,bd=1.15
 for(const t of sim.platformTrains)t.seats.forEach((x,k)=>{
  const kind=x.dirty&&!x.p?'clean':'check';if(kind==='check'&&(x.checks[c.i]||!x.lock))return
  const q=sim.seatSpot(t,k,c.side),d=Math.hypot(c.x-q.x,c.z-q.z);if(d<bd){bd=d;best={kind,k,train:t.id}}
 })
 const n=!best&&sim.checkNext(c);return best??(n?{kind:'check',k:n.k,train:n.t.id}:null)
}
// WASD or the arrows walk the player's own person: the attendant on the
// platform, the operator out of the booth and around the station.
let walkNote=0
// With the hands at work the eyes stay on what they are at, and on the next one
// on the way there.
let lifted=0,gateAt=null
function handLead(dt){
 // A lock done: the eyes come up again, to the way through.
 if(sim.unlocking){lifted=performance.now()+900;gateAt=sim.unlocking.id}
 else if(lifted&&!drag&&v.mode===own()&&sim.wrench){if(performance.now()<lifted)v.lead(sim.wayThrough(gateAt,body())??v.heading,-.1,1-Math.exp(-dt*6));else lifted=0;return}
 if(!sim.wrench||!(sim.gripping||sim.turning)||v.mode!==own()||drag)return
 const g=sim.gauge,o=body(),p=g?.kind==='check'?g.p:g?.d&&pointById[g.d.p],i=g?.item??(g?.d?p?.items.find(i=>i.id===g.d.item):null);if(!i&&!sim.unlocking)return
 const q=i?placeOf(sim,p,i):g.g.lockAt,d=Math.hypot(q.x-o.x,q.z-o.z);if(d<.05)return
 v.lead(Math.atan2(q.x-o.x,q.z-o.z),Math.max(-1.35,Math.min(.8,Math.atan2(q.y-(o.y??P)-v.eye,Math.max(.12,d-Math.hypot(v.lean.x,v.lean.z))))),1-Math.exp(-dt*5))
}
function move(dt){
 const op=role==='operator'||role==='maintenance',c=op?body():me();if(!c)return
 if(op&&c.path?.length)return
 if(!op){
  if(c.action)return
  if(pending){follow();return}
  if(c.path.length)return
 }
 const ax=(a,b)=>Number(moves.has(a))-Number(moves.has(b)),f=ax('W','S'),r=ax('D','A')
 if(!f&&!r){if(op)c.stride=c.to!=null?1:0;return}
 if(!op)c.path.length=0
 const yaw=v.heading,sp=(moves.has('Shift')?2.9:1.6)*dt,sn=Math.sin(yaw),cs=Math.cos(yaw),dx=sn*f-cs*r,dz=cs*f+sn*r,n=Math.hypot(dx,dz)||1
 c.y??=P
 // Round and round up the spiral stairs: the eyes turn along with the steps.
 if(sim.wrench&&onSpiral(c)){if(f){v.turnBy(climb(c,f*sp*.75,yaw));c.heading=v.heading+(f<0?Math.PI:0);c.stride=1}return}
 const near=q=>q!==c&&Math.abs(q.x-c.x)<1.2&&Math.abs(q.z-c.z)<1.2,others=[...sim.crews,...sim.walkers,...role==='operator'?[]:[sim.op]].filter(near)
 const why=walkStep(sim,c,dx/n*sp,dz/n*sp,others)
 if(why&&performance.now()>walkNote){walkNote=performance.now()+4000;note(why)}
 c.heading=Math.atan2(dx,dz)
 if(role==='operator'&&sim.box.enable&&!atEnable(c)&&(heldBox==='enable'||drag?.box==='enable'))boxUp('enable')
 if(op){c.stride=1;if(role==='operator'&&!atDesk()&&(held.size||ui.pressed.size)){for(const q of held)up(q);for(const k of ui.pressed){sim.manual(k,false);sim.release(k)}held.clear();ui.pressed.clear()}}
}
function configureRole(){
 const att=role==='attendant'
 id('opPanel').hidden=role!=='operator';id('att').hidden=!att;id('unloadHelp').hidden=!att||!me().side
 if(!att)return
 const seats=id('attSeats');seats.replaceChildren()
 for(let k=0;k<CARS;k++){const b=document.createElement('button');b.textContent='Car '+(k+1);b.onclick=()=>{const t=myTrain(),x=t?.seats[k];if(t)request({kind:sim.handWork(me(),x),k,train:t.id})};seats.append(b)}
}
id('post').onclick=goPost
id('clear').onclick=()=>sim.signal('clear')
id('stopSig').onclick=()=>sim.signal('stop')
id('openSig').onclick=()=>sim.signal('open')
id('fistSig').onclick=()=>sim.signal('fist')
function paintAttendant(){
 const c=me(),t=myTrain()
 ;[...id('attSeats').children].forEach((b,k)=>{const x=t?.seats[k],X=x?seatX(t,k)+sit:-99,mine=lifts()?x?.lift||x?.cycled:x?.checks[c.i];b.className=mine?'done':pending?.k===k&&pending.train===t?.id||c.action?.k===k&&c.action.train===t?.id?'current':x?.lock&&x.h<verify?'open':'';b.disabled=!x||(lifts()?!!x.lock||!!x.lift:!x.lock)||X<-14.6;b.dataset.empty=x&&!x.p?'1':''})
 id('seatTitle').textContent=t?'Train '+(t.id+1)+' · '+(lifts()?t.seats.filter(x=>x.lift||x.cycled).length+' / '+CARS+' bars lifted':t.seats.filter(x=>x.checks[c.i]).length+' / '+CARS+' checked'):'No train at the platform'
 id('clear').classList.toggle('lit',c.signal==='clear');id('stopSig').classList.toggle('lit',c.signal==='stop');id('openSig').classList.toggle('lit',c.signal==='open');id('fistSig').classList.toggle('lit',c.signal==='fist')
 {const b=id('crossSig'),q=sim.passage;b.classList.toggle('lit',!!q?.mine);b.disabled=!q?.mine&&!sim.mayAsk;const u=q?.mine?'Let it be · J':'Cross the track · J';if(b.textContent!==u)b.textContent=u}
}

// ---- Somebody at the edge who wants to cross: [title, hint], or null.
function crossHint(s,op){
 const c=s.passage,h=s.handsOff.on;if(!c)return op&&h?['Hands off the panel','Nobody is crossing. Hands back on it: H.']:null
 if(c.mine){
  if(c.phase==='ask')return ['Asking to cross','Your arm points across the track. Wait on this side until the operator shows both hands off the panel. J: let it be.']
  return c.phase==='clear'?['Both hands are off the panel','Cross now, straight over (W). The operator keeps the hands up until you are on the other side.']:['Crossing the track','Straight over, do not stop on the rail.']
 }
 if(!op||c.phase==='walk')return null
 const q=s.slotAt(c.x),who=c.by==='mech'?'Maintenance':postName(s.crews[c.by].post).replace(/^./,a=>a.toUpperCase()),side=c.side?'load':'unload'
 if(c.phase==='ask')return h?['Hands off the panel',who+' sees them and crosses. Keep them up until they are over.']:[who+' wants to cross',(!q.clear?'A train stands or rolls there: let it get past first.':q.eta<7?'A train rolls toward that place. '+(s.stationOn?'STATION STOP (Q), or wait for a longer gap.':'Wait until it stands.'):'Nothing rolls toward that place.')+' Then show both hands off the panel: H.']
 if(c.phase==='go')return ['Somebody is on the track',who+' crosses to the '+side+' side. Touch nothing.']
 return h?['They are over','Hands back on the panel: H.']:null
}

// ---- What comes next while riders are walked off a train.
function evacHint(s,op){
 const e=s.evac,due=s.evacDue;if(!due&&(!e||e.clear))return null
 const t=due??s.evacTrain,site=siteName[e?e.site:s.evacSite(t)],off=e?' Riders off the walkway: '+e.out+' of '+e.n+'.':'',title='Evacuation · train '+(t.id+1)+' '+site,by=leverBy(),q=by!=null?s.evacNear(by):null,mine=by!=null&&s.lever.by===by,k=s.evacNext
 if(due){
  if(!op)return [title,'Maintenance cannot move that train. The booth asks Park Ops whether its riders can be walked off.']
  return [title,s.evacTold>s.major.callAt?'Now Park Ops has to approve it: phone (Y).':'Maintenance cannot move that train. Tell the riders what happens next: microphone (P). Then the phone (Y): Park Ops has to approve an evacuation.']
 }
 const full=s.platformTrains.find(t=>t.seats.some(x=>x.p&&!x.p.off)),how=mine?q?.id==='work'?'Hold R: the release bar goes on the ratchet under car '+(k+1)+' and the lap bar comes up. Keep holding until it is up.':q?.id==='up'?'The bar of car '+(k+1)+' is up: let go of R.':q?.id==='wait'&&k==null?'The last riders are still on the walkway ahead of you. Stay behind them, then bring the bar back.':q?.id==='wait'?'The guest from car '+(k+1)+' is getting out. Then the empty bar comes down and it is the next car\'s turn.':q?q.label+' (R).':'On the way.':null
 if(how)return [title,how+off]
 if(!e.ok)return [title,'Park Ops has the call. Nobody goes out before they approve it.']
 if(op){
  if(s.desk.prosafe)return [title,'Turn the PROSAFE KEY OFF (J). With it ON, the ride has power.']
  if(!s.lockedOut()&&!e.counted)return [title,'Lock the ride out before anybody works a bar: '+(s.lockOffer?s.lockOffer.label+' (R, or click it).':'back to the booth, to the LOCKOUT on the panel.')]
  if(full)return [title,'First let everybody off the trains at the platform: TRAIN DETAIL (2)'+(s.platformTrains[0]!==full?', OTHER TRAIN':'')+', RELEASE ALL.']
  if(s.evacDone&&!e.counted)return [title,'All '+e.n+' are off the walkway. Give Park Ops the head count: phone (Y).']
  if(e.counted)return [title,'The crew comes off the track with the release bar. Then maintenance starts on the repair.']
  return [title,(s.lever.by==null?'The unload side\'s attendant goes for the release bar. ':'One lap bar at a time, front car first: '+(k!=null?'car '+(k+1)+' next. ':'')+'The riders come along the walkway to the station. ')+'The PROSAFE KEY stays OFF and your lock stays on until everybody is back.'+off]
 }
 if(by==null)return [title,'Keep the line behind the railing. The unload side walks the riders off with the release bar.'+off]
 if(s.evacBlock)return [title,s.evacBlock]
 if(s.lever.by!=null)return [title,'Another attendant has the release bar.'+off]
 return [title,k==null?'All bars are open and down again.':q?.id==='take'?'Take the release bar off the railing (R). Then out to the front car.':'You walk the riders off: the release bar hangs on the railing of the unload side. Press R to go and get it.']
}

// ---- What comes next in the morning and in the evening: [title, hint], or null
// while the ride's own hints say it.
function dayHint(s,op){
 const o=s.opened?null:s.opening,z=s.shut?null:s.shutdown,d=s.desk,f=s.field,back=atDesk()?'':'Back to the booth (G). ',call='phone (Y)',down='Down there: the staff stairs at the rear end of the load platform, the door beside their foot, or the view Power room. '
 const next=()=>{const n=s.nextSwitch;return n?n.label+' (F, or click its handle).':''},busy=f&&'Maintenance is '+jobNames[f.kind]+'.'+(f.why?' They wait for: '+f.why.toLowerCase()+'.':'')
 const clearStop=()=>s.panelStop||s.box.estop?null:!d.powerKey?'CONTROL POWER ON (O).':s.time<s.screenBack?'The touchscreen is starting, about '+Math.ceil(s.screenBack-s.time)+' s.':!d.prosafe?'PROSAFE KEY ON (J).':d.estop?'Pull the EMERGENCY STOP out again (Esc).':d.lockout?'LOCKOUT switch ON (U).':s.latched?'EMERGENCY STOP RESET (T).':s.alarms.length?'ACKNOWLEDGE (N).':null
 const first=l=>l.find(q=>!q.done)
 if(o){
  const q=first(s.openingList),t='Opening · '+({walk:'morning sheet',lock:'track walk',power:'cabinets',desk:'the panel',brakes:'brake test',lift:'the lift',trains:'trains out of the bays',estops:'E-stops',pa:'microphone',bars:'lap bars',cycles:'empty laps',ready:'ready for guests'})[q.id]
  if(!op){if(s.run&&d.mode==='auto'&&!s.estopIn&&!s.latched)return null;return [t,s.estopTest&&me()?.jobs.includes('enable')?'Try the E-stop on your panel: the top button in, then out again (B walks there, Esc or click it).':'Nobody boards before Park Ops opens the ride. '+(busy||'The booth and maintenance are getting it ready.')]}
  if(o.full){
   if(q.id==='lock')return [t,'Maintenance is on its track walk; the ride is locked out in the power room and the PROSAFE KEY is with them. They call as soon as their lock is off.']
   if(q.id==='power')return [t,busy||(below()?s.nextSwitch?'From the door inward. '+next():(s.supplyReady?'All are up. ':'The controller and the drives are starting. ')+'Brake air '+Math.round(s.airBase)+' psi of '+lowAir+'.':s.nextSwitch?down+'Or '+call+': maintenance switches them on.':'The controller and the drives are starting. Brake air '+Math.round(s.airBase)+' psi of '+lowAir+'.')]
   const no=clearStop();if(no)return [t,back+no]
   if(s.panelStop&&f)return [t,busy+' The E-stop there is in: wait until it is out again, then EMERGENCY STOP RESET (T).']
   if(q.id==='brakes')return [t,s.brakeTest?'Every brake opens and shuts once, one after the other.':d.mode!=='manual'?'RIDE MODE to MANUAL (M).':'On the screen: MENU (3), DAILY TESTS, START BRAKE TEST.']
   if(q.id==='lift')return [t,d.mode!=='manual'?'RIDE MODE to MANUAL (M).':busy||'The chain runs empty for '+chainLook+' s at full speed: on the screen page MANUAL (4) hold LIFT FORWARD. Or '+call+': maintenance runs it from the lift panel, looks along it and tries the E-stops out there.']
   if(d.mode==='transfer'||f?.kind==='bring')return [t,busy||(!s.goingOn&&s.tableHome?(s.inService.length>1?'All '+s.inService.length+' are':'It is')+' out and the table is home. RIDE MODE to AUTO (M).':s.roomForTrain?'Bring a train out: at the transfer panel or on the screen page TRANSFER (5), or '+call+': maintenance does it.':'The platform is full. RIDE MODE to AUTO (M), RIDE START (I), and send the first two round.')]
   if(d.mode==='manual')return [t,busy||(s.goingOn||!s.tableHome?'RIDE MODE to TRANSFER (M) to bring the trains out of their bays.':'RIDE MODE to AUTO (M).')]
   if(s.goingOn&&!s.run&&s.roomForTrain)return [t,'RIDE MODE to TRANSFER (M), then the next trains come out of their bays.']
   if(s.goingOn&&s.run&&s.roomForTrain&&s.trains.every(t=>t.stored||o.laps[t.id]))return [t,'The first trains have been round and the platform is free: RIDE STOP (X), then RIDE MODE to TRANSFER (M) for the other '+s.inService.filter(t=>t.stored).length+'.']
  }
  if(o.signed)return [t,back+'Everything is ticked and maintenance has signed. Call Park Ops: '+call+', Ready for guests.']
  if(s.estopTest)return [t,'The attendant tries the E-stop on the unload panel. Then EMERGENCY STOP RESET (T) and RIDE START (I).']
  if(s.run&&!s.latched&&!s.estopIn&&(s.lapsOver||!s.testCycles)){
   if(q.id==='estops')return [t,'Left: '+o.estopsLeft.map(k=>({desk:'the EMERGENCY STOP here (Esc, and again to pull it out)',box:'the one on the unload panel (button under the list)'})[k]??'the '+walls[k].name.toLowerCase()).join(', ')+'.']
   if(q.id==='pa')return [t,'Try the microphone (P).']
  }
  return null
 }
 if(z){
  const q=first(s.closingList),t='Closing · '+({stop:'last trains home',store:'trains into the bays',bars:'lap bars down',desk:'the panel off',cabinets:'cabinets off',lock:'lock out',ops:'last call'})[q.id]
  if(!op)return [t,busy||'The booth and maintenance put the ride away.']
  if(q.id==='stop')return [t,'RIDE STOP (X). Every train runs on to its next brakes.']
  if(q.id==='store')return [t,d.mode!=='transfer'?'RIDE MODE to TRANSFER (M).':busy||'Every train into its bay: at the transfer panel, or on the screen page TRANSFER (5). Or '+call+': maintenance puts them away.']
  if(q.id==='bars')return [t,'The crew brings the last bars down.']
  if(q.id==='desk')return [t,back+(d.mode!=='auto'?'RIDE MODE to AUTO (M).':d.bypass?'BYPASS MODE OFF (B).':d.prosafe?'PROSAFE KEY OFF (J).':'CONTROL POWER OFF (O).')]
  if(q.id==='cabinets')return [t,busy||(below()?'From the far end back to the door. '+next():down+'Or '+call+': maintenance does it.')]
  if(q.id==='lock')return [t,busy||(below()?(s.lockOffer?.label??'Lock the main out')+' (R, or click it).':down+'The LOCKOUT is on the wall across from the cabinets.')]
  return [t,back+'Everything is off and locked. Call Park Ops: '+call+', Ride closed for the night.']
 }
 return null
}

// ---- A train comes off or goes on during the day: { title, hint } while the
// operator has something to do for it, { more } while the ride just runs.
function trainsHint(s,op){
 if(!s.opened||s.closed)return null
 const d=s.desk,f=s.field,busy=f&&['takeOff','bring'].includes(f.kind),off=s.comingOff,on=off?null:s.goingOn,t=off??on
 if(!t){
  if(op&&!s.run&&(d.mode==='transfer'&&!s.tableHome||busy))return {title:'Transfer mode',hint:busy?'Maintenance brings the table home.':'The table has to be home and locked before the ride can start: MOVE TABLE to HOME.'}
  const test=s.trains.find(t=>t.duty==='test');return test?{more:'Train '+(test.id+1)+' goes round empty once, then the crew loads it.'}:null
 }
 const n='train '+(t.id+1),N='Train '+(t.id+1),how=busy?'Maintenance is at the table'+(f.why?' and waits for: '+f.why.toLowerCase()+'.':'.'):'At the transfer panel or on the screen page TRANSFER (5): '+(off?t.back>0||t.lane>0?'the tires back until it is in the bay, then the table home.':'MOVE TABLE to bay '+(t.id+1)+', then the tires back until it is in.':t.stored?'MOVE TABLE to bay '+t.stored+', the tires forward until it stands on the table, then the table home.':'the table home.')+' Or phone (Y): maintenance does it.'
 if(!op)return {more:off?t.lastLoad?N+' comes off after this ride.':N+' comes off: nobody loads it.':N+' comes on.'}
 if(off){
  if(t.phase==='station'&&!(t.lane>0)&&!(t.back>0))return {more:t.lastLoad?N+' comes off: this ride still goes, then nobody gets on.':t.seats.some(x=>x.p)?N+' comes off: its riders get off, nobody gets on.':N+' is not loaded any more: dispatch it empty, once round to the transfer table.'}
  if(!s.atTable(t))return {more:N+' comes off. '+(t.seats.some(x=>x.p)?'Its riders get off first, then it goes round empty.':'It is out empty: STATION STOP (Q) as it comes around, so it stops on the transfer table behind the platform. '+(s.toSend&&s.heldBack(s.toSend)?'Send nobody after it until then, or they wait on the brakes.':'Go on dispatching: the ones ahead of it have to fit on the platform.'))}
  if(t.seats.some(x=>x.p))return {more:N+' comes off: its riders get off first, then it goes round empty.'}
  if(s.stationOn&&!s.platformClear)return {more:N+' comes off: it is behind the platform. STATION STOP (Q) as soon as the train ahead of it has moved up.'}
  if(!s.platformClear&&!s.stopping)return {title:N+' comes off',hint:'The train ahead of it still reaches over the table. '+(d.mode==='auto'?'':'RIDE MODE to AUTO (M). ')+(s.run?'':'RIDE START (I), ')+'STATION START (F), and stop the station again once it has moved up.'}
  if(s.stationOn)return {title:N+' comes off',hint:'It is on the transfer table: STATION STOP (Q), or it rolls on to the platform.'}
 }else if(s.run&&!s.stopping&&!s.tableFree&&t.stored)return {more:N+' comes on as soon as the transfer table behind the platform is free.'}
 const title=N+(off?' comes off':' comes on')
 if(s.run)return {title,hint:s.stopping?'The ride is stopping.':off?'It stands on the transfer table: RIDE STOP (X). The others run on to their next brakes.':'The transfer table is free: RIDE STOP (X), best with as many trains at the platform as fit, so few riders wait on the brakes.'}
 if(d.mode!=='transfer')return {title,hint:'RIDE MODE to TRANSFER (M).'}
 return {title,hint:how}
}

// ---- What maintenance has to do next. An operator who does both reads it only
// while hands are needed; what can wait shows on the sheet.
function mechHint(s){
 if(!s.wrench)return null
 const h=s.upkeepHint;if(!h)return role==='maintenance'?s.opening&&!s.opened||s.shutdown||s.activeFaults.length||s.closed?null:[s.run?'The ride is running':'The ride stands','Nothing is reported. Look at any line of the sheet you like (,), spin the wheels of a train in its bay, or wait for the call.']:null
 const urgent=s.keyMine||s.activeFaults.some(f=>f.own&&f.needsTech)||s.opening?.full&&!s.opened&&!s.opening.lock||s.openDefects.some(d=>d.kind.stop)||!s.run
 return urgent||role==='maintenance'?[h.title,h.text.replace('?.','?')+(h.go&&h.go!==(s.fixing?.p??s.checking?.id)?' There: Go to (.).':'')]:null
}

// ---- Status.
let noteText='',noteUntil=0,lastNotice=null
function note(t,ms=2600){noteText=t;noteUntil=performance.now()+ms}
const clockAt=(s,t)=>clock({hour:s.startHour+t/3600})
const phaseText={launch:'leaving the station',lift:'on the lift',course:'out on the course',block:'in the block brake',course2:'on the second half',brakes:'in the final brakes',turn:'coming around to the station',pre:'right behind the station',station:'in the station'}
const postName=k=>station.posts[k].name.toLowerCase()
const sentence=t=>t[0]+t.slice(1).toLowerCase()
function status(s){
 id('clock').textContent=clock(s)
 id('cycles').textContent=s.cycles;id('riders').textContent=s.riders
 id('speedo').textContent=Math.round(Math.max(0,...s.trains.map(t=>Math.abs(t.v)))*2.237)
 const lift=s.trains.find(t=>t.phase==='lift')
 id('height').textContent=lift?Math.round(at(lift.s+half).y*3.281):0
 const op=role==='operator',d=s.desk,st=s.stationTrain,inh=s.inhibits,crews=s.crews,fault=s.activeFaults[0],sign=k=>crews.find(c=>c.signal===k)
 const go=s.toSend
 let title='Jersey Devil Coaster',hint=''
 const over=evacHint(s,op)?null:crossHint(s,op),walk=evacHint(s,op)??over??mechHint(s)??dayHint(s,op),swap=walk?null:trainsHint(s,op);if(walk)[title,hint]=walk
 else if(s.keyWanted&&d.prosafe){title='Maintenance is at the track gate';hint=op?'The gate opens only with the PROSAFE KEY. Turn it OFF (J), then they can take it: every drive is off while it is away.':'The operator hands over the PROSAFE KEY.'}
 else if(d.estop){title='Emergency stop';hint=op?'Everything stands where it is; a train out on the course runs on to its next brakes. Pull the button out again (Esc, or click it), then EMERGENCY STOP RESET (T), ACKNOWLEDGE (N) if an alarm stands, and RIDE START (I).':'The operator has the EMERGENCY STOP in.'}
 else if(s.box.estop){title='Emergency stop · unload panel';hint=op?atBox()?'The top button here is in. Pull it out (Esc or Backspace, or click it), then EMERGENCY STOP RESET (T) in the booth.':'The top button of the unload panel is in. Walk over and pull it out, then EMERGENCY STOP RESET (T).':me()?.side?'You have the EMERGENCY STOP in. When it is safe, pull it out again at your panel (Esc or Backspace, or click it); the booth resets the ride.':'The EMERGENCY STOP of the unload panel is in.'}
 else if(s.panelStop){const w=walls[s.panelStop].name;title='Emergency stop · '+w.toLowerCase();hint=op?atPanel()===s.panelStop?'The red button here is in. Pull it out (Q, or click it), then EMERGENCY STOP RESET (T) in the booth.':'The red button on the '+w.toLowerCase()+' is in. Go there and pull it out, then EMERGENCY STOP RESET (T).':'Somebody at the '+w.toLowerCase()+' has the EMERGENCY STOP in.'}
 else if(d.lockout){title='Lockout';hint=op?s.lockRest('booth')||!s.lockout.booth.hasp&&!s.lockBusy('booth','op')?'The LOCKOUT switch is OFF and takes the power from every drive. Turn it back ON (U), then EMERGENCY STOP RESET (T). Or lock it: hasp and padlock hang on the wall behind you (R).':s.lockedOut()?'The ride is locked out: your padlock is on the hasp and the key is in your pocket. The LOCKOUT does not turn until both are off (R).':(s.lockOffer?.label??'Your lock is on')+' (R, or click it).':'The operator has the ride locked out.'}
 else if(!d.prosafe){title='PROSAFE KEY '+(s.keyAway?'is out':'is OFF');hint=op?s.keyAway?'Maintenance has the key and works inside the fence. It comes back with them.':'Turn the key back ON (J), then EMERGENCY STOP RESET (T) and RIDE START (I).':'Nobody can start the ride while the key is OFF.'}
 else if(!d.power){title='Control power off';hint=op?'CONTROL POWER to ON (O), then EMERGENCY STOP RESET (T).':'The panel is switched off.'}
 else if(fault){const left=fault.needsTech&&fault.fixAt!=null?Math.max(1,Math.ceil(fault.fixAt-s.time)):0;title='Fault · '+fault.text
  hint=(fault.needsTech?(fault.here?'Maintenance is working on it':'Maintenance is on the way')+(left?', about '+left+' s to go. ':'. '):fault.cause()?'It clears by itself in a moment. ':'Repaired. ')+(s.stranded.length&&op&&s.time-s.paAt>30?'Riders are stopped on the track: talk to them (P). ':'')+(op&&!fault.needsTech?(s.latched?'EMERGENCY STOP RESET (T), ':'')+'ACKNOWLEDGE (N)'+(s.run&&!s.stopping?'.':', then RIDE START (I).'):'')}
 else if(s.latched){title='Reset needed';hint=op?'EMERGENCY STOP RESET (T)'+(s.alarms.length?', ACKNOWLEDGE (N)':'')+', then RIDE START (I), LIFT START (L) and STATION START (F).':'The booth is getting the ride going again.'}
 else if(s.alarms.length){title='Alarm';hint=op?sentence(s.alarms[0])+'. ACKNOWLEDGE (N).':'The operator is looking at an alarm.'}
 else if(swap?.title){title=swap.title;hint=swap.hint}
 else if(d.mode!=='auto'){title=d.mode==='manual'?'Manual mode':'Transfer mode';hint=op?(s.run?'The ride is stopping. ':'')+(d.mode==='manual'?'Screen page MANUAL (4): hold a button there: tires turn, or brakes let the train roll, for as long as you hold it. ':'Screen page TRANSFER (5): the straight behind the station slides over to the four storage bays. ')+'RIDE MODE back to AUTO (M) when you are done, then RIDE START (I).':'The operator is moving trains by hand.'}
 else if(!s.blockPower){title='Block brake disconnected';hint=op?'The red and yellow switch on the block brake panel is OFF: its brakes stay shut and its tires do not turn. Go there and turn it back ON (O).':'The disconnect at the block brake is OFF.'}
 else if(!d.enable){title='Operator enable off';hint=op?'OPERATOR ENABLE to ON (E), then RIDE START (I).':'The panel is not enabled.'}
 else if(s.weatherHold){title='Weather hold';hint=op?'Park Ops has the ride on hold: no new riders. Whoever sits on a train at the platform gets off: STATION STOP (Q), then on the screen page TRAIN DETAIL (2) RELEASE ALL.':'Park Ops has the ride on hold: no new riders.'}
 else if(s.stopping){title='Ride stopping';hint='Every train runs on to its next brakes and stays there.'}
 else if(!s.run){title='Ride stopped';hint=op?'RIDE START (I)'+(s.startBlock?': '+s.startBlock.toLowerCase()+' first.':', then LIFT START (L) and STATION START (F).'):'The operator restarts the ride.'}
 else if(sign('stop')){title='Attendant signalling STOP';hint=crews.filter(c=>c.signal==='stop').map(c=>postName(c.post)).join(', ')+(op?s.stationOn?': STATION STOP, now (Q).'+(s.standWhy?' '+s.standWhy+'.':''):': the station stays stopped until every arm is down again.':'')}
 else if(sign('open')){const c=sign('open');title='Open hand · train '+(c.rowTrain+1)+' · car '+(c.row+1);hint=op?(s.stationOn?'A hand opening and closing beside car '+(c.row+1)+'. STATION STOP first (Q). Then on ':'On ')+'the screen: TRAIN DETAIL (2), touch car '+(c.row+1)+(s.platformTrains[0]?.id!==c.rowTrain?' of the OTHER TRAIN':'')+', RELEASE.':'The booth stops the station and lets that bar go from the screen.'}
 else if(sign('fist')){const c=sign('fist');title='Closed fist · train '+(c.rowTrain+1)+' · car '+(c.row+1);hint=op?'TRAIN DETAIL (2), select train '+(c.rowTrain+1)+', touch car '+(c.row+1)+', LOCK. Then STATION START (F) once every arm is down.':'The booth locks it, then the bar is checked again.'}
 else if(!s.liftOn){title='Lift stopped';hint=op?'LIFT START (L)'+(s.liftFault?': '+s.liftFault.toLowerCase()+' first.':'. No train leaves the platform before.'):'The operator starts the lift.'}
 else if(!s.stationOn){title='Station stopped';hint=op?(s.stationBlock?s.stationBlock==='LAP BAR RELEASED FROM SCREEN'?'A bar is still released from the screen. Wait for the closed fist, then LOCK it there.':sentence(s.stationBlock)+' first.':'Press STATION START (F). The trains roll after the warning interval.'):'The booth starts the trains rolling again.'}
 else if(!st){const t=s.trains.find(x=>['pre','turn'].includes(x.phase))||s.trains[0];title='Platform empty';hint='Train '+(t.id+1)+' is '+phaseText[t.phase]+'.'}
 else if(go?.phase==='launch'){title='Train '+(go.id+1)+' stopped before the lift';hint='The stop took its authorization away. '+(op?go.enabled?'DISPATCH ENABLE is held for it again: press OPERATOR ACKNOWLEDGE (Space), and it goes on.':'It needs both again: DISPATCH ENABLE held on the unload side, then OPERATOR ACKNOWLEDGE (Space).':'It takes DISPATCH ENABLE and the booth\'s acknowledge again.')}
 else if(st.auth){title='Train '+(st.id+1)+' authorized';hint=inh.length?'It waits at the end of the platform until the lift is clear, then goes by itself.':'It leaves by itself at the end of the platform. Nobody has to hold anything.'}
 else if(s.proved(st)&&s.stationOn){
  const all=s.allClear(st)
  title=!all?'Bars down, checks going on':st.enabled?'Dispatch request · train '+(st.id+1):'All checked'
  hint=op?!all?'Wait for each checker to give the all clear.':st.enabled?'The unload side holds DISPATCH ENABLE with a thumb up and OPERATOR ACKNOWLEDGE flashes: press it (Space) to authorize train '+(st.id+1)+'. Then both let go.':'The unload side goes to DISPATCH ENABLE. While it is held, OPERATOR ACKNOWLEDGE flashes.':st.enabled?'The booth acknowledges it, then both let go.':'Waiting for DISPATCH ENABLE on the unload side.'
 }
 else if(st.waiting){title='Train waiting at the end of the platform';hint=(inh[0]?sentence(inh[0])+'. ':'')+(op?'It stands there until everything is in order.':'')}
 else{
  const n=st.seats.filter(x=>!proven(x)).length
  title=st.seats.some(x=>x.p?.state==='riding')?'Riders get off':s.walkers.some(w=>w.state==='board')?'Riders get on':'Train '+(st.id+1)+' in the station'
  hint='The trains keep rolling at a slow walk. The contacts at the rear end open each lap bar as its car passes.'+(op?' '+n+' of 12 bars are not green on the screen yet.':'')
 }
 if(swap?.more&&s.run&&!s.estopIn&&!s.latched)hint=swap.more+' '+hint
 if(!walk&&s.testCycles&&s.run&&d.mode==='auto')hint='Empty laps, nobody boards: '+s.testCycles+' to go. '+hint
 if(role==='attendant'&&!over&&s.run&&!s.estopIn&&!s.latched&&!fault&&!s.estopTest){
  const c=me(),t=myTrain(),left=t?t.seats.map((x,k)=>k).filter(k=>!t.seats[k].checks[c.i]):[],next=s.checkNext(c)
  let trouble=null;for(const q of s.platformTrains)q.seats.forEach((x,k)=>{const i=x.p?.issue;if(i?.found&&(guestIssues[i.kind]?.off||guestIssues[i.kind]?.open&&!i.done))trouble??={t:q,k,x}})
  const reopened=s.platformTrains.flatMap(t=>t.seats.map((x,k)=>({t,k,x}))).find(q=>q.x.released)
  if(c.action?.hold){
   const q=s.trains.find(t=>t.enabled)
   if(q?.auth){title='Train '+(q.id+1)+' authorized';hint='The booth has acknowledged, the green lamp stays lit: let go of E. The train leaves by itself at the end of the platform.'}
   else if(q){title='Holding DISPATCH ENABLE · train '+(q.id+1);hint='Thumb up to the booth: keep E in until the operator has acknowledged, then the green lamp stays lit. Let go before that and the request is gone.'}
   else{title='Let go of DISPATCH ENABLE';hint=c.action.t<.4?'':'It does not count: '+boxWhy()+' Let go of E and press it anew once the lamp flashes.'}
  }
  else if(c.action)hint=({check:'Pushing the lap bar down, then pulling at it.',open:'Lifting the lap bar.',panel:'At the box.',clean:'Cleaning the seat.',measure:'Against the height stick.',talk:'Talking to the guest until it is sorted out.'})[c.action.kind]
  else if(s.over){title='Somebody at the rail';hint='A guest wants to cross with a train rolling. Arms up: STOP (X).'}
  else if(trouble){title=(guestIssues[trouble.x.p.issue.kind].open?'Up again · ':'Take the guest off · ')+seatName(trouble.k);hint=trouble.x.lock?'Walk along beside car '+(trouble.k+1)+' and open and close your hand to the booth (O): it stops the station and lets the bar go.':guestIssues[trouble.x.p.issue.kind].open?trouble.x.h>.3?'The booth has let it go: lift the bar (F).':'The bar is up; the guest empties the pocket.':'The bar is open; the guest is getting out.'}
  else if(s.atGate&&c.jobs.includes('group')){title='Guest at the opening';hint='They '+guestIssues[s.atGate.w.issue.kind].see.replace(/^is /,'are ').replace(/^does /,'do ').replace(/^wants /,'want ').replace(/^comes /,'come ').replace(' lets ',' let ')+', and nobody gets past them. Click them to sort it out.'}
  else if(c.side&&c.signal!=='stop'&&s.rampSoon){title='Guest from the ramp';hint='They need the train to stand. Arms up: STOP (X), and the thumb (H) when they are '+(s.ramp?.state==='car'?'in their seat.':'off the train.')}
  else if(reopened){title=seatName(reopened.k)+' is open';hint=c.signal==='fist'?'Closed fist held up to the booth: wait for the lock, then check the bar again.':!reopened.x.cycled?'Lift the bar all the way once (F).':reopened.x.p?.off?'The guest is getting out.':reopened.x.h<verify?'Bring the bar down (F), then point a closed fist at the booth (C).':'The bar is down: stand beside the car and point a closed fist at the booth (C).'}
  else if(!s.stationOn){}
  else if(c.signal==='stop'){title='You are signalling STOP';hint=s.ramp?.state==='on'||s.rampSoon?'The guest from the ramp takes their time. When they are done, thumb up (H).':'When it is sorted out, thumb up (H).'}
  else if(!t){}
  else if(c.side&&s.enableReady(s.toSend)&&s.allClear(s.toSend)){title='DISPATCH ENABLE · train '+(s.toSend.id+1);hint=(c.jobs.includes('check')?s.checkers.length>1?'Both sides are checked. ':'Every bar is checked. ':'The thumb is up. ')+(atEnable(c)?'Hold':'Go to your panel on the column by the white deck box (B) and hold')+' the green button at the bottom, DISPATCH ENABLE (E), until the booth has acknowledged and the lamp stays lit.'}
  else if(lifts()){
   const f=s.stationTrain,q=s.openNext(c)
   if(!c.side){title='At the opening';hint='Guests come through here one by one. Whoever is too short, has a cast, a bag or a drink with them stops with you: click them to sort it out.'+(q?' In between, lift a bar the contacts let go: '+seatName(q.k)+' (F, or click the car).':'')+' The bars are brought down and checked on the unload side.'}
   else if(q){title='Lift the bars';hint=seatName(q.k)+' next: press F or click the car, you walk along with it and lift the bar.'}
   else{title=f?.auth?'Train '+(f.id+1)+' authorized':'Unload side';hint=f?.auth?'It leaves by itself at the end of the platform.':f&&!f.enabled&&s.proved(f)?'All twelve bars of train '+(f.id+1)+' are proven. Wait for the thumb from the load side, then DISPATCH ENABLE.':'Lift every bar the contacts let go. DISPATCH ENABLE flashes on your panel once the front train is ready.'}
  }
  else if(next){title='Check your cars';hint=left.length+' left on train '+(t.id+1)+' · '+seatName(next.k)+' next. Press F or click the car: you walk along with it, push the bar down and pull at it. Empty seats too.'}
  else if(!left.length&&c.signal!=='clear'){title='Give the thumbs up';hint='All twelve are checked. Thumb up to the booth (H).'}
  else if(left.length){title='Cars coming';hint=left.length+' left on train '+(t.id+1)+'. The next one is still behind the contacts or its rider is not seated yet.'}
 }
 if(role!=='staff'&&s.notice&&s.notice!==lastNotice){lastNotice=s.notice;note(s.notice.text,5200)}
 const there=op&&!atDesk()&&atPanel()
 if(there)hint=walls[there].name+': '+(there==='transfer'?d.mode==='transfer'?'bay B, STORAGE / RUN V, then hold MOVE TABLE (M); F and R hold the tires forward and back. ':'its buttons work with RIDE MODE on TRANSFER. ':d.mode==='manual'?'hold F to run the train to the next block. ':'its button works with RIDE MODE on MANUAL. ')+'Q is its EMERGENCY STOP, G goes back to the booth. '+(s.estopIn?hint:'')
 else if(op&&!atDesk()&&!walk)hint='Away from the panel (G goes back). '+hint
 if(op&&s.servicePractice&&!s.run&&!s.plant.job){
  title='Service practice'
  hint=d.prosafe?'Turn PROSAFE off (J).':!d.lockout?'Turn LOCKOUT off (U).':!s.lockedOut()?(s.lockOffer?.label??'Fit the hasp and your padlock')+' (R).':'Open Service to inspect or replace a component.'
 }
 if(s.plant.job){const j=s.plant.job;title=j.unit.name+' · '+(j.replace?'Replacement':'Inspection');hint='Maintenance on site · '+Math.ceil(j.left)+' s remaining. Keep the equipment isolated.'}
 if(performance.now()<noteUntil)hint=noteText
 if(s.dayDone){title='Shift complete';hint='The ride is closed for the night. Open New shift for another.';if(!reported&&role!=='staff'&&!careerMode.active&&!blocked()){reported=true;report()}}
 id('title').textContent=title;id('hint').textContent=hint
 const away=s.trains.find(t=>['course','course2','block'].includes(t.phase))??s.trains.find(t=>t.phase==='lift')
 id('caption').hidden=!away
 if(away){
  const f=away.s+half,part=away.phase==='lift'?'lift hill':away.phase==='block'?'block brake':elements.find(e=>f<e[0])[1],b=trackAt(f)
  id('caption').textContent='Train '+(away.id+1)+' · '+part+' · '+Math.round(b.p[1]*3.281)+' ft up · '+Math.round(away.v*2.237)+' mph'
 }
 const log=id('log'),top=s.history[0]
 if(top&&log.dataset.top!==top.at+top.message){log.dataset.top=top.at+top.message
  log.replaceChildren(...s.history.slice(0,40).map(e=>{const row=document.createElement('div');row.className=e.alarm?'alarm':'';row.textContent=clockAt(s,e.at)+' '+e.message;return row}))}
}
window.addEventListener('pagehide',()=>savePlant(sim,true))
id('workOpen').onclick=()=>{releaseInputs();service(sim)}
id('workBack').onclick=()=>id('work').close()
// ---- The shift report.
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
function mechReport(s,rows){
 const r=s.upkeepReport,left=s.sheetLeft.length
 return [...rows('Maintenance',[['Sheet lines signed',(s.sheetPoints.length-left)+' of '+s.sheetPoints.length],['Repaired by you',String(r.mine)],...r.fixed>r.mine?[['Repaired by the second technician',String(r.fixed-r.mine)]]:[],...r.falseCalls?[['Good parts marked for repair',String(r.falseCalls)]]:[],...r.overTight?[['Bolts pulled past the mark',String(r.overTight)]]:[]]),
  ...rows('Repairs',r.list.map(q=>[clockAt(s,q.at)+' · '+q.name,q.by==='you'?'':q.by]),'None'),...r.open.length?rows('Still to do',r.open.map(t=>[t,''])):[],...r.missed.length?rows('Signed, but it was not right',r.missed.map(t=>[t,''])):[]]
}
function report(){
 releaseInputs()
 const s=sim,r=s.shiftReport,el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
 const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Trains sent',r.dispatches],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa]]
 const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
 const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
 const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
 id('reportBody').replaceChildren(el('div','eyebrow','JERSEY DEVIL COASTER · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
  ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
  ...(r.trains.length?rows('Trains on and off · '+r.running+' at the end',r.trains.map(q=>[clockAt(s,q.at),q.text])):[]),
  ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
  ...(s.wrench?mechReport(s,rows):[]),
  ...rows('Guests',[['Turned away or taken off',String(r.removed)],...r.evacuated?[['Walked off a stopped train',String(r.evacuated)]]:[],['Items handed in',String(r.found)]]),
  ...rows('Time lost at the platform',r.holdups.map(h=>[h.text+' · '+h.n+(h.n===1?' time':' times'),mmss(h.secs)]),'None'),
  ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
 id('report').showModal()
}
id('boxStop').onclick=()=>{if(!sim.testEstops())note('Only with CONTROL POWER ON, no E-stop in and nobody on a train.')}
id('closeSheet').onclick=()=>id('sheet').close();id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()

// ---- Loop.
let last=performance.now()
function frame(now){
 const dt=Math.min(.5,Math.max(0,(now-last)/1000));last=now
 const stop=blocked()
 if(!stop){
  if(role!=='staff'){move(dt);lockHand(dt);lead(dt);handLead(dt)}
  if(relief)changePost()
  savePlant(sim)
  // Nobody leaves the power room with a cabinet standing open.
  if(sim.openCabinet&&!sim.wrench&&!roomView())sim.shutCabinet(sim.openCabinet)
  const steps=Math.max(1,Math.ceil(dt*speed*30))
  for(let i=0;i<steps;i++)sim.tick(dt*speed/steps)
 }
 if(!paused&&!careerMode.blocked())careerMode.step()
 const events=sim.events.splice(0)
 sound.update(sim,{recordedOnly:id('recorded').checked,quiet:stop||document.hidden||speed!==1,camera:v.cam,events,volume:+id('volume').value/100})
 ui.torch=torch;card.paint(!hand||role!=='operator');v.draw(sim,role,ui)
 if(deskEl.clientWidth)v.panel.render(deskEl)
 if(role==='attendant')paintAttendant()
 paintMenu();paintBar();status(sim);id('boxStop').hidden=!(role==='operator'&&sim.opening&&!sim.opened&&!sim.opening.seen.box&&!sim.estopTest&&sim.desk.power)
 requestAnimationFrame(frame)
}
focusOn('panel');syncViews();configureRole()
if(debug)window.__jd={places:{placeOf,doorOf,eyesFor,points:pointById},get sim(){return sim},view:v,startShift,ui,sound}
roles.showModal()
requestAnimationFrame(frame)
