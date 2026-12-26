// Jersey Devil Coaster's guests: how far down each one lets the lap bar come,
// what goes wrong with them, and how the platform crew sorts it out by hand
// and by hand signal beside a rolling train. DOM-free; mixed into the ride
// like platform.js.
//
// The bar's travel h runs from 0 (up behind the head) to about 1 on an average
// lap. A slim guest lets it come past 1, a broad one stops it short. Its ratchet
// lets it go down any amount and never up; the contacts at the platform's rear
// end let it go, one car at a time, and the crew brings each bar down by hand
// (the player). The control system only knows
// whether it is past its minimum, and whether it has been up since the last
// ride: the screen's yellow NEEDS TO OPEN. Where the minimum is and the body
// measurements are estimates.
//
// Signals (the player, for the Six Flags parks): a thumb up is all clear. A
// hand opened and closed asks the booth to open. A closed fist pointed at the
// booth asks it to lock again, only for a bar that was opened after it was
// shut, never for the normal lock.
import {feed,radio} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,release} from './track.js'
import {delays} from './delays.js'
// How far along the platform the crew goes.
export const edge={rear:-14.7,front:16.1}

export const verify=.84,emptyStop=1.135
export const proven=x=>x.bypass?!x.p:x.sensed&&x.cycled
export const heightLimits={min:48}            // in; as published
const inch=.0254
const trait=(id,k)=>{const a=Math.sin((id+31)*53.17+k*91.33)*18743;return a-Math.floor(a)}
export function bodyOf(w){
 const kid=w.heightIn<56,h=w.heightIn*inch
 let bmi=(kid?16:19)+trait(w.id,1)*(kid?5:9)+trait(w.id,2)**3*(kid?5:9)
 if(w.issue?.kind==='big')bmi=43+trait(w.id,3)*6
 const depth=.165+Math.max(0,bmi-17)*.0072+(h-1.6)*.05
 return {h,kg:Math.round(bmi*h*h),bmi,depth,stop:Math.min(1.09,1-(depth-.225)*1.31)}
}
// What can go wrong with a guest. rate: share of guests at the normal setting
// (game values). see: what the attendant finds; off: the guest has to leave
// the train; lane: stopped at the opening before boarding.
export const guestIssues={
 ...delays,
 big:{rate:.006,off:true,see:'the lap bar will not come down far enough',say:'cannot fit the lap bar'},
 fear:{rate:.0035,off:true,see:'has changed their mind and wants off',say:'does not want to ride'},
 article:{rate:.018,see:'is still wearing a hat and glasses',fix:'Hat and glasses off and into a zipped pocket.'},
 lanyard:{rate:.007,see:'has a lanyard round their neck',fix:'Lanyard off and into a zipped pocket.'},
 gopro:{rate:.004,see:'has a camera strapped to their chest',fix:'Camera off; it waits on the rack by the exit.'},
 cup:{rate:.006,see:'has brought a souvenir cup along',fix:'The cup goes on the rack by the exit.'},
 cross:{rate:.0016},
 short:{rate:.004,lane:true,see:'is in the red of the height stick, under 48 in',say:'is too short to ride'},
 cast:{rate:.0012,lane:true,see:'has an arm in a cast',say:'cannot ride with a cast'},
 boot:{rate:.0008,lane:true,see:'has a leg in a walking boot',say:'cannot ride with a walking boot'},
 unfit:{rate:.0008,lane:true,see:'smells of drink and can hardly stand straight',say:'is in no state to ride'},
 bag:{rate:.0025,lane:true,see:'has a backpack: bags go into the lockers',say:'has to take a bag to the lockers first'},
 sick:{rate:.0016,after:true},
 faint:{rate:.0004,after:true},
 drop:{rate:.005,after:true},
 // The seat, not the guest: never drawn, set by what the attendant finds.
 leak:{rate:0,off:true,seat:true,see:'the lap bar creeps back up',say:'cannot use this seat'}
}
const kinds=Object.keys(guestIssues)
export function drawIssue(random,rate){
 if(!rate)return null
 let u=random()/rate
 for(const k of kinds){u-=guestIssues[k].rate;if(u<0)return {kind:k}}
 return null
}
const pick=(l,u)=>l[Math.min(l.length-1,Math.floor(u*l.length))]
export const seatName=k=>'Car '+(k+1)
const sideName=c=>c.side?'Unload':'Load'

