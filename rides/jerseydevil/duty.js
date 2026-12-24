// The operator's job besides the panel: the microphone, the booth phone and
// the ride's log (riders by the hour, downtime). DOM-free; mixed into the ride
// like platform.js.
//
// The words are written for the simulator, not Six Flags' scripts. The phone
// reaches Park Ops and maintenance; the platform crew is never on it: hand
// signals only.
import {radio} from '../../engine/messages.js'
import {station} from './platform.js'
export const speeches={
 stay:'Riders on the train, this is your ride operator. The ride has stopped for a moment and you are safe where you are. Stay seated and keep your hands inside the train. I will keep you posted.',
 evac:'Riders on the train, this is your ride operator. The train is staying where it is, so we are going to walk you off. Keep your lap bar down until an attendant opens it for you, one car at a time from the front. Then step out to your right and follow the walkway, one hand on the rail.',
 delay:'Guests in line for the Jersey Devil Coaster: the ride is down for a while and we do not have a time yet. You are welcome to wait, or come back later today.',
 change:'Guests in line for the Jersey Devil Coaster: we are changing the number of trains. That takes a few minutes, then we go on.',
 open:'Guests in line for the Jersey Devil Coaster: we are running again. Thank you for waiting.',
 weather:'Guests in line for the Jersey Devil Coaster: we are holding for the weather and will not run until it has moved away.',
 rolling:'Welcome to the Jersey Devil Coaster. The train keeps moving while you get on. Wait behind the railing until the attendant sends you, walk straight to your seat, sit down and leave the lap bar up: an attendant brings it down and locks it. Hats, glasses and phones have to be put away.',
 clear:'Welcome back, riders. Stay seated until your lap bar is up, then step off to your right and keep walking to the exit.',
 stop:'We have stopped the train for a moment. Everybody please stay where you are until it moves again.',
 send:'Hold on, sit back and enjoy your ride on the Jersey Devil Coaster.'
}
const names={stay:'Stay seated',evac:'Walking you off',delay:'Delay, to the line',change:'Changing trains',open:'Running again',weather:'Weather hold',rolling:'Moving train',clear:'Welcome back',stop:'Train stopped',send:'Send-off'}
const askFor={cabinetsOn:'switch the cabinets on for me, please.',cabinetsOff:'switch the cabinets off and lock out in the power room, please.',look:'go round the brakes and look along the lift, please.',bring:'bring the trains out of the bays, please.',store:'put the trains away, please.',takeOff:'meet the train we take off at the transfer table and put it in its bay, please.',putOn:'put another train on for us, please.'}
const answer={look:'On my way out. RIDE MODE on MANUAL, please. You will see each E-stop come in, and I run the chain empty from the lift panel.',bring:'On my way. With the ride stopped give me RIDE MODE on TRANSFER.',store:'On my way. With the ride stopped give me RIDE MODE on TRANSFER.',takeOff:'On my way to the table. When it stands behind the platform, stop the ride and give me RIDE MODE on TRANSFER.',putOn:'On my way to the table. When it is free, stop the ride and give me RIDE MODE on TRANSFER.'}
export function installDuty(s){Object.assign(s,{pa:null,paAt:-1e9,paCount:0,downtime:[],down:null,hourly:{},calls:0,reportedDown:false,delayTold:false,wasUp:false,evac:null,due:null,evacTold:-1e9,evacuated:0,evacLog:[]})}
export const dutyMethods={
 // Trains standing with riders where they cannot get off.
 get stranded(){return this.trains.filter(t=>t.phase!=='station'&&!t.v&&t.unease>0)},
 // ---- The microphone. The first is what the moment asks for.
 get speechList(){
  const q=[],st=this.stationTrain
  if(this.evacDue&&!(this.evacTold>this.major.callAt)||this.evac&&!this.evac.told)q.push('evac')
  if(this.stranded.length)q.push('stay')
  if(this.weatherHold)q.push('weather')
  else if(!this.run&&!this.closed&&this.opened)q.push(...this.down?.change||this.changeWhy?['change','delay']:['delay'])
  if(this.run&&this.delayTold)q.push('open')
  if(this.run&&!this.stationOn&&st?.seats.some(x=>x.p))q.push('stop')
  if(this.platformTrains.some(t=>t.seats.some(x=>x.p?.state==='riding')))q.push('clear')
  if(this.toSend?.auth||this.trains.some(t=>t.phase==='launch'))q.push('send')
  q.push('rolling')
  return q.map(id=>({id,label:names[id]}))
 },
 announce(id=this.speechList[0].id){
  const text=speeches[id];if(!text)return false
  this.pa={id,text,at:this.time};this.paCount++;this.event('pa');if(!this.opened)this.opening.pa=true
  if(id==='stay'||id==='evac')this.paAt=this.time
  if(id==='evac'){this.evacTold=this.time;if(this.evac)this.evac.told=true}
  if(id==='delay'||id==='change')this.delayTold=true
  if(id==='open')this.delayTold=false
  return true
 },
 // ---- The booth phone: only the calls that make sense now.
 get phoneList(){
  const q=[],f=this.activeFaults.find(f=>f.needsTech)
  if(this.evacDue)q.push(['evac','Ask Park Ops for an evacuation'])
  if(this.evac?.ok&&!this.evac.counted)q.push(['count','Head count to Park Ops: '+this.evac.out+' of '+this.evac.n])
  if(this.down&&!this.down.told)q.push(['down','Report the ride down'])
  if(!this.down&&this.reportedDown)q.push(['up','Report the ride open'])
  if(f)q.push(['eta','Ask maintenance how long'])
  return [...this.dayCalls,...q].map(([id,label])=>({id,label}))
 },
 // Opening and closing: what maintenance can take over, and the call that opens
 // or closes the ride.
 get dayCalls(){
  const q=[],o=this.opened?null:this.opening,z=this.shutdown?.done?null:this.shutdown,c=z&&Object.fromEntries(this.closingList.map(k=>[k.id,k.done]))
  if(o?.signed)q.push(['ready','Ready for guests'])
  if(this.readyToClose)q.push(['closed','Ride closed for the night'])
  if(this.field&&this.field.kind!=='lockOff')q.push(['mine','Maintenance: leave it to me'])
  else if(!this.field){
   if(o?.full&&o.lock&&!o.power)q.push(['do:cabinetsOn','Maintenance: switch the cabinets on'])
   if(o?.full&&o.desk&&!(o.lift&&['lift','block','brakes'].every(k=>o.seen[k])))q.push(['do:look','Maintenance: check the brakes and the lift'])
   if(o?.full&&o.desk&&(this.storedTrains||!this.tableHome))q.push(['do:bring','Maintenance: bring the trains out'])
   if(this.changing)q.push(this.comingOff?['do:takeOff','Maintenance: put train '+(this.comingOff.id+1)+' in its bay']:['do:bring','Maintenance: bring train '+(this.goingOn.id+1)+' out'])
   if(z&&this.desk.power&&!c.store)q.push(['do:store','Maintenance: put the trains away'])
   if(z&&!this.desk.powerKey&&!(c.cabinets&&c.lock))q.push(['do:cabinetsOff','Maintenance: cabinets off, lock out'])
  }
  return q
 },
 phone(id){
  if(!this.phoneList.some(q=>q.id===id))return false
  this.calls++
  if(id==='ready')return this.openRide()
  if(id==='closed')return this.closeRide()
  if(id==='mine'){this.cancelField();radio(this,'Booth','Jersey Devil to Maintenance: leave it, I have it.');radio(this,'Maintenance','All right, it is yours.');return true}
  if(id.startsWith('do:')){
   const kind=id.slice(3);if(!this.sendField(kind))return false
   const said=kind==='bring'&&this.opened?'putOn':kind
   radio(this,'Booth','Jersey Devil to Maintenance: '+askFor[said]);radio(this,'Maintenance',answer[said]??'On my way down there.');return true
  }
  if(id==='evac')return this.askEvac()
  if(id==='count'){this.reportCount();return true}
  if(id==='down'){
   this.down.told=this.reportedDown=true
   radio(this,'Booth',this.down.change?'Jersey Devil to Park Ops: we are stopped for a few minutes, '+this.down.why.toLowerCase()+' at the transfer table.':'Jersey Devil to Park Ops: we are down. '+(this.down.why?this.down.why.toLowerCase()+'.':''))
   radio(this,'Park Ops',this.down.change?'Thank you, Jersey Devil. Let your line know and call me when you run again.':'Jersey Devil, you are marked down. Let your line know and call me when you reopen.');return true
  }
  if(id==='up'){this.reportedDown=false;radio(this,'Booth','Jersey Devil to Park Ops: we are open again.');radio(this,'Park Ops','Jersey Devil open, thank you.');return true}
  const f=this.activeFaults.find(f=>f.needsTech)
  radio(this,'Maintenance','Jersey Devil, '+(f.key&&f.fixAt==null&&f.here&&this.desk.prosafe?'I need the PROSAFE KEY before I can start: turn it OFF and I take it.':f.verdict&&f.fixAt==null?'nothing happens before your riders are off that train and your crew is off the track.':f.fixAt==null?'give me a moment to look at it.':'about '+Math.max(5,Math.ceil((f.fixAt-this.time)/5)*5)+' seconds.'));return true
 },
 // The panel is in reach from the operator's spot.
 standFor(){return Math.hypot(this.op.x-station.console.x,this.op.z-station.console.z)<.5},
 operatorStep(){},
 // ---- The log.
 logStep(){
  if(!this.opened)return
  if(this.run)this.wasUp=true
  const change=this.activeFaults.length?null:this.changeWhy
  if(!this.run&&this.wasUp&&!this.down&&!this.closed)this.down={at:this.time,change:!!change,why:this.activeFaults[0]?.text||change||this.history.find(h=>/^RIDE STOPPED|EMERGENCY STOP$|LOCKOUT|PROSAFE/.test(h.message)&&this.time-h.at<3)?.message.replace(/^RIDE STOPPED · /,'')||'RIDE STOP'}
  if(this.run&&this.down){this.downtime.push({...this.down,to:this.time});this.down=null}
  // The simulated operator keeps Park Ops, the line and the riders informed.
  if(this.role!=='operator'){
   if(this.stranded.length&&!this.evac&&!this.evacDue&&this.time-this.paAt>30)this.announce('stay')
   if(this.down&&!this.down.told&&this.time-this.down.at>20){const why=this.down.change?'change':'delay';this.phone('down');if(!this.stranded.length)this.announce(why)}
   else if(this.reportedDown&&this.run){this.phone('up');if(this.delayTold)this.announce('open')}
  }
 },
 tally(n){const h=Math.floor(this.hour??0),q=this.hourly[h]??={riders:0,cycles:0};q.riders+=n;q.cycles++},
 // ---- What the shift came to.
 get shiftReport(){
  const down=[...this.downtime,...this.down?[{...this.down,to:this.time}]:[]],lost=down.reduce((n,d)=>n+d.to-d.at,0),hours=Math.max(1/60,this.time/3600)
  return {time:this.time,cycles:this.cycles,riders:this.riders,perHour:Math.round(this.riders/hours),dispatches:this.dispatches,interval:this.dispatches>1?(this.lastDispatch-this.firstDispatch)/(this.dispatches-1):null,
   hourly:Object.entries(this.hourly).map(([h,q])=>({hour:+h,...q})),down,lost,up:Math.max(0,1-lost/Math.max(1,this.time)),
   removed:this.riderStats.removed,evacuated:this.evacuated,found:this.binItems.length+this.lostFound.length,wait:this.stats.served?this.stats.wait/this.stats.served:0,trains:this.trainLog,running:this.inService.length,holdups:this.holdupList,conduct:this.conduct,calls:this.calls,pa:this.paCount}
 }
}
