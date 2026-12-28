// What the crew finds on a train and maintenance looks at right there in the
// station, and what a rider gets up to on the lift. DOM-free; mixed into the
// ride like platform.js.
//
// None of it is on the PanelView until a switch says so: a knocking wheel, a
// harness that slips back up while it is only latched and a foot flap whose
// lever does not stay down are all found by the attendants. Rates and times
// are game values; how a bad seat is taken out of use is an assumption.
import {feed,radio} from '../../engine/messages.js'
import {firstNotch} from './guests.js'
import {rowOf,beforeRow} from './platform.js'
import {SEATS,RAIL,at,crestS,rowX,seatZ} from './track.js'

const nameOf=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
const crestY=at(crestS).y
// find: what the attendant tells the booth, which calls maintenance.
export const visitKinds={
 wheel:{fix:[15,26],find:q=>'a wheel over row '+(q.r+1)+' knocks as the train rolls in',work:['the tread is good; a cover plate had come loose. It is tight again.','a stone was stuck in the tread. Picked out, the wheel is good.','one bearing is a little warm. Greased, good for today; it is on the list for tonight.']},
 leak:{fix:[12,20],find:q=>'the harness at '+nameOf(q.k).toLowerCase()+' slips back up a click after the latch',work:['a latch pin is worn. The harness is locked down and that seat stays empty until it is changed.']},
 loose:{fix:[10,18],find:q=>'the foot flap lever at '+nameOf(q.k).toLowerCase()+' does not stay down',work:['the spring on the lever is weak. The flaps are pinned shut and that seat stays empty until it is changed.']}
}
export function installVisits(s){s.visit=null;s.filming=null}
export const visitMethods={
 // Maintenance comes to the train in the station.
 callVisit(kind,o){
  const st=this.stationTrain;if(this.visit||!st)return false
  const q={kind,train:st.id,at:this.time,...o},v=visitKinds[kind],[a,b]=v.fix
  q.hereAt=this.time+5+3*this.random();q.fixAt=q.hereAt+a+(b-a)*this.random();q.work=this.choose(v.work)
  q.find=v.find(q);this.visit=q;this.writeUp?.(q)
  radio(this,'Booth','Maintenance to Superman station: '+q.find+'.')
  feed(this,q.find[0].toUpperCase()+q.find.slice(1)+'. The train waits for maintenance.',{who:'Exit'})
  return true
 },
 // Where maintenance works on it.
 visitSpot(q){return q.kind==='wheel'?{x:rowX(q.r)-.2,z:-2.05}:{x:rowX(rowOf(q.k))+beforeRow,z:seatZ(q.k%SEATS)}},
 visitStep(){
  const st=this.stationTrain,q=this.visit
  if(st&&!st.v&&st.knock!=null&&!q&&this.floor>.9){const r=st.knock;st.knock=null;this.callVisit('wheel',{r})}
  // Seen again on a later train, or while maintenance was busy with a wheel.
  else if(st&&!st.v&&this.locked&&!q)for(const kind of ['leak','loose']){const k=st.seats.findIndex(x=>x[kind]?.seen>1);if(k>=0){this.callVisit(kind,{k});break}}
  if(q){
   if(!q.here&&this.time>=q.hereAt)q.here=true
   if(!st||st.id!==q.train||st.v)this.visit=null
   else if(this.time>=q.fixAt){
    this.visit=null
    if(q.kind!=='wheel'){const x=st.seats[q.k];x[q.kind]=null;x.push=1.2;x.flapHung=x.flapOpen=false;x.flapTo=1;if(!x.p){x.out=true;x.outUntil=this.time+420}}
    radio(this,'Maintenance','Superman, '+(q.kind==='wheel'?'the wheels over row '+(q.r+1)+': ':nameOf(q.k).toLowerCase()+': ')+q.work)
   }
  }
  this.filmStep()
 },
 // ---- A worn latch pin: until it is locked the harness slips back up. A weak
 // lever: the flaps come open again. Called for every seat while the train
 // stands.
 creep(x,k,dt){
  if(x.leak&&x.pin===1&&!(x.push>0))x.h=Math.max(.77,x.h-.035*dt)
  if(x.loose&&x.flapTo===1&&x.flap>.9&&!(x.pull>0)){x.loose.t=(x.loose.t??0)+dt;if(x.loose.t>5){
   x.loose.t=0;x.flapHung=true;x.flapTo=0
   // Already checked: whoever did that sees it and goes back.
   if(x.checked){
    x.checked=false
    for(const c of this.crews)if(c.checked.delete(k)&&!c.player){c.offAt=null;if(c.signal==='clear')c.signal=null;if(c.holding)this.releaseEnable(c)}
   }
  }}
 },
 // The attendant's hands have been on it: the first time it is put right
 // again, the second time they know. True once that guest has to change.
 creepSeen(c,k,from,flap){
  const x=this.stationTrain.seats[k],kind=x.leak&&x.lock&&from<firstNotch?'leak':x.loose&&(flap||x.flapHung)?'loose':null;if(!kind)return false
  const q=x[kind];q.seen=(q.seen??0)+1
  if(q.seen<2){const t=nameOf(k)+' · '+(kind==='leak'?'the harness is up again after the latch. Pushed down once more.':'the foot flaps are open again. Shut once more.');feed(this,t,{who:c.side?'Exit':'Load'});if(c.player)this.tell(t);return false}
  if(!this.visit){this.callVisit(kind,{k});if(x.p&&x.p.issue?.kind!=='leak')x.p.issue={kind:'leak'}}
  return !!x.p
 },
 // ---- A rider films on the way up, a phone in one hand: a loose article.
 // The booth sees it on the lift camera and says so.
 filmStep(){
  const q=this.filming
  if(!q){
   const t=this.trains.find(t=>t.phase==='lift'&&t.v>.05&&(at(t.s).y-RAIL)/(crestY-RAIL)>.12);if(!t)return
   const k=t.seats.findIndex(x=>x.p?.issue?.kind==='film'&&!x.p.issue.done);if(k<0)return
   t.seats[k].p.issue.done=true;t.seats[k].p.filming=true
   this.filming={train:t.id,k,at:this.time}
   feed(this,nameOf(k)+' is holding a phone out on the lift.',{who:'Camera'});return
  }
  const t=this.trains[q.train],p=t.seats[q.k].p
  if(!p){this.filming=null;return}
  if(q.told!=null&&this.time-q.told>2.2){p.filming=false;this.filming=null;feed(this,nameOf(q.k)+' has put the phone away.',{who:'Camera'});return}
  // The simulated operator is watching the camera.
  if(this.role!=='operator'&&q.told==null&&this.time-q.at>3.5&&!this.evac)this.announce('phone')
  if(t.phase!=='lift'&&!(t.phase==='stopped'&&t.resume==='lift')){
   p.filming=false;this.filming=null
   // Face down, it does not stay in a hand for long.
   if(this.random()<.4)p.issue={kind:'drop',what:'phone'}
  }
 }
}
