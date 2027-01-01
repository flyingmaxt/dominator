// What is wired to the control system, point by point, as its input and output
// modules show it. DOM-free. Two controllers read the ride's switches through
// their own contacts and compare them: the first runs the ride, the second only
// checks it and lets it. A switch that fails reads wrong on the first one's
// module and right on the second's, which is how somebody finds it at the
// cabinet.
//
// Nothing about the ride's own controller is published. Two racks of
// Allen-Bradley ControlLogix, current in 2005, and every address are
// reconstructions (REALISM.md).
import {sensors,docks,nose,tail,launch,finSet,frame} from './track.js'
import {proven} from './guests.js'
import {lowAir} from './power.js'

const pushed=(s,id)=>s.touched?.id===id&&s.time-s.touched.at<.35
const touched=(D,s,id)=>D.touched?.id===id&&s.time-D.touched.at<.35
const bad=(s,id,part)=>{const f=s.fault(id);return !!f&&(part==null||f.part===part)}
const free=['SPARE',null]
const fill=(list,n=16)=>[...list,...Array(Math.max(0,n-list.length)).fill(free)]
// A switch beside the track: a train's flag over it, or the catch car's.
const flat=q=>q.side??(frame(q.s,1).p[2]===frame(q.s,-1).p[2]?0:1)
const covered=(s,q)=>q.car?Math.abs(s.catch.s-launch.home)<.12:s.fleet.some(t=>q.s>=t.s-tail&&q.s<=t.s+nose&&(!q.side||flat(q)===t.side))
const px=(q,a)=>[q.id+' '+(q.side?q.label.split(' ').pop():q.label).toUpperCase(),s=>covered(s,q)!==(a&&bad(s,'block',q.id))]
const track=a=>sensors.filter(q=>!q.side).map(q=>px(q,a))
// One place in the station: its lap bars by the row, its gates, switches and
// the buttons on its panel.
const bar=(s,D,r,a)=>{const t=D.train,f=a&&s.fault('prox');return !!t&&!t.v&&[0,1].every(i=>proven(t.seats[r*2+i])&&t.seats[r*2+i].lock)&&!(f&&f.train===t.id&&Math.floor(f.seat/2)===r)}
const place=(i,a)=>[
 ...Array.from({length:9},(_,r)=>['LAP BARS ROW '+(r+1),s=>bar(s,s.docks[i],r,a)]),
 ['GATES SHUT',s=>s.docks[i].gatesShut],
 ...sensors.filter(q=>q.id.startsWith('PX-'+docks[i].id)).map(q=>px(q,a)),
 ...[['park','PARK TRAIN'],['verify','RESTRAINTS'],['dispatch','DISPATCH'],['gates','GATES SWITCH']].map(([k,n])=>[n,s=>k==='gates'?s.docks[i].gates==='open':touched(s.docks[i],s,k)])
]
const at=(q,k)=>q.at===k
const places=a=>[
 ['FRONT SWITCH RIGHT',s=>at(s.switches.front,1)],['FRONT SWITCH LEFT',s=>at(s.switches.front,-1)],['FRONT PIN IN',s=>s.switches.front.lock>.995&&!(a&&bad(s,'frontSwitch'))],
 ['REAR SWITCH RIGHT',s=>at(s.switches.rear,1)],['REAR SWITCH LEFT',s=>at(s.switches.rear,-1)],['REAR PIN IN',s=>s.switches.rear.lock>.995&&!(a&&bad(s,'rearSwitch'))],
 ['TRANSFER AT RIDE',s=>s.table.z===0],['TRANSFER PIN IN',s=>s.table.z===0&&s.table.pin>.995&&!(a&&bad(s,'transfer'))],
 ['CATCH CAR HOME',s=>covered(s,{car:true})&&!(a&&bad(s,'catchCar'))],['CABLE TENSION',s=>!bad(s,'cable')],['DRUM AT ZERO',s=>s.catch.state==='home']
]
// Two groups of fins to a point.
const fins=a=>Array.from({length:finSet.n/2},(_,i)=>['GROUPS '+(2*i+1)+', '+(2*i+2)+' DOWN',s=>[2*i,2*i+1].every(k=>s.finSets[k]<.02)&&!(a&&bad(s,'fin')&&i===4)])
const up=()=>['ALL GROUPS UP',s=>s.finSets.every(f=>f>.98)]
const working=s=>s.powered&&!s.estopIn&&!s.latched
const lamp=(id,name)=>['LAMP '+name,s=>{const q=s.lamps[id];return q==='on'||q==='flash'&&s.time*1.7%1<.5}]
const cpu=name=>({type:'1756-L63',kind:'cpu',name}),net=(type,name)=>({type,kind:'net',name})
const di=(name,points)=>({type:'1756-IB16',kind:'in',name,points:fill(points)}),dq=(name,points)=>({type:'1756-OB16E',kind:'out',name,points:fill(points)})
const moving=(s,...b)=>working(s)&&s.fleet.some(t=>t.v&&b.some(id=>s.trainIn(id)===t))
const stations=a=>docks.map((D,i)=>di(D.name.toUpperCase(),place(i,a)))
export const racks=[
 {name:'RIDE CONTROLLER',slots:[
  cpu('RIDE'),net('1756-ENBT','WINCH, SCREEN'),net('1756-DNB','DRIVES'),
  di('TRACK SWITCHES',track(true)),...stations(true),
  di('POSITIONS',places(true)),di('LAUNCH BRAKES',[...fins(true),up()]),
  di('CONSOLE',[
   ['CONTROL POWER',s=>s.desk.power],['OPERATION MANY',s=>s.desk.operation==='many'],['WARM UP MODE',s=>s.desk.warmUp],['MODE MAN',s=>s.desk.mode==='man'],['MODE AUTO',s=>s.desk.mode==='auto'],
   ['LEFT IN SERVICE',s=>s.desk.left],['RIGHT IN SERVICE',s=>s.desk.right],['4 TRAINS',s=>s.desk.fleet==='four'],['LAUNCH BOOST',s=>s.desk.boostKey],
   ['RIDE START',s=>pushed(s,'rideStart')],['RIDE STOP N.C.',s=>!pushed(s,'rideStop')],['AUTO START',s=>pushed(s,'autoStart')],['LAUNCH RESET',s=>pushed(s,'launchReset')],
   ['LAUNCH LEFT',s=>s.desk.dispatchL],['LAUNCH RIGHT',s=>s.desk.dispatchR],['JOG',s=>!!s.desk.jog]
  ]),
  dq('VALVES',[
   ['FRONT PIN OUT',s=>s.switches.front.lock<.995],['FRONT TO RIGHT',s=>s.switches.front.at!==s.switches.front.to&&s.switches.front.to>0],['FRONT TO LEFT',s=>s.switches.front.at!==s.switches.front.to&&s.switches.front.to<0],
   ['REAR PIN OUT',s=>s.switches.rear.lock<.995],['REAR TO RIGHT',s=>s.switches.rear.at!==s.switches.rear.to&&s.switches.rear.to>0],['REAR TO LEFT',s=>s.switches.rear.at!==s.switches.rear.to&&s.switches.rear.to<0],
   ['LAUNCH BRAKES DOWN',s=>working(s)&&s.finsTo===0],['TRANSFER PIN OUT',s=>s.table.pin<.995],
   ...docks.map((D,i)=>['GATES '+D.id+' OPEN',s=>s.powered&&s.docks[i].gates==='open']),...docks.map((D,i)=>['BARS '+D.id+' RELEASE',s=>s.docks[i].letUp>0])
  ]),
  dq('DRIVES',[
   ['TIRES BRAKE',s=>moving(s,'brake')],['TIRES TURN',s=>working(s)&&s.fleet.some(t=>t.phase==='home'&&t.v)],...docks.map(D=>['TIRES '+D.id,s=>working(s)&&s.fleet.some(t=>t.v&&t.side===D.side&&Math.abs(t.s-D.s)<10)]),
   ['TIRES TRANSFER',s=>moving(s,'transfer')],['TIRES LAUNCH',s=>moving(s,'launch')&&!s.fleet.some(t=>t.phase==='run')],
   ['TRANSFER TO RIDE',s=>s.table.moving&&s.table.v>0],['TRANSFER TO STORAGE',s=>s.table.moving&&s.table.v<0],
   ['WINCH PULL',s=>s.fleet.some(t=>t.phase==='run')],['WINCH RETURN',s=>s.catch.state==='back'],['OIL PUMPS',s=>working(s)&&s.supply.ready.lift===1&&s.acc<.995]
  ])
 ]},
 {name:'CHECKING CONTROLLER',slots:[
  cpu('CHECK'),net('1756-ENBT','COMPARE'),
  di('TRACK SWITCHES',track(false)),...stations(false),
  di('POSITIONS',places(false)),di('LAUNCH BRAKES',[...fins(false),up()]),
  di('E-STOPS, SUPPLY',[
   ['E-STOP CONSOLE',s=>!s.desk.estop],...docks.map((D,i)=>['E-STOP '+D.id,s=>!s.docks[i].estop]),
   ['LOCKOUT BOOTH',s=>s.lockout.booth.on],['LOCKOUT ROOM',s=>s.lockout.room.on],['CIRCUIT RESET',s=>!s.latched&&!s.estopIn],
   ['BRAKE AIR',s=>s.airBase>=lowAir&&!bad(s,'air')],['PUMPS READY',s=>s.supply.ready.lift===1],['TIRES READY',s=>s.supply.ready.tires===1&&!bad(s,'tyre')],['SWITCH DRIVES READY',s=>s.supply.ready.switches===1],
   ['OIL TEMPERATURE',s=>!bad(s,'oilTemp')],['NITROGEN',s=>!bad(s,'accumulator')]
  ]),
  dq('PERMITS',[
   ['PERMIT LAUNCH',s=>s.launchReady||s.fleet.some(t=>t.phase==='seq'||t.phase==='run')],['PERMIT WINCH',working],['PERMIT TIRES',s=>working(s)&&s.run],['PERMIT FRONT SWITCH',s=>working(s)&&!s.occupied('transfer')],
   ['PERMIT REAR SWITCH',s=>working(s)&&!s.fleet.some(t=>t.phase==='home')],['PERMIT TRANSFER',s=>!!s.transferLive],...docks.map((D,i)=>['PERMIT BARS '+D.id,s=>!!s.docks[i].train&&!s.docks[i].train.v]),['COMPARE OK',s=>s.compareGood]
  ]),
  dq('LAMPS',[
   lamp('lampRide','RIDE ON'),lamp('lampAuto','AUTOMATIC'),lamp('lampMan','MANUAL'),lamp('lampAcc','ACCUM EMPTY'),lamp('lampWarn','WARNING'),lamp('lampTrouble','TROUBLE'),lamp('rideStart','RIDE START'),lamp('rideStop','RIDE STOP'),
   lamp('autoStart','AUTO START'),lamp('switchAuto','MOVE SWITCH'),lamp('dispatchL','LAUNCH LEFT'),lamp('dispatchR','LAUNCH RIGHT'),lamp('launchReset','LAUNCH RESET'),lamp('boost','BOOST')
  ]),
  {type:'1756-IF8',kind:'analog',name:'OIL, AIR, WIND'}
 ]}
]
// The relays under them. ch: what holds their two channels in; out: whether
// their contacts are made. The master and what hangs on it want a reset.
const good=s=>!s.estopIn&&!s.latched
export const relays=[
 {tag:'SR1',name:'CONSOLE',in:s=>!s.desk.estop},
 {tag:'SR2',name:'RIGHT',in:s=>!s.docks.some(D=>D.side>0&&D.estop)},
 {tag:'SR3',name:'LEFT',in:s=>!s.docks.some(D=>D.side<0&&D.estop)},
 {tag:'SR4',name:'GATES',in:s=>!s.gateOpen},
 {tag:'SR5',name:'LOCKOUT',in:s=>!s.lockedOff},
 {tag:'SR6',name:'CONTROLLERS',in:s=>s.supply.ready.plc===1},
 {tag:'SR7',name:'MASTER',in:s=>!s.estopIn,out:good},
 {tag:'SR8',name:'WINCH',in:good,out:s=>good(s)&&s.run}
]
export const cubes=[
 ['CR1','AIR',s=>s.pumping],['CR2','FINS DOWN',s=>working(s)&&s.finsTo===0],['CR3','FRONT SW',s=>s.switchBusy('front')],['CR4','REAR SW',s=>s.switchBusy('rear')],
 ['CR5','TRANSFER',s=>s.table.moving],['CR6','BAR 24 V',s=>s.docks.some(D=>D.letUp>0)],['CR7','GATES',s=>s.powered],['CR8','HORN',s=>s.fleet.some(t=>t.phase==='seq')]
]
// The winch pumps' two line contactors, one behind the other.
export const contactors=[['K1','PUMPS',s=>good(s)&&s.supply.lift],['K2','PUMPS',s=>good(s)&&s.supply.lift]]
export const analog=[['OIL PRESSURE',s=>bad(s,'accumulator')?'LOW':Math.round(2400+2100*s.acc)+' PSI'],['BRAKE AIR',s=>s.airBase.toFixed(0)+' PSI'],['WIND',s=>bad(s,'wind')?'NO SIGNAL':(s.sharedWind??8).toFixed(0)+' MPH']]
// Everything one glance at the cabinet shows: a list of on and off per slot.
export function readIO(s){return racks.map(r=>r.slots.map(m=>m.points?.map(([,on])=>!!on?.(s))??null))}
// Inputs the two controllers read differently: the switch to look at.
export function disagreements(s){
 const [a,b]=racks,out=[]
 for(const m of a.slots){const q=m.kind==='in'&&b.slots.find(x=>x.name===m.name&&x.kind==='in');if(q)m.points.forEach(([tag,f],i)=>{if(f&&!!f(s)!==!!q.points[i][1](s))out.push({module:m,point:i,tag})})}
 return out
}
Object.defineProperty(racks,'byName',{value:n=>racks.flatMap(r=>r.slots).filter(m=>m.name===n)})
export const ioMethods={get compareGood(){return !this.activeFaults.some(f=>f.needsTech!==false&&['block','frontSwitch','rearSwitch','transfer','fin','prox','catchCar'].includes(f.id))}}
// The breakers over them: tag, what they feed, amperes.
export const breakers=[
 ['CB1','cabinet main',20],['CB2','rack 1',5],['CB3','rack 2',5],['CB4','24 V supply 1',10],['CB5','24 V supply 2',10],['CB6','lap bar release supply',15],
 ['CB7','panel lamps',3],['CB8','safety relays',3],['CB9','launch brake valves',5],['CB10','entrance gate valves',5],['CB11','switch and transfer valves',5],['CB12','cabinet light and fan',3]
]
