// El Toro's guests: how far down each one lets the lap bar come, what goes
// wrong with them, and how the platform crew sorts it out by hand and by hand
// signal. DOM-free; mixed into the ride like platform.js.
//
// The bar's travel h runs from 0 (up) to about 1 on an average lap. A slim
// guest lets it come past 1, a broad one stops it short. Shut, the hydraulic
// valves let it go down any amount and never up. The control system only knows
// whether it is past its minimum position ("restraints are in minimum position
// for largest guest", as the button says). Where that is and the body
// measurements are estimates.
//
// Signals (the player, for the Six Flags parks): a thumb up is all clear. A
// hand opened and closed asks the booth to open. A closed fist pointed at the
// booth asks it to lock again, given only when the restraints have been opened
// after the lock, never for the normal lock.
import {feed,radio} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {ROWS,SEATS} from './track.js'
import {station} from './platform.js'

export const verify=.84,emptyStop=1.135
// A restraint counts for VERIFY: shut and sensed there, and cycled, seen open
// since the train came in (the player).
export const proven=x=>x.sensed&&x.cycled
export const heightLimits={min:48}            // in; as published
const inch=.0254
// A repeatable number from 0 to 1 for guest id, trait k.
const trait=(id,k)=>{const a=Math.sin((id+31)*53.17+k*91.33)*18743;return a-Math.floor(a)}

// Height, build and lap from the guest's id and queue profile.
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
 big:{rate:.006,off:true,see:'the lap bar will not come down to its minimum position',say:'cannot fit the lap bar'},
 fear:{rate:.0035,off:true,see:'has changed their mind and wants off',say:'does not want to ride'},
 article:{rate:.018,see:'is still wearing a hat and glasses',fix:'Hat and glasses off and into a zipped pocket.'},
 lanyard:{rate:.007,see:'has a lanyard round their neck',fix:'Lanyard off and into a zipped pocket.'},
 gopro:{rate:.004,see:'has a camera strapped to their chest',fix:'Camera off; the attendant keeps it at the front until they are back.'},
 twist:{rate:.014,see:'has the belt twisted',fix:'Belt straightened and fastened again.'},
 unbuckle:{rate:.006,see:'has opened their belt again',fix:'Belt fastened again.'},
 short:{rate:.004,lane:true,see:'is under the 48 in arm of the gauge',say:'is too short to ride'},
 cast:{rate:.0012,lane:true,see:'has an arm in a cast',say:'cannot ride with a cast'},
 boot:{rate:.0008,lane:true,see:'has a leg in a walking boot',say:'cannot ride with a walking boot'},
 unfit:{rate:.0008,lane:true,see:'smells of drink and can hardly stand straight',say:'is in no state to ride'},
 bag:{rate:.0025,lane:true,see:'has a backpack: no bags of any kind on El Toro',say:'has to take a bag to the lockers first'},
 sick:{rate:.0016,after:true},
 faint:{rate:.0004,after:true},
 drop:{rate:.005,after:true},
 film:{rate:.005},
 jam:{rate:.005},
 // The seat, not the guest: never drawn, set by what the attendant finds.
 leak:{rate:0,off:true,seat:true,see:'the lap bar creeps back up',say:'cannot use this seat'},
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
const sideName=c=>c.side?'Unload':'Load'

