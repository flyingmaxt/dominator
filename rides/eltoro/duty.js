// The operator's job besides the panel: the handheld microphone, the booth
// phone and the ride's log (riders by the hour, downtime). DOM-free; mixed
// into the ride like platform.js.
//
// The words are written for the simulator, not Six Flags' scripts. The phone
// reaches Park Ops and maintenance; the platform crew is never on it: hand
// signals only.
import {radio} from '../../engine/messages.js'
import {station} from './platform.js'
import {controls} from './desk.js'

export const speeches={
 stay:'Riders on the train, this is your ride operator. The ride has stopped for a moment and you are safe where you are. Stay seated and keep your hands inside the train. I will keep you posted.',
 delay:'Guests in line for El Toro: the ride is down for a while and we do not have a time yet. You are welcome to wait, or come back later today.',
 open:'Guests in line for El Toro: we are running again. Thank you for waiting.',
 weather:'Guests in line for El Toro: we are holding for the weather and will not run until it has moved away.',
 bars:'Welcome to El Toro. Sit all the way back, fasten your seat belt and pull your lap bar down. Hats, glasses and phones have to be put away: they will not stay with you on this ride.',
 clear:'Riders getting off: take everything with you and leave the platform through the exit at the back of the train.',
 send:'Hold on, sit back and enjoy your ride on El Toro.'
}
const names={stay:'Stay seated',delay:'Delay, to the line',open:'Running again',weather:'Weather hold',bars:'Belts and lap bars',clear:'This way out',send:'Send-off'}
const onDesk=new Set(controls.filter(q=>q.on==='desk').map(q=>q.id))
onDesk.add('unlockCar')
export function installDuty(s){Object.assign(s,{pa:null,paAt:-1e9,paCount:0,downtime:[],down:null,hourly:{},calls:0,reportedDown:false,delayTold:false,wasUp:false})}
export const dutyMethods={
 // Trains standing with riders where they cannot get off.
 get stranded(){return this.trains.filter(t=>t.phase==='stopped'&&!t.v&&t.seats.some(x=>x.p))},
 // ---- The microphone. The first is what the moment asks for.
 get speechList(){
  const q=[],st=this.stationTrain
  if(this.stranded.length)q.push('stay')
  if(this.weatherHold)q.push('weather')
  else if(!this.run&&!this.closed)q.push('delay')
  if(this.run&&this.delayTold)q.push('open')
  if(st&&!this.locked)q.push(st.seats.some(x=>x.p?.state==='riding')?'clear':'bars')
  if(st&&this.locked&&st.seats.some(x=>x.p))q.push('send')
  if(!q.length)q.push('bars')
  return q.map(id=>({id,label:names[id]}))
 },
 announce(id=this.speechList[0].id){
  const text=speeches[id];if(!text)return false
  this.pa={id,text,at:this.time};this.paCount++;this.event('pa')
  if(id==='stay')this.paAt=this.time
  if(id==='delay')this.delayTold=true
  if(id==='open')this.delayTold=false
  // Riders who hear it pull their bars down properly.
  if(id==='bars'&&this.stationTrain&&!this.locked)for(const x of this.stationTrain.seats)if(x.p&&x.p.slack>.05)x.p.slack=.05
  return true
 },
 // ---- The booth phone: only the calls that make sense now.
 get phoneList(){
  const q=[],f=this.activeFaults.find(f=>f.needsTech)
  if(this.down&&!this.down.told)q.push(['down','Report the ride down'])
  if(!this.down&&this.reportedDown)q.push(['up','Report the ride open'])
  if(f)q.push(['eta','Ask maintenance how long'])
  return q.map(([id,label])=>({id,label}))
 },
 phone(id){
  if(!this.phoneList.some(q=>q.id===id))return false
  this.calls++
  if(id==='down'){
   this.down.told=this.reportedDown=true
   radio(this,'Booth','El Toro to Park Ops: we are down. '+(this.down.why?this.down.why.toLowerCase()+'.':''))
   radio(this,'Park Ops','El Toro, you are marked down. Let your line know and call me when you reopen.');return true
  }
  if(id==='up'){this.reportedDown=false;radio(this,'Booth','El Toro to Park Ops: we are open again.');radio(this,'Park Ops','El Toro open, thank you.');return true}
  const f=this.activeFaults.find(f=>f.needsTech)
  radio(this,'Maintenance','El Toro, '+(f.fixAt==null?'give me a moment to look at it.':'about '+Math.max(5,Math.ceil((f.fixAt-this.time)/5)*5)+' seconds.'));return true
 },
 // ---- A step to the side: the panel and the desk are a meter and a half apart.
 // True once the operator stands where the control is.
 standFor(id){
  const o=this.op,q=onDesk.has(id)?station.desk:station.console
  if(Math.abs(o.z-q.z)<.3)o.to=q.x
  return Math.abs(o.x-q.x)<.25&&Math.abs(o.z-q.z)<.3
 },
 operatorStep(dt){
  const o=this.op;if(o.to==null)return
  const d=o.to-o.x;if(Math.abs(d)<.01||Math.abs(o.z-station.console.z)>.3){o.to=null;return}
  o.x+=Math.sign(d)*Math.min(Math.abs(d),1.5*dt)
 },
 // ---- The log.
 logStep(){
  if(this.run)this.wasUp=true
  if(!this.run&&this.wasUp&&!this.down&&!this.closed)this.down={at:this.time,why:this.activeFaults[0]?.text||this.history.find(h=>/^RIDE STOPPED|E-STOP PRESSED/.test(h.message)&&this.time-h.at<3)?.message.replace(/^RIDE STOPPED · /,'')||'RIDE STOP'}
  if(this.run&&this.down){this.downtime.push({...this.down,to:this.time});this.down=null}
  // The simulated operator keeps Park Ops, the line and the riders informed.
  if(this.role!=='operator'){
   if(this.stranded.length&&this.time-this.paAt>30)this.announce('stay')
   if(this.down&&!this.down.told&&this.time-this.down.at>20){this.phone('down');if(!this.stranded.length)this.announce('delay')}
   else if(this.reportedDown&&this.run){this.phone('up');if(this.delayTold)this.announce('open')}
  }
 },
 tally(n){const h=Math.floor(this.hour??0),q=this.hourly[h]??={riders:0,cycles:0};q.riders+=n;q.cycles++},
 // ---- What the shift came to.
 get shiftReport(){
  const down=[...this.downtime,...this.down?[{...this.down,to:this.time}]:[]],lost=down.reduce((n,d)=>n+d.to-d.at,0),hours=Math.max(1/60,this.time/3600)
  return {time:this.time,cycles:this.cycles,riders:this.riders,perHour:Math.round(this.riders/hours),dispatches:this.dispatches,interval:this.dispatches>1?(this.lastDispatch-this.firstDispatch)/(this.dispatches-1):null,
   hourly:Object.entries(this.hourly).map(([h,q])=>({hour:+h,...q})),down,lost,up:Math.max(0,1-lost/Math.max(1,this.time)),
   removed:this.riderStats.removed,found:this.binItems.length+this.lostFound.length,wait:this.stats.served?this.stats.wait/this.stats.served:0,conduct:this.conduct,calls:this.calls,pa:this.paCount}
 }
}
