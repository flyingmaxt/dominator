// What is wired to Jersey Devil Coaster's control system, point by point, as its
// input and output modules show it. DOM-free. Every switch along the track has
// two contacts, read on two modules and compared: the one that fails reads wrong
// on the first and right on the second, which is how somebody finds it at the
// cabinet.
//
// Irvine Ondrey Engineering built the control system; what stands in its
// cabinet is not public. An Allen-Bradley GuardLogix with its safety partner,
// the maker of the panel's buttons, two chassis and every address here are
// reconstructions (REALISM.md).
import {sensors,brakes,tires,CARS} from './track.js'
import {lowAir} from './power.js'

// Whether a pushbutton's contact is made just now: a press is a moment in the
// simulator.
const pushed=(s,id)=>s.touched?.id===id&&s.time-s.touched.at<.35
const bad=(s,id,part)=>{const f=s.fault(id);return !!f&&(part==null||f.part===part)}
const free=['SPARE',null]
const fill=(list,n=16)=>[...list,...Array(Math.max(0,n-list.length)).fill(free)]
const flag=(q,side)=>[q.id+' '+side,s=>{const f=s.fault('block');return s.onFlag(q.s)!==!!(f&&f.part===q.id&&f.side===side)}]
const bars=a=>Array.from({length:CARS},(_,k)=>['LAP BAR CAR '+(k+1),s=>{const t=s.stationTrain;return !!t&&(a?t.seats[k].sensed:t.seats[k].lock&&t.seats[k].past)}])
const places=a=>[
 ['TABLE AT RIDE',s=>s.table.at===0],...[1,2,3,4].map(n=>['TABLE AT BAY '+n,s=>s.table.at===n]),['TABLE PIN IN',s=>s.table.locked&&!(a&&bad(s,'table'))],
 ...[0,1,2,3].map(i=>['DOOR '+(i+1)+' UP',s=>s.doors[i].open>.995]),...[0,1,2,3].map(i=>['DOOR '+(i+1)+' DOWN',s=>s.doors[i].open<.005])
]
const inBlock=brakes.filter(b=>b.id.startsWith('BB')),final=brakes.filter(b=>b.id.startsWith('FB')),rest=brakes.filter(b=>!inBlock.includes(b)&&!final.includes(b))
const valve=b=>[b.id+' VALVE OPEN',s=>s.brakeShut(b)<.5],shut=b=>[b.id+' SHUT',s=>s.brakeShut(b)>.5&&!bad(s,'blockBrake',b.id)]
const turning=(s,set)=>tires.some(q=>q.set===set&&Math.abs(s.tireV(q))>.02)
const good=s=>!s.estopIn&&!s.latched,working=s=>good(s)&&s.supply.ready.tires===1
// The panel's lamps, worked out once a moment for all of them.
const now={};const lampsOf=s=>{if(now.s!==s||now.at!==s.time)Object.assign(now,{s,at:s.time,v:s.lamps});return now.v}
const lamp=(id,name)=>['LAMP '+name,s=>{const v=lampsOf(s)[id];return v==='on'||v==='flash'&&Math.floor(s.time*2)%2===0}]
const net=(type,name)=>({type,kind:'net',name})
const di=(name,points)=>({type:'1756-IB16',kind:'in',name,points:fill(points)})
const ds=(name,points)=>({type:'1756-IB16S',kind:'in',name,points:fill(points)})
const dq=(name,points)=>({type:'1756-OB16E',kind:'out',name,points:fill(points)})
export const racks=[
 {name:'RIDE CONTROLLER',slots:[
  {type:'1756-L82ES',kind:'cpu',name:'RIDE'},{type:'1756-L8SP',kind:'cpu',name:'SAFETY'},net('1756-EN2T','TOUCH SCREEN'),net('1756-EN2T','DRIVES'),
  di('TRACK SWITCHES 1',sensors.slice(0,16).map(q=>flag(q,'A'))),di('TRACK SWITCHES 2',sensors.slice(16).map(q=>flag(q,'A'))),
  di('LAP BARS',bars(true)),di('TABLE, DOORS',places(true)),
  di('OPERATOR PANEL',[
   ['CONTROL POWER',s=>s.desk.powerKey],['MODE MANUAL',s=>s.desk.mode==='manual'],['MODE TRANSFER',s=>s.desk.mode==='transfer'],['BYPASS MODE',s=>s.desk.bypass],['OPERATOR ENABLE',s=>s.desk.enable],
   ['OPERATOR ACK.',s=>s.desk.opAck],['ACKNOWLEDGE',s=>pushed(s,'ack')],['E-STOP RESET',s=>pushed(s,'estopReset')],
   ['RIDE START',s=>pushed(s,'rideStart')],['RIDE STOP N.C.',s=>!pushed(s,'rideStop')],['LIFT START',s=>pushed(s,'liftStart')],['LIFT STOP N.C.',s=>!pushed(s,'liftStop')],
   ['STATION START',s=>pushed(s,'stationStart')],['STATION STOP N.C.',s=>!pushed(s,'stationStop')]
  ]),
  di('UNLOAD, TRACKSIDE',[
   ['UNLOAD ENABLE',s=>s.box.enable],['UNLOAD STOP N.C.',s=>!s.box.stationStop],['LIFT FORWARD',s=>s.local.lift.forward],['BLOCK FORWARD',s=>s.local.block.forward],['BLOCK DISCONN.',s=>s.local.block.disconnect],
   ['BRAKES FORWARD',s=>s.local.brakes.forward],['TRANSFER FORW.',s=>s.transfer.forward],['TRANSFER REV.',s=>s.transfer.reverse],['MOVE TABLE',s=>s.transfer.move],['SELECT STORAGE',s=>s.transfer.dest==='storage'],
   ...[1,2,3,4].map(n=>['SELECT BAY '+n,s=>s.transfer.bay===n])
  ]),
  dq('BLOCK BRAKE',inBlock.map(valve)),dq('FINAL BRAKES',final.map(valve)),
  dq('STATION, TABLE',[
   ...rest.map(valve),['BAR RELEASE 24 V',s=>s.contactsLive],['STATION TIRES',s=>turning(s,'station')],['TABLE TIRES',s=>turning(s,'pre')],['TABLE TRAVEL',s=>s.table.v!==0],['TABLE PIN OUT',s=>!s.table.locked],
   ['DOORS UP',s=>s.doors.some(d=>d.v>0)],['DOORS DOWN',s=>s.doors.some(d=>d.v<0)]
  ])
 ]},
 {name:'SAFETY I/O',slots:[
  net('1756-EN2TR','RACK LINK'),
  ds('TRACK SWITCHES 1',sensors.slice(0,16).map(q=>flag(q,'B'))),ds('TRACK SWITCHES 2',sensors.slice(16).map(q=>flag(q,'B'))),
  ds('LAP BARS',bars(false)),ds('TABLE, DOORS',places(false)),
  ds('E-STOPS, SUPPLY',[
   ['E-STOP PANEL',s=>!s.desk.estop],['E-STOP UNLOAD',s=>!s.box.estop],['E-STOP LIFT',s=>!s.local.lift.estop],['E-STOP BLOCK B.',s=>!s.local.block.estop],['E-STOP FINAL B.',s=>!s.local.brakes.estop],['E-STOP TRANSFER',s=>!s.transfer.estop],
   ['PROSAFE KEY',s=>s.desk.prosafe],['LOCKOUT BOOTH',s=>s.lockout.booth.on],['LOCKOUT ROOM',s=>s.lockout.room.on],['CIRCUIT RESET',good],['BRAKE AIR',s=>s.airBase>=lowAir],
   ['LIFT DRIVE READY',s=>s.supply.ready.lift===1&&!bad(s,'drive')&&!bad(s,'driveComm')],['TIRE DRIVES READY',s=>s.supply.ready.tires===1&&!bad(s,'tire')],['CHAIN TENSION',s=>!bad(s,'chain')],['ANEMOMETER',s=>!bad(s,'wind')]
  ]),
  di('BLOCK BRAKE SHUT',inBlock.map(shut)),di('FINAL BRAKES SHUT',final.map(shut)),di('OTHER BRAKES SHUT',rest.map(shut)),
  dq('PERMITS',[
   ['PERMIT DISPATCH',s=>s.trains.some(t=>t.auth)&&!s.dispatchBlock],['PERMIT LIFT',s=>good(s)&&s.liftRuns],['PERMIT BRAKES',s=>good(s)&&s.airBase>=lowAir],['PERMIT TIRES',working],['PERMIT TABLE',s=>!s.tableBlock],['PERMIT RELEASE',s=>s.contactsLive],['COMPARE OK',s=>s.compareGood]
  ]),
  dq('LAMPS',[
   lamp('estopReset','E-STOP RESET'),lamp('estop','E-STOP'),lamp('rideStart','RIDE START'),lamp('rideStop','RIDE STOP'),lamp('liftStart','LIFT START'),lamp('liftStop','LIFT STOP'),lamp('stationStart','STATION START'),lamp('stationStop','STATION STOP'),
   lamp('opAck','OPERATOR ACK.'),lamp('ack','ACKNOWLEDGE'),['DISPATCH ENABLE',s=>s.enableLamp==='on'||s.enableLamp==='flash'&&Math.floor(s.time*2)%2===0],['STATION BEEPER',s=>s.warnAt!=null],['LIFT HORN',s=>s.liftWarnAt!=null]
  ]),
  {type:'1756-IF8',kind:'analog',name:'AIR, WIND, SPEED'},{type:'1756-N2',kind:'blank'}
 ]}
]
Object.defineProperty(racks,'byName',{value:n=>racks.flatMap(r=>r.slots).filter(m=>m.name===n)})
// The relays under them. ch: what holds their two channels in; out: whether
// their contacts are made. The master and what hangs on it want a reset.
export const relays=[
 {tag:'SR1',name:'PANEL',in:s=>!s.desk.estop},
 {tag:'SR2',name:'UNLOAD',in:s=>!s.box.estop},
 {tag:'SR3',name:'TRANSFER',in:s=>!s.transfer.estop},
 {tag:'SR4',name:'BRAKES, LIFT',in:s=>!['lift','block','brakes'].some(k=>s.local[k].estop)},
 {tag:'SR5',name:'LOCKOUT, KEY',in:s=>s.lockout.booth.on&&s.lockout.room.on&&s.desk.prosafe},
 {tag:'SR6',name:'CONTROLLER',in:s=>s.supply.ready.plc===1},
 {tag:'SR7',name:'MASTER',in:s=>!s.estopIn,out:good},
 {tag:'SR8',name:'LIFT',in:good,out:s=>good(s)&&s.run}
]
export const cubes=[
 ['CR1','AIR',s=>s.pumping],['CR2','RELEASE 24 V',s=>s.contactsLive],['CR3','TABLE',s=>s.table.v!==0],['CR4','PIN',s=>!s.table.locked],
 ['CR5','DOORS UP',s=>s.doors.some(d=>d.v>0)],['CR6','DOORS DOWN',s=>s.doors.some(d=>d.v<0)],['CR7','HORN',s=>s.liftWarnAt!=null],['CR8','BEEPER',s=>s.warnAt!=null]
]
// The lift drive's two line contactors, one behind the other.
export const contactors=[['K1','LIFT',s=>good(s)&&s.supply.lift],['K2','LIFT',s=>good(s)&&s.supply.lift]]
export const analog=[['BRAKE AIR',s=>s.airBase.toFixed(0)+' PSI'],['WIND',s=>bad(s,'wind')?'NO SIGNAL':(s.sharedWind??8).toFixed(0)+' MPH'],['CHAIN SPEED',s=>Math.abs(s.chainV).toFixed(2)+' M/S']]
// Everything one glance at the cabinet shows: a list of on and off per slot.
export function readIO(s){return racks.map(r=>r.slots.map(m=>m.points?.map(([,on])=>!!on?.(s))??null))}
// Inputs the two contacts read differently: the switch to look at.
export function disagreements(s){
 const [a,b]=racks,out=[]
 for(const m of a.slots){const q=m.kind==='in'&&b.slots.find(x=>x.name===m.name&&x.kind==='in');if(q)m.points.forEach(([tag,f],i)=>{if(f&&!!f(s)!==!!q.points[i][1](s))out.push({module:m,point:i,tag})})}
 return out
}
export const ioMethods={get compareGood(){return !this.activeFaults.some(f=>['block','table','blockBrake','prox'].includes(f.id))}}
// The breakers over them: tag, what they feed, amperes.
export const breakers=[
 ['CB1','cabinet main',20],['CB2','rack 1',5],['CB3','rack 2',5],['CB4','24 V supply 1',10],['CB5','24 V supply 2',10],['CB6','lap bar release supply',15],
 ['CB7','touch screen',3],['CB8','safety relays',3],['CB9','brake valves',10],['CB10','trackside panels',5],['CB11','panel lamps',2],['CB12','cabinet light and fan',3]
]
