// Hydra's guests: how far down each one lets the harness come, what goes
// wrong with them, and how the platform crew sorts it out by hand and by
// hand signal. DOM-free; mixed into the ride like platform.js.
//
// The harness's travel h runs from 0 (up) to about 1 on an average chest. A
// slim guest lets it come past 1, a broad one stops it short. Hydra's
// over-the-shoulder harness is a ratchet: locked, it only goes further down,
// a click at a time. The control system only knows whether it is past
// minimum verify. The verify position, the length of a click and the body
// measurements are estimates.
//
// Signals (the player, for the Six Flags parks): a thumb up is all clear. A
// hand opened and closed asks the booth to open a restraint. A closed fist
// pointed at the booth asks it to lock again, given only when a restraint
// has been opened after the lock, never for the normal lock.
import {feed,radio} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS} from './track.js'
import {station,sideSeats} from './platform.js'

export const verify=.84,emptyStop=1.135
export const click=.034                  // one tooth of the ratchet
// A restraint counts for a dispatch: locked and sensed there, and cycled, seen
// open since the train came in (the player).
export const proven=x=>x.sensed&&x.cycled
export const heightLimits={min:54,max:78}     // in; as published
const inch=.0254
// A repeatable number from 0 to 1 for guest id, trait k.
const trait=(id,k)=>{const a=Math.sin((id+31)*53.17+k*91.33)*18743;return a-Math.floor(a)}

// Height, build and chest from the guest's id and queue profile.
export function bodyOf(w){
 const kid=w.heightIn<56,h=w.heightIn*inch
 let bmi=(kid?16:19)+trait(w.id,1)*(kid?5:9)+trait(w.id,2)**3*(kid?5:9)
 if(w.issue?.kind==='big')bmi=43+trait(w.id,3)*6
 const depth=.165+Math.max(0,bmi-17)*.0072+(h-1.6)*.05
 return {h,kg:Math.round(bmi*h*h),bmi,depth,stop:Math.min(1.09,1-(depth-.225)*1.31)}
}

// What can go wrong with a guest. rate: share of guests at the normal
// setting (game values). see: what the attendant finds; off: the guest has
// to leave the train; lane: turned away before boarding.
export const guestIssues={
 big:{rate:.005,off:true,see:'the harness will not come down to minimum verify',say:'cannot fit the harness'},
 fear:{rate:.0035,off:true,see:'has changed their mind and wants off',say:'does not want to ride'},
 article:{rate:.016,see:'is still wearing a hat and glasses',fix:'Hat and glasses off and into the cubby.'},
 shoes:{rate:.008,see:'is in loose flip-flops',fix:'Flip-flops off and into the cubby.'},
 lanyard:{rate:.007,see:'has a lanyard round their neck',fix:'Lanyard off and into the cubby.'},
 gopro:{rate:.004,see:'has a camera strapped to their chest',fix:'Camera and strap off and into the cubby.'},
 twist:{rate:.014,see:'has the belt twisted',fix:'Belt straightened and fastened again.'},
 unbuckle:{rate:.006,see:'has opened their belt again',fix:'Belt fastened again.'},
 short:{rate:.003,lane:true,see:'is under the 54 in line',say:'is too short to ride'},
 tall:{rate:.0008,lane:true,see:'is over the maximum height',say:'is too tall to ride'},
 cast:{rate:.0012,lane:true,see:'has an arm in a cast',say:'cannot ride with a cast'},
 boot:{rate:.0008,lane:true,see:'has a leg in a walking boot',say:'cannot ride with a walking boot'},
 unfit:{rate:.0008,lane:true,see:'smells of drink and can hardly stand straight',say:'is in no state to ride'},
 sick:{rate:.0016,after:true},
 faint:{rate:.0004,after:true},
 drop:{rate:.004,after:true},
 // Out of the seat again before the lock, a phone on the way up, a buckle
 // that will not open after the ride (upkeep.js, platform.js).
 forgot:{rate:.007},
 film:{rate:.005},
 jam:{rate:.005},
 // The seat, not the guest: never drawn, set by what the attendant finds.
 leak:{rate:0,off:true,seat:true,see:'the harness slips back up a click',say:'cannot use this seat'},
 buckle:{rate:0,off:true,seat:true,see:'the buckle opens again when the belt is pulled',say:'cannot use this seat'},
 over:{rate:.0004,fence:true}
}
const kinds=Object.keys(guestIssues)
// One draw for a guest on their way into a lane.
export function drawIssue(random,rate){
 if(!rate)return null
 let u=random()/rate
 for(const k of kinds){u-=guestIssues[k].rate;if(u<0)return {kind:k}}
 return null
}
const pick=(l,u)=>l[Math.min(l.length-1,Math.floor(u*l.length))]
const nameOf=k=>'Row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1)
const rowOf=k=>Math.floor(k/SEATS)

