// Guest behaviour on the platform: riders who don't fit, loose articles, guests who
// argue or change their mind, a phone produced after the all-clear, and sickness at
// unload. DOM-free so the Node tests can drive it.
//
// The booth operator never hears the platform. They see the attendant's hand
// signals through the glass and the PLC's seat switches. The attendant hears the
// guests. s.feed keeps both, flagged so each role is shown only what it would perceive.
import {noteConduct} from './conduct.js'
import {smooth} from './sim.js'
import {raise} from './faults.js'
import {crewZone,inPen} from './platform.js'

const dt=1/240
const pick=(list,r=Math.random)=>list[Math.floor(r()*list.length)]
const two=n=>String(n+1).padStart(2,'0')
export const ITEMS=['phone','sunglasses','hat','water bottle','keys','drawstring bag','vape','flip-flops']
const NOUN={phone:'phone',sunglasses:'sunglasses',hat:'hat','water bottle':'water bottle',keys:'keys','drawstring bag':'bag',vape:'vape','flip-flops':'flip-flops'}

// Per-load chances at the Normal setting. Frequent multiplies them.
export const RATES={fit:.05,item:.24,scared:.035,late:.07,sick:.06}
export const ISSUE_RATES={off:0,normal:1,frequent:2.6}

const lines={
 fitTry:['It won\'t go down any further.','Is it supposed to be this tight?','Hang on, it\'s not clicking.'],
 fitCrew:['Let me try it for you. Breathe out for me.','Okay, I\'m going to push on this. Let me know if it hurts.'],
 fitClick:['There we go, it clicked.','Got it. You\'re good.'],
 fitNo:['I\'m sorry, it won\'t reach the last click. For your safety I can\'t let you ride.','It has to lock all the way, and it isn\'t. I\'m sorry, I have to ask you to step off.'],
 fitGuest:['Seriously? In front of everyone?','Fine. Whatever.','Can I try a different seat?','This is so embarrassing.'],
 itemCrew:i=>['I need the '+NOUN[i]+' in the bin, please.','Nothing loose on this one. The '+NOUN[i]+' has to go in the bin.','Can I take that '+NOUN[i]+'? I\'ll put it in the bin for you.'],
 itemOk:['Oh, sorry.','Yeah, sure.','My bad.','Here.'],
 refuse:i=>['It\'s fine, I\'ll hold onto it.','I\'m not leaving my '+NOUN[i]+' in a bin.','Everybody else rides with them. Come on.','I paid for this, I\'m keeping it.'],
 crewFirm:['If it doesn\'t go in the bin, you can\'t ride. Your choice.','It\'s park policy. It goes in the bin or you step off.'],
 giveIn:['Ugh. Fine.','Whatever. Take it.','Here. Happy?'],
 refuseOut:['Forget it, I\'m getting off. This is ridiculous.','I want my money back.','Unbelievable. Let me out.'],
 scared:['Wait, I can\'t do this. Can I get off?','I changed my mind. Please let me off.','I don\'t feel good about this. I want out.'],
 scaredCrew:['No problem at all. We\'ll get you off.','That\'s totally fine. Hang on one second.'],
 late:{phone:['Hold on, I want to film this.','Let me get a picture from the top.'],belt:['This strap is uncomfortable.'],hat:['Hang on, my hat.']},
 stopCrew:['Hey! Put that away!','Hands off the belt!','Stop! Don\'t move!'],
 lateFix:['That goes in the bin. You can\'t have it up there.','Leave the belt buckled. I\'ll fix it.'],
 sick:['I don\'t feel so good.','Give me a second, I\'m dizzy.'],
 sickCrew:['Take your time. Sit on the bench for a minute.','You\'re okay. Let\'s get you some water.'],
 rude:['Can you hurry up? We\'ve been in line forever.','Why is this taking so long?','Is this thing even safe?','Can we sit together? Move him over.','Come on, just send it already!','Do you actually know what you\'re doing?','How long is this ride?','I\'m going to throw up, I swear.']
}

export function initRiders(s){
 Object.assign(s,{issueRate:s.issueRate??0,issues:[],walkoffs:[],feed:[],crewSignal:'',crewHoldPose:null,crewHold:0,handSignal:'',shownAt:null,playerHand:'',
  binItems:[],riderStats:{removed:0,items:0,stops:0,missedStops:0,platformStops:0,dispatchedAgainstStop:0}})
}
// heard: only the platform hears it. Otherwise anyone watching the platform can see it.
export function feed(s,text,{who='',heard=false,seat=-1}={}){
 s.feed.unshift({at:s.time,text,who,heard,seat})
 s.feed.length=Math.min(s.feed.length,40)
 s.event?.('feed')
}
const rankOf=(s,issue)=>s.passengers.indexOf(issue.p)
export const issueAt=(s,seat,kinds)=>s.issues.find(i=>i.seat===seat&&i.stage!=='done'&&(!kinds||kinds.includes(i.kind)))
export const holding=s=>s.issues.find(i=>i.stage!=='done'&&i.blocks)

