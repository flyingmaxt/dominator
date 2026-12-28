// Superman's guests: how far down each one lets the harness come, what goes
// wrong with them, and how the platform crew sorts it out by hand and by hand
// signal. DOM-free; mixed into the ride like platform.js.
//
// The harness's travel h runs from 0 (up) to about 1 on an average chest. A
// slim guest lets it come past 1, a broad one stops it short. From the
// operators' video of the sister ride: pins in the seat hold it. LATCH sends
// them out half an inch, and the harness ratchets, down and not up; LOCK
// sends them all the way. On somebody too big they never reach the first gap.
// A pin can stand on a tooth instead of a gap: then the seat stays OPEN on
// the screen until somebody pulls up on the harness. The foot flaps shut with
// the harness if they stood wide open; if not, an attendant shuts them with a
// foot on the lever. Their switch says shut whether or not the legs are
// behind them, so the attendants look at every pair of feet.
// How far travel, gaps and bodies go in numbers is estimated.
//
// Signals (the player, for the Six Flags parks): a thumb up is all clear. A
// hand opened and closed asks the booth to open a restraint. A closed fist
// pointed at the booth asks it to close again, given only when a restraint
// has been opened after the lock, never for the normal lock.
import {feed,radio} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS} from './track.js'
import {station,sideSeats,clearZ,rowOf,offRow} from './platform.js'
import {delays,pocketStop} from './delays.js'

// Share of feet in front of the flaps that a check does not notice (a game value).
export const overlooked=.04
export const firstNotch=.84,emptyStop=1.135
// A seat counts for a dispatch: its pins sensed all the way out, and drawn in
// at least once since the train came in, so that a switch that is stuck shows.
export const proven=x=>x.sensed&&x.cycled
export const heightLimits={min:54}            // in; as published
// What the SAM and a car's chassis take: the operators' video has row 7 as the
// weak one and row 1 not much better. kg on one row, estimates.
export const rowLimit=[374,430,430,430,430,430,352,430]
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
 big:{rate:.005,off:true,see:'the harness will not come down far enough to latch',say:'cannot fit the harness'},
 fear:{rate:.005,off:true,see:'has changed their mind and wants off',say:'does not want to ride'},
 article:{rate:.012,see:'is still wearing a hat and glasses',fix:'Hat and glasses off, down by the fence.'},
 shoes:{rate:.01,see:'is in loose flip-flops',fix:'Flip-flops off, down by the fence.'},
 lanyard:{rate:.006,see:'has a lanyard round their neck',fix:'Lanyard off, down by the fence.'},
 gopro:{rate:.004,see:'has a camera strapped to their chest',fix:'Camera and strap off, down by the fence.'},
 // The one that got operators fired: the flaps are shut, the feet in front.
 feet:{rate:.014,see:'has both feet in front of the foot flaps',fix:'Flaps opened by hand, feet back against the pads, flaps shut on them.'},
 short:{rate:.003,lane:true,see:'is under the 54 in line',say:'is too short to ride'},
 cast:{rate:.0012,lane:true,see:'has an arm in a cast',say:'cannot ride with a cast'},
 boot:{rate:.0008,lane:true,see:'has a leg in a walking boot',say:'cannot ride with a walking boot'},
 unfit:{rate:.0008,lane:true,see:'smells of drink and can hardly stand straight',say:'is in no state to ride'},
 sick:{rate:.0022,after:true},
 faint:{rate:.0005,after:true},
 drop:{rate:.006,after:true},
 // Out of the seat again before the latch; a phone on the way up; friends in
 // two rows; the weight of a row (heavy: never drawn).
 forgot:{rate:.007},
 film:{rate:.004},
 swap:{rate:.004},
 heavy:{rate:0,off:true,seat:true,see:'the seats of this row do not come all the way up',say:'moves to another row'},
 // The seat, not the guest: never drawn, set by what the attendant finds.
 leak:{rate:0,off:true,seat:true,see:'the harness slips back up a click after the latch',say:'cannot use this seat'},
 over:{rate:.0004,fence:true},
 ...delays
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
const nameOf=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
const rowSeats=r=>Array.from({length:SEATS},(_,i)=>r*SEATS+i)

