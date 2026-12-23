// What is wired to the control system, point by point, as its input and
// output modules show it. DOM-free. Two controllers read the ride's switches
// through their own contacts and compare them: the first runs the ride, the
// second only checks it and lets it. A switch that fails reads wrong on the
// first one's module and right on the second's, which is how somebody finds
// it at the cabinet.
//
// Nothing about Hydra's own controller is published. Two racks of
// Allen-Bradley ControlLogix, current in 2005 and from the maker of the desk's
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
const seat=(k,a)=>['HARNESS R'+(Math.floor(k/SEATS)+1)+' S'+(k%SEATS+1),s=>{const t=s.stationTrain;return !!t&&t.seats[k].past&&t.seats[k].lock&&!(a&&s.fault('prox')?.seat===k)}]
const seats=(from,a)=>Array.from({length:16},(_,i)=>seat(from+i,a))
// Floor, front gate and transfer section: two switches to each end position.
const places=a=>[
 ['FLOOR UP FRONT',s=>s.floor>.995&&!(a&&bad(s,'floor'))],['FLOOR UP REAR',s=>s.floor>.995],
 ['FLOOR AWAY FRONT',s=>s.floor<.005],['FLOOR AWAY REAR',s=>s.floor<.005],
 ['FRONT GATE SHUT',s=>s.frontGate==='closed'&&!(a&&bad(s,'frontGate'))],['FRONT GATE OPEN',s=>s.frontGate==='open'],
 ['TRACK AT RIDE',s=>s.table.pos<.0005],['TRACK AT STORAGE',s=>s.table.pos>.9995],
 ['PIN 1 IN',s=>s.table.lock>.995&&!(a&&bad(s,'pin'))],['PIN 2 IN',s=>s.table.lock>.995]
]
const grips=a=>[
 ...clamps.map((c,i)=>[c.id+' CLOSED',s=>s.grips[i]>.98&&!(a&&bad(s,'clamp',c.id))]),
 ...clamps.map((c,i)=>[c.id+' OPEN',s=>s.grips[i]<.02])
]
const boxName={backLoad:'REAR LOAD',backUnload:'REAR UNLOAD',frontLoad:'FRONT LOAD'}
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
  di('BLOCK SWITCHES 1',sensors.slice(0,16).map((q,i)=>px(q,i,true))),
  di('BLOCKS 2, POSITIONS',[...sensors.slice(16).map((q,i)=>px(q,16+i,true)),...places(true)]),
  di('HARNESSES 1 TO 4',seats(0,true)),di('HARNESSES 5 TO 8',seats(16,true)),
  di('BRAKES',grips(true)),
  di('CONSOLE',[
   ['CONTROL POWER',s=>s.desk.panelKey],['MANUAL',s=>s.desk.select==='manual'],['TRANSFER MODE',s=>s.desk.transferKey],['MAINT BYPASS',s=>s.desk.bypass],
   ['FLOOR SELECTOR',s=>s.desk.floorSel===1],['ADVANCE LEFT',s=>s.desk.dispatchL],['ADVANCE RIGHT',s=>s.desk.dispatchR],['PV ENABLE',s=>s.desk.hmiEnable],
   ['ACKNOWLEDGE',s=>pushed(s,'ack')],['LOCK HARNESSES',s=>pushed(s,'lockAll')],['UNLOCK HARN.',s=>pushed(s,'unlockAll')],['EMERG. RESET',s=>pushed(s,'estopReset')],
   ['RIDE START',s=>pushed(s,'rideStart')],['RIDE STOP N.C.',s=>!pushed(s,'rideStop')],['LIFT START',s=>pushed(s,'liftStart')],['LIFT STOP N.C.',s=>!pushed(s,'liftStop')]
  ]),
  di('PLATFORM, FIELD',[
   ...panelIds.map(k=>['ENABLE '+boxName[k],s=>s.panels[k].enable]),['GATES SWITCH',s=>s.panels.backLoad.airGates],
   ...rows.map(r=>['LOAD GATE '+(r+1)+' SHUT',s=>s.gates[r]<.02]),
   ['LIFT CHAIN FWD',s=>s.local.lift.forward],['LIFT CHAIN REV',s=>s.local.lift.reverse],['SERVICE BRK OPEN',s=>s.local.br1.open],['SAFETY BRK OPEN',s=>s.local.br2.open]
  ]),
  dq('BRAKES, DRIVES',[
   ...clamps.map((c,i)=>[c.id+' VALVE OPEN',s=>s.grips[i]<.98]),
   ...tyreSets.map((c,i)=>[c.id+' RUN',s=>working(s)&&Math.abs(s.tyreV[i])>.02]),
   ['CHAIN FORWARD',s=>s.chainTarget>0||s.chainJog>0],['CHAIN REVERSE',s=>s.chainJog<0],['MOTOR BRAKE OFF',s=>s.chainV!==0||s.chainOn]
  ]),
  dq('HARNESS, GATES',[
   ...rows.map(r=>['UNLOCK ROW '+(r+1),s=>{const t=s.stationTrain;return !!t&&!t.v&&t.seats.slice(r*SEATS,r*SEATS+SEATS).some(x=>!x.lock)}]),
   ...rows.map(r=>['GATE '+(r+1)+' MAGNET',s=>s.desk.power&&!s.gateCmd[r]])
  ]),
  dq('FLOOR, LAMPS',[
   ['FLOOR UP',s=>working(s)&&s.floorCmd>s.floor],['FLOOR AWAY',s=>working(s)&&s.floorCmd<s.floor],
   ['TRACK TO RIDE',s=>s.table.moving&&s.table.cmd<s.table.pos],['TRACK TO STORAGE',s=>s.table.moving&&s.table.cmd>s.table.pos],['PINS OUT',s=>s.table.lock<.995],
   lampOf('power','CONTROL ON'),lampOf('ready','READY'),lampOf('lockAll','LOCK'),lampOf('unlockAll','UNLOCK'),lampOf('ack','ACK'),lampOf('estopReset','RESET'),
   lampOf('rideStart','RIDE START'),lampOf('rideStop','RIDE STOP'),lampOf('liftStart','LIFT START'),lampOf('liftStop','LIFT STOP')
  ])
 ]},
 {name:'CHECKING CONTROLLER',slots:[
  cpu('CHECK'),net('1756-ENBT','COMPARE'),
  di('BLOCK SWITCHES 1',sensors.slice(0,16).map((q,i)=>px(q,i,false))),
  di('BLOCKS 2, POSITIONS',[...sensors.slice(16).map((q,i)=>px(q,16+i,false)),...places(false)]),
  di('HARNESSES 1 TO 4',seats(0,false)),di('HARNESSES 5 TO 8',seats(16,false)),
  di('BRAKES',grips(false)),
  di('E-STOPS, SUPPLY',[
   ['E-STOP CONSOLE',s=>!s.desk.estop],...panelIds.map(k=>['E-STOP '+boxName[k],s=>!s.panels[k].estop]).slice(0,1),
   ['E-STOP TRANSFER',s=>!s.transfer.estop],['E-STOP SERVICE B.',s=>!s.local.br1.estop],['E-STOP SAFETY B.',s=>!s.local.br2.estop],['E-STOP LIFT',s=>!s.local.lift.estop],
   ['LOCKOUT BOOTH',s=>s.lockout.booth.on],['LOCKOUT ROOM',s=>s.lockout.room.on],['CIRCUIT RESET',s=>!s.latched&&!s.estopIn],
   ['BRAKE AIR',s=>s.airBase>=lowAir],['LIFT DRIVE READY',s=>s.supply.ready.lift===1&&!bad(s,'lift')&&!bad(s,'liftComm')],['TIRE DRIVES READY',s=>s.supply.ready.tires===1&&!bad(s,'tire')],
   ['CHAIN TENSION',s=>!bad(s,'chain')],['CHAIN GUIDE',s=>!bad(s,'guide')],['MOTOR BRAKE OPEN',s=>s.chainV!==0&&!bad(s,'hold')],['CABINET TEMP.',s=>!bad(s,'cabinet')]
  ]),
  dq('PERMITS',[
   ['PERMIT DISPATCH',s=>s.dispatchReady||!!s.sequence],['PERMIT LIFT',s=>s.chainOn],['PERMIT BRAKES',s=>!s.estopIn&&!s.latched],['PERMIT TIRES',s=>working(s)],
   ['PERMIT HARNESS',s=>!!s.stationTrain&&!s.stationTrain.v],['PERMIT FLOOR',s=>working(s)&&!!s.stationTrain],['PERMIT TRANSFER',s=>s.transferLive],['COMPARE OK',s=>s.compareGood]
  ]),
  {type:'1756-IF8',kind:'analog',name:'AIR, WIND, SPEED'},none,none,none
 ]}
]
// The relays under them. ch: what holds their two channels in; out: whether
// their contacts are made. The master and what hangs on it want a reset.
const good=s=>!s.estopIn&&!s.latched
export const relays=[
 {tag:'SR1',name:'CONSOLE',in:s=>!s.desk.estop},
 {tag:'SR2',name:'PLATFORM',in:s=>!panelIds.some(k=>s.panels[k].estop)},
 {tag:'SR3',name:'TRANSFER',in:s=>!s.transfer.estop},
 {tag:'SR4',name:'BRAKES, LIFT',in:s=>!s.localEstop},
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
export const ioMethods={get compareGood(){return !this.activeFaults.some(f=>['block','floor','frontGate','clamp','pin','prox'].includes(f.id))}}
// The breakers over them: tag, what they feed, amperes.
export const breakers=[
 ['CB1','cabinet main',20],['CB2','rack 1',5],['CB3','rack 2',5],['CB4','24 V supply 1',10],['CB5','24 V supply 2',10],['CB6','harness release supply',15],
 ['CB7','PanelView',3],['CB8','safety relays',3],['CB9','brake valves',5],['CB10','gate magnets',5],['CB11','console lamps',2],['CB12','cabinet light and fan',3]
]
