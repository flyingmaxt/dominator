// Kingda Ka's day with a player at the launch panel: a robot that only does
// what the hint on the screen says opens the ride from dark, runs it, has a
// train changed and puts it to bed. node kingdaka-day-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/kingdaka/shift.js'
import {statusOf,deskHold,deskTurn} from './rides/kingdaka/status.js'
import {cabinetSpot,room} from './rides/kingdaka/outside.js'
import {station} from './rides/kingdaka/layout.js'
const dt=.05,only=process.argv[2]
const part=(name,run)=>{if(only&&!name.startsWith(only))return;const t=Date.now(),said=run();console.log(name+': '+(said??'ok')+' ('+((Date.now()-t)/1e3).toFixed(1)+' s)')}
const keysIn=h=>[...h.matchAll(/\((Space|Esc|F, or click it|F|[A-Z])(?:[ :,][^)]*)?\)/g)].map(m=>m[1]==='Esc'?'Escape':m[1][0]==='F'&&m[1].length>1?'work':m[1])
const names={'LAUNCH BOOST':'boostKey','WARM UP MODE':'warmUp','MODE':'mode','4 TRAINS / 3 TRAINS':'fleet','OPERATION':'operation'}
// hand: the robot throws the cabinets itself instead of phoning for it.
function robot(s,{hand=false,each=()=>{}}={}){
 let said='',keys=[],wait=1,still=0,down=null,log=[]
 const to=p=>{s.op.x=p.x;s.op.z=p.z;s.op.y=p.y},phone=()=>{
  const q=s.phoneList.map(q=>q.id),id=['ready','closed'].find(k=>q.includes(k))??q.find(k=>k.startsWith('do:')&&!(hand&&k.startsWith('do:cabinets')))??q.find(k=>k==='down'||k==='up');return id?s.phone(id):false}
 const safe=()=>assert(s.trains.every(t=>!t.seats.some(x=>x.p)||s.opened),'a guest before it is open')
 return (sec,end)=>{
  for(let i=0;i<sec/dt;i++){
   s.tick(dt);s.events.length=0;if(i%20===0){safe();each(s);if(end?.(s))return log}
   if((wait-=dt)>0)continue;wait=.6
   if(down){for(const id of down)s.press(id,false);down=null}
   const {title,hint}=statusOf(s,s.role);assert(title&&hint&&!/undefined|null|NaN/.test(title+hint),title+' '+hint)
   const q=title+hint.replace(/\d+/g,'');if(q!==said){said=q;keys=keysIn(hint);still=0;log.push((s.time/60).toFixed(1)+' '+title)}
   still+=.6;assert(still<400||s.activeFaults.length,(process.env.DUMP&&still>=400&&console.log(JSON.stringify({log:log.slice(-14),run:s.run,auto:s.autoRun,table:s.table,field:s.field?.kind,off:s.comingOff?.id,on:s.goingOn?.id,docks:s.docks.map(D=>[D.id,D.train?.id,D.parked,D.verified,D.go,D.gates,!!D.empty,D.letUp,D.train?.seats.filter(x=>x.p).length,D.train?.seats.filter(x=>x.checked).length]),crews:s.crews.map(c=>c.post+c.dock+JSON.stringify([c.task,c.action,c.signal])),test:s.testCycles,opened:s.opened,radio:s.radio.slice(0,4).map(r=>r.text)})),'nothing more happens after: '+title)+' · '+hint+' · '+s.trains.map(t=>t.phase+':'+t.duty)+' '+s.launchBlocks+' '+s.openingList.filter(k=>!k.done).map(k=>k.text))
   if(!keys.length&&still%10<.6)keys=keysIn(hint)
   // What is not a key: the cabinets and the lock beside them, a key held out.
   if(hand&&/electrical room/.test(hint)&&!s.inCabinets(s.op)&&/power|cabinets|lock out/.test(title)){to({...cabinetSpot('main'),y:room.floor});continue}
   if(hand&&s.inCabinets(s.op)&&/panel|E-stop/.test(title)||!hand&&s.inCabinets(s.op)){to({x:station.console.x-.35,z:station.console.z,y:station.booth.floor});continue}
   if(hand&&s.inCabinets(s.op)){const n=s.nextSwitch,o=s.lockOffer('op');if(n){s.throwSwitch(n.id);wait=1;continue}if(o){s.lockDo(o.at,o.step,'op');wait=.8;continue}}
   if(/button under the list/.test(hint)){s.testEstops();continue}
   if(/Hold the click on each/.test(hint)){const k=Object.entries(names).find(([n,id])=>hint.includes(n)&&s.desk.keys[id]);if(k)s.takeKey(k[1]);continue}
   if(/then take it out: hold the click|Take the power key out/.test(hint)){if(s.desk.power)s.turn('power','off');else s.takeKey('power');continue}
   const k=keys.shift();if(!k||k==='work')continue
   if(k==='Y'){phone();continue}
   if(k==='P'){s.announce();continue}
   // Held until what it does is done.
   if(k==='C'){s.press('finsDown');down=['finsDown'];wait=7;continue}
   const id=deskHold(k)
   if(id==='dispatchL'){s.press('dispatchL');s.press('dispatchR');down=['dispatchL','dispatchR']}
   else if(id==='estop')s.press('estop')
   else if(id){s.press(id);down=[id]}
   else deskTurn(s,k)
  }
  return end?assert.fail('not in time: '+said+' · '+log.slice(-8).join(' | ')+' · '+JSON.stringify([s.closing,s.closed,s.dayDone,s.line?.people.length,s.line?.overflow?.length,s.lanes.map(l=>l.length).join(''),s.openingList.filter(k=>!k.done).map(k=>k.id),s.field?.kind,s.desk.mode,s.trains.map(t=>t.phase+t.duty+(t.off??''))])):log
 }
}
const day=(o,bot)=>{
 const s=newShift({role:'operator',hour:9.1,crowd:.6,faultRate:0,issueRate:0,seed:5,day:{openHour:10,closeHour:10.1,lightning:false},...o}),go=robot(s,bot)
 assert(s.opening?.full&&!s.opened);go(3000,s=>s.opened);const opened=s.time/60,l=s.launches;assert(l>=2*s.serviceTrains.length,'empty launches '+l);assert.equal(s.riders,0)
 go(6000,s=>s.shutdown);const riders=s.riders;assert(riders>120,'riders '+riders);go(1500,s=>s.shutdown.done)
 assert(!s.supply.main&&s.lockout.room.locks.length&&!s.desk.keys.power);assert(!s.trains.some(t=>t.seats.some(x=>x.p)))
 return 'open after '+opened.toFixed(1)+' min and '+l+' empty launches, '+riders+' riders, locked up at '+(s.time/60).toFixed(0)+' min'
}
for(const n of [4,3,2,1])part(n+' trains',()=>day({trains:n}))
part('by hand',()=>day({trains:3},{hand:true}))
// ---- One off, one on again, in the middle of the day.
part('change',()=>{
 const s=newShift({role:'operator',hour:13,crowd:1,faultRate:0,issueRate:0,seed:6,day:{lightning:false}}),go=robot(s);go(700);const note=[]
 for(const id of [2,2,0]){
  const on=s.trains[id].duty!=='off';assert(s.orderTrain(id)===null,'ordered');go(1800,s=>!s.changing&&s.run&&s.autoRun&&(s.trains[id].duty==='off')===on);note.push('train '+(id+1)+(on?' off':' on')+' at '+(s.time/60).toFixed(0))
  assert.equal(s.trains[id].phase==='storage',on);const l=s.launches;go(600);assert(s.launches>l+4,'runs on with '+s.serviceTrains.length+': '+(s.launches-l))
 }
 return note.join(', ')
})
console.log('Kingda Ka, its day: all tests passed')
