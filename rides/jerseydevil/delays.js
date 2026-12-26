// What guests do that costs Jersey Devil Coaster time: at the opening, getting
// in, in the seat, after the check, getting off. A rolling platform swallows
// the small things; what comes late or needs the train to stand makes it wait
// at the end, and the ones behind it close up. DOM-free; mixed into the ride
// like guests.js, whose table of guest issues these join.
//
// The crew sorts everything out in person and with hand signals; the control
// system knows none of it, only bars and buttons. Rates (share of guests at
// the normal setting) and times (s) are game values.
//
// gate: held up at the opening while the grouper talks to them. step: beside
// or half in the car. talk: found at the check, and settled there. open: the
// bar has to come up again. undo: after the check.
import {feed} from '../../engine/messages.js'
import {release} from './track.js'
import {ramp} from './stairs.js'

export const delays={
 hood:{rate:.004,talk:[5,11],see:'has a hood caught under a strap',fix:'The rider leans forward and frees the fabric.'},
 reach:{rate:.003,talk:[6,12],see:'reaches back for a friend',fix:'Both riders face forward and keep hands clear.'},
 refuses:{rate:.003,talk:[9,23],flees:.45,see:'argues about putting a phone away',fix:'The attendant explains the loose article rule.'},
 hesitate:{rate:.005,step:[2,6],see:'hesitates at the moving footplate'},
 row:{rate:.006,gate:[6,16],see:'wants the front car and lets the others go by',fix:'It is whichever car comes next.'},
 party:{rate:.008,gate:[4,11],see:'does not want to ride without the rest of the group',fix:'They sit one behind the other anyway.'},
 stick:{rate:.004,gate:[7,13],see:'is right on the line of the height stick',fix:'Hat off, heels down, measured again: 48 in, just tall enough.'},
 film:{rate:.006,gate:[3,8],see:'comes up filming',fix:'The phone goes into a zipped pocket first.'},
 slow:{rate:.013,step:[3,8]},
 careful:{rate:.012,step:[5,11]},
 shoe:{rate:.006,step:[6,13],see:'loses a shoe getting in'},
 wrong:{rate:.009,step:[1.2,2.8],see:'walks to the wrong car'},
 hair:{rate:.005,talk:[7,14],see:'has long hair hanging loose',fix:'It gets tied back first.'},
 legs:{rate:.011,talk:[5,10],see:'sits too far forward, knees off the pads',fix:'All the way back, feet on the plates.'},
 arms:{rate:.009,talk:[4,9],see:'holds the lap bar up with both hands',fix:'Hands up, breathe out, and down it goes.'},
 ask:{rate:.007,talk:[7,15],see:'does not understand what to do',fix:'Shown by hand, step by step.'},
 nervous:{rate:.008,talk:[12,30],see:'is scared and wants to know how it all works',fix:'The attendant explains it.',flees:.28},
 pocket:{rate:.006,open:true,see:'has something thick in a front pocket, and the lap bar stops short on it'},
 again:{rate:.007,undo:true},
 late:{rate:.003,undo:true},
 dazed:{rate:.018,rise:[3,10]},
 back:{rate:.007}
}
const seatName=k=>'Car '+(k+1)
const pick=(l,u)=>l[Math.min(l.length-1,Math.floor(u*l.length))]
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Where somebody who came up the ramp waits, and the car that stops there.
export const wait=[{x:-5.9,z:2.72},{x:-5.15,z:2.78}],mark=-5.6
const upRamp=()=>[[16,24],[13.3,12],[13.1,5.4],ramp.foot,ramp.top,[-9.4,4.75],[-10.6,3.3],[-9.2,2.7]]
const go=(p,l)=>{p.path=l.map(([x,z])=>({x,z}))}

