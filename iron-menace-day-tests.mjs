// Iron Menace: opening the ride from dark cabinets and locking it out at
// night, by the player step by step, with maintenance's help and by the crew.
import assert from 'node:assert/strict'
let seed=31
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/iron-menace/track.js')
const {newShift}=await import('./rides/iron-menace/shift.js')
const {cabinets,cabinetSpot,upTime}=await import('./rides/iron-menace/power.js')
const {emptyTrains}=await import('./rides/iron-menace/openclose.js')
const dt=.05
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);s.events.length=0;if(each&&each(s))return true}return false}
const last=s=>s.history[0]?.message
// Every step of locking out (or clearing it) at one of the two switches.
const locking=(s,at,who,on)=>{for(let k;(k=s.lockNext(at,who,on));)assert.equal(s.lockDo(at,k,who),null,k)}
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}
const hmi=(s,a)=>{s.press('hmiEnable',true);const ok=s.hmi(a);s.press('hmiEnable',false);return ok}
const calm={faultRate:0,issueRate:0}
const done=(s,id)=>(s.shutdown?s.closingList:s.openingList).find(k=>k.id===id).done
const holdTo=(s,id,until,sec=60)=>{const ok=s.panelPress(id,true)&&run(s,sec,until);s.panelPress(id,false);return ok}

// Two trains' worth of a dispatch at the desk.
function send(s){
 assert(run(s,150,s=>s.stationTrain&&!s.stationTrain.v&&s.floor>.995),'a train at the platform')
 const st=s.stationTrain
 if(!st.unlocked)assert(s.press('unlockAll'),last(s))
 assert(run(s,60,s=>st.seats.every(x=>x.cycled)),'the crew opens every seat');if(!s.locked)assert(s.press('lockAll'),last(s))
 assert(run(s,120,s=>s.dispatchReady),'ready to send '+s.inhibits)
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.5);s.press('dispatchL',false);s.press('dispatchR',false)
 assert(run(s,30,s=>st.phase!=='station'),'the empty train leaves')
}

