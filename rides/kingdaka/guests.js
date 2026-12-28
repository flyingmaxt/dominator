// Ka's guests: how far down each one lets the lap bar come, what goes wrong
// with them, and how the crew sorts it out by hand and by hand signal.
// DOM-free; mixed into the ride like platform.js.
//
// The restraint is a rigid lap bar with two soft straps over the shoulders and
// a belt from between the legs up to its buckle. The bar's travel h runs from
// 0 (up) to about 1 on an average lap. It is hydraulic and stops anywhere, no
// ratchet. The control system only knows whether it is past its minimum
// position ("restraints are in minimum position for largest guest", as the
// button says). Where that is and the body measurements are estimates.
//
// A hand opened and closed asks the partner at the panel to let the
// restraints up (the player, for the Six Flags parks): PARK TRAIN, and with it
// the whole train, which is then checked again from the start.
import {feed,radio} from '../../engine/messages.js'
import {ROWS,SEATS} from './track.js'
import {seatsOf,seatSpot} from './layout.js'
import {placeName,seatName} from './platform.js'
export const verify=.84,emptyStop=1.135
export const proven=x=>x.sensed&&x.cycled
export const heightLimits={min:54}            // in; as published
const inch=.0254
const trait=(id,k)=>{const a=Math.sin((id+31)*53.17+k*91.33)*18743;return a-Math.floor(a)}
export function bodyOf(w){
 const kid=w.heightIn<58,h=w.heightIn*inch
 let bmi=(kid?16:19)+trait(w.id,1)*(kid?5:9)+trait(w.id,2)**3*(kid?5:9)
 if(w.issue?.kind==='big')bmi=42+trait(w.id,3)*6
 const depth=.165+Math.max(0,bmi-17)*.0072+(h-1.6)*.05
 return {h,kg:Math.round(bmi*h*h),bmi,depth,stop:Math.min(1.09,1-(depth-.225)*1.31)}
}
// rate: share of guests at the normal setting (game values). see: what the
// attendant finds; off: the guest has to leave the train; lane: turned away.
export const guestIssues={
 big:{rate:.0035,off:true,see:'the lap bar will not come down to its minimum position',say:'cannot fit the restraint'},
 fear:{rate:.005,off:true,see:'has changed their mind and wants off',say:'does not want to ride'},
 article:{rate:.02,see:'is still wearing a hat and glasses',fix:'Hat and glasses off and into a zipped pocket.'},
 earring:{rate:.008,see:'has large hoop earrings in under the shoulder straps',fix:'Earrings out and into a zipped pocket.'},
 lanyard:{rate:.006,see:'has a lanyard round their neck',fix:'Lanyard off and into a zipped pocket.'},
 gopro:{rate:.004,see:'has a camera strapped to their chest',fix:'Camera off; the attendant keeps it until they are back.'},
 hair:{rate:.006,see:'has long loose hair caught in the shoulder strap',fix:'Hair freed and tied back.'},
 twist:{rate:.012,see:'has the belt twisted',fix:'Belt straightened and fastened again.'},
 unbuckle:{rate:.006,see:'has opened their belt again',fix:'Belt fastened again.'},
 short:{rate:.004,lane:true,see:'is under the 54 in arm of the gauge',say:'is too short to ride'},
 cast:{rate:.001,lane:true,see:'has an arm in a cast',say:'cannot ride with a cast'},
 boot:{rate:.0008,lane:true,see:'has a leg in a walking boot',say:'cannot ride with a walking boot'},
 bag:{rate:.0025,lane:true,see:'has a backpack: no bags of any kind on Kingda Ka',say:'has to take a bag to the lockers first'},
 sick:{rate:.0012,after:true},faint:{rate:.0005,after:true},drop:{rate:.005,after:true},
 leak:{rate:0,off:true,seat:true,see:'the lap bar creeps back up',say:'cannot use this seat'},
 buckle:{rate:0,off:true,seat:true,see:'the buckle opens again when the belt is pulled',say:'cannot use this seat'}
}
const kinds=Object.keys(guestIssues)
export function drawIssue(random,rate){
 if(!rate)return null
 let u=random()/rate
 for(const k of kinds){u-=guestIssues[k].rate;if(u<0)return {kind:k}}
 return null
}
const pick=(l,u)=>l[Math.min(l.length-1,Math.floor(u*l.length))]
export const guestMethods={
 prepareGuest(w){
  w.issue=drawIssue(()=>this.random(),this.issueRate)
  const kind=w.issue?.kind
  if(kind==='short')w.heightIn=49+Math.floor(this.random()*5)
  else if(w.heightIn<54)w.heightIn=54
  if(kind==='big')w.heightIn=Math.max(64,w.heightIn??68)
  w.heightIn??=66
  const b=bodyOf(w);w.kg=b.kg;w.stop=b.stop;w.tall=b.h;w.oversize=kind==='big'
  w.slack=.022+.092*this.random()*this.random();if(this.random()<.07)w.slack=.16
 },
 trouble(x){
  const p=x.p;if(!p||p.state!=='seated')return null
  const i=p.issue
  if(i&&!i.done&&(guestIssues[i.kind]?.off||guestIssues[i.kind]?.fix&&i.kind!=='unbuckle'))return i.kind
  if(!x.buckled)return 'belt'
  if(p.item&&p.keepsItem)return 'item'
  return null
 },
 // The attendant's hands have been over seat k: fix what can be fixed there
 // and then; true if the guest has to come off.
 settleSeat(c,D,k){
  const x=D.train.seats[k],p=x.p,who={who:placeName(D)}
  if(x.latch&&p&&x.buckled&&p.issue?.kind!=='buckle'){x.latch.seen=(x.latch.seen??0)+1;x.buckled=false;this.event('belt');if(x.latch.seen>1)p.issue={kind:'buckle'}}
  if(x.leak&&p){x.leak.seen=(x.leak.seen??0)+1;if(x.leak.seen>1&&p.issue?.kind!=='leak')p.issue={kind:'leak'}}
  const kind=this.trouble(x),say=t=>{feed(this,placeName(D)+' · '+t,who);if(c.player)this.tell(t)}
  if(!kind)return false
  const more=()=>this.settleSeat(c,D,k)
  if(kind==='belt'){x.buckled=true;say(seatName(k)+' · belt fastened by the attendant.');return more()}
  if(kind==='item'){p.item=null;p.keepsItem=false;say(seatName(k)+' · phone away and the pocket zipped.');return more()}
  const q=guestIssues[kind];p.issue.found=true
  if(!q.off){p.issue.done=true;say(seatName(k)+' · '+q.see+'. '+q.fix);if(kind==='twist'){x.belt=.3;x.buckled=true}return more()}
  if(kind==='big'&&!p.issue.tried){p.issue.tried=true;say(seatName(k)+' · '+q.see+'. One more push with a deep breath.');x.push=.9;return 'again'}
  say(seatName(k)+' · '+(kind==='big'?q.see+' however hard it is pushed':q.see)+'. '+(c.player?'The restraints have to come up again: O, then PARK TRAIN.':'The restraints have to come up again.'))
  if(c.player)p.off=true
  return true
 },
 tell(text){this.notice={text,at:this.time}},
 // off: walk a guest off: the restraints up again, everybody else stays.
 // clean: after a ride. away: turn a guest back at a gate.
 taskStep(c,D,t){
  const q=c.task,done=()=>{c.task=null;if(c.signal!=='clear')c.signal=null}
  const near=(p,face)=>{if(Math.hypot(c.x-p.x,c.z-p.z)<.14)return true;this.walk(c,p.x,p.z,face);return false}
  if(q.kind==='off'){
   const x=t?.seats[q.k];if(!x||!x.p||x.p.id!==q.id||D.go)return done()
   if(x.p.off&&D.letUp>0)return
   if(!x.p.off&&!near(seatSpot(D,q.k,c.post),null))return
   x.p.off=true
   if(c.post==='panel'){if(this.home(c)&&D.letUp<=0){c.heading=D.side>0?0:Math.PI;c.action={kind:'panel',id:D.id,button:'park',t:0,len:.6};c.task=null}return}
   if(c.signal!=='open')this.thumb(c,'open')
   // The partner sees the hand and pushes PARK TRAIN.
   const a=this.crewOf(D,'panel');if(!a.player&&!a.action&&this.time-c.signalAt>1&&D.letUp<=0&&this.home(a))a.action={kind:'panel',id:D.id,button:'park',t:0,len:.6}
   return
  }
  if(q.kind==='clean'){
   const x=t?.seats[q.k];if(!x?.dirty)return done()
   if(t.seats.some((y,i)=>Math.floor(i/SEATS)===Math.floor(q.k/SEATS)&&y.p))return
   if(!near(seatSpot(D,q.k,c.post),(c.post==='panel')===(D.side>0)?0:Math.PI))return
   c.action={kind:'clean',k:q.k,t:0,len:14+this.random()*8};c.task=null;return
  }
  if(q.kind==='away'){
   const l=this.lane(D.i,q.r),w=l.find(g=>g.id===q.id);if(!w)return done()
   if(!near({x:w.x,z:D.side*7.7},D.side>0?0:Math.PI))return
   c.action={kind:'measure',id:q.id,r:q.r,t:0,len:2.6};c.task=null;return
  }
  done()
 },
 finishTask(c,a,D,t){
  if(a.kind==='clean'&&t){t.seats[a.k].dirty=false;feed(this,placeName(D)+' · '+seatName(a.k)+' · cleaned and dried.',{who:placeName(D)});return true}
  if(a.kind==='measure'){const w=this.lane(D.i,a.r).find(g=>g.id===a.id);if(w&&guestIssues[w.issue?.kind]?.lane)this.turnAway(w,D,a.r);return true}
  return false
 },
 turnAway(w,D,r){
  const l=this.lane(D.i,r),i=l.indexOf(w);if(i<0)return false
  l.splice(i,1);w.state='away';this.riderStats.removed++
  feed(this,placeName(D)+' · row '+(r+1)+' gate · guest '+(guestIssues[w.issue?.kind]?.say??'is turned away')+'; walked back out.',{who:placeName(D)})
  this.goAway(w,D,r);this.walkers.push(w);return true
 },
 findTask(c,D,t){
  if(c.task)return
  if(t&&D.parked&&!D.go){
   const k=seatsOf(D,c.post).find(k=>t.seats[k].dirty&&!t.seats[k].p);if(k!=null){c.task={kind:'clean',k};return}
  }
  if(c.post==='gates'&&!t)for(let r=0;r<ROWS;r++){
   const w=this.lane(D.i,r).find(g=>guestIssues[g.issue?.kind]?.lane&&!g.path?.length&&this.time-g.joinedAt>6)
   if(w){c.task={kind:'away',id:w.id,r};return}
  }
 },
 // Those who slipped past the gate check while the train was there.
 rideAftermath(t,D){
  t.seats.forEach((x,k)=>{
   const i=x.p?.issue;if(!i||i.done||!guestIssues[i.kind]?.after)return
   i.done=true;const at=placeName(D)+' · '+seatName(k)
   if(i.kind==='sick'){x.soiled=true;feed(this,at+' · a guest was sick on the ride. The seat stays empty until it is cleaned.',{who:placeName(D)})}
   if(i.kind==='faint'){x.p.aidUntil=this.time+70+this.random()*60;radio(this,'Booth','First Aid to the Kingda Ka station: guest unwell on '+placeName(D).toLowerCase()+', row '+(Math.floor(k/SEATS)+1)+'.');feed(this,at+' · a guest feels faint and stays seated. First Aid is on the way.',{who:placeName(D)})}
   if(i.kind==='drop'){
    const what=pick(['phone','cap','set of keys','pair of sunglasses','single shoe'],this.random()),where=pick(['along the launch','at the foot of the tower','under the second hill','in the grass beside the brakes'],this.random())
    this.dropped.push({what,where,at:this.time});this.lostItems++;this.riderStats.items++
    feed(this,at+' · lost a '+what+' '+where+'. Nobody goes in to fetch it while the ride runs: name taken for lost and found.',{who:placeName(D)})
   }
  })
 }
}
