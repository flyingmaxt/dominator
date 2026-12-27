// How many trains Superman runs, one or both, more or fewer as the day goes.
// DOM-free; mixed into the ride like platform.js.
//
// The player's rule for the parks' rides: a train comes on and goes off during
// the day, and to take one off the platform crew is told not to load it. So
// its riders get off, nobody gets on, and it goes round once more empty. Back
// in the safety brake it is one jog away from the transfer track: the ride
// stops, the other train standing in the station, and it is put into storage.
// One that comes on goes the same way back.
//
// Estimates (REALISM.md): the booth tells the crew with both arms crossed
// toward the train, answered with a hand up (there is no radio between them);
// a train out of storage goes round empty once before anybody boards it; and
// when Park Ops asks for one more or one fewer. The control system knows none
// of this: it sees trains on its switches.
import {radio,feed} from '../../engine/messages.js'

// duty: 'on'; 'test': on, but it goes round empty first; 'off': nobody loads
// it, and it belongs into storage. lastLoad: it was being filled as the word
// came, so that ride still goes out.
export function installTrains(s,n=2){
 for(const t of s.trains)Object.assign(t,{duty:t.id<n?'on':'off',lastLoad:false,testFrom:null})
 Object.assign(s,{trainLog:[],sign:null,changeAt:-1e9,tableCall:-1e9,wish:null,crowdSince:null})
}
const kept=t=>t.phase==='storage',sits=t=>t.seats.some(x=>x.p)
// Guests in line that count as short and as long.
export const short=40,long=260
export const trainMethods={
 get inService(){return this.trains.filter(t=>t.duty!=='off')},
 get goingOn(){return this.trains.find(t=>t.duty!=='off'&&['storage','shunt'].includes(t.phase))||null},
 get comingOff(){return this.trains.find(t=>t.duty==='off'&&!kept(t))||null},
 get changing(){return this.opened&&!this.shutdown&&!!(this.comingOff||this.goingOn)},
 // Nobody gets on this one.
 noLoad(t){return !!t&&t.duty!=='on'&&!t.lastLoad},
 // One jog from the transfer track, or on it.
 atTable(t){return ['sfHold','tableHold','shunt'].includes(t.phase)||t.phase==='advance'&&t.to==='table'},
 // What can be done from the transfer panel now, with the ride stopped.
 get tableTask(){
  const off=this.comingOff,on=this.goingOn
  if(off&&this.atTable(off)&&!sits(off))return 'off'
  return on&&(this.stationTrain||on.phase==='shunt')?'on':null
 },
 trainPlace(t){return {storage:'in storage',shunt:'on its way to or from storage',tableHold:'on the transfer track',station:'in the station',sfHold:'in the safety brake',sf:'in the safety brake',advance:'coming in',turn:'coming in',sv:'in the service brake',svHold:'in the service brake',lift:'on the lift',depart:'leaving',entry:'leaving'}[t.phase]??'on the course'},
 // What can be ordered for each train: the booth's list.
 get trainList(){
  return this.trains.map(t=>({id:t.id,label:'Train '+(t.id+1)+', '+this.trainPlace(t)+': '+(t.duty==='off'?kept(t)?'put it on':'keep it on after all':kept(t)?'leave it in storage':'take it off')}))
 },
 // Why train id cannot change over now, or null.
 trainWhy(id){
  const t=this.trains[id],leaving=t.duty!=='off'
  if(this.shutdown||this.closed)return 'The ride is closed: a train goes into storage with the closing.'
  if(this.evac)return 'Not during an evacuation.'
  if(this.opening?.signed&&!this.opened)return 'Park Ops opens the ride first.'
  if(leaving&&this.inService.length<2)return 'One train has to stay on.'
  return null
 },
 // Train id off, or on again. Returns why not, or null.
 orderTrain(id){
  const t=this.trains[id],why=this.trainWhy(id);if(why)return why
  const n='Train '+(id+1);this.wish=null
  if(t.duty!=='off'){
   t.duty='off';this.changeAt=this.time
   if(!this.opened){this.redoOpening(-1);return null}
   if(kept(t))return null
   // Whoever sits on it already still gets their ride.
   t.lastLoad=t.phase==='station'&&(t.seats.some(x=>x.p?.state==='seated'&&!x.p.off)||this.walkers.some(w=>w.state==='board'))
   this.showCrew(id,'off');feed(this,'Both arms crossed in the booth, toward train '+(id+1)+': '+(t.lastLoad?'this ride still goes, after that nobody loads it.':'nobody loads it any more.')+' The crew answers with a hand up.',{who:'Booth'})
   this.trainLog.push({at:this.time,text:n+' told off'});return null
  }
  this.changeAt=this.time
  if(kept(t)){t.duty=this.opened?'test':'on';if(!this.opened)this.redoOpening(1);return null}
  t.duty='on';t.lastLoad=false
  this.showCrew(id,'on');feed(this,'A thumb up from the booth toward train '+(id+1)+': it stays on, the crew loads it again.',{who:'Booth'})
  this.trainLog.push({at:this.time,text:n+' stays on'});return null
 },
 // In the morning another number of trains means other laps, two for each.
 redoOpening(d){const o=this.opening;if(!o||o.done)return;o.train=o.locks=o.cycles=false;this.testCycles=Math.max(1,this.testCycles+2*d)},
 // The booth's sign, and the load attendant's hand, up for seen.
 showCrew(id,kind){this.sign={train:id,kind,at:this.time};const c=this.crews.find(c=>!c.side);if(c&&!c.player)c.nodAt=this.time+1.1},
 get signShown(){const q=this.sign;return q&&this.time-q.at<2.6?q:null},
 // ---- What happens to the trains, looked at every step.
 trainWatch(){
  for(const t of this.trains){
   const was=t.wasAt;t.wasAt=t.phase;if(was===t.phase)continue
   if(t.phase==='storage'&&was){
    if(this.opened&&t.duty==='on')t.duty='test'
    Object.assign(t,{dispatchedAt:-1e9,lastLoad:false})
    if(this.opened&&!this.shutdown&&t.duty==='off'){this.changeAt=this.time;this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' in storage · '+this.inService.length+' running'})}
   }
   if(was==='storage'&&t.phase==='shunt'){t.testFrom=this.time;if(this.opened&&t.duty!=='off')this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' out of storage'})}
   if(t.phase==='depart')t.lastLoad=false
   // Home again: round once since it came out, and the crew loads it.
   if(t.phase==='station'&&t.duty==='test'&&t.dispatchedAt>(t.testFrom??0)){
    t.duty='on';this.changeAt=this.time;this.showCrew(t.id,'on')
    feed(this,'Train '+(t.id+1)+' has been round empty. Thumb up from the booth: the crew loads it.',{who:'Booth'})
    this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' on · '+this.inService.length+' running'})
   }
  }
  this.wishStep()
 },
 // ---- Park Ops looks at the line: one train when it stays short, both when
 // it stays long. Only a wish; the simulated operator follows it.
 wishStep(){
  if(this.time-(this.wishAt??-1e9)<20)return
  this.wishAt=this.time
  const n=this.inService.length,q=this.line
  if(!q||!this.opened||this.closing||this.weatherHold||!this.run||this.changing||this.evac||this.down||this.time-this.changeAt<2700||this.time<1500){this.crowdSince=null;return}
  const w=q.people.length+(q.overflow?.length??0),want=w<short&&n>1?-1:w>long&&n<2?1:0
  if(!want){this.crowdSince=null;return}
  if(this.crowdSince?.want!==want)this.crowdSince={want,at:this.time}
  if(this.wish&&this.time-this.wish.at>1800)this.wish=null
  if(this.time-this.crowdSince.at<900||this.wish)return
  const t=want<0?this.trains[1]:this.trains.find(t=>t.duty==='off'&&kept(t));this.crowdSince=null;if(!t)return
  this.wish={train:t.id,want,at:this.time}
  radio(this,'Park Ops',want<0?'Superman, your line has been short for a while. You can go down to one train whenever it suits you.':'Superman, your line is getting long. Can you put the second train on?')
 },
 // ---- The simulated operator's part.
 // The empty one is on its last lap: nobody is sent after it, the other train
 // stands in the station until it is in storage.
 heldBack(st){
  if(!this.opened||this.shutdown||this.closed)return false
  const off=this.comingOff;return !!off&&off!==st&&!sits(off)&&off.dispatchedAt>this.changeAt&&off.phase!=='storage'
 },
 changeAI(){
  if(!this.opened||this.shutdown||this.closed||this.weatherHold)return false
  const d=this.desk,ai=this.ai,f=this.field,q=this.wish
  if(q&&this.time-q.at>8&&this.run&&!f){this.orderTrain(q.train);ai.wait=2.8;return true}
  // Maintenance is still at the panel, or the track is not home yet.
  if(f&&['store','bring'].includes(f.kind)&&!this.run){if(!d.transferKey){this.turnKey('transferKey',true);ai.wait=1.1}return true}
  if(!this.run&&!this.tableTask)return false
  const off=this.comingOff,on=off?null:this.goingOn,t=off??on;if(!t)return false
  if(!f&&this.tableCall<this.changeAt){
   this.tableCall=this.time
   radio(this,'Booth','Superman to Maintenance: train '+(t.id+1)+(off?' comes off. It goes round empty once more, can you meet it at the transfer panel?':' comes on. Can you go to the transfer panel?'));radio(this,'Maintenance','On my way, Superman.')
   ai.wait=2;return true
  }
  if(this.tableTask!==(off?'off':'on'))return false
  const st=this.stationTrain
  // With the riders of the train before off, and nothing in motion.
  if(this.run&&(st?.v||this.sequence||this.arrival||on&&st.seats.some(x=>x.p?.state==='riding')||this.trains.some(o=>o!==t&&!['station','storage'].includes(o.phase))))return false
  if(this.run){if(!this.stopping)this.press('rideStop');return true}
  if(!f)this.sendField(off?'store':'bring')
  if(!d.transferKey){this.turnKey('transferKey',true);ai.wait=1.1}
  return true
 },
 // Why the ride stands, for the log: a train is changed, or null.
 get changeWhy(){const t=!this.changing||this.latched||this.estopIn?null:this.comingOff??this.goingOn;return t&&this.tableTask?'Train '+(t.id+1)+(t.duty==='off'?' comes off':' comes on'):null},
 // For the shift report.
 get trainNote(){return this.inService.map(t=>t.id+1).join(' and ')}
}
