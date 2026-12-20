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
// 6.7 s after it starts, then 8.9, 8.7, 8.6, 8.9 s apart), keeping every
// climb but the last below 46 m. The last pass is capped at 66 mph, not the published
// 70 mph: with any believable losses a train at 70 mph would climb past the
// top of a 185 ft spike, and the cap keeps an empty train (lighter, so it
// accelerates harder) from climbing higher than a full one.
import {geo,slope,height,curvature,carAt,CARS,pitch} from './track.js'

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
 {dir:1,v:29.5},
 {dir:-1,v:0,ret:true}
]
export const creep=.84, jogAt=geo.stationHalf+1.65
// Brake fins in the station: friction calipers that close on the fins when
// the train must stop. They are spring applied and opened by hydraulic
// pressure (RIDE ON), so they close on a power loss or an E-stop.
export const stationBrake={from:-geo.stationHalf-2,to:geo.stationHalf+2,decel:3.2}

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
  this.phase='idle' // idle, launch, return, creep, stopped
  this.thrust=0;this.brake=false;this.estop=false;this.apexes=[];this.peak=0;this.maxSpeed=0
  this.limOn=true
 }
 start(){this.phase='launch';this.pass=0;this.t=0;this.apexes=[];this.peak=0;this.maxSpeed=0}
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
  }
  a+=this.thrust
  // Station brakes: closed when stopped, on an E-stop, or for the final stop.
  this.brake=this.phase==='stopped'||this.phase==='idle'||this.estop&&this.inStation||this.phase==='creep'&&Math.abs(s)<.03
  let nv=v+a*dt
  // Last twisted climb, then one continuous backward approach. Fit a
  // stopping curve to the POV (61–75 s). This is an effective speed
  // envelope, not a claim that there are stators up the curved track.
  // Solve over the step to meet jog speed without overshooting the handoff.
  if(this.phase==='return'&&!this.estop&&nv<0){
   const b=tune.returnBrake,remaining=s-jogAt
   const limit=Math.sqrt(creep*creep+2*b*Math.max(0,remaining))
   if(-nv>=limit-b*dt){
    nv=-Math.max(creep,limit-b*dt)
    this.brake=true
    if(over)this.thrust=Math.min(tune.limForce*over/this.mass,b)
    if(remaining<=creep*dt+.5*b*dt*dt)this.phase='creep'
   }
  }else if(this.brake&&this.inStation){
   // Estimated brake staging. On a high-energy pass, trim only down
   // to rollback speed until the remaining run can absorb the stop.
   // Otherwise the train can strand just beyond the last brake on
   // the long unpowered flat at the rear.
   const run=dir>0?stationBrake.to-s:s-stationBrake.from
   const decel=stationBrake.decel
   const through=this.estop&&v*v>2*decel*run
   const b=through?Math.min(decel*dt,Math.max(0,Math.abs(nv)-4.5)):decel*dt
   nv=Math.abs(nv)<=b?0:nv-Math.sign(nv)*b
  }
  // Apex: the train has stopped climbing and starts back.
  if(this.phase==='launch'){
   if(v!==0&&Math.sign(nv)!==Math.sign(v)&&Math.abs(s)>geo.curveFrom){
    this.apexes.push({t:this.t,s,h:meanHeight(s),top:height(carAt(s,s>0?0:CARS-1))})
    this.pass++
    if(this.pass>=passes.length-1&&this.phase==='launch')this.phase='return'
   }
  }
  this.v=nv;this.s=s+nv*dt;this.t+=dt
  this.peak=Math.max(this.peak,Math.abs(this.s));this.maxSpeed=Math.max(this.maxSpeed,Math.abs(nv))
  if(this.phase==='creep'&&Math.abs(this.s)<.03&&Math.abs(this.v)<.05){this.v=0;this.phase='stopped';this.stopAt=this.t}
  if((this.phase==='stopped'||this.phase==='idle')&&this.v===0&&!this.inStation)this.phase='stuck'
 }
 get inStation(){return this.s>=stationBrake.from&&this.s<=stationBrake.to}
 update(dt){
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n
  for(let i=0;i<n;i++)this.step(h)
 }
}
