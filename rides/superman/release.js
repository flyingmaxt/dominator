// A restraint that stays shut after UNLOCK HARNESS. DOM-free; mixed into the
// ride like platform.js.
//
// First the booth unlocks that row once more. If the harness still holds, an
// attendant takes the release keys from their hooks in the booth: the
// operators' video describes two of them, one for the lock pins and one for
// the vest, both used at the seat. Either way the seat stays empty until
// maintenance has looked at it. How often a second UNLOCK is enough, how many
// tries the crew gives it and every time are game values.
//
// The control system knows no more than its switches tell it: it gave the
// release and the lock is still sensed. What the keys do it only sees as a
// harness that has come open.
import {feed} from '../../engine/messages.js'
import {SEATS,P} from './track.js'
import {station,rowOf,sideOf,beforeRow} from './platform.js'
import {kit,evacZone as zone} from './evac.js'

export const deskTries=2                // UNLOCKs before the keys
const nameOf=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1),seatText=k=>nameOf(k).toUpperCase()
export function installRelease(s){s.rescue=null}
export const releaseMethods={
 // ---- The seats in the station that did not open with the rest.
 get stuckSeats(){const t=this.stationTrain;return t&&!t.v&&t.unlocked&&!this.locked?t.seats.flatMap((x,k)=>x.stuck&&x.lock?[k]:[]):[]},
 stuckName(k){const x=this.stationTrain?.seats[k];return x?.stuck?.row?'Row '+(rowOf(k)+1):nameOf(k)},
 // Another UNLOCK went to a seat that is stuck: whether it did anything shows
 // a moment later.
 sendRelease(ks){
  const st=this.stationTrain
  for(const k of ks){const q=st.seats[k].stuck;q.tries++;q.checkAt=this.time+1.3}
 },
 // The harnesses let go: from the desk after all, or with the keys.
 letGo(ks,how){
  const st=this.stationTrain,name=this.stuckName(ks[0])
  for(const k of ks)Object.assign(st.seats[k],{stuck:null,cmd:0,checked:false,out:true,outUntil:null,flapOpen:true})
  this.event('unlock')
  const text=name+' · '+(how==='desk'?'opened after all.':'opened with the release keys.')+' Closed until maintenance has looked at it.'
  feed(this,text,{who:sideOf(ks[0])?'Exit':'Load'});this.tell(text)
 },
 // ---- Every tick: what the switches say after a release, and the keys.
 releaseStep(){
  const st=this.stationTrain,ks=this.stuckSeats
  if(ks.length){
   st.stuckSince??=this.time
   if(!st.stuckTold&&this.time-st.stuckSince>1.5){
    st.stuckTold=true;const k=ks[0],q=st.seats[k].stuck;for(const k of ks)st.seats[k].stuck.toldAt=this.time
    this.record((q.row?'ROW '+(rowOf(k)+1):seatText(k))+' HARNESS NOT UNLOCKED',true)
    feed(this,this.stuckName(k)+' · did not open with the others.',{who:sideOf(k)?'Exit':'Load'})
   }
   const due=ks.filter(k=>st.seats[k].stuck.checkAt<=this.time)
   if(due.length){
    const free=due.filter(k=>{const q=st.seats[k].stuck;q.checkAt=null;return q.desk!=null&&q.tries>=q.desk}),shut=due.filter(k=>!free.includes(k))
    if(free.length)this.letGo(free,'desk')
    if(shut.length){
     const q=st.seats[shut[0]].stuck;this.record((q.row?'ROW '+(rowOf(shut[0])+1):seatText(shut[0]))+' HARNESS NOT UNLOCKED',true)
     if(q.tries<deskTries)this.tell(this.stuckName(shut[0])+' is still locked. Hold its row and UNLOCK once more.')
    }
   }
   const bad=ks.find(k=>st.seats[k].lock&&st.seats[k].stuck?.tries>=deskTries&&!st.seats[k].stuck.checkAt)
   if(bad!=null&&!this.rescue&&!this.evac?.pack){
    const name=this.stuckName(bad)
    this.rescue={r:rowOf(bad),k:bad,name,by:null,at:this.time,pack:null,pins:false,open:false,holding:false,hold:0}
    feed(this,name+' · does not open from the desk. It takes the release keys from the booth.',{who:'Exit'})
    this.tell(name+' does not open from the desk. It takes the release keys.')
   }
  }else if(st&&!st.v)st.stuckSince=null
  if(!st)for(const t of this.trains)t.stuckSince=t.stuckTold=null
  const q=this.rescue;if(!q)return
  // Nobody has taken them: the exit attendant goes, a little later when the
  // player could.
  if(!q.pack&&q.by==null&&this.time-q.at>(this.role==='operator'?7:2)){
   const free=this.crews.map((c,i)=>i).filter(i=>this.crews[i].side&&!this.crews[i].player).sort((a,b)=>this.crews[b].x-this.crews[a].x)
   if(free.length){q.by=free[0];const c=this.crews[q.by];c.task=null;c.path.length=0;c.signal=null}
  }
  if(!q.pack&&!this.stuckSeats.some(k=>rowOf(k)===q.r))this.rescue=null
 },
 // In front of the seat, or of the row's middle, where the keys go in.
 socketSpot(r){const q=this.rescue;return {...this.seatSpot(q&&!this.stationTrain?.seats[q.k].stuck?.row?q.k:r*SEATS+1,1),y:P}},
 // ---- A finished piece of work with the keys in the station.
 toolDid(job,by){
  const q=this.rescue;if(!q)return
  if(job==='take'){q.pack={by};q.by=by;this.event('packTake')}
  if(job==='pinKey'){q.pins=true;this.event('relKey')}
  if(job==='vestKey'){
   q.open=true;this.event('relKey')
   const ks=this.stuckSeats.filter(k=>rowOf(k)===q.r);if(ks.length)this.letGo(ks,'keys')
  }
  if(job==='hang'){this.event('packTake');this.rescue=null}
 },
 // What the simulated attendant who has gone for the keys does next. True
 // while they are busy with it, or still on their way out of the booth.
 rescueCrew(c){
  const q=this.rescue,i=this.crews.indexOf(c)
  if(!q||q.by!==i){
   if(this.evac||!zone(c))return false
   if(!c.path.length&&!c.action){const at=station.panels[c.panel];this.evacGo(c,{...at.spot,zone:0},at.watch)}
   return true
  }
  if(c.action)return true
  c.signal=null;c.task=null;if(c.holding)this.releaseEnable(c)
  const job=!q.pack?{id:'take',spot:kit.spot,face:kit.face,len:1.4}
   :q.open?{id:'hang',spot:kit.spot,face:kit.face,len:1.2}
   :{id:q.pins?'vestKey':'pinKey',spot:this.socketSpot(q.r),face:-Math.PI/2,len:2.2}
  if(Math.hypot(c.x-job.spot.x,c.z-job.spot.z)>.14){
   const g=c.goal;if(!c.path.length||!g||Math.hypot(g.x-job.spot.x,g.z-job.spot.z)>.05){c.goal=job.spot;this.evacGo(c,job.spot,job.face)}
   return true
  }
  c.path.length=0;c.heading=job.face
  c.action={kind:'evac',job:job.id,r:q.r,t:0,len:job.len};return true
 },
 // ---- The simulated operator: UNLOCK for that row again when an attendant
 // stands there opening and closing a hand, or after a while.
 openStuck(){
  const st=this.stationTrain,k=this.stuckSeats[0];if(k==null)return false
  const q=st.seats[k].stuck,ask=this.crews.find(c=>c.signal==='open'&&c.row===rowOf(k))
  if(this.rescue||q.toldAt==null||q.checkAt||q.tries>=deskTries)return true
  if(ask?this.time-(ask.signalAt??0)<1.1:this.time-q.toldAt<14)return true
  this.rowPress(rowOf(k),'unlockHarness')
  this.ai.wait=1.8;return true
 },
 // ---- The crank and the keys wherever they are at work, for the picture and
 // the sound.
 get packWork(){
  const e=this.evac,q=this.rescue
  if(e?.pack)return {by:e.pack.by,kind:'evac',train:e.train,row:this.evacRow,holding:!!e.holding,hold:e.hold}
  if(q?.pack)return {by:q.pack.by,kind:'keys',train:this.stationTrain?.id,row:q.r,holding:false,hold:0}
  return null
 },
 // ---- The player's hands. by: 'op' or a crew number. What is in reach now.
 packNear(by){
  const q=this.rescue;if(!q||this.evac?.pack)return this.evac?this.evacNear(by):null
  const me=by==='op'?this.op:this.crews[by];if(!me)return null
  const near=(p,d)=>Math.hypot(me.x-p.x,me.z-p.z)<d&&Math.abs((me.y??P)-P)<.6
  if(!q.pack)return near(kit.spot,.95)?{id:'take',label:'Take the release keys off their hook'}:null
  if(q.pack.by!==by)return null
  if(q.open)return near(kit.spot,.95)?{id:'hang',label:'Hang the release keys back up'}:null
  if(!near(this.socketSpot(q.r),1.3)&&!near({x:this.socketSpot(q.r).x,z:-this.socketSpot(q.r).z},1.3))return null
  return q.pins?{id:'vestKey',r:q.r,label:'Vest key: open '+q.name.toLowerCase()}:{id:'pinKey',r:q.r,label:'Pin key: free the lock pins of '+q.name.toLowerCase()}
 },
 // Returns why not, or null.
 packUse(by,on=true){
  const q=this.rescue;if(!q||this.evac?.pack)return this.evac?this.evacUse(by,on):null
  if(!on)return null
  const w=this.packNear(by);if(!w)return 'Nothing to do here.'
  if(w.id==='take'&&q.by!=null&&q.by!==by){const c=this.crews[q.by];c.path.length=0;c.action=null}
  this.toolDid(w.id,by);return null
 },
 // The player leaves it to an attendant.
 packToCrew(){
  const q=this.rescue;if(q&&!this.evac?.pack){if(q.pack||q.by!=null)return false;q.at=-1e9;return true}
  return this.sendCrew()
 }
}
export {beforeRow}
