// Jersey Devil Coaster's supply: five cabinets in the power room under the rear
// end of the load platform, reached by the crew's stairs at that end (the
// player), and maintenance's jobs around the ride at opening and closing.
// DOM-free; mixed into the ride like platform.js.
//
// That the room is there and how one gets to it is from the player. What stands
// in it is not public: the five cabinets, what each one feeds, the order they
// go on and how long each takes are taken over from Iron Menace and Hydra
// (REALISM.md).
import {radio} from '../../engine/messages.js'
import {brakes,speeds,xAt,half,onTable} from './track.js'

// The room in its own plan, the one iron-menace/cabinets.js builds from: the
// cabinets along one long wall, their fronts to +z, the door in the wall at
// +x. here: where that plan's zero is in the ride's own axes, turned half
// round, so that the door is in the platform's rear wall beside the stairs.
export const here={x:-7.65,z:.77}
export const plan={x0:1.3,x1:7.43,z0:3.42,z1:5.92,floor:.06,ceil:2.1,front:3.92,wall:7.55,door:{z0:4.8,z1:5.75}}
export const turned=p=>({...p,x:here.x-p.x,z:here.z-p.z})
// In the order they go on, from the door inward. x: the middle of each one in
// the plan; w: width.
export const cabinets=[
 {id:'main',x:6.1,w:.8,name:'MAIN DISCONNECT',text:'main disconnect'},
 {id:'plc',x:4.98,w:1.3,name:'RIDE CONTROL · PLC',text:'PLC cabinet'},
 {id:'lift',x:3.82,w:.9,name:'LIFT DRIVE',text:'lift drive'},
 {id:'tires',x:2.86,w:.9,name:'TIRE AND TABLE DRIVES',text:'tire and table drives'},
 {id:'air',x:1.88,w:.94,name:'BRAKE AIR',text:'air compressor'}
]
// The same room where it stands: x0 to x1 inside, out to the door's face.
export const room={x0:here.x-plan.x1,x1:here.x-plan.x0,z0:here.z-plan.z1,z1:here.z-plan.z0,floor:plan.floor,ceil:plan.ceil,wall:here.x-plan.wall,door:{x:here.x-plan.wall,z0:here.z-plan.door.z1,z1:here.z-plan.door.z0}}
export const cabinetSpot=id=>({...turned({x:cabinets.find(c=>c.id===id).x,z:plan.front+.62}),y:plan.floor})
// Seconds until each is up once it is fed: the PLC's start-up, the lift
// drive's capacitors charging, the small drives' self test.
export const upTime={plc:14,lift:8,tires:5}
export const lowAir=85           // psi, the brakes' minimum
export const chainLook=8         // seconds of empty chain at speed that count as a look at it
const testStep=.36               // from one brake to the next in the brake test

export function installPower(s){
 s.supply={main:true,plc:true,lift:true,tires:true,air:true,ready:{plc:1,lift:1,tires:1}}
 s.brakeTest=null;s.brakeTestAt=null;s.field=null;s.screenCold=false
}
// How the ride stands overnight: everything off, the receiver bled down, every
// train in its bay behind its door.
export function lieDark(s,stand){
 Object.assign(s.supply,{main:false,plc:false,lift:false,tires:false,air:false,ready:{plc:0,lift:0,tires:0}})
 s.airBase=s.air=0;s.latched=true;s.screenCold=true;s.keyAway=true
 Object.assign(s.desk,{power:false,powerKey:false,prosafe:false})
 for(const t of s.trains)stand(t,t.id+1)
}

