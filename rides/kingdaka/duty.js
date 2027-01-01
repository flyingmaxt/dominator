// The launch operator's job besides the panel: the microphone, the wall phone
// and the ride's log. DOM-free; mixed into the ride like platform.js. The
// words are written for the simulator, not Six Flags' scripts.
import {radio} from '../../engine/messages.js'
import {station,inBooth} from './layout.js'
export const speeches={
 spiel:'Arms down, head back, hold on!',
 rollback:'Riders on the launch track, this is your ride operator. The train did not make it over the top. That is normal on this ride and you are safe. Stay seated with your arms down: you will be launched again in a moment.',
 stay:'Riders on the train, this is your ride operator. The ride has stopped for a moment and you are safe where you are. Stay seated with your arms down. I will keep you posted.',
 delay:'Guests in line for Kingda Ka: the ride is down for a while and we do not have a time yet. You are welcome to wait, or come back later today.',
 open:'Guests in line for Kingda Ka: we are running again. Thank you for waiting.',
 weather:'Guests in line for Kingda Ka: we are holding for the weather and will not run until it has moved away.',
 welcome:'Welcome to Kingda Ka. Sit all the way back, pull your restraint down and fasten the belt. Hats, glasses and phones have to be put away: they will not stay with you on this ride.'
}
const names={spiel:'Launch warning',rollback:'Rollback',stay:'Stay seated',delay:'Delay, to the line',open:'Running again',weather:'Weather hold',welcome:'Welcome'}
const askFor={cabinetsOn:'switch the cabinets on for me, please.',cabinetsOff:'switch the cabinets off and lock out, please.',bring:'bring the trains out of storage, please.',store:'put a train in storage, please.'}
export function installDuty(s){Object.assign(s,{pa:null,paAt:-1e9,paCount:0,downtime:[],down:null,hourly:{},calls:0,reportedDown:false,delayTold:false,wasUp:false})}
export const dutyMethods={
 get stranded(){return this.trains.filter(t=>!t.v&&t.seats.some(x=>x.p)&&(t.phase==='stopped'||t.phase==='settle'||t.phase==='held'&&!this.run))},
 get speechList(){
  const q=[]
  if(this.trains.some(t=>t.rolledBack))q.push('rollback')
  if(this.stranded.length)q.push('stay')
  if(this.weatherHold)q.push('weather');else if(!this.run&&!this.closed)q.push('delay')
  if(this.run&&this.delayTold)q.push('open')
  if(this.launchTrain)q.push('spiel')
  q.push('welcome')
  return [...new Set(q)].map(id=>({id,label:names[id]}))
 },
 announce(id=this.speechList[0].id){
  const text=speeches[id];if(!text)return false
  this.pa={id,text,at:this.time};this.paCount++;this.event('pa')
  if(id==='stay'||id==='rollback')this.paAt=this.time
  if(id==='delay')this.delayTold=true
  if(id==='open')this.delayTold=false
  if(id==='welcome')for(const D of this.docks)if(D.train&&D.parked)for(const x of D.train.seats)if(x.p?.slack>.05)x.p.slack=.05
  return true
 },
 get phoneList(){
  const q=[],f=this.activeFaults.find(f=>f.needsTech&&!(this.wrench&&f.own))
  if(this.opened&&this.down&&!this.down.told)q.push(['down','Report the ride down'])
  if(!this.down&&this.reportedDown)q.push(['up','Report the ride open'])
  if(f)q.push(['eta','Ask maintenance how long'])
  q.unshift(...this.dayCalls)
  return q.map(([id,label])=>({id,label}))
 },
 // Opening, closing and changing trains: what maintenance can take over, and
 // the call that opens or closes the ride.
 get dayCalls(){
  const q=[],o=this.opened?null:this.opening,z=this.shutdown?.done?null:this.shutdown,c=z&&Object.fromEntries(this.closingList.map(k=>[k.id,k.done]))
  if(o?.signed)q.push(['ready','Ready for guests'])
  if(this.changing&&!this.field&&this.tableTask&&this.courseClear)q.push(this.tableTask==='off'?['do:store','Maintenance: put train '+(this.comingOff.id+1)+' away']:['do:bring','Maintenance: bring train '+(this.goingOn.id+1)+' on'])
  if(this.readyToClose)q.push(['closed','Ride closed for the night'])
  if(this.field&&this.field.kind!=='lockOff')q.push(['mine','Maintenance: leave it to me'])
  else if(!this.field){
   if(o?.full&&o.lock&&!o.power)q.push(['do:cabinetsOn','Maintenance: switch the cabinets on'])
   if(o?.full&&o.desk&&!o.train)q.push(this.comingOff?['do:store','Maintenance: put train '+(this.comingOff.id+1)+' in storage']:['do:bring','Maintenance: bring the trains out of storage'])
   if(z&&c.panel&&!(c.cabinets&&c.lock))q.push(['do:cabinetsOff','Maintenance: cabinets off, lock out'])
  }
  return q
 },
 phone(id){
  if(!this.phoneList.some(q=>q.id===id))return false
  this.calls++
  if(id==='down'){this.down.told=this.reportedDown=true;radio(this,'Booth','Kingda Ka to Park Ops: we are down. '+(this.down.why?this.down.why.toLowerCase()+'.':''));radio(this,'Park Ops','Kingda Ka, you are marked down. Let your line know and call me when you reopen.');return true}
  if(id==='up'){this.reportedDown=false;radio(this,'Booth','Kingda Ka to Park Ops: we are open again.');radio(this,'Park Ops','Kingda Ka open, thank you.');return true}
  if(id==='ready')return this.openRide()
  if(id==='closed')return this.closeRide()
  if(id==='mine'){if(!this.cancelField()){this.tell('A train is on its way over the transfer track. They finish that first.');return false}radio(this,'Booth','Maintenance, leave it, I am doing it myself.');radio(this,'Maintenance','All right, Kingda Ka.');return true}
  if(id.startsWith('do:')){
   const kind=id.slice(3);if(!this.sendField(kind))return false
   radio(this,'Booth','Kingda Ka to Maintenance: '+askFor[kind]);radio(this,'Maintenance',{bring:'On my way to the transfer track. I need you in manual mode.',store:'On my way to the transfer track. I need you in manual mode.'}[kind]??'On my way down there.');return true
  }
  const f=this.activeFaults.find(f=>f.needsTech&&!(this.wrench&&f.own))
  radio(this,'Maintenance','Kingda Ka, '+(f.fixAt==null?'give me a moment to look at it.':'about '+Math.max(5,Math.ceil((f.fixAt-this.time)/5)*5)+' seconds.'));return true
 },
 get atPanel(){return inBooth(this.op.x,this.op.z)&&Math.hypot(this.op.x-station.console.x,this.op.z-station.console.z)<.6},
 operatorStep(){},
 logStep(){
  if(this.run)this.wasUp=true
  // Before it opens the ride is not down, it is being opened.
  if(!this.opened)this.wasUp=false
  if(!this.run&&this.wasUp&&!this.down&&!this.closed)this.down={at:this.time,why:this.changeWhy||(this.wantStop?'Maintenance has to go to the track':'')||this.standing[0]?.text||this.history.find(h=>/^RIDE STOPPED|E-STOP PRESSED/.test(h.message)&&this.time-h.at<3)?.message.replace(/^RIDE STOPPED · /,'')||'RIDE STOP'}
  if(this.run&&this.down){this.downtime.push({...this.down,to:this.time});this.down=null}
  if(this.role!=='operator'){
   if(this.stranded.length&&this.time-this.paAt>30)this.announce(this.trains.some(t=>t.rolledBack)?'rollback':'stay')
   if(this.down&&!this.down.told&&this.time-this.down.at>20){this.phone('down');if(!this.stranded.length)this.announce('delay')}
   else if(this.reportedDown&&this.run){this.phone('up');if(this.delayTold)this.announce('open')}
  }
 },
 tally(n){const h=Math.floor(this.hour??0),q=this.hourly[h]??={riders:0,cycles:0};q.riders+=n;q.cycles++},
 get shiftReport(){
  const down=[...this.downtime,...this.down?[{...this.down,to:this.time}]:[]],lost=down.reduce((n,d)=>n+d.to-d.at,0),hours=Math.max(1/60,this.time/3600)
  return {time:this.time,cycles:this.cycles,riders:this.riders,perHour:Math.round(this.riders/hours),dispatches:this.dispatches,interval:this.dispatches>1?(this.lastDispatch-this.firstDispatch)/(this.dispatches-1):null,
   launches:this.launches,rollbacks:this.rollbacks,hourly:Object.entries(this.hourly).map(([h,q])=>({hour:+h,...q})),down,lost,up:Math.max(0,1-lost/Math.max(1,this.time)),
   removed:this.riderStats.removed,found:this.binItems.length+this.lostFound.length,wait:this.stats.served?this.stats.wait/this.stats.served:0,conduct:this.conduct,calls:this.calls,pa:this.paCount,trains:this.trainLog,running:this.trainNote,opened:this.openedAt??null,closed:!!this.shutdown?.done,upkeep:this.wrench?this.upkeepReport:null}
 }
}
