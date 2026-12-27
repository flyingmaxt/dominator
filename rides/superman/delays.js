// What guests do that costs Superman time: at the loading gates, getting in,
// in the seat, after the check, getting off. The train stands for all of it,
// and the one behind hangs face down in the safety brake until it is over.
// DOM-free; mixed into the ride like guests.js, whose table of guest issues
// these join.
//
// The crew sorts everything out in person and with hand signals; the control
// system knows none of it, only harnesses, flaps and buttons. Rates (share of
// guests at the normal setting) and times (s) are game values.
//
// gate: held up in the lane with the gates open while the load attendant
// talks to them. step: in front of the seat. talk: found at the check, and
// settled there. undo: after the check. rise: slow to get up. flees: how many
// want off after the talk.
import {feed} from '../../engine/messages.js'
import {CARS,SEATS,seatZ} from './track.js'
import {station,sideOf,rowOf,crewSeats,exitRoute,offRow,go,clearZ,levelAt} from './platform.js'
import {rampFoot} from './stairs.js'

export const delays={
 stick:{rate:.0025,gate:[6,12],see:'is right on the 54 in line',fix:'Hat off, heels down, measured again: just tall enough.'},
 row:{rate:.003,gate:[5,14],see:'wants the front row and lets the others go by',fix:'It is this row for this train.'},
 party:{rate:.003,gate:[4,10],see:'does not want to ride without the rest of the group',fix:'They sit in the next row.'},
 camera:{rate:.003,gate:[3,8],see:'comes up filming',fix:'The phone goes down by the fence first.'},
 slow:{rate:.006,step:[3,8]},
 puzzled:{rate:.007,step:[3,9],see:'stands in front of the seat and does not see how to get in'},
 shoe:{rate:.003,step:[6,13],see:'has lost a shoe getting in'},
 hesitate:{rate:.004,step:[2,6],see:'looks down past the edge of the floor and hesitates'},
 hood:{rate:.003,talk:[5,11],see:'has a hood caught under the harness',fix:'The rider leans forward and frees it.'},
 hair:{rate:.003,talk:[7,14],see:'has long hair hanging loose',fix:'It gets tied back first.'},
 arms:{rate:.004,talk:[4,9],see:'holds the harness up with both hands',fix:'Hands off, breathe out, and down it goes.'},
 ask:{rate:.004,talk:[7,15],see:'does not know where the feet go',fix:'Shown by hand: back against the pads, flaps in front.'},
 nervous:{rate:.005,talk:[12,30],flees:.28,see:'is scared of hanging face down and wants to know how it all works',fix:'The attendant explains it.'},
 refuses:{rate:.002,talk:[9,23],flees:.45,see:'argues about putting a phone away',fix:'The attendant explains the loose article rule.'},
 // The harness stops on it before the pins reach their first gap.
 pocket:{rate:.003,talk:[6,12],see:'has something thick in a chest pocket, and the harness stops short on it',fix:'Out with it and down by the fence.'},
 calves:{rate:.0012,off:true,see:'the foot flaps will not shut on the calves',say:'cannot shut the foot flaps'},
 again:{rate:.0035,undo:true},
 late:{rate:.0015,undo:true},
 dazed:{rate:.009,rise:[3,10]},
 back:{rate:.0035}
}
const seatName=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pick=(l,u)=>l[Math.min(l.length-1,Math.floor(u*l.length))]
// A thick pocket holds the harness here, short of the first gap.
export const pocketStop=.74,calfFlap=.62
// The rear row, nearest to the head of the exit ramp: seats 1 and 2 of it for
// somebody who comes up there with a companion.
const rampRow=CARS-1,rampSeats=[rampRow*SEATS,rampRow*SEATS+1]
export const rampSpot=i=>({x:station.aisle(rampRow)+(i?.55:-.1),z:i?-5.25:-4.9})
const upRamp=()=>{const e=station.exitGate;return [[-24.8,-2],[-24.7,-8.7],[rampFoot.x,rampFoot.z],[14.3,-8.72],[14.3,-10.2],[e.x+.1,-10.2],[e.x,-8.4],[e.x,station.exitWalk]]}