export const guestMethods={
 prepareGuest(w,screened=false){
  w.issue=drawIssue(()=>this.random(),this.issueRate)
  if(screened)w.issue=null
  const kind=w.issue?.kind
  if(kind==='short')w.heightIn=44+Math.floor(this.random()*4)
  else if(w.heightIn<48)w.heightIn=48
  if(kind==='big')w.heightIn=Math.max(64,w.heightIn??68)
  w.heightIn??=66
  if(kind==='stick')w.heightIn=48
  const b=bodyOf(w);w.kg=b.kg;w.stop=w.trueStop=b.stop;w.tall=b.h;w.oversize=kind==='big'
  if(kind==='pocket')w.stop=Math.min(w.stop,.77)
  this.settleTimes(w)
 },
 stopOf(x){return x.p?x.p.stop??1:emptyStop},
 trouble(x){
  const p=x.p;if(!p||p.state!=='seated')return null
  const i=p.issue
  if(i&&guestIssues[i.kind]?.off&&!i.done)return i.kind
  if(i&&!i.done&&(q=>q?.talk||q?.open||!q?.gate&&q?.fix)(guestIssues[i.kind]))return i.kind
  if(p.item&&p.keepsItem)return 'item'
  return null
 },
 // The attendant's hands have been over car k: fix what can be fixed there and
 // then; true if the guest has to come off.
 settleSeat(c,t,k){
  const x=t.seats[k],p=x.p,who={who:sideName(c)},kind=this.trouble(x),say=s=>{feed(this,s,who);if(c.player)this.tell(s)}
  if(!kind)return false
  if(kind==='item'){p.item=null;p.keepsItem=false;p.filming=false;say(seatName(k)+' · phone away and the pocket zipped.');return this.settleSeat(c,t,k)}
  const q=guestIssues[kind];p.issue.found=true
  if(q.talk){say(seatName(k)+' · '+q.see+'. '+q.fix);return {talk:this.seatTalk(p,q)||1.5}}
  if(q.open){say(seatName(k)+' · '+q.see+'. '+(c.player?'It has to come up again: open and close your hand to the booth (O).':'The attendant signals the booth to stop and open.'));return {open:true}}
  if(!q.off){p.issue.done=true;if(kind==='cup'||kind==='gopro')this.binItems.push(kind);say(seatName(k)+' · '+q.see+'. '+q.fix);return this.settleSeat(c,t,k)}
  if(kind==='big'&&!p.issue.tried){p.issue.tried=true;say(seatName(k)+' · '+q.see+'. One more push with a deep breath.');x.push=.9;return 'again'}
  say(seatName(k)+' · '+(kind==='big'?q.see+', however hard it is pushed':q.see)+'. '+(c.player?'Signal the booth to stop and open: open and close your hand (O).':'The attendant signals the booth to stop and open.'))
  return true
 },
 tell(text){this.notice={text,at:this.time}},
 // ---- Crew tasks, a stage at a time.
 // off: a guest has to come off a bar that is shut. cycle: a bar that has not
 // been up since the last ride. stuck: one the contacts did not let go. clean:
 // after the ride.
 taskStep(c){
  if(c.task.kind==='meet')return this.meetStep(c)
  const q=c.task,t=q.train!=null?this.trains[q.train]:null,x=t?.seats[q.k],done=()=>{c.task=null;if(c.signal!=='clear')c.signal=null}
  if(!t||t.phase!=='station')return done()
  const spot=this.seatSpot(t,q.k,c.side),near=()=>{
   // A car that is not at the platform yet, or no longer: they wait at its edge.
   // One that stands just past it is within reach.
   const x=Math.max(edge.rear,Math.min(edge.front,spot.x));if(x!==spot.x){if(Math.abs(x-spot.x)<.6&&!t.v&&Math.hypot(c.x-x,c.z-spot.z)<.15)return true;this.walk(c,x,spot.z,null);return false}
   const d=Math.hypot(c.x-spot.x,c.z-spot.z);if(d<.3){c.x+=(spot.x-c.x)*.3;return true}if(d<.7&&t.v){c.x+=Math.max(-.05,Math.min(.05,spot.x-c.x))}this.walk(c,spot.x+t.v*.4,spot.z,null);return false}
  const ask=kind=>{c.row=q.k;c.rowTrain=t.id;if(c.signal!==kind)this.thumb(c,kind)}
  if(q.kind==='off'||q.kind==='cycle'||q.kind==='stuck'){
   if(!near())return
   if(!q.close){
    // Beside the car, opening and closing a hand toward the booth.
    if(x.lock){if(q.kind!=='stuck'&&x.p?.id!==q.id&&q.id!=null)return done();ask('open');return}
    if(c.signal==='open')c.signal=null
    if(q.kind==='off'&&!q.stay&&x.p)x.p.off=true
    x.lift=true;q.close=true;q.at=this.time;return
   }
   // Out and clear, or up once: the bar comes down again, then the fist.
   if(q.stay&&x.p&&!x.p.issue?.done&&!x.lock)return
   if(q.kind==='off'&&!q.stay&&(x.p?.id===q.id||this.walkers.some(w=>w.id===q.id&&Math.abs(w.z)<1)))return
   if(x.lock&&!x.cycled){q.close=false;return}
   if(!x.cycled||this.time-q.at<1.1)return
   if(q.kind==='stuck'&&x.p?.state==='riding'){if(x.lock)q.close=false;return}
   x.lift=false
   if(x.h<verify){x.push=.8;return}
   // Still over the contacts, where nothing holds it; the ratchet catches further on.
   if(!x.lock&&!x.released){for(const o of this.checkers)delete x.checks[o.i];return done()}
   if(!x.lock&&x.released){ask('fist');return}
   if(!x.lock)return
   for(const o of this.checkers)delete x.checks[o.i]
   return done()
  }
  if(q.kind==='shut'){if(!x.released||x.h>=verify)return done();if(near()&&!(x.push>0)){if(x.shutAt>q.at)return done();x.lift=false;x.push=.8;x.shutAt=this.time;q.at??=this.time-.01}return}
  if(q.kind==='clean'){
   if(!x?.dirty||x.p)return done()
   if(!near())return
   c.path=[];c.action={kind:'clean',train:t.id,k:q.k,t:0,len:9+this.random()*5};c.task=null;return
  }
  done()
 },
 stopStep(c){if(c.stopFor?.done()){c.stopFor=null;c.signal=null}},
 finishTask(c,a){
  if(a.kind==='clean'){const x=this.trains[a.train].seats[a.k];x.dirty=false;feed(this,seatName(a.k)+' · wiped down and dried. The seat is back in use.',{who:sideName(c)});return true}
  if(a.kind==='talk')return this.talkOver(c,a)
  if(a.kind==='measure'){
   const w=this.walkers.find(w=>w.id===a.id&&w.state==='board');if(!w)return true
   const bad=guestIssues[w.issue?.kind]?.lane&&!w.issue.done
   w.measured=true;this.measuring={id:w.id};this.tell('Guest at the opening · '+(bad?guestIssues[w.issue.kind].see:Math.round(w.heightIn)+' in, in the green')+'.')
   if(bad){const x=this.trains[w.train].seats[w.seat];if(x.for===w.id)x.for=null;this.walkers.splice(this.walkers.indexOf(w),1);this.turnAway(w)}
   return true
  }
  return false
 },
 findTask(c){
  if(c.task||c.player)return
  for(const t of this.platformTrains)for(let k=0;k<CARS;k++){
   if(this.seatSpot(t,k,c.side).x<edge.rear)continue
   const x=t.seats[k],p=x.p
   // Somebody who cannot get up yet: the train has to stand.
   if(c.jobs.includes('open')&&p?.aidUntil>this.time&&!x.lock&&!c.stopFor){const until=p.aidUntil;c.path=[];c.stopFor={done:()=>this.time>until&&x.p!==p};this.thumb(c,'stop');return}
   if(c.jobs.includes('open')&&x.lock&&(x.stuck?.at?this.time-x.stuck.at>2.2:p?.state==='riding'&&this.seatSpot(t,k,1).x>release.to+.4)){
    if(!x.stuck?.told){(x.stuck??={at:this.time}).told=true;feed(this,seatName(k)+' · the lap bar did not let go with the others.',{who:'Unload'})}
    c.task={kind:'stuck',train:t.id,k};return
   }
   // Left open after everybody was let off: down again.
   if(c.jobs.includes('check')&&x.released&&!x.p&&x.h<verify&&x.cycled&&!(this.time-x.shutAt<14)&&!this.walkers.some(w=>w.state==='board'&&w.seat===k&&w.train===t.id)&&!this.crews.some(o=>o.task?.train===t.id&&o.task.k===k)){c.task={kind:'shut',train:t.id,k};return}
   if(x.dirty&&!x.p&&c.jobs.includes('open')&&!this.openNext(c)){c.task={kind:'clean',train:t.id,k};return}
  }
 },
 // ---- Off the train after a ride: sickness, fainting, something dropped.
 rideAftermath(t){
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue;if(!i||i.done||!guestIssues[i.kind]?.after)return
   i.done=true
   if(i.kind==='sick'){x.soiled=true;feed(this,seatName(k)+' · a guest was sick on the ride. The seat stays empty until it is cleaned.',{who:'Unload'})}
   if(i.kind==='faint'){x.p.aidUntil=this.time+55+this.random()*45;x.p.aidCall=true;radio(this,'Booth','First Aid to Jersey Devil station: guest unwell in car '+(k+1)+'.');feed(this,seatName(k)+' · a guest feels faint and stays seated. First Aid is on the way.',{who:'Unload'})}
   if(i.kind==='drop'){
    const what=pick(['phone','cap','set of keys','pair of sunglasses','single shoe'],this.random()),where=pick(['under the first drop','beside the lift','in the grass under the stall','behind the maintenance building','under the block brake'],this.random())
    this.dropped.push({what,where,at:this.time});this.lostItems++;this.riderStats.items++
    feed(this,seatName(k)+' · lost a '+what+' '+where+'. Nobody goes in to fetch it while the ride runs: name taken for lost and found.',{who:'Unload'})
   }
  })
 },
 // ---- A bar whose ratchet slips: down, it creeps up until its switch drops out.
 creepSeen(c,t,k,from){
  const x=t.seats[k];if(!x.leak||!x.lock||from>=verify||!x.checks[c.i]&&!x.leak.seen)return
  x.leak.seen=(x.leak.seen??0)+1
  if(x.leak.seen<2){const s=seatName(k)+' · the lap bar is up again after the lock. Pushed down once more.';feed(this,s,{who:sideName(c)});if(c.player)this.tell(s);return}
  if(x.p)x.p.issue={kind:'leak'}
  else if(!x.out){x.out=true;x.outUntil=this.time+420;x.leak=null;x.push=1;feed(this,seatName(k)+' · the ratchet slips. Maintenance pins the bar down and that seat stays empty.',{who:'Maintenance'})}
 }
}