export const guestMethods={
 // Fill in a guest as they leave the queue for a lane.
 prepareGuest(w){
  w.issue=drawIssue(()=>this.random(),this.issueRate)
  const kind=w.issue?.kind
  // Anybody under the line has been stopped at the entrance, bar the odd one.
  if(w.heightIn<54)w.heightIn=Math.round(54+(w.heightIn-48)*22/28)
  if(kind==='short')w.heightIn=50+Math.floor(this.random()*4)
  if(kind==='tall')w.heightIn=79+Math.floor(this.random()*3)
  if(kind==='big')w.heightIn=Math.max(64,w.heightIn??68)
  w.heightIn??=66
  const b=bodyOf(w);w.kg=b.kg;w.stop=b.stop;w.tall=b.h;w.oversize=kind==='big'
  // How snugly they pull their own harness down: a little short of the chest.
  w.slack=.022+.092*this.random()*this.random()
  if(this.random()<.07)w.slack=.16                    // hardly pulls it down at all
 },
 stopOf(x){return x.p?x.p.stop??1:emptyStop},
 // ---- Opening restraints again after the lock (the PanelView's row release).
 // rows of seats or a single one; the control system wants the train parked with the
 // floor up and no dispatch under way.
 get selectedSeats(){
  const q=this.sel;if(!q)return []
  return q.seat!=null?[q.row*SEATS+q.seat]:Array.from({length:SEATS},(_,i)=>q.row*SEATS+i)
 },
 get releaseBlock(){
  const t=this.stationTrain
  if(!t)return 'NO TRAIN IN STATION'
  if(t.v)return 'TRAIN MOVING'
  if(this.sequence)return 'DISPATCH SEQUENCE ACTIVE'
  if(this.floor<.995&&!(this.desk.bypass&&this.desk.mode!=='auto'))return 'FLOOR NOT UP'
  if(!this.locked&&!t.seats.some(x=>x.lock))return 'ALL HARNESSES RELEASED'
  if(!this.sel)return 'SELECT A ROW'
  return null
 },
 releaseSelected(){
  const why=this.releaseBlock
  if(why)return this.refuse('RELEASE REFUSED · '+why)
  const t=this.stationTrain,all=this.selectedSeats.filter(k=>t.seats[k].lock),ks=all.filter(k=>!t.seats[k].stuck),shut=all.filter(k=>t.seats[k].stuck)
  if(!all.length)return false
  // The same command to a restraint that stayed shut (release.js).
  if(shut.length)this.sendRelease(shut)
  if(!this.locked){this.record('RELEASE '+this.selName);this.event('unlock');return true}
  const asked=this.crews.some(c=>c.signal==='open'&&c.row===this.sel.row)
  if(!asked&&t.seats.some(x=>x.p))noteConduct(this,'releaseNoSignal','','operator')
  for(const k of ks){const x=t.seats[k];x.lock=false;x.checked=false;x.reopened=true}
  // Whoever checked them has to check them again; no thumb stands.
  for(const c of this.crews){for(const k of ks)c.checked.delete(k);if(c.signal==='clear')c.signal=null}
  this.dropEnables()
  this.record('RELEASE '+this.selName);this.event('unlock');return true
 },
 lockSelected(){
  const t=this.stationTrain
  if(!t)return this.refuse('LOCK REFUSED · NO TRAIN IN STATION')
  if(!this.sel)return this.refuse('LOCK REFUSED · SELECT A ROW')
  const ks=this.selectedSeats.filter(k=>!t.seats[k].lock);if(!ks.length)return false
  this.relock(ks.map(k=>t.seats[k]));this.record('LOCK '+this.selName);return true
 },
 get selName(){const q=this.sel;return q?'ROW '+(q.row+1)+(q.seat!=null?' SEAT '+(q.seat+1):''):'--'},
 // The PLC locks what was opened; the booth answers for the fist.
 relock(seats){
  const t=this.stationTrain
  if(!this.crews.some(c=>c.signal==='fist')&&t.seats.some(x=>x.p))noteConduct(this,'lockNoSignal','','operator')
  for(const x of seats){x.lock=true;x.reopened=false}
  this.event('lock')
 },
 get reopened(){const t=this.stationTrain;return !!t&&this.locked&&t.seats.some(x=>!x.lock)},
 // ---- What an attendant finds at a seat.
 trouble(x){
  const p=x.p;if(!p||p.state!=='seated')return null
  const i=p.issue
  if(i&&guestIssues[i.kind]?.off&&!i.done)return i.kind
  if(i&&!i.done&&guestIssues[i.kind]?.fix&&i.kind!=='unbuckle')return i.kind
  if(!x.buckled)return 'belt'
  if(p.item&&p.keepsItem)return 'item'
  return null
 },
 // The attendant's hands have been over seat k: fix what can be fixed there
 // and then; true if the guest has to come off.
 settleSeat(c,k){
  const x=this.stationTrain.seats[k],p=x.p,who={who:c.side?'Exit':'Load'}
  // A worn latch lets go under the pull; the second time that seat is closed.
  if(x.latch&&p&&x.buckled&&p.issue?.kind!=='buckle'){
   x.latch.seen=(x.latch.seen??0)+1;x.buckled=false;this.event('belt')
   if(x.latch.seen>1)p.issue={kind:'buckle'}
  }
  const kind=this.trouble(x),say=t=>{feed(this,t,who);if(c.player)this.tell(t)}
  if(!kind)return false
  // Whatever else is wrong at the same seat is dealt with too.
  const more=()=>this.settleSeat(c,k)
  if(kind==='belt'){x.buckled=true;say(nameOf(k)+' · belt fastened by the attendant.');return more()}
  if(kind==='item'){this.stowItem(p);say(nameOf(k)+' · loose article to the cubby.');return more()}
  const q=guestIssues[kind]
  p.issue.found=true
  if(!q.off){p.issue.done=true;say(nameOf(k)+' · '+q.see+'. '+q.fix);if(kind==='twist'){x.belt=.3;x.buckled=true}return more()}
  if(kind==='big'&&!p.issue.tried){p.issue.tried=true;say(nameOf(k)+' · '+q.see+'. One more push with a deep breath.');x.push=.9;return 'again'}
  say(nameOf(k)+' · '+(kind==='big'?q.see+' however hard it is pushed':q.see)+'. '+(c.player?'Signal the booth to open the row: open and close your hand (O).':'The attendant signals the booth to open row '+(rowOf(k)+1)+'.'))
  return true
 },
 stowItem(p){this.binItems.push({id:p.id,item:p.item,row:p.lane??0,owner:p.id,train:this.stationTrain?.id});p.item=null;p.keepsItem=false;p.binned=true},
 tell(text){this.notice={text,at:this.time}},
 // ---- Crew tasks, a stage at a time.
 // off: walk a guest off a locked train. stuck: show the booth the row whose
 // restraint stayed shut. cycle: the same for one that was locked again
 // before anybody had opened it. belt: a buckle that has jammed. clean: after the ride. away: turn a guest
 // back from a lane. fence: somebody is over the gate.
 taskStep(c,st){
  const q=c.task,done=()=>{c.task=null;if(c.signal!=='clear')c.signal=null}
  const near=(x,z,face)=>{if(Math.hypot(c.x-x,c.z-z)<.14)return true;this.walk(c,x,z,face);return false}
  if(q.kind==='off'){
   const x=st?.seats[q.k]
   if(!st||st.v||!x||!q.close&&(!x.p||x.p.state!=='seated')){return done()}
   const spot=this.seatSpot(q.k,c.side)
   if(!q.close){
    if(!near(spot.x,spot.z,null))return
    if(x.lock){
     // Standing in front of the row, facing the booth, opening and closing a hand.
     c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open')
     return
    }
    if(c.signal==='open')c.signal=null
    x.p.off=true                                  // the guest unbuckles and goes
    q.close=true;return
   }
   // Locked in again before they could get out: ask for the row once more.
   if(x.p?.id===q.id&&x.lock){q.close=false;return}
   // The guest is out and clear, the seat's harness is pulled down: fist.
   if(x.p||this.walkers.some(w=>w.id===q.id&&w.z<1.75))return
   if(!near(spot.x,spot.z,null))return
   if(st.seats.some(y=>!y.lock)&&this.locked){c.row=rowOf(q.k);if(c.signal!=='fist')this.thumb(c,'fist');return}
   return done()
  }
  // They start across the platform once the others are out of the way.
  const crowd=this.walkers.some(w=>w.state==='leave'&&w.z>-1.75&&w.z<3.2)
  if((q.kind==='stuck'&&c.signal!=='open'||q.kind==='clean'||q.kind==='belt')&&this.comingOut(rowOf(q.k)))return
  if(q.kind==='stuck'){
   // In front of the row, opening and closing a hand, until the booth has
   // opened it or it takes the pack (release.js).
   const x=st?.seats[q.k];if(!st||st.v||!x?.stuck||this.rescue)return done()
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,null))return
   c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open');return
  }
  if(q.kind==='cycle'){
   // An open hand at the row until the booth releases it, belt off and harness
   // up, then a fist once nothing in that row is left to open.
   const x=st?.seats[q.k];if(!st||st.v||!x||this.evac)return done()
   const s=this.seatSpot(q.k,c.side)
   if(x.lock&&!x.cycled){if(near(s.x,s.z,null)){c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open')}return}
   if(c.signal==='open')c.signal=null
   if(!x.cycled){if(x.buckled&&!x.p&&near(s.x,s.z,-Math.PI/2))this.reach(c,'open',q.k);return}
   const more=st.seats.findIndex((y,i)=>!y.cycled&&!y.lock&&rowOf(i)===rowOf(q.k)&&this.sideOf(i)===c.side);if(more>=0){q.k=more;return}
   if(!this.locked||!st.seats.some((y,i)=>!y.lock&&rowOf(i)===rowOf(q.k)))return done()
   if(st.seats.some((y,i)=>!y.cycled&&rowOf(i)===rowOf(q.k))||!near(s.x,s.z,null))return
   c.row=rowOf(q.k);if(c.signal!=='fist')this.thumb(c,'fist');return
  }
  if(q.kind==='belt'){
   const x=st?.seats[q.k];if(!st||st.v||!x?.p||!x.buckled)return done()
   if(crowd)return
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,-Math.PI/2))return
   c.action={kind:'belt',k:q.k,t:0,len:2.6};c.task=null;return
  }
  if(q.kind==='clean'){
   const x=st?.seats[q.k];if(!st||st.v||!x?.dirty)return done()
   if(crowd||st.seats.some((y,i)=>rowOf(i)===rowOf(q.k)&&y.p))return
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,-Math.PI/2))return
   c.action={kind:'clean',k:q.k,t:0,len:16+this.random()*8};c.task=null;return
  }
  if(q.kind==='away'){
   const w=this.lanes[q.r].find(g=>g.id===q.id);if(!w)return done()
   if(!near(w.x,station.gateZ+.42,Math.PI))return
   c.action={kind:'measure',id:q.id,r:q.r,t:0,len:2.6};c.task=null;return
  }
  done()
 },
 finishTask(c,a){
  const st=this.stationTrain
  if(a.kind==='belt'&&st){
   const x=st.seats[a.k];if(x.p?.issue?.kind==='jam')x.p.issue.done=true
   if(x.buckled){x.buckled=false;this.event('belt');feed(this,nameOf(a.k)+' · jammed buckle opened by the attendant.',{who:c.side?'Exit':'Load'})}
   return true
  }
  if(a.kind==='clean'&&st){
   st.seats[a.k].dirty=false;feed(this,nameOf(a.k)+' · cleaned and dried. Loading can go on.',{who:c.side?'Exit':'Load'});return true
  }
  if(a.kind==='measure'){
   const l=this.lanes[a.r],w=l?.find(g=>g.id===a.id);if(!w)return true
   const bad=guestIssues[w.issue?.kind]?.lane&&!w.issue.done
   if(c.player){w.measured=true;this.measuring={id:w.id,r:a.r};this.tell('Guest at the row '+(a.r+1)+' gate · '+(bad?guestIssues[w.issue.kind].see:Math.round(w.heightIn)+' in, between the 54 in and 78 in lines')+'.');return true}
   if(bad)this.turnAway(w,a.r)
   return true
  }
  return false
 },
 turnAway(w,r){
  const l=this.lanes[r],i=l.indexOf(w);if(i<0)return false
  l.splice(i,1);w.state='away';this.riderStats.removed++
  const bad=guestIssues[w.issue?.kind]
  feed(this,'Row '+(r+1)+' gate · '+(bad?.lane?'guest '+bad.say+'; walked back out.':'guest turned away.'),{who:'Load'})
  this.goAway(w,r);this.walkers.push(w)
  if(!bad?.lane)noteConduct(this,'heightRefused','','attendant')
  return true
 },
 // ---- Looking round: who has a job to do. Simulated crew only.
 findTask(c,st){
  if(c.task||c.player)return
  // In the shared row one of the two is enough.
  const other=r=>r===c.shared&&this.crews.some(o=>o!==c&&o.side===c.side&&[o.task,o.action].some(q=>q?.k!=null&&rowOf(q.k)===r))
  const mine=k=>this.sideOf(k)===c.side&&(c.own.includes(rowOf(k))||rowOf(k)===c.shared&&!other(c.shared))
  if(st&&!st.v){
   for(let k=0;k<st.seats.length;k++){
    const x=st.seats[k]
    if(!mine(k))continue
    if(x.stuck?.toldAt!=null&&x.lock&&!this.locked&&!this.rescue){c.task={kind:'stuck',k};return}
    if(x.buckled&&x.p?.issue?.kind==='jam'&&x.p.issue.seen&&!x.p.issue.done){c.task={kind:'belt',k};return}
    if(this.locked&&st.unlocked&&x.lock&&!x.cycled&&!x.stuck&&!this.sequence&&!this.shutdown&&!this.evac&&!this.boardingNow()){c.task={kind:'cycle',k};return}
   }
   const k=this.floor>.995?st.seats.findIndex((x,k)=>x.dirty&&!x.p&&mine(k)):-1
   if(k>=0){c.task={kind:'clean',k};return}
  }
  // Load side, between trains: a look along the lanes.
  if(!c.side&&(!st||!st.v)&&!this.gateCmd.some(Boolean))for(const r of c.shared==null?c.own:[...c.own,c.shared]){
   const w=this.lanes[r]?.find(g=>guestIssues[g.issue?.kind]?.lane&&!g.issue.done&&!g.path?.length&&this.time-g.joinedAt>6)
   if(w&&!this.crews.some(o=>o.task?.id===w.id||o.action?.id===w.id)){c.task={kind:'away',id:w.id,r};return}
  }
 },
 // ---- Off the train after a ride: sickness, fainting, something dropped.
 rideAftermath(t){
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue;if(!i||i.done||!guestIssues[i.kind]?.after)return
   i.done=true
   if(i.kind==='sick'){x.soiled=true;feed(this,nameOf(k)+' · a guest was sick on the ride. The row stays empty until the seat is cleaned.',{who:'Exit'})}
   if(i.kind==='faint'){x.p.aidUntil=this.time+70+this.random()*60;radio(this,'Booth','First Aid to Hydra station: guest unwell in row '+(rowOf(k)+1)+'.');feed(this,nameOf(k)+' · a guest feels faint and stays seated. First Aid is on the way; the train waits.',{who:'Exit'})}
   if(i.kind==='drop'){
    const what=i.what||pick(['phone','cap','set of keys','pair of sunglasses','single shoe'],this.random()),where=pick(['under the first drop','beside the lift','under the cobra roll','in the gravel beside the brakes','under the zero-g roll'],this.random())
    this.dropped.push({what,where,at:this.time});this.lostItems++;this.riderStats.items++
    feed(this,nameOf(k)+' · lost a '+what+' '+where+'. Nobody goes in to fetch it while the ride runs: name taken for lost and found.',{who:'Exit'})
   }
  })
 },
 // ---- Somebody climbs over a loading gate onto the platform for a hat.
 fenceStep(dt){
  const o=this.over
  if(!o){
   if(!this.issueRate)return
   // Only seen as trouble with a train rolling in or out of the station.
   const t=this.trains.find(x=>(x.phase==='advance'||x.phase==='depart')&&x.v>.2)
   if(!t)return
   for(let r=0;r<CARS;r++){
    const w=this.lanes[r].find(g=>g.issue?.kind==='over'&&!g.issue.done&&!g.path?.length)
    if(w){w.issue.done=true;this.lanes[r].splice(this.lanes[r].indexOf(w),1);this.climb(w,r);return}
   }
   return
  }
  o.t+=dt
  const moving=this.trains.some(x=>(x.phase==='advance'||x.phase==='depart')&&Math.abs(x.v)>.05)
  if(!o.stopped&&(this.estopIn||this.latched)){o.stopped=true;feed(this,'The ride is stopped. The guest is walked back behind the gate.',{who:'Load'})}
  // The platform's E-stop is on the rear load box; the front load attendant
  // has none and shows the booth a stop (the player: hand signals only).
  if(!o.stopped&&!o.pressed&&o.t>1.4&&moving){
   const c=this.crews.find(c=>c.panel==='backLoad'&&!c.player)
   if(c){o.pressed=true;c.task=null;c.path=[];if(!this.panels[c.panel].estop)this.panel(c.panel,'estop');o.panel=c.panel}
   else{const f=this.crews.find(c=>!c.side&&!c.player);if(f&&f.signal!=='stop')this.thumb(f,'stop')}
  }
  if(o.t>9&&!o.back){o.back=true;this.returnGuest(o.w,o.r)}
  if(o.back&&o.w.state==='lane'){
   if(o.panel&&this.panels[o.panel].estop)this.panel(o.panel,'estop')
   if(!o.stopped)noteConduct(this,'slowStop','guest on the platform with a train moving','attendant')
   for(const c of this.crews)if(!c.player&&c.signal==='stop')c.signal=null
   this.over=null
  }
 },
 // A rider who opens the belt again once the attendant has moved on.
 fidgets(t,dt){
  if(!t||!this.locked)return
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue
   if(i?.kind!=='unbuckle'||i.done||!x.checked||!x.buckled||x.p.state!=='seated')return
   i.wait=(i.wait??1.5+3*this.random())-dt
   if(i.wait<=0){i.done=true;x.buckled=false;x.checked=false;for(const c of this.crews)if(!c.player)c.checked.delete(k)
    if(this.crews.every(c=>!c.player)||this.sideOf(k)!==this.crews[this.playerCrew]?.side)for(const c of this.crews)if(c.signal==='clear'&&this.sideOf(k)===c.side&&c.rows.includes(rowOf(k))){c.signal=null;this.releaseEnable(c)}}
  })
 }
}