// ---- Overnight, and the power coming up in order.
{
 const s=newShift({role:'operator',hour:9.5,crowd:1,seed:8,...calm}),q=s.supply
 assert(!q.main&&!q.plc&&!q.lift&&!q.tires&&!q.air&&s.airBase===0&&!s.desk.power&&!s.desk.panelKey&&!s.desk.keys.panelPower,'everything is off and the key is out')
 assert(s.lockedOut('maintenance','room')&&!s.lockout.room.on,'maintenance is locked out in the electrical room')
 assert(s.stationTrain===s.trains[0]&&s.closedUp&&s.floor===1,'one train closed in the station, platform up')
 assert(s.stored===s.trains[1]&&s.trains[1].phase==='storage'&&s.tableHome,'the other in the bay')
 assert(s.trains[1].seats.every(x=>x.sensed&&x.buckled),'its restraints closed')
 // Nobody works against somebody else's lock.
 assert.equal(s.throwSwitch('main'),false);assert(!q.main);for(const k of ['keyIn','haspOff','on'])assert(s.lockDo('room',k,'op'),k+' is refused');assert(s.lockedOut('maintenance','room'))
 assert(run(s,40,s=>s.lockRest('room')&&!s.field),'maintenance takes its lock off after the track walk')
 // Switches below a main that is off feed nothing.
 assert(s.throwSwitch('plc'));run(s,20);assert.equal(q.ready.plc,0)
 assert(!s.turn('panelPower',true)&&key(s,'panelPower',true));run(s,1);assert(!s.desk.power,'the desk stays dark without its PLC')
 assert(s.throwSwitch('main'));run(s,upTime.plc-1);assert(!s.desk.power);run(s,2);assert(s.desk.power&&s.latched,'the desk lights with the PLC, E-stop circuit to be reset')
 assert(s.time<s.screenBack,'the HMI starts up')
 run(s,20)
 // No drives, no air: it cannot start.
 s.press('estopReset');s.press('ack')
 assert.equal(s.press('rideStart'),false);assert.match(last(s),/TIRE DRIVES HAVE NO SUPPLY/)
 assert(s.throwSwitch('tires')&&s.throwSwitch('lift'));run(s,upTime.lift+1)
 assert.equal(s.press('rideStart'),false);assert.match(last(s),/BRAKE AIR LOW/)
 assert(s.throwSwitch('air'));assert(!done(s,'power'));assert(run(s,70,s=>done(s,'power')),'air up: '+s.airBase)
 s.press('estopReset');s.press('ack');run(s,1);assert(done(s,'desk'),JSON.stringify(s.alarms))
 // The brake test: MANUAL, ride stopped, HMI ENABLE held.
 assert.equal(hmi(s,'brakeTest'),false);assert.match(last(s),/BRAKE TEST REFUSED · NOT IN MANUAL/)
 key(s,'mode','manual');assert.equal(s.hmi('brakeTest'),false,'only with HMI ENABLE held')
 assert(hmi(s,'brakeTest'));let low=1,open=1;assert(run(s,60,s=>{low=Math.min(low,...s.fins);open=Math.min(open,...s.grips);return done(s,'brakes')}));assert(low<.2&&open<.2,'fins and clamps really move')
 // The lift from its own panel.
 assert(hmi(s,'liftOn'),last(s));assert(s.liftPress('forward',true),last(s));run(s,3);s.liftPress('forward',false);run(s,1);assert(!done(s,'lift'),'one way is not enough')
 assert(s.liftPress('reverse',true),last(s));run(s,3);s.liftPress('reverse',false);assert(done(s,'lift'))
 s.liftPress('estop',true);run(s,.3);assert(s.estopIn);s.liftPress('estop',true);run(s,.3);s.press('estopReset');s.press('ack')
 assert(hmi(s,'liftOff'))
 // Train 2 out of the bay over the transfer track.
 assert(key(s,'mode','transfer'),last(s));assert(hmi(s,'panelEnable'),last(s));s.panelTurn()
 assert(holdTo(s,'move',s=>s.table.pos===1));assert(run(s,5,s=>s.tableStored))
 assert(holdTo(s,'reverse',s=>!s.stored&&!!s.onTransfer),last(s))
 s.panelTurn();assert(holdTo(s,'move',s=>s.table.pos===0));assert(run(s,5,s=>s.tableHome));assert(done(s,'train'))
 s.panelPress('estop',true);run(s,.3);s.panelPress('estop',true);run(s,.3);s.press('estopReset');s.press('ack')
 assert(key(s,'mode','auto'));s.takeKey('mode')
 // The crew's part, and the empty trains.
 assert(s.testEstops());assert(run(s,40,s=>!s.estopTest));s.press('estop');run(s,.5);s.press('estop');run(s,.3);assert(done(s,'estops'),s.opening.estopsLeft)
 s.press('estopReset');s.press('ack');s.announce('belts');assert(s.press('rideStart'),last(s))
 assert.equal(s.testCycles,emptyTrains)
 assert(!s.phone('ready'),'not before every check is done')
 for(let i=0;i<emptyTrains;i++)send(s)
 assert(run(s,200,s=>s.opening.signed),'maintenance signs: '+JSON.stringify(s.openingList.filter(k=>!k.done)))
 assert.equal(s.riders,0);assert(!s.walkers.length&&!s.lanes.some(l=>l.length),'nobody is let in before the ride is open')
 assert(s.phone('ready')&&s.opened);assert(run(s,300,s=>s.stationTrain&&s.lanes.some(l=>l.length)),'then the guests come')
 console.log('iron menace opening ok · '+Math.round(s.time)+' s')
}

// ---- Maintenance takes the jobs it is asked for, and hands them back.
{
 const s=newShift({role:'operator',hour:9.5,crowd:1,seed:4,...calm})
 run(s,40,s=>s.lockRest('room')&&!s.field)
 assert(s.phoneList.some(c=>c.id==='do:cabinetsOn')&&s.phone('do:cabinetsOn'));assert(!s.sendField('lift'),'one job at a time')
 assert(run(s,90,s=>done(s,'power')&&!s.field));assert(!s.desk.power,'the key is the operator\'s')
 key(s,'panelPower',true);run(s,20);s.press('estopReset');s.press('ack');run(s,1);assert(done(s,'desk'))
 assert(s.phone('do:lift'));run(s,12);assert(!done(s,'lift'),'they wait for the panel')
 key(s,'mode','manual');hmi(s,'liftOn');assert(run(s,40,s=>!s.field));assert(done(s,'lift')&&s.opening.seen.lift);hmi(s,'liftOff')
 s.press('estopReset');s.press('ack')
 assert(s.phone('do:bring'));key(s,'mode','transfer');assert(hmi(s,'panelEnable'),last(s));run(s,20)
 // Called off half way: nothing keeps moving.
 assert(s.phone('mine')&&!s.field);const p=s.table.pos;run(s,3);assert.equal(s.table.pos,p);assert(p>0)
 assert(s.phone('do:bring'));assert(run(s,150,s=>!s.field));assert(done(s,'train')&&s.tableHome&&s.waiting)
 console.log('iron menace maintenance jobs ok')
}

