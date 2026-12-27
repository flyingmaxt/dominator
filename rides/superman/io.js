// What is wired to the control system, point by point, as its input and
// output modules show it. DOM-free. Two controllers read the ride's switches
// through their own contacts and compare them: the first runs the ride, the
// second only checks it and lets it. A switch that fails reads wrong on the
// first one's module and right on the second's, which is how somebody finds
// it at the cabinet.
//
// Nothing about the ride's own controller is published. Two racks of
// Allen-Bradley ControlLogix, current in 2003 and from the maker of the desk's
// PanelView and buttons, and every address are reconstructions (REALISM.md).
import {sensors,clamps,tyreSets,CARS,SEATS} from './track.js'
import {panelIds} from './platform.js'
import {lamps} from './desk.js'
import {lowAir} from './power.js'

// Whether a pushbutton's contact is made just now: a press is a moment in the
// simulator.
const pushed=(s,id)=>s.touched?.id===id&&s.time-s.touched.at<.35
const bad=(s,id,part)=>{const f=s.fault(id);return !!f&&(part==null||f.part===part)}
const free=['SPARE',null]
const fill=(list,n=16)=>[...list,...Array(Math.max(0,n-list.length)).fill(free)]
const px=(q,i,a)=>[q.id+' '+q.label,s=>s.made[i]!==(a&&bad(s,'block',q.id))]
// What comes over the train's optical link, a bit for a row: harnesses locked,
// flaps shut, chassis pins and swing arms.
const here=(s,f)=>{const t=s.stationTrain;return !!t&&!t.v&&s.trainComm&&f(t)}
const rowAll=(t,r,f)=>t.seats.slice(r*SEATS,r*SEATS+SEATS).every(f),at=(s,id,r)=>{const f=s.fault(id);return !!f&&Math.floor(f.seat/SEATS)===r}
const harness=a=>[
 ...Array.from({length:CARS},(_,r)=>['HARNESS ROW '+(r+1),s=>here(s,t=>rowAll(t,r,x=>x.pin===2))&&!(a&&at(s,'prox',r))]),
 ...Array.from({length:CARS},(_,r)=>['FLAPS ROW '+(r+1),s=>here(s,t=>rowAll(t,r,x=>x.flap>.95))&&!(a&&at(s,'flapProx',r))])
]
const chassis=a=>[
 ...Array.from({length:CARS},(_,r)=>['CHASSIS '+(r+1)+' PINNED',s=>here(s,t=>t.pins[r]>.995)&&!(a&&s.fault('chassisProx')?.r===r)]),
 ...Array.from({length:CARS},(_,r)=>['CHASSIS '+(r+1)+' DOWN',s=>here(s,t=>t.up[r]<.005)])
]
// Floor, SAM and transfer track: switches to each end position.
const places=a=>[
 ['FLOOR UP FRONT',s=>s.floor>.995&&!(a&&bad(s,'floor'))],['FLOOR UP REAR',s=>s.floor>.995],
 ['FLOOR AWAY FRONT',s=>s.floor<.005],['FLOOR AWAY REAR',s=>s.floor<.005],
 ['SAM ON TRAIN',s=>s.sam>.995],['SAM CLEAR',s=>s.sam<.005&&!(a&&bad(s,'samProx'))],
 ['TRACK AT RIDE',s=>s.tableStop===0],['TRACK AT STORAGE 1',s=>s.tableStop===1],['TRACK AT STORAGE 2',s=>s.tableStop===2],
 ['PIN 1 IN',s=>s.table.lock>.995&&!(a&&bad(s,'pin'))],['PIN 2 IN',s=>s.table.lock>.995]
]
const grips=a=>[
 ...clamps.map((c,i)=>[c.id+' CLOSED',s=>s.grips[i]>.98&&!(a&&bad(s,'clamp',c.id))]),
 ...['sv1','sv2','sf'].map(k=>[k.toUpperCase()+' ALL OPEN',s=>clamps.every((c,i)=>c.brake!==k||s.grips[i]<.02)])
]
const boxName={backLoad:'REAR LOAD',frontUnload:'FRONT UNLOAD',frontLoad:'FRONT LOAD',backUnload:'REAR UNLOAD'}
const rows=[...Array(CARS).keys()]
const working=s=>!s.estopIn&&!s.latched&&s.supply.ready.tires===1
const lampOf=(id,name)=>['LAMP '+name,s=>!!lamps(s,s.time)[id]]
const cpu=(name)=>({type:'1756-L63',kind:'cpu',name})
const net=(type,name)=>({type,kind:'net',name})
const di=(name,points)=>({type:'1756-IB16',kind:'in',name,points:fill(points)})
const dq=(name,points)=>({type:'1756-OB16E',kind:'out',name,points:fill(points)})
const none={type:'1756-N2',kind:'blank'}
export const racks=[
 {name:'RIDE CONTROLLER',slots:[
  cpu('RIDE'),net('1756-ENBT','PANELVIEW'),net('1756-DNB','DRIVES'),
  di('BLOCK SWITCHES',sensors.map((q,i)=>px(q,i,true))),
  di('POSITIONS',places(true)),
  di('TRAIN HARNESSES',harness(true)),di('TRAIN CHASSIS',chassis(true)),
  di('BRAKES',grips(true)),
  di('CONSOLE KEYS',[
   ['PANEL ENABLE',s=>s.desk.panelKey],['MANUAL',s=>s.desk.select==='manual'],['TRANSFER',s=>s.desk.transferKey],['MAINT BYPASS',s=>s.desk.bypass],['TRAIN ERR BYPASS',s=>s.desk.trainBypass],
   ['ACKNOWLEDGE',s=>pushed(s,'ack')],['E-STOP RESET',s=>pushed(s,'estopReset')],['RIDE START',s=>pushed(s,'rideStart')],['RIDE STOP N.C.',s=>!pushed(s,'rideStop')],
   ['LIFT START',s=>pushed(s,'liftStart')],['LIFT STOP N.C.',s=>!pushed(s,'liftStop')],['CHASSIS UP',s=>s.desk.chassisUp],['CHASSIS DOWN',s=>s.desk.chassisDown]
  ]),
  di('CONSOLE ROWS',[
   ['ALL ROWS',s=>s.desk.allRows],...rows.map(r=>['ROW '+(r+1),s=>s.desk['row'+(r+1)]]),
   ['FLAP UNLOCK',s=>pushed(s,'flapUnlock')],['LOCK HARNESS',s=>pushed(s,'lockHarness')],['LATCH HARNESS',s=>pushed(s,'latchHarness')],['UNLOCK HARNESS',s=>pushed(s,'unlockHarness')],['ADVANCE DISPATCH',s=>s.desk.dispatch],['PV ENABLE',s=>s.desk.pvEnable]
  ]),
  di('PLATFORM, FIELD',[
   ...panelIds.map(k=>['ENABLE '+boxName[k],s=>s.panels[k].enable]),['GATES SWITCH',s=>s.panels.backLoad.airGates],
   ...rows.map(r=>['GATE '+(r+1)+' SHUT',s=>s.gates[r]<.02&&s.fault('queueGate')?.r!==r]),
   ['JOG FEEDER',s=>s.local.lift.forward],['REVERSE BUTTON',s=>s.local.lift.reverse]
  ]),
  dq('BRAKES, GATES, LIFT',[
   ...['sv1','sv2','sf'].map(k=>[k.toUpperCase()+' VALVES OPEN',s=>clamps.some((c,i)=>c.brake===k&&s.grips[i]<.98)]),
   ...rows.map(r=>['GATE '+(r+1)+' VALVE',s=>s.desk.power&&s.gateCmd[r]]),
   ['TIRES STATION',s=>working(s)&&tyreSets.some((d,i)=>d.id[0]==='D'&&Math.abs(s.tyres[i])>.02)],['TIRES LIFT FEED',s=>working(s)&&tyreSets.some((d,i)=>d.id[0]==='F'&&Math.abs(s.tyres[i])>.02)],
   ['CHAIN FORWARD',s=>s.chainTarget>0||s.chainJog>0],['CHAIN REVERSE',s=>s.chainJog<0],['MOTOR BRAKE OFF',s=>s.chainV!==0||s.chainOn]
  ]),
  dq('FLOOR, SAM, TRAIN',[
   ['FLOOR UP',s=>working(s)&&s.floorCmd>s.floor],['FLOOR AWAY',s=>working(s)&&s.floorCmd<s.floor],
   ['SAM GRIP',s=>working(s)&&(!!s.arrival||s.sequence?.stage==='up'||s.sequence?.stage==='pins')],['SAM UP',s=>working(s)&&s.sequence?.stage==='up'],['SAM DOWN',s=>working(s)&&s.arrival?.stage==='down'],
   ['TRACK TO RIDE',s=>s.table.moving&&s.transfer.ride],['TRACK TO STORAGE',s=>s.table.moving&&s.transfer.storage],['PINS OUT',s=>s.table.lock<.995],
   ...rows.map(r=>['UNLOCK ROW '+(r+1),s=>here(s,t=>!rowAll(t,r,x=>x.cmd>0))])
  ])
 ]},
 {name:'CHECKING CONTROLLER',slots:[
  cpu('CHECK'),net('1756-ENBT','COMPARE'),
  di('BLOCK SWITCHES',sensors.map((q,i)=>px(q,i,false))),
  di('POSITIONS',places(false)),
  di('TRAIN HARNESSES',harness(false)),di('TRAIN CHASSIS',chassis(false)),
  di('BRAKES',grips(false)),
  di('E-STOPS, SUPPLY',[
   ['E-STOP CONSOLE',s=>!s.desk.estop],...panelIds.map(k=>['E-STOP '+boxName[k],s=>!s.panels[k].estop]),
   ['E-STOP TRANSFER',s=>!s.transfer.estop],['E-STOP LIFT',s=>!s.local.lift.estop],
   ['LOCKOUT BOOTH',s=>s.lockout.booth.on],['LOCKOUT ROOM',s=>s.lockout.room.on],['CIRCUIT RESET',s=>!s.latched&&!s.estopIn],['TRAIN COMM',s=>s.trainComm],
   ['BRAKE AIR',s=>s.airBase>=lowAir],['LIFT DRIVE READY',s=>s.supply.ready.lift===1&&!bad(s,'lift')&&!bad(s,'liftComm')],['TIRE DRIVES READY',s=>s.supply.ready.tires===1&&!bad(s,'tire')],
   ['CHAIN TENSION',s=>!bad(s,'chain')],['CHAIN GUIDE',s=>!bad(s,'guide')]
  ]),
  dq('PERMITS',[
   ['PERMIT DISPATCH',s=>s.dispatchReady||!!s.sequence],['PERMIT LIFT',s=>s.chainOn],['PERMIT BRAKES',s=>!s.estopIn&&!s.latched],['PERMIT TIRES',s=>working(s)],
   ['PERMIT HARNESS',s=>!!s.stationTrain&&!s.stationTrain.v],['PERMIT FLOOR',s=>working(s)&&!!s.stationTrain],['PERMIT TRANSFER',s=>s.transferLive],['COMPARE OK',s=>s.compareGood]
  ]),
  dq('LAMPS',[
   ...rows.map(r=>lampOf('row'+(r+1),'ROW '+(r+1))),lampOf('dispatch','DISPATCH'),lampOf('chassisDown','CHASSIS DN'),lampOf('ack','ACK'),lampOf('estopReset','RESET'),
   lampOf('rideStart','RIDE START'),lampOf('rideStop','RIDE STOP'),lampOf('liftStart','LIFT START'),lampOf('liftStop','LIFT STOP')
  ]),
  {type:'1756-IF8',kind:'analog',name:'AIR, WIND, SPEED'},none,none
 ]}
]
// The relays under them. ch: what holds their two channels in; out: whether
// their contacts are made. The master and what hangs on it want a reset.
const good=s=>!s.estopIn&&!s.latched
export const relays=[
 {tag:'SR1',name:'CONSOLE',in:s=>!s.desk.estop},
 {tag:'SR2',name:'PLATFORM',in:s=>!panelIds.some(k=>s.panels[k].estop)},
 {tag:'SR3',name:'TRANSFER',in:s=>!s.transfer.estop},
 {tag:'SR4',name:'LIFT BOX',in:s=>!s.localEstop},
 {tag:'SR5',name:'LOCKOUT',in:s=>!s.lockedOff},
 {tag:'SR6',name:'CONTROLLERS',in:s=>s.supply.ready.plc===1},
 {tag:'SR7',name:'MASTER',in:s=>!s.estopIn,out:good},
 {tag:'SR8',name:'LIFT',in:good,out:s=>good(s)&&s.run}
]
export const cubes=[
 ['CR1','AIR',s=>s.pumping],['CR2','FLOOR UP',s=>working(s)&&s.floorCmd>s.floor],['CR3','FLOOR AWAY',s=>working(s)&&s.floorCmd<s.floor],['CR4','TABLE',s=>s.table.moving],
 ['CR5','PINS',s=>s.table.lock<.995],['CR6','HARNESS 24 V',s=>!!s.stationTrain&&!s.stationTrain.v&&!s.locked],['CR7','GATES',s=>s.desk.power],['CR8','MOTOR BRAKE',s=>s.chainV!==0||s.chainOn]
]
// The lift drive's two line contactors, one behind the other.
export const contactors=[['K1','LIFT',s=>good(s)&&s.supply.lift],['K2','LIFT',s=>good(s)&&s.supply.lift]]
export const analog=[['BRAKE AIR',s=>s.airBase.toFixed(0)+' PSI'],['WIND',s=>bad(s,'wind')?'NO SIGNAL':(s.sharedWind??8).toFixed(0)+' MPH'],['CHAIN SPEED',s=>Math.abs(s.chainV).toFixed(2)+' M/S']]
// Everything one glance at the cabinet shows: a list of on and off per slot.
export function readIO(s){return racks.map(r=>r.slots.map(m=>m.points?.map(([,on])=>!!on?.(s))??null))}
// Inputs the two controllers read differently: the switch to look at.
export function disagreements(s){
 const [a,b]=racks,out=[]
 for(const m of a.slots){const q=m.kind==='in'&&b.slots.find(x=>x.name===m.name&&x.kind==='in');if(q)m.points.forEach(([tag,f],i)=>{if(f&&!!f(s)!==!!q.points[i][1](s))out.push({module:m,point:i,tag})})}
 return out
}
Object.defineProperty(racks,'byName',{value:n=>racks.flatMap(r=>r.slots).filter(m=>m.name===n)})
export const ioMethods={get compareGood(){return !this.activeFaults.some(f=>['block','floor','queueGate','samProx','clamp','pin','prox','flapProx','chassisProx'].includes(f.id))}}
// The breakers over them: tag, what they feed, amperes.
export const breakers=[
 ['CB1','cabinet main',20],['CB2','rack 1',5],['CB3','rack 2',5],['CB4','24 V supply 1',10],['CB5','24 V supply 2',10],['CB6','train link and release supply',15],
 ['CB7','PanelView',3],['CB8','safety relays',3],['CB9','brake valves',5],['CB10','queue gate valves',5],['CB11','console lamps',2],['CB12','cabinet light and fan',3]
]