export const guestMethods={
 // Fill in a guest as they leave the queue for a lane.
 prepareGuest(w){
  w.issue=drawIssue(()=>this.random(),this.issueRate)
  const kind=w.issue?.kind
  if(kind==='short')w.heightIn=44+Math.floor(this.random()*4)
  else if(w.heightIn<48)w.heightIn=48
  if(kind==='big')w.heightIn=Math.max(64,w.heightIn??68)
  w.heightIn??=66
  const b=bodyOf(w);w.kg=b.kg;w.stop=b.stop;w.tall=b.h;w.oversize=kind==='big'
  // How snugly they pull their own bar down: a little short of the lap.
  w.slack=.022+.092*this.random()*this.random()
  if(this.random()<.07)w.slack=.16                    // hardly pulls it down at all
 },
 stopOf(x){return x.p?x.p.stop??1:emptyStop},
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
  const x=this.stationTrain.seats[k],p=x.p,who={who:sideName(c)}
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
  if(kind==='item'){p.item=null;p.keepsItem=false;say(nameOf(k)+' · phone away and the pocket zipped.');return more()}
  const q=guestIssues[kind]
  p.issue.found=true
  if(!q.off){p.issue.done=true;say(nameOf(k)+' · '+q.see+'. '+q.fix);if(kind==='twist'){x.belt=.3;x.buckled=true}return more()}
  if(kind==='big'&&!p.issue.tried){p.issue.tried=true;say(nameOf(k)+' · '+q.see+'. One more push with a deep breath.');x.push=.9;return 'again'}
  say(nameOf(k)+' · '+(kind==='big'?q.see+' however hard it is pushed':q.see)+'. '+(c.player?'Signal the booth to open: open and close your hand (O).':'The attendant signals the booth to open.'))
  return true
 },
 tell(text){this.notice={text,at:this.time}},
 // ---- Crew tasks, a stage at a time.
 // off: walk a guest off a locked train. stuck: show the booth the row whose
 // bar stayed shut. belt: a buckle that has jammed. clean: after the ride.
 // away: turn a guest back from a lane.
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
     // Beside the row, facing the booth, opening and closing a hand.
     c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open')
     return
    }
    if(c.signal==='open')c.signal=null
    x.p.off=true                                  // the guest unbuckles and goes
    q.close=true;return
   }
   // Locked in again before they could get out: ask once more.
   if(x.p?.id===q.id&&x.lock){q.close=false;return}
   // The guest is out and clear: fist.
   if(x.p||this.walkers.some(w=>w.id===q.id&&w.z>-1.05))return
   if(!near(spot.x,spot.z,null))return
   if(!this.locked){c.row=rowOf(q.k);if(c.signal!=='fist')this.thumb(c,'fist');return}
   return done()
  }
  if(q.kind==='clean'&&this.comingOut(rowOf(q.k)))return
  if(q.kind==='stuck'){
   // Beside the row, opening and closing a hand, until the booth has let that
   // car go from the desk.
   const x=st?.seats[q.k];if(!st||st.v||!x?.stuck)return done()
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,null))return
   c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open');return
  }
  if(q.kind==='belt'){
   const x=st?.seats[q.k];if(!st||st.v||!x?.p||!x.buckled)return done()
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,c.side?0:Math.PI))return
   c.action={kind:'belt',k:q.k,t:0,len:2.6};c.task=null;return
  }
  if(q.kind==='clean'){
   const x=st?.seats[q.k];if(!st||st.v||!x?.dirty)return done()
   if(st.seats.some((y,i)=>rowOf(i)===rowOf(q.k)&&y.p))return
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,c.side?0:Math.PI))return
   c.action={kind:'clean',k:q.k,t:0,len:16+this.random()*8};c.task=null;return
  }
  if(q.kind==='away'){
   const w=this.lanes[q.r].find(g=>g.id===q.id);if(!w)return done()
   if(!near(w.x,station.gateZ-.42,0))return
   c.action={kind:'measure',id:q.id,r:q.r,t:0,len:2.6};c.task=null;return
  }
  done()
 },
 finishTask(c,a){
  const st=this.stationTrain
  if(a.kind==='belt'&&st){
   const x=st.seats[a.k];if(x.p?.issue?.kind==='jam')x.p.issue.done=true
   if(x.buckled){x.buckled=false;this.event('belt');feed(this,nameOf(a.k)+' · jammed buckle opened by the attendant.',{who:sideName(c)})}
   return true
  }
  if(a.kind==='clean'&&st){
   st.seats[a.k].dirty=false;feed(this,nameOf(a.k)+' · cleaned and dried. Loading can go on.',{who:sideName(c)});return true
  }
  if(a.kind==='measure'){
   const l=this.lanes[a.r],w=l?.find(g=>g.id===a.id);if(!w)return true
   const bad=guestIssues[w.issue?.kind]?.lane&&!w.issue.done
   if(c.player){w.measured=true;this.measuring={id:w.id,r:a.r};this.tell('Guest at the row '+(a.r+1)+' gate · '+(bad?guestIssues[w.issue.kind].see:Math.round(w.heightIn)+' in, over the 48 in arm')+'.');return true}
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
  const mine=k=>this.sideOf(k)===c.side&&c.rows.includes(rowOf(k))
  if(st&&!st.v){
   for(let k=0;k<st.seats.length;k++){
    const x=st.seats[k]
    if(!mine(k))continue
    if(x.stuck?.toldAt!=null&&x.lock&&!this.locked){c.task={kind:'stuck',k};return}
    if(x.buckled&&x.p?.issue?.kind==='jam'&&x.p.issue.seen&&!x.p.issue.done){c.task={kind:'belt',k};return}
   }
   const k=st.seats.findIndex((x,k)=>x.dirty&&!x.p&&mine(k))
   if(k>=0){c.task={kind:'clean',k};return}
  }
  // Load side, between trains: a look along the lanes.
  if(!c.side&&(!st||!st.v)&&!this.gateCmd.some(Boolean))for(const r of c.rows){
   const w=this.lanes[r]?.find(g=>guestIssues[g.issue?.kind]?.lane&&!g.issue.done&&!g.path?.length&&this.time-g.joinedAt>6)
   if(w&&!this.crews.some(o=>o.task?.id===w.id||o.action?.id===w.id)){c.task={kind:'away',id:w.id,r};return}
  }
 },
 // ---- Seats that stayed shut when the rest let go: seen after a moment.
 stuckStep(){
  const st=this.stationTrain;if(!st||st.v||this.locked||!st.unlocked)return
  st.seats.forEach((x,k)=>{
   if(!x.stuck||!x.lock)return
   x.stuck.at??=this.time
   if(x.stuck.toldAt==null&&this.time-x.stuck.at>1.6){x.stuck.toldAt=this.time;feed(this,nameOf(k)+' · the lap bar did not open with the others.',{who:this.sideOf(k)?'Unload':'Load'})}
  })
 },
 // ---- Off the train after a ride: sickness, fainting, something dropped.
 rideAftermath(t){
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue;if(!i||i.done||!guestIssues[i.kind]?.after)return
   i.done=true
   if(i.kind==='sick'){x.soiled=true;feed(this,nameOf(k)+' · a guest was sick on the ride. The seat stays empty until it is cleaned.',{who:'Unload'})}
   if(i.kind==='faint'){x.p.aidUntil=this.time+70+this.random()*60;radio(this,'Booth','First Aid to El Toro station: guest unwell in row '+(rowOf(k)+1)+'.');feed(this,nameOf(k)+' · a guest feels faint and stays seated. First Aid is on the way; the train waits.',{who:'Unload'})}
   if(i.kind==='drop'){
    const what=i.what||pick(['phone','cap','set of keys','pair of sunglasses','single shoe'],this.random()),where=pick(['under the first drop','beside the lift','under the second hill','at the Rolling Thunder hill','in the grass inside the turnaround'],this.random())
    this.dropped.push({what,where,at:this.time});this.lostItems++;this.riderStats.items++
    feed(this,nameOf(k)+' · lost a '+what+' '+where+'. Nobody goes in to fetch it while the ride runs: name taken for lost and found.',{who:'Unload'})
   }
  })
 },
 // ---- Somebody climbs over an entrance gate onto the platform for a hat.
 fenceStep(dt){
  const o=this.over
  if(!o){
   if(!this.issueRate)return
   // Only seen as trouble with a train rolling in or out of the station.
   const t=this.trains.find(x=>(x.phase==='advance'||x.phase==='depart')&&x.v>.2)
   if(!t)return
   for(let r=0;r<ROWS;r++){
    const w=this.lanes[r].find(g=>g.issue?.kind==='over'&&!g.issue.done&&!g.path?.length)
    if(w){w.issue.done=true;this.lanes[r].splice(this.lanes[r].indexOf(w),1);this.climb(w,r);return}
   }
   return
  }
  o.t+=dt
  const moving=this.trains.some(x=>(x.phase==='advance'||x.phase==='depart')&&Math.abs(x.v)>.05)
  if(!o.stopped&&(this.estopIn||this.latched)){o.stopped=true;feed(this,'The ride is stopped. The guest is walked back behind the gate.',{who:'Load'})}
  // There is no E-stop on the platform that the player told of: the load
  // attendants show the booth a stop (hand signals only).
  if(!o.stopped&&o.t>1.2&&moving)for(const c of this.crews)if(!c.side&&!c.player&&c.signal!=='stop')this.thumb(c,'stop')
  if(o.t>9&&!o.back){o.back=true;this.returnGuest(o.w,o.r)}
  if(o.back&&o.w.state==='lane'){
   if(!o.stopped)noteConduct(this,'slowStop','guest on the platform with a train moving','operator')
   for(const c of this.crews)if(!c.player&&c.signal==='stop')c.signal=null
   this.over=null
  }
 },
 // ---- A bar whose valve leaks: shut, it creeps up until its switch drops out.
 creep(x,dt){if(x.leak&&x.lock&&!(x.push>0))x.h=Math.max(.77,x.h-.035*dt)},
 // The attendant's hands have been on it: the first time it is pushed down
 // again, the second time they know, and maintenance looks at it.
 creepSeen(c,k,from){
  const x=this.stationTrain.seats[k];if(!x.leak||!x.lock||from>=verify||!x.checked&&!x.leak.seen&&!c.checked.has(k))return
  x.leak.seen=(x.leak.seen??0)+1
  if(x.leak.seen<2){const t=nameOf(k)+' · the lap bar is up again after the lock. Pushed down once more.';feed(this,t,{who:sideName(c)});if(c.player)this.tell(t);return}
  if(x.p&&x.p.issue?.kind!=='leak')x.p.issue={kind:'leak'}
  if(!this.visit){
   this.visit={k,train:this.stationTrain.id,hereAt:this.time+5+3*this.random(),fixAt:null}
   radio(this,'Booth','Maintenance to El Toro station: the lap bar at '+nameOf(k).toLowerCase()+' creeps up again after the lock.')
  }
 },
 visitStep(){
  const q=this.visit;if(!q)return
  const st=this.stationTrain,x=st?.id===q.train?st.seats[q.k]:null
  if(!x||st.v){this.visit=null;return}
  if(this.time<q.hereAt||x.p)return
  if(!q.here){q.here=true;q.fixAt=this.time+11+7*this.random()}
  if(this.time<q.fixAt)return
  this.visit=null;x.leak=null;x.lock=true;x.push=1.4;x.cycled=true;x.buckled=true;x.out=true;x.outUntil=this.time+420
  radio(this,'Maintenance','El Toro, '+nameOf(q.k).toLowerCase()+': the valve leaks. The bar is pinned down and that seat stays empty until it is changed.')
 },
 // A rider who opens the belt again once the attendant has moved on.
 fidgets(t,dt){
  if(!t||!this.locked)return
  t.seats.forEach((x,k)=>{
   if(x.leak&&!t.v)this.creep(x,dt)
   const i=x.p?.issue
   if(i?.kind!=='unbuckle'||i.done||!x.checked||!x.buckled||x.p.state!=='seated')return
   i.wait=(i.wait??1.5+3*this.random())-dt
   if(i.wait<=0){i.done=true;x.buckled=false;x.checked=false
    for(const c of this.crews)if(!c.player&&c.checked.delete(k)&&c.signal==='clear'){c.signal=null;this.releaseEnable(c)}}
  })
 }
}