export const guestMethods={
 // Fill in a guest as they leave the queue for a lane.
 prepareGuest(w,plant=null){
  w.issue=plant?{kind:plant}:drawIssue(()=>this.random(),this.issueRate)
  const kind=w.issue?.kind
  // Anybody under the line has been stopped at the entrance, bar the odd one.
  if(w.heightIn<54)w.heightIn=Math.round(54+(w.heightIn-48)*22/28)
  if(kind==='short')w.heightIn=50+Math.floor(this.random()*4)
  if(kind==='big')w.heightIn=Math.max(64,w.heightIn??68)
  w.heightIn??=66
  const b=bodyOf(w);w.kg=b.kg;w.stop=b.stop;w.tall=b.h;w.oversize=kind==='big'
  w.calves=kind==='calves';w.trueStop=w.stop;if(kind==='pocket')w.stop=pocketStop
  // How snugly they pull their own harness down: a little short of the chest.
  w.slack=.02+.05*this.random()*this.random()
  if(this.random()<.09)w.slack=.13                     // hardly pulls it down at all
 },
 // Down in their seat: when they reach for the harness, and where their feet
 // are when the flaps shut.
 settleIn(w,x){w.ready=.7+1.9*this.random()*(w.slow??1);w.feet=w.issue?.kind==='feet'&&!w.issue.done;w.off=null;x.checked=false},
 stopOf(x){return x.p?x.p.stop??1:emptyStop},
 rowKg(t,r){return rowSeats(r).reduce((n,k)=>n+(t.seats[k].p?.kg??0),0)},
 // The row whose seats the SAM cannot lift, or -1.
 tooHeavy(t){return rowLimit.findIndex((m,r)=>this.rowKg(t,r)>m)},
 // ---- What an attendant finds at a seat.
 // c: who looks. Now and then one of the crew does not notice feet in front of
 // the flaps: the switch says shut, and from above the harness is in the way.
 trouble(x,c){
  const p=x.p;if(p&&p.state==='seated'){
   const i=p.issue
   if(i&&guestIssues[i.kind]?.off&&!i.done)return i.kind
   if(i&&!i.done&&guestIssues[i.kind]?.fix&&!guestIssues[i.kind].gate&&!(i.kind==='feet'&&!i.seen&&c&&!c.player&&(i.missed??=this.random()<overlooked)))return i.kind
   if(p.item&&p.keepsItem)return 'item'
  }
  if(x.flap<.5&&x.h>.6)return 'flap'
  return null
 },
 // The attendant's hands have been over seat k: fix what can be fixed there
 // and then; true if the guest has to come off.
 settleSeat(c,k){
  const x=this.stationTrain.seats[k],p=x.p,who={who:c.side?'Exit':'Load'},kind=this.trouble(x,c),say=t=>{feed(this,t,who);if(c.player)this.tell(t)}
  if(!kind)return false
  // Whatever else is wrong at the same seat is dealt with too.
  const more=()=>this.settleSeat(c,k)
  if(kind==='flap'){x.flapHung=x.flapOpen=false;x.flapTo=1;x.flap=Math.max(x.flap,.55);this.event('flap');say(nameOf(k)+' · the foot flaps had stayed open. Shut with a foot on the lever.');return more()}
  if(kind==='item'){this.stowItem(p);say(nameOf(k)+' · loose article put down by the fence.');return more()}
  const q=guestIssues[kind]
  p.issue.found=true
  if(q.talk){say(nameOf(k)+' · '+q.see+'. '+q.fix);return 'talk'}
  if(!q.off){p.issue.done=true;if(kind==='feet')p.feet=false;say(nameOf(k)+' · '+q.see+'. '+q.fix);return more()}
  if(kind==='big'&&!p.issue.tried){p.issue.tried=true;say(nameOf(k)+' · '+q.see+'. One more push with a deep breath.');x.push=.9;return 'again'}
  say(nameOf(k)+' · '+(kind==='big'?q.see+' however hard it is pushed':q.see)+'. '+(c.player?'Signal the booth to open the row: open and close your hand (O).':'The attendant signals the booth to open row '+(rowOf(k)+1)+'.'))
  return true
 },
 stowItem(p){this.binItems.push({id:p.id,item:p.item,row:p.lane??0,seat:p.seat??0,owner:p.id,train:this.stationTrain?.id});p.item=null;p.keepsItem=p.filming=false;p.binned=true},
 tell(text){this.notice={text,at:this.time}},
 // ---- Crew tasks, a stage at a time.
 // off: walk a guest off a latched or locked train; heavy: thin out a row the
 // SAM could not lift. stuck: show the booth the row whose restraint stayed
 // shut. clean: after the ride. away: turn a guest back from a lane.
 taskStep(c,st){
  const q=c.task,done=()=>{c.task=null;if(c.signal!=='clear')c.signal=null}
  const near=(x,z,face)=>{if(Math.hypot(c.x-x,c.z-z)<.14)return true;this.walk(c,x,z,face);return false}
  if(q.kind==='heavy'&&st&&!st.v&&q.k==null){
   // The lightest that will do on their side of the row, or the heaviest.
   const over=this.rowKg(st,q.r)-rowLimit[q.r];if(over<=0){st.heavy=null;return done()}
   const ks=rowSeats(q.r).filter(k=>st.seats[k].p?.state==='seated').sort((a,b)=>st.seats[a].p.kg-st.seats[b].p.kg)
   q.k=ks.find(k=>st.seats[k].p.kg>=over)??ks.at(-1);if(q.k==null)return done()
   st.seats[q.k].p.issue={kind:'heavy',found:true}
   feed(this,'Row '+(q.r+1)+' is too heavy for its car. One guest moves to another row; the rest ride.',{who:c.side?'Exit':'Load'})
  }
  if(q.kind==='off'||q.kind==='heavy'){
   const x=st?.seats[q.k]
   if(!st||st.v||!x||!q.close&&(!x.p||x.p.state!=='seated'))return done()
   const spot=this.seatSpot(sideSeats[c.side].includes(q.k%SEATS)?q.k:rowOf(q.k)*SEATS+sideSeats[c.side][c.side?1:0],c.side)
   if(!q.close){
    if(!near(spot.x,spot.z,null))return
    // Until the booth has let go of both, harness and foot flaps.
    if(x.cmd>0||x.flap>.4&&x.flapTo!==0){
     // Standing in front of the row, opening and closing a hand at the booth.
     c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open')
     return
    }
    if(c.signal==='open')c.signal=null
    x.p.off=q.kind==='heavy'?'move':true             // the guest pushes the harness up and goes
    q.id=x.p.id;q.close=true;return
   }
   // Held again before they could get out: ask for the row once more.
   if(x.p?.id===q.id&&x.cmd>0){q.close=false;return}
   // The guest is out and clear: fist, and the row is closed again.
   if(x.p||this.walkers.some(w=>w.id===q.id&&Math.abs(w.z)<clearZ))return
   if(!near(spot.x,spot.z,null))return
   if(q.kind==='heavy'&&this.rowKg(st,q.r)>rowLimit[q.r]){Object.assign(q,{k:null,close:false});return}
   if(this.rowReopened(rowOf(q.k))){c.row=rowOf(q.k);if(c.signal!=='fist')this.thumb(c,'fist');return}
   if(q.kind==='heavy')st.heavy=null
   return done()
  }
  // They start across the platform once the others are out of the way.
  const crowd=this.walkers.some(w=>w.state==='leave'&&Math.abs(w.z)<clearZ)
  if((q.kind==='stuck'&&c.signal!=='open'||q.kind==='clean')&&this.comingOut(rowOf(q.k)))return
  if(q.kind==='stuck'){
   // In front of the row, opening and closing a hand, until the booth has
   // opened it or it takes the keys (release.js).
   const x=st?.seats[q.k];if(!st||st.v||!x?.stuck||this.rescue)return done()
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,null))return
   c.row=rowOf(q.k);if(c.signal!=='open')this.thumb(c,'open');return
  }
  if(q.kind==='clean'){
   const x=st?.seats[q.k];if(!st||st.v||!x?.dirty)return done()
   if(crowd||st.seats.some((y,i)=>rowOf(i)===rowOf(q.k)&&y.p))return
   const s=this.seatSpot(q.k,c.side);if(!near(s.x,s.z,-Math.PI/2))return
   c.action={kind:'clean',k:q.k,t:0,len:16+this.random()*8};c.task=null;return
  }
  // At a gate that is held up: beside the guest, clear of the way in.
  if(q.kind==='gate'){
   const g=this.gateHeld;if(g?.w.id!==q.id)return done()
   if(!near(station.gate(q.r)-.62,station.gateZ-.5,.5))return
   c.action={kind:'talk',id:q.id,t:0,len:g.w.issue.len};c.task=null;return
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
  if(a.kind==='clean'&&st){
   st.seats[a.k].dirty=false;feed(this,nameOf(a.k)+' · cleaned and dried. Loading can go on.',{who:c.side?'Exit':'Load'});return true
  }
  if(a.kind==='measure'){
   const l=this.lanes[a.r],w=l?.find(g=>g.id===a.id);if(!w)return true
   const bad=guestIssues[w.issue?.kind]?.lane&&!w.issue.done
   // Held up at the gate: sorted out in a word or two.
   if(this.gateHeld?.w===w){this.tell('Row '+(a.r+1)+' gate · '+guestIssues[w.issue.kind].fix);this.gateDone(w);return true}
   if(c.player){w.measured=true;this.measuring={id:w.id,r:a.r};this.tell('Guest at the row '+(a.r+1)+' gate · '+(bad?guestIssues[w.issue.kind].see:Math.round(w.heightIn)+' in, over the 54 in line')+'.');return true}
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
 // Out of a row that is too heavy: back through the gate to the front of
 // another row's lane, for the next train.
 moveGuest(p,k){
  const r=rowOf(k),a=station.aisle(r),to=[1,2,3,4,5,7].sort((x,y)=>this.lanes[x].length-this.lanes[y].length||Math.abs(x-r)-Math.abs(y-r))[0]
  p.state='return';p.first=true;p.lane=to;p.issue=null;p.off=null;p.keepsItem=false
  this.gatePass={r,until:this.time+7}
  const b=station.gate(to)
  go(p,[[a,p.z],[a,station.gateZ+.5],[a,station.walkZ],[b,station.walkZ],[b,station.cornerZ],[b,station.waitZ+.2]])
  this.walkers.push(p);feed(this,nameOf(k)+' · moves to row '+(to+1)+' for the next train.',{who:'Load'})
 },
 // ---- Looking round: who has a job to do. Simulated crew only.
 findTask(c,st){
  if(c.task||c.player)return
  const mine=k=>this.sideOf(k)===c.side&&c.rows.includes(rowOf(k))
  if(st&&!st.v&&!this.arrival&&!this.sequence){
   for(let k=0;k<st.seats.length;k++)if(mine(k)&&st.seats[k].stuck?.toldAt!=null&&st.seats[k].lock&&!this.locked&&!this.rescue){c.task={kind:'stuck',k};return}
   // The load side sorts out a row that would not come up.
   if(st.heavy!=null&&!c.side&&c.rows.includes(st.heavy)&&this.floor>.97&&!this.crews.some(o=>o.task?.kind==='heavy')){c.task={kind:'heavy',r:st.heavy};return}
   const k=this.floor>.995?st.seats.findIndex((x,k)=>x.dirty&&!x.p&&mine(k)):-1
   if(k>=0){c.task={kind:'clean',k};return}
  }
  const g=this.gateHeld;if(g&&!c.side&&c.rows.includes(g.r)&&!this.crews.some(o=>o.task?.id===g.w.id||o.action?.id===g.w.id)){c.task={kind:'gate',id:g.w.id,r:g.r};return}
  // Load side, between trains: a look along the lanes.
  if(!c.side&&(!st||!st.v)&&!this.arrival&&!this.gateCmd.some(Boolean)&&!this.enableWanted(c.panel))for(const r of c.rows){
   const w=this.lanes[r]?.find(g=>guestIssues[g.issue?.kind]?.lane&&!g.issue.done&&!g.path?.length&&this.time-g.joinedAt>6)
   if(w&&!this.crews.some(o=>o.task?.id===w.id||o.action?.id===w.id)){c.task={kind:'away',id:w.id,r};return}
  }
 },
 // ---- Off the train after a ride: sickness, fainting, something dropped.
 rideAftermath(t){
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue;if(!i||i.done||!guestIssues[i.kind]?.after)return
   i.done=true
   if(i.kind==='sick'){x.soiled=true;feed(this,nameOf(k)+' · a guest was sick on the ride. The seat stays empty until it is cleaned.',{who:'Exit'})}
   if(i.kind==='faint'){x.p.aidUntil=this.time+70+this.random()*60;radio(this,'Booth','First Aid to Superman station: guest unwell in row '+(rowOf(k)+1)+'.');feed(this,nameOf(k)+' · a guest feels faint and stays seated. First Aid is on the way; the train waits.',{who:'Exit'})}
   if(i.kind==='drop'){
    // Face down through a loop, most of it lands in the pit.
    const what=i.what||pick(['phone','cap','set of keys','pair of sunglasses','single shoe'],this.random()),where=pick(['in the pit of the pretzel loop','in the pit of the pretzel loop','beside the lift','under the first curve','under the last roll'],this.random())
    this.dropped.push({what,where,at:this.time});this.lostItems++;this.riderStats.items++
    feed(this,nameOf(k)+' · lost a '+what+' '+where+'. Nobody goes in for it while the ride runs: name taken, it is fetched at the end of the night.',{who:'Exit'})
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
  if(!o.stopped&&!o.pressed&&o.t>1.4&&moving){
   // At the box: its E-stop. Anybody else crosses their arms, and the booth stops.
   const c=this.crews.find(c=>c.panel&&!c.player)??this.crews.find(c=>!c.player)
   if(c){
    o.pressed=true;c.task=null;c.path=[]
    if(c.panel){if(!this.panels[c.panel].estop)this.panel(c.panel,'estop');o.panel=c.panel}
    else{this.thumb(c,'stop');if(this.role!=='operator')o.booth=this.time+.9}
   }
  }
  if(o.booth&&this.time>o.booth){o.booth=null;if(!this.desk.estop)this.press('estop')
  }
  if(o.t>9&&!o.back){o.back=true;this.returnGuest(o.w,o.r)}
  if(o.back&&o.w.state==='lane'){
   if(o.panel&&this.panels[o.panel].estop)this.panel(o.panel,'estop')
   if(!o.stopped)noteConduct(this,'slowStop','guest on the platform with a train moving','attendant')
   for(const c of this.crews)if(!c.player&&c.signal==='stop')c.signal=null
   this.over=null
  }
 },
 // ---- Somebody in their seat remembers what is still in their pocket: out
 // again, over to the fence and back to the same seat, before the latch.
 forgetful(st){
  if(this.locked||this.evac||this.weatherHold||this.activeFaults.some(f=>f.major))return
  st.seats.forEach((x,k)=>{
   const p=x.p;if(p?.state!=='seated'||p.off||p.issue?.kind!=='forgot'||p.issue.done||x.lock||p.sitT<4.2)return
   if(x.h>.2){x.h=Math.max(0,x.h-.05);return}
   p.issue.done=true;x.p=null;x.checked=false
   const r=rowOf(k),a=station.aisle(r),q=station.item(r,k%SEATS)
   p.state='board';p.item=this.choose(['phone','keys','wallet']);p.keepsItem=false;p.toBin=true;p.x=a-.5;p.z=(k%SEATS-1.5)*.66
   go(p,[[a,p.z],...offRow(r,-2.2),[q.x,q.z+.3]]);this.walkers.push(p)
   feed(this,nameOf(k)+' · back out to put a '+(p.item==='keys'?'set of keys':p.item)+' down by the fence.',{who:'Exit'})
  })
 }
}
const go=(p,points)=>{p.path=points.map(([x,z])=>({x,z}))}
