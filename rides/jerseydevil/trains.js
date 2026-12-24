// How many trains Jersey Devil Coaster runs: any number from one to four, more
// or fewer as the day goes. DOM-free; mixed into the ride like platform.js.
//
// The player: trains come on and go off during the day, and to take one off
// the platform crew is told not to load it. So its riders get off, nobody gets
// on, it goes round once more empty, and behind the platform, where the
// transfer table is, the ride stops and the table takes it to its bay. One
// that comes on goes the same way back.
//
// Estimates (REALISM.md): the booth tells the crew with both arms crossed
// toward the train, answered with a hand up (there is no radio between them);
// a train out of its bay goes round empty once before anybody boards it; and
// when Park Ops asks for more or fewer trains. The control system knows none
// of this: it sees trains on its switches, and which bay has one.
import {radio,feed} from '../../engine/messages.js'
import {L,sAt,xAt,half,onTable,table,marks} from './track.js'
import {parkBack} from './manual.js'

export const bays=[1,2,3,4]
// In its bay behind the shut door.
export const park=(t,n=t.id+1)=>Object.assign(t,{phase:'pre',s:L+sAt(onTable),v:0,lane:table.lanes[n-1],back:parkBack,stored:n,onMark:null})
// duty: 'on'; 'test': on, but it goes round empty first; 'off': nobody loads
// it, and it belongs in its bay. lastLoad: it was being filled as the word
// came, so that ride still goes out.
export function installTrains(s,n=4){
 for(const t of s.trains){Object.assign(t,{duty:t.id<n?'on':'off',lastLoad:false,testFrom:null});if(t.duty==='off')park(t)}
 Object.assign(s,{trainLog:[],sign:null,changeAt:-1e9,tableCall:-1e9,wish:null,crowdSince:null})
}
const list=l=>l.length<2?''+l[0]:l.slice(0,-1).join(', ')+' and '+l.at(-1)
export const trainMethods={
 get inService(){return this.trains.filter(t=>t.duty!=='off')},
 // Wanted on the track and still in a bay, or on its way out of it.
 get goingOn(){return this.trains.find(t=>t.duty!=='off'&&(t.stored||t.lane>0||t.back>0))||null},
 // Told off and not in a bay yet: first the one that is nearest to it.
 get comingOff(){return this.trains.filter(t=>t.duty==='off'&&!t.stored).sort((a,b)=>this.atTable(b)-this.atTable(a)||b.s-a.s)[0]||null},
 get changing(){return this.opened&&!this.shutdown&&!!(this.comingOff||this.goingOn)},
 // No tail of a train at the platform over the table's joint.
 get platformClear(){return !this.platformTrains.some(t=>!(t.lane>0)&&xAt(t.s)-half<table.x0+.15&&xAt(t.s)+half>table.x0)},
 // The train on the table or partly in a bay.
 get crossing(){return this.trains.find(t=>t.stored?t.back<parkBack-.001:t.lane>0||t.back>0)||null},
 // What can be done at the transfer table right now, with the ride stopped:
 // one off, one on, or nothing.
 get tableTask(){
  const off=this.comingOff,on=this.goingOn,table=this.crossing
  if(table)return table.duty==='off'?'off':'on'
  if(off&&this.atTable(off)&&this.platformClear&&!off.seats.some(x=>x.p))return 'off'
  return on&&(this.tableFree||!this.tableHome)&&!this.onTrack.some(t=>['pre','turn'].includes(t.phase))?'on':null
 },
 // Nobody gets on this one.
 noLoad(t){return t.duty!=='on'&&!t.lastLoad},
 // It stands on the table, just before it, or is on its way to a bay.
 atTable(t){return t.lane>0||t.back>0||t.phase==='pre'||t.phase==='turn'&&t.s>marks.entry-12},
 // Nothing on the table or about to roll on to it.
 get tableFree(){return this.tableHome&&!this.onTrack.some(t=>t.phase==='pre'||t.phase==='turn'||t.phase==='station'&&xAt(t.s)-half<table.x0+.15)},
 trainPlace(t){
  if(t.stored)return 'in bay '+t.stored
  if(t.lane>0||t.back>0)return 'on the transfer table'
  return {station:'at the platform',pre:'behind the platform',turn:'coming in',brakes:'in the final brakes',block:'in the block brake',lift:'on the lift',launch:'leaving'}[t.phase]??'on the course'
 },
 // What can be ordered for each train: the booth's list.
 get trainList(){
  return this.trains.map(t=>{
   const n='Train '+(t.id+1)+', '+this.trainPlace(t)+': '
   return {id:t.id,label:n+(t.duty==='off'?t.stored?'put it on':'keep it on after all':t.stored?'leave it in its bay':'take it off')}
  })
 },
 // Why train id cannot change over now, or null.
 trainWhy(id){
  const t=this.trains[id],leaving=t.duty!=='off'
  if(this.shutdown||this.closed)return 'The ride is closed: every train goes into its bay.'
  if(this.opening?.signed&&!this.opened)return 'Park Ops opens the ride first.'
  if(leaving&&this.inService.length<2)return 'One train has to stay on.'
  return null
 },
 // Train id off, or on again. Returns why not, or null.
 orderTrain(id){
  const t=this.trains[id],why=this.trainWhy(id);if(why)return why
  const n='Train '+(id+1)
  this.wish=null
  if(t.duty!=='off'){
   t.duty='off';this.changeAt=this.time
   if(!this.opened){this.redoOpening();return null}
   if(t.stored)return null
   // Whoever sits on it already still gets their ride.
   t.lastLoad=t.phase==='station'&&t.seats.some(x=>x.for!=null||x.p&&x.p.state==='seated'&&!x.p.off)
   this.showCrew(id,'off');feed(this,'Both arms crossed in the booth, toward train '+(id+1)+': '+(t.lastLoad?'this ride still goes, after that nobody loads it.':'nobody loads it any more.')+' The crew answers with a hand up.',{who:'Booth'})
   this.trainLog.push({at:this.time,text:n+' told off'})
   return null
  }
  this.changeAt=this.time
  if(t.stored){t.duty=this.opened?'test':'on';if(!this.opened)this.redoOpening();return null}
  t.duty='on';t.lastLoad=false
  this.showCrew(id,'on');feed(this,'A thumb up from the booth toward train '+(id+1)+': it stays on, the crew loads it again.',{who:'Booth'})
  this.trainLog.push({at:this.time,text:n+' stays on'});return null
 },
 // In the morning another number of trains means other laps and other bars.
 redoOpening(){const o=this.opening;if(!o||o.done)return;o.trains=o.bars=o.cycles=false;this.testCycles=this.lapsLeft},
 // The booth's sign, and the hand of the one who sends the guests in, up for
 // seen.
 showCrew(id,kind){
  this.sign={train:id,kind,at:this.time}
  const c=this.crews.find(c=>c.jobs.includes('group'));if(c&&!c.player)c.nodAt=this.time+1.1
 },
 get signShown(){const q=this.sign;return q&&this.time-q.at<2.6?q:null},
 // ---- What happens to the trains.
 trainStored(t){
  if(this.opened&&t.duty==='on')t.duty='test'
  Object.assign(t,{dispatchedAt:-1e9,enabled:false,auth:null,clear:{},lastLoad:false})
  if(this.opened&&!this.shutdown&&t.duty==='off'){this.changeAt=this.time;this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' in bay '+t.stored+' · '+this.inService.length+' running'})}
 },
 trainOut(t){t.testFrom=this.time;if(this.opened&&t.duty!=='off')this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' out of its bay'})},
 // Back at the platform: round once since it came out, and the crew loads it.
 trainHome(t){
  t.lastLoad=false
  if(t.duty!=='test'||!(t.dispatchedAt>(t.testFrom??0)))return
  t.duty='on';this.changeAt=this.time;this.showCrew(t.id,'on')
  feed(this,'Train '+(t.id+1)+' has been round empty. Thumb up from the booth: the crew loads it.',{who:'Booth'})
  this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' on · '+this.inService.length+' running'})
 },
 // ---- Park Ops looks at the line: fewer trains when it stays short, more
 // when it stays long. Only a wish; the simulated operator follows it.
 wishStep(){
  if(this.time-(this.wishAt??-1e9)<20)return
  this.wishAt=this.time
  const n=this.inService.length,q=this.line
  if(!q||!this.opened||this.closing||this.weatherHold||!this.run||this.changing||this.evac||this.down||this.time-this.changeAt<2700||this.time<1500){this.crowdSince=null;return}
  const w=q.people.length+(q.overflow?.length??0),want=w<short&&n>2?-1:w>long&&n<4?1:0
  if(!want){this.crowdSince=null;return}
  if(this.crowdSince?.want!==want)this.crowdSince={want,at:this.time}
  if(this.wish&&this.time-this.wish.at>1800)this.wish=null
  if(this.time-this.crowdSince.at<900||this.wish)return
  const t=want<0?[...this.inService].sort((a,b)=>b.id-a.id)[0]:this.trains.find(t=>t.duty==='off'&&t.stored)
  this.crowdSince=null;if(!t)return
  this.wish={train:t.id,want,at:this.time}
  radio(this,'Park Ops',want<0?'Jersey Devil, your line has been short for a while. You can go down to '+(n-1)+' trains whenever it suits you.':'Jersey Devil, your line is getting long. Can you put another train on?')
 },
 // ---- The simulated operator's part.
 // While the empty one is on its last lap, nobody is sent after it as long as
 // the rest find room at the platform: whoever is out then waits on a brake.
 heldBack(next){
  if(!this.opened||this.shutdown||next.phase==='launch')return false
  // One comes on: the others come in, as many as fit, and stay.
  if(this.goingOn&&!this.comingOff)return !(this.platformTrains.length>1&&this.onTrack.some(o=>o.phase==='pre'||o.phase==='turn'))
  const t=this.trains.find(t=>t.duty==='off'&&!t.stored&&!t.lane&&t.phase!=='station'&&t.dispatchedAt>0&&!t.seats.some(x=>x.p))
  if(!t||t===next)return false
  return this.onTrack.filter(o=>o!==t&&(o.phase==='station'||o.phase==='pre'||o.phase!=='launch'&&o.s>t.s)).length<=2
 },
 changeAI(){
  if(!this.opened||this.shutdown||this.closed||this.weatherHold)return false
  const d=this.desk,ai=this.ai,f=this.field
  const q=this.wish
  if(q&&this.time-q.at>8&&this.run&&!f){
   this.orderTrain(q.train);ai.wait=2.8;return true
  }
  const mode=()=>{if(d.mode!=='transfer'){this.turn('mode','transfer');ai.wait=1.1}return true}
  // Nothing there for maintenance yet, or not any more: the ride goes on.
  if(!this.run&&!this.tableTask&&this.tableHome)return false
  if(f&&['takeOff','bring'].includes(f.kind)&&!this.run)return mode()
  const off=this.comingOff,on=off?null:this.goingOn,t=off??on
  if(t&&!f&&this.tableCall<this.changeAt){
   this.tableCall=this.time
   radio(this,'Booth','Jersey Devil to Maintenance: train '+(t.id+1)+(off?' comes off. It goes round empty once more, can you meet it at the transfer table?':' comes on. Can you go to the transfer table?'));radio(this,'Maintenance','On my way down there.')
   ai.wait=2;return true
  }
  if(off&&this.atTable(off)&&!off.seats.some(x=>x.p)){
   // The one ahead of it first clears the joint.
   if(!this.platformClear&&off.phase!=='station')return false
   if(this.stationOn){this.press('stationStop');return true}
   if(this.run){if(!this.stopping&&!off.v)this.press('rideStop');return true}
   if(!f)this.sendField('takeOff');return mode()
  }
  if(on){
   if(this.run){
    const out=this.onTrack.filter(t=>t.phase!=='station')
    if(!this.stopping&&this.tableFree&&!this.stationTrain?.auth&&out.length<=Math.max(0,this.onTrack.length-2)&&out.every(t=>['block','course2','brakes'].includes(t.phase))){this.press('rideStop');return true}
    return !!this.stopping
   }
   if(!f)this.sendField('bring');return mode()
  }
  return false
 },
 // Why the ride stands, for the log: a train is changed, or null.
 get changeWhy(){const t=!this.changing||this.latched||this.estopIn?null:this.comingOff??this.goingOn;return t?'Train '+(t.id+1)+(t.duty==='off'?' comes off':' comes on'):null},
 // For the shift report.
 get trainNote(){return list(this.inService.map(t=>t.id+1))}
}
// Guests in line that count as short and as long.
export const short=14,long=150
