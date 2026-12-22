// What the crew finds on a train and maintenance looks at right there in the
// station, and what a rider or a guest at the train gets up to. DOM-free;
// mixed into the ride like platform.js.
//
// None of it is on the HMI until a switch says so: a knocking wheel, a vest
// that creeps back up on a leaking cylinder and a buckle that opens when it
// is pulled are all found by the attendants. Rates and times are game values;
// how a leaking seat is shut off is an assumption.
import {feed,radio} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {verify} from './guests.js'
import {station} from './platform.js'
import {SEATS,RAIL,at,crestY,rowOffset,beforeRow} from './track.js'

const rowOf=k=>Math.floor(k/SEATS)
const nameOf=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
// find: what the attendant tells the booth, which calls maintenance.
export const visitKinds={
 wheel:{fix:[15,26],find:q=>'a wheel on the row '+(q.r+1)+' car knocks as the train rolls in',work:['the tread is good; a cover plate had come loose. It is tight again.','a stone was stuck in the tread. Picked out, the wheel is good.','one bearing is a little warm. Greased, good for today; it is on the list for tonight.']},
 leak:{fix:[12,20],find:q=>'the vest at '+nameOf(q.k).toLowerCase()+' creeps back up after the lock',work:['the cylinder is shut off and the vest is pinned down. That seat stays empty until the cylinder is changed.']}
}
export function installUpkeep(s){s.visit=null;s.filming=null;s.leaning=null}
export const upkeepMethods={
 // Maintenance comes to the train in the station.
 callVisit(kind,o){
  const st=this.stationTrain;if(this.visit||!st)return false
  const q={kind,train:st.id,at:this.time,...o},v=visitKinds[kind],[a,b]=v.fix
  q.hereAt=this.time+5+3*this.random();q.fixAt=q.hereAt+a+(b-a)*this.random();q.work=this.choose(v.work)
  q.find=v.find(q);this.visit=q
  radio(this,'Booth','Maintenance to Iron Menace station: '+q.find+'.')
  feed(this,q.find[0].toUpperCase()+q.find.slice(1)+'. The train waits for maintenance.',{who:'Exit'})
  return true
 },
 // Where maintenance works on it.
 visitSpot(q){return q.kind==='wheel'?{x:rowOffset(q.r)-.35,z:2.62}:{x:rowOffset(rowOf(q.k))+beforeRow(rowOf(q.k)),z:Math.max(-1.1,Math.min(1.1,(q.k%SEATS-3)*.62))}},
 upkeepStep(){
  const st=this.stationTrain,q=this.visit
  if(st&&!st.v&&st.knock!=null&&!q&&this.floor>.9){const r=st.knock;st.knock=null;this.callVisit('wheel',{r})}
  // Seen again on a later train, or while maintenance was busy with a wheel.
  else if(st&&!st.v&&this.locked&&!q){const k=st.seats.findIndex(x=>x.leak?.seen>1);if(k>=0)this.callVisit('leak',{k})}
  if(q){
   if(!q.here&&this.time>=q.hereAt)q.here=true
   // Not in the way of somebody still getting off or on at that row.
   if(!st||st.id!==q.train||st.v)this.visit=null
   else if(this.time>=q.fixAt){
    this.visit=null
    if(q.kind==='leak'){const x=st.seats[q.k];x.leak=null;x.push=1.2;if(!x.p){x.out=true;x.outUntil=this.time+420}}
    radio(this,'Maintenance','Iron Menace, '+(q.kind==='wheel'?'the row '+(q.r+1)+' car: ':nameOf(q.k).toLowerCase()+': ')+q.work)
   }
  }
  this.filmStep();this.leanStep();this.pullStops()
 },
 // ---- A guest leans out over the air gate with a train rolling in. What the
 // STATION STOP is for: that train holds, the rest of the ride goes on.
 leanStep(){
  const t=this.trains.find(t=>t.phase==='advance'),q=this.leaning
  if(!q){
   if(!t||!this.issueRate||t.leanAt===this.cycles)return
   t.leanAt=this.cycles
   if(this.random()<.012*this.issueRate)this.leanOver(Math.floor(this.random()*this.lanes.length))
   return
  }
  const gone=this.lanes[q.r][0]!==q.w
  if(q.back){if(gone||this.time-q.back>.8)this.leaning=null;return}
  const stopped=!!this.stationHold||this.estopIn||this.latched
  if(stopped&&t&&Math.abs(t.v)<.05){
   q.stop??=this.time
   if(this.time-q.stop>1.6){q.back=this.time;feed(this,'The guest is back behind the air gate.',{who:'Load'})}
   return
  }
  if(gone||!t){
   if(!stopped&&!gone)noteConduct(this,'slowStop','guest over the air gate with a train rolling in','attendant')
   q.back=this.time;return
  }
  // The simulated load attendant nearest a panel presses it.
  if(!stopped&&this.time-q.at>.7){
   const c=this.crews.find(c=>!c.side&&!c.player)
   if(c&&!c.action&&!c.path.length){c.task=null;c.signal=null;this.reachPanel(c,c.panel,'stationStop')}
  }
 },
 // Once it is safe, an attendant on that side pulls the STATION STOP out.
 pullStops(){
  const id=this.stationStopIn;if(!id||this.leaning||this.time-this.stationHold.at<4)return
  const side=station.panels[id].side,mine=this.crews.filter(c=>c.side===side),c=mine.find(c=>c.panel===id)??mine[0]
  if(!c||c.player||c.action||c.path.length||c.holding)return
  c.task=null;c.signal=null;this.reachPanel(c,id,'stationStop')
 },
 leanOver(r){
  const w=this.lanes[r]?.[0];if(!w||w.path?.length||this.leaning)return false
  this.leaning={w,r,at:this.time}
  feed(this,'Row '+(r+1)+' corral · a guest leans out over the air gate with the train rolling in.',{who:'Load'});return true
 },
 // ---- A vest whose cylinder leaks: locked, it creeps back up until its
 // switch drops out. Called for every seat while the train stands.
 creep(x,dt){if(x.leak&&x.lock&&!(x.push>0))x.h=Math.max(.77,x.h-.035*dt)},
 // The attendant's hands have been on it: the first time it is pushed down
 // again, the second time they know. True once that guest has to change.
 creepSeen(c,k,from){
  const x=this.stationTrain.seats[k];if(!x.leak||!x.lock||from>=verify)return false
  x.leak.seen=(x.leak.seen??0)+1
  if(x.leak.seen<2){const t=nameOf(k)+' · the vest is up again after the lock. Pushed down once more.';feed(this,t,{who:c.side?'Exit':'Load'});if(c.player)this.tell(t);return false}
  if(x.leak.seen>=2&&!this.visit){this.callVisit('leak',{k});if(x.p&&x.p.issue?.kind!=='leak')x.p.issue={kind:'leak'}}
  return true
 },
 // ---- A rider films on the way up, a phone in one hand: a loose article on
 // a dive coaster. The booth sees it on the lift camera and says so.
 filmStep(){
  const q=this.filming
  if(!q){
   const t=this.trains.find(t=>t.phase==='lift'&&t.v>.05&&(at(t.s).y-RAIL)/(crestY-RAIL)>.12);if(!t)return
   const k=t.seats.findIndex(x=>x.p?.issue?.kind==='film'&&!x.p.issue.done);if(k<0)return
   t.seats[k].p.issue.done=true;t.seats[k].p.filming=true
   this.filming={train:t.id,k,at:this.time}
   feed(this,nameOf(k)+' is holding up a phone on the lift.',{who:'Camera'});return
  }
  const t=this.trains[q.train],p=t.seats[q.k].p
  if(!p){this.filming=null;return}
  if(q.told!=null&&this.time-q.told>2.2){p.filming=false;this.filming=null;feed(this,nameOf(q.k)+' has put the phone away.',{who:'Camera'});return}
  // The simulated operator is watching the camera.
  if(this.role!=='operator'&&q.told==null&&this.time-q.at>3.5&&!this.evac)this.announce('phone')
  if(!['lift','crest','hold'].includes(t.phase)){
   p.filming=false;this.filming=null
   if(this.random()<.4)p.issue={kind:'drop',what:'phone'}
  }
 },
 // ---- Somebody in their seat remembers what is still in their pocket: out
 // again, over to the cubbies and back to the same seat, before the lock.
 forgetful(st){
  if(this.locked||this.evac||this.weatherHold)return
  st.seats.forEach((x,k)=>{
   const p=x.p;if(p?.state!=='seated'||p.off||p.issue?.kind!=='forgot'||p.issue.done||x.lock||p.sitT<4.2)return
   p.issue.done=true;x.p=null;x.buckled=false;x.checked=false
   p.state='board';p.item=this.choose(['phone','keys','wallet']);p.keepsItem=false;p.toBin=true
   this.backToBin(p,k);this.walkers.push(p)
   feed(this,nameOf(k)+' · back out to put a '+(p.item==='keys'?'set of keys':p.item)+' in the cubby.',{who:k%SEATS<4?'Load':'Exit'})
  })
 }
}
