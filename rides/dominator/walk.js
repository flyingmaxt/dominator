import {correction} from './boarding.js'
import {checkOrder} from './sim.js'
import {measure,bit,fitGesture} from './inspection.js'
import {gateFraction} from './drag.js'
import {layout,Walker,inReach,homePose,inPen} from './platform.js'
import {inView} from './riders.js'
const id=k=>document.getElementById(k)
const num=i=>String(i+1).padStart(2,'0')
export function platform(getSim,view,blocked,io,sound){
 const canvas=document.querySelector('canvas')
 let pan=null,joy=null,step=0,lastSeat=-1,lastNote=0,note=''
 const body=Object.assign(new Walker(),{zoom:1})
 let active=false,zoom=1,hover='',held='',cursor=null,focused=false
 const get=()=>active?body:null
 const bubble=id('hover')
 function tip(msg){note=msg;lastNote=getSim().time+1.7}
 // Where the job in hand is done: the panel in the safe zone, the load gate or
 // the unload gate.
 function spot(s){
  const a=s.task,z=s.zone
  if(['open','close','waiting','relatch'].includes(a)&&!(a==='relatch'&&s.magnet)||s.phase==='boarding'||a==='cancel'&&s.gate>0)return {...s.post,name:'Load gate'}
  if(['openExit','closeExit','unloading'].includes(a))return {...z.exit,name:'Unload gate',yaw:Math.atan2(-z.m,-.4),pitch:.3}
  if(a==='inspect'&&inPen(body,s.drop))return {...z.inner,name:'Platform',yaw:0,pitch:.3}
  return {...z.stand,name:'Panel',yaw:z.m*Math.PI/2,pitch:.32}
 }
 function leave(){
  if(!active||blocked()||getSim().pull)return
  zoom=1;focused=false
  const s=getSim()
  if(!s.runningDesk){
   const to=spot(s);lastSeat=-1
   body.go(to,{yaw:to.yaw??0,pitch:to.pitch??.3})
   if(!body.path.length&&Math.hypot(body.x-to.x,body.z-to.z)>.1)tip(s.inOperation?'Restricted area · The ride is in operation.':'No way through from here.')
   return
  }
  body.to(-1);tip('Returning to the operator desk.')
 }
 function focus(){
  if(!active||blocked())return
  if(!getSim().runningDesk)return
  if(!inReach(body)){leave();return}
  focused=!focused
  body.to(-1)
  if(focused)body.lookGoal={...homePose,pitch:.565}
  zoom=focused?(canvas.clientWidth/canvas.clientHeight>1.44?.83:.97):1
 }
 id('deskFocus').onclick=focus;id('home').onclick=leave
 function approach(i){
  const w=get()
  if(!w||blocked()||getSim().pull||getSim().task!=='inspect'||getSim().runningDesk)return
  if(getSim().verified[i]){tip('Seat '+num(i)+' already checked.');return}
  zoom=1;focused=false;lastSeat=-1;lastNote=0;w.to(i)
 }
 function next(){
  let s=getSim(),w=get()
  if(!w||blocked()||s.task!=='inspect'||s.runningDesk)return
  const i=checkOrder(s.zone?.side??0,s.zone?.dir??1).find(k=>!s.verified[k])??-1
  if(i>=0)approach(i)
 }
 function beginPart(i,part,point,key){
  const w=get(),s=getSim()
  if(!w||s.runningDesk||blocked()||s.pull||s.task!=='inspect')return false
  if(i<0||!w.canReach(i)){tip('Walk closer to a seat.');return false}
  if(!s.beginPull(i,part,point,key)){
   const fix=correction(s.bankSeats[i])
   if(fix){tip(fix==='lower'?'Lower the harness first.':'Fasten the belt first.');return false}
   tip('Seat '+num(i)+' · '+(part==='bar'?'Harness':'Belt')+' already checked.')
   return false
  }
  w.lookGoal=null
  if(w.goal?.seat!==i)w.goal=null
  w.target=i;lastSeat=i;lastNote=0
  hover='';bubble.hidden=true;zoom=w.zoom
  return true
 }
 function tension(e){
  const pull=getSim().pull
  if(!pull||!pan?.check)return
  const dx=e.clientX-pan.x,dy=e.clientY-pan.y
  const t=pull.fix?fitGesture(pull.fix,dx,dy,pan.stroke):measure(pull.part,dx,dy,canvas.clientHeight)
  getSim().tension(t.amount,t.side)
 }
 function finishPart(){
  const s=getSim(),p=s.pull
  if(!p)return
  const ok=s.endPull()
  if(p.fix){
   if(ok&&p.fix==='lower'&&!body.goal&&body.pitch<.27){
    body.lookGoal={yaw:body.yaw,pitch:.44}
   }
   tip(ok?p.fix==='lower'?'Harness down · Lift the loose buckle to the slot.':'Buckle latched · Now check both parts.':p.fix==='lower'?'Pull the bar all the way down.':'Lift the loose buckle straight up to the slot.')
   return
  }
  if(!ok){tip('Short pull · Try again and pull to the stop.');return}
  if(s.verified[p.i])tip(s.checked===12?'All 12 checked · Back through your gate to the panel · B':'Seat '+num(p.i)+' checked.')
  else tip(p.part==='bar'?'Harness checked · Tug the yellow belt.':'Belt checked · Pull the harness up.')
 }
 function hold(el,fn){
  el.onpointerdown=e=>{if(e.button!==0)return;e.stopPropagation();el.setPointerCapture(e.pointerId);fn()}
  el.oncontextmenu=e=>e.preventDefault()
 }
 const pins=layout.map(p=>{
  const el=document.createElement('button');el.className='pin';el.textContent=num(p.seat)
  el.setAttribute('aria-label','Inspect seat '+num(p.seat));id('pins').append(el)
  el.onclick=()=>approach(p.seat)
  return el
 })
 id('mapdots').innerHTML=layout.map(p=>'<circle cx="'+p.x*1.23+'" cy="'+p.z*1.23+'" r=".313" stroke="#101820" stroke-width=".08" fill="#ffbe49"/>').join('')
 const dots=[...id('mapdots').children]
 dots.forEach((el,i)=>el.onclick=()=>approach(i))
 id('toDesk').onclick=id('back').onclick=leave;id('nextSeat').onclick=next
 function pick(e){
  const s=getSim()
  if(!get()||blocked()||body.path.length||s.pull)return null
  return view?.pick(e.clientX,e.clientY,!s.runningDesk,s.task==='inspect')
 }
 const swingGuide=id('swingGuide')
 function showArc(arc){
  if(!arc){swingGuide.hidden=true;return}
  swingGuide.hidden=false
  const s=getSim(),end=arc[s.count||s.gate===1&&!s.gripping?0:arc.length-1]
  swingGuide.querySelector('polyline').setAttribute('points',arc.map(p=>p.x+','+p.y).join(' '))
  swingGuide.querySelector('circle').setAttribute('cx',end.x)
  swingGuide.querySelector('circle').setAttribute('cy',end.y)
 }
 function mouseover(e){
  const h=pick(e)
  hover=h?.key||''
  bubble.hidden=!h
  const swing=h?.key==='swing'&&getSim().canGrab
  showArc(swing?view.gateArc():null)
  canvas.style.cursor=swing?'grab':h?'pointer':pan?'grabbing':'grab'
  if(!h)return
  const b=canvas.getBoundingClientRect(),s=getSim()
  const name=h.label
  if(h.key.startsWith('lcd-')&&nearby(h.key)){bubble.hidden=true;return}
  if(h.i!=null){
   const checked=s.checks[h.i]&bit[h.key],fix=correction(s.bankSeats[h.i])
   canvas.style.cursor=checked?'default':body.canReach(h.i)?'grab':'pointer'
   bubble.textContent='Seat '+num(h.i)+' · '+(!body.canReach(h.i)?'Approach':fix==='lower'?'Lower harness ↓':fix?'Lift buckle ↑':checked?'Already checked':h.key==='bar'?'Pull harness ↑':'Tug belt ↓')
  }else bubble.textContent=nearby(h.key)?h.key==='swing'&&!swing?s.magnet?'Load gate locked':'Boarding in progress':name:'Walk closer · B'
  // Keep the grip and buckle socket clear while hovering near a seat.
  const gap=h.i!=null?40:13
  bubble.style.left=Math.min(b.width-bubble.offsetWidth-8,Math.max(8,e.clientX-b.left+gap))+'px'
  bubble.style.top=Math.max(7,e.clientY-b.top-39)+'px'
 }
 // Close enough to work a control: the panel from inside the safe zone, each
 // gate from beside it.
 const nearby=(key='')=>{
  const s=getSim()
  if(s.runningDesk)return inReach(body)
  return key==='swing'?s.near:key==='exitSwing'?s.atExit:['magnet','exitMagnet','signal'].includes(key)?s.inPen:s.near||s.inPen||s.atExit
 }
 function operate(k){
  const s=getSim()
  if(s.runningDesk){io.action(k);return}
  if(!s.action(k)){sound('deny');tip(k==='swing'?s.hint[1]:s.panelIssue(k)||s.hint[1]);return}
  lastNote=0
 }
 // Guest problems: talk, take a guest off (RELEASE signal), or STOP the cycle.
 function guest(k){
  const s=getSim()
  if(s.runningDesk)return
  if(!s.action(k)){sound('deny');const q=s.guestPrompt;tip(q?q.tip:k==='stopSignal'?'STOP is for a cycle in progress.':'No guest problem within reach.');return}
  sound('click');lastNote=0
 }
 // Dorney hand signals: a closed fist to lock, a thumbs up while holding ENABLE.
 // The booth only sees them from the front of the platform.
 function signalBooth(k='hand'){
  const s=getSim()
  if(s.runningDesk)return
  if(!s.action(k)){sound('deny');tip(!inView(body,s.drop)?'Signal from your stand in the safe zone, where the booth can see you · B':k==='fist'?'No lock signal needed. The fist is only for relocking after a RELEASE or STOP.':'Thumbs up only once every seat is checked and you hold ENABLE.');return}
  sound('click');lastNote=0
 }
 id('talk').onclick=()=>guest('talk')
 id('remove').onclick=()=>guest('remove')
 id('stopSig').onclick=()=>guest('stopSignal')
 id('hand').onclick=()=>signalBooth()
 id('fist').onclick=()=>signalBooth('fist')
 id('magnet').onclick=()=>operate('magnet')
 id('exitMagnet').onclick=()=>operate('exitMagnet')
 // ENABLE is a maintained button: it counts only while held.
 hold(id('signal'),()=>operate('signal'))
 id('signal').onlostpointercapture=id('signal').onpointercancel=id('signal').onpointerup=()=>getSim().action('signalUp')
 hold(id('swing'),()=>operate('swing'))
 id('swing').onlostpointercapture=id('swing').onpointercancel=id('swing').onpointerup=()=>{getSim().pushing=false;getSim().exitPushing=false}
 function release(){
  if(pan?.check)getSim().endPull(true)
  if(held==='signal'&&!getSim().runningDesk)getSim().action('signalUp')
  getSim().pushing=false;getSim().exitPushing=false;getSim().gripping=false
  showArc(null)
  if(held==='boost')io.release()
  pan=null;held=''
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!get()||blocked()||e.button!==0||pan||getSim().pull)return
  io.init()
  const hit=pick(e)
  canvas.setPointerCapture(e.pointerId)
  pan={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false,key:hit?.key}
  if(hit?.i!=null){
   pan.key=null;pan.seat=hit.i
   pan.check=body.canReach(hit.i)&&beginPart(hit.i,hit.key,hit.point)
   if(pan.check){
    canvas.style.cursor='grabbing'
    const fix=getSim().pull.fix
    if(fix)pan.stroke=view.travel(hit.i,fix,hit.point)
   }else if(body.canReach(hit.i))pan.seat=null
   return
  }
  if(!hit||!nearby(hit.key))return
  held=hit.key
  if(held==='boost'||held==='signal')operate(held)
  if(held==='exitSwing')operate('swing')
  if(held==='swing'&&getSim().grab()){
   pan.arc=view.gateArc();pan.start=getSim().gate
   showArc(pan.arc);bubble.hidden=true;cursor=null;canvas.style.cursor='grabbing'
   body.lookGoal=null;body.goal=null;body.cancel()
   lastNote=0;zoom=body.zoom
  }
 })
 canvas.addEventListener('pointermove',e=>{
  if(!get()||blocked())return
  cursor=e
  if(!pan){mouseover(e);return}
  if(e.pointerId!==pan.id||body.holding)return
  if(pan.check){tension(e);return}
  let x=e.clientX-pan.x,y=e.clientY-pan.y
  if(pan.arc){
   pan.drag=true
   getSim().moveGate(gateFraction(pan.arc,pan.start,x,y))
   return
  }
  if(!pan.drag&&Math.hypot(x,y)<7)return
  if(held==='boost')io.release()
  if(held==='signal'&&!getSim().runningDesk)getSim().action('signalUp')
  getSim().pushing=false;getSim().exitPushing=false;held=hover='';bubble.hidden=true;pan.drag=true
  body.turn(x*.0053*body.zoom,y*.0045*body.zoom)
  focused=false;pan.x=e.clientX;pan.y=e.clientY
 })
 canvas.addEventListener('pointerup',e=>{
  if(!pan||pan.id!==e.pointerId)return
  if(pan.check){
   tension(e);finishPart();cursor=e
  }else if(pan.seat!=null&&!pan.drag&&!body.canReach(pan.seat)){
   approach(pan.seat)
  }else if(pan.arc){
   getSim().moveGate(gateFraction(pan.arc,pan.start,e.clientX-pan.x,e.clientY-pan.y))
   cursor=e
  }else if(!pan.drag&&pan.key&&pick(e)?.key===pan.key){
   if(!nearby(pan.key))leave()
   else if(held&&!['boost','signal','exitSwing'].includes(held))operate(held)
  }
  release()
  if(e.pointerType==='touch'){cursor=null;hover='';bubble.hidden=true}
 })
 canvas.addEventListener('pointercancel',release)
 canvas.addEventListener('pointerleave',()=>{if(!pan)showArc(null);cursor=null;hover='';bubble.hidden=true})
 canvas.addEventListener('lostpointercapture',release)
 canvas.addEventListener('wheel',e=>{
  if(!active||blocked())return
  e.preventDefault();if(pan?.arc||getSim().pull)return;zoom=Math.min(1.14,Math.max(.5,zoom*Math.exp(e.deltaY*.0012)))
 },{passive:false})
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()})
 const stick=id('stick')
 function drag(e){
  if(!get()||e.pointerId!==joy)return
  const a=stick.getBoundingClientRect(),x=e.clientX-a.x-a.width/2,y=e.clientY-a.y-a.height/2
  const h=Math.max(a.width*.32,Math.hypot(x,y))
  get().stickX=x/h;get().stickY=-y/h
  stick.firstElementChild.style.transform='translate('+x/h*32+'px,'+y/h*32+'px)'
 }
 stick.onpointerdown=e=>{joy=e.pointerId;stick.setPointerCapture(joy);drag(e)}
 stick.onpointermove=drag
 stick.onlostpointercapture=()=>{joy=null;if(get())get().stickX=get().stickY=0;stick.firstElementChild.style.transform=''}
 function reset(){
  if(!get())return
  get().keys.clear();get().stickX=get().stickY=0;get().cancel();getSim().endPull(true);release();cursor=null;hover="";bubble.hidden=true
 }
 window.addEventListener('blur',reset)
 window.addEventListener('keyup',e=>{if(!get())return;get().keys.delete(e.code);if(getSim().pull?.key===e.code)finishPart();if(e.code==='KeyG'){getSim().pushing=false;getSim().exitPushing=false};if(e.code==='KeyC'&&!getSim().runningDesk)getSim().action('signalUp')})
 function key(e){
  const w=get();if(!w||blocked()||pan?.arc||getSim().pull)return
  if(['KeyW','KeyS','KeyD','KeyA','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft'].includes(e.code))w.keys.add(e.code)
  if(e.code==='KeyQ')focus()
  const s=getSim()
  if(s.runningDesk){
   const k={KeyM:'program',KeyR:'bars',KeyV:'weigh',KeyF:'fill',KeyX:'reset',Space:'boost',KeyE:'stop',KeyO:'return',KeyZ:'fault',KeyL:'lights',KeyJ:'mdown',KeyU:'vent'}[e.code]
   if(k){if(inReach(w))io.action(k);else tip('Approach the console or press B.')}
  }else{
   const k={KeyM:'magnet',KeyU:'exitMagnet',KeyG:'swing',KeyC:'signal'}[e.code]
   if(k&&!e.repeat)operate(k)
   const g={KeyI:'talk',KeyR:'remove',KeyX:'stopSignal'}[e.code]
   if(g)guest(g)
   if(e.code==='KeyH')signalBooth()
   if(e.code==='KeyJ')signalBooth('fist')
   if(e.code==='KeyF'||e.code==='KeyT')beginPart(w.target,e.code==='KeyF'?'bar':'belt',null,e.code)
   if(e.code==='KeyN')next()
  }
  if(e.code==='KeyB')leave()
  e.preventDefault()
 }
 function update(dt){
  const w=get(),s=getSim()
  if(!w)return
  if(blocked()){reset();return}
  if(s.pull){
   if([...w.keys].some(k=>k!=='ShiftLeft')||w.stickX||w.stickY){s.endPull(true);release()}
   else return
  }
  if(pan?.arc)return
  if(w.barred!=null&&s.time-w.barred<2&&s.time>=lastNote)tip('Restricted area · The ride is in operation. Stay in the safe zone.')
  let time=dt
  while(time>0){
   let d=Math.min(time,1/90)
   w.update(d,s)
   time-=d
  }
  body.zoom+=(zoom-body.zoom)*(1-Math.exp(-dt*13))
  if(!nearby()&&held){release()}
  if(w.z<5.6&&focused){focused=false;zoom=1}
  if(cursor&&!pan)mouseover(cursor)
  if(w.steps-step>.63||step>w.steps){step=w.steps;sound('step')}
 }
 function render(){
  const s=getSim(),w=get();if(!w)return
  const inside=s.runningDesk,err=io.error()
  document.body.classList.toggle('inside',inside)
  id("pullState").hidden=inside||s.task!=="inspect"
  if(inside){
   const [title,hint]=s.hint
   id('walktitle').textContent=err?'Control unavailable':title
   id('walktip').textContent=err||s.time<lastNote&&note||(!inReach(w)?'Walk to the desk or press B.':io.guided()?hint:'')
   id('walktip').hidden=!id('walktip').textContent
   id('home').hidden=inReach(w)&&!focused&&Math.abs(Math.atan2(Math.sin(w.yaw+.185),Math.cos(w.yaw+.185)))<.3&&Math.abs(w.pitch-homePose.pitch)<.25
   id('deskFocus').hidden=!inReach(w)
   id('deskFocus').textContent=focused?'Zoom out · Q':'Lean in · Q'
   return
  }
  id('walktip').hidden=false
  const a=s.task,ok=a==='inspect',complete=s.checked===12
  id('walktitle').textContent=s.gripping?'Gate in hand · '+Math.round(s.gate*100)+'% open':s.hint[0]
  const remembered=lastSeat>=0&&w.canReach(lastSeat)&&!w.path.length&&s.checks[lastSeat]&&s.time<lastNote
  const pull=s.pull,aim=pull?.i??(remembered?lastSeat:w.target),mask=s.checks[aim]||0
  id('pullState').hidden=!ok||aim<0
  if(ok){
   id('walktitle').textContent=(aim>=0?'Seat '+num(aim)+'  ·  ':'')+s.checked+' / 12 checked'
   const fix=correction(s.bankSeats[aim])
   id('hCheck').textContent=fix==='lower'?'↓ Lower':fix?'Harness down':(mask&1?'✓ ':'↑ ')+'Harness'
   id('bCheck').textContent=fix==='lower'?'Loose belt':fix?'↑ Buckle':(mask&2?'✓ ':'↓ ')+'Belt'
   for(const [k,el] of [['bar',id('hCheck')],['belt',id('bCheck')]]){
    el.className=mask&bit[k]?'proved':pull?.part===k?'pulling':''
    el.style.setProperty('--travel',(pull?.part===k?100*pull.amount:0)+'%')
   }
  }
  id('walktip').textContent=pull?pull.taut?'At the stop · Release to confirm.':pull.part==='bar'?'Pull the harness upward.':'Tug the webbing down or to the side.':s.gripping?'Drag along the arc. Let go to leave the gate in place.':w.path.length?'Walking · Use movement keys to take over.':s.time<lastNote?note:ok?aim<0?'Approach a seat or select Next seat.':mask===1?'Grab the yellow belt and tug down.':mask===2?'Grab the harness and pull up.':'Pull up on the harness and tug down on the yellow belt.':s.hint[1]
  const need=ok&&aim>=0?correction(s.bankSeats[aim]):''
  if(need&&!w.path.length&&(pull||s.time>=lastNote)){
   id('walktip').textContent=pull?.taut?'Release to latch.':need==='lower'?'Grab the raised harness and pull it down over the seat.':pull&&Math.abs(pull.side)>.28?'Center the buckle under the slot.':'Drag the hanging yellow belt up to the metal slot.'
  }
  const pen=s.inPen
  for(const key of ['magnet','exitMagnet','signal']){
   id(key).hidden=!pen
   if(pen)id(key).classList.toggle('inhibited',!!s.panelIssue(key))
  }
  id('magnet').textContent=s.magnet?'Unlock LOAD GATE · M':'Lock LOAD GATE · M'
  id('exitMagnet').textContent=s.exitMagnet?'Unlock UNLOAD GATE · U':'Lock UNLOAD GATE · U'
  const exitSwing=['openExit','closeExit'].includes(a)&&s.atExit
  id('swing').hidden=!(['open','close'].includes(a)&&s.near||exitSwing)
  id('swing').style.setProperty('--part',100*(exitSwing?a==='openExit'?s.exitGate:1-s.exitGate:a==='open'?s.entrance:1-s.entrance)+'%')
  id('swing').textContent=(a==='open'||a==='openExit'?'Hold G to open':'Hold G to close')+(exitSwing?' unload gate':'')
  id('signal').textContent=s.clearHeld?'Holding ENABLE · C':'Hold ENABLE · C'
  const q=s.guestPrompt
  id('talk').hidden=!q?.keys.includes('talk');id('remove').hidden=!q?.keys.includes('remove')
  const measuring=s.encounter?.kind==='height'&&q?.seat===-1
  id('talk').textContent=measuring?'Rides · I':'Talk to guest · I'
  id('remove').textContent=measuring?'Too short · R':'Guest off · RELEASE · R'
  id('stopSig').hidden=!['weighing','weighed','charging','armed','delay','lift'].includes(s.phase)
  // Both signals are offered whenever a loaded car sits at the station: the
  // attendant decides which one the moment calls for.
  const loaded=s.count>0&&s.phase==='idle'&&!s.done&&s.height<.3
  id('hand').hidden=!(loaded&&s.bar===1&&s.playerHand!=='clear')
  id('fist').hidden=!(loaded&&s.bar<1&&!s.playerHand&&!s.gate)
  id('hand').textContent='Thumbs up · ALL CLEAR · H'
  id('fist').textContent='Closed fist · LOCK · J'
  if(q&&!pull){id('walktitle').textContent=q.title;id('walktip').textContent=q.tip}
  else if(s.guestNote&&s.time<(s.guestNoteUntil||0)){id('walktip').textContent='Deal with the guest first.'}
  id('gateMark').setAttribute('transform','translate('+s.post.x+' '+s.post.z+')')
  id('nextSeat').hidden=complete||!ok
  id('actions').style.pointerEvents=pull?'none':''
  const to=spot(s)
  id('toDesk').textContent=to.name+' · B'
  id('toDesk').hidden=Math.hypot(w.x-to.x,w.z-to.z)<.3||w.path.length>0
  id('actions').hidden=[...id('actions').children].every(el=>el.hidden)
  id('me').setAttribute('transform','translate('+w.x+' '+w.z+') rotate('+w.yaw*180/Math.PI+')')
  pins.forEach((el,i)=>{
   const p=layout[i],p2=view?.project(p)
   const front=p.side===0?w.z>p.z:p.side===1?w.x>p.x:p.side===2?w.z<p.z:w.x<p.x
   const visible=ok&&!pull&&!(w.canReach(i)&&s.bankSeats[i].belt<1)&&front&&p2&&p2.x>12&&p2.y>26&&p2.x<canvas.clientWidth-12&&p2.y<canvas.clientHeight-16
   el.hidden=!visible
   if(visible){
    el.style.transform='translate('+(p2.x-16)+'px,'+(p2.y-16)+'px)'
    el.className='pin'+(s.verified[i]?' ok':s.checks[i]?' partial':w.target===i?' aim':'')
    el.textContent=s.verified[i]?'✓':num(i)
   }
   dots[i].setAttribute('fill',s.verified[i]?'#65ecab':s.checks[i]?'#70cdff':w.target===i?'#fff':'#ffb94c')
  })
 }
 return {key,update,render,reset,leave,get,spawn(){
  const s=getSim();Object.assign(body,new Walker(),{zoom:1},s.runningDesk?{}:{x:s.zone.stand.x,z:s.zone.stand.z,yaw:0,pitch:.2,drop:s.drop});s.body=body;lastNote=0;lastSeat=-1;step=0;cursor=null
 },hardware:()=>({hover,held}),begin(){
  active=true;step=body.steps;lastNote=0;zoom=1;focused=false
  document.body.classList.add('walk','inside');view?.camera('walk')
 },end(){
  if(getSim().walker)return false
  reset();active=false;canvas.style.cursor='';document.body.classList.remove('walk','inside');return true
 }}
}
