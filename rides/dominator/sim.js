import {thermalFlow} from './air.js'
import {Walker,layout,rows,starts,passengerRoute} from './platform.js'
// Both the renderer and restraint feedback sample this inspection route.
export const restraintSeconds=1.8
export function restraintTravel(motion,t){
 const fraction=smooth(t/restraintSeconds)
 return motion==='locking'?fraction:1-fraction
}
export const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
const G=9.80665,dt=1/240,PI=Math.PI,home=[-2.56,2.55],dropHome=[-4.12,2.45]
function waypoint(i,u,r){
 let a=i*PI/2
 return [u*Math.cos(a)+r*Math.sin(a),r*Math.cos(a)-u*Math.sin(a)]
}
// Seats in checking order from the given side of the car: that side first,
// nearest end first, then round the car past each corner.
export function checkOrder(side,dir=1){
 return [0,1,2,3].flatMap(j=>{const s=((side+dir*j)%4+4)%4,ks=Array.from({length:rows[s]},(_,k)=>starts[s]+k);return dir>0?ks:ks.reverse()})
}
export function inspect(n,home=[-2.56,2.55],first=0,bank=null,dir=1){
 let segments=[],start=0,pos=home,angle=first?first*PI/2:2.39,checked=0,distance=0
 function visit(end,face,seat=-1){
  const fromBar=bank?.[seat]?.bar??1,fromBelt=bank?.[seat]?.belt??1
  const lowerTime=fromBar<1?1.18:0,buckleTime=fromBelt<1?1.07:0,repair=lowerTime+buckleTime
  const length=Math.hypot(end[0]-pos[0],end[1]-pos[1]),duration=seat>=0?(first?1.59+repair+(bank?.[seat]?.checkTime||0):.96):length/1.65+.09
  segments.push({repair,fromBar,fromBelt,lowerTime,buckleTime,start,end:start+duration,from:pos,to:end,angle,face,seat,checked,distance,length})
  if(seat>=0)checked++
  start+=duration;pos=end;angle=face;distance+=length
 }
 for(let j=0;j<4;j++){
  const side=((first+dir*j)%4+4)%4
  let face=PI+(first+dir*j)*PI/2
  for(let q=0;q<rows[side];q++){
   const k=dir>0?q:rows[side]-1-q
   let seat=starts[side]+k
   if(seat>=n)continue
   let p=waypoint(side,layout[seat].u,layout[seat].depth+1.215)
   visit(p,face);visit(p,face,seat)
  }
  visit(waypoint(side,dir*2.87,2.68),face+dir*PI/4)
 }
 visit(home,first?PI+(first+dir*4)*PI/2:2.39+2*PI)
 return {duration:start+.8,at(t){
  let seg=segments.find(x=>t<x.end)
  if(!seg)return {x:home[0],z:home[1],angle:first?PI+first*PI/2:2.39,seat:-1,checked:n,reach:0,swing:0,wave:smooth((t-start)*2)}
  let {from,to,angle,face,seat,checked,length,distance}=seg
  const q=(t-seg.start)/(seg.end-seg.start),u=.65*q+.35*smooth(q)
  const elapsed=t-seg.start
  const check=(elapsed-seg.repair)/(seg.end-seg.start-seg.repair)
  let reach=seat<0?0:smooth(q*3)*smooth((1-q)*3)*(1-.042*Math.sin(q*PI*6))
  return {x:from[0]+(to[0]-from[0])*u,z:from[1]+(to[1]-from[1])*u,angle:angle+(face-angle)*smooth(q),
   repair:seg.repair,fromBar:seg.fromBar,fromBelt:seg.fromBelt,
   lower:seg.lowerTime?smooth((elapsed-.15)/.9):1,
   buckle:seg.buckleTime?smooth((elapsed-seg.lowerTime-.16)/.77):1,
   barPull:seat<0?0:smooth((check-.12)/.19)*smooth((.47-check)/.1),
   beltPull:seat<0?0:smooth((check-.49)/.19)*smooth((.81-check)/.1),
   seat,checked:checked+Number(seat>=0&&check>(first?.82:.68)),reach,sideways:length?Math.cos(Math.atan2(to[1]-from[1],to[0]-from[0])+angle+(face-angle)*smooth(q)):0,
   stride:length?Math.sin(Math.atan2(to[1]-from[1],to[0]-from[0])+angle+(face-angle)*smooth(q)):0,
   swing:length?Math.sin((distance+length*u)*5.1)*Math.sin(PI*q)**.4:0,wave:0}
 }}
}
const atHome={x:home[0],z:home[1],angle:2.39,reach:0,swing:0,wave:0,seat:-1}
export class Simulator{
 constructor(drop=false,event=()=>{}){
  Object.assign(this,{drop,event,phase:'idle',t:0,time:0,bank:0,height:0,v:0,g:1,air:1,tank:0,
   count:0,group:12,gate:1,bar:0,checked:0,cycles:0,riders:0,stop:false,done:false,
   hold:0,auto:false,cool:0,peak:0,topSpeed:0,peakG:1,lowG:1,mass:0,key:"run",walker:null,verified:Array(12).fill(false),manual:false,staffGate:0,crewClear:false,delay:0})
 }
 get supplyRate(){return .023}
 get power(){return this.key!=='off'}
 get run(){return this.key==='run'}
 setKey(key){
  if(!['off','maint','run'].includes(key)||this.stop||this.count||this.walker||this.staffGate>0||this.phase!=='idle')return false
  this.key=key;this.auto=false;this.clear();this.event('key');return true
 }
 get canWalk(){return this.run&&!this.stop&&!this.walker&&!this.staffGate&&this.phase==='idle'&&!this.height}
 walk(body=new Walker()){
  if(!this.canWalk)return false
  this.auto=false;this.walker=body;this.crewClear=false;this.hold=0
  if(this.bar&&!this.done)this.manual=true
  return true
 }
 verify(i){
  if(!this.walker||!this.walker.canReach(i)||!this.bar||this.stop||this.done||this.verified[i]||this.phase!=='idle')return false
  this.verified[i]=true;this.checked=this.verified.filter(Boolean).length;this.event('tick');return true
 }
 enter(){
  if(!this.walker?.inside)return false
  this.walker=null
  if(this.manual&&this.checked===12&&this.bar&&!this.done){this.crewClear=true;this.event('ready')}
  return true
 }
 mode(p){this.phase=p;this.t=0;this.cool=0;if(p==='lift')this.liftCharge=null
  if(p==='flight'||p==='summit'||p==='lift'||p==='bounce'&&this.drop){
   // Effective cylinder pressure relative to supported load, including a small line loss.
   this.drive=this.mass?this.tank*2700/(.93*(this.actualMass||this.mass)):1
   if(this.splitWeigh){
    const a=this.pneumatics
    this.drive*=1+.009*(1-this.mass/2700)+.00018*((a?.tank??38)-38)
   }
  };this.event(p)}
 get entrance(){return this.phase==='resetting'?smooth((this.t-.8)/.8):this.done?0:this.gate}
 get exit(){return this.phase==='resetting'?1-smooth(this.t/.8):this.done?this.gate:0}
 get crew(){if(this.phase==='recall')return {...this.route.at(this.interruptedAt+this.t),reach:0,wave:0};return this.phase==='checking'?this.route.at(this.t):{...atHome,x:this.drop?dropHome[0]:home[0],z:this.drop?dropHome[1]:home[1],wave:this.crewClear&&!this.done?1-smooth(this.height/.66):0}}
 get secured(){return this.run&&!this.walker&&this.count===this.group&&!this.gate&&this.bar===1&&this.checked===(this.manual?12:this.group)&&this.crewClear&&this.staffGate===0&&!this.stop&&this.power&&!this.done}
 // Normalized receiver and shot pressures. The receiver has much more volume.
 transferAir(target,port){
  const head=Math.max(0,(340*this.air-300*this.tank)/340)
  const a=this.pneumatics
  const conductance=a?.stuck?.12:a?Math.sqrt(295/(273+a.receiver))*Math.min(1,.08+a.valve):1
  const flow=Math.min(Math.max(0,target-this.tank),dt*port*Math.sqrt(head)*conductance)
  this.tank+=flow
  if(a)thermalFlow(this,flow)
  else this.air=Math.max(0,this.air-.057*flow)
  return flow/dt
 }
 get targetTank(){return Math.min(1,.93*this.mass/2700)}
 get ready(){return this.phase==='armed'&&this.secured&&this.mass>0&&this.tank>=this.targetTank-.001}
 get next(){
  if(this.stop)return this.phase==='idle'?'reset':''
  if(!this.run)return "power"
  if(this.walker)return ""
  if(this.ready)return 'boost'
  if(this.phase!=='idle')return ''
  if(this.done)return this.bar?'bars':!this.gate?'gates':'load'
  if(this.staffGate>0)return ''
  if(!this.count)return !this.gate?'gates':'load'
  if(this.gate)return 'gates'
  if(!this.bar)return 'bars'
  if(!this.crewClear)return this.auto?"check":"walk"
  return this.secured&&this.air>.97?'fill':''
 }
 get hint(){
  if(this.stop)return this.phase==='idle'?['Emergency stop','Release the red stop, then unload if occupied.']:['Emergency stop','Wait for the car and crew to stop.']
  if(!this.power)return ['Power off','Turn the POWER key to RUN.']
  if(!this.run)return ['Maintenance','Empty platform · Test gates or select RUN.']
  const hints={
   resetting:['Resetting gates','Closing the exit and opening the entrance.'],boarding:['Boarding',Math.floor(this.count)+' of '+this.group+' riders seated.'],
   exiting:['Unloading','Guests are leaving the platform.'],
   closing:['Closing gates','Waiting for the gate interlock.'],opening:['Opening gates','Waiting for the gates to open.'],
   locking:['Locking restraints','Waiting for the bars to lower.'],unlocking:['Releasing restraints','Waiting for the bars to rise.'],
   checking:['Attendant on platform',this.checked===this.group?'Waiting for the all-clear.':this.checked+' of '+this.group+' checked. Try the Crew camera.'],
   weighing:['Weighing car','Measuring the loaded gondola.'],charging:['Filling tank','Charging for a '+this.mass.toLocaleString()+' kg load.'],
   armed:['Ready to dispatch',this.hold?'Keep holding BOOST · '+Math.floor(100*this.hold)+'%':'Hold BOOST for one second.'],
   delay:['Launch armed','Stand by for automatic launch.'],lift:['Lifting car','Ascending to 175 ft.'],summit:['At the summit','Stand by for Turbo Drop.'],
   flight:['Space Shot','Pneumatic launch in progress.'],
   bounce:[this.v>0?'Rebound':this.drop?'Turbo Drop':'Descent','Automatic cycle in progress.'],
   return:['Returning','Lowering the car to the platform.'],abort:['Returning','Controlled return to the platform.'],
   lower:['Cycle cancelled','Lowering the car to the platform.'],settle:['Car settling','Waiting for the car to come to rest.'],
   fillhold:['Tank charged','Holding pressure for dispatch.'],vent:['Venting','Releasing tank pressure.'],jog:['Maintenance jog','Car moving under jog control.'],
   weighed:['Car weighed','Ready to fill.'],recall:['Crew returning','Checks invalidated.']
  }
  if(this.phase!=='idle')return hints[this.phase]||[this.phase.toUpperCase(),'']
  if(this.staffGate>0)return ['Closing staff gate','Waiting for the booth gate to close.']
  return ({load:this.done?['Ready to unload','Press UNLOAD to let riders exit.']:['Ready to load','Turn LOAD to board '+this.group+' riders.'],
   gates:this.gate?['Boarding complete','Close the boarding gate with GATES.']:['Gates closed','Open the exit with GATES.'],
   bars:this.done?['Back at station','Turn RESTRAINTS to release riders.']:['Platform secured','Turn RESTRAINTS to lower the bars.'],
   walk:['Restraints locked','Walk out to check all 12 seats or call Crew.'],check:['Restraints locked','Attendant preparing to check seats.'],fill:['Platform clear','Press FILL to weigh the car and charge.']})[this.next]||['Refilling supply','Waiting for air pressure.']
 }
 clear(){this.manual=false;this.verified=Array(12).fill(false);this.checked=0;this.crewClear=false;this.hold=0}
 action(k){
  if(k==='stop'){
   if(this.stop)return false
   this.auto=false;this.stop=true;this.clear()
   if(this.phase==='checking'){this.interruptedAt=this.t;this.mode('recall')}
   else if(!['idle','boarding','exiting','opening','closing','locking','unlocking','abort','resetting','recall'].includes(this.phase)){
    this.done=true;this.mode('abort')
   }
   this.event('stop');return true
  }
  if(k==='reset'&&this.stop&&this.phase==='idle'){this.stop=false;this.event('reset');return true}
  if(this.stop)return false
  if(this.walker||this.staffGate>0)return false
  if(k==='power')return this.setKey(({run:'off',off:'maint',maint:'run'})[this.key])
  if(k==='walk')return this.walk()
  if(!this.run&&k!=='gates')return false
  if(!this.power)return false
  if(k==='boost'&&this.ready&&this.hold>=1){
   this.hold=0;this.delay=.75+Math.random()*1.65;this.mode(this.drop?'lift':'delay');return true
  }
  if(k==='return'&&['armed','weighed','weighing','charging','delay','lift','summit'].includes(this.phase)){
   this.clear();this.done=true;this.auto=false;this.mode('abort');return true
  }
  if(k==='dump'&&this.phase==='armed'){this.tank=0;return this.action('return')}
  if(this.phase!=='idle')return false
  if(k==='gates'&&!this.bar){this.mode(this.gate?'closing':'opening');return true}
  if(k==='bars'&&this.count&&!this.gate&&(!this.done||this.bar)){this.clear();this.mode(this.bar?'unlocking':'locking');return true}
  if(this.next!==k&&!(k==='check'&&this.next==='walk'))return false
  if(k==='load')this.mode(this.done?'exiting':'boarding')
  if(k==='check'){this.clear();this.route=inspect(this.group,this.drop?dropHome:home);this.mode('checking')}
  if(k==='fill'||k==='weigh'){
   this.hold=0;this.peak=0;this.topSpeed=0;this.peakG=this.lowG=1
   this.mass=1840+this.group*68+Math.round(Math.random()*100)
   this.mode('weighing')
  }
  return true
 }
 tick(delta,pressed=false){
  this.bank+=delta
  while(this.bank>=dt){this.bank-=dt;this.update(pressed)}
 }
 update(pressed){
  this.time+=dt;this.t+=dt;this.cool+=dt
  const t=this.t,p=this.phase,n=this.group
  if(this.power)this.air=Math.min(1,this.air+dt*this.supplyRate)
  let movingGate=this.staffGate>0
  this.staffGate=Math.min(1,Math.max(0,this.staffGate+(this.walker?1:-1)*dt*2.12))
  if(movingGate&&!this.staffGate)this.event('latch')
  if(this.walker)return
  if(p==='idle'||p==='armed'){
   if(this.auto&&this.cool>1.15&&this.next&&this.next!=='boost'){this.action(this.next);return}
   this.hold=this.ready&&(pressed||(this.auto&&this.cool>1))?this.hold+dt:0
   if(this.hold>=1)this.action('boost')
   return
  }
  const finish=()=>{this.mode('idle');this.event('click')}
  if(p==='boarding'||p==='exiting'){
   const exit=p==='exiting'
   if(!this.manifest||this.manifest.exit!==exit||this.manifest.n!==n){
    this.manifest={exit,n,finish:layout.slice(0,n).map((l,i)=>(exit?n-i-1:i)*1.02+passengerRoute(this.drop,exit||this.access&&i===n-1,layout[this.places?.[i]??l.seat]).total/1.97+.8)}
   }
   let passed=0
   for(let k=0;k<n;k++){
    if(t<this.manifest.finish[exit?n-k-1:k])break
    passed++
   }
   this.count=exit?n-passed:passed
   if(passed===n){
    if(!this.count){this.group=9+Math.floor(Math.random()*4);this.mass=0;this.clear();this.mode('resetting');return}
    finish()
   }
   return
  }
  if(p==='resetting'){if(t>=1.6){this.done=false;finish()}return}
  if(p==='opening'||p==='closing'){this.gate=p==='opening'?smooth(t/1.4):1-smooth(t/1.4);if(t>=1.4)finish();return}
  if(p==='locking'||p==='unlocking'){this.bar=restraintTravel(p,t);if(t>=restraintSeconds)finish();return}
  if(p==='checking'){
   const checked=this.route.at(t).checked
   if(this.checked!==checked){this.checked=checked;this.verified[this.route.at(t).seat>=0?this.route.at(t).seat:checked-1]=true;this.event('tick')}
   if(t>=this.route.duration){this.crewClear=true;finish();this.event('ready')}
   return
  }
  if(p==='recall'){
   if(this.route.at(this.interruptedAt+t).seat>=0)this.interruptedAt+=dt*12
   if(t>=this.route.duration-this.interruptedAt)finish()
   return
  }
  if(p==='vent'){
   this.tank=Math.max(0,this.tank-dt*.44)
   if(!this.tank)this.mode('weighed')
   return
  }
  if(p==='weighed'||p==='fillhold')return
  // Operator Down before dispatch: the weigh lift lowers and the tank vents.
  // Restraints stay locked until the tank reads empty.
  if(p==='lower'){
   const descent=Math.min(.86,this.height/dt)
   this.height=Math.max(0,this.height-dt*descent);this.v=this.height?-descent:0;this.g=1
   this.tank=Math.max(0,this.tank-dt*.155)
   if(!this.height&&!this.tank){this.mass=0;finish()}
   return
  }
  // Residual air left under the piston: the car settles onto its home stop.
  if(p==='settle'){
   this.height=Math.max(0,this.height-dt*.024);this.v=-.024
   if(!this.height){this.v=0;finish()}
   return
  }
  // Maintenance raise and lower at crawl speed. The car holds wherever the jog stops.
  if(p==='jog'){
   const goal=this.jogTarget??0,gap=goal-this.height
   const speed=Math.max(-.3,Math.min(.3,gap*1.6))
   this.v+=(speed-this.v)*Math.min(1,dt*4)
   this.height=Math.max(0,Math.min(9.15,this.height+this.v*dt));this.g=1
   if(Math.abs(gap)<.002){this.height=goal;this.v=0;if(!goal)finish()}
   return
  }
  if(p==='weighing'){
   const x=Math.min(t/1.8,1)
   const base=this.weighStart||0
   this.height=base+(.66-base)*smooth(x);this.v=(.66-base)*6*x*(1-x)/1.8
   this.g=x<1?1+(.66-base)*(6-12*x)/3.24/G:1
   if(t>=2.4)this.mode(this.splitWeigh?'weighed':'charging')
   return
  }
  if(p==='charging'){
   const stalled=this.fillStall&&this.tank>=this.fillStall.at*this.targetTank
   this.flow=stalled?0:this.transferAir(this.targetTank,.34*smooth(t/.18))
   if(this.tank>=this.targetTank){
    this.flow=0;this.mode('armed');this.event('ready')
   }
   return
  }
  if(p==='delay'){if(t>=this.delay)this.mode('flight');return}
  if(p==='lift'){
   const duration=14.8/Math.sqrt(Math.max(.5,this.drive)),u=Math.min(t/duration,1),rise=53.34-.66
   this.height=.66+rise*smooth(u);this.v=rise*6*u*(1-u)/duration
   // The lift valve meters the turbo tank's charge into the cylinder.
   if(this.liftCharge==null)this.liftCharge=this.tank
   this.tank=this.liftCharge*(1-.74*smooth(u))
   this.g=u===1?1:1+rise*(6-12*u)/(duration*duration*G)
   this.topSpeed=Math.max(this.topSpeed,this.v);this.peak=this.height
   if(u>=1){this.liftCharge=null;this.summitTank=this.tank;this.refilledAt=null;this.mode('summit')}
   return
  }
  // Top brake holds the car while the turbo tank recharges for the drop.
  if(p==='summit'){
   const fill=2.6,from=this.summitTank??0
   this.flow=this.transferAir(from+(this.targetTank-from)*smooth(t/fill),.98)
   if(t>=fill&&(!this.pneumatics||this.pneumatics.brake>.98)&&this.tank>=this.targetTank-.000001){
    this.refilledAt??=t
    if(t>=this.refilledAt+this.delay){this.mode('bounce');this.event('flight')}
   }
   return
  }
  let a=0
  const h=this.height,v=this.v
  const discharge=Math.min(this.tank,dt*(p==='abort'?.38:1.2))
  this.tank-=discharge
  if(this.pneumatics&&discharge){
   this.pneumatics.exhaust=discharge/dt
   this.pneumatics.tank-=discharge*16
  }
  if(p==='flight'){
   const y=Math.max(0,h-.66)
   const inlet=this.splitWeigh?smooth(t/.085):1
   const pressure=4*(this.drive||1)/(1+(y/11.082)**1.4)
   a=G*(inlet*(pressure-1)-1.454*(y/48.108)**3)-.0011*v*Math.abs(v)
   if(v<0)this.mode('bounce')
  }else if(p==='bounce'){
   const equilibrium=(this.drop?26.4:24.5)-13*smooth((t-5)/10)
   const drive=this.drive||1
   const damping=.316*(this.splitWeigh?Math.sqrt(2700/Math.max(1800,this.mass)):1)
   const cushion=(this.drop?.728:.807)*(equilibrium-h)*drive-damping*v
   if(this.splitWeigh){
    const start=this.drop?0:-2*G
    a=start+(cushion-start)*smooth(t/.14)
   }else a=cushion
   if(t>14&&h<16&&Math.abs(v)<2.5||t>17)this.mode(this.slowDown?'abort':'return')
  }else{
   const speed=this.slowDown?.38:p==='abort'?5.6:2.25,target=-Math.min(speed,h*.92)
   a=Math.max(-G*1.95,Math.min(2.85*G,(target-v)*1.75))
  }
  if(this.pneumatics&&(p==='flight'||p==='bounce')){
   const wind=this.wind*.447
   a-=.012*Math.tanh(v)+.000009*v*Math.hypot(v,wind)*295/(273+this.pneumatics.ambient)
  }
  if(this.slowDown&&p==='abort')a=Math.max(-G,Math.min(G,a))
  this.height+=v*dt+.5*a*dt*dt;this.v+=a*dt;this.g=1+a/G
  if(this.slowDown&&['flight','bounce'].includes(p)&&v*this.v<=0)this.mode('abort')
  this.peak=Math.max(this.peak,this.height);this.topSpeed=Math.max(this.topSpeed,Math.abs(this.v))
  this.peakG=Math.max(this.peakG,this.g);this.lowG=Math.min(this.lowG,this.g)
  if(p==='abort'&&this.height<=.006&&this.tank>0){this.height=this.v=0;this.g=1;return}
  if((p==='return'||p==='abort')&&this.height<.006&&this.v<=0){
   this.height=this.v=this.tank=0;this.g=1;this.done=true
   if(!this.stop&&p!=='abort'){
    if(this.run){this.cycles++;this.riders+=n}else this.testCycles=(this.testCycles||0)+1
    this.event('dock')
   }
   finish()
  }
 }
}
