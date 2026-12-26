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

// ---- The storage building inside: a floor, a walkway of grating between two
// trains each, its stairs behind the roll-up doors, the door for people under
// them, the racks with spare parts.
export const shop={floor:.06,deck:2.3,walks:[4.55,6.65,8.75],steps:10,stair:{x0:-31.55,x1:-34.05,w:.76},walk:{x0:-34.05,x1:-48.4,w:.76},door:{z:2.72,w:.92,h:2.04},hall:{x0:-31.45,x1:-30.95},
 stores:{x:-33.9,y:.06,z:9.74},rack:{x0:-32.7,x1:-35.1,z:bay.z1-.5}}
// The walkway beside bay n's train.
export const walkOf=n=>shop.walks[[0,0,1,2][n-1]]
export const stairY=x=>{const {x0,x1}=shop.stair,k=(x0-x)/(x0-x1);return k<=0?shop.floor:k>=1?shop.deck:shop.floor+(shop.deck-shop.floor)*Math.min(1,Math.ceil(k*shop.steps)/shop.steps)}

// ---- Items.
const I=(id,label,type,tool,good,spec,o={})=>({id,label,type,tool,good,spec,t:1.3,...o})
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
const point=(id,zone,name,items,o={})=>({id,zone,name,items,...o})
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
  I('belt','Drive belt','belt','ruler','gives [9-13] mm','8 to 15 mm at a thumb\'s push',{at:pump(-.02,.78,-.18)}),I('drain','Tank drain','drain','hands','a spoon of water','no water left in the tank',{at:pump(.02,.12,-.06)}),I('intake','Intake filter','intake','light','clean','light shines through',{at:pump(.04,1.09,-.04)}),
  I('thermal','Motor thermal relay','thermal','meter','set at [18-19] A, not tripped','18 to 20 A',{at:cab(2.114,1.24)}),I('pset','Pressure switch','pset','pressure','on at [92-94] psi, off at [104-106]','on at 90 to 95, off at 103 to 108 psi',{at:pump(.05,.76,.06)}),I('relief','Relief valve','relief','hands','tight, lifts by hand','tight, lifts by hand',{at:pump(-.12,.7,0)}),I('coil','Compressor oil','coil','light','glass half full, clear','between the marks, clear',{at:pump(.24,.7,-.1)})]),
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
export const eyesFor=(item,place,floor)=>['dog','anti','fin','flag','hitch'].includes(item.type)?Math.max(.5,place.y-floor-.13):Math.max(.95,Math.min(1.66,place.y-floor+.62))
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
 prox:'Proximity switch, 30 mm',plug:'Sensor plug, M12',cable:'Sensor cable, 5 m',flag:'Switch flag plate',
 lining:'Brake lining set',valve:'Solenoid valve, 24 V',hose:'Air hose with fittings',seal:'Cylinder seal kit',caliper:'Brake caliper, complete',vblock:'Valve block, complete',spring:'Return spring, brake',
 tube:'Inner tube, drive tire',tire:'Drive tire with rim',tchain:'Drive chain, 60-1',bolt:'Hub bolt set',
 link:'Lift chain link',insert:'Coupling insert',gear:'Gearbox coupling, lift',fanM:'Fan motor with capacitor',oseal:'Gearbox shaft seal',guide:'Chain guide, plastic',bearing:'Pillow block bearing',
 fuse:'Fuse, 24 V, 4 A',lfuse:'Line fuse, 200 A',contactor:'Contactor, 480 V',card:'Input card, 16 points',battery:'Backup battery, 3.6 V',filter:'Filter mat',surge:'Surge module',lamp:'LED lamp, 800T',contact:'E-stop contact block',net:'Network patch cable',
 belt:'Compressor V-belt',intake:'Intake filter',drain:'Automatic drain valve',relief:'Relief valve, 125 psi',cups:'Wind gauge cups',
 wheel:'Road wheel',guideW:'Guide wheel',upstop:'Up-stop wheel',wbear:'Wheel bearing, sealed',wbolt:'Wheel bolt set',
 pawl:'Lap bar pawl',pspring:'Pawl spring',strut:'Gas strut, lap bar',pad:'Lap bar pad',barsw:'Lap bar switch',dog:'Chain dog',dspring:'Anti-rollback spring',fin:'Brake fin plate',cableS:'Coupling safety cable',shoe:'Contact shoe',clip:'Grating clip',hook:'Net hook'
}
export const partIds=Object.keys(parts)
export const binOf=id=>{const i=partIds.indexOf(id);return 'ABCDEF'[Math.floor(i/9)]+(i%9+1)}

// ---- Steps. hold: the hands do it as long as the key is held. tune: turned
// until the gauge is inside goal. torque: n fasteners, each let go of inside
// goal. pick: measured one after another until the bad one is found. part: from
// the stores. cab: a cabinet's disconnect with its door, off and open or shut
// and on. test: how it is tried at the end.
const H=(text,t=3,tool='wrench',o={})=>({k:'hold',text,t,tool,...o})
const T=(text,unit,range,goal,tool='wrench',o={})=>({k:'tune',text,unit,range,goal,tool,...o})
const Q=(text,n,goal,unit='ft-lb',o={})=>({k:'torque',text,n,goal,unit,tool:'torque',...o})
const X=(text,opts,bad,good,tool='meter',o={})=>({k:'pick',text,opts,bad,good,tool,...o})
const N=id=>({k:'part',part:id,text:'Get from the stores: '+parts[id]})
const off=(id,open=true)=>({k:'cab',cab:id,on:false,open,text:'Disconnect OFF'+(open?', door open':'')})
const back=id=>({k:'cab',cab:id,on:true,text:'Door shut, disconnect ON'})
const Y=(text,read,t=2.6,tool='light')=>({k:'test',text,read,t,tool})
const swTest=Y('Hold a steel plate in front of it','A and B switch together')

