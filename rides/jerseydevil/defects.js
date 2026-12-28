// What maintenance looks at on Jersey Devil Coaster, what can be wrong with it
// and how it is put right by hand. Data and geometry only, DOM-free; the work
// itself is upkeep.js.
//
// A point is one line of the morning sheet: a place with several items to look
// at or measure, each with its limit. A kind is one thing that can be wrong
// with an item: what the check shows then, which fault it ends in if nobody
// does anything about it, and the steps of the repair. The list follows how
// coasters of this type are generally looked after: chain, drive, magnetic and
// friction brakes, proximity switches, tires, compressed air, wheels, lap bars.
// Limits, torques, part names and which of these the real ride has ever had are
// estimates (REALISM.md).
import {CARS,P,RAIL,at,beam,carFrame,chainEnd,sensors,brakes,tires,sAt,wrap,bay,table} from './track.js'
import {beside,laneAt,liftStairs,liftWay,spots,tableLane} from './outside.js'
import {station} from './platform.js'
import {cabinetSpot,lookSpot,room,here} from './power.js'
import {I,point,H,T,Q,Y,K,partStep,storesOf,suspectsOf} from '../../engine/repair.js'
import {commonIssues,stock} from '../../engine/issues.js'

// ---- The storage building inside: a floor, a walkway of grating between two
// trains each, its stairs behind the roll-up doors, the door for people under
// them, the racks with spare parts.
export const shop={floor:.06,deck:2.3,walks:[4.55,6.65,8.75],steps:10,stair:{x0:-31.55,x1:-34.05,w:.76},walk:{x0:-34.05,x1:-48.4,w:.76},door:{z:2.72,w:.92,h:2.04},hall:{x0:-31.45,x1:-30.95},
 stores:{x:-33.9,y:.06,z:9.74},rack:{x0:-32.7,x1:-35.1,z:bay.z1-.5}}
// The walkway beside bay n's train.
export const walkOf=n=>shop.walks[[0,0,1,2][n-1]]
export const stairY=x=>{const {x0,x1}=shop.stair,k=(x0-x)/(x0-x1);return k<=0?shop.floor:k>=1?shop.deck:shop.floor+(shop.deck-shop.floor)*Math.min(1,Math.ceil(k*shop.steps)/shop.steps)}

