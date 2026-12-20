// Possessed: the train's motion along the track, DOM-free.
//
// What is sourced: 70 mph top speed; a multi-pass LIM launch; the train
// crosses the station five times per cycle (Coasterpedia). What the POV
// video (front seat, 59.9 fps) shows and this program is tuned to:
//  - the train leaves the station forwards, towards the twisted spike, and
//    stops climbing it 6.8 s after it starts to move;
//  - it then turns at the top of a spike every 9.0 s: straight, twisted,
//    straight, twisted (8.9, 9.1, 9.0, 9.0 s apart in the video);
//  - there is no hold at the top of the straight spike: the train slows to a
//    stop and falls straight back each time;
//  - after the last climb of the twisted spike it falls back into the
//    station and creeps to its stopping point (still creeping 13 s later
//    when the video ends).
// What is estimated: car and rider masses, drag, rolling resistance, LIM
// thrust, the speed the controller asks for on each pass, the brakes. The
// estimates were fitted to the video timing above (a full train tops out
// 6.7 s after it starts, then 8.9, 8.8, 8.6, 8.9 s apart). The last
// pass is capped at about 64.4 mph to keep the outer wheels of the
// seven-car train below the end of the twisted spike at every load.
import {geo,slope,height,curvature,carAt,CARS} from './track.js'

export const g=9.81
export const carMass=1900,riderMass=78
const rho=1.2
// Drag area of the train with riders, rolling resistance of the wheels, and
// the thrust per car whose reaction fin is over an energised stator (N).
export const tune={CdA:6,mu:.012,limForce:8250,returnBrake:8.1}
// Each pass through the stators: direction and the speed the controller
// drives the train to (m/s). Pass 0 leaves the station from rest; pass 5 is
// the return, when the stators brake the train to a creep.
export const passes=[
 {dir:1,v:16},
 {dir:-1,v:23},
 {dir:1,v:26.9},
 {dir:-1,v:26.9},
 {dir:1,v:28.8},
 {dir:-1,v:0,ret:true}
]
// The POV and jog recording fix the remaining travel independently of train length.
export const creep=.84, jogAt=11.405
// The swing sensor and its flag: a point just ahead of the mark.
export const sensorAt=.5
// There are no brakes in the station (the Vertical Velocity lead, 2014:
// "this ride can only stop in the brake run ... there has to be power to the
// ride in order for it to stop in the station"). The brake run is the end of
// the launch track, past the front of the station: friction calipers on the
// fins, spring applied and held open by hydraulic pressure while the ride
// runs. On a stop they close and every pass through them takes energy out
// until the train comes to rest there. Its length and force are estimates.
export const brakeRun={from:geo.stationHalf+1,to:geo.limTo,decel:6.5}
// Hold-to-run after a stop out in the brake run: the operator holds
// DISPATCH and the load attendant holds ENABLE; the stators back the train
// towards the platform and stop it when either lets go. Held all the way
// from the far end it is too fast to stop on the mark and misses park.
// Started from rest inside the station it creeps. Rates are estimates.
export const drive={accel:.35,max:2.2,brake:.55}