export function installDelays(s){Object.assign(s,{gateHeld:null,stray:null,ramp:null,rampAt:null,holdups:{},holdWhy:null})}
export const delayMethods={
 between(q){return q[0]+(q[1]-q[0])*this.random()},
 // ---- In the lane, the gates open: true while this one lets nobody by.
 gateTalk(w,r,dt){
  const q=delays[w.issue?.kind];if(!q?.gate||w.issue.done)return false
  const i=w.issue,mine=this.crews.find(c=>!c.side&&c.rows.includes(r))
  if(i.t==null){
   i.t=0;i.len=this.between(q.gate);w.filming=i.kind==='camera';this.gateHeld={w,r}
   feed(this,'Row '+(r+1)+' gate · a guest '+q.see+'.'+(mine?.player?'':' '+q.fix),{who:'Load'})
   if(mine?.player)this.tell('Row '+(r+1)+' gate · a guest '+q.see+'. Go to them (click) and sort it out.')
  }
  i.t+=dt
  if(i.t>i.len*(mine?.player?2.2:1.7)+4)this.gateDone(w)
  return !i.done
 },
 gateDone(w){w.issue.done=true;w.filming=false;if(this.gateHeld?.w===w)this.gateHeld=null},
 // ---- In front of the seat: true while they are not ready to sit down.
 stepWait(w,dt){
  const q=delays[w.issue?.kind];if(!q?.step||w.issue.done)return false
  if(w.issue.wait==null){w.issue.wait=this.between(q.step);if(q.see)feed(this,seatName(w.lane*SEATS+w.seat)+' · a guest '+q.see+'.',{who:'Exit'})}
  w.issue.wait-=dt;w.heading=-Math.PI/2;if(w.issue.wait<=0)w.issue.done=true
  return true
 },
 // ---- The talk at a seat, or at a gate, is over.
 talkOver(c,a){
  if(a.id!=null){
   const w=this.gateHeld?.w;if(w?.id===a.id)this.gateDone(w)
   if(this.stray?.w.id===a.id)this.strayHome()
   return
  }
  const x=this.stationTrain?.seats[a.k],p=x?.p,i=p?.issue;if(!i)return
  if(i.kind==='refuses'){p.filming=false;p.item='phone';this.stowItem(p)}
  if(i.kind==='pocket'){p.stop=p.trueStop;p.item='wallet';this.stowItem(p)}
  if(!i.done&&this.random()<(delays[i.kind]?.flees??0))p.issue={kind:'fear'};else i.done=true
  if(this.locked)c.action={kind:'check',k:a.k,t:0,len:1.1}
 },
 // ---- After the check, with a thumb up perhaps already: the phone is out
 // again, or somebody wants off after all. That side's check does not count
 // any more, and its ENABLE is let go of.
 undoStep(){
  const st=this.stationTrain;if(!st||st.v||!this.locked||this.sequence||this.floor<.97)return
  st.seats.forEach((x,k)=>{
   const p=x.p,i=p?.issue;if(!i||i.done||!delays[i.kind]?.undo||p.state!=='seated'||!x.checked)return
   i.at??=this.time+1.5+this.random()*12;if(this.time<i.at)return
   i.done=true;x.checked=false;const phone=i.kind==='again'
   if(phone){p.filming=true;p.item='phone';p.keepsItem=true}else p.issue={kind:'fear'}
   const what=seatName(k)+(phone?' · the phone is out again after the check':' · wants off after all')
   feed(this,what+'. The check there does not count any more.',{who:sideOf(k)?'Exit':'Load'})
   for(const c of this.crews){
    if(!crewSeats(c).includes(k))continue
    c.checked.delete(k)
    if(c.player){this.tell(what+'. Let go of ENABLE and go back to it.');continue}
    if(c.holding)this.releaseEnable(c)
    if(c.signal==='clear')c.signal=null
   }
  })
 },
 // ---- Off the train, and back again for something left in the seat.
 strayStep(dt){
  const o=this.stray
  if(!o){
   const w=this.walkers.find(w=>w.state==='leave'&&w.turnAt!=null&&w.turnAt<this.time);if(!w)return
   w.turnAt=null
   if(this.locked||this.floor<.97||!this.stationTrain||w.z<-5.5)return
   const a=station.aisle(w.from.r);this.stray={w,t:0,run:null,what:pick(['phone','cap','glasses','keys'],this.random())}
   w.toBin=false;go(w,[[a,Math.min(w.z,-2.4)],[a,w.from.z]])
   feed(this,'A guest turns round and heads back to row '+(w.from.r+1)+' for their '+this.stray.what+'.',{who:'Exit'});return
  }
  o.t+=dt
  if(!this.walkers.includes(o.w)){this.stray=null;return}
  // The booth has latched, or the floor moves: nobody goes in there now.
  if((this.locked||this.floor<.97)&&o.w.z<-clearZ){this.strayHome(true);return}
  if(!o.w.path?.length){o.at??=this.time+2.2+this.random()*2.5;o.w.heading=Math.PI/2;if(this.time>o.at)this.strayHome()}
  else if(o.t>25)this.strayHome(true)
 },
 strayHome(empty=false){
  const {w,what}=this.stray;this.stray=null
  const r=w.from.r,a=station.aisle(r)
  go(w,[...w.z>-2.2?[[a,w.z],...offRow(r)]:[],...exitRoute(a)])
  feed(this,empty?'The guest is held back: the '+what+' comes to them at the exit.':'The guest has their '+what+' and is on the way to the exit.',{who:'Exit'})
 },
 // ---- Somebody who needs more time comes up the exit ramp with a companion.
 // Two seats of the rear row stay free for them on the next train.
 rampStep(dt){
  const r=this.ramp,open=this.opened&&!this.closed&&!this.closing&&!this.weatherHold&&this.run&&!this.shutdown,st=this.stationTrain
  if(!r){
   if(!this.issueRate||!open||!this.line)return
   this.rampAt??=this.time+(500+this.random()*3200)/this.issueRate
   if(this.time<this.rampAt||this.walkers.length>40)return
   this.rampAt=null;this.rampGuests();return
  }
  if(r.state==='come'){
   if(r.all.some(w=>w.path.length))return
   r.state='wait';for(const w of r.all)w.heading=Math.PI*.05
   feed(this,'On the exit side · a guest who needs more time to get in has come up the ramp with a companion. Row '+(rampRow+1)+', seats 1 and 2 are theirs on the next train.',{who:'Exit'});return
  }
  const free=()=>{for(const t of this.trains)for(const k of rampSeats)t.seats[k].for=null}
  if(r.state==='wait'){
   if(!open&&!this.evac&&(this.closed||this.closing||this.shutdown)){free();this.ramp=null;for(const w of r.all){w.state='leave';w.slowWalk=w.ramp==='own';go(w,exitRoute(w.x))}return}
   // Kept free from the moment a train comes in.
   if(!st||st.v||this.locked||this.testing||this.noLoad(st)||!open||rampSeats.some(k=>{const x=st.seats[k];return x.out||x.dirty||x.p&&x.p.state==='seated'||this.walkers.some(w=>w.state==='board'&&w.lane===rampRow&&w.seat===k%SEATS)}))return
   for(const [i,k] of rampSeats.entries())st.seats[k].for=r.all[1-i].id
   r.state='car';r.t=st;return
  }
  // Latched before they could get in: they wait for the next one.
  if(r.state==='car'&&(st!==r.t||this.locked)){free();r.state='wait';return}
  if(r.state==='car'){
   if(this.floor<.97||rampSeats.some(k=>st.seats[k].p||st.seats[k].h>.2)||this.comingOut(rampRow)||this.walkers.some(w=>w.state==='leave'&&near(w,rampSpot(0))<1.6))return
   r.state='on';const a=station.aisle(rampRow)
   // The companion takes the inner seat first.
   go(r.all[1],[[a,-2.3],[a,seatZ(1)]]);r.at=this.time;return
  }
  if(st!==r.t||this.locked){free();for(const w of r.all)if(w.state==='ramp')go(w,[[station.aisle(rampRow),-2.3],[rampSpot(w.ramp==='own'?0:1).x,rampSpot(w.ramp==='own'?0:1).z]]);r.all=r.all.filter(w=>w.state==='ramp');r.state=r.all.length===2?'wait':'gone';if(r.state==='gone'){this.ramp=null;for(const w of r.all){w.state='leave';w.slowWalk=true;go(w,[[station.aisle(rampRow),-2.3],...exitRoute(w.x)])}}return}
  const [own,mate]=r.all,sit=(w,i)=>{const x=st.seats[rampSeats[i]];x.p=w;x.for=null;w.state='seated';w.sitT=0;w.lane=rampRow;w.seat=i;this.walkers.splice(this.walkers.indexOf(w),1);this.settleIn(w,x)}
  if(mate.state==='ramp'&&!mate.path.length){mate.heading=-Math.PI/2;if((mate.wait=(mate.wait??1.2)-dt)<0){sit(mate,1);const a=station.aisle(rampRow);go(own,[[a,-2.3],[a,seatZ(0)]])}return}
  // One hand to hold, and as long as it takes.
  if(mate.state!=='ramp'&&own.state==='ramp'&&!own.path.length){own.heading=-Math.PI/2;if((own.wait=(own.wait??7+this.random()*8)-dt)<0){sit(own,0);own.ready+=3;this.ramp=null;feed(this,seatName(rampSeats[0])+' and 2 · both from the ramp sit. The rear row is complete.',{who:'Exit'})}}
 },
 get rampLoading(){const r=this.ramp;return !!r&&(r.state==='on'||r.state==='car'&&this.stationTrain===r.t&&!this.locked)},
 rampGuests(){
  const way=upRamp(),all=[0,1].map(i=>{
   const w={id:700000+Math.floor(this.random()*2e5)*2+i,heightIn:61+Math.floor(this.random()*12),pace:i?1.2:.9,x:way[0][0]+i*.5,z:way[0][1]+i*.4,heading:Math.PI,state:'ramp',ramp:i?'with':'own',joinedAt:this.time,joined:this.line.clock}
   const keep=this.issueRate;this.issueRate=0;this.prepareGuest(w);this.issueRate=keep;w.kg=Math.min(w.kg,88);w.slowWalk=true
   go(w,[...way.slice(1).map(([x,z])=>[x,z-i*.12]),[rampSpot(i).x,rampSpot(i).z]]);w.y=levelAt(w.x,w.z);return w
  })
  this.walkers.push(...all);this.ramp={state:'come',all}
 },
 // How long after their harness and flaps are open somebody gets up.
 riseTime(p){
  const q=delays[p.issue?.kind]?.rise
  if(p.ramp)return p.ramp==='own'?8+this.random()*8:2.5
  if(q&&!p.issue.done){p.issue.done=true;p.shaky=8;return this.between(q)}
  return .2+this.random()*1.3*(p.slow??1)
 },
 // ---- What it all cost: how long the next train hung in the brake for it.
 // What the platform is waiting for at this moment, or null.
 get delayWhy(){
  const st=this.stationTrain;if(!st||st.v)return null
  if(this.ramp?.state==='on'||st.seats.some(x=>x.p?.ramp==='own'&&x.p.state==='riding'))return 'Guest from the ramp'
  if(st.seats.some(x=>x.p?.aidUntil>this.time))return 'First Aid'
  if(st.seats.some(x=>x.stuck))return 'Harness that stayed shut'
  if(st.seats.some(x=>x.dirty))return 'Seat to be cleaned'
  if(this.stray)return 'Guest back at the train'
  if(this.gateHeld)return 'Guest at a gate'
  if(this.crews.some(c=>['off','heavy'].includes(c.task?.kind))||this.reopened)return 'Guest off again, or moved'
  if(this.crews.some(c=>c.action?.kind==='talk'))return 'Guest at the check'
  if(this.walkers.some(w=>w.state==='board'&&w.issue?.wait>0))return 'Guest getting in'
  return null
 },
 holdupStep(dt){
  const why=this.opened&&!this.closed&&this.run&&!this.stopping&&!this.weatherHold&&this.waiting?this.delayWhy:null
  if(why){const q=this.holdups[why]??={n:0,secs:0};q.secs+=dt;if(this.holdWhy!==why)q.n++}
  this.holdWhy=why
 },
 get holdupList(){return Object.entries(this.holdups).map(([text,q])=>({text,...q})).filter(q=>q.secs>1.5).sort((a,b)=>b.secs-a.secs).slice(0,7)},
 delayStep(dt){
  if(this.gateHeld&&!this.lanes[this.gateHeld.r].includes(this.gateHeld.w))this.gateHeld=null
  this.undoStep();this.strayStep(dt);this.rampStep(dt);this.holdupStep(dt)
 }
}