// Decide this load's behaviour once seats are allocated. Mutates the seat bank so a
// rider who doesn't fit stops the harness short of its final detent.
export function planIssues(s,random=Math.random){
 s.issues=[]
 const rate=s.issueRate??1
 if(!rate&&!s.forceIssue||!s.passengers?.length||s.tutorial&&s.passengers[0]?.id===0)return s.issues
 const ranks=s.passengers.map((_,i)=>i).filter(i=>!s.passengers[i].assistance)
 const take=()=>ranks.length?ranks.splice(Math.floor(random()*ranks.length),1)[0]:-1
 const add=(kind,extra={})=>{
  const rank=take();if(rank<0)return null
  const p=s.passengers[rank],seat=s.places?s.places[rank]:rank
  const issue={kind,p,seat,stage:'pending',at:0,...extra}
  s.issues.push(issue);return issue
 }
 const force=s.forceIssue
 if(random()<RATES.fit*rate||force==='fit'){
  const issue=add('fit',{marginal:random()<.35})
  if(issue){
   issue.p.kg=Math.max(issue.p.kg,138+Math.round(random()*34));issue.p.oversize=true
   const b=s.bankSeats[issue.seat];b.fitStop=issue.marginal?.93:.8+random()*.06;b.miss=''
   s.riderKg[rankOf(s,issue)]=issue.p.kg
  }
 }
 if(random()<RATES.item*rate||force==='item'){
  const issue=add('item',{item:pick(ITEMS,random),refuse:random()<.25,leaves:random()<.35})
  if(issue){
   issue.p.item=issue.item
   if(issue.p.cooperation!=null)issue.refuse=issue.p.cooperation<.25
  }
 }
 if(random()<RATES.scared*rate||force==='scared')add('scared',{early:random()<.4,after:1.5+random()*4})
 if(random()<RATES.late*rate||force==='late'){
  const what=pick(['phone','phone','belt','hat'],random)
  const issue=add('late',{what,after:.6+random()*7,notice:.5+random()*.9})
  if(issue&&what!=='belt')issue.p.item=what==='phone'?'pocket phone':'hat'
 }
 if(random()<RATES.sick*rate||force==='sick')add('sick',{extra:7+random()*7})
 if(random()<.12*rate||force==='rude')add('rude',{line:pick(lines.rude,random),after:random()*6})
 return s.issues
}

// Take a rider out of the load. The seat empties and the rider walks out the exit.
export function removeRider(s,issue){
 const rank=rankOf(s,issue)
 if(rank<0)return false
 s.places??=s.passengers.map((_,i)=>i)
 const seat=s.places?s.places[rank]:issue.seat
 s.passengers.splice(rank,1);s.riderKg.splice(rank,1)
 if(s.places){s.places.splice(rank,1);s.ranks=Array.from({length:12},(_,i)=>s.places.indexOf(i))}
 s.group--;s.count=Math.max(0,s.count-1)
 s.bankSeats[seat]={bar:s.bankSeats[seat].bar,belt:0,reach:0,thread:0,waiting:false,empty:true}
 s.walkoffs.push({p:issue.p,seat,start:s.time,kg:issue.p.kg})
 s.riderStats.removed++
 for(const other of s.issues)if(other.p===issue.p)other.stage='done'
 return true
}