// id, item type, name, what the check shows; f: the fault it ends in; w: how
// often; show: what one can see on the part (workshop.js); done: what the
// report says. stop: the ride does not open with it. drag: how much it slows a
// train. seat: what the lap bar does then. flick: how a switch looks on the
// screen before it fails for good.
const K=(id,on,name,bad,o,steps)=>({id,on,name,bad,w:1,...o,steps})
export const kinds=[
 // ---- Switches along the track.
 K('swGap','sensor','Switch moved away from the train','gap [13-18] mm',{f:'block',w:3,flick:'loose',show:'gap',done:'Gap set again and the lock nut tight.'},[H('Loosen the lock nut',2),T('Turn the switch in or out','mm',[2,20],[5,8],'feeler'),Q('Tighten the lock nut',1,[24,30]),swTest]),
 K('swDirt','sensor','Steel chips on the switch','chips and grease on the face',{f:'block',w:2,flick:'loose',show:'dirt',done:'The switch was packed with steel chips. Cleaned.'},[H('Brush the chips off',3,'brush'),H('Spray and wipe the face',3,'spray'),swTest]),
 K('swPlug','sensor','Water in the plug','gap [5-8] mm, water runs out of the plug',{f:'block',w:2,flick:'loose',show:'water',done:'Water in the plug. Dried, new plug on.'},[H('Unscrew the plug',2,'hands'),H('Blow it dry',3,'air'),N('plug'),H('Fit the new plug with grease',4,'grease'),swTest]),
 K('swHead','sensor','Cracked switch','gap [5-8] mm, crack across the face, no lamp',{f:'block',w:2,flick:'dead',show:'crack',done:'The switch was dead. New one in, gap set.'},[N('prox'),H('Unplug and unscrew the old one',4),H('Screw in the new one',4),T('Set the gap','mm',[2,20],[5,8],'feeler'),Q('Tighten the lock nut',1,[24,30]),swTest]),
 K('swCable','sensor','Cable rubbed through','cable rubbed through at the clamp, bare copper',{f:'block',w:1.5,flick:'dead',show:'cable',done:'The cable was rubbed through. New one pulled in and clamped.'},[X('Which wire is open? Measure each',['Brown, +24 V','Blue, 0 V','Black, signal','White, signal B'],'no reading','0.4 ohm'),N('cable'),H('Pull the new cable in',6,'hands'),H('Clamp it clear of the edge',3,'hands'),swTest]),
 K('swBracket','sensor','Loose switch bracket','bracket moves by hand, one bolt gone',{f:'block',w:1.5,flick:'loose',show:'bolt',done:'The bracket was loose. Bolted down again.'},[H('Line the bracket up with its marks',3,'hands'),Q('Tighten the bracket',2,[36,44]),T('Check the gap and set it','mm',[2,20],[5,8],'feeler'),swTest]),
 // ---- Brakes along the track.
 K('brPad','brake','Lining worn down','lining [2-4] mm',{f:'blockBrake',w:3,show:'pad',done:'New linings in, the brake proves closed.'},[H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),H('Pull the retaining pins',3),N('lining'),H('Slide the new linings in',4,'hands'),H('Pins back in, clips on',2,'hands'),T('Set the travel','mm',[1,14],[4,6],'feeler'),Y('Open the air and try it','closes and opens, proves closed',3,'air')]),
 K('brValve','brake','Valve stuck','opens slowly, the spool hangs',{f:'blockBrake',w:2,show:'valve',done:'Valve changed, the brake proves closed.'},[X('Which valve hangs? Push each by hand',['Valve 1','Valve 2','Valve 3'],'hangs halfway','snaps over','hands'),H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),N('valve'),H('Change the valve',5),Y('Open the air and try it','snaps over, proves closed',3,'air')]),
 K('brSeal','brake','Cylinder leaks','closes softly, air hisses at the rod',{f:'blockBrake',w:1.5,show:'spray',done:'New seals in the cylinder, tight again.'},[H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),N('seal'),H('Take the cylinder apart',5),H('Fit the seals, a little grease',4,'grease'),Q('Close it up',4,[18,22]),Y('Open the air and spray it','no bubbles, proves closed',3,'spray')]),
 K('brSpring','brake','Return spring broken','stays half shut, the spring is in two pieces',{f:'blockBrake',w:1,show:'spring',done:'New return spring in, the brake opens fully.'},[H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),N('spring'),H('Unhook the pieces',3),H('Hook the new spring in',4),Y('Open the air and try it','opens fully',3,'air')]),
 K('brSwitch','brake','Brake switch out of place','closes, but its lamp stays dark',{f:'blockBrake',w:2,show:'gap',done:'The brake was good, its switch had moved. Set again.'},[H('Loosen the switch',2),T('Turn it until the lamp comes on','mm',[1,12],[3,5],'feeler'),Q('Tighten the lock nut',1,[24,30]),Y('Open and close it by hand','lamp on when shut',2.4,'hands')]),
 K('brSeized','brake','Calipers seized','shut hard on the train, will not let go',{f:'blockJam',w:0,on2:'block',show:'rust',done:'The seized calipers are off and new ones are on.'},[H('Shut the air and let it out',4,'air',{gauge:[104,0,'psi']}),N('caliper'),H('Unbolt the first caliper',6,'impact'),H('Drive it off the fin',5,'hammer'),H('Set the new one on its bolts',5,'hands'),Q('Tighten it',4,[70,80]),H('Connect the hoses',3),Y('Open the air and try it','opens and closes, proves both',4,'air')]),
 K('brBlock','brake','Valve block jammed','no brake here opens, the block does not switch',{f:'brakeJam',w:0,on2:'final',show:'valve',done:'The valve block is changed and the brakes open again.'},[H('Shut the air and let it out',4,'air',{gauge:[104,0,'psi']}),X('Which spool is jammed?',['Spool 1','Spool 2','Spool 3','Spool 4'],'does not move','moves','hands'),N('vblock'),H('Unplug and unbolt the old block',6,'impact'),H('Set the new one on its seal',4,'hands'),Q('Tighten it',4,[28,34]),H('Plug the coils in',3,'hands'),Y('Open the air and try each brake','every brake opens and closes',4,'air')]),
 K('hoseLeak','hose','Air hose leaks','bubbles at a fitting, it hisses',{f:'air',w:2,show:'spray',done:'A hose was leaking. New one on, no bubbles.'},[X('Spray each fitting',['Fitting at the manifold','Fitting 3','Fitting 7','Elbow at the end'],'blows bubbles','no bubbles','spray'),H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),N('hose'),H('Change the hose',5),Y('Open the air and spray again','no bubbles',2.6,'spray')]),
 K('valveSlow','valve','Valve bank full of dirt','two spools move slowly',{f:'blockBrake',w:1,show:'dirt',done:'Valve bank cleaned, every spool snaps over.'},[H('Shut the air and let it out',3,'air',{gauge:[104,0,'psi']}),H('Take the cover off',3),H('Rinse the spools',4,'spray'),H('Cover back on',3),Y('Try every spool','every spool snaps over',3,'hands')]),
 K('bowlWater','bowl','Filter bowl full of water','bowl full of water',{f:'air',w:1.5,show:'water',done:'Filter bowl emptied and cleaned.'},[H('Open the drain',4,'hands',{gauge:[100,0,'percent']}),H('Wipe the bowl and shut the drain',3,'brush'),Y('Look at the bowl','dry')]),
 // ---- Drive tires.
 K('tiLow','tire','Tire low','[42-60] psi',{f:'tire',w:3,show:'flat',done:'The tire was low. Pumped up, no leak found.'},[H('Unscrew the valve cap',1.4,'hands'),T('Fill it','psi',[40,120],[90,95],'pump',{only:1}),H('Spray the valve',2,'spray'),Y('Turn the tire by hand','round, no bubbles',2.4,'hands')]),
 K('tiNail','tire','Tire punctured','[18-30] psi, a screw in the tread',{f:'tire',w:1.5,show:'nail',done:'A screw had gone into the tire. New tube in.'},[H('Take the wheel off its hub',5,'impact'),N('tube'),H('Lever the tire off and change the tube',7,'hands'),T('Fill it','psi',[0,120],[90,95],'pump',{only:1}),Q('Wheel back on',4,[60,68]),Y('Turn the tire by hand','round, holds its pressure',2.4,'hands')]),
 K('tiWorn','tire','Tread worn down','[88-95] psi, tread [1-2] mm',{f:'tire',w:2,show:'worn',done:'The tread was gone. New tire on.'},[N('tire'),H('Take the old wheel off',5,'impact'),H('Lift the new one on',4,'hands'),Q('Tighten it',4,[60,68]),T('Set the pressure','psi',[70,120],[90,95],'pump'),Y('Turn the tire by hand','round, touches the plate evenly',2.4,'hands')]),
 K('tiChain','tire','Drive chain off its sprocket','the motor turns, the tire does not',{f:'tire',w:1.5,show:'chainoff',done:'The drive chain had jumped off. New chain on and tensioned.'},[H('Take the guard off',3),N('tchain'),H('Lay the new chain on',5,'hands'),T('Move the motor until the slack is right','mm',[0,40],[9,13],'ruler'),Q('Tighten the motor',4,[30,36]),H('Guard back on',3),Y('Turn the tire by hand','chain runs straight',2.4,'hands')]),
 K('tiBolts','tire','Hub bolts loose','wobbles, two bolts turned past their marks',{f:'tire',w:1.5,show:'bolt',done:'The hub bolts were loose. New ones, tightened and marked.'},[N('bolt'),H('Take the old bolts out one by one',5,'impact'),Q('Tighten the new ones crosswise',4,[60,68]),H('Paint a line across each bolt',3,'paint'),Y('Turn the tire by hand','runs true',2.4,'hands')]),
 K('tiBreaker','brk','Breaker tripped','breaker Q[2-9] tripped',{f:'tire',w:2,show:'trip',done:'A motor breaker had tripped on a loose wire. Tightened and reset.'},[off('tires'),X('Pull at each wire under the breaker',['Wire 1','Wire 2','Wire 3'],'comes loose','tight','hands'),Q('Tighten the terminal',1,[16,20],'in-lb'),H('Reset the breaker',2,'hands'),back('tires')]),
 K('tiCont','tcont','Contactor burnt','contacts black, one hangs',{f:'tire',w:1,show:'burn',done:'A tire contactor was welded. New one in.'},[off('tires'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),N('contactor'),H('Unclip the wires, note their numbers',4),H('Snap the new one on the rail',3,'hands'),Q('Tighten the wires',6,[16,20],'in-lb'),back('tires')]),
 // ---- The lift.
 K('fanLeaves','fan','Fan choked with leaves','grille packed with leaves',{f:'driveTemp',w:3,show:'leaves',done:'The cooling fan was choked with leaves. Cleaned, the temperature is coming down.'},[H('Take the grille off',3),H('Pull the leaves out',5,'hands'),H('Blow the fins out',4,'air'),H('Grille back on',3),Y('Turn the fan by hand','turns freely')]),
 K('fanDead','fan','Fan does not turn','grille clear, the fan stands, its capacitor is swollen',{f:'driveTemp',w:1.5,show:'burn',done:'The cooling fan\'s motor was gone. New one in.'},[off('lift',false),N('fanM'),H('Unwire the old fan',4),H('Bolt the new one in',4),H('Connect it',3),Y('Turn the fan by hand','turns freely'),back('lift')]),
 K('mbrakeDrag','mbrake','Motor brake drags','air gap [0.1-0.2:1] mm, the disc is hot',{f:'drive',w:2,show:'hot',done:'The motor brake was dragging. Gap set again.'},[H('Take the cover off',3),T('Turn the three nuts','mm',[0,1.6],[.45,.6],'feeler',{dec:2}),H('Cover back on',3),Y('Turn the motor by hand with the brake lifted','turns freely',3,'hands')]),
 K('couplingWorn','coupling','Coupling insert worn','rubber crumbs, play [3-5] mm',{f:'drive',w:2,show:'crumbs',done:'The coupling had chewed up its insert. New one in and lined up.'},[H('Take the guard off',3),H('Pull the halves apart',5),N('insert'),H('Press the new insert in',3,'hands'),T('Line the halves up','mm',[-3,3],[-.15,.15],'ruler',{dec:2}),Q('Tighten the motor feet',4,[90,102]),H('Guard back on',3),Y('Turn it by hand','runs true',3,'hands')]),
 K('motorTerm','terminals','Motor terminal burnt','one winding reads [2.4-3.1:1] ohm, black at its stud',{f:'drive',w:1.5,show:'burn',done:'A motor terminal had burnt. Cleaned, new lug on.'},[off('lift',false),X('Check there is no voltage left',['T1 to T2','T2 to T3','T1 to T3','To ground'],null,'0 V'),H('File the stud clean',4,'brush'),H('Crimp a new lug on',4,'hands'),Q('Tighten the three studs',3,[22,27]),Y('Measure the windings again','1.14 / 1.15 / 1.14 ohm',2.6,'meter'),back('lift')]),
 K('oilLow','oil','Gearbox leaks oil','glass [10-25] percent full, oil under the gearbox',{f:'drive',w:2,show:'oil',done:'The gearbox was low on oil. New seal in, filled up.'},[H('Drain what is left',4,'hands',{gauge:[20,0,'percent']}),N('oseal'),H('Drive the old seal out, press the new one in',6,'hammer'),T('Fill to the middle of the glass','percent',[0,100],[55,70],'pump',{only:1}),H('Wipe up the oil',3,'brush'),Y('Look at the seal','dry')]),
 K('gearSeized','coupling','Gearbox coupling broken','the coupling is broken, the gearbox does not turn',{f:'motor',w:0,show:'crack',done:'The coupling is changed and the chain turns freely.'},[off('lift',false),H('Take the guard off',3),N('gear'),H('Unbolt the broken coupling',6,'impact'),H('Pull it off the shaft',6,'hammer'),H('Slide the new one on its key',5,'hands'),T('Line the shafts up','mm',[-3,3],[-.15,.15],'ruler',{dec:2}),Q('Tighten it crosswise',6,[110,124]),H('Guard back on',3),back('lift'),Y('Turn the chain by hand wheel','turns freely',4,'hands')]),
 K('chainLong','takeup','Chain has grown','take-up at [186-198] mm',{f:'chain',w:3,show:'slack',done:'The chain had grown. Take-up set back into its range.'},[H('Loosen the take-up',3),T('Wind the take-up','mm',[60,240],[118,136],'ruler'),Q('Lock it',2,[80,92]),Y('Push the chain down in the middle','gives 1 in',2.4,'hands')]),
 K('chainSwitch','tswitch','Take-up switch bent','does not open at the long end',{f:'chain',w:1.5,show:'bent',done:'The take-up switch\'s arm was bent. Straightened and tested.'},[H('Straighten the arm',3,'hands'),T('Set where it opens','mm',[150,230],[178,184],'ruler'),Q('Tighten the switch',2,[12,16]),Y('Push it at both ends','opens at both ends',2.4,'meter')]),
 K('chainLink','links','Cracked chain link','crack in a side plate at link [40-260]',{f:'chain',w:1,stop:true,show:'crack',done:'A cracked link is out of the chain, a new one in.'},[H('Slack the chain off',4),H('Clamp it either side of the link',4),N('link'),H('Press the pins out',6,'hammer'),H('New link in, pins and cotters',6,'hammer'),T('Take the slack up','mm',[60,240],[118,136],'ruler'),Q('Lock the take-up',2,[80,92]),Y('Look at the link again','pins and cotters in',2.4)]),
 K('chainDry','lube','Chain is dry','rollers dry, rust dust',{f:'drive',w:2,show:'rust',done:'The chain was running dry. Oiled.'},[H('Brush the rust off',4,'brush'),H('Fill the oiler',3,'pump'),T('Set the drops','a minute',[0,40],[14,20],'hands'),Y('Look at the rollers','oil film on every roller')]),
 K('rackBolt','rack','Anti-rollback rack loose','a bolt turned past its mark, the rack moves',{f:null,w:1.5,stop:true,show:'bolt',done:'The anti-rollback rack is tight again.'},[H('Set the rack back on its pins',3,'hammer'),Q('Tighten it',4,[70,80]),H('Paint a line across each bolt',3,'paint'),Y('Lift a dog and let it fall','falls with a clack',2.4,'hands')]),
 K('rackDirt','rack','Rack packed with grease','teeth packed with grease and leaves',{f:null,w:1.5,stop:true,show:'dirt',done:'The anti-rollback teeth are clean.'},[H('Scrape the teeth clean',5,'brush'),H('Rinse them',3,'spray'),Y('Lift a dog and let it fall','falls to the bottom of the tooth',2.4,'hands')]),
 K('treadLoose','treads','Loose tread','a tread rocks, two clips are gone',{f:null,w:1.5,show:'clip',done:'The loose tread on the lift is clipped down.'},[N('clip'),H('Set the clips',3,'hands'),Q('Tighten them',2,[14,18]),Y('Stand on it','nothing moves',2,'hands')]),
 K('railLoose','handrail','Handrail post loose','a post moves [6-15] mm',{f:null,w:1.5,show:'bolt',done:'The handrail on the lift is tight.'},[H('Push the post upright',2,'hands'),Q('Tighten its base',2,[36,44]),Y('Lean on it','no play',2,'hands')]),
 K('netTorn','net','Net unhooked','three hooks open, the edge hangs down',{f:null,w:1.5,show:'net',done:'The net on the lift is hooked up again.'},[N('hook'),H('Pull the edge back up',4,'hands'),H('Close the new hooks',4,'hands'),Y('Push down on the net','holds',2,'hands')]),
 K('topDry','tbear','Top bearing runs hot','[38-60] degrees F over the steel, it grinds',{f:'drive',w:2,show:'hot',done:'The bearing at the top was dry. Greased, it cools down.'},[H('Wipe the grease nipple',2,'brush'),T('Pump grease until it comes clean','strokes',[0,30],[12,16],'grease',{only:1}),H('Wipe off what came out',2,'brush'),Y('Listen while the sprocket is turned by hand','quiet',3,'hands')]),
 K('topBear','tbear','Top bearing broken','[70-90] degrees F over the steel, it knocks',{f:'drive',w:.8,show:'hot',done:'New bearing at the top sprocket.'},[H('Slack the chain and tie it back',5,'hands'),N('bearing'),H('Unbolt the old bearing',5,'impact'),H('Slide the new one on',5,'hammer'),Q('Tighten it',4,[70,80]),T('Pump it full of grease','strokes',[0,30],[12,16],'grease',{only:1}),Y('Turn the sprocket by hand','quiet, no play',3,'hands')]),
 K('guideWorn','guide','Chain guide worn through','plastic [2-4] mm thick',{f:'drive',w:1.5,show:'worn',done:'The chain guide was worn through. New one in.'},[N('guide'),H('Unscrew the old guide',4),H('Slide the new one under the chain',4,'hands'),Q('Tighten its screws',4,[9,12]),Y('Move the chain by hand','runs in the middle of the guide',2.6,'hands')]),
 K('windWater','wind','Water in the wind gauge\'s plug','cups turn, water in the plug',{f:'wind',w:2,show:'water',done:'The wind gauge plug had water in it. Dried and greased.'},[H('Unscrew the plug',2,'hands'),H('Blow it dry',3,'air'),H('Grease it and screw it on',3,'grease'),Y('Spin the cups','the reading follows',2.4,'hands')]),
 K('windCup','wind','Wind gauge cup broken','one cup is missing',{f:'wind',w:1,show:'crack',done:'The wind gauge has new cups.'},[N('cups'),H('Pull the old rotor off',2,'hands'),H('Set the new one on',2,'hands'),Q('Tighten its screw',1,[6,9],'in-lb'),Y('Spin the cups','the reading follows',2.4,'hands')]),
 K('windNest','wind','Nest in the wind gauge','the cups are tied up in twigs',{f:'wind',w:1,show:'nest',done:'A bird had started a nest in the wind gauge. It is out.'},[H('Pick the twigs out, nobody is home',4,'hands'),Y('Spin the cups','turns freely, the reading follows',2.4,'hands')]),
 // ---- Cabinets.
 K('lfuseBlown','lfuse','Line fuse blown','one fuse open',{f:'drive',w:1.5,show:'burn',done:'A line fuse of the lift drive had blown. New one in.'},[off('lift'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),X('Which fuse is it?',['Fuse L1','Fuse L2','Fuse L3'],'open','0.2 ohm'),N('lfuse'),H('Pull it and push the new one in',3,'hands'),back('lift')]),
 K('lcontPit','lcont','Lift contactor burnt','contacts pitted and black',{f:'drive',w:1.5,show:'burn',done:'The lift\'s main contactor was burnt. New one in.'},[off('lift'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),N('contactor'),H('Take the wires off, note their numbers',5),H('Bolt the new one in',4),Q('Tighten the wires',6,[33,38],'in-lb'),back('lift')]),
 K('ltermLoose','lterm','Loose power terminal','one at [8-15] in-lb, brown insulation',{f:'drive',w:2,show:'burn',done:'A power terminal in the lift drive was loose. Tightened.'},[off('lift'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),Q('Tighten every terminal',6,[33,38],'in-lb'),back('lift')]),
 K('lfanDirt','lfan','Drive fan full of dust','fan choked with dust',{f:'driveTemp',w:1.5,show:'dirt',done:'The lift drive\'s fan was full of dust. Blown out.'},[off('lift'),H('Blow the fan and the fins out',5,'air'),Y('Turn the fan by hand','turns freely'),back('lift')]),
 K('fuse24','fuse24','24 V fuse blown','one fuse open',{f:'contact',w:1,show:'burn',done:'A 24 V fuse had blown on a pinched wire. Wire freed, new fuse in.'},[X('Which fuse is it?',['F1 inputs','F2 outputs','F3 screen','F4 valves','F5 contacts','F6 safety'],'open','0.3 ohm'),H('Find the pinched wire and free it',4,'light'),N('fuse'),H('Push the new fuse in',2,'hands'),Y('Look at the lamp on the holder','dark, the fuse holds')]),
 K('netLoose','netplug','Network plug loose','the lift drive\'s plug moves, its lamp flickers',{f:'driveComm',w:3,show:'cable',done:'The network plug to the lift drive was loose. New cable in.'},[X('Which plug is it? Wiggle each',['Lift drive','Tire drives','Screen','Remote I/O'],'lamp goes out','lamp stays on','hands'),N('net'),H('Change the cable, tie it down',4,'hands'),Y('Wiggle it again','lamp stays on',2.4,'hands')]),
 K('cardDead','cards','Input card failed','red lamp on card [2-6]',{f:'block',w:1.2,show:'red',done:'An input card had failed. New one in, every switch reads right.'},[X('Which card is it?',['Slot 2','Slot 3','Slot 4','Slot 5'],'red lamp','green','light'),off('plc',false),N('card'),H('Swing the wiring arm off',3,'hands'),H('Pull the card, push the new one in',4,'hands'),H('Wiring arm back on',3,'hands'),back('plc'),Y('Watch the lamps come up','all green',3)]),
 K('etermLoose','eterm','Loose wire in the E-stop circuit','one wire comes out by hand',{f:'estopChain',w:3,show:'cable',done:'A wire in the E-stop circuit was loose. That was what kept dropping it out.'},[X('Pull at each wire',['Booth panel','Unload panel','Lift panel','Block brake panel','Transfer panel'],'comes out','tight','hands'),H('Crimp a new sleeve on',3,'hands'),Q('Tighten the terminal',1,[5,7],'in-lb'),Y('Pull at it again','tight',2,'hands')]),
 K('pfanFilter','pfan','Cabinet filter clogged','filter grey with dust, 104 degrees F inside',{f:'driveComm',w:1.5,show:'dirt',done:'The control cabinet was too warm. New filter in.'},[N('filter'),H('Snap the grille off, take the old mat out',3,'hands'),H('New mat in, grille on',3,'hands'),Y('Hold a sheet of paper to it','the fan holds the paper',2.4,'hands')]),
 K('battLow','batt','Backup battery low','[2.6-3.1:2] V',{f:null,w:1.5,show:'red',done:'New backup battery in the controller.'},[N('battery'),H('Change it with the power on',3,'hands'),Y('Measure it','3.62 V',2,'meter')]),
 K('cfuseBlown','cfuse','Fuse of the release contacts blown','open',{f:'contact',w:3,show:'burn',done:'The release contacts\' fuse had blown. They have power again.'},[off('tires'),N('fuse'),H('Change the fuse',3,'hands'),X('Is anything shorted? Measure the shoes to the rail',['Shoe 1','Shoe 2','Shoe 3'],null,'no contact'),back('tires')]),
 K('surgeRed','surge','Surge protector used up','one red flag',{f:'power',w:2,show:'red',done:'The surge protector has a new module.'},[off('main'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),N('surge'),H('Pull the red module, push the new one in',3,'hands'),back('main')]),
 K('jointHot','joint','Cable lug runs hot','[45-80] degrees F over the bus bar',{f:'power',w:2,show:'hot',done:'A cable lug on the main was loose and hot. Cleaned and tightened.'},[off('main'),X('Check there is no voltage left',['L1 to L2','L2 to L3','L1 to L3','To ground'],null,'0 V'),H('Take the lug off and clean it',4,'brush'),Q('Tighten all three',3,[250,275],'in-lb'),back('main')]),
 // ---- Compressed air.
 K('beltSlack','belt','Belt slack','gives [24-34] mm, it squeals',{f:'air',w:2,show:'slack',done:'The compressor\'s belt was slipping. Tensioned.'},[off('air'),H('Loosen the motor',3),T('Move the motor until the belt is right','mm',[2,40],[10,13],'ruler'),Q('Tighten the motor',4,[30,36]),back('air')]),
 K('beltTorn','belt','Belt torn','the belt lies in the cabinet',{f:'air',w:1.5,show:'belt',done:'The compressor\'s belt had torn. New one on.'},[off('air'),N('belt'),H('Loosen the motor',3),H('Lay the new belt on',3,'hands'),T('Move the motor until the belt is right','mm',[2,40],[10,13],'ruler'),Q('Tighten the motor',4,[30,36]),back('air')]),
 K('drainStuck','drain','Drain stuck','a quart of water in the tank',{f:'air',w:2,show:'water',done:'The tank was full of water. Drained, new drain valve in.'},[H('Open the hand drain',6,'hands',{gauge:[100,0,'percent']}),N('drain'),H('Change the drain valve',4),Y('Let it blow once','air, no water',2,'hands')]),
 K('intakeDirty','intake','Intake filter dirty','black, no light through it',{f:'air',w:2,show:'dirt',done:'The compressor could not breathe. New intake filter in, thermal relay reset.'},[off('air'),N('intake'),H('Change the filter',3,'hands'),H('Reset the thermal relay',2,'hands'),back('air')]),
 K('thermalTrip','thermal','Thermal relay set too low','set at [14-15] A, tripped',{f:'air',w:3,show:'trip',done:'The compressor had tripped on its thermal relay. Set right and reset.'},[off('air'),T('Turn the dial to the motor\'s current','A',[10,26],[18.4,19.6],'hands',{dec:1}),H('Press the reset',1.6,'hands'),back('air')]),
 K('psetLow','pset','Pressure switch has drifted','on at [70-78] psi, off at [84-88]',{f:'air',w:2,show:'gap',done:'The pressure switch had drifted. Set again.'},[T('Turn the big nut: switch off at','psi',[70,130],[104,107],'wrench'),T('Turn the small nut: switch on at','psi',[60,110],[91,94],'wrench'),Y('Let air out and watch it start','on at 93, off at 105 psi',4,'pressure')]),
 K('reliefLeak','relief','Relief valve blows','blows all the time',{f:'air',w:1,show:'spray',done:'The relief valve was leaking. New one in.'},[off('air'),H('Let the tank down',4,'air',{gauge:[104,0,'psi']}),N('relief'),H('Change the valve',4),back('air')]),
 K('compOil','coil','Compressor oil milky','milky, over the mark',{f:'air',w:1,show:'oil',done:'Compressor oil changed.'},[off('air'),H('Drain the old oil',4,'hands',{gauge:[80,0,'percent']}),T('Fill to the middle of the glass','percent',[0,100],[45,55],'pump',{only:1}),back('air')]),
 // ---- Transfer table.
 K('pinSwitch','pswitch','Lock pin switch loose','pin home, no contact',{f:'table',w:3,show:'gap',done:'The lock pin is home; its switch was loose.'},[H('Slide the switch back on its mark',2,'hands'),T('Set it to the pin','mm',[0,12],[2,4],'feeler'),Q('Tighten it',2,[12,16]),Y('Pull the pin and push it home','makes with the pin home',3,'meter')]),
 K('pinDirt','pin','Lock pin jammed','goes in halfway, grit in the bore',{f:'table',w:2,show:'dirt',done:'There was grit in the lock pin\'s bore. Cleaned and greased.'},[H('Pull the pin',3,'hammer'),H('Clean the bore',4,'brush'),H('Grease the pin',3,'grease'),Y('Push it home','slides home',2.4,'hands')]),
 K('stone','runway','Something on the runway','a bolt lies on the beam',{f:'table',w:2,show:'debris',done:'A bolt was lying on the table\'s runway. It is gone.'},[H('Pick it up',2,'hands'),H('Sweep the beams',4,'brush'),Y('Look along both beams','clear from end to end',2.4)]),
 K('twheelFlat','twheel','Table wheel seized','one does not turn, flat on one side',{f:'table',w:1,show:'flat',done:'A seized table wheel is changed.'},[H('Jack the table up a finger',4,'pump'),N('bearing'),H('Knock the old bearing out, the new one in',6,'hammer'),Q('Tighten the axle',2,[70,80]),H('Let the table down',3,'pump'),Y('Turn the wheel before it touches','turns freely',2.4,'hands')]),
 K('tchainSlack','tchain','Table chain slack','slack [32-45] mm',{f:'table',w:1.5,show:'slack',done:'The table\'s chain was slack. Tensioned.'},[H('Loosen the motor',3),T('Move it until the slack is right','mm',[0,50],[9,13],'ruler'),Q('Tighten the motor',4,[30,36]),Y('Push at the chain','right all the way round',2.4,'hands')]),
 // ---- Station.
 K('shoeWorn','shoe','Contact shoe worn','one shoe [1-2] mm, burnt',{f:'contact',w:2,show:'burn',done:'A contact shoe was burnt. New one in.'},[N('shoe'),H('Unscrew the old shoe',3),H('Clip the new one in',3,'hands'),T('Set its height','mm',[-10,10],[1,3],'ruler'),Q('Tighten it',2,[12,16]),Y('Measure to the cabinet','0.2 ohm',2,'meter')]),
 K('feedLoose','feed','Feed cable corroded','[3-9] ohm to the cabinet, green lug',{f:'contact',w:1.5,show:'cable',done:'The feed cable of the contacts was corroded. New lug on.'},[H('Cut the lug off, strip the cable',3,'hands'),H('Crimp the new lug on',3,'hands'),Q('Tighten it',1,[12,16]),Y('Measure to the cabinet','0.2 ohm',2,'meter')]),
 K('estopWorn','estopBox','E-stop contact worn','one contact opens late',{f:'estopChain',w:2,show:'gap',done:'The E-stop on the unload panel had a worn contact. New block on.'},[H('Open the box',2),N('contact'),H('Snap the old block off, the new one on',3,'hands'),H('Close the box',2),Y('Push it in and pull it out','both contacts open together',2.6,'meter')]),
 K('lampDead','lampBox','Lamp out','the green one stays dark',{f:null,w:2,show:'dark',done:'New lamp in the unload panel.'},[N('lamp'),H('Unscrew the lens, change the lamp',3,'hands'),Y('Look at all three','all three light',2)]),
 K('stickLoose','stick','Height stick has slipped','mark at [45-47] in',{f:null,w:1.5,show:'gap',done:'The height stick is back at 48 inches.'},[H('Loosen the clamp',2),T('Set the mark','in',[44,51],[47.9,48.1],'ruler',{dec:1}),Q('Tighten the clamp',1,[6,9]),Y('Measure it again','48.0 in',2,'ruler')]),
 K('gateLatch','gate','Gate does not latch','swings open again',{f:null,w:1.5,show:'gap',done:'The gate latches again.'},[H('Bend the latch back',3),H('Oil the hinge',2,'spray'),Y('Let it fall shut','latches by itself',2,'hands')]),
 K('deckScrew','planks','Loose screw in the deck','a screw stands up in the stripe',{f:null,w:1.5,show:'screw',done:'A screw in the deck is down again.'},[H('Turn it out, put a longer one in',3,'impact'),Y('Run a hand over it','flush',1.6,'hands')]),
 K('wasps','roof','Wasps under the roof','a wasp nest over the exit',{f:null,w:1.2,show:'nest',done:'The wasp nest under the station roof is gone.'},[H('Foam it from a distance',5,'spray'),H('Wait and knock it down',4,'hammer'),Y('Look again','nothing flies',2.4)]),
 // ---- Rail and supports.
 K('spliceTurn','splice','Splice bolt has turned','one paint mark is broken',{f:null,w:2,stop:true,show:'bolt',done:'A splice bolt in the rail had turned. The whole joint is tightened and marked again.'},[H('Undo the turned bolt and look at it',4,'impact'),Q('Tighten the joint crosswise',6,[190,210]),H('Paint new marks',3,'paint'),Y('Look at every mark','every paint mark in line',2.4)]),
 K('weldLine','weld','Rust line at a weld','a thin rust line along a weld',{f:null,w:1,stop:true,show:'crack',done:'A rust line at a weld: only the paint. Tested with dye, no crack, painted.'},[H('Grind the paint off',4,'impact'),H('Spray the red dye on and wait',6,'spray'),H('Wipe it and spray the white developer',4,'spray'),Y('Look for a red line','no red line, the weld is whole',3),H('Paint it',3,'paint')]),
 K('footNut','foot','Nut loose at a support','one nut turns by hand',{f:null,w:1.5,stop:true,show:'bolt',done:'A support\'s nut is tight again.'},[H('Clean the thread',3,'brush'),Q('Tighten the four nuts',4,[230,255]),H('Paint a line across each',3,'paint'),Y('Tap each nut','rings',2,'hammer')]),
 K('branch','under','Branch on the track','a branch hangs over the rail',{f:null,w:1.5,stop:true,show:'branch',done:'A branch was hanging over the rail. It is off.'},[H('Pull it off with the pole',4,'hands'),H('Saw it up and carry it away',4,'hands'),Y('Look along the rail','clear',2)]),
 K('phone','under','Something lost by a rider','a phone lies under the drop',{f:null,w:2,show:'debris',done:'A lost phone from under the track is with lost and found.'},[H('Pick it up',2,'hands'),Y('Look round for more','nothing else',2.4)]),
 // ---- Trains: wheels.
 K('wBearing','wheel','Wheel bearing worn','spins [2-3] s, grinds',{f:'slow',w:3,drag:1,show:'rust',done:'New bearing in a wheel of car {car}, it runs quiet.'},[H('Jack the car up a finger',3,'pump'),H('Take the wheel off',4,'impact'),N('wbear'),H('Press the old bearing out, the new one in',6,'hammer'),Q('Wheel back on',4,[56,64]),H('Paint a line across each bolt',2,'paint'),Y('Spin it','spins 12 s, quiet',2.4,'spin')]),
 K('wFlat','wheel','Flat spot on a wheel','spins [8-11] s, knocks once a turn',{f:'slow',w:2.5,drag:.7,show:'flat',done:'A wheel with a flat spot on car {car} is changed.'},[H('Jack the car up a finger',3,'pump'),N('wheel'),H('Take the wheel off',4,'impact'),H('Set the new one on',3,'hands'),Q('Tighten it crosswise',4,[56,64]),H('Paint a line across each bolt',2,'paint'),Y('Spin it','spins 13 s, quiet',2.4,'spin')]),
 K('wPeel','wheel','Tread coming off a wheel','the plastic tread lifts off its hub',{f:'slow',w:1.5,drag:1.3,stop:true,show:'worn',done:'A wheel on car {car} was losing its tread. New one on.'},[H('Jack the car up a finger',3,'pump'),N('wheel'),H('Take the wheel off',4,'impact'),H('Set the new one on',3,'hands'),Q('Tighten it crosswise',4,[56,64]),H('Paint a line across each bolt',2,'paint'),Y('Spin it','spins 13 s, quiet',2.4,'spin')]),
 K('wBolt','wheel','Wheel bolt has turned','spins [9-13] s, one bolt past its mark',{f:null,w:2,stop:true,show:'bolt',done:'New wheel bolts on car {car}, tightened and marked.'},[N('wbolt'),H('Take the old bolts out one by one',4,'impact'),Q('Tighten the new ones crosswise',4,[56,64]),H('Paint a line across each bolt',2,'paint'),Y('Look at the marks','every mark in line',2)]),
 K('wGuide','wheel','Guide wheel has play','guide wheel off the rail by [4-7] mm',{f:'slow',w:2,drag:.5,show:'gap',done:'The guide wheel of car {car} touches the rail again.'},[H('Loosen the eccentric',2.5),T('Turn it until the wheel just touches','mm',[-3,9],[.2,.8],'feeler',{dec:1}),Q('Tighten the eccentric',1,[90,102]),Y('Spin it','drags lightly, turns',2.4,'spin')]),
 K('wUp','wheel','Up-stop wheel seized','the wheel under the rail does not turn',{f:'slow',w:1.5,drag:1.1,show:'rust',done:'A seized up-stop wheel on car {car} is changed.'},[N('upstop'),H('Take the wheel off from below',4,'impact'),H('Set the new one on',3,'hands'),Q('Tighten it',4,[56,64]),Y('Spin it','spins freely',2.4,'spin')]),
 K('wSide','wheel','Guide wheel worn','guide wheel down by [5-8] mm',{f:'slow',w:1.2,drag:.6,show:'dirt',done:'New guide wheel on car {car}.'},[N('guideW'),H('Take the old one off',4,'impact'),H('Set the new one on',3,'hands'),T('Set the play','mm',[-3,9],[.2,.8],'feeler',{dec:1}),Q('Tighten it',1,[90,102]),Y('Spin it','drags lightly, turns',2.4,'spin')]),
 // ---- Trains: lap bars.
 K('bPawl','bar','Ratchet slips','slips off the third tooth',{f:null,seat:'leak',w:2.5,stop:true,show:'worn',done:'The lap bar in car {car} has a new pawl and holds at every tooth.'},[H('Take the side cover off',3),N('pawl'),H('Knock the pin out, change the pawl',5,'hammer'),H('Pin and clip back in',3,'hands'),H('Cover back on',2),Y('Push the bar down tooth by tooth and pull at each','every tooth holds',4,'bar')]),
 K('bSpring','bar','Weak pawl spring','clicks only at every other tooth',{f:null,seat:'leak',w:2,stop:true,show:'spring',done:'New pawl spring in car {car}.'},[H('Take the side cover off',3),N('pspring'),H('Hook the new spring in',3,'hands'),H('Cover back on',2),Y('Push the bar down tooth by tooth and pull at each','clicks at every tooth and holds',4,'bar')]),
 K('bStuck','bar','Release sticks','stays shut with the release drawn, the pin is dry',{f:null,seat:'stuck',w:3,show:'rust',done:'The release in car {car} was dry. Cleaned, oiled, it lets go.'},[H('Take the side cover off',3),H('Clean the pin',3,'brush'),H('Oil it and work it free',4,'spray'),H('Cover back on',2),Y('Draw the release','the bar comes up by itself',3,'bar')]),
 K('bSwitch','bar','Lap bar switch out of place','holds, but its lamp stays dark',{f:'prox',w:3,show:'gap',done:'Seat switch in car {car} adjusted.'},[H('Loosen the switch',2),T('Move it until the lamp comes on','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar down, bar up','lamp on at the first tooth',3,'bar')]),
 K('bSwitchDead','bar','Lap bar switch dead','holds, no lamp, no signal',{f:'prox',w:1.2,show:'dark',done:'New seat switch in car {car}.'},[N('barsw'),H('Unplug the old one, screw the new one in',4,'hands'),T('Set it','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar down, bar up','lamp on at the first tooth',3,'bar')]),
 K('bStrut','bar','Bar does not come up','lets go, then hangs halfway',{f:null,seat:'stuck',w:1.5,show:'gap',done:'New gas strut in car {car}, the bar comes up by itself.'},[N('strut'),H('Unclip the old strut',3,'hands'),H('Clip the new one in',3,'hands'),Y('Let the bar go','comes up by itself',2.6,'bar')]),
 K('bPad','bar','Pad torn','pad torn at the seam, foam shows',{f:null,w:1.5,show:'tear',done:'New pad on the lap bar in car {car}.'},[N('pad'),H('Unscrew the old pad',3),H('Screw the new one on',3),Y('Feel round its edge','no sharp edges',1.8,'hands')]),
 K('bPivot','bar','Bar has side play','moves [12-20] mm to the side',{f:null,w:1.5,stop:true,show:'bolt',done:'The pivot of the lap bar in car {car} is tight.'},[H('Take both covers off',3),Q('Tighten the pivot bolts',2,[44,52]),H('Covers back on',3),Y('Pull it to the side','no play',2.4,'bar')]),
 // ---- Trains: chassis.
 K('dogWorn','dog','Chain dog rounded','edge rounded by [3-5] mm',{f:null,w:1.5,stop:true,show:'worn',done:'New chain dog on the train.'},[N('dog'),H('Pull the pin, take the old dog off',4,'hammer'),H('New dog on, pin and cotter in',4,'hammer'),Y('Push it down and let go','springs back',2.4,'hands')]),
 K('antiSpring','anti','Anti-rollback dog hangs','one stays up',{f:null,w:1.5,stop:true,show:'spring',done:'The anti-rollback dogs drop by themselves again.'},[N('dspring'),H('Unhook the old spring',2.5),H('Hook the new one in',3),H('Grease the pivot',2,'grease'),Y('Lift it and let go','drops with a clack',2.4,'hands')]),
 K('finBent','fin','Brake fin bent','out by [5-9] mm',{f:null,w:1.5,stop:true,show:'bent',done:'A bent brake fin is changed.'},[N('fin'),H('Unbolt the bent fin',4,'impact'),H('Hang the new one in',3,'hands'),T('Line it up','mm',[-9,9],[-.8,.8],'ruler',{dec:1}),Q('Tighten it',4,[36,44]),Y('Hold the straight edge to it','within 1 mm',2,'ruler')]),
 K('cableFray','hitch','Safety cable frayed','[4-9] broken strands',{f:null,w:1.5,stop:true,show:'cable',done:'New safety cable between two cars.'},[N('cableS'),H('Unclip the old cable',3,'hands'),H('Clip the new one in, both ends',4,'hands'),H('Wire the clips shut',3,'hands'),Y('Pull at it','holds',2,'hands')]),
 K('noseLoose','nose','Nose shell loose','two screws gone, the shell rattles',{f:null,w:1.5,show:'bolt',done:'The nose shell is tight.'},[H('Push the shell home',2,'hands'),Q('Tighten its screws',4,[9,12]),Y('Knock on it','no rattle',1.6,'hands')]),
 K('flagBent','flag','Switch flag bent','[33-41] mm below the car',{f:null,w:1.5,show:'bent',done:'The train\'s switch flag was bent. New one on and set.'},[N('flag'),H('Unbolt the bent plate',3),H('Set the new one',3,'hands'),T('Set its height','mm',[15,45],[24,26],'ruler'),Q('Tighten it',2,[24,30]),Y('Measure it again','25 mm',2,'ruler')]),
 K('axleLine','axle','Rust line at an axle mount','a thin rust line at the mount',{f:null,w:.8,stop:true,show:'crack',done:'Rust line at an axle mount: tested with dye, only the paint, no crack.'},[H('Grind the paint off',4,'impact'),H('Spray the red dye on and wait',6,'spray'),H('Wipe it and spray the white developer',4,'spray'),Y('Look for a red line','no red line, the mount is whole',3),H('Paint it',3,'paint')]),
 K('shellCrack','paint','Cracked seat shell','a crack with a sharp edge',{f:null,w:1.2,show:'crack',done:'The crack in a seat shell is drilled, filled and smooth.'},[H('Drill the end of the crack',3,'impact'),H('Fill it',4,'hands'),H('Sand it smooth',4,'brush'),Y('Run a hand over it','smooth',1.8,'hands')])
]
export const kindById=Object.fromEntries(kinds.map(k=>[k.id,k]))
// Which lines of the sheet can hide the cause of a fault.
export function suspects(fault,part=null,train=null){
 const out=[];for(const k of kinds)if(k.f===fault)for(const p of points)if(!out.includes(p)&&(train==null||p.train===train)&&(p.train==null||train!=null||fault==='slow')&&p.items.some(i=>i.type===k.on&&(!i.part||!part||i.part===part))&&(!k.on2||k.on2===p.id))out.push(p)
 return out
}
