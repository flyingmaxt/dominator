// A restraint that stays shut after UNLOCK HARNESSES. DOM-free; mixed
// into the ride like platform.js.
//
// There is no release at the seat for the crew (the player). First the booth
// sends the release again for that row from the PanelView. If the harness still
// holds, the ride's one battery pack comes from its charger in the booth: it
// is plugged in under the end seat of that row, the same socket as in an evacuation,
// and RELEASE is held until the row lets go. Either way the seat stays empty
// until maintenance has looked at it. How often the PanelView is enough, how many
// tries the crew gives it and every time are game values.
//
// The control system knows no more than its switches tell it: it gave the
// release and the lock is still sensed. What is on the end of the pack's lead
// it does not see.
import {feed} from '../../engine/messages.js'
import {SEATS,P,rowOffset} from './track.js'
import {station,sideSeats} from './platform.js'
import {charger,releaseHold,evacZone as zone} from './evac.js'

export const hmiTries=2                // sends from the PanelView before the pack
const rowOf=k=>Math.floor(k/SEATS),sideOf=k=>sideSeats[1].includes(k%SEATS)
const seatText=k=>'ROW '+(rowOf(k)+1)+' SEAT '+(k%SEATS+1)
const nameOf=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
export function installRelease(s){s.rescue=null}
export const releaseMethods={
 // ---- The seats in the station that did not open with the rest.
 get stuckSeats(){const t=this.stationTrain;return t&&!t.v&&t.unlocked&&!this.locked?t.seats.flatMap((x,k)=>x.stuck&&x.lock?[k]:[]):[]},
 stuckName(k){const x=this.stationTrain?.seats[k];return x?.stuck?.row?'Row '+(rowOf(k)+1):nameOf(k)},
 // The PanelView's release went to a seat that is stuck: whether it did anything
 // shows a moment later.
 sendRelease(ks){
  const st=this.stationTrain
  for(const k of ks){const q=st.seats[k].stuck;q.tries++;q.checkAt=this.time+1.3}
 },
 // The harnesses let go: by the PanelView after all, or by the pack.
 letGo(ks,how){
  const st=this.stationTrain,name=this.stuckName(ks[0])
  for(const k of ks){
   const x=st.seats[k];x.stuck=null;x.lock=false;x.checked=false;x.reopened=this.locked
   x.out=true;x.outUntil=null
  }
  this.event('unlock')
  const text=name+' · '+(how==='hmi'?'opened from the PanelView.':'opened with the battery pack.')+' Closed until maintenance has looked at it.'
  feed(this,text,{who:sideOf(ks[0])?'Exit':'Load'});this.tell(text)
 },
 // ---- Every tick: what the switches say after a release, and the pack.
 releaseStep(){
  const st=this.stationTrain,ks=this.stuckSeats
  if(ks.length){
   st.stuckSince??=this.time
   if(!st.stuckTold&&this.time-st.stuckSince>1.5){
    st.stuckTold=true;const k=ks[0],q=st.seats[k].stuck;for(const k of ks)st.seats[k].stuck.toldAt=this.time
    this.record((q.row?'ROW '+(rowOf(k)+1):seatText(k))+' NOT RELEASED',true)
    feed(this,this.stuckName(k)+' · did not open with the others.',{who:sideOf(k)?'Exit':'Load'})
   }
   const due=ks.filter(k=>st.seats[k].stuck.checkAt<=this.time)
   if(due.length){
    const free=due.filter(k=>{const q=st.seats[k].stuck;q.checkAt=null;return q.hmi!=null&&q.tries>=q.hmi}),shut=due.filter(k=>!free.includes(k))
    if(free.length)this.letGo(free,'hmi')
    if(shut.length){
     const q=st.seats[shut[0]].stuck;this.record((q.row?'ROW '+(rowOf(shut[0])+1):seatText(shut[0]))+' NOT RELEASED',true)
     if(q.tries<hmiTries)this.tell(this.stuckName(shut[0])+' is still locked. Try RELEASE once more.')
    }
   }
   const bad=ks.find(k=>st.seats[k].lock&&st.seats[k].stuck?.tries>=hmiTries&&!st.seats[k].stuck.checkAt)
   if(bad!=null&&!this.rescue&&!this.evac?.pack){
    const name=this.stuckName(bad)
    this.rescue={r:rowOf(bad),k:bad,name,by:null,at:this.time,pack:null,plug:false,open:false,holding:false,hold:0}
    feed(this,name+' · does not open from the PanelView. It takes the battery pack from the booth.',{who:'Exit'})
    this.tell(name+' does not open from the PanelView. It takes the battery pack.')
   }
  }else if(st&&!st.v)st.stuckSince=null
  if(!st)for(const t of this.trains)t.stuckSince=t.stuckTold=null
  const q=this.rescue;if(!q)return
  // Nobody has taken it: the exit attendant goes for it,
  // a little later when the player could.
  if(!q.pack&&q.by==null&&this.time-q.at>(this.role==='operator'?7:2)){
   const free=this.crews.map((c,i)=>i).filter(i=>this.crews[i].side&&!this.crews[i].player).sort((a,b)=>this.crews[b].x-this.crews[a].x)
   if(free.length){q.by=free[0];const c=this.crews[q.by];c.task=null;c.path.length=0;c.signal=null}
  }
  if(!q.pack&&!this.stuckSeats.some(k=>rowOf(k)===q.r)){this.rescue=null;return}
  if(q.holding){if(this.packNear(q.pack?.by)?.id==='release'){q.hold+=this.stepDt;if(q.hold>=releaseHold)this.packDid('release')}else{q.holding=false;q.hold=0}}
 },
 // Beside the end seat of a row in the station, where the socket is.
 socketSpot(r,side=1){return {x:rowOffset(r)+.05,y:P,z:side*1.92}},
 // ---- A finished piece of work with the pack in the station.
 packDid(job,by){
  const q=this.rescue;if(!q)return
  if(job==='take'){q.pack={by};q.by=by;this.event('packTake')}
  if(job==='plug'){q.plug=true;q.side=(by==='op'?this.op:this.crews[by]).z<0?0:1;this.event('plug')}
  if(job==='release'){
   q.holding=false;q.hold=0;q.open=true;this.event('packRelease')
   const ks=this.stuckSeats.filter(k=>rowOf(k)===q.r);if(ks.length)this.letGo(ks,'pack')
  }
  if(job==='unplug'){q.plug=false;this.event('plug')}
  if(job==='hang'){this.event('packTake');this.rescue=null}
 },
 // What the simulated attendant who has gone for the pack does next. True
 // while they are busy with it, or still on their way out of the booth.
 rescueCrew(c){
  const q=this.rescue,i=this.crews.indexOf(c)
  if(!q||q.by!==i){
   if(this.evac||!zone(c))return false
   if(!c.path.length&&!c.action){const at=station.panels[c.panel],h=at.post??at.spot;this.evacGo(c,{...h,zone:0},at.watch)}
   return true
  }
  if(c.action)return true
  c.signal=null;c.task=null;if(c.holding)this.releaseEnable(c)
  const job=!q.pack?{id:'take',spot:charger.spot,face:charger.face,len:1.6}
   :q.open&&!q.plug?{id:'hang',spot:charger.spot,face:charger.face,len:1.4}
   :{id:!q.plug?'plug':q.open?'unplug':'release',spot:this.socketSpot(q.r),face:Math.PI,len:!q.plug?1.8:q.open?1.1:releaseHold}
  if(Math.hypot(c.x-job.spot.x,c.z-job.spot.z)>.14){
   const g=c.goal;if(!c.path.length||!g||Math.hypot(g.x-job.spot.x,g.z-job.spot.z)>.05){c.goal=job.spot;this.evacGo(c,job.spot,job.face)}
   return true
  }
  c.path.length=0;c.heading=job.face
  c.action={kind:'evac',job:job.id,r:q.r,t:0,len:job.len};return true
 },
 // ---- The simulated operator: the seat or row again from the PanelView when an
 // attendant stands there opening and closing a hand, or after a while.
 openStuck(){
  const st=this.stationTrain,k=this.stuckSeats[0];if(k==null)return false
  const q=st.seats[k].stuck,ask=this.crews.find(c=>c.signal==='open'&&c.row===rowOf(k))
  if(this.rescue||q.toldAt==null||q.checkAt||q.tries>=hmiTries)return true
  if(ask?this.time-(ask.signalAt??0)<1.1:this.time-q.toldAt<14)return true
  this.sel={row:rowOf(k),seat:q.row?null:k%SEATS};this.desk.hmiEnable=true;this.releaseSelected();this.desk.hmiEnable=false
  this.ai.wait=1.8;return true
 },
 // ---- The pack wherever it is at work, for the picture and the sound.
 get packWork(){
  const e=this.evac,q=this.rescue
  if(e?.pack)return {by:e.pack.by,side:e.pack.side,plug:e.plug,train:e.train,holding:!!e.holding,hold:e.hold,waiting:e.plug!=null&&e.rows[e.plug]==='on',used:e.rows.filter(r=>r==='open'||r==='off').length/3}
  if(q?.pack)return {by:q.pack.by,side:q.side??1,plug:q.plug?q.r:null,train:this.stationTrain?.id,holding:q.holding,hold:q.hold,waiting:q.plug&&!q.open,used:q.open?.3:0}
  return null
 },
 // ---- The player's hands. by: 'op' or a crew number. What is in reach now.
 packNear(by){
  const q=this.rescue;if(!q||this.evac?.pack)return this.evac?this.evacNear(by):null
  const me=by==='op'?this.op:this.crews[by];if(!me)return null
  const near=(p,d)=>Math.hypot(me.x-p.x,me.z-p.z)<d&&Math.abs((me.y??P)-P)<.6
  if(!q.pack)return near(charger.spot,.95)?{id:'take',label:'Take the battery pack off its charger'}:null
  if(q.pack.by!==by)return null
  if(q.open&&!q.plug)return near(charger.spot,.95)?{id:'hang',label:'Hang the battery pack back on its charger'}:null
  if(!near(this.socketSpot(q.r,me.z<0?-1:1),q.plug?1.7:1.25))return null
  if(!q.plug)return {id:'plug',r:q.r,label:'Plug the battery pack into the row '+(q.r+1)+' car'}
  return q.open?{id:'unplug',r:q.r,label:'Unplug from the row '+(q.r+1)+' car'}:{id:'release',r:q.r,hold:true,label:'Hold RELEASE: open '+q.name.toLowerCase()}
 },
 // Returns why not, or null.
 packUse(by,on=true){
  const q=this.rescue;if(!q||this.evac?.pack)return this.evac?this.evacUse(by,on):null
  if(!on){q.holding=false;q.hold=0;return null}
  const w=this.packNear(by);if(!w)return 'Nothing to do here.'
  if(w.id==='release'){q.holding=true;return null}
  if(w.id==='take'&&q.by!=null&&q.by!==by){const c=this.crews[q.by];c.path.length=0;c.action=null}
  this.packDid(w.id,by);return null
 },
 // The player leaves it to an attendant.
 packToCrew(){
  const q=this.rescue;if(q&&!this.evac?.pack){if(q.pack||q.by!=null)return false;q.at=-1e9;return true}
  return this.sendCrew()
 }
}