export function installDelays(s){Object.assign(s,{atGate:null,stray:null,ramp:null,rampAt:null,holdups:[],halted:null})}
export const delayMethods={
 between(q){return q[0]+(q[1]-q[0])*this.random()},
 // How long this one takes for the ordinary things.
 settleTimes(w){const u=this.random(),v=this.random();w.settle=1.4+2.6*u*u*u;w.rise=.1+.5*v+2.2*v**6},
 // ---- At the opening. Nobody passes meanwhile.
 gateTalk(w,c){
  const q=delays[w.issue?.kind];if(!q?.gate||w.issue.done)return false
  w.state='gate';w.train=null;w.seat=null;w.filming=w.issue.kind==='film'
  this.atGate={w,len:this.between(q.gate),t:0};this.walkers.push(w)
  feed(this,'At the opening · a guest '+q.see+'.'+(c?.player?'':' '+q.fix),{who:'Load'});if(c?.player)this.tell('Guest at the opening '+q.see+'. Click them to sort it out.')
  return true
 },
 gateStep(dt){
  const g=this.atGate;if(!g)return
  const c=this.crews.find(c=>c.jobs.includes('group')),w=g.w;g.t+=dt
  if(c&&!c.player&&c.action?.id===w.id)c.heading=Math.atan2(w.x-c.x,w.z-c.z)
  if(!c?.player&&!g.told&&!c.action&&!c.signal&&near(c,w)<2.6){g.told=true;c.action={kind:'talk',id:w.id,t:0,len:g.len}}
  if(!g.done&&g.t>g.len*(c?.player?2.2:1.7)+4)g.done=true
  if(!g.done||c?.action?.kind==='talk')return
  // Now for the next car that is free.
  w.filming=false;w.issue.done=true;const q=this.nextSeat;if(!q&&!this.closed&&!this.weatherHold)return
  this.atGate=null;if(!q){w.state='return';go(w,[[w.x,w.z]]);return}
  Object.assign(w,{state:'board',train:q.t.id,seat:q.k,stage:0,joinedAt:this.time});q.x.for=w.id;this.groupT=0
 },
 // ---- Beside the car: true while they are not ready to step in.
 stepWait(w,dt){
  const q=delays[w.issue?.kind];if(!q?.step||w.issue.done)return false
  if(w.issue.wait==null){w.issue.wait=this.between(q.step);if(q.see)feed(this,seatName(w.seat)+' · a guest '+q.see+'.',{who:'Load'})}
  w.issue.wait-=dt;if(w.issue.wait<=0)w.issue.done=true
  return true
 },
 // ---- In the seat, found at the check: how long the attendant is busy there.
 seatTalk(p,q){
  if(!q.talk||p.issue.talked)return 0
  p.issue.talked=true;return this.between(q.talk)
 },
 talkOver(c,a){
  if(a.id!=null){
   if(this.atGate?.w.id===a.id)this.atGate.done=true
   if(this.stray?.w.id===a.id)this.strayHome()
   return true
  }
  const t=this.trains[a.train],p=t.seats[a.k].p,i=p?.issue
  if(i?.kind==='refuses'){p.filming=false;p.keepsItem=false;p.item=null}
  if(i&&!i.done&&delays[i.kind]?.flees&&this.random()<delays[i.kind].flees)p.issue={kind:'fear'}
  else if(i&&delays[i.kind]?.talk)i.done=true
  if(t.phase==='station')c.action={kind:'check',train:t.id,k:a.k,t:0,len:1.1}
  return true
 },
 // ---- After the check, with the thumbs up already: the phone is out again, or
 // somebody wants off after all. The thumbs do not count any more, and an
 // authorized train takes a STOP.
 undoStep(){
  for(const t of this.platformTrains)for(let k=0;k<t.seats.length;k++){
   const x=t.seats[k],p=x.p,i=p?.issue
   if(!i||i.done||!delays[i.kind]?.undo||p.state!=='seated'||!this.checkers.every(c=>x.checks[c.i]))continue
   i.at??=this.time+1.5+this.random()*12;if(this.time<i.at)continue
   i.done=true;const phone=i.kind==='again'
   if(phone){p.filming=true;p.item='phone';p.keepsItem=true}else p.issue={kind:'fear'}
   for(const c of this.checkers)delete x.checks[c.i]
   t.clear={};for(const c of this.crews)if(c.signal==='clear'&&c.signalTrain===t.id&&!c.player)c.signal=null
   const what=seatName(k)+(phone?' · the phone is out again after the check':' · wants off after all');feed(this,what+'. Its check does not count any more.',{who:'Load'})
   for(const c of this.crews)if(c.player)this.tell(what+'. Go back to it.')
   const c=t.auth&&this.crews.filter(c=>!c.player&&!c.signal&&c.jobs.includes('check')).sort((a,b)=>Math.abs(a.x-this.seatSpot(t,k,0).x)-Math.abs(b.x-this.seatSpot(t,k,0).x))[0]
   if(c){this.recalled=this.time;c.action=null;c.task=null;c.path=[];c.stopFor={done:()=>!this.stationOn||t.phase!=='station'};this.thumb(c,'stop')}
  }
 },
 // ---- A lap bar on a full pocket: once it is up again, out with it.
 pocketStep(){
  for(const t of this.platformTrains)t.seats.forEach((x,k)=>{
   const p=x.p,i=p?.issue;if(i?.kind!=='pocket'||i.done||x.h>.3||p.state!=='seated'||!i.found)return
   i.up??=this.time;if(this.time-i.up<2.6)return
   i.done=true;p.stop=p.trueStop;feed(this,seatName(k)+' · the pocket is empty now. The bar comes down again.',{who:'Load'})
  })
 },
 // ---- Off the train, and back again for something left behind.
 strayStep(dt){
  const o=this.stray
  if(!o){
   const w=this.walkers.find(w=>w.state==='leave'&&w.turnAt!=null&&w.turnAt<this.time);if(!w)return
   w.turnAt=null;const t=this.trains[w.from?.train];if(!t||t.phase!=='station'||w.z>3.1)return
   w.state='back';this.stray={w,t:0,run:this.random()<.3,train:t,k:w.from.k,what:pick(['phone','cap','glasses','keys'],this.random())}
   feed(this,'A guest turns round and heads back to the train for their '+this.stray.what+'.',{who:'Unload'});return
  }
  o.t+=dt;const w=o.w,X=this.seatSpot(o.train,o.k,1).x,gone=o.train.phase!=='station'||o.t>16
  if(!o.met){
   if(gone){this.strayHome();return}
   if(w.z>1.28||Math.abs(w.x-X)>.4)w.path=[{x:Math.max(-14,Math.min(5.4,X)),z:Math.abs(w.x-X)>1.5?1.75:1.25}]
   else{w.path=[];w.heading=Math.PI}
   // At the edge beside a rolling train before anybody has got to them.
   if(w.z<1.5&&o.train.v>.02&&!o.stop){const c=this.crews.filter(c=>!c.player&&!c.signal).sort((a,b)=>near(a,w)-near(b,w))[0];if(c){o.stop=true;c.action=null;c.task=null;c.path=[];c.stopFor={done:()=>!this.stray};this.thumb(c,'stop')}}
   const c=this.crews.filter(c=>c.side&&!c.player&&!c.action&&!c.task&&!c.goal&&!c.signal).sort((a,b)=>near(a,w)-near(b,w))[0]
   if(c&&!this.crews.some(c=>c.task?.kind==='meet'))c.task={kind:'meet',id:w.id}
   if(o.stop&&!o.train.v&&(o.still=(o.still??0)+dt)>4)this.strayHome()
  }
 },
 meetStep(c){
  const o=this.stray;if(!o||o.w.id!==c.task.id||o.met){c.task=null;return}
  if(near(c,o.w)>1.05){this.walk(c,o.w.x+(c.x<o.w.x?-.7:.7),Math.max(1.35,o.w.z));return}
  o.met=true;o.w.path=[];o.w.heading=Math.atan2(c.x-o.w.x,c.z-o.w.z);c.path=[];c.heading=Math.atan2(o.w.x-c.x,o.w.z-c.z);c.task=null
  c.action={kind:'talk',id:o.w.id,t:0,len:4+this.random()*6}
 },
 strayHome(){
  const o=this.stray;if(!o)return
  this.stray=null;o.w.state='leave';this.wayOut(o.w)
  feed(this,'The guest has their '+o.what+' and is on the way to the exit.',{who:'Unload'})
 },
 // ---- Somebody who cannot get into a rolling car comes up the exit ramp with
 // a companion. Two seats one behind the other stay free for them, and the
 // station stands while they get in, and again when they get off.
 rampStep(dt){
  const r=this.ramp,open=this.opened&&!this.closed&&!this.closing&&!this.weatherHold&&this.run
  if(!r){
   if(!this.issueRate||!open||!this.line)return
   this.rampAt??=this.time+this.random()*2600/this.issueRate
   if(this.time<this.rampAt||this.walkers.length>24)return
   this.rampAt=null;this.rampGuests();return
  }
  if(r.state==='come'){
   if(r.all.some(w=>w.path.length))return
   r.state='wait';r.all.forEach(w=>w.heading=Math.PI);feed(this,'At the unload side · a guest who needs the train to stand has come up the exit ramp with a companion.',{who:'Unload'});return
  }
  if(r.state==='wait'){
   if(!open&&!this.weatherHold){this.ramp=null;for(const w of r.all){w.state='leave';this.wayOut(w)}return}
   if(this.weatherHold||this.noMoreRiders)return
   for(const t of this.platformTrains)if(!this.noLoad(t))for(let k=1;k<11;k++){
    const X=this.seatX(t,k),pair=[t.seats[k],t.seats[k+1]]
    if(X<-15.4||X>-13.2||pair.some(x=>x.bypass||x.for!=null||x.out||x.dirty||x.p?.state==='seated'||x.p?.ramp))continue
    r.all.forEach((w,i)=>{w.train=t.id;w.seat=k+i;pair[i].for=w.id});Object.assign(r,{state:'car',t,k});return
   }
   return
  }
  const {t,k}=r,X=this.seatX(t,k)-.6
  if(r.state==='car'){
   if(t.phase!=='station'||[k,k+1].some(q=>t.seats[q].bypass||t.seats[q].p&&X>-7.5||t.seats[q].h>.3&&t.seats[q].lock&&X>-7.5)){this.rampFree();r.state='wait';return}
   if(X<mark-.35)return
   if(t.v>.02||this.stationOn){this.rampStop('getting on');return}
   r.state='on';r.at=this.time
  }
  if(r.state==='on'){
   if(t.phase!=='station'||r.all.some(w=>w.state==='ramp'&&(t.seats[w.seat].bypass||t.seats[w.seat].p||t.seats[w.seat].h>.3&&t.seats[w.seat].lock))){this.rampFree();r.all=r.all.filter(w=>w.state==='ramp');if(r.all.length<2){for(const w of r.all){w.state='leave';this.wayOut(w)}this.ramp=null}else r.state='wait';return}
   // One after the other, slowly, and a hand to hold.
   r.all.forEach((w,i)=>{
    if(w.state!=='ramp')return
    const x=t.seats[k+i],X=this.seatX(t,k+i),to={x:X,z:near(w,{x:X,z:.77})<1.3?.77:1.75},d=near(w,to)
    if(i&&r.all[0].state==='ramp'&&w.z<1.8)return
    if(d>.06){const v=Math.min(1,(i?.9:.5)*dt/d);w.heading=Math.atan2(to.x-w.x,to.z-w.z);w.x+=(to.x-w.x)*v;w.z+=(to.z-w.z)*v;return}
    if(to.z>1){w.z=1.7;return}
    if(t.v>.02||x.h>.3)return
    w.wait=(w.wait??(i?1:5+this.random()*7))-dt;if(w.wait>0)return
    x.p=w;x.for=null;w.state='seated';w.sitT=0;w.settle=3;this.walkers.splice(this.walkers.indexOf(w),1)
   })
   if(r.all.every(w=>w.state!=='ramp')){this.ramp=null;feed(this,'Both sit. The station can go on.',{who:'Unload'})}
  }
 },
 rampFree(){for(const w of this.ramp.all){const x=this.trains[w.train]?.seats[w.seat];if(x?.for===w.id)x.for=null;w.path=[{...wait[w.ramp==='with'?1:0]}]}},
 rampStop(why){
  if(!this.stationOn||this.crews.some(c=>c.stopFor?.ramp))return
  const c=this.crews.find(c=>c.jobs.includes('open')&&!c.player)??(this.crews.some(c=>c.player&&c.side)?null:this.crews.find(c=>c.side&&!c.player))
  this.rampWhy=why
  if(!c){if(!(this.time-(this.rampTold??-99)<9)){this.rampTold=this.time;this.tell('The guest from the ramp needs the train to stand for '+why+': signal STOP (X), and the thumb (H) when they are done.')}return}
  c.action=null;c.task=null;c.path=[];c.goal=null
  c.stopFor={ramp:true,done:()=>why==='getting on'?!this.ramp||this.ramp.state==='wait':!this.platformTrains.some(t=>t.seats.some(x=>x.p?.ramp&&x.p.state==='riding'))}
  this.thumb(c,'stop')
 },
 rampGuests(){
  const way=upRamp(),all=[0,1].map(i=>{
   const w={id:700000+Math.floor(this.random()*2e5)*2+i,heightIn:61+Math.floor(this.random()*12),pace:i?1.2:.9,x:way[0][0]+i*.5,z:way[0][1]+i*.4,heading:Math.PI,state:'ramp',ramp:i?'with':'own',joinedAt:this.time,joined:this.line.clock}
   const keep=this.issueRate;this.issueRate=0;this.prepareGuest(w);this.issueRate=keep;w.settle=3;go(w,[...way.slice(1).map(([x,z])=>[x+i*.55,z]),[wait[i].x,wait[i].z]]);return w
  })
  this.walkers.push(...all);this.ramp={state:'come',all}
 },
 // Riding back in: the station stands for them once their bar is up.
 // The player on the unload side has to stop it for them.
 get rampSoon(){
  const r=this.ramp;if(r?.state==='car'&&this.seatX(r.t,r.k)-.6>mark-1.6)return true
  return this.platformTrains.some(t=>t.seats.some((x,k)=>x.p?.ramp==='own'&&x.p.state==='riding'&&x.h<.5&&this.seatX(t,k)>release.from+1.5))
 },
 rampOff(){
  for(const t of this.platformTrains)for(let k=0;k<t.seats.length;k++){
   const x=t.seats[k],p=x.p;if(p?.ramp!=='own'||p.state!=='riding'||x.h>.3||this.seatX(t,k)<release.from+3)continue
   if(this.stationOn)this.rampStop('getting off')
  }
 },
 // ---- What it all cost: how often the station stood for guests, and how long
 // trains waited at the end of the platform. For the shift report.
 get standWhy(){
  const r=this.ramp?.state
  return r==='car'||r==='on'||this.platformTrains.some(t=>t.seats.some(x=>x.p?.ramp&&x.p.state==='riding'))?'Guest from the ramp, '+(this.rampWhy??'getting on'):this.over?'Guest at the rail':this.stray?'Guest back at the train':this.platformTrains.some(t=>t.seats.some(x=>x.p?.aidUntil>this.time))?'Guest unwell':this.time-(this.recalled??-99)<8?'Phone out or wants off after the check':this.crews.some(c=>c.signal==='open'||c.task?.close!=null&&c.task.kind!=='shut')?'Lap bar opened again':null
 },
 holdupStep(){
  const day=this.opened&&!this.closed&&this.run
  if(day&&!this.stationOn&&!this.weatherHold&&!this.tableTask){const h=this.halted??={at:this.time,why:null};h.why??=this.standWhy}
  else if(this.halted){const h=this.halted;this.halted=null;if(h.why&&day)this.holdups.push({at:h.at,why:h.why,secs:this.time-h.at})}
  for(const t of this.trains){
   if(day&&t.phase==='station'&&t.waiting){const e=t.endWait??={at:this.time,lift:0,secs:0,last:this.time};const d=this.time-e.last;e.last=this.time;e.secs+=d;if(this.inhibitsOf(t)[0]==='LIFT OCCUPIED')e.lift+=d}
   else if(t.endWait){const e=t.endWait;t.endWait=null;if(e.secs>1.5&&day)this.holdups.push({at:e.at,end:true,why:e.lift>e.secs/2?'lift not clear':'not ready',secs:e.secs})}
  }
 },
 get holdupList(){
  const m=new Map();for(const h of this.holdups){const text=h.end?'Trains waiting at the end, '+h.why:'Station stopped: '+h.why.replace(/^./,c=>c.toLowerCase()),q=m.get(text)??{text,n:0,secs:0};q.n++;q.secs+=h.secs;m.set(text,q)}
  return [...m.values()].sort((a,b)=>b.secs-a.secs).slice(0,7)
 },
 // A raised arm that somebody else's all clear took down goes up again.
 armsUp(){for(const c of this.crews)if(c.stopFor&&!c.signal&&!c.action&&!c.goal&&!c.player){if(c.stopFor.done())c.stopFor=null;else this.thumb(c,'stop')}},
 delayStep(dt){this.armsUp();this.gateStep(dt);this.undoStep();this.pocketStep();this.strayStep(dt);this.rampStep(dt);this.rampOff();this.holdupStep()}
}
