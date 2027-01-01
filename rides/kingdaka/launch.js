// Ka's launch: the hydraulic winch with its accumulators, the catch car on its
// cable, the brakes in the launch track, and what happens when a train does
// not make it. DOM-free; mixed into the ride like platform.js.
//
// The order is the operators' and riders' account of it: in position on the
// tires, both LAUNCH buttons, back a little onto the catch car, the brakes go
// down with a hiss, some five seconds, then 128 mph in 3.5 s. How the speed of
// a launch is chosen and how far one misses it are estimates: on a calm warm
// day it clears the top with speed to spare, and wind, cold and an empty train
// eat into that.
import {noteConduct} from '../../engine/conduct.js'
import {marks,launch,launchFins,finSet,tail,mph} from './track.js'
export const seqTime=5.6,rollBack=.32          // seconds from the buttons to the pull; meters back onto the catch car
export const chargeTime=27,catchBack=9         // accumulators full again; the catch car's way home, m/s
export const boostBy=1.3                       // m/s more with LAUNCH BOOST
// How far ahead of a train's middle the head of the catch car pushes it.
export const pawl=launch.home-(marks.launch-rollBack)
const clampTo=(x,a,b)=>Math.max(a,Math.min(b,x))
export function installLaunch(s){
 Object.assign(s,{
  // finSets: how far each group of fins is up; fins: the highest of them.
  acc:1,fins:1,finsTo:1,finSets:Array(finSet.n).fill(1),finWave:false,catch:{s:launch.home,v:0,state:'home'},
  launchLog:[],launches:0,lastLaunch:-1e9,sinceStart:3,spielAt:-1e9
 })
}
export const launchMethods={
 get accReady(){return this.acc>=.985&&!this.fault('accumulator')},
 get launchTrain(){return this.trains.find(t=>t.phase==='ready'||t.phase==='seq')??null},
 // Everything the two buttons need, in the order an operator would look.
 get launchBlocks(){
  const out=[],d=this.desk
  if(!this.powered)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push('E-STOP PRESSED · '+this.estopWhere);else if(this.latched)out.push('E-STOP RESET NEEDED')
  if(!this.run)out.push('RIDE NOT STARTED');else if(!this.autoRun)out.push('NOT IN AUTOMATIC MODE')
  if(this.stopping)out.push('RIDE STOPPING')
  if(this.supplyBlock)out.push(this.supplyBlock)
  if(!this.tableHome)out.push('TRANSFER TRACK NOT IN THE RIDE')
  const f=this.standing[0];if(f)out.push(f.text)
  const t=this.launchTrain
  if(!t)out.push('NO TRAIN IN LAUNCH POSITION')
  else if(t.rolledBack)out.push('LAUNCH BLOCK RESET NEEDED')
  if(this.unconfirmed.size)out.push('BLOCK RESET NEEDED')
  if(this.catch.state!=='home')out.push('CATCH CAR NOT HOME')
  if(!this.accReady)out.push('ACCUMULATORS EMPTY')
  if(this.occupied('tower'))out.push('TRAIN ON THE TOWER')
  if(this.occupied('brake'))out.push('BRAKE OCCUPIED')
  if((this.sharedWind??0)>33)out.push('HIGH WIND')
  if(d.warmUp)out.push('WARM UP MODE')
  return out
 },
 get launchReady(){const t=this.launchTrain;return !!t&&t.phase==='ready'&&!this.launchBlocks.length},
 // Both LAUNCH buttons are down.
 startLaunch(){
  const t=this.launchTrain
  if(!this.launchReady)return this.refuse('LAUNCH REFUSED · '+(t?.phase==='seq'?'ALREADY STARTED':this.launchBlocks[0]))
  if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','operator')
  t.phase='seq';t.seq=0;t.v=0;this.record('LAUNCH');this.event('launchSeq')
  // The horn went quiet after complaints from the neighbors: it sounds only
  // when the ride has stood for a while.
  if(this.time-this.lastLaunch>600)this.event('launchHorn')
  this.lastLaunch=this.time;return true
 },
 // How fast this one will be at the end of the pull.
 launchSpeed(t){
  const riders=t.seats.filter(x=>x.p).length,wind=this.sharedWind??8,n=(this.random()+this.random()+this.random()+this.random()-2)*.5
  const cold=this.sinceStart<3?.35*(3-this.sinceStart)/3:0,empty=riders<4?.3:0
  return launch.speed+n-cold-empty-Math.max(0,wind-14)*.02+(this.boost?boostBy:0)-(this.weakLaunch??0)
 },
 launchStep(dt){
  const c=this.catch,t=this.trains.find(t=>t.phase==='seq'||t.phase==='run')
  // Pumps fill the accumulators while the ride is on.
  if(this.run&&this.powered&&this.supply.ready.lift===1&&!this.latched&&!this.estopIn&&!this.fault('accumulator')&&!this.trains.some(t=>t.phase==='run')){
   const was=this.acc;this.acc=Math.min(1,this.acc+dt/chargeTime);if(was<.985&&this.acc>=.985)this.event('charged')
  }
  if(this.fault('accumulator'))this.acc=Math.max(.4,this.acc-dt*.01)
  this.moveFins(dt)
  if(t?.phase==='seq'){
   const was=t.seq;t.seq+=dt
   // Off the tires and back onto the catch car.
   t.s=marks.launch-rollBack*clampTo((t.seq-.5)/1.1,0,1);t.v=t.seq>.5&&t.seq<1.6?-.3:0
   if(was<1.5&&t.seq>=1.5)this.event('catchEngage')
   if(was<2&&t.seq>=2){this.finsTo=0;this.finWave=false;this.event('finsDown')}
   if(t.seq>=seqTime){
    if(this.fins>.02){t.phase='ready';t.s=marks.launch;t.v=0;this.alarm('LAUNCH ABORTED · TRACK BRAKES NOT DOWN');return}
    t.phase='run';t.pull=0;t.aim=this.launchSpeed(t);t.launched=true;this.launches++;this.airBase=Math.max(0,this.airBase-2.2);this.event('launch')
    if(this.boost){this.boost=false;this.record('LAUNCH BOOST USED')}
   }
   return
  }
  if(t){
   // The winch: a steady pull that builds up in the first tenths.
   t.pull+=dt;t.v+=t.aim/(launch.time-.12)*Math.min(1,t.pull/.24)*dt;t.s+=t.v*dt
   this.acc=Math.max(0,1-t.pull/launch.time);c.s=t.s+pawl;c.v=t.v;c.state='pull'
   if(t.v>=t.aim||t.s>=launch.off+6)this.winchOff(t)
   return
  }
  // The brakes come up again as soon as the train is past them.
  const over=this.fleet.some(t=>t.phase==='free'&&!t.rolledBack&&t.s-tail<launchFins.to)
  if(!this.finsTo&&!over){this.finsTo=1;if(!this.finWave)this.event('finsUp')}
  if(this.desk.finsDown&&this.desk.mode==='man'&&this.live)this.finsTo=0
  // The catch car: brakes itself, waits for the track to be clear, comes home.
  if(c.state==='brake'){
   c.v=Math.max(0,c.v-Math.max(12,c.v*c.v/(2*Math.max(4,launch.stop-c.s)))*dt);c.s+=c.v*dt
   if(!c.v){c.state='stay';c.at=this.time}
  }else if(c.state==='stay'){if(this.live&&this.time-c.at>1.4&&!this.trains.some(t=>['fins','settle'].includes(t.phase)||t.phase==='free'&&(t.rolledBack||t.s-tail<launchFins.to))&&!this.fault('winch')){c.state='back';this.event('catchBack')}}
  else if(c.state==='back'){
   const left=c.s-launch.home,go=this.live&&!this.fault('winch')&&!this.fleet.some(t=>t.phase==='fins'||t.phase==='settle')
   const to=go?-Math.min(catchBack,Math.sqrt(2*2.2*Math.max(0,left))+.03):0
   c.v+=clampTo(to-c.v,-2.4*dt,4*dt);c.s+=c.v*dt
   if(c.s<=launch.home+.02){Object.assign(c,{s:launch.home,v:0,state:'home'});this.event('catchHome')}
  }
 },
 // All go down together for a launch. Behind the train each group comes up
 // again as soon as the last car is past it.
 moveFins(dt){
  const gone=this.finsTo?null:this.fleet.find(t=>(t.phase==='run'||t.phase==='free'&&!t.rolledBack)&&t.s-tail<launchFins.to+2)
  this.finSets.forEach((up,k)=>{
   const past=!!gone&&gone.s-tail>launchFins.from+(k+1)*finSet.l+2
   if(past&&!this.finWave){this.finWave=true;this.event('finsUp')}
   // It takes air to fold them down; without it they stand.
   this.finSets[k]=up+clampTo((this.finsTo||past||this.airBase<50?1:0)-up,-dt/.8,dt/.5)
  })
  this.fins=Math.max(...this.finSets)
 },
 // How far the fins at s are up; 0 where there are none.
 finAt(s){const k=Math.floor((s-launchFins.from)/finSet.l);return this.finSets[k]??0},
 // It lets the train go; the catch car runs into its own brake.
 winchOff(t){
  t.phase='free';t.crested=false;this.catch.state='brake';this.sinceStart++
  const v=t.v/mph,low=t.v<launch.speed-1.3;t.launchV=t.v;this.launchLog.unshift({at:this.time,mph:v,low,riders:t.seats.filter(x=>x.p).length});this.launchLog.length=Math.min(12,this.launchLog.length)
  this.record('LAUNCH SPEED '+v.toFixed(1)+' MPH'+(low?' · LOW':''),low);this.event('launchEnd')
 },
 rolledBack(t){this.rollbacks++;this.alarm('ROLLBACK · TRAIN ON LAUNCH TRACK');this.event('rollback');this.finsTo=1},
 // After LAUNCH BLOCK RESET the brakes let it down to the launch position a
 // little at a time.
 settle(t,dt){
  const go=this.live&&t.settled&&!this.unconfirmed.has('launch'),left=t.s-marks.launch
  const to=go?-Math.min(2.4,Math.sqrt(2*.5*Math.max(0,left))+.02):0
  t.v+=clampTo(to-t.v,-1*dt,2.5*dt)
  if(left<=.04){t.s=marks.launch;t.v=0;t.phase='ready';t.rolledBack=false;t.settled=false;t.again=true;t.readyAt=this.time;this.record('TRAIN BACK IN LAUNCH POSITION');this.event('inPosition')}
 },
 // The spoken warning over the loudspeakers at the launch.
 spiel(){this.spielAt=this.time;this.event('spiel');return true},
 // Seconds until the sequence pulls, for whoever watches.
 get toLaunch(){const t=this.trains.find(t=>t.phase==='seq');return t?Math.max(0,seqTime-t.seq):null},
}