// ---- Losing a cabinet in the middle of the day.
{
 const s=newShift({role:'operator',hour:12,crowd:0,seed:5,...calm});s.press('rideStart');run(s,2)
 s.throwSwitch('lift');run(s,.2);assert(!s.run,'the ride stops');s.press('ack');assert.equal(s.press('rideStart'),false);assert.match(last(s),/LIFT DRIVE HAS NO SUPPLY/)
 s.throwSwitch('lift');run(s,upTime.lift+1);s.press('ack');assert(s.press('rideStart'),last(s))
 s.throwSwitch('main');run(s,.2);assert(!s.desk.power&&s.latched&&!s.run,'the main takes everything')
 locking(s,'room','op',true);assert.equal(s.throwSwitch('main'),false,'locked out');assert.equal(s.nextSwitch,null)
 locking(s,'room','op',false);assert(s.throwSwitch('main'));run(s,upTime.plc+1);assert(s.desk.power&&s.latched);run(s,20)
 s.press('estopReset');s.press('ack');assert(s.press('rideStart'),last(s))
 // Left on their own, a simulated crew brings it back.
 const c=newShift({role:'staff',hour:12,crowd:1,seed:6,...calm});run(c,30);c.throwSwitch('main');run(c,1);assert(!c.desk.power)
 assert(run(c,240,s=>s.run),'the crew powers it up again')
 console.log('iron menace cabinets ok')
}

// ---- Closing, by the player.
{
 const s=newShift({role:'operator',hour:12,crowd:0,seed:7,...calm});s.press('rideStart');run(s,5)
 assert(!s.shutdown&&!s.closingList.length);s.closing=true
 assert(run(s,60,s=>!!s.shutdown),'closed once the last guest has gone')
 assert(!s.phone('closed')&&!s.dayDone)
 s.press('rideStop');assert(run(s,60,s=>!s.run))
 if(!s.locked)s.press('lockAll');assert(run(s,90,s=>done(s,'train')),'the attendants push every vest and fasten every belt')
 key(s,'mode','manual');assert(key(s,'mode','transfer'),last(s));assert(hmi(s,'panelEnable'));s.panelTurn()
 assert(holdTo(s,'move',s=>s.table.pos===1),last(s));run(s,5,s=>s.tableStored)
 assert(holdTo(s,'forward',s=>!!s.stored),last(s));assert(!done(s,'store'),'the transfer track still has to come home')
 s.panelTurn();assert(holdTo(s,'move',s=>s.table.pos===0));run(s,5,s=>s.tableHome);assert(done(s,'store'))
 key(s,'mode','auto');assert(!done(s,'stop'),'the key is still in');s.takeKey('mode');assert(done(s,'stop'))
 s.turn('panelPower',false);assert(!done(s,'panel')&&s.takeKey('panelPower')&&done(s,'panel'))
 for(const {id} of [...cabinets].reverse())assert(s.throwSwitch(id,false));assert(done(s,'cabinets'));for(const step of ['off','take','hasp','lock','key']){Object.assign(s.op,{...cabinetSpot('main')});const q=s.lockOffer('op');assert.equal(q?.step,step);assert(!done(s,'lock'));assert.equal(s.lockDo(q.at,q.step,'op'),null)}
 assert(done(s,'lock')&&!s.lockOffer('op'))
 assert(!s.dayDone&&s.phone('closed')&&s.shut&&s.dayDone)
 run(s,180);assert(s.airBase<40,'the receiver bleeds down');assert(s.trains[1].phase==='storage'||s.trains[0].phase==='storage')
 console.log('iron menace closing ok')
}
// With maintenance doing the walking.
{
 const s=newShift({role:'operator',hour:12,crowd:0,seed:9,...calm});s.press('rideStart');run(s,5);s.closing=true;run(s,60,s=>!!s.shutdown)
 s.press('rideStop');run(s,60,s=>!s.run);s.press('lockAll');run(s,90,s=>done(s,'train'))
 assert(s.phone('do:store'));key(s,'mode','transfer');hmi(s,'panelEnable');assert(run(s,150,s=>!s.field));assert(done(s,'store'))
 key(s,'mode','auto');s.takeKey('mode');s.turn('panelPower',false);s.takeKey('panelPower');assert(s.phone('do:cabinetsOff'));assert(run(s,60,s=>!s.field))
 assert(s.lockedOut('maintenance','room'));assert(s.phone('closed')&&s.dayDone)
 console.log('iron menace closing with maintenance ok')
}

// ---- The simulated crew does both by itself, with four attendants and two;
// an attendant's day starts and ends on the platform.
for(const [seed,attendants] of [[3,4],[12,2]]){
 const s=newShift({role:'staff',hour:9.5,crowd:1,seed,attendants})
 assert(run(s,1500,s=>s.opened),'open: '+JSON.stringify(s.openingList.filter(k=>!k.done)));assert(s.time<900,'in good time: '+s.time);assert(s.waiting||s.trains.every(t=>t.phase!=='storage'))
 assert(run(s,400,s=>s.riders>10),'and running')
 const c=newShift({role:'staff',hour:21.95,crowd:.5,seed,attendants})
 assert(run(c,3600,s=>s.dayDone),'closed: '+JSON.stringify(c.closingList.filter(k=>!k.done)))
 assert(c.stored&&c.stationTrain&&c.closedUp&&c.floor===1&&!c.supply.main&&c.lockedOut('maintenance','room')&&c.tableHome)
}
{
 const s=newShift({role:'attendant',hour:9.5,crowd:1,seed:8})
 assert(s.desk.power&&s.waiting&&!s.opening.full&&s.testCycles===emptyTrains)
}
console.log('iron menace day by the crew ok')