export function trainMass(riders){return CARS*carMass+riders*riderMass}
export function carsOver(s,from,to){
 let n=0
 for(let k=0;k<CARS;k++){const c=carAt(s,k);if(c>=from&&c<=to)n++}
 return n
}
// Mean slope of the cars: gravity acts on each car where it is.
export function gravity(s){
 let a=0
 for(let k=0;k<CARS;k++)a-=g*slope(carAt(s,k))
 return a/CARS
}
export function meanHeight(s){
 let y=0
 for(let k=0;k<CARS;k++)y+=height(carAt(s,k))
 return y/CARS
}
// A cycle of the launch program, stepped by the ride's PLC.
export class Launch{
 constructor(riders=0){
  this.s=0;this.v=0;this.t=0;this.pass=0;this.mass=trainMass(riders)
  this.phase='idle' // idle, launch, return, creep, stopped, coast, drive
  this.thrust=0;this.brake=false;this.estop=false;this.apexes=[];this.peak=0;this.maxSpeed=0
  this.limOn=true;this.hold=false;this.limit=drive.max;this.missed=false;this.swings=[]
 }
 start(){this.phase='launch';this.pass=0;this.t=0;this.apexes=[];this.peak=0;this.maxSpeed=0;this.swings=[]}
 get moving(){return Math.abs(this.v)>.02}
 get current(){return passes[Math.min(this.pass,passes.length-1)]}
 get done(){return this.phase==='stopped'}
 // One fixed step (the caller subdivides frames into steps of at most 1/120 s).
 step(dt){
  const {s,v}=this
  let a=gravity(s)
  // Drag, rolling and curve friction always oppose the motion.
  const sp=Math.abs(v),dir=Math.sign(v)
  if(sp>1e-4){
   const k=curvature(s)
   const resist=rho*tune.CdA*sp*sp/2/this.mass+tune.mu*(g*Math.abs(Math.cos(Math.asin(Math.max(-1,Math.min(1,slope(s))))))+sp*sp*k)
   a-=dir*resist
  }
  // Linear induction motors along the flat track.
  this.thrust=0
  const over=this.limOn&&!this.estop?carsOver(s,geo.limFrom,geo.limTo):0
  if(over&&(this.phase==='launch'||this.phase==='creep')){
   const p=this.current,F=tune.limForce*over/this.mass
   if(this.phase==='launch'){
    if(p.dir*v<p.v)this.thrust=p.dir*Math.min(F,(p.v-p.dir*v)/dt)
   }else{
    // Home positioning: drive the train towards the stopping point at creep speed.
    const want=-Math.sign(s)*Math.min(creep,Math.sqrt(2*1.2*Math.abs(s))+.05)
    const err=want-v
    this.thrust=Math.sign(err)*Math.min(F,Math.abs(err)/dt)
   }
  }else if(over&&this.phase==='drive'){
   // Hold-to-run. The controller drives towards the mark while both hold;
   // near the mark at creep speed it positions the train like a normal
   // arrival. Too fast and it brakes past the mark: a missed park.
   const F=tune.limForce*over/this.mass,home=-Math.sign(s)||1
   // Each hold from rest sets the speed: a creep inside the station, the
   // full drive speed from out in the brake run.
   if(this.hold&&(!this.held||v===0))this.limit=Math.abs(s)<=geo.stationHalf?creep:drive.max
   let want=0,rate=drive.brake
   if(this.hold&&!this.missed){
    want=home*this.limit;rate=drive.accel
    if(Math.abs(s)<1.2&&Math.abs(v)<=creep+.05)want=home*Math.min(creep,Math.sqrt(2*1.2*Math.abs(s))+.05),rate=F
   }
   const err=want-v
   this.thrust=Math.sign(err)*Math.min(F,rate,Math.abs(err)/dt)
  }
  a+=this.thrust
  // The brake run closes whenever the ride is not running a program.
  this.brake=this.estop
  let nv=v+a*dt
  // Last twisted climb, then one continuous backward approach. Fit a
  // stopping curve to the POV (61–75 s): the brake run and the stators
  // together. This is an effective speed envelope, not a claim that there
  // are stators up the curved track. Solve over the step to meet jog speed
  // without overshooting the handoff.
  if(this.phase==='return'&&!this.estop&&nv<0){
   const b=tune.returnBrake,remaining=s-jogAt
   const limit=Math.sqrt(creep*creep+2*b*Math.max(0,remaining))
   if(-nv>=limit-b*dt){
    nv=-Math.max(creep,limit-b*dt)
    this.brake=true
    if(over)this.thrust=Math.min(tune.limForce*over/this.mass,b)
    if(remaining<=creep*dt+.5*b*dt*dt)this.phase='creep'
   }
  }else if(this.brake){
   const n=carsOver(s,brakeRun.from,brakeRun.to)
   const b=brakeRun.decel*n/CARS*dt
   if(n)nv=Math.abs(nv)<=b?0:nv-Math.sign(nv)*b
  }
  if(this.phase==='drive'&&(!this.hold||this.missed)&&Math.abs(nv)<.002)nv=0
  // On the level, wheel friction alone stops a slow train where it is.
  if(v!==0&&Math.sign(nv)!==Math.sign(v)&&Math.abs(gravity(s))<tune.mu*g&&!this.thrust)nv=0
  // Apex: the train has stopped climbing and starts back.
  if(this.phase==='launch'){
   if(v!==0&&Math.sign(nv)!==Math.sign(v)&&Math.abs(s)>geo.curveFrom){
    this.apexes.push({t:this.t,s,h:meanHeight(s),top:height(carAt(s,s>0?0:CARS-1))})
    this.pass++
    if(this.pass>=passes.length-1&&this.phase==='launch')this.phase='return'
   }
  }
  // The swing sensor beside the mark: one reading each time the flag on
  // the train passes it (see the operator display).
  const ns=s+nv*dt
  if(Math.sign(ns-sensorAt)!==Math.sign(s-sensorAt)&&nv)this.swings.push(Math.abs(nv))
  this.v=nv;this.s=ns;this.t+=dt
  this.peak=Math.max(this.peak,Math.abs(this.s));this.maxSpeed=Math.max(this.maxSpeed,Math.abs(nv))
  if((this.phase==='creep'||this.phase==='drive')&&Math.abs(this.s)<.03&&Math.abs(this.v)<.05&&!this.missed){this.v=0;this.phase='stopped';this.stopAt=this.t}
  if(this.phase==='drive'){
   if(Math.abs(this.v)>creep+.05&&Math.sign(this.s)!==Math.sign(s)){this.missed=true;this.misses=(this.misses||0)+1}
   if(this.missed&&this.v===0)this.missed=false
  }
  this.held=this.hold
 }
 // Over the platform: the train centre within the station's flat.
 get inStation(){return Math.abs(this.s)<=geo.stationHalf}
 // Any car on the brake run.
 get inBrakeRun(){return carsOver(this.s,brakeRun.from,brakeRun.to)>0}
 update(dt){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
  for(let i=0;i<n;i++)this.step(h)
 }
}
