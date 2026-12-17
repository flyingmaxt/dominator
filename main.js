import {controls} from './desk.js'
import {terminal,regions} from './terminal.js'
import {reason,record,touchKey} from './console.js'
import {inReach} from './platform.js'
import {platform} from './walk'
import {Shift} from './shift'
import {world} from './world'
const $=s=>document.querySelector(s),id=s=>document.getElementById(s)
const icons={
 queue:'M3 5h18v14H3zM3 10h13M8 14h13',
 booth:'M3 20V4H21V20M2 20H22M8 20V10H16V20M12 13V16', 
 walk:'M15 5a2 2 0 1 1 0-4 2 2 0 1 1 0 4M6 12l2-4 5-1 3 5 4 1M13 7l-2 7 4 3 2 5M11 14l-2 5-5 2',
 operator:'M3 4h18v14H3zM3 8h18M9 8v10M8 21h8',
 crew:'M16 21v-2a6 6 0 0 0-12 0v2M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 13l2 2 4-5',
 load:'M14 21a6 6 0 0 0-12 0M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 8v8M14 12h8',
 gates:'M3 21V3M21 3v18M3 7h18M3 18h18M8 7v11M12 7v11M16 7v11',
 check:'M21 12a9 9 0 1 1-9-9h1M8 11l4 4 9-11',
 book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 speaker:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 4q7 8 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
 pause:'M7 5h3v14H7zM15 5h3v14h-3z',
 play:'M6 4v16l13-8z',full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 follow:'M2 7h4l2-3h8l2 3h4v13H2z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 tower:'M6 21 10 3h4l4 18M7 16h10M9 9h6M7 3h10M8 16l7-7m1 7L9 9',
 rider:'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
}
function icon(name){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
function updateButton(k,graphic,label){let el=id(k);el.innerHTML=icon(graphic);el.title=label;el.setAttribute('aria-label',label)}
const parts=[...controls]
for(const [key,x,y,label] of parts){
 const el=document.createElement('button')
 el.id='hw-'+key
 const w=139
 el.style.cssText='left:'+((625+x-w/2)/12.5)+'%;top:'+((460-y-65)/9.2)+'%;width:'+(w/12.5)+'%;height:14.13%'
 el.title=label
 el.setAttribute('aria-label',label)
 $('.plate').append(el)
}
const pad=n=>String(n).padStart(2,'0')
let audio,master,wind,compressor,rumble,outside,crowdBed,voices=[],white,nextBird=0,nextCoaster=0,enabled=true,paused=false,held=false,errorUntil=0,previous=0
const help=id('help'),roles=id('roles'),overlay=id('overlay')
function initSound(){
 if(!enabled||!window.AudioContext)return
 if(audio){if(audio.state==='suspended')audio.resume();return}
 audio=new AudioContext();master=audio.createGain();master.gain.value=.4;master.connect(audio.destination)
 // Sounds from outside the booth pass through one filter that closes when you are behind glass.
 outside=audio.createBiquadFilter();outside.type='lowpass';outside.frequency.value=12000;outside.Q.value=.4;outside.connect(master)
 white=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
 {const d=white.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=.97*b+.03*w;d[i]=w*.55+b*3.2}}
 crowdBed=parkBed()
 wind=noise(0,950,0)
 rumble=noise(0,185,0)
 compressor=audio.createGain()
 compressor.gain.value=0;compressor.connect(master)
 for(const f of [58,117,175,233.5]){
  const motor=audio.createOscillator(),level=audio.createGain()
  motor.frequency.value=f;level.gain.value=60/f
  motor.connect(level).connect(compressor);motor.start()
 }
}
function tone(f,d,volume,delay=0,end=f){
 if(!audio||!enabled)return
 const time=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.setValueAtTime(f,time);o.frequency.exponentialRampToValueAtTime(end,time+d)
 g.gain.setValueAtTime(.00001,time);g.gain.exponentialRampToValueAtTime(volume,time+.006);g.gain.exponentialRampToValueAtTime(.0001,time+d)
 o.connect(g).connect(master);o.start(time);o.stop(time+d+.01)
}
function noise(d,cut,volume,delay=0){
 if(!audio||!enabled)return
 const start=audio.currentTime+delay,o=audio.createBufferSource(),filter=audio.createBiquadFilter(),g=audio.createGain()
 let b=audio.createBuffer(1,Math.ceil(audio.sampleRate*(d||2)),audio.sampleRate),data=b.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)
 o.buffer=b;filter.frequency.value=cut;filter.type='lowpass'
 o.connect(filter).connect(g).connect(master)
 g.gain.setValueAtTime(0,start)
 if(d){g.gain.linearRampToValueAtTime(volume,start+Math.min(.09,d/5));g.gain.exponentialRampToValueAtTime(.0001,start+d)}
 else o.loop=true
 o.start(start);if(d)o.stop(start+d);return g
}
// Distant midway: filtered noise for footfall and air handling plus a handful of
// formant voices that change syllable every few tenths of a second.
function parkBed(){
 const src=audio.createBufferSource();src.buffer=white;src.loop=true
 const band=audio.createBiquadFilter();band.type='bandpass';band.frequency.value=480;band.Q.value=.7
 const g=audio.createGain();g.gain.value=.05
 for(const [f,d] of [[.13,.012],[.37,.008],[1.1,.005]]){const o=audio.createOscillator(),og=audio.createGain();o.frequency.value=f;og.gain.value=d;o.connect(og).connect(g.gain);o.start()}
 src.connect(band).connect(g).connect(outside);src.start()
 for(let i=0;i<7;i++){
  const o=audio.createOscillator(),f1=audio.createBiquadFilter(),f2=audio.createBiquadFilter(),mix=audio.createGain(),gate=audio.createGain()
  o.type='sawtooth';o.frequency.value=105+Math.random()*140
  f1.type=f2.type='bandpass';f1.Q.value=5;f2.Q.value=7;f1.frequency.value=600;f2.frequency.value=1500
  const soft=audio.createBiquadFilter();soft.type='lowpass';soft.frequency.value=1700
  mix.gain.value=.5;gate.gain.value=0
  o.connect(f1).connect(mix);o.connect(f2).connect(mix);mix.connect(soft).connect(gate).connect(outside);o.start()
  voices.push({o,f1,f2,gate,next:0,base:o.frequency.value,talk:Math.random()})
 }
 return g
}
function ambience(level){
 const now=audio.currentTime
 for(const v of voices){
  if(now<v.next)continue
  const syllable=.09+Math.random()*.22
  v.next=now+syllable
  if(Math.random()<.02)v.talk=Math.random()
  const on=Math.random()<.35+.5*v.talk?.006+Math.random()*.01:0
  v.gate.gain.setTargetAtTime(on*level,now,.03)
  v.f1.frequency.setTargetAtTime(300+Math.random()*600,now,.04)
  v.f2.frequency.setTargetAtTime(900+Math.random()*1500,now,.04)
  v.o.frequency.setTargetAtTime(v.base*(.88+Math.random()*.3),now,.06)
 }
 if(now>nextBird){
  nextBird=now+2.5+Math.random()*8
  const notes=2+Math.floor(Math.random()*4),top=2600+Math.random()*1800
  for(let j=0;j<notes;j++){
   const t=now+j*(.09+Math.random()*.07),o=audio.createOscillator(),g=audio.createGain()
   o.frequency.setValueAtTime(top*(.8+Math.random()*.15),t);o.frequency.exponentialRampToValueAtTime(top*(1.05+Math.random()*.25),t+.05)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.011*level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.075)
   o.connect(g).connect(outside);o.start(t);o.stop(t+.09)
  }
 }
 if(now>nextCoaster){
  if(nextCoaster){
   // A train on the neighbouring coaster: a long rumble swell and far-off screams.
   const src=audio.createBufferSource(),lp=audio.createBiquadFilter(),g=audio.createGain()
   src.buffer=white;lp.type='lowpass';lp.frequency.value=260
   g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.09*level,now+2.6);g.gain.exponentialRampToValueAtTime(.0001,now+6.5)
   src.connect(lp).connect(g).connect(outside);src.start(now);src.stop(now+6.6)
   scream(6,.022*level,1.8,2.4,1,900)
  }
  nextCoaster=now+22+Math.random()*30
 }
}
// A group of riders: formant-filtered voices with rising pitch, vibrato and breath.
function scream(n,level,delay=0,length=2.2,pitch=1,cut=0){
 if(!audio||!enabled||n<=0||level<=0)return
 const t0=audio.currentTime+delay
 const bus=cut?audio.createBiquadFilter():outside
 if(cut){bus.type='lowpass';bus.frequency.value=cut;bus.connect(outside)}
 for(let i=0;i<Math.min(n,8);i++){
  const start=t0+Math.random()*.32,dur=length*(.65+Math.random()*.55)
  const high=Math.random()<.55,f=(high?440+Math.random()*300:250+Math.random()*150)*pitch
  const o=audio.createOscillator();o.type='sawtooth'
  o.frequency.setValueAtTime(f*.82,start);o.frequency.exponentialRampToValueAtTime(f*1.2,start+.22)
  o.frequency.exponentialRampToValueAtTime(f*1.04,start+dur*.7);o.frequency.exponentialRampToValueAtTime(f*.72,start+dur)
  const vib=audio.createOscillator(),depth=audio.createGain();vib.frequency.value=5+Math.random()*3.5;depth.gain.value=f*.035;vib.connect(depth).connect(o.frequency)
  const out=audio.createGain()
  for(const [ff,q,gain] of [[high?950:760,5,1],[high?1550:1200,7,.75],[high?3000:2600,9,.4]]){
   const b=audio.createBiquadFilter(),bg=audio.createGain()
   b.type='bandpass';b.frequency.value=ff*(.9+Math.random()*.2);b.Q.value=q;bg.gain.value=gain
   o.connect(b).connect(bg).connect(out)
  }
  const air=audio.createBufferSource(),hp=audio.createBiquadFilter(),ag=audio.createGain()
  air.buffer=white;hp.type='bandpass';hp.frequency.value=2400;hp.Q.value=.8;ag.gain.value=.35
  air.connect(hp).connect(ag).connect(out)
  const g=audio.createGain(),peak=level*(.6+Math.random()*.6)
  g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(peak,start+.08)
  g.gain.setValueAtTime(peak*.9,start+dur*.6);g.gain.exponentialRampToValueAtTime(.0001,start+dur)
  out.connect(g).connect(bus)
  for(const x of [o,vib,air]){x.start(start);x.stop(start+dur+.05)}
 }
}
function hiss(d,cut,volume,delay=0){
 if(!audio||!enabled)return
 const t=audio.currentTime+delay,src=audio.createBufferSource(),hp=audio.createBiquadFilter(),g=audio.createGain()
 src.buffer=white;hp.type='highpass';hp.frequency.value=cut
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 src.connect(hp).connect(g).connect(outside);src.start(t);src.stop(t+d+.02)
}
function riderLevel(){
 const mode=$('main').dataset.mode
 return mode==='rider'?.16:mode==='follow'?.09:['tower','queue','crew'].includes(mode)?.05:.035
}
function sound(k){
 if(!audio||!enabled)return
 if(k==='ratchet'){for(let j=0;j<4;j++){noise(.064,2700,.23,j*.045);tone(433-37*j,.064,.09,j*.045,158)}}
 if(k==='snap'){noise(.052,6600,.37);noise(.062,2500,.36,.041);tone(937,.056,.085,.03,448)}
 if(k==='grasp'){noise(.096,1200,.17);tone(152,.07,.037,0,70)}
 if(k==='barStop'){noise(.072,1800,.53);tone(187,.115,.24,0,89);tone(553,.14,.08,.022,306)}
 if(k==='settle'){noise(.079,1440,.32);tone(149,.106,.112,0,64)}
 if(k==='step'){noise(.14,520,.26);tone(96,.11,.068,0,40)}
 if(k==='click'){noise(.064,4450,.42);tone(327,.08,.24,0,81);noise(.06,1900,.32,.093)}
 if(k==='hinge'){noise(1.3,790,.071);tone(565,.47,.021,0,394);tone(323,.65,.023,.43,249)}
 if(k==='latch'){noise(.17,1900,.44);tone(178,.2,.2,0,57);tone(611,.09,.07,.051,219)}
 if(k==='key'){noise(.095,5200,.36);tone(470,.076,.19,0,116);noise(.089,2200,.32,.129);tone(271,.154,.26,.127,90)}
 if(k==='belt'){noise(.2,4800,.24);tone(670,.08,.09,.06,178);noise(.08,2500,.4,.14)}
 if(k==='lift'){noise(.65,2200,.37);tone(81,1.5,.16,0,165)}
 if(k==='summit'||k==='return'||k==='abort'){noise(.88,3200,.27);tone(84,.67,.23,0,41)}
 if(k==='ready'||k==='dock'){tone(665,.27,.17);tone(895,.3,.18,.145)}
 if(k==='tick'){tone(1130,.1,.037);noise(.22,1800,.28);tone(200,.13,.19,0,86)}
 if(['closing','opening','locking','unlocking','weighing'].includes(k)){noise(1.63,3200,.17);tone(91,1.15,.12,0,150)}
 if(k==='charging'){noise(1.2,6200,.17);tone(79,1.8,.12,0,197)}
 if(k==='flight'){
  noise(2.35,2400,.84);noise(2.9,390,1.1);tone(112,1.75,.65,0,32)
  noise(1.8,630,.55,.19);noise(1.55,480,.29,.42)
  // Pneumatic thump, exhaust and the riders' reaction.
  tone(52,.9,.75,0,27);hiss(2.6,1800,.16,.05)
  const riders=Math.ceil(states[active].count)
  scream(riders,riderLevel(),states[active].drop?.12:.2,states[active].drop?2.6:2.2)
 }
 if(k==='bounce'&&!states[active].drop)scream(Math.ceil(states[active].count),riderLevel()*.8,.25,1.7,1.08)
 if(k==='return')hiss(3.2,2600,.06)
 if(k==='stop'||k==='deny'){tone(197,.31,.25,0,134);if(k==='stop')tone(197,.39,.25,.29,134)}
 // Booth annunciator, hinged guards, radio squelch and pneumatic blowdown.
 if(k==='alarm'){tone(1046,.16,.07);tone(784,.2,.07,.18)}
 if(k==='cover'){noise(.045,5800,.22);tone(1650,.03,.05);noise(.06,2400,.18,.05)}
 if(k==='radio'){noise(.09,3400,.07);tone(1250,.05,.025,.02);noise(.05,2600,.05,.12)}
 if(k==='lower'||k==='vent'){hiss(2.4,1300,.1);tone(70,.5,.12,0,45)}
 if(k==='settle'){hiss(1.2,1700,.07);tone(64,.3,.16,1.1,40)}
 if(k==='jog'){noise(.4,900,.12);tone(90,.6,.06,0,120)}
}
let active=0,guided=true,look=false,faultsOn=true,nextBeep=0
const states=[false,true].map((d,i)=>new Shift(d,k=>{if(active===i)sound(k)}))
let sim=states[0],view
try{view=world($('canvas'))}catch(e){overlay.hidden=false;overlay.innerHTML='<p>Open in a WebGL-capable browser to see the ride.</p>';console.error(e)}
const blocked=()=>paused||help.open||roles.open
function clearPress(){held=false;sim.hold=0}
let pending=0,started=false,watching=false,fast=false
const selectors=[...roles.querySelectorAll('.switch button')]
function choose(n){
 pending=n;selectors.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
}
selectors.forEach((b,i)=>b.onclick=()=>choose(i))
function showRoles(){
 if(!readout.hidden)zoomLCD(false)
 choose(active);id('cancelShift').hidden=!started;roles.showModal();suspend()
}
roles.oncancel=e=>{if(!started)e.preventDefault()}
roles.onclose=suspend
id('newShift').onclick=showRoles
id('cancelShift').onclick=()=>roles.close()
for(const b of roles.querySelectorAll('[data-job]'))b.onclick=()=>{
 watching=fast=false;document.body.classList.remove('watching')
 initSound();roles.close();foot.reset();clearPress();active=pending;started=true
 faultsOn=id('faultsOn').checked
 states.forEach((_,i)=>states[i]=new Shift(!!i,k=>{if(active===i)sound(k)},i===active?b.dataset.job:'staff'))
 if(b.dataset.job==='operator'&&faultsOn)states[active].faultRate=1
 sim=states[active];errorUntil=gaugeTime=0;gauges.length=0;previous=0
 id('job').textContent=(active?'Turbo Drop':'Space Shot')+'  /  '+(sim.runningDesk?'Operator':'Load attendant')
 id('job').style.borderColor=active?'#27ccaf':'#f45456'
 view?.select(active);foot.spawn();firstPerson();paint();sound('click')
 if(paused)pause()
}
let warning=''
const foot=platform(()=>sim,view,()=>blocked()||watching,{
 init:initSound,release:clearPress,guided:()=>guided,
 error:()=>errorUntil>sim.time?(warning||sim.hint[1]):'',
 action(k){
  press(k)
 }
},sound)
function firstPerson(){
 clearPress();look=false;foot.begin();$('main').dataset.mode='walk'
 id('cameraToggle').textContent='Cameras'
}
function observe(on){
 clearPress();foot.reset();watching=on
 document.body.classList.toggle('watching',on)
 view?.camera(on?'line':'walk')
 $('canvas').style.cursor='grab'
}
id('watchLine').onclick=()=>observe(!watching)
id('fastLine').onclick=()=>{fast=!fast}
id('cameraToggle').onclick=()=>{
 if(blocked()||!sim.runningDesk)return
 if(foot.get()){
  if(watching)observe(false)
  foot.end();cams[0].click();id('cameraToggle').textContent='First person'
 }else firstPerson()
}
const readout=id('readout')
function zoomLCD(on){
 if(on&&(blocked()||!sim.runningDesk||watching))return
 if(on&&foot.get()&&!inReach(foot.get())){foot.leave();return}
 clearPress();foot.reset()
 readout.hidden=!on
 document.querySelector('header').inert=on
 $('.workspace').inert=on
 if(on){paint();id('closeLCD').focus({preventScroll:true})}
 else id('closeLCD').blur()
}
id('plc').onclick=()=>zoomLCD(true)
id('closeLCD').onclick=()=>zoomLCD(false)
readout.onclick=e=>{if(e.target===readout)zoomLCD(false)}
function touch(k){
 if(!sim.power||sim.time<sim.bootUntil)return
 if(k.startsWith('page')){sim.page=Number(k.slice(4));sim.historyPage=0}
 else if(k==='prev'||k==='next'){
  const list=sim.showHistory?sim.history.filter(r=>r.alarm):sim.faults
  sim.historyPage=Math.max(0,Math.min(Math.ceil(list.length/4)-1,sim.historyPage+(k==='prev'?-1:1)))
 }else{
  const msg=touchKey(sim,k)
  sim.lastCommand=k;sim.commandTime=sim.time
  if(!msg){sound('deny');errorUntil=sim.time+3;warning=sim.notice}
 }
 sound('tick');paint()
}
function zones(parent,rows,zoom){
 const signature=JSON.stringify(rows)
 if(signature===parent.dataset.signature)return
 parent.dataset.signature=signature
 parent.replaceChildren()
 function add(x,y,w,h,title,fn){
  const button=document.createElement('button')
  button.setAttribute('aria-label',title)
  button.style.cssText='left:'+x/6.4+'%;top:'+y/4.16+'%;width:'+w/6.4+'%;height:'+h/4.16+'%'
  button.onclick=fn;parent.append(button)
 }
 if(zoom)add(0,0,640,416,'Expand operator terminal',()=>zoomLCD(true))
 for(const {id,x,y,w,h,title} of rows)add(x,y,w,h,title,()=>press('lcd-'+id))
}
let lastScreen=null,lastVersion=-1
function paintLCD(){
 id('plc').hidden=!sim.runningDesk||watching
 if(!sim.runningDesk)return
 const v=terminal(sim)
 if(lastScreen!==v||lastVersion!==v.version){
  lastScreen=v;lastVersion=v.version
  for(const name of ['terminal','closeView'])id(name).setAttribute('aria-label',v.desc)
  id('closeView').getContext('2d').drawImage(v.canvas,0,0)
  const rows=regions(sim)
  zones(id('lcdTargets'),rows,true);zones(id('bigTargets'),rows,false)
 }
 if(readout.hidden)return
 set(id('lcdName'),'PLC  /  TOWER '+(active+1)+'  ·  '+(active?'TURBO DROP':'SPACE SHOT'))
 set(id('lcdFeedback'),sim.noticeUntil>sim.time?sim.notice:guided?sim.hint[1]:sim.hint[0])
 for(const b of id('quick').children){
  const k=b.dataset.cmd
  b.classList.toggle('lit',!reason(sim,k)&&!['stop','fault','mode','vent'].includes(k)||k==='fault'&&sim.faults.length>0)
  set(b,k==='stop'&&sim.stopPressed?'PULL E-STOP':(k==='weigh'||k==='vent')&&!sim.cover[k]?'LIFT '+b.dataset.name:k==='vent'?(sim.ventOpen?'CLOSE VENT':'OPEN VENT'):k==='mode'?(sim.modeKey==='maint'?'KEY → RUN':'KEY → MAINT'):b.dataset.name)
 }
}
const graphicsModes=['auto','high','balanced','fast'],graphicsNames={auto:'Graphics · Auto',high:'Graphics · High',balanced:'Graphics · Balanced',fast:'Graphics · Fast'}
function showGraphics(m){const b=id('graphics');b.textContent=m[0].toUpperCase()+m.slice(1);b.title=graphicsNames[m]+' · click to change';b.setAttribute('aria-label',b.title)}
if(view)showGraphics(view.graphics())
id('graphics').onclick=()=>{
 if(!view)return
 const m=graphicsModes[(graphicsModes.indexOf(view.graphics())+1)%graphicsModes.length]
 view.graphics(m);showGraphics(m);try{localStorage.setItem('dominator-graphics',m)}catch{}
}
id('zoomPanel').onclick=()=>{id('zoomPanel').textContent=document.body.classList.toggle('big')?'Restore':'Enlarge'}
function press(k){
 if(blocked()||!sim.runningDesk)return
 initSound()
 if(k==='zoomLCD'){zoomLCD(true);return}
 if(k.startsWith('lcd-')){touch(k.slice(4));return}
 sound(['bars','power','mode','vent','lights','mdown','mreset'].includes(k)&&!((k==='vent')&&!sim.cover.vent)?'key':(k==='weigh'&&!sim.cover.weigh)?'':'click')
 errorUntil=0;warning=''
 if(k!=='boost')clearPress()
 if(k==='boost'&&sim.ready){held=true;sim.noticeUntil=0;return}
 if(!sim.action(k)){errorUntil=sim.time+3;warning=sim.notice;sound('deny')}
 paint()
}
function bind(el,k){
 if(k==='boost'){
  el.onpointerdown=e=>{if(e.button===0){el.setPointerCapture(e.pointerId);press(k)}}
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=clearPress
  el.oncontextmenu=e=>e.preventDefault()
  el.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)press(k)}
  el.onkeyup=e=>{if(e.key==='Enter')clearPress()}
 }else el.onclick=()=>press(k)
}
for(const [k] of parts)bind(id('hw-'+k),k)
for(const [k,name] of Object.entries({stop:'E-STOP',reset:'RESET STOP',fault:'FAULT RESET',return:'OP DOWN',bars:'RESTRAINTS',weigh:'WEIGH',fill:'FILL',boost:'LAUNCH',vent:'VENT',mode:'MAINT KEY'})){
 const b=document.createElement('button')
 b.dataset.cmd=k;b.dataset.name=b.textContent=name;bind(b,k);id('quick').append(b)
}
id('look').onpointerdown=e=>{id('look').setPointerCapture(e.pointerId);look=true}
id('look').onlostpointercapture=id('look').onpointerup=id('look').onpointercancel=()=>look=false
id('look').oncontextmenu=e=>e.preventDefault()
const cams=[...document.querySelectorAll('.views button')]
cams.forEach(b=>b.onclick=()=>{if(blocked()||!sim.runningDesk)return;look=false;view?.camera(b.dataset.icon);$('main').dataset.mode=b.dataset.icon;cams.forEach(c=>c.setAttribute('aria-pressed',String(b===c)));paint()})
function suspend(){foot.reset();clearPress();if(audio){if(blocked())audio.suspend();else audio.resume()}}
function pause(){
 paused=!paused;overlay.hidden=!paused;updateButton('pause',paused?'play':'pause',paused?'Resume':'Pause');suspend()
}
id('pause').onclick=id('resume').onclick=pause
id('guide').onclick=()=>{help.showModal();suspend()}
id('close').onclick=()=>help.close();help.onclose=suspend
id('sound').onclick=()=>{enabled=!enabled;if(enabled)initSound();if(master)master.gain.value=enabled?.4:0;updateButton('sound',enabled?'speaker':'mute',enabled?'Mute sound':'Enable sound');sound('tick')}
if(!document.fullscreenEnabled)id('full').hidden=true
id('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
document.onfullscreenchange=()=>updateButton('full','full',document.fullscreenElement?'Exit full screen':'Full screen')
window.addEventListener('blur',clearPress)
document.addEventListener('visibilitychange',()=>{foot.reset();clearPress();previous=0})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||help.open||roles.open)return
 const k=e.key.toUpperCase()
 if(e.code==='Space')e.preventDefault()
 if(e.repeat)return
 if(k==='H'&&sim.runningDesk){zoomLCD(readout.hidden);return}
 if(!readout.hidden){
  if(k==='P'){zoomLCD(false);pause();return}
  if(k==='ESCAPE'){zoomLCD(false);return}
  if(/^[1-6]$/.test(k)){touch('page'+(Number(k)-1));return}
  if(!['R','V','F',' ','E','X','O','Z'].includes(k))return
 }
 if(k==='T'&&sim.role==='operator'&&!watching){callMaint();return}
 if(k==='P')pause()
 else if(watching&&['ESCAPE','B'].includes(k))observe(false)
 else if(foot.get()&&sim.runningDesk&&'1234567'.includes(k)&&k.length===1){id('cameraToggle').click();cams[Number(k)-1].click()}
 else if(foot.get())foot.key(e)
 else if('1234567'.includes(k)&&k.length===1)cams[Number(k)-1].click()
 else {
  const action={R:'bars',V:'weigh',F:'fill',' ':'boost',E:'stop',X:'reset',O:'return',Z:'fault'}[k]
  if(action){e.preventDefault();press(action)}
 }
})
window.addEventListener('keyup',e=>{if(e.code==='Space')clearPress()})
function set(el,v){if(el.textContent!==String(v))el.textContent=v}
// The booth phone to the maintenance shop. The platform crew works on its own,
// so there is nothing to tell them: they load, check, re-latch and unload.
function callMaint(){
 if(blocked()||sim.role!=='operator')return
 initSound()
 sim.callMaint();sound('radio');paint()
}
for(const b of document.querySelectorAll('[data-maint]'))b.onclick=callMaint
id('hints').onclick=()=>{guided=!guided;id('hints').textContent=guided?'Hints on':'Hints off';id('hints').setAttribute('aria-pressed',String(guided));paint()}
let radioStamp=''
function paintRadio(){
 const show=sim.role==='operator'&&!watching
 id('radio').hidden=!show
 id('taskRadio').hidden=!show
 if(!show)return
 const mark=sim.radio.length+'|'+(sim.radio[0]?.at??0)
 if(mark!==radioStamp){
  radioStamp=mark
  id('radioLog').replaceChildren(...sim.radio.slice(0,3).map(r=>{
   const li=document.createElement('li');li.className='maint'
   const who=document.createElement('b');who.textContent=r.from
   li.append(who,r.text);return li
  }))
  if(!sim.radio.length){const li=document.createElement('li');li.textContent='No calls';id('radioLog').append(li)}
 }
 const latest=sim.radio[0],line=id('taskRadioLine')
 if(line.dataset.mark!==mark){
  line.dataset.mark=mark;line.replaceChildren();line.className=latest?'maint':''
  if(latest){const who=document.createElement('b');who.textContent='Maint';line.append(who,latest.text)}else line.textContent='Maintenance phone'
 }
 const tech=sim.tech?'Tech '+(sim.tech.stage==='enroute'?'en route':sim.tech.stage):'Call maintenance'
 set(id('taskMaint'),tech)
 set(id('radioMaint'),sim.tech?tech+' · T':'Call maintenance · T')
}
const gauges=[];let gaugeTime=0
function paint(){
 let [title,hint]=sim.hint,err=errorUntil>sim.time
 const line=sim.line
 const staged=Math.min(sim.group,line.staged)
 id('linePanel').hidden=!sim.awaiting&&!watching
 id('fastLine').hidden=!sim.awaiting
 set(id('lineInfo'),line.front>.05?'First guest · '+Math.ceil(line.front)+' m to gate':staged+' of '+sim.group+' at the gate')
 $('#lineRail i').style.width=100*(1-line.front/line.path.total)+'%'
 set(id('watchLine'),watching?'Back to post':'Watch queue')
 set(id('fastLine'),fast?'1× speed':'6× speed')
 id('fastLine').setAttribute('aria-pressed',String(fast))
 id('watchLine').setAttribute('aria-pressed',String(watching))
 id('cameraToggle').hidden=!sim.runningDesk
 set(id('title'),err&&!sim.stop?'Control unavailable':title);set(id('hint'),err&&warning?warning:hint);id('hint').hidden=!guided&&!sim.stop&&!err&&!sim.faults?.length
 $('.dot').style.color=sim.stop||err||sim.faults?.some(f=>f.active)?'#ff6850':sim.phase==='idle'?'var(--green)':'#ffbe55'
 set(id('height'),Math.round(sim.height*3.28084));set(id('speed'),Math.round(Math.abs(sim.v)*2.23694));set(id('force'),sim.g.toFixed(1))
 set(id('cycles'),sim.cycles);set(id('riders'),sim.riders)
 const n=Math.floor(sim.count),crew=sim.crew,p=sim.phase
 paintLCD()
 id('hw-power').title='Control power '+(sim.power?'ON':'OFF')+' · Turn power key'
 set(id('side'),active?'Green tower · Turbo Drop':'Red tower · Space Shot')
 set(id('attendant'),sim.stop?'Crew holding':p==='checking'?'Crew checking restraints':sim.done?'Crew standing by to unload':sim.crewClear?'Crew all clear':p==='boarding'?'Crew boarding a group':['release','open','close','latch'].includes(sim.task)?'Crew working the gate':'Crew standing by')
 id('hw-stop').title=sim.stopPressed?'Release emergency stop':'Emergency stop'
 id('hw-stop').setAttribute('aria-label',id('hw-stop').title)
 paintRadio()
 id('look').hidden=!['operator','booth'].includes($('main').dataset.mode)||sim.height<1
 const d=Math.max(0,Math.min(.1,sim.time-gaugeTime))
 gaugeTime=sim.time
 ;[sim.tank*.75,sim.air*.85].forEach((v,i)=>{
  let g=gauges[i]
  if(g===undefined)g=gauges[i]={reading:v,speed:0}
  for(let j=0;j<8;j++){
   g.speed+=((v-g.reading)*296-27*g.speed)*d/8
   g.reading+=g.speed*d/8
  }
 })
}
let lastDraw=-1,uiTime=-1
function loop(now){
 let dt=previous?Math.min((now-previous)/1000,.35):0;previous=now
 if(!blocked()){
  foot.update(dt)
  const advance=fast&&sim.awaiting&&!sim.gripping&&!sim.pushing?6:1
  states.forEach((s,i)=>s.tick(dt*advance,held&&active===i))
  if(!sim.awaiting){
   fast=false
   if(watching)observe(false)
  }
  if(!sim.ready)held=false
  if(wind){
   const now=audio.currentTime,travelling=Math.abs(sim.v),inside=!!(foot.get()||['operator','booth'].includes($('main').dataset.mode))&&sim.runningDesk
   const rider=$('main').dataset.mode==='rider'&&sim.runningDesk
   const filling=sim.phase==='charging',hiss=filling?.21:.012
   wind.gain.setTargetAtTime(hiss+travelling*(rider?.028:inside?.005:.014),now,.135)
   rumble.gain.setTargetAtTime(.012+travelling*.011+(sim.phase==='lift'?.14:0),now,.15)
   const running=sim.comps?sim.comps.filter(c=>c.run).length:sim.power&&sim.air<.995?2:0
   compressor.gain.setTargetAtTime(running*(inside?.006:.0115),now,.36)
   if(sim.role==='operator'&&sim.faults.some(f=>!f.acked)&&!sim.silenced&&now>nextBeep){nextBeep=now+1.7;sound('alarm')}
   outside.frequency.setTargetAtTime(inside?1900:rider?16000:11000,now,.25)
   crowdBed.gain.setTargetAtTime(inside?.03:.05,now,.5)
   ambience(rider?.4+.6*Math.max(0,1-sim.height/20):1)
  }
  if(now-uiTime>42){paint();uiTime=now}
 }
 if(!blocked()||now-lastDraw>500){view?.draw(states,look,watching?null:foot.get(),{...foot.hardware(),gauges,guided})
  if(watching){
   set(id('walktitle'),(active?'Turbo Drop':'Space Shot')+' queue')
   id('walktip').hidden=false
   set(id('walktip'),'Following the first guest · Drag to orbit')
  }else foot.render()
  lastDraw=now}
 requestAnimationFrame(loop)
}
if(new URLSearchParams(location.search).has('debug'))window.__dom={view,states,get sim(){return sim},set look(v){look=v},foot,draw:()=>view?.draw(states,look,watching?null:foot.get(),{...foot.hardware(),gauges,guided})}
firstPerson();paint();showRoles();requestAnimationFrame(loop)
