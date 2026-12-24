// Jersey Devil Coaster by hand: the touch buttons of the screen's MANUAL and
// TRANSFER pages, with the RIDE MODE key on MANUAL or TRANSFER and the ride
// stopped. DOM-free; mixed into the ride like platform.js.
//
// The public picture of the panel shows the three positions of the key and
// that none of the buttons under it are for manual moves, so they have to be on
// the screen; how those pages are laid out and interlocked is an estimate
// (REALISM.md). A button drives its stretch's tires as long as it is held.
// Only the station, the transfer table and the bays have tires: on the block
// brake, the final brakes and before the table FORWARD opens the brakes little
// by little and the train rolls on by its weight. There is no way back up.
// The straight behind the station is the transfer table: with a train on it,
// it slides to one of the four storage bays, whose tires push the train into
// the building. Every bay has a roll-up door on its front (the player): it
// goes up for the bay the table is sent to and down again behind it; that its
// tires wait for the switch at the top is an estimate.
import {tableLane} from './outside.js'
import {marks,zones,half,L,wrap,sAt,xAt,holds,speeds,table,bay,onTable,chainStart,crestS,slope,g,freeRun} from './track.js'
import {station} from './platform.js'
const jogs={brakesFwd:['brakes',1],turnFwd:['turn',1],preFwd:['pre',1],preRev:['pre',-1],stationFwd:['station',1],stationRev:['station',-1],blockFwd:['block',1],liftFwd:['lift',1]}
const moves={toMain:0,toBay1:1,toBay2:2,toBay3:3,toBay4:4}
export const manualNames={brakesFwd:'BRAKES FORWARD',turnFwd:'TURN FORWARD',preFwd:'PRESTATION FORWARD',preRev:'PRESTATION REVERSE',stationFwd:'STATION FORWARD',stationRev:'STATION REVERSE',blockFwd:'BLOCK BRAKE FORWARD',liftFwd:'LIFT FORWARD',toMain:'TABLE TO MAIN TRACK',toBay1:'TABLE TO BAY 1',toBay2:'TABLE TO BAY 2',toBay3:'TABLE TO BAY 3',toBay4:'TABLE TO BAY 4',storeIn:'STORAGE TIRES IN',storeOut:'STORAGE TIRES OUT'}
export const parkBack=17.4                      // how far behind the table a stored train stands
const setOf=t=>t.phase==='station'?'station':t.phase==='pre'?'pre':t.phase==='turn'?'turn':t.phase==='launch'?'lift':t.phase
export const manualMethods={
 get manualBlock(){const d=this.desk;return !d.power?'CONTROL POWER OFF':this.stopBlock||this.supplyBlock||(d.mode==='auto'?'NOT IN MANUAL':this.run?'RIDE STILL RUNNING':this.trains.some(t=>['course','course2'].includes(t.phase))?'TRAIN ON THE COURSE':null)},
 // The train that stands on the table, or on its way between table and track.
 get tableTrain(){return this.trains.find(t=>!t.stored&&!t.back&&(t.lane>0||Math.abs(xAt(t.s)-onTable)<.15))||null},
 get tableBlock(){
  const d=this.desk
  return this.manualBlock||(d.mode!=='transfer'?'NOT IN TRANSFER':null)||(this.trains.some(t=>t.back>.02&&t.back<parkBack-.02)?'TRAIN ACROSS THE TABLE':null)
   ||(!this.tableTrain&&this.trains.some(t=>!t.lane&&!t.stored&&['station','pre','turn'].includes(t.phase)&&xAt(t.s)-half<table.x0&&xAt(t.s)+half>table.x1)?'TRAIN NOT ALL ON THE TABLE':null)
 },
 // Why one of the moves cannot be made now.
 moveWhy(n){return this.tableBlock||(n&&this.tableTrain&&this.trains.some(t=>t.stored===n)?'BAY '+n+' OCCUPIED':null)},
 manualWhy(id){
  const why=id in moves?this.tableBlock:id.startsWith('store')?this.manualBlock||(this.desk.mode!=='transfer'?'NOT IN TRANSFER':null)||(!this.table.at?'TABLE NOT AT A BAY':this.table.v?'TABLE MOVING':this.doors[this.table.at-1].open<1?'BAY '+this.table.at+' DOOR NOT OPEN':null):this.manualBlock
  if(why)return why
  if(id in moves)return this.moveWhy(moves[id])
  if(id==='blockFwd')return !this.blockPower?'BLOCK BRAKE DISCONNECT OFF':!this.courseFree('course2',this.trainIn('block'))?'COURSE 2 OCCUPIED':this.occupied('brakes')?'BRAKES OCCUPIED':null
  if(id==='liftFwd')return !this.courseFree('course')||this.occupied('block')?'COURSE 1 OCCUPIED':this.liftFault||null
  return null
 },
 // A touch button pressed or let go.
 manual(id,down=true){
  if(!(id in manualNames))return false
  if(!down){delete this.jog[id];return true}
  this.touched={id:'screen',at:this.time};this.event('button')
  const why=this.manualWhy(id);if(why)return this.refuse(manualNames[id]+' · '+why)
  if(id in moves){
   const n=moves[id];if(this.table.to===n&&this.table.at===n)return false
   this.table.to=n;this.table.locked=false;this.table.byPanel=false;this.record(manualNames[id]);this.event('tableMove');return true
  }
  this.jog[id]=true;this.record(manualNames[id]);return true
 },
 // The bays' doors: up for the table and for whatever stands in the opening.
 doorStep(dt){
  const q=this.table,live=this.supply.ready.tires===1&&this.desk.power&&!this.desk.lockout&&this.lockout.room.on
  this.doors.forEach((d,i)=>{
   const across=this.trains.some(t=>t.lane&&Math.abs(t.lane-table.lanes[i])<.01&&t.back>.02&&t.back<parkBack-.02),want=across||this.desk.mode==='transfer'&&(q.to===i+1||q.at===i+1)
   const v=!live||d.open===(want?1:0)?0:want?1:-1;if(v&&!d.v)this.event('bayDoor');if(!v&&d.v)this.event('bayDoorStop')
   d.v=v;d.open=Math.max(0,Math.min(1,d.open+v*dt/bay.door.up))
  })
 },
 // The table on its rails, and the bays' own tires.
 tableStep(dt){
  const q=this.table,off=!!this.manualBlock||this.desk.mode!=='transfer'
  if(off){q.v=0;if(this.manualBlock&&Object.keys(this.jog).length)this.jog={}}
  const z=q.to?table.lanes[q.to-1]:0,on=this.tableTrain
  // Sent from the panel beside it, it moves only while MOVE TABLE is held.
  if(!q.locked&&q.byPanel&&!this.transfer.move)q.v=0
  else if(!q.locked&&!off){
   const d=z-q.z,v=Math.sign(d)*Math.min(table.speed,Math.sqrt(.3*Math.abs(d))+.01);q.v=Math.abs(d)<.004?0:v
   if(q.v){const o=this.op,aboard=o&&Math.abs(o.y-tableLane.y)<.2&&o.x>tableLane.x0-.1&&o.x<tableLane.x1-.6&&Math.abs(o.z-q.z-.93)<.6;q.z+=q.v*dt;q.at=null;if(aboard)o.z+=q.v*dt}else{q.z=z;q.at=q.to;q.locked=true;this.record('TABLE LOCKED · '+(q.to?'BAY '+q.to:'MAIN TRACK'));this.event('tableLock')}
   if(on)on.lane=q.z<1e-6?0:q.z
   if(on&&q.at===0){on.lane=0;on.onMark='go'}
  }
  for(const t of this.trains){
   if(!t.lane)continue
   let v=0
   if(q.at&&Math.abs(t.lane-table.lanes[q.at-1])<.01&&!off)v=this.jog.storeIn?speeds.jog*1.4:this.jog.storeOut?-speeds.jog*1.4:0
   t.v+=Math.max(-.8*dt,Math.min(.8*dt,v-t.v))
   if(t.v||v){const b=(t.back||0)+t.v*dt;t.back=Math.max(0,Math.min(parkBack,b));if(b<=0||b>=parkBack){t.v=0;const s=b>0?q.at:0;if((t.stored||0)!==s){t.stored=s||null;if(s)this.trainStored(t);else this.trainOut(t);this.record(s?'TRAIN '+(t.id+1)+' STORED · BAY '+s:'TRAIN '+(t.id+1)+' ON TABLE');this.event('brakeClose')}}}
  }
 },
 // By hand along the main track: from one stopping place to the next, never up
 // to another train, never over an open table.
 jogStep(t,dt){
  if(this.desk.mode==='auto'||this.run||['course','course2'].includes(t.phase))return false
  // One that comes in off the course is caught by the brakes, as ever.
  if(['block','brakes'].includes(t.phase)&&(t.v>1.2||t.caught)){t.caught=t.v>0;if(t.v)return false}
  const set=setOf(t),ease=v=>{t.v+=Math.max(-.9*dt,Math.min(.9*dt,v-t.v))}
  let v=0
  // Rolling down through the turn there is nothing to stop it before the three
  // brakes at the table.
  const rolls=set==='turn'&&t.s-half>freeRun[0]
  if(rolls&&t.s<marks.turn-.02&&(t.v>.05||t.s+half<freeRun[1])){
   const left=marks.turn-t.s,o=this.ahead(t).gap-.6;t.v+=Math.max(-2.4*dt,Math.min(.8*dt,Math.min(speeds.turn,Math.sqrt(2*1.5*Math.max(0,Math.min(left,o)))+.02)-t.v))
   t.s+=t.v*dt;if(marks.turn-t.s<.03){t.v=0;t.s=marks.turn;this.event('brakeClose')}
   this.unknown=true;return true
  }
  if(!this.manualBlock)for(const [k,[q,dir]] of Object.entries(jogs))if(this.jog[k]&&(q===set&&!(q==='turn'&&t.s-half<=freeRun[0])||q==='brakes'&&set==='turn'&&t.s-half<=freeRun[0]||q==='station'&&set==='pre'&&dir>0&&xAt(t.s)+half>station.rear-1.4||q==='pre'&&set==='station'&&xAt(t.s)-half<station.rear||q==='pre'&&set==='turn'&&t.s+half>wrap(sAt(-29.4))||q==='lift'&&set==='station'&&xAt(t.s)+half>holds.station-.4))v=dir*speeds.jog*(q==='turn'||q==='brakes'||q==='block'?1.8:1)
  const by=Math.sign(v)
  if(v){
   const o=this.ahead(t),b=this.behind(t)
   if(by>0&&o.gap<.6||by<0&&b<.6)v=0
   const x=xAt(t.s),open=!this.table.locked||this.table.at!==0
   if(open&&(by>0&&x+half<=table.x1+.1&&x+half>table.x1-1.2||by<0&&x-half>=table.x0-.1&&x-half<table.x0+1.2))v=0
   // Pushed back, it stays on the table's tires.
   if(by<0&&t.phase==='pre'&&x+half<table.x1+2)v=0
   if(by>0&&t.phase==='station'&&x+half>=holds.station&&!this.jog.liftFwd)v=0
   // It stops by itself in the middle of the table; pressed again, it goes on.
   if(t.phase==='pre'&&this.desk.mode==='transfer'&&Math.abs(x-onTable)<.03){if(t.onMark!=='go'){if(!t.onMark){t.onMark='held';this.record('TRAIN '+(t.id+1)+' ON TABLE')}v=t.v=0}}else t.onMark=null
   if(v)this.unknown=true
  }else if(t.onMark==='held')t.onMark='go'
  ease(v);if(!v&&Math.abs(t.v)<.02)t.v=0
  t.s+=t.v*dt;if(t.s>=L)t.s-=L;if(t.s<0)t.s+=L
  this.placePhase(t)
  return true
 },
 behind(t){let d=1e9;for(const o of this.onTrack)if(o!==t)d=Math.min(d,wrap(t.s-o.s));return d-2*half},
 // The step of the program a train takes up from where it stands.
 placePhase(t){
  const n=wrap(t.s+half),x=xAt(t.s)+half
  let to=t.phase
  if(t.phase==='launch'||t.phase==='lift'){if(t.s>crestS+1.2&&-g*slope(t.s)>.6){to='course';t.crestAt=this.time;this.event('crest')}else to=n>=chainStart+1.6?'lift':'launch'}
  else if(t.phase==='block'){if(t.s>marks.block+1.4){to='course2'}}
  else if(x>holds.station+.3&&x<40)to='launch'
  else if(x>station.rear&&x<=holds.station+.3)to='station'
  else if(x>holds.entry-3&&x<=station.rear)to='pre'
  else if(t.s>marks.brakes+.4||x<=holds.entry-3&&x>-40)to='turn'
  else to='brakes'
  if(to===t.phase)return
  if(to==='station'&&t.phase==='pre')return this.arrive(t)
  if(to==='launch')this.afterDispatch(t)
  t.phase=to;t.wait=false
 },
 // The key back on AUTO: the block logic takes every train where it stands.
 findTrains(){for(const t of this.trains){t.wait=false;t.waiting=false};if(this.unknown){this.unknown=false;this.record('BLOCKS SET')}}
}