// ---- Maintenance's jobs, step by step: each yields until the next tick.
function*wait(sec){while(sec>0)sec-=yield}
// Keeps one of a panel's buttons down until done() says so, and lets go of it
// for as long as why() has a reason against it.
function*hold(s,where,id,done,why){
 const q=s.at(where)
 while(!done()){
  const no=why();if(s.field)s.field.why=no
  if(!no!==q[id])s.localPress(where,id,!no)
  yield
 }
 if(s.field)s.field.why=null
 if(q[id])s.localPress(where,id,false)
}
// A panel's red button in, seen by the control system, and out again.
function*tryStop(s,where){s.localPress(where,'estop');yield*wait(1.6);if(s.at(where).estop)s.localPress(where,'estop')}
// Their hasp and padlock on the room's LOCKOUT, or off it.
function*locking(s,on){let dt=0;while(!s.roomWork(on,dt))dt=yield}
// The table to bay n, or home at 0, from the transfer panel.
function*table(s,n){
 const q=s.transfer,to=n?'storage':'run',there=()=>s.table.at===n&&s.table.locked
 if(there())return
 while(q.dest!==to){s.localPress('transfer','dest');yield*wait(.7)}
 while(n&&q.bay!==n){s.localPress('transfer','bay');yield*wait(.45)}
 yield*wait(.4);yield*hold(s,'transfer','move',there,()=>s.moveWhy(n));yield*wait(.4)
}
const tires=(s,id,done)=>hold(s,'transfer',id,done,()=>!s.table.locked?'TABLE NOT LOCKED':s.jogsAt('transfer',id).map(k=>s.manualWhy(k)).find(Boolean)??null)
const list=l=>l.length<2?''+l[0]:l.slice(0,-1).join(', ')+' and '+l.at(-1)
const jobs={
 *lockOff(s,f){
  yield*wait(3);yield*locking(s,false)
  s.keyAway=false;s.event('keyIn')
  radio(s,'Maintenance','Jersey Devil, the track walk is done and everybody is off the track. Rail, chain, tires, brakes and all four trains are good. My lock is off, the LOCKOUT in the power room is ON and the PROSAFE KEY is back in your panel.')
  yield*wait(2)
 },
 *cabinetsOn(s,f){
  yield*wait(5)
  while(s.lockout.room.locks.length)yield
  for(const {id} of cabinets){f.at=id;yield*wait(1.5);f.press=id;yield*wait(.5);s.throwSwitch(id,true);yield*wait(.6);f.press=null}
  while(!s.supplyReady)yield
  radio(s,'Maintenance','Jersey Devil, the cabinets are on and the air is coming up. You can turn the panel on.')
 },
 *cabinetsOff(s,f){
  yield*wait(5)
  for(const {id} of [...cabinets].reverse()){f.at=id;yield*wait(1.4);f.press=id;yield*wait(.5);s.throwSwitch(id,false);yield*wait(.5);f.press=null}
  f.at=null;yield*locking(s,true)
  radio(s,'Maintenance','Jersey Devil, everything is off and I have locked it out in the power room. Good night.')
 },
 // Round the ride with nothing on it: the E-stops at the block brake and the
 // final brakes, then the chain, run empty from the panel at its foot.
 *look(s,f){
  yield*wait(8);f.at='block';yield*wait(1);yield*tryStop(s,'block');yield*wait(8)
  f.at='brakes';yield*wait(1);yield*tryStop(s,'brakes');yield*wait(10)
  f.at='lift';yield*wait(1);yield*hold(s,'lift','forward',()=>!s.opening||s.opening.chain>=chainLook,()=>s.manualWhy('liftFwd'))
  yield*wait(2);yield*tryStop(s,'lift');yield*wait(1)
  radio(s,'Maintenance','Jersey Devil, I tried the E-stops at the block brake, the final brakes and the lift, they are all out again. The chain runs clean and the anti-rollbacks fall. Reset when you are ready.')
 },
 // Trains out of their bays and up to the platform, as many as there is room
 // for: two stand there one behind the other.
 *bring(s,f){
  yield*wait(7);f.at='transfer';const got=[]
  for(;;){
   let t=s.trains.find(t=>!t.stored&&(t.lane||t.back>0))??s.onTrack.find(t=>['pre','turn'].includes(t.phase))
   if(!t){if(!s.roomForTrain)break;t=s.trains.find(t=>t.stored);if(!t)break}
   if(t.stored){yield*table(s,t.stored);yield*tires(s,'forward',()=>!t.stored);yield*wait(.5)}
   else if(t.back>0)yield*tires(s,'forward',()=>!(t.back>0))
   yield*table(s,0)
   if(t.phase==='turn'&&!atTable(t)){yield*walk(f,'brakes',10);yield*letDown(s,t);yield*walk(f,'transfer',10)}
   yield*tires(s,'forward',()=>t.phase==='station'&&(s.toEnd(t)<.02||s.ahead(t).gap<.62));got.push(t.id+1);yield*wait(.6)
  }
  yield*table(s,0)
  const left=s.trains.filter(t=>t.stored).length,stops=!!s.opening&&!s.opening.seen?.transfer
  if(stops){yield*wait(.6);yield*tryStop(s,'transfer')}
  radio(s,'Maintenance','Jersey Devil, '+(got.length?'train'+(got.length>1?'s ':' ')+list(got)+(got.length>1?' are':' is')+' on the platform and the table is home and locked.':'the table is home and locked.')+(stops?' I tried the E-stop on the transfer panel, it is out again.':'')+(left?' Send '+(got.length>1?'them':'it')+' round, then call me for the other '+(left>1?left:'one')+'.':' That is all of them. She is yours.'))
 },
 // Every train into its bay: the platform's are pushed back onto the table, the
 // others let down from their brakes, the nearest first.
 *store(s,f){
  yield*wait(7);const go=(at,sec)=>walk(f,at,sec)
  yield*go('transfer',0)
  while(s.trains.some(t=>!t.stored)){
   const on=s.onTrack,of=p=>on.filter(t=>t.phase===p).sort((a,b)=>a.s-b.s)[0]
   let t=s.trains.find(t=>!t.stored&&(t.lane||t.back>0))??s.tableTrain
   if(!t){
    if(!s.tableHome){yield*go('transfer',10);yield*table(s,0)}
    const p=of('pre')??on.find(t=>t.phase==='turn'&&atTable(t))
    if(p){yield*go('transfer',10);const back=nose(p)>onNose;yield*tires(s,back?'reverse':'forward',()=>!!s.tableTrain);continue}
    // Something still on its way comes to its brakes by itself.
    if(on.some(t=>Math.abs(t.v)>.01||['course','course2'].includes(t.phase))){yield;continue}
    const r=of('station')
    // The crew brings down the bars the contacts had let go.
    if(r){yield*go('transfer',10);while(s.platformTrains.some(t=>t.seats.some(x=>!x.past&&!x.out)))yield;yield*tires(s,'reverse',()=>!!s.tableTrain);continue}
    const b=of('turn')??of('brakes')
    if(b){yield*go('brakes',10);yield*letDown(s,b);continue}
    const q=of('block')
    if(q){yield*go('block',14);yield*hold(s,'block','forward',()=>q.phase!=='block',()=>s.manualWhy('blockFwd'));continue}
    // One that was left on the lift, or before it, goes over the top.
    const l=of('lift')??of('launch')
    if(l){yield*go('lift',12);yield*hold(s,'lift','forward',()=>!['launch','lift'].includes(l.phase),()=>s.manualWhy('liftFwd'));continue}
    yield;continue
   }
   yield*go('transfer',10);const free=n=>!s.trains.some(o=>o.stored===n)
   if(!(t.back>0)&&!(s.table.at&&s.table.locked&&free(s.table.at))){yield*wait(.5);yield*table(s,free(t.id+1)?t.id+1:[1,2,3,4].find(free))}
   yield*tires(s,'reverse',()=>!!t.stored);yield*wait(.5)
  }
  yield*go('transfer',10);yield*table(s,0)
  radio(s,'Maintenance','Jersey Devil, all four trains are in their bays, the doors are coming down and the table is home. The panel is yours again.')
 }
}
const nose=t=>xAt(t.s)+half,onNose=onTable+half+.2
// Far enough down from the final brakes for the table's own tires.
const atTable=t=>nose(t)>-29.3&&nose(t)<0
// From one panel to the next on foot.
function*walk(f,at,sec){if(f.at!==at){f.at=null;yield*wait(sec);f.at=at;yield*wait(.8)}}
const letDown=(s,t)=>hold(s,'brakes','forward',()=>t.phase==='pre'||t.phase==='turn'&&atTable(t),()=>s.manualWhy('brakesFwd'))
export const jobNames={lockOff:'taking their lock off',cabinetsOn:'switching the cabinets on',cabinetsOff:'switching the cabinets off',look:'going round the brakes and the lift',bring:'bringing trains out of the bays',store:'putting the trains away'}