// Dorney hand signals from the load attendant to the booth. There is no radio:
// the operator acts on what they see through the glass.
//  lock     a closed fist: lock the restraints
//  clear    thumbs up: all clear (while holding ENABLE at the attendant panel)
//  release  a fist opening and closing: release the restraints
//  stop     both arms crossed overhead: stop the cycle
// Signals are given from the attendant's stand in the safe zone, outside the
// restricted area and in the booth's view.
const gesture={lock:'closed fist: LOCK RESTRAINTS',clear:'thumbs up: ALL CLEAR',release:'fist opening and closing: RELEASE RESTRAINTS',stop:'both arms crossed overhead: STOP'}
export const signalText=kind=>gesture[kind]
function signal(s,kind,seat,text){
 s.crewSignal=kind;s.signalSeat=seat;s.signalAt=s.time
 if(kind==='release'||kind==='stop')s.relock=true
 feed(s,text,{seat})
}
// Where the attendant signals the booth from: their stand in the safe zone,
// beside the load gate, in the booth's view and outside the restricted area.
export function viewSpot(s){const {x,z}=crewZone(s.drop).stand;return {x,z}}
// Signals count only from the safe zone. The car blocks the booth's view of
// the back of the platform, and nobody signals from inside the restricted area.
export function inView(p,drop){return inPen(p,drop)}
// True once the booth has seen this signal for at least `after` seconds.
export function seen(s,kind,after=0){return s.handSignal===kind&&s.shownAt!=null&&s.time-s.shownAt>=after}
// The signal the attendant is giving, or about to give.
export function wantedSignal(s,ai){
 if(s.crewSignal)return s.crewSignal
 if(!ai)return s.playerHand
 if(s.stop||!s.run||s.done)return ''
 // The closed fist is only needed after an issue (a RELEASE or STOP): on a
 // normal load the booth locks once the load gate shows locked.
 if(s.phase==='idle'&&s.task==='lower'&&s.relock)return 'lock'
 // The thumbs-up holds until the car leaves the station.
 if(s.crewClear&&['idle','weighing','weighed','charging','fillhold','armed','delay'].includes(s.phase)&&s.height<.3)return 'clear'
 return ''
}
// Called each step: track which signal is up and when the booth first saw it.
export function updateSignals(s,ai,crewAt){
 if(!ai&&s.playerHand==='lock'&&(s.bar||s.task!=='lower'))s.playerHand=''
 if(!ai&&s.playerHand==='clear'&&(!s.crewClear||s.done||s.height>.3||!['idle','weighing','weighed','charging','fillhold','armed','delay'].includes(s.phase)))s.playerHand=''
 const want=wantedSignal(s,ai)
 if(want!==s.handSignal){s.handSignal=want;s.shownAt=null;s.confirmedAt=null;s.repeated=0}
 if(want&&s.shownAt!=null&&s.confirmedAt==null){
  const age=s.time-s.shownAt
  if(s.role!=='operator'&&age>.7){s.confirmedAt=s.shownAt;s.nodAt=s.time}
  else if(age>5*(s.repeated+1)&&s.repeated<2){s.repeated++;s.repeats=(s.repeats||0)+1;feed(s,'Attendant repeats '+want.toUpperCase()+'.')}
 }
 if(!want||s.shownAt!=null||!inView(crewAt,s.drop))return
 s.shownAt=s.time
 const seat=['release','stop'].includes(want)&&s.signalSeat>=0?' · Seat '+two(s.signalSeat):''
 feed(s,(ai?'Attendant · ':'You signal the booth · ')+gesture[want]+seat,{seat:s.signalSeat??-1})
}

// Called from the crew's restraint check when the attendant reaches a seat.
// Returns seconds to hold the check at this seat, or -1 to stop checking.
export function atSeat(s,seat,pose){
 const issue=s.issues.find(i=>i.seat===seat&&i.stage==='pending'&&['fit','item','scared'].includes(i.kind)||i.seat===seat&&i.stage==='recheck')
 if(!issue)return 0
 const b=s.bankSeats[seat]
 if(issue.kind==='fit'){
  feed(s,pick(lines.fitCrew),{who:'Attendant',heard:true,seat})
  if(issue.marginal){
   b.bar=1;b.fitStop=1;issue.stage='done';s.event?.('ratchet')
   feed(s,pick(lines.fitClick),{who:'Attendant',heard:true,seat})
   return 2.6
  }
  issue.stage='remove';issue.blocks=true
  feed(s,pick(lines.fitNo),{who:'Attendant',heard:true,seat});feed(s,pick(lines.fitGuest),{who:'Seat '+two(seat),heard:true,seat})
  stopCheck(s,pose,'release',seat,'Attendant leaves seat '+two(seat)+' to signal RELEASE from the safe zone')
  return -1
 }
 if(issue.kind==='item'){
  feed(s,pick(lines.itemCrew(issue.item)),{who:'Attendant',heard:true,seat})
  if(!issue.refuse){
   issue.stage='done';delete issue.p.item;s.binItems.push(issue.item);s.riderStats.items++
   feed(s,pick(lines.itemOk),{who:'Seat '+two(seat),heard:true,seat})
   return 3.4
  }
  feed(s,pick(lines.refuse(issue.item)),{who:'Seat '+two(seat),heard:true,seat})
  feed(s,pick(lines.crewFirm),{who:'Attendant',heard:true,seat})
  if(!issue.leaves){
   issue.stage='done';delete issue.p.item;s.binItems.push(issue.item);s.riderStats.items++
   feed(s,pick(lines.giveIn),{who:'Seat '+two(seat),heard:true,seat})
   return 8.5
  }
  issue.stage='remove';issue.blocks=true
  feed(s,pick(lines.refuseOut),{who:'Seat '+two(seat),heard:true,seat})
  stopCheck(s,pose,'release',seat,'Attendant leaves seat '+two(seat)+' to signal RELEASE from the safe zone')
  return -1
 }
 if(issue.kind==='scared'){
  feed(s,pick(lines.scared),{who:'Seat '+two(seat),heard:true,seat})
  feed(s,pick(lines.scaredCrew),{who:'Attendant',heard:true,seat})
  issue.stage='remove';issue.blocks=true
  stopCheck(s,pose,'release',seat,'Attendant leaves seat '+two(seat)+' to signal RELEASE from the safe zone')
  return -1
 }
 if(issue.stage==='recheck'){
  // After a cancelled cycle: take the item or rebuckle the belt, then carry on.
  feed(s,pick(lines.lateFix),{who:'Attendant',heard:true,seat})
  if(issue.what==='belt')b.belt=1
  else{delete issue.p.item;s.binItems.push(issue.what);s.riderStats.items++}
  issue.stage='done';issue.out=false
  return 3
 }
 return 0
}
function stopCheck(s,pose,kind,seat,text){
 s.crewHoldPose={...pose,reach:.25,barPull:0,beltPull:0,wave:0}
 signal(s,kind,seat,text)
}