// ---- Locking out: the switch, the hasp and everybody's own padlock.
{
 const s=newShift({role:'operator',hour:12,crowd:0,seed:5,...calm});s.press('rideStart');run(s,2);assert(s.run&&!s.mayEnter('op'))
 const q=s.lockout.booth,no=(k,who='op')=>assert(s.lockDo('booth',k,who),k+' is refused'),ok=(k,who='op')=>assert.equal(s.lockDo('booth',k,who),null,k)
 // Off the holder first, then in order; the hasp only goes through it at OFF.
 no('lock');no('keyIn');ok('take');no('hasp');no('lock')
 ok('off');run(s,.2);assert(!s.run&&s.latched&&/LOCKOUT SWITCH OFF · BOOTH/.test(last(s)),'the switch stops the ride')
 assert.equal(s.press('estopReset'),false);assert.match(last(s),/LOCKOUT/);assert(!s.press('rideStart'))
 assert(s.estopIn&&!s.stopPressed&&s.inhibits.includes('LOCKOUT SWITCH OFF · BOOTH'))
 assert(!s.mayEnter('op'),'the switch alone opens nothing');ok('hasp');assert(!s.mayEnter('op'));no('on')
 ok('lock');assert(!s.mayEnter('op'),'nor a lock with its key in it');ok('key');assert(s.mayEnter('op')&&!s.mayEnter(1))
 // Somebody else's lock on the same hasp keeps it there.
 no('keyIn',1);for(const k of ['take','lock','key'])ok(k,1);assert(s.mayEnter(1))
 ok('keyIn');assert(!s.mayEnter('op')&&s.mayEnter(1));no('haspOff');no('on');ok('hang')
 ok('keyIn',1);ok('hang',1);ok('haspOff');ok('on');ok('hang');assert(s.lockRest('booth'))
 // Not one word of the hasp or the locks on the screen.
 assert(!s.history.some(h=>/HASP|PADLOCK|KEY/.test(h.message)))
 assert(s.press('estopReset'));s.press('ack');run(s,.2);assert(s.press('rideStart'),last(s))
 // The power stays on for the two maintenance panels, and only for them.
 s.press('rideStop');assert(run(s,60,s=>!s.run));assert(!s.mayEnter('op'),'stopped is not locked out')
 key(s,'mode','manual');assert(hmi(s,'liftOn'),last(s));assert(s.mayEnter('op')&&!s.mayEnter(0));hmi(s,'liftOff');assert(!s.mayEnter('op'))
 key(s,'mode','transfer');assert(s.mayEnter('op'));key(s,'mode','auto');s.takeKey('mode')
 // Only as many people as there are locks.
 for(const who of ['a','b','c','d'])ok('take',who);no('take')
 // The work key offers each next step from where the last one left them.
 {
  const {points,lockSteps}=await import('./rides/iron-menace/lockout.js')
  const s=newShift({role:'operator',hour:12,crowd:0,seed:9,...calm});run(s,20)
  let from='switch'
  for(const step of ['off','take','hasp','lock','key']){
   Object.assign(s.op,points.booth[from].spot);const q=s.lockOffer('op');assert.equal(q?.step,step,'beside the '+from);assert.equal(s.lockDo('booth',step,'op'),null);from=lockSteps[step].where
  }
  assert(s.mayEnter('op'))
 }
 console.log('iron menace lockout ok')
}
// Maintenance locks out for a repair out by the track, and only for that.
for(const [id,out] of [['tire',true],['motorTemp',true],['cabinet',false]]){
 const s=newShift({role:'staff',hour:12,crowd:1.2,seed:11,...calm});assert(run(s,300,s=>s.cycles>1&&s.stationTrain?.unlocked))
 assert(s.breakdown(id));let was=false
 assert(run(s,200,s=>{const f=s.activeFaults.find(f=>f.id===id);was||=s.lockedOut('maintenance','room');if(out&&f?.here)assert(f.wentOut||!f.needsTech);if(s.lockout.room.hasp)assert(!s.trains.some(t=>t.v>.01),'nothing moves');return s.run&&!s.activeFaults.length}),id+' repaired')
 assert.equal(was,out,id);assert(s.lockRest('room')&&!s.roomTech,id+': everything back on the holder')
}
