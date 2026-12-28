// The operator's job besides the panel: the microphone, the booth phone, the
// opening checks and the ride's log (hourly counts, downtime, evacuations).
// DOM-free; mixed into the ride like platform.js.
//
// The words are written for the simulator, not the park's scripts. The
// phone reaches Park Ops, maintenance and First Aid; the platform crew is
// never on it (the player: hand signals only).
import {radio,feed} from '../../engine/messages.js'
import {station,callName} from './platform.js'

export const speeches={
 stay:'Riders on the train, this is your ride operator. The ride has stopped for a moment and you are safe where you are. Stay seated, keep your head down and hold on to your harness. I will keep you posted.',
 evac:'Riders on the train, this is your ride operator. We are going to walk you off. Stay seated and leave your harness alone until a crew member is beside your row. Your seats will swing down first, then they open one row at a time.',
 delay:'Guests in line for Superman: the ride is down for a while and we do not have a time yet. You are welcome to wait, or come back later today.',
 open:'Guests in line for Superman: we are running again. Thank you for waiting.',
 weather:'Guests in line for Superman: the ride is on a weather hold and will not run until the storm has moved away.',
 phone:'Rider on the lift: put the phone away now, please, and hold on with both hands. Loose articles are not allowed on Superman.',
 belts:'Welcome to Superman. Sit all the way back, feet behind the pads, and pull your harness down. Hats, glasses, phones and loose shoes go down by the fence.',
 unload:'Welcome back. Stay seated until the floor is all the way up and your harness has let go. Push it up, step off to your left, and take your things with you.',
 welcome:'Welcome to Superman. The floor will drop away and your seats will swing up behind you. Keep your head up, hold on, and enjoy the flight.'
}
const names={stay:'Stay seated',evac:'We will walk you off',delay:'Delay, to the line',open:'Running again',weather:'Weather hold',phone:'Phone away, please',belts:'Harnesses and feet',welcome:'Send-off',unload:'Getting off'}
const askFor={cabinetsOn:'Superman to Maintenance: switch the cabinets on for me, please.',cabinetsOff:'Superman to Maintenance: switch the cabinets off and lock out the main, please.',lift:'Superman to Maintenance: look along the lift while I run the chain, please.',bring:'Superman to Maintenance: bring the second train out of storage, please.',store:'Superman to Maintenance: put one train in storage, please.'}
export function installDuty(s){
 Object.assign(s,{pa:null,paAt:-1e9,paCount:0,evac:null,evacuated:0,evacLog:[],pendingMajor:null,downtime:[],down:null,hourly:{},calls:0})
}
export const dutyMethods={
 // ---- The microphone. The first is what the moment asks for.
 get speechList(){
  const q=[],st=this.stationTrain,stuck=this.trains.some(t=>t.stuckAt!=null)
  if(this.evac)q.push('evac')
  // A seat that shows OPEN after its row's LOCK, called to the attendants.
  if(this.toCall.length)q.push('call')
  if(stuck)q.push('stay')
  if(this.filming&&this.filming.told==null)q.push('phone')
  if(this.weatherHold)q.push('weather')
  else if(!this.run&&!this.closed&&this.opened)q.push('delay')
  if(this.run&&this.delayTold)q.push('open')
  if(st&&!this.locked)q.push('belts')
  if(st&&this.locked&&st.seats.some(x=>x.p))q.push('welcome')
  if(!q.length)q.push('belts')
  return q.map(id=>({id,label:id==='call'?'Call out '+this.toCall.map(callName).join(', '):names[id]}))
 },
 get toCall(){const st=this.stationTrain;return st&&this.locked?this.openSeats.filter(k=>!st.seats[k].called):[]},
 // auto: a recording from the box beside the desk, not the microphone.
 announce(id=this.speechList[0].id,auto=false){
  if(id==='call')return this.callSeats(this.toCall)
  const text=speeches[id];if(!text)return false
  this.pa={id,text,at:this.time,auto};this.event('pa')
  if(!auto){this.paCount++;if(this.opening)this.opening.pa=true}
  if(id==='stay'||id==='evac'){this.paAt=this.time;if(this.evac&&id==='evac')this.evac.told=true}
  if(id==='phone'&&this.filming)this.filming.told??=this.time
  if(id==='delay'){this.delayTold=true;if(this.leaveAt!=null)this.leaveAt+=25}
  if(id==='open')this.delayTold=false
  // Riders who hear it pull their harnesses down properly.
  if(id==='belts'&&!auto&&this.stationTrain&&!this.locked)for(const x of this.stationTrain.seats)if(x.p&&x.p.slack>.05)x.p.slack=.05
  return true
 },
 // ---- The booth phone: only the calls that make sense now.
 get phoneList(){
  const q=[],e=this.evac,f=this.activeFaults.find(f=>f.needsTech)
  if(e&&!e.counted&&(e.out>0||e.order.every(r=>e.rows[r]==='off')))q.push(['count','Head count '+e.out+' of '+e.n])
  if(!e&&this.stranded.length)q.push(['evac','Ask for an evacuation'])
  if(this.down&&!this.down.told)q.push(['down','Report the ride down'])
  if(!this.down&&this.reportedDown)q.push(['up','Report the ride open'])
  if(f)q.push(['eta','Ask maintenance how long'])
  q.unshift(...this.dayCalls)
  return q.map(([id,label])=>({id,label}))
 },
 // Opening and closing: what maintenance can take over, and the call that
 // opens or closes the ride.
 get dayCalls(){
  const q=[],o=this.opened?null:this.opening,z=this.shutdown?.done?null:this.shutdown,c=z&&Object.fromEntries(this.closingList.map(k=>[k.id,k.done]))
  if(o?.signed)q.push(['ready','Ready for guests'])
  // A train that is changed during the day, once the ride stands for it.
  if(this.changing&&!this.run&&!this.field&&this.tableTask)q.push(this.tableTask==='off'?['do:store','Maintenance: put train '+(this.comingOff.id+1)+' away']:['do:bring','Maintenance: bring train '+(this.goingOn.id+1)+' on'])
  if(this.readyToClose)q.push(['closed','Ride closed for the night'])
  if(this.field&&this.field.kind!=='lockOff')q.push(['mine','Maintenance: leave it to me'])
  else if(!this.field){
   if(o?.full&&o.lock&&!o.power)q.push(['do:cabinetsOn','Maintenance: switch the cabinets on'])
   if(o?.full&&o.desk&&!o.lift)q.push(['do:lift','Maintenance: check the lift'])
   if(o?.full&&o.desk&&!o.train)q.push(['do:bring','Maintenance: bring the second train on'])
   if(z&&this.desk.power&&!c.store)q.push(['do:store','Maintenance: put a train away'])
   if(z&&c.panel&&!(c.cabinets&&c.lock))q.push(['do:cabinetsOff','Maintenance: cabinets off, lock out'])
  }
  return q
 },
 phone(id){
  if(!this.phoneList.some(q=>q.id===id))return false
  this.calls++
  if(id==='count')return this.reportCount()
  if(id==='evac')return this.askEvac()
  if(id==='down'){
   this.down.told=this.reportedDown=this.tech=true
   const change=/^Train \d comes o/.test(this.down.why??'')
   radio(this,'Booth',change?'Superman to Park Ops: we are down for a few minutes, t'+this.down.why.slice(1)+'.':'Superman to Park Ops: we are down. '+(this.down.why?this.down.why.toLowerCase()+'.':''))
   radio(this,'Park Ops',change?'Superman, thank you. Call me when you run again.':'Superman, you are marked down. Let your line know and call me when you reopen.');return true
  }
  if(id==='up'){this.reportedDown=this.tech=false;radio(this,'Booth','Superman to Park Ops: we are open again.');radio(this,'Park Ops','Superman open, thank you.');return true}
  if(id==='ready')return this.openRide()
  if(id==='closed')return this.closeRide()
  if(id==='mine'){const k=this.field.kind;this.cancelField();radio(this,'Booth','Maintenance, leave it, I am doing it myself.');radio(this,'Maintenance','All right, Superman.');return !!k}
  if(id.startsWith('do:')){
   const kind=id.slice(3);if(!this.sendField(kind))return false
   radio(this,'Booth',askFor[kind]);radio(this,'Maintenance',{lift:'On my way over. MANUAL, RIDE START, LIFT START, and let the chain run empty.',bring:'On my way. Give me the transfer panel: TRANSFER to ENABLE.',store:'On my way. Give me the transfer panel: TRANSFER to ENABLE.'}[kind]??'On my way down there.');return true
  }
  const f=this.activeFaults.find(f=>f.needsTech)
  radio(this,'Maintenance','Superman, '+(f.fixAt==null?(f.verdict?'as soon as the riders are off and the train is clear.':'give me a moment to look at it.'):'about '+Math.max(5,Math.ceil((f.fixAt-this.time)/5)*5)+' seconds.'));return true
 },
 // ---- The log.
 logStep(){
  // Down: stopped by anything but the start of the shift.
  if(this.run&&!this.wasUp)this.wasUp=true
  // Trying the E-stops before opening is not a breakdown.
  if(!this.run&&this.wasUp&&!this.down&&!this.closed&&!(!this.opened&&!this.activeFaults.length))this.down={at:this.time,why:this.activeFaults[0]?.text||this.changeWhy||this.history.find(h=>/^RIDE STOPPED|E-STOP PRESSED|CONTROL POWER OFF|LOCKOUT SWITCH OFF/.test(h.message)&&this.time-h.at<3)?.message.replace(/^RIDE STOPPED · /,'')||'RIDE STOP'}
  if(this.run&&this.down){this.downtime.push({...this.down,to:this.time});this.down=null}
  // The simulated operator keeps Park Ops and the line informed.
  if(this.role!=='operator'){
   if(this.down&&!this.down.told&&this.time-this.down.at>20){this.phone('down');if(!this.trains.some(t=>t.stuckAt!=null))this.announce('delay')}
   else if(this.reportedDown&&this.run&&!this.testing){this.phone('up');if(this.delayTold)this.announce('open')}
  }
  this.keyLeft()
 },
 tally(n){const h=Math.floor(this.hour??0),q=this.hourly[h]??={riders:0,cycles:0};q.riders+=n;q.cycles++},
 // A loose key forgotten in the panel while the ride runs in AUTO.
 keyLeft(){
  const d=this.desk,left=this.run&&d.mode==='auto'&&!d.bypass&&(d.keys.mode?'OPERATION':d.keys.transferKey?'TRANSFER':d.keys.bypass?'MAINTENANCE':d.keys.trainBypass?'TRAIN ERROR BYPASS':null)
  if(!left)this.keyAt=null
  else if(this.role==='operator'&&this.keyAt!=='told'){this.keyAt??=this.time;if(this.time-Math.max(this.keyAt,this.touched?.at??0)>25){this.keyAt='told';this.tell('The '+left+' key is still in the panel. Hold the switch down to take the key out.')}}
 },
 // The E-stop on the platform's box: whoever stands there presses it once and
 // pulls it out again.
 testEstops(){
  if(this.opened||this.estopTest||!this.desk.power||this.trains.some(t=>t.seats.some(x=>x.p)))return false
  this.estopTest={t:0,n:0};feed(this,'The rear load attendant tries the E-stop on the ENABLE box.',{who:'Load'});return true
 },
 estopTestStep(dt){
  const q=this.estopTest;if(!q)return
  while(this.crews[q.n]&&!this.crews[q.n].panel)q.n++
  const c=this.crews[q.n];if(!c){this.estopTest=null;return}
  const next=()=>{Object.assign(q,{t:0,n:q.n+1,on:false,told:false})}
  q.t+=dt
  if(c.player){
   if(!q.told){q.told=true;feed(this,'Your turn: press the E-stop on your box, then press it again to pull it out.',{who:'Booth'})}
   if(this.opening?.seen?.[c.panel]&&!this.panels[c.panel].estop)next()
   // Not pressed: the operator walks over and does it.
   else if(q.t>40&&!this.panels[c.panel].estop){this.opening.seen[c.panel]=true;feed(this,'The operator tries your E-stop for you.',{who:'Booth'})}
   return
  }
  if(!q.on&&q.t>1.2){q.on=true;q.t=1.2;this.panel(c.panel,'estop')}
  if(q.on&&q.t>2.2){this.panel(c.panel,'estop');next()}
 },
 // ---- What the shift came to.
 get shiftReport(){
  const down=[...this.downtime,...this.down?[{...this.down,to:this.time}]:[]],lost=down.reduce((n,d)=>n+d.to-d.at,0),hours=Math.max(1/60,this.time/3600)
  const starts=this.history?this.dispatches:0
  return {time:this.time,cycles:this.cycles,riders:this.riders,perHour:Math.round(this.riders/hours),dispatches:starts,interval:this.dispatches>1?(this.lastDispatch-this.firstDispatch)/(this.dispatches-1):null,
   hourly:Object.entries(this.hourly).map(([h,q])=>({hour:+h,...q})),down,lost,up:Math.max(0,1-lost/Math.max(1,this.time)),
   evacuations:this.evacLog,removed:this.riderStats.removed,found:this.binItems.length+this.lostFound.length,wait:this.stats.served?this.stats.wait/this.stats.served:0,conduct:this.conduct,calls:this.calls,pa:this.paCount}
 }
}