// Per-step behaviour. Called after the plant update.
export function updateRiders(s,old){
 const p=s.phase
 // Riders who leave walk the exit path for about 12 s, then are gone.
 s.walkoffs=s.walkoffs.filter(w=>s.time-w.start<14)
 for(const issue of s.issues){
  if(issue.stage==='done')continue
  const rank=rankOf(s,issue)
  if(rank<0){issue.stage='done';continue}
  const seated=rank<s.count
  if(issue.kind==='rude'&&seated&&!issue.said&&s.time-s.arrival>issue.after+3){
   issue.said=true;issue.stage='done';feed(s,issue.line,{who:'Seat '+two(issue.seat),heard:true,seat:issue.seat})
  }
  if(issue.kind==='fit'&&issue.stage==='pending'&&seated&&!issue.tried&&!s.settling){
   issue.tried=true;feed(s,pick(lines.fitTry),{who:'Seat '+two(issue.seat),heard:true,seat:issue.seat})
  }
  // Cold feet before the restraints lock: the guest simply stands up and leaves.
  if(issue.kind==='scared'&&issue.early&&issue.stage==='pending'&&seated&&p==='idle'&&!s.bar&&!s.settling&&!s.done&&s.count===s.group&&!s.gate){
   issue.wait=(issue.wait||0)+dt
   if(issue.wait>issue.after){
    feed(s,pick(lines.scared),{who:'Seat '+two(issue.seat),heard:true,seat:issue.seat})
    feed(s,'Seat '+two(issue.seat)+' guest stands up and walks to the exit',{seat:issue.seat})
    removeRider(s,issue)
   }
  }
  // After the all-clear: a phone comes out, a belt is unbuckled or a hat is pulled off.
  if(issue.kind==='late'&&issue.stage==='pending'&&s.crewClear&&['weighing','weighed','charging','armed'].includes(p)){
   issue.wait=(issue.wait||0)+dt
   if(issue.wait>issue.after){
    issue.stage='out';issue.out=true;issue.seen=s.time+issue.notice
    if(issue.what==='belt')s.bankSeats[issue.seat].belt=0
    feed(s,pick(lines.late[issue.what]),{who:'Seat '+two(issue.seat),heard:true,seat:issue.seat})
   }
  }
  // Final visual sweep by the simulated attendant before dispatch. The
  // attendant releases ENABLE immediately, independently of the booth.
  if(issue.kind==='late'&&issue.stage==='out'&&(s.time>=issue.seen||p==='armed'||p==='delay')&&s.role!=='attendant'){
   s.clearHeld=s.clearKey=false
   issue.stage='stop';issue.blocks=true;s.riderStats.stops++
   feed(s,pick(lines.stopCrew),{who:'Attendant',heard:true,seat:issue.seat})
   signal(s,'stop',issue.seat,'Attendant sees seat '+two(issue.seat)+' '+(issue.what==='belt'?'belt unbuckled':issue.what==='phone'?'phone out':'hat off')+' · signalling STOP')
   // Last line of defence: if the car is about to go, the attendant hits the platform E-stop.
   issue.estopAt=s.time+(['armed','delay','lift'].includes(p)?.7:5.5)
  }
  // The booth's time to answer runs from when it can first see the signal.
  if(issue.kind==='late'&&issue.stage==='stop'&&!seen(s,'stop'))issue.estopAt=Math.max(issue.estopAt,s.time+(['armed','delay','lift'].includes(p)?.7:5.5))
  if(issue.kind==='late'&&issue.stage==='stop'){
   if(['flight','bounce'].includes(p)||p==='lift'&&s.height>1.5){
    // Too late: the cycle went while the attendant was signalling stop.
    s.riderStats.dispatchedAgainstStop++;issue.stage='rode';issue.blocks=false;s.crewSignal=''
    noteConduct(s,'stopIgnored','seat '+two(issue.seat),'operator')
    feed(s,'Dispatched against the attendant\'s STOP signal. Incident report required.')
   }else if(s.role!=='attendant'&&s.time>issue.estopAt&&!s.stop&&!['lower','idle','abort'].includes(p)){
    s.riderStats.missedStops++;s.riderStats.platformStops++
    noteConduct(s,'slowStop','attendant used the platform E-stop','operator')
    feed(s,'No response from the booth · Attendant presses the platform E-stop',{seat:issue.seat})
    s.platformStop=true;s.platformRelease=s.time+9+Math.random()*6
    s.trip();raise(s,'platformStop')
   }
  }
  if(issue.kind==='late'&&issue.stage==='out'&&['flight','bounce'].includes(p)||issue.kind==='late'&&issue.stage==='out'&&p==='lift'&&s.height>1.5){
   s.riderStats.dispatchedAgainstStop++;issue.stage='rode'
   noteConduct(s,'missedLoose','seat '+two(issue.seat)+' '+(issue.what==='belt'?'belt':issue.what),'attendant')
   feed(s,'Seat '+two(issue.seat)+' went up with a '+(issue.what==='belt'?'loose belt':issue.what)+'. Incident report required.')
  }
  if(issue.kind==='sick'&&p==='exiting'&&s.manifest?.exit&&!issue.slowed){
   issue.slowed=true
   const k=s.manifest.n-1-rank
   if(k>=0){for(let j=k;j<s.manifest.finish.length;j++)s.manifest.finish[j]+=issue.extra}
   feed(s,pick(lines.sick),{who:'Seat '+two(issue.seat),heard:true,seat:issue.seat})
   feed(s,pick(lines.sickCrew),{who:'Attendant',heard:true,seat:issue.seat})
   feed(s,'Seat '+two(issue.seat)+' guest unsteady · crew walking them to the exit bench',{seat:issue.seat})
   issue.stage='done'
  }
 }
 // A cancelled cycle (DOWN) or an E-stop ends the stop signal once the car is home.
 if(s.crewSignal==='stop'&&p==='idle'&&s.height<.006){
  const issue=s.issues.find(i=>i.kind==='late'&&i.stage==='stop')
  s.crewSignal=''
  if(issue){issue.blocks=false;issue.stage=s.done?'done':'recheck';if(s.done)issue.out=false}
 }
 // Restraints released for a guest who has to leave: they climb out and walk off.
 if(old==='unlocking'&&p==='idle'){
  for(const issue of s.issues.filter(i=>i.stage==='remove'))removeRider(s,issue)
  if(s.crewSignal==='release'){s.crewSignal='';s.crewHoldPose=null}
 }
}
// What the booth sees, for the operator's hint line.
export function boothSignal(s){
 if(seen(s,'release'))return ['Attendant signal · RELEASE','Fist opening and closing · seat '+two(s.signalSeat)+'. A guest has to come off. Turn RESTRAINTS to RELEASE.']
 if(seen(s,'stop'))return ['Attendant signal · STOP','Arms crossed overhead · seat '+two(s.signalSeat)+'. Cancel the cycle with DOWN.']
 if(seen(s,'lock')&&!s.bar)return ['Attendant signal · LOCK','Closed fist. Turn RESTRAINTS to LOCK.']
 return null
}
// Body width for the renderer: oversize guests are visibly larger.
export const girth=p=>p?.oversize?1.32:Math.max(.9,Math.min(1.22,.82+(p?.kg??76)/360))
export const walkoffProgress=(s,w)=>smooth((s.time-w.start-1.2)/11)
// Re-apply a pending short harness after the seats are re-planned (reseat after a release).
export function applyFit(s){
 for(const i of s.issues)if(i.kind==='fit'&&i.stage==='pending'){const b=s.bankSeats[i.seat];if(b){b.fitStop=i.marginal?.93:.83;b.miss=''}}
}
