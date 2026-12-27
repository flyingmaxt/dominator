// What the control system writes down about its own work, for the PanelView's
// pages: dispatches by hour and train, running times, speeds at the brakes and
// which daily tests it has seen. Also the gray box beside the desk: speakers
// and recorded announcements. DOM-free; mixed into the ride like platform.js.
//
// The names of the pages come from the operators' video; what stands on those
// it does not show, and every announcement's words, are made up (REALISM.md).
import {CARS} from './track.js'
import {panelIds} from './platform.js'
export const feet=v=>v*3.28084
const keep=8
const spiels={spiel1:'belts',spiel2:'welcome',spiel3:'unload',spiel4:'delay',spiel5:'weather'}
export function installRunlog(s){
 s.perHour={};s.sent=[0,0];s.runTimes=[];s.brakeSpeeds={sv:[],sf:[]}
 s.lapOf=s.trains.map(t=>({phase:t.phase,at:0,run:null}))
 s.tested={stops:{},train:{}}
 s.speakers={autoSpiels:true,queueSpeakers:true,stationSpeakers:true,liftSpeakers:true,brakeSpeakers:true}
 s.pinJob=null
}
const push=(l,q)=>{l.unshift(q);if(l.length>keep)l.length=keep}
export const runlogMethods={
 get dayHour(){return Math.floor(this.hour??(this.startHour??12)+this.time/3600)},
 // Dispatches this hour and the one before.
 get hourlyDispatch(){return this.perHour[this.dayHour]??0},
 get previousHour(){return this.perHour[this.dayHour-1]??0},
 // Seconds since the last test: E-stops by where they are, brakes, harnesses.
 runlogStep(){
  const d=this.desk
  this.trains.forEach((t,i)=>{
   const q=this.lapOf[i]??=({phase:t.phase,at:this.time,run:null}),was=q.phase,p=t.phase
   if(p===was)return
   // A stop on the way spoils the times.
   if(p==='stopped'){q.spoiled=true;return}
   const took=this.time-q.at
   if(p==='depart'&&was!=='entry'){
    this.perHour[this.dayHour]=(this.perHour[this.dayHour]??0)+1;this.sent[i]=(this.sent[i]??0)+1
    if(q.run&&q.run.course&&!q.run.spoiled){q.run.station=this.time-(q.run.home??this.time);q.run.lap=this.time-q.run.at;push(this.runTimes,q.run)}
    q.run={train:i+1,at:this.time};q.spoiled=false
   }
   const r=q.run
   if(r){
    if(q.spoiled)r.spoiled=true
    if(p==='course')r.lift=this.time-r.at
    if(p==='sv'){r.course=took;r.braked=this.time}
    if(p==='station'){r.brakes=this.time-(r.braked??this.time);r.home=this.time}
   }
   if(p==='sv')this.passing={i,sv:{train:i+1,at:this.time,in:t.v}}
   if(was==='sv'&&this.passing?.sv)push(this.brakeSpeeds.sv,{...this.passing.sv,out:t.v})
   if(p==='sf')q.sf={train:i+1,at:this.time,in:t.v}
   if(was==='sf'&&q.sf)push(this.brakeSpeeds.sf,{...q.sf,out:t.v})
   q.phase=p;q.at=this.time
  })
  // The daily tests it can see for itself.
  const w=this.tested.stops
  if(d.estop)w.desk=this.time;if(this.transfer.estop)w.transfer=this.time;if(this.localEstop)w[this.localEstop]=this.time
  for(const k of panelIds)if(this.panels[k].estop)w[k]=this.time
  const st=this.stationTrain
  if(st&&st.unlocked&&st.seats.every(x=>x.cycled&&x.sensed&&x.flapIn))this.tested.train[st.id]=this.time
  this.pinStep();this.spielStep()
 },
 // ---- Chassis pins of one row by hand, from TRAIN CONTROLS. Only in MANUAL
 // with nobody aboard, and never out from under a seat that hangs in the air.
 pinBlock(to){
  const t=this.stationTrain,r=this.sel?.row??0
  if(this.stopBlock)return this.stopBlock
  if(this.desk.mode!=='manual')return 'NOT IN MANUAL'
  if(!t||t.v)return 'NO TRAIN IN STATION'
  if(!this.trainComm)return 'NO TRAIN COMM'
  if(this.sequence||this.arrival)return 'SEQUENCE ACTIVE'
  if(t.seats.some(x=>x.p))return 'TRAIN NOT EMPTY'
  if(t.up[r]<.999)return to?'CHASSIS NOT UP':'CHASSIS DOWN'
  return null
 },
 setPins(to){
  const r=this.sel?.row??0,why=this.pinBlock(to),word=to?'LOCK PINS':'UNLOCK PINS'
  if(why)return this.refuse(word+' REFUSED · '+why)
  this.pinJob={r,to};this.record(word+' · ROW '+(r+1));this.event('chassisPin');return true
 },
 pinStep(){
  const q=this.pinJob,t=this.stationTrain;if(!q)return
  if(!t||this.sequence||this.arrival||this.stopBlock){this.pinJob=null;return}
  const d=this.stepDt/1.3,p=t.pins[q.r];t.pins[q.r]=q.to>p?Math.min(q.to,p+d):Math.max(q.to,p-d)
  if(t.pins[q.r]===q.to)this.pinJob=null
 },
 // The row and seat TRAIN CONTROLS shows; its SELECT keys step through them.
 stepRow(){const q=this.sel;this.sel={row:((q?.row??-1)+1)%CARS,seat:q?.seat??null};return true},
 stepSeat(){const q=this.sel,n=q?.seat==null?0:q.seat+1;this.sel={row:q?.row??0,seat:n>3?null:n};return true},
 // ---- The gray box.
 speakerSwitch(id){const q=this.speakers;if(!(id in q))return false;this.touched={id,at:this.time};q[id]=!q[id];this.event('keyTurn');return true},
 spiel(id){
  const say=spiels[id];if(!say||!this.desk.power)return false
  this.touched={id,at:this.time}
  return this.announce(say,true)
 },
 // AUTO SPIELS: loading when the gates open for a train, unloading when the
 // seats are down on an arrival.
 spielStep(){
  const gates=!!this.panels.backLoad.airGates,st=this.stationTrain,down=!!st&&!st.v&&!this.arrival&&st.seats.some(x=>x.p?.state==='riding'),was=this.spielSeen??={}
  if(this.speakers.autoSpiels&&this.speakers.stationSpeakers&&this.desk.power&&!this.evac&&this.opened){
   if(gates&&!was.gates&&st)this.announce('belts',true)
   if(down&&!was.down)this.announce('unload',true)
  }
  was.gates=gates;was.down=down
 }
}