export const powerMethods={
 // The chain at speed by hand with nothing on the lift.
 get chainAlone(){return !!this.jog.liftFwd&&this.chainV>speeds.lift*.9&&!this.occupied('lift')},
 get supplyReady(){const r=this.supply.ready;return r.plc===1&&r.lift===1&&r.tires===1},
 get compressor(){return this.supply.main&&this.supply.air},
 // The compressor's motor runs until the receiver is full, then now and then
 // for what the brakes have used.
 get pumping(){return this.compressor&&!this.fault('air')&&(this.airBase<this.airTarget-.5||this.time%95<13)},
 // What keeps the drives and brakes from working, or null.
 get supplyBlock(){return this.supply.ready.tires<1?'TIRE DRIVES HAVE NO SUPPLY':this.airBase<lowAir?'LOW BRAKE AIR':null},
 // ---- The cabinets' switches. Returns whether it moved.
 throwSwitch(id,value){
  const q=this.supply
  if(!(id in q.ready)&&id!=='main'&&id!=='air')return false
  const on=value??!q[id];if(on===q[id])return false
  // Nothing goes on while anybody is still locked out.
  const l=on&&this.lockout.room.locks[0]
  if(l){this.tell(l.who==='op'?'Your lock is still on the LOCKOUT in here. Take it off first.':"Maintenance's lock is on the LOCKOUT in here: somebody may still be on the track. Nothing goes on until they take it off.");return false}
  q[id]=on;this.event('breaker')
  // The controller logs what it can still see.
  if(q.ready.plc===1&&id!=='main'&&id!=='plc')this.record({lift:'LIFT DRIVE',tires:'TIRE AND TABLE DRIVES',air:'AIR COMPRESSOR'}[id]+(on?' SWITCHED ON':' SWITCHED OFF'),!on&&this.run)
  return true
 },
 // Somebody in the power room.
 inCabinets(o){return !!o&&Math.abs((o.y??9)-room.floor)<.5&&o.x>room.wall&&o.x<room.x1&&o.z>room.z0&&o.z<room.z1},
 // The next switch in order for whoever stands in front of them: on from the
 // main in the morning, off from the far end back at night.
 get nextSwitch(){
  const q=this.supply,name=id=>cabinets.find(c=>c.id===id).name
  if(this.lockout.room.locks.length||this.lockBusy('room','maintenance')||this.field?.kind.startsWith('cabinets'))return null
  if(this.shutdown){
   if(this.desk.powerKey)return null
   const c=[...cabinets].reverse().find(c=>q[c.id]);return c?{id:c.id,label:'Switch off: '+name(c.id)}:null
  }
  const c=cabinets.find(c=>!q[c.id]);return c?{id:c.id,label:'Switch on: '+name(c.id)}:null
 },
 supplyStep(dt){
  const q=this.supply,r=q.ready,d=this.desk
  for(const k of ['plc','lift','tires']){
   const on=q.main&&q[k],was=r[k];r[k]=on?Math.min(1,r[k]+dt/upTime[k]):0
   if(was<1&&r[k]===1&&k==='plc'){this.record('CONTROLLER RUNNING');if(d.powerKey)this.powerOn()}
   if(was===1&&!on){
    if(k==='plc'){this.screenCold=true;this.jog={};if(d.power){d.power=false;this.halt('CONTROL POWER LOST',true)}}
    else if(this.run){const text=k==='lift'?'LIFT DRIVE HAS NO SUPPLY':'TIRE DRIVES HAVE NO SUPPLY';this.alarm(text);this.halt(text,false)}
   }
  }
 },
 // The panel comes alive. After a cold start the screen starts too and the
 // safety circuit waits for its reset.
 powerOn(){
  this.desk.power=true;this.record('CONTROL POWER ON')
  if(!this.screenCold)return
  this.screenCold=false;this.screenBack=this.time+18;this.latched=true
 },
 // ---- The brake test on the screen's page DAILY TESTS: every brake open and
 // shut, one after another round the ride, with no train on any of them.
 get brakeTestBlock(){
  return this.stopBlock||(this.desk.mode!=='manual'?'NOT IN MANUAL':null)||this.manualBlock||(['block','brakes','prestation','station'].some(b=>this.occupied(b))?'TRAIN ON THE BRAKES':null)
 },
 startBrakeTest(){
  const why=this.brakeTestBlock;if(why)return this.refuse('BRAKE TEST REFUSED · '+why)
  if(this.brakeTest)return false
  this.brakeTest={t:0,n:-1};this.record('BRAKE TEST STARTED');return true
 },
 brakeTestStep(dt){
  const q=this.brakeTest;if(!q)return
  if(this.brakeTestBlock){this.brakeTest=null;this.record('BRAKE TEST STOPPED',true);return}
  q.t+=dt;const n=Math.floor(q.t/testStep);if(n!==q.n){q.n=n;if(n<brakes.length)this.event('brakeOpen')}
  if(q.t>brakes.length*testStep+1){
   this.brakeTest=null;if(this.fault('blockBrake')){this.record('BRAKE TEST FAILED · '+this.fault('blockBrake').text,true);return}
   this.brakeTestAt=this.time;this.record('BRAKE TEST PASSED · '+brakes.length+' BRAKES')
  }
 },
 // The brake that is just being tried, or null; whether it is open right now.
 get brakeTried(){const q=this.brakeTest;return q?brakes[Math.min(brakes.length-1,Math.max(0,q.n))]:null},
 inTest(b){const q=this.brakeTest,n=q?brakes.indexOf(b):-1;return n>=0&&q.t>=n*testStep&&q.t<n*testStep+.8},
 // Whether a train out of a bay finds a place at the platform.
 get roomForTrain(){const on=this.onTrack;return on.filter(t=>['station','pre','turn'].includes(t.phase)).length<2&&!on.some(t=>t.phase==='launch')},
 get storedTrains(){return this.trains.filter(t=>t.stored).length},
 get tableHome(){return this.table.at===0&&this.table.locked},
 // ---- Maintenance sent to do one of the jobs above.
 sendField(kind){
  if(this.field||!jobs[kind])return false
  const f=this.field={kind,at:null,press:null,why:null,since:this.time};f.run=jobs[kind](this,f);f.run.next();return true
 },
 cancelField(){if(!this.field)return false;this.releasePanels();this.field=null;return true},
 fieldStep(dt){const f=this.field;if(f&&f.run.next(dt).done&&this.field===f)this.field=null}
}