// ---- Items.
const on=s=>at(wrap(s))
const sw=ids=>sensors.filter(q=>ids.includes(q.id)).map(q=>I('sw:'+q.id,'Switch '+q.id,'sensor','feeler','A and B: gap [5-8] mm, plugs dry and tight','4 to 10 mm, bracket and plug tight',{part:q.id,at:on(q.s),t:.8}))
const br=set=>brakes.filter(b=>set.some(p=>b.id.startsWith(p))).map(b=>I('br:'+b.id,'Brake '+b.id,'brake','caliper','lining [9-12] mm, closes and opens','at least 5 mm, closes and opens fully',{part:b.id,at:on(b.s),t:.7}))
const ti=(...ids)=>tires.filter(q=>ids.includes(q.id)).map(q=>I('ti:'+q.id,'Drive tire '+q.id,'tire','pressure','[88-96] psi, tread [7-9] mm','85 to 100 psi, tread at least 3 mm',{part:q.id,at:on(q.s),t:.9}))
const V=(x,y,z)=>({x,y,z})
const lower=s=>{const q=on(s);return V(q.x,q.y-.14,q.z+.12)}
const up=s=>{const q=laneAt(s);return V(q.x,q.y+.9,q.z-.7)}
// In the power room: a part behind a cabinet's door, by its place on the plan of
// power.js (x along the row, y, how far it stands out from the plate), and one
// on the compressor, by its place on it (powerroom.js).
const cab=(x,y,out=.09)=>V(here.x-x,y,here.z-3.49-out),pump=(x,y,z)=>V(here.x-2.3-x,room.floor+y,here.z-5.45-z)
const cabinetOf={plc:'plc',liftCab:'lift',tireCab:'tires',mainCab:'main'}
// The cabinet whose door has to stand open for an item, or null.
export const doorOf=(p,item)=>cabinetOf[p.id]??(item?.id==='thermal'?'air':null)
// On the handrail of a walkway at s, h over its floor; workshop.js hangs the air
// units of the block brake and the final brakes there, and stands the wind
// gauge and the hardware of the lift's drive and the table where these say.
const railing=(s,h,o=.5)=>{const g=laneAt(s),a=beside(s,0),b=beside(s,1),l=Math.hypot(b.x-a.x,b.z-a.z);return V(g.x+(b.x-a.x)/l*o,g.y+h,g.z+(b.z-a.z)/l*o)}
export const airUnits=[{id:'B',s:614},{id:'F',s:863}].map(q=>({...q,bowl:railing(q.s,.86),valve:railing(q.s+.5,.88),hose:railing(q.s+1.05,.62)}))
export const gauge={foot:railing(liftStairs.to-1.6,1.05,.46),top:railing(liftStairs.to-1.6,2.15,.46)}
const under=RAIL-beam.h,pit=(x,z,y)=>V(x,under+y,z)
const M=V(24.4,.92,-.78)
export const zones={
 motor:{name:'Lift drive',stand:{x:24.4,y:0,z:-2.05,heading:0}},lift:{name:'Lift stairs',stand:{...spots.lift.stand,heading:Math.PI/2}},top:{name:'Top of the lift',stand:{...laneAt(liftStairs.to-1),heading:Math.PI/2}},
 block:{name:'Block brake',stand:{...spots.block.stand,heading:spots.block.heading}},brakes:{name:'Final brakes',stand:{...spots.brakes.stand,heading:spots.brakes.heading}},table:{name:'Transfer table',stand:{...spots.transfer.stand,heading:spots.transfer.heading}},
 station:{name:'Station',stand:{x:-5,y:P,z:1.15,heading:Math.PI}},room:{name:'Power room',stand:{...cabinetSpot('plc'),heading:0}},ground:{name:'Under the lift',stand:{x:29.1,y:0,z:2.4,heading:Math.PI/2}},
 bay:{name:'Storage bays',stand:{x:-32.6,y:stairY(-32.6),z:shop.walks[0],heading:-Math.PI/2}},stores:{name:'Spare parts',stand:{...shop.stores,heading:0}},booth:{name:'Booth',stand:{x:5.95,y:P+.15,z:-2.62,heading:-Math.PI/2}}
}
// Out where trains run: only with the PROSAFE KEY in one's own pocket.
export const restricted=new Set(['motor','lift','top','block','brakes','table'])
const fixed=[
 point('motor','motor','Lift motor and gearbox',[
  I('fan','Cooling fan and grille','fan','light','grille clear, fan turns freely','clear, turns freely',{at:V(22.68,.9,-1.06)}),
  I('mbrake','Motor brake','mbrake','feeler','air gap [0.4-0.6:1] mm','0.3 to 0.8 mm',{at:V(22.98,.86,-1.05)}),
  I('coupling','Coupling','coupling','light','insert even, play [0.6-1.2:1] mm','play under 2 mm',{at:V(23.85,.9,-.99)}),
  I('terminals','Motor terminals','terminals','meter','three windings, [1.12-1.16:2] ohm each','equal within 5 percent',{at:V(23.2,1.22,-.9)}),
  I('oil','Gearbox oil','oil','light','glass [55-75] percent full, housing dry','40 to 80 percent, no leak',{at:V(24.5,.74,-1.04)})]),
 point('chain','motor','Lift chain at the drive',[
  I('takeup','Take-up','takeup','ruler','take-up at [110-150] mm','80 to 180 mm',{at:V(24.96,.86,-.42)}),
  I('tswitch','Take-up switch','tswitch','meter','opens at both ends of the travel','opens at both ends',{at:V(25.14,.74,-.42)}),
  I('links','Links and pins','links','light','no cracks, every pin tight','no cracks, no loose pins',{at:V(24.99,1.77,0),t:2}),
  I('lube','Lubrication','lube','hands','oil film on the rollers','film on every roller',{at:V(24.84,1.44,0)})]),
 point('lift','lift','Lift: switches, rack and stairs',[...sw(['ST5','LF1','LF2','LF3','LF4','LF5']),
  I('rack1','Anti-rollback rack, lower half','rack','light','teeth clean, bolts on their marks','no loose bolts, no broken teeth',{at:up(54),t:1.8}),I('rack2','Anti-rollback rack, upper half','rack','light','teeth clean, bolts on their marks','no loose bolts, no broken teeth',{at:up(82),t:1.8}),
  I('treads','Treads and plates','treads','hands','every clip tight','nothing moves underfoot',{at:{...laneAt(62),y:laneAt(62).y+.02}}),I('handrail','Handrail','handrail','hands','posts tight','no play at the posts',{at:railing(73,1,liftWay.rail-liftWay.mid)}),I('net','Safety net','net','light','edge rope and hooks good','no torn mesh, every hook closed',{at:beside(80,-.75,-.52)})]),
 point('top','top','Top of the lift',[
  I('tbear','Top sprocket bearings','tbear','thermo','warm by [4-9] degrees F over the steel','under 25 degrees F over the steel',{at:beside(chainEnd-.5,.2,-.36)}),I('guide','Chain guide','guide','caliper','plastic [11-14] mm thick','at least 6 mm',{at:beside(chainEnd-1.3,.1,.03)}),
  I('wind','Wind gauge','wind','hands','cups turn freely, plug dry','turns freely, plug dry',{at:gauge.top})]),
 point('block','block','Block brake',[...br(['BB']),...sw(['BB1','BB2','BB3','BB4']),
  I('hoseB','Air hoses, block brake','hose','spray','no bubbles at the fittings','no leaks',{at:airUnits[0].hose}),I('valveB','Valve bank, block brake','valve','hands','every spool snaps over','every spool snaps over',{at:airUnits[0].valve}),I('bowlB','Air filter, block brake','bowl','light','bowl dry','no water in the bowl',{at:airUnits[0].bowl})]),
 point('final','brakes','Final brakes',[...br(['FB']),...sw(['BR1','BR2','BR3','BR4','PS1','PS2']),
  I('hoseF','Air hoses, final brakes','hose','spray','no bubbles at the fittings','no leaks',{at:airUnits[1].hose}),I('valveF','Valve bank, final brakes','valve','hands','every spool snaps over','every spool snaps over',{at:airUnits[1].valve}),I('bowlF','Air filter, final brakes','bowl','light','bowl dry','no water in the bowl',{at:airUnits[1].bowl})]),
 point('table','table','Transfer table',[
  I('pin','Lock pin','pin','hands','slides home, greased','slides home without a hitch',{at:pit(-18.3,1.92,-.12)}),I('pswitch','Lock pin switch','pswitch','meter','makes with the pin home','makes with the pin home, screws tight',{at:pit(-18.62,1.92,-.1)}),
  I('runway','Runway beams','runway','light','clear from end to end','nothing on the beams',{at:pit(-21.4,2.35,-.48)}),I('twheel','Table wheels','twheel','light','round, all of them turn','no flats, no wobble',{at:pit(-21.4,1.67,-.34)}),I('tchain','Table drive chain','tchain','ruler','slack [8-14] mm','5 to 20 mm',{at:pit(-21.08,2.5,-.36)})]),
 point('pre','table','Track on the table and before it',[...ti('P1','P2','P3','P4'),...br(['TB','PB']),...sw(['PS3','PS4','PS5','PS6'])]),
 point('track','station','Station track',[...ti('S1','S2','S3','S4','S5','S6','S7'),...br(['SB']),...sw(['ST1','ST2','ST3','ST4']),
  I('shoe','Release contacts, shoes','shoe','caliper','shoes [7-9] mm, bright','at least 4 mm, no burns',{at:lower(sAt(-12.4))}),I('feed','Release contacts, feed cable','feed','meter','[0.1-0.3:1] ohm to the cabinet','under 0.5 ohm',{at:lower(sAt(-7.2))})]),
 point('platform','station','Platform',[
  I('estopBox','E-stop, unload panel','estopBox','meter','both contacts open together','both contacts open together',{at:V(station.box.x,P+station.box.y,station.box.z)}),I('lampBox','Lamps, unload panel','lampBox','light','all three light','all three light',{at:V(station.box.x,P+station.box.y-.1,station.box.z)}),
  I('stick','Height stick','stick','ruler','mark at 48 in','48 in from the deck',{at:V(station.sticks[1].x,P+1.2,station.sticks[1].z)}),I('gate','Gate at the line','gate','hands','swings shut and latches','latches by itself',{at:V(station.line.x,P+.9,station.line.z1-.2)}),
  I('planks','Deck and stripes','planks','light','no loose screws','no edge to trip on',{at:V(-6,P,1.4)}),I('roof','Under the roof','roof','light','lamps on, nothing nesting','no nests, all lamps lit',{at:V(-10,P+2.7,2.6)})]),
 point('comp','room','Air compressor',[
  I('belt','Drive belt','belt','ruler','gives [9-13] mm','8 to 15 mm at a thumb\'s push',{at:pump(-.02,.78,-.18)}),I('drain','Tank drain','drain','hands','a spoon of water','no water left in the tank',{at:pump(0,.11,-.24)}),I('intake','Intake filter','intake','light','clean','light shines through',{at:pump(.04,1.09,-.04)}),
  I('thermal','Motor thermal relay','thermal','meter','set at [18-19] A, not tripped','18 to 20 A',{at:cab(2.114,1.24)}),I('pset','Pressure switch','pset','pressure','on at [92-94] psi, off at [104-106]','on at 90 to 95, off at 103 to 108 psi',{at:pump(.6,.73,-.05)}),I('relief','Relief valve','relief','hands','tight, lifts by hand','tight, lifts by hand',{at:pump(-.58,.68,-.02)}),I('coil','Compressor oil','coil','light','glass half full, clear','between the marks, clear',{at:pump(.24,.7,-.1)})]),
 point('plc','room','Ride control cabinet',[
  I('fuse24','24 V fuses','fuse24','meter','all eight pass','every fuse under 1 ohm',{at:cab(4.55,1.76)}),I('net24','Network plugs','netplug','hands','every plug clicks','no plug moves',{at:cab(5.09,1.53)}),I('cards','Input cards','cards','light','no red lamp on a card','no fault lamps',{at:cab(4.83,1.54,.14)}),
  I('eterm','E-stop terminals','eterm','hands','every screw tight','no wire moves',{at:cab(4.6,1.01)}),I('pfan','Cabinet fan and filter','pfan','light','filter clean, fan turns','clean, turns freely',{at:cab(4.214,1.79,.54)}),I('batt','Backup battery','batt','meter','[3.55-3.65:2] V','at least 3.4 V',{at:cab(4.59,1.55,.14)})]),
 point('liftCab','room','Lift drive cabinet',[
  I('lfuse','Line fuses','lfuse','meter','all three pass','every fuse under 1 ohm',{at:cab(4.106,1.66)}),I('lcont','Main contactor','lcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(4.106,1.36,.12)}),I('lterm','Power terminals','lterm','torque','[33-37] in-lb','at least 30 in-lb',{at:cab(4.1,.62)}),I('lfan','Drive cooling fan','lfan','light','clean, turns freely','clean, turns freely',{at:cab(3.649,.93,.31)})]),
 point('tireCab','room','Tire and table cabinet',[
  I('brk','Motor breakers','brk','light','all eleven on','none tripped',{at:cab(2.7,1.67)}),I('tcont','Tire contactors','tcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(3,1.66)}),I('cfuse','Fuse, release contacts','cfuse','meter','passes','under 1 ohm',{at:cab(2.584,.965,.12)})]),
 point('mainCab','room','Main disconnect',[
  I('surge','Surge protector','surge','light','three green flags','three green flags',{at:cab(6.246,.74)}),I('joint','Cable lugs','joint','thermo','[3-8] degrees F over the bus bar','under 20 degrees F over the bus bar',{at:cab(6.266,1.02)})]),
 point('rail','ground','Rail and supports from the ground',[
  I('splice','Splice bolts','splice','light','every paint mark in line','every paint mark in line',{at:V(29.6,2,.4),t:2.2}),I('weld','Welds','weld','light','paint whole at every weld','no rust lines, no cracks',{at:V(30.4,2.4,1.2),t:2.2}),I('foot','Support feet','foot','light','nuts tight, no cracks in the grout','nuts tight, grout whole',{at:V(28.6,.5,.6),t:1.8}),I('under','Under the track','under','light','nothing lies there','nothing on the ground or in the rail',{at:V(29,0,3.6),t:1.8})])
]
const carItems=(what,make)=>Array.from({length:CARS},(_,k)=>({...make(k),id:what+':'+k,car:k}))
const trainPoints=n=>[
 point('t'+n+'w','bay','Train '+(n+1)+': wheels',carItems('w',k=>I('','Car '+(k+1),'wheel','spin','spins [9-14] s, quiet','at least 6 s, no noise, bolts on their marks',{t:1.1})),{train:n}),
 point('t'+n+'b','bay','Train '+(n+1)+': lap bars',carItems('b',k=>I('','Car '+(k+1),'bar','bar','every tooth holds, lets go clean','every tooth holds, lets go, comes up by itself',{t:1.4})),{train:n}),
 point('t'+n+'g','bay','Train '+(n+1)+': chassis',[
  I('dog','Chain dog','dog','caliper','edge sharp, springs back','no rounded edge, springs back',{car:4}),I('anti','Anti-rollback dogs','anti','hands','drop by themselves with a clack','drop by themselves',{car:5}),I('fin','Brake fins','fin','ruler','straight within [1-2] mm','within 3 mm',{car:6}),
  I('hitch','Couplings and safety cables','hitch','light','pins locked, cables whole','no play, no broken strands',{car:7}),I('nose','Nose shell','nose','hands','every screw tight','nothing loose',{car:0}),I('flag','Switch flag','flag','ruler','[24-26] mm below the car','23 to 27 mm',{car:8}),I('axle','Axle mounts','axle','light','paint whole','no rust line, no crack',{car:9,t:2}),I('paint','Seats and lettering','paint','light','clean, no sharp edges','no sharp edges',{car:2})],{train:n})
]
export const points=[...fixed,...[0,1,2,3].flatMap(trainPoints)]
export const pointById=Object.fromEntries(points.map(p=>[p.id,p]))
// Where an item is now: a train's rolls with it.
// Where on its car an item is: ahead of the car's middle, over the rail, out
// from it toward whoever looks; and the wheel of the set that has it.
export const onCar={wheel:[-.6,.02,.2],bar:[-.6,1.176,.17],dog:[-.244,.075,.02],anti:[-.06,.09,.05],fin:[.23,.125,.05],hitch:[.4,.215,.05],nose:[.39,.394,.4],flag:[.12,.13,.15],axle:[-.6,.205,.24],paint:[-.695,.514,.515]}
// How high the eyes are over the floor for it: down on a knee for what is low,
// flat on the grating for what is under a car.
export const eyesFor=(item,place,floor)=>['dog','anti','fin','flag','hitch'].includes(item.type)?Math.max(.5,place.y-floor-.13):Math.max(.62,Math.min(1.66,place.y-floor+.4))
export const wheelSpot={wUp:[-.475,-.176,.235],wGuide:[-.543,-.046,.25],wSide:[-.543,-.046,.25],wBolt:[-.475,.082,.2],wheel:[-.475,.082,.2]}
export function placeOf(s,p,item,kind=null){
 if(p.id==='table'&&s.table.z)return {...item.at,z:item.at.z+s.table.z}
 if(p.train==null)return item.type==='tire'||item.type==='brake'||item.type==='sensor'?p.zone==='table'&&s.table.z&&item.at.x<table.x0&&item.at.x>table.x1?{...item.at,z:item.at.z+s.table.z}:item.at:item.at
 const t=s.trains[p.train],f=carFrame(t,item.car)
const [x,y,z]=(item.type==='wheel'&&kind?wheelSpot[kind]??wheelSpot.wheel:onCar[item.type])??[0,.4,.3],k=t.stored&&walkOf(t.stored)<f.p[2]?-1:1
 return {x:f.p[0]+f.t[0]*x,y:f.p[1]+y,z:f.p[2]+f.t[2]*x+k*z}
}
// The floor where somebody stands to work on it.
export function standAt(s,p,item){
 const q=placeOf(s,p,item)
 if(p.train!=null){const t=s.trains[p.train];if(t.stored)return {x:q.x,y:shop.deck,z:walkOf(t.stored),heading:walkOf(t.stored)>q.z?Math.PI:0};return {x:q.x,y:P,z:1.05,heading:Math.PI}}
 if(p.zone==='lift'||p.zone==='block'||p.zone==='brakes'){
  let best=null,bd=1e9;const [a,b]={lift:[sAt(station.front),liftStairs.to-.4],block:[601.5,627.2],brakes:[838.5,wrap(sAt(table.x1))-.3]}[p.zone]
  for(let S=a;S<=b;S+=.4){const g=laneAt(S),d=Math.hypot(g.x-q.x,g.z-q.z);if(d<bd){bd=d;best=g}}
  return {...best,heading:Math.atan2(q.x-best.x,q.z-best.z)}
 }
 if(p.id==='pre'&&q.x<tableLane.x0+.3){const g=laneAt([...brakes,...sensors].find(b=>b.id===item.part).s);return {...g,heading:Math.atan2(q.x-g.x,q.z-g.z)}}
 if(p.id==='table'||p.id==='pre')return {x:Math.max(tableLane.x0+.3,Math.min(tableLane.x1-.3,q.x)),y:tableLane.y,z:(p.id==='table'?1.2:.95)+(s.table.z||0),heading:p.id==='table'?0:Math.PI}
 if(p.id==='track')return {x:Math.max(-14.6,Math.min(15.9,q.x)),y:P,z:1.05,heading:Math.PI}
 if(p.id==='platform'){const k={stick:V(q.x-.3,P,2.6),gate:V(5.6,P,2.7),roof:V(-10,P,2.4),planks:V(-6,P,1.3)}[item.id]??V(station.box.spot.x,P,station.box.spot.z);return {...k,heading:Math.atan2(q.x-k.x,q.z-k.z)||0}}
 if(p.zone==='motor')return {x:q.x,y:0,z:-2.05,heading:0}
 if(p.zone==='top')return {...zones.top.stand,heading:Math.atan2(q.x-zones.top.stand.x,q.z-zones.top.stand.z)}
 if(p.zone==='room'){const c=doorOf(p,item);return c?{...lookSpot(c),heading:0}:{x:Math.max(room.x0+.4,Math.min(room.x1-.45,q.x)),y:room.floor,z:-3.98,heading:Math.PI}}
 return {...zones[p.zone].stand}
}

// ---- Spare parts, by their bin in the storage building.
export const parts={
 ...stock,
 pawl:'Lap bar pawl',pspring:'Pawl spring',strut:'Gas strut, lap bar',pad:'Lap bar pad',barsw:'Lap bar switch'
}
export const {partIds,binOf}=storesOf(parts)

// What can be wrong: what any coaster has (engine/issues.js) and the lap bars.
const N=partStep(parts),common=commonIssues({parts})
const bars=[
 K('bPawl','bar','Ratchet slips','slips off the third tooth',{f:null,seat:'leak',w:2.5,stop:true,show:'worn',done:'The lap bar in car {car} has a new pawl and holds at every tooth.'},[H('Take the side cover off',3),N('pawl'),H('Knock the pin out, change the pawl',5,'hammer'),H('Pin and clip back in',3,'hands'),H('Cover back on',2),Y('Push the bar down tooth by tooth and pull at each','every tooth holds',4,'bar')]),
 K('bSpring','bar','Weak pawl spring','clicks only at every other tooth',{f:null,seat:'leak',w:2,stop:true,show:'spring',done:'New pawl spring in car {car}.'},[H('Take the side cover off',3),N('pspring'),H('Hook the new spring in',3,'hands'),H('Cover back on',2),Y('Push the bar down tooth by tooth and pull at each','clicks at every tooth and holds',4,'bar')]),
 K('bStuck','bar','Release sticks','stays shut with the release drawn, the pin is dry',{f:null,seat:'stuck',w:3,show:'rust',done:'The release in car {car} was dry. Cleaned, oiled, it lets go.'},[H('Take the side cover off',3),H('Clean the pin',3,'brush'),H('Oil it and work it free',4,'spray'),H('Cover back on',2),Y('Draw the release','the bar comes up by itself',3,'bar')]),
 K('bSwitch','bar','Lap bar switch out of place','holds, but its lamp stays dark',{f:'prox',w:3,show:'gap',done:'Seat switch in car {car} adjusted.'},[H('Loosen the switch',2),T('Move it until the lamp comes on','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar down, bar up','lamp on at the first tooth',3,'bar')]),
 K('bSwitchDead','bar','Lap bar switch dead','holds, no lamp, no signal',{f:'prox',w:1.2,show:'dark',done:'New seat switch in car {car}.'},[N('barsw'),H('Unplug the old one, screw the new one in',4,'hands'),T('Set it','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar down, bar up','lamp on at the first tooth',3,'bar')]),
 K('bStrut','bar','Bar does not come up','lets go, then hangs halfway',{f:null,seat:'stuck',w:1.5,show:'gap',done:'New gas strut in car {car}, the bar comes up by itself.'},[N('strut'),H('Unclip the old strut',3,'hands'),H('Clip the new one in',3,'hands'),Y('Let the bar go','comes up by itself',2.6,'bar')]),
 K('bPad','bar','Pad torn','pad torn at the seam, foam shows',{f:null,w:1.5,show:'tear',done:'New pad on the lap bar in car {car}.'},[N('pad'),H('Unscrew the old pad',3),H('Screw the new one on',3),Y('Feel round its edge','no sharp edges',1.8,'hands')]),
 K('bPivot','bar','Bar has side play','moves [12-20] mm to the side',{f:null,w:1.5,stop:true,show:'bolt',done:'The pivot of the lap bar in car {car} is tight.'},[H('Take both covers off',3),Q('Tighten the pivot bolts',2,[44,52]),H('Covers back on',3),Y('Pull it to the side','no play',2.4,'bar')])
]
export const kinds=[...['switches','brakes','tires','lift','cabinets','air','table','station','rail','wheels'].flatMap(g=>common[g]),...bars,...common.chassis]
export const kindById=Object.fromEntries(kinds.map(k=>[k.id,k]))
export const suspects=suspectsOf(kinds,points,fault=>fault==='slow')
