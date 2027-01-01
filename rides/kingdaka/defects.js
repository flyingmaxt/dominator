// What maintenance looks at on Kingda Ka, what can be wrong with it and how it
// is put right by hand. Data and geometry only, DOM-free; the work itself is
// upkeep.js.
//
// A point is one line of the morning sheet: a place with several items to look
// at or measure, each with its limit. A kind is one thing that can be wrong with
// an item: what the check shows then, which fault it ends in if nobody does
// anything about it, and the steps of the repair. Most kinds are those of any
// coaster (engine/issues.js); what only a hydraulic launch has is here: oil,
// nitrogen and motors in the winch's hall, the cable and its pulley, the catch
// car, the brakes that fold down in the launch track, two track switches, and
// lap bars that hold by oil.
//
// Limits, torques, part names and which of these the real ride has ever had are
// estimates (REALISM.md). That a launch of this kind lives from oil pressure,
// nitrogen and a cable that wears is how such launches work.
import {CARS,SEATS,SEATCOUNT,P,RAIL,LANE,frame,ground,sensors,tyreSets,storage,launch,launchFins,finSet,sAt,docks,wrap,carOffset,rowIn,carOf} from './track.js'
import {station} from './layout.js'
import {corner,hill,back2} from './towerplan.js'
import {deepIn} from './fences.js'
import {aisle,aisleY,brakeWalk,bay,shop,room,here,hall,hoist,crest,cabinetSpot,lookSpot} from './outside.js'
import {I,K,point,H,T,Q,X,Y,partStep,storesOf,suspectsOf,off,back} from '../../engine/repair.js'
import {commonIssues,stock} from '../../engine/issues.js'

const {hypot,min,max,abs,floor,atan2,PI}=Math,V=(x,y,z)=>({x,y,z}),clamp=(x,a,b)=>max(a,min(b,x))
// ---- Items. A place on the track: h over the rails' middle, lat to a rider's
// right, d ahead; on the station's tracks the side they are on.
export const onTrack=(s,h=0,lat=0,d=0,side=1)=>{const {p,t,u}=frame(wrap(s+d),side),n=hypot(t[0],t[2])||1;return V(p[0]+u[0]*h-t[2]/n*lat,p[1]+u[1]*h,p[2]+u[2]*h+t[0]/n*lat)}
const on=(s,h,lat,d=0,side=1)=>({at:onTrack(s,h,lat,d,side),s:wrap(s+d),lat})
const sw=(ids,lat=.43,type='sensor')=>sensors.filter(q=>ids.includes(q.id)).map(q=>I('sw:'+q.id,'Switch '+q.id,type,'feeler','A and B: gap [5-8] mm, plugs dry and tight','4 to 10 mm, bracket and plug tight',{part:q.id,...on(q.s,-.08,lat,0,q.side??1),side:q.side,t:.8}))
const ti=(ids,lat=.2)=>tyreSets.filter(q=>ids.includes(q.id)).map(q=>I('ti:'+q.id,'Drive tires '+q.id,'tire','pressure','[88-96] psi, tread [7-9] mm','85 to 100 psi, tread at least 3 mm',{part:q.id,...on(q.s,-.14,lat,0,q.side??1),side:q.side,t:.9}))
// In the electrical room, which stands turned half round: a part behind a
// cabinet's door by its place on the plan of outside.js, and one on the
// compressor (engine/powerroom.js).
const cab=(x,y,out=.09)=>V(here.x-x,here.y+y,here.z-3.49-out),pump=(x,y,z)=>V(here.x-2.3-x,room.floor+y,here.z-5.45-z)
const cabinetOf={plc:'plc',liftCab:'lift',tireCab:'tires',swCab:'switches',mainCab:'main'}
// The cabinet whose door has to stand open for an item, or null.
export const doorOf=(p,item)=>cabinetOf[p.id]??(item?.id==='thermal'?'air':null)
// ---- Hardware that only maintenance has to do with (hardware.js draws it).
const F=hall.y,bed=x=>frame(sAt(x)).p[1]-.545
export const spots={
 // The switches' lock pins, in a housing on the cross beam between the arms.
 pins:{front:{x:19.4,y:bed(19.4)+.1,z:0},rear:{x:-20.3,y:bed(-20.3)+.1,z:0}},
 rams:{front:{x:20.45,y:RAIL-.55,z:-.6},rear:{x:-21.5,y:RAIL-.3,z:-.6}},
 // The transfer track's pin at its end toward the launch.
 tpin:{x:37.5,y:1.06,z:.82},
 cooler:[295.34,296.04,-7.5,-5.7],pumps:[295.34,296.1,-4.95,-3.2],
 tension:{x:248.1,y:frame(sAt(248.1)).p[1]-.42,z:-.24},
 wind:{x:crest.x0+.12,y:crest.y+2.25,z:crest.z0+.35},beacon:{x:crest.x1-.1,y:crest.y+1.55,z:crest.z1-.25},
 sheave:{x:hoist.x,y:crest.y+2.92,z:hoist.z}
}
// The columns next to where one works on the ground: the tower's corner by the
// hoist, and two low ones of the brake run.
const Cx=corner.C(0),low=x=>{const {p}=frame(back2(x));return {x,z:p[2],top:p[1]-1.07}},runs=[hill[2][0],hill[1][0]].map(low)
// n: toward where one stands at it.
export const legs={T:{x:Cx[0],z:Cx[2],top:10.9,r:.62,n:[-1,0]},B:{...runs[0],r:.22,n:[.62,.784]}}
// Over the ground: the lowest bolted joint, a weld under it.
export const spliceY=2.1,weldY=1.45
const onLeg=(q,out,h)=>V(q.x+q.n[0]*out,ground(q.x,q.z)+h,q.z+q.n[1]*out)
const rails=(id,q)=>[I('splice'+id,'Splice bolts','splice','light','every paint mark in line','every paint mark in line',{at:onLeg(q,q.r+.1,spliceY),t:2.2}),I('weld'+id,'Welds','weld','light','paint whole at every weld','no rust lines, no cracks',{at:onLeg(q,q.r+.01,weldY),t:2.2}),
 I('foot'+id,'Column feet','foot','light','nuts tight, no cracks in the grout','nuts tight, grout whole',{at:onLeg(q,q.r*1.38,.62),t:1.8}),I('under'+id,'Under the track','under','light','nothing lies there','nothing on the ground or in the rail',{at:V(q.x-1.5,ground(q.x-1.5,q.z+1.3),q.z+1.3),t:1.8})]

const face=(q,to)=>({...q,heading:atan2(to.x-q.x,to.z-q.z)||0})
// On the walkway beside the launch track, and on the one along the brakes.
const walkL=x=>{const q=clamp(x,aisle.x0+.1,aisle.x1-.5);return V(q,aisleY(q),-.95)}
const walkB=s=>{const l=brakeWalk.line,i=clamp(Math.round((s-brakeWalk.from)/.5),1,l.length-2);return V(l[i].x,l[i].y,l[i].z)}
export const zones={
 station:{name:'Station',stand:{x:-4.6,y:P,z:2.3,heading:PI}},booth:{name:'Booth',stand:{x:12.4,y:station.booth.floor,z:-.9,heading:PI/2}},room:{name:'Electrical room',stand:{...cabinetSpot('plc'),heading:0}},
 front:{name:'Front track switch',stand:{x:18.2,y:ground(18.2,0),z:0,heading:PI/2}},rear:{name:'Rear track switch',stand:{x:-18.6,y:ground(-18.6,0),z:0,heading:-PI/2}},
 transfer:{name:'Transfer track',stand:{x:30.3,y:ground(30.3,1.9),z:1.9,heading:PI}},
 launch:{name:'Catch car',stand:{...walkL(45.9),heading:PI/2}},fins:{name:'Launch track brakes',stand:{...walkL(60),heading:PI/2}},pulley:{name:'Far end of the launch track',stand:{...walkL(247.4),heading:PI/2}},
 hall:{name:'Winch hall',stand:{x:297.2,y:F,z:2.6,heading:PI*.8}},
 brakes:{name:'Brake run',stand:{...walkB(884),heading:0}},turn:{name:'Turn to the station',stand:{...walkB(928),heading:0}},
 tower:{name:'Foot of the tower',stand:{x:hoist.x,y:ground(hoist.x,-13.6),z:-13.6,heading:PI}},top:{name:'Top of the tower',stand:{x:(crest.x0+crest.x1)/2,y:crest.y,z:-15.4,heading:-PI/2}},
 ground:{name:'Under the brake run',stand:face((q=>V(q.x+1.6,ground(q.x+1.6,q.z+2),q.z+2))(legs.B),V(legs.B.x,1,legs.B.z))},
 bay:{name:'Storage tracks',stand:{x:bay.x1-1.2,y:bay.y,z:bay.z,heading:-PI/2}},stores:{name:'Workshop',stand:{...shop.stores,heading:PI}}
}
// Out where trains run: only behind one's own lock.
export const restricted=new Set(['front','rear','transfer','launch','fins','pulley','brakes','turn','top'])

const fixed=[
 // ---- Around the station.
 point('front','front','Front track switch',[
  I('pin','Lock pin','pin','hands','slides home, greased','slides home without a hitch',{end:'front',at:spots.pins.front}),I('pswitch','Lock pin switch','pswitch','meter','makes with the pin home','makes with the pin home, screws tight',{end:'front',at:{...spots.pins.front,z:.2}}),
  I('runway','Ways of the rollers','runway','light','clear from end to end','nothing on the ways',{end:'front',at:V(19.4,bed(19.4)+.04,.95)}),I('ram','Push cylinder','ram','light','rod dry and bright','no oil on the rod, eye bolt tight',{end:'front',at:spots.rams.front}),...ti(['FS1'])]),
 point('rear','rear','Rear track switch',[
  I('pin','Lock pin','rpin','hands','slides home, greased','slides home without a hitch',{end:'rear',at:spots.pins.rear}),I('pswitch','Lock pin switch','rpswitch','meter','makes with the pin home','makes with the pin home, screws tight',{end:'rear',at:{...spots.pins.rear,z:.2}}),
  I('runway','Ways of the rollers','rrunway','light','clear from end to end','nothing on the ways',{end:'rear',at:V(-20.3,bed(-20.3)+.04,.95)}),I('ram','Push cylinder','rram','light','rod dry and bright','no oil on the rod, eye bolt tight',{end:'rear',at:spots.rams.rear}),...ti(['RS2','RS1']),...sw(['PX4'])]),
 point('table','transfer','Transfer track',[
  I('pin','Lock pins','tpin','hands','slide home, greased','slide home without a hitch',{at:spots.tpin,still:true}),I('pswitch','Lock pin switch','tpswitch','meter','makes with the pin home','makes with the pin home, screws tight',{at:{...spots.tpin,x:37.2},still:true}),
  I('runway','Crossway beams','trunway','light','clear from end to end','nothing on the beams',{at:V(32.2,.94,1.5),still:true}),I('twheel','Wheels under the piece','twheel','light','round, all of them turn','no flats, no wobble',{at:V(32.2,.9,.86)}),I('rack','Rack and pinion','track_','light','teeth clean, greased','no stones, no broken teeth',{at:V(26.62,.9,.6)}),
  ...ti(['TR1','TR2','TR3'],.45),...sw(['PX13','PX14'])]),
 point('trackR','station','Right station track',[...ti(['R1-1','R1-2','R1-3','R2-1','R2-2','R2-3'],-.2),...sw(['PX-R1A','PX-R1B','PX-R2A','PX-R2B'],-.43)]),
 point('trackL','station','Left station track',[...ti(['L1-1','L1-2','L1-3','L2-1','L2-2','L2-3'],.2),...sw(['PX-L1A','PX-L1B','PX-L2A','PX-L2B'])]),
 point('gates','station','Entrance gates',docks.map(d=>I('gate'+d.id,'Nine gates, '+d.name.toLowerCase(),'gate','hands','swing free, shut, switches make','shut by themselves, switches make',{part:d.id,dock:d.i,at:V(d.x+.5,P+.9,d.side*station.gate),t:1.6}))),
 point('platform','station','Platform',[
  ...[0,2].map(i=>{const q=station.panels[docks[i].id];return I('estopBox'+docks[i].id,'E-stop, '+docks[i].name.toLowerCase(),'estopBox','meter','both contacts open together','both contacts open together',{dock:i,at:V(q.at.x,P+1.12,q.at.z)})}),
  ...[1,3].map(i=>{const q=station.panels[docks[i].id];return I('lampBox'+docks[i].id,'Lamps, '+docks[i].name.toLowerCase(),'lampBox','light','all of them light','all of them light',{dock:i,at:V(q.at.x,P+1.12,q.at.z)})}),
  I('planks','Deck and edges','planks','light','no loose screws','no edge to trip on',{at:V(-7.2,P,3.9)}),I('roof','Under the roof','roof','light','lamps on, nothing nesting','no nests, all lamps lit',{at:V(-9.84,P+3.2,3.23)})]),
 // ---- The launch.
 point('catch','launch','Catch car',[
  I('pocket','Head with its pocket','pocket','caliper','edge [18-20] mm thick, no cracks','at least 15 mm, no cracks',{...on(launch.home,-.1,-.16,.25),t:1.8}),I('skates','Skates in their groove','skates','caliper','pads [9-12] mm, greased','at least 5 mm, greased',on(launch.home,-.56,-.42,1.1)),
  I('socket','Cable sockets','socket','light','paint lines whole, no broken wires','nothing slipped, no broken wires',{...on(launch.home,-.68,-.12,2.2),t:1.8}),I('buffer','Buffers','buffer','light','springs whole, rubber on','rubber on, no oil',on(launch.home,-.3,-.3,2.9)),...sw(['PX16'],-.43,'csw')]),
 point('line','launch','Launch position: tires and switches',[...ti(['LA1','LA2'],-.3),...sw(['PX15'],-.43)]),
 ...[0,1].map(k=>point('fins'+k,'fins','Launch track brakes '+(k?'12 to 22':'1 to 11'),[
  ...Array.from({length:finSet.n/2},(_,i)=>{const n=k*finSet.n/2+i,s=launchFins.from+(n+.5)*finSet.l;return I('fs'+n,'Brake pair group '+(n+1),'finset','hands','stands straight, snaps down and up','within 3 mm, down in .8 s, no hiss',{part:'F'+(n+1),n,...on(s,-.04,-.27),t:.6})}),
  ...sw(k?['PX18','PX19']:['PX17'],-.43,'ssw')])),
 point('pulley','pulley','End pulley and cable tension',[
  I('pbear','Pulley bearings','pbear','thermo','warm by [4-9] degrees F over the steel','under 25 degrees F over the steel',on(sAt(248.8),-.48,-.2)),I('groove','Pulley grooves','groove','caliper','[13-15] mm deep, clean','at least 10 mm, clean',on(sAt(248.8),-.24,-.04)),
  I('ten','Tension of the cable','ten','ruler','tension cylinder out [140-190] mm','100 to 230 mm',{at:spots.tension}),I('tsw','Tension switch','tsw','meter','opens at both ends of the travel','opens at both ends',{at:{...spots.tension,x:247.7}})]),
 point('winch','hall','Winch: drum, motors and cable',[
  I('tbear','Drum bearings','tbear','thermo','warm by [4-9] degrees F over the steel','under 25 degrees F over the steel',{at:V(303,F+2.35,.78)}),I('motorA','Motors 1 to 16','hmotor','thermo','all within [3-6] degrees F','none 20 degrees F over the others, dry',{at:V(302.1,F+1.72,1.05),t:2}),I('motorB','Motors 17 to 32','hmotor','thermo','all within [3-6] degrees F','none 20 degrees F over the others, dry',{at:V(302.1,F+1.72,-3.45),back:true,t:2}),
  I('strand','Cable on the drum','strand','light','no broken wires, greased','no more than three broken wires in a turn',{at:V(302.05,F+2.5,-.9),t:2}),I('wedge','Cable clamps in the drum','wedge','light','marks in line','nothing slipped',{at:V(302.3,F+1.9,.12)})]),
 point('oil','hall','Oil: tanks, pumps and cooler',[
  I('level','Oil level','olevel','light','glass [70-85] percent full, clear','60 to 90 percent, clear',{at:V(298.18,F+1.2,-6.9)}),I('otemp','Oil temperature','otemp','thermo','[104-122] degrees F','under 140 degrees F',{at:V(298.18,F+1.35,-5.3)}),I('ofilter','Oil filter','ofilter','pressure','[6-12] psi across it','under 25 psi across it',{at:V(298.1,F+1.5,-4.1)}),
  I('fan','Oil cooler and its fan','fan','light','fins clear, fan turns freely','clear, turns freely',{at:V(spots.cooler[1],F+1.15,-6.6)}),I('coupling','Pump coupling','coupling','light','insert even, play [0.6-1.2:1] mm','play under 2 mm',{at:V(296.05,F+.72,-4.1)}),I('terminals','Pump motor terminals','terminals','meter','three windings, [1.12-1.16:2] ohm each','equal within 5 percent',{at:V(296.02,F+.95,-4.65)})]),
 point('acc','hall','Accumulators: nitrogen',Array.from({length:8},(_,i)=>I('acc'+i,'Accumulator '+(i+1),'accu','pressure','nitrogen [2560-2640] psi','2500 to 2700 psi, nothing oily at the valve',{n:i,at:V(hall.x1-1.1-.34,F+1.35,hall.z0+1.15+i*.92),t:.9}))),
 // ---- The way home.
 point('brake','brakes','Brake run: fins, tires and switches',[
  ...[876,882,888].map((s,i)=>I('mfin'+i,'Brake fins '+(i+1),'mfin','feeler','straight, bolts on their marks','within 3 mm, no loose bolts',{...on(s,.03,-.27),t:1.3})),...ti(['BR1','BR2','BR3','BR4'],-.2),...sw(['PX2','PX3'],-.43)]),
 point('walk','brakes','Walkway along the brakes',[
  I('treads','Gratings','treads','hands','every clip tight','nothing moves underfoot',{at:walkB(886),s:886}),I('handrail','Handrail','handrail','hands','posts tight','no play at the posts',{at:{...onTrack(890,-.05,-2.05)},s:890})]),
 point('turn','turn','Turn: drive tires',ti(['TN1','TN2','TN3','TN4','TN5'],-.2)),
 point('top','top','Top of the tower',[
  I('wind','Wind gauge','wind','hands','cups turn freely, plug dry','turns freely, plug dry',{at:spots.wind}),I('beacon','Warning light for aircraft','beacon','light','flashes','flashes',{at:spots.beacon}),I('sheave','Hoist pulley and rope','sheave','light','rope greased, no broken wires','no broken wires, runs in its groove',{at:spots.sheave}),
  I('csplice','Splice bolts at the top','csplice','light','every paint mark in line','every paint mark in line',{...on(452.4,-.5,.3),t:2}),...sw(['PX20'],.43)]),
 // ---- The electrical room.
 point('comp','room','Air compressor',[
  I('belt','Drive belt','belt','ruler','gives [9-13] mm','8 to 15 mm at a thumb\'s push',{at:pump(-.02,.78,-.18)}),I('drain','Tank drain','drain','hands','a spoon of water','no water left in the tank',{at:pump(0,.11,-.24)}),I('intake','Intake filter','intake','light','clean','light shines through',{at:pump(.04,1.09,-.04)}),
  I('thermal','Motor thermal relay','thermal','meter','set at [18-19] A, not tripped','18 to 20 A',{at:cab(1.214,1.24)}),I('pset','Pressure switch','pset','pressure','on at [91-94] psi, off at [104-106]','on at 90 to 95, off at 102 to 108 psi',{at:pump(.6,.73,-.05)}),I('relief','Relief valve','relief','hands','tight, lifts by hand','tight, lifts by hand',{at:pump(-.58,.68,-.02)}),I('coil','Compressor oil','coil','light','glass half full, clear','between the marks, clear',{at:pump(.24,.7,-.1)})]),
 point('plc','room','Ride control cabinet',[
  I('fuse24','24 V fuses','fuse24','meter','all eight pass','every fuse under 1 ohm',{at:cab(4.55,1.76)}),I('net24','Network plugs','netplug','hands','every plug clicks','no plug moves',{at:cab(5.09,1.53)}),I('cards','Input cards','cards','light','no red lamp on a card','no fault lamps',{at:cab(4.83,1.54,.14)}),
  I('eterm','E-stop terminals','eterm','hands','every screw tight','no wire moves',{at:cab(4.6,1.01)}),I('pfan','Cabinet fan and filter','pfan','light','filter clean, fan turns','clean, turns freely',{at:cab(4.214,1.79,.54)}),I('batt','Backup battery','batt','meter','[3.55-3.65:2] V','at least 3.4 V',{at:cab(4.59,1.55,.14)})]),
 point('liftCab','room','Winch pump starter',[
  I('lfuse','Line fuses','lfuse','meter','all three pass','every fuse under 1 ohm',{at:cab(4.106,1.66)}),I('lcont','Main contactor','lcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(4.106,1.36,.12)}),I('lterm','Power terminals','lterm','torque','[33-37] in-lb','at least 30 in-lb',{at:cab(4.1,.62)}),I('lfan','Starter cooling fan','lfan','light','clean, turns freely','clean, turns freely',{at:cab(3.649,.93,.31)})]),
 point('tireCab','room','Tire drives cabinet',[
  I('brk','Motor breakers','brk','light','all of them on','none tripped',{at:cab(2.72,1.67)}),I('tcont','Tire contactors','tcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(3.02,1.66)})]),
 point('swCab','room','Switch and transfer cabinet',[
  I('sbrk','Motor breakers','sbrk','light','all of them on','none tripped',{at:cab(1.78,1.67)}),I('scont','Pump contactors','scont','light','silver bright, moves freely','no burns, moves freely',{at:cab(2.08,1.66)})]),
 point('mainCab','room','Main disconnect',[
  I('surge','Surge protector','surge','light','three green flags','three green flags',{at:cab(6.246,.74)}),I('joint','Cable lugs','joint','thermo','[3-8] degrees F over the bus bar','under 20 degrees F over the bus bar',{at:cab(6.266,1.02)})]),
 // ---- Steel.
 point('steel','tower','Tower column at the hoist',rails('T',legs.T)),
 point('steelB','ground','Brake run columns from the ground',rails('B',legs.B))
]
export const seatName=k=>'row '+(floor(k/SEATS)+1)+' seat '+(k%SEATS+1)
const perCar=(what,make)=>Array.from({length:CARS},(_,k)=>({...make(k),id:what+':'+k,car:k}))
const trainPoints=n=>[
 point('t'+n+'w','bay','Train '+(n+1)+': wheels',perCar('w',k=>I('','Car '+(k+1),'wheel','spin','spins [9-14] s, quiet','at least 6 s, no noise, bolts on their marks',{t:1.1})),{train:n}),
 point('t'+n+'b','bay','Train '+(n+1)+': lap bars and belts',Array.from({length:SEATCOUNT},(_,k)=>I('b:'+k,'Row '+(floor(k/SEATS)+1)+' seat '+(k%SEATS+1),'restraint','bar','holds at every height, belt clicks','holds at every height, belt and vest whole',{car:k,t:.72})),{train:n}),
 point('t'+n+'g','bay','Train '+(n+1)+': launch hook and car bodies',[
  I('hook','Hook for the catch car','hook','caliper','edge sharp, springs back','no rounded edge, springs back',{eye:.6,car:2}),I('slot','Brake magnets under the cars','slot','light','clean, bolts on their marks','no chips, no loose bolts',{eye:.6,car:1}),
  I('hitch','Couplings and safety cables','hitch','light','pins locked, cables whole','no play, no broken strands',{eye:.7,car:3}),I('nose','Nose shell','nose','hands','every screw tight','nothing loose',{car:0}),I('flag','Switch flag','flag','ruler','[24-26] mm under the car','23 to 27 mm',{eye:.6,car:4}),
  I('axle','Wheel carriers','axle','light','paint whole','no rust line, no crack',{eye:.7,car:2,t:2}),I('paint','Car shells and lettering','paint','light','clean, no sharp edges','no sharp edges',{car:1})],{train:n})
]
export const points=[...fixed,...[0,1,2,3].flatMap(trainPoints)]
export const pointById=Object.fromEntries(points.map(p=>[p.id,p]))

// ---- Where an item is now: a train's goes with it. From its car's middle at
// the rails: ahead, up, and out toward whoever looks.
export const onCar={wheel:[-.79,.1,.56],hook:[.2,-.12,.16],slot:[.1,-.02,.3],hitch:[-1.1,.12,.16],nose:[1.9,.42,.3],flag:[-.3,-.05,.34],axle:[-.72,.02,.5],paint:[.2,.5,.62]}
export const wheelSpot={wUp:[-.79,-.2,.52],wGuide:[-.95,0,.64],wSide:[-.6,0,.64],wBolt:[-.79,.1,.6]}
// The lap bar's handle over the seat's front edge, its hinge beside the seat.
export const lap={d:.3,y:.94},hinge={d:-.1,y:1.2}
// A car's middle at the rails, wherever its train stands.
export function carPlace(s,t,c){
 if(t.phase==='storage'||t.phase==='shunt'){const z=t.off??storage.z[t.lane],x=frame(t.s).p[0]+carOffset(c);return {x,y:1.43,z,lane:t.phase==='storage'?t.lane:-1,dir:1}}
 const q=frame(wrap(t.s+carOffset(c)),t.side);return {x:q.p[0],y:q.p[1],z:q.p[2],lane:-1,dir:q.t[0]<0?-1:1}
}
const inShed=(s,n)=>s.trains[n].phase==='storage'
// Toward whoever looks at it: from the platform between the storage tracks, in
// the station from the middle platform.
const sideOf=(s,t,c)=>c.lane>=0?c.lane===0?-1:1:-t.side
export function placeOf(s,p,item,kind=null){
 if(p.train==null)return p.zone==='transfer'&&s.table.z&&!item.still?{...item.at,z:item.at.z+s.table.z}:item.at
 const t=s.trains[p.train]
 if(item.type==='restraint'){const r=floor(item.car/SEATS),i=item.car%SEATS,c=carPlace(s,t,carOf(r)),q=kind==='lbPivot'||kind==='lbOil'?hinge:lap;return V(c.x+rowIn(r%2)+q.d,c.y+q.y,c.z+(i?.38:-.38))}
 const c=carPlace(s,t,item.car),[x,y,z]=(item.type==='wheel'&&kind?wheelSpot[kind]??onCar.wheel:onCar[item.type])??[0,.3,.5]
 return V(c.x+x,c.y+y,c.z+sideOf(s,t,c)*z)
}
// How high the eyes are over the floor for it: on a step for what is high, down
// on a knee for what is low.
export const reachH=2.12
export const eyesFor=(item,place,floor)=>{const h=place.y-floor;return item.eye?item.eye:h>reachH?h-(item.up??.36):max(.62,min(1.66,h+(item.type==='restraint'?.3:.34)))}
// The floor where somebody stands to work on it.
export function standAt(s,p,item){
 const q=placeOf(s,p,item),z=p.zone
 if(p.train!=null){
  const t=s.trains[p.train]
  if(inShed(s,p.train)){const k=t.lane===0?1:-1;return face(V(clamp(q.x,bay.x0+.3,bay.x1-.3),bay.y,bay.z+k*.5),{x:q.x,z:q.z})}
  return face(V(q.x,P,t.side*4.32),q)
 }
 if(z==='front')return face((([x,w])=>V(x,ground(x,w),w))(item.part==='FS1'?[17.5,.75]:[18.45,item.id==='runway'?.35:item.id==='ram'?-.25:0]),q)
 if(z==='rear')return face((([x,w])=>V(x,ground(x,w),w))(['RS1','PX4'].includes(item.part)?[Math.min(q.x,-24.3),1.5]:[-19.1,item.id==='ram'?-.3:.05]),q)
 // Beside the posts that carry the piece.
 if(z==='transfer'){const u=clamp(q.x,23.4,36.8),x=u>25.9&&u<27.1?27.3:u>31.7&&u<32.9?33.05:u;return face(V(x,ground(x,1.95),1.95),q)}
 if(z==='launch'){if(item.part?.startsWith('LA'))return face(V(q.x,ground(q.x,-1.25),-1.25),q);return face(walkL(q.x+.15),q)}
 if(z==='fins'||z==='pulley')return face(walkL(q.x-.1),q)
 if(z==='brakes'||z==='turn')return face(walkB(item.s??884),q)
 if(z==='top'){
  const x=clamp(item.id==='sheave'?crest.x1-.3:q.x+.9,crest.x0+.28,crest.x1-.28);return face(V(x,crest.y,clamp(item.id==='sheave'?hoist.z-.5:q.z,crest.z0+.3,crest.z1-.3)),q)
 }
 if(z==='hall'){
  if(p.id==='acc')return face(V(305.75,F,q.z),q)
  if(p.id==='oil')return face(V(297.1,F,q.z),q)
  return face(item.back?V(q.x,F,-4.62):item.id==='strand'||item.id==='wedge'?V(300.55,F,q.z):V(q.x,F,2.25),q)
 }
 if(p.id==='trackR'||p.id==='trackL')return face(V(clamp(q.x,-13.4,13),P,(p.id==='trackR'?1:-1)*4.34),q)
 if(p.id==='gates')return face(V(q.x,P,docks[item.dock].side*6.8),q)
 if(p.id==='platform'){if(item.dock!=null){const d=docks[item.dock],b=station.panels[d.id];return face(V(b.at.x-.2,P,d.side*3.78),q)}return face(item.id==='roof'?V(q.x+.9,P,2.7):V(q.x,P,3.5),q)}
 if(z==='room'){const c=doorOf(p,item);return c?{...lookSpot(c),heading:0}:{x:clamp(q.x,room.x0+.35,room.x1-.45),y:room.floor,z:here.z-4.75,heading:0}}
 if(z==='tower'||z==='ground'){
  // Beside it where nothing stands, nearest to where one comes from.
  const c=zones[z].stand,a=atan2(c.z-q.z,c.x-q.x)
  for(const r of [1.05,1.4])for(const b of [0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,3.1]){const x=q.x+Math.cos(a+b)*r,w=q.z+Math.sin(a+b)*r;if(deepIn(x,w,.24)<=0)return face({x,y:ground(x,w),z:w},q)}
 }
 return {...zones[z].stand}
}

// ---- Spare parts, by their bin in the workshop.
export const parts={
 ...stock,
 nvalve:'Gas valve, accumulator',bladder:'Piston seal set, accumulator',n2:'Nitrogen bottle with hose',hseal:'Shaft seal, hydraulic motor',hmotor:'Hydraulic motor, winch',ofilter:'Oil filter element',oil:'Hydraulic oil, 20 liter can',
 clampR:'Cable clamp, drum',ropeg:'Cable grease, cartridge',skate:'Skate pad, catch car',rubber:'Buffer rubber',hookp:'Launch hook with pin',hookS:'Hook spring',
 finC:'Air cylinder, launch brake',finP:'Brake plate, launch track',lcyl:'Lap bar cylinder',lhose:'Oil hose, lap bar',lsens:'Lap bar switch',buckle:'Belt buckle',beltw:'Seat belt with fittings',vest:'Shoulder strap with pad',beacon:'Beacon lamp',ramS:'Seal set, switch cylinder'
}
export const {partIds,binOf}=storesOf(parts)
const N=partStep(parts)

// ---- What can be wrong. What any coaster has, under this ride's faults. The
// brakes here are fins, not calipers; a lift and its chain there is none.
const common=commonIssues({psi:104,parts,as:{drive:'accumulator',driveTemp:'oilTemp',driveComm:'speed',table:'transfer',tire:'tyre',contact:'block',chain:'cable'},estopWires:['Launch panel','Right station 1','Right station 2','Left station 1','Left station 2'],networks:['Winch valves','Tire drives','Switch drives','Remote I/O'],
 own:{pfanFilter:{f:'speed'},topDry:{f:'winch',name:'Drum bearing dry',done:'The drum bearing was dry. Greased, it is cooling down.'},topBear:{f:'winch',name:'Drum bearing worn',done:'The worn drum bearing is changed.'},lfanDirt:{f:'accumulator',name:'Starter fan full of dust',done:'The pump starter\'s fan was full of dust. Blown out.'},flagBent:{bad:'[33-41] mm under the car'}}})
const take=(g,...ids)=>common[g].filter(k=>ids.includes(k.id))
// The same kinds again for another switch or pin, which ends in another fault.
const again=(l,tail,f,types,o={})=>l.map(k=>({...k,id:k.id+tail,f,on:types[k.on]??k.on,...o[k.id]}))
const swTest=Y('Hold a steel plate in front of it','A and B switch together')
const inCar=' in {car}'
// Tried with the drive on again: the lock is off by then.
const live=q=>({...q,live:true})
const noAir=H('Shut this group\'s air and let it out',3,'air',{gauge:[104,0,'psi']})
// A switch's push cylinder; the same at both ends of the station.
const ram=(tail,type,f,name)=>[
 K('ramOil'+tail,type,'Push cylinder leaks','oil on the rod, it moves in jerks',{f,w:1.6,show:'oil',done:'The '+name+' switch\'s cylinder was leaking. New seals in, it runs smoothly.'},[off('switches',false),N('ramS'),H('Open the gland, change the seals',6),Q('Tighten the gland',4,[22,27]),back('switches'),live(Y('Look at the rod after a move','dry, no jerks',3,'light'))]),
 K('ramEye'+tail,type,'Eye bolt of the cylinder loose','[3-6] mm play at the eye',{f,w:1.4,show:'bolt',done:'The '+name+' switch\'s push cylinder had play at its eye. Tight again.'},[H('Line the eye up',3,'hands'),Q('Tighten the eye bolt',1,[85,98]),H('Paint a line across it',2,'paint'),Y('Pull at the rod','no play',2.4,'hands')])
]
const pins=['pinSwitch','pinDirt','stone'],pinMap=p=>({pswitch:p+'pswitch',pin:p+'pin',runway:p+'runway'})
const own=[
 ...again(take('table',...pins),'F','frontSwitch',{}),...again(take('table',...pins),'B','rearSwitch',pinMap('r')),...again(take('table',...pins),'T','transfer',pinMap('t')),...take('table','twheelFlat'),
 ...ram('F','ram','frontSwitch','front'),...ram('B','rram','rearSwitch','rear'),
 K('rackStone','track_','Stone in the rack','a stone between two teeth',{f:'transfer',w:1.5,show:'crumbs',done:'A stone was jammed in the transfer track\'s rack. Out, the teeth are whole.'},[H('Lever it out',3,'hammer'),H('Brush the rack clean',3,'brush'),H('Grease the teeth',3,'grease'),Y('Look along the rack','clear, greased',2,'light')]),
 // The home switch of the catch car and the speed sensors are switches too.
 ...again(common.switches,'C','catchCar',{sensor:'csw'},{swDirt:{name:'Cable grease on the switch',bad:'black with grease off the cable',w:4,done:'Cable grease on the catch car\'s home switch, wiped off.'}}),
 ...again(common.switches,'V','speed',{sensor:'ssw'}),
 // The catch car.
 K('pkEdge','pocket','Pocket edge rolled over','edge [9-13] mm, rolled over',{f:null,w:1.2,stop:true,show:'worn',done:'The edge of the catch car\'s pocket had rolled over. Built up and ground flat.'},[H('Clean it down to bare steel',4,'brush'),H('Weld the edge up',7,'weld'),H('Grind it flat',5,'grind'),Y('Measure the edge','19 mm, flat',2.4,'caliper')]),
 K('skWorn','skates','Skate pad worn down','pad [2-4] mm',{f:'catchCar',w:1.8,show:'pad',done:'New skate pads on the catch car, it slides home freely.'},[N('skate'),H('Jack the sled up a finger',3,'pump'),H('Unscrew the old pads',4),H('New pads on',3,'hands'),Q('Tighten them',4,[18,22]),Y('Push the sled by hand','slides free',2.6,'hands')]),
 K('skDry','skates','Skates run dry','dry, steel shines in the groove',{f:'catchCar',w:2,show:'rust',done:'The catch car\'s skates were dry. Greased.'},[H('Wipe the groove clean',3,'brush'),H('Grease the skates',4,'grease'),Y('Push the sled by hand','slides free',2.6,'hands')]),
 K('soSlip','socket','Cable socket has slipped','paint line off by [3-6] mm',{f:'cable',w:1.3,stop:true,show:'line',done:'A cable socket on the catch car had slipped. Set again and torqued.'},[H('Slack the cable at the tension cylinder',3),H('Drive the wedge back in',4,'hammer'),Q('Tighten the socket',4,[88,100]),H('Paint a new line',2,'paint'),H('Cable back under tension',3),Y('Pull at the cable','line in place',2.4,'hands')]),
 K('buTorn','buffer','Buffer rubber torn off','half of the rubber is gone',{f:null,w:1.5,show:'tear',done:'New rubber on a buffer of the catch car.'},[N('rubber'),H('Unscrew what is left',3),H('Screw the new one on',3),Y('Push at it','sits tight',1.8,'hands')]),
 // The brakes in the launch track.
 K('fnHose','finset','Air line off its fitting','hangs halfway, air blows at a fitting',{f:'fin',w:3,show:'spray',done:'An air line to one group of launch brakes had come off. New one on.'},[noAir,N('hose'),H('New line on, pushed home',3,'hands'),Y('Air on, try the group','down in .7 s, no hiss',3,'air')]),
 K('fnValve','finset','Valve sticks','goes down in [2-4] s, the spool hangs',{f:'fin',w:2,show:'valve',done:'A valve of the launch brakes was sticking. New one in, the group snaps down.'},[noAir,N('valve'),H('Unplug and unscrew the old valve',4),H('New one on, plug in',4,'hands'),Y('Air on, try the group','down in .7 s',3,'air')]),
 K('fnSeal','finset','Brake cylinder leaks','comes down by itself, rod wet',{f:'fin',w:1.6,show:'oil',done:'A cylinder under the launch brakes was leaking. New one in.'},[noAir,N('finC'),H('Pull the pin, take the cylinder out',5),H('New cylinder in, pin and clip',4,'hands'),Y('Air on, try the group','stands firm, no hiss',3,'air')]),
 K('fnBent','finset','Brake plate bent','out by [6-10] mm',{f:null,w:1.6,stop:true,show:'bent',done:'A bent plate of the launch brakes is changed.'},[noAir,N('finP'),H('Unbolt the bent plate',4,'impact'),H('Set the new one in its foot',3,'hands'),T('Line it up','mm',[-10,10],[-.8,.8],'ruler',{dec:1}),Q('Tighten it',4,[36,44]),Y('Hold the straight edge to it','within 1 mm',2,'ruler')]),
 K('fnBolt','finset','Foot bolts loose','paint marks off on three bolts',{f:null,w:1.8,stop:true,show:'bolt',done:'Loose foot bolts on the launch brakes, tightened and marked.'},[Q('Tighten them',6,[36,44]),H('Paint a line across each',3,'paint'),Y('Pull at the plate','does not move',2,'hands')]),
 // The far end.
 K('pbDry','pbear','Pulley bearing hot','[35-60] degrees F over the steel',{f:'cable',w:1.8,show:'hot',done:'The end pulley\'s bearing was dry. Greased, it cools down.'},[H('Wipe the nipples clean',2,'brush'),H('Grease until clean grease comes out',5,'grease'),Y('Turn the pulley, measure again','warm by 8 degrees F',3,'thermo')]),
 K('pbWorn','pbear','Pulley bearing worn','rumbles, [70-95] degrees F over the steel',{f:'cable',w:.8,show:'hot',done:'New bearing in the end pulley.'},[H('Slack the cable at the tension cylinder',3),N('bearing'),H('Take the pulley off its shaft',6),H('Press the new bearing in',5,'hammer'),Q('Pulley back on',4,[88,100]),H('Cable back under tension',3),Y('Turn the pulley','quiet',2.6,'hands')]),
 K('grFull','groove','Old grease packed in the groove','groove full of black grease, cable rides high',{f:'cable',w:1.6,show:'dirt',done:'The end pulley\'s grooves were packed with old grease. Cleaned.'},[H('Scrape the grooves out',5,'hands'),H('Brush and wipe them',3,'brush'),Y('Measure the groove','14 mm',2,'caliper')]),
 K('tnLong','ten','Cable has stretched','tension cylinder out [245-290] mm',{f:'cable',w:3,show:'gap',done:'The cable had stretched. Shortened at its clamp, the tension is right again.'},[H('Let the tension off',3),T('Pull the cable through the clamp','mm',[60,300],[150,185],'ruler'),Q('Tighten the clamp',4,[88,100]),H('Tension back on',3),Y('Look at the cylinder','out 165 mm',2,'ruler')]),
 K('tsStuck','tsw','Tension switch sticks','lever does not come back',{f:'cable',w:1.8,show:'rust',done:'The tension switch\'s lever was stuck. Free and oiled.'},[H('Work the lever free',3,'hands'),H('Oil the pivot',2,'spray'),Y('Press it at both ends','opens and closes',2.4,'meter')]),
 // The winch.
 K('hmHot','hmotor','One motor hotter than the rest','motor [3-14] is [28-45] degrees F over the others',{f:'winch',w:2.2,show:'hot',done:'One hydraulic motor of the winch had run hot. Changed.'},[off('lift',false),H('Close both valves of the motor',3,'hands'),N('hmotor'),H('Unbolt the old motor, catch the oil',6,'impact'),H('Set the new one on its gear',5,'hands'),Q('Tighten it crosswise',4,[70,80]),H('Open both valves',3,'hands'),back('lift'),live(Y('Turn the drum slowly','all motors alike',3,'thermo'))]),
 K('hmLeak','hmotor','Motor leaks at its shaft','oil runs down from motor [3-14]',{f:'winch',w:2,show:'oil',done:'A hydraulic motor\'s shaft seal was leaking. New seal in.'},[off('lift',false),H('Close both valves of the motor',3,'hands'),N('hseal'),H('Pull the motor, change the seal',7),Q('Motor back on',4,[70,80]),H('Open both valves, wipe the oil up',3,'brush'),back('lift'),live(Y('Look at it under pressure','dry',2.6,'light'))]),
 K('stWires','strand','Broken wires in the cable','[5-8] broken wires in one turn',{f:null,w:1.3,stop:true,show:'cable',done:'Broken wires near the drum: the worn end is cut off, the cable clamped again.'},[H('Turn the drum until the spot is free',4,'hands'),H('Cut the worn end off',6,'grind'),H('Put the end back in its clamp',4,'hands'),Q('Tighten the clamp',6,[88,100]),Y('Look along the whole drum','no broken wires',3,'light')]),
 K('stDry','strand','Cable runs dry','rust dust on the drum',{f:null,w:2,show:'rust',done:'The cable was dry. Greased over its whole length on the drum.'},[H('Brush the cable off',4,'brush'),N('ropeg'),H('Grease it while the drum turns slowly',6,'grease'),Y('Look at the grooves','greased evenly',2.4,'light')]),
 K('weSlip','wedge','Cable clamp has slipped','mark off by [4-8] mm',{f:'cable',w:1.2,stop:true,show:'line',done:'A cable clamp in the drum had slipped. New one in and torqued.'},[N('clampR'),H('Loosen the old clamp',4),H('Cable back to its mark, new clamp on',5,'hands'),Q('Tighten it',6,[88,100]),H('Paint a new mark',2,'paint'),Y('Pull at the cable','mark in line',2.4,'hands')]),
 // Oil and nitrogen.
 K('olLow','olevel','Oil low','glass [25-45] percent full',{f:'accumulator',w:2.4,show:'level',done:'The winch\'s oil was low. Filled up, no leak found.'},[N('oil'),T('Fill until the glass is right','percent',[0,100],[70,85],'pump',{only:1}),H('Look for drips under the pipes',4,'light'),Y('Look at the glass','78 percent, clear',2,'light')]),
 K('olWater','olevel','Water in the oil','oil is milky',{f:'accumulator',w:1,show:'water',done:'There was water in the winch\'s oil. Drawn off at the bottom of the tank.'},[H('Open the drain at the bottom',5,'hands',{gauge:[100,0,'percent']}),H('Shut it when clear oil comes',2,'hands'),N('oil'),T('Fill until the glass is right','percent',[0,100],[70,85],'pump',{only:1}),Y('Look at the glass','clear',2,'light')]),
 K('otValve','otemp','Cooler valve sticks','[150-165] degrees F, the pipe to the cooler is cold',{f:'oilTemp',w:1.8,show:'hot',done:'The valve to the oil cooler was stuck. Free, the oil is cooling down.'},[H('Tap the valve free',3,'hammer'),H('Work it open and shut',4,'hands'),H('Grease its stem',2,'grease'),Y('Feel the pipe to the cooler','warm, [126-134] degrees F in the tank',3,'thermo')]),
 K('ofFull','ofilter','Oil filter full','[32-48] psi across it',{f:'accumulator',w:2.2,show:'red',done:'The oil filter was full. New element in.'},[off('lift',false),N('ofilter'),H('Unscrew the bowl, catch the oil',4),H('New element in, bowl back on',4,'hands'),Q('Tighten the bowl',1,[38,46]),back('lift'),live(Y('Look at the gauge','9 psi, dry',2.4,'pressure'))]),
 K('n2Low','accu','Nitrogen low','nitrogen [1900-2250] psi',{f:'accumulator',w:4,show:'flat',done:'Nitrogen topped up in one accumulator, the pressure holds.'},[H('Let the oil side down to zero',4,'hands',{gauge:[4300,0,'psi']}),N('n2'),H('Screw the filling hose on',3),T('Open the bottle slowly','psi',[1800,2900],[2560,2640],'pressure',{only:1}),H('Hose off, cap on',2),Y('Soap on the valve','no bubbles',2.6,'spray')]),
 K('n2Valve','accu','Gas valve leaks','nitrogen [1700-2100] psi, bubbles at the valve',{f:'accumulator',w:1.8,show:'spray',done:'The gas valve of one accumulator was leaking. New valve in, nitrogen filled.'},[H('Let the oil side down to zero',4,'hands',{gauge:[4300,0,'psi']}),H('Let the rest of the nitrogen out',4,'air',{gauge:[1900,0,'psi']}),N('nvalve'),H('Change the valve',4),T('Fill it up again','psi',[0,2900],[2560,2640],'pressure',{only:1}),Y('Soap on the valve','no bubbles',2.6,'spray')]),
 K('n2Seal','accu','Oil on the gas side','nitrogen [2100-2300] psi, oil at the gas valve',{f:'accumulator',w:1,show:'oil',done:'The piston seal of one accumulator had gone. New seals in, filled and tight.'},[H('Let the oil side down to zero',4,'hands',{gauge:[4300,0,'psi']}),H('Let the nitrogen out',4,'air',{gauge:[2200,0,'psi']}),N('bladder'),H('Open the bottom, pull the piston',7),H('New seals on, piston back in',6,'hands'),Q('Close it up',6,[88,100]),T('Fill it up again','psi',[0,2900],[2560,2640],'pressure',{only:1}),Y('Soap on the valve','no bubbles, no oil',2.6,'spray')]),
 // The brake run's fixed fins.
 K('mfBolt','mfin','Loose bolts in the fin\'s foot','paint marks off on two bolts',{f:null,w:2,stop:true,show:'bolt',done:'Loose bolts in the brake run\'s fins, tightened and marked.'},[Q('Tighten them',4,[36,44]),H('Paint a line across each',3,'paint'),Y('Pull at the fin','does not move',2,'hands')]),
 K('mfBent','mfin','Brake fin bent','out by [5-9] mm',{f:null,w:1.4,stop:true,show:'bent',done:'A bent fin in the brake run is changed.'},[N('fin'),H('Unbolt the bent fin',4,'impact'),H('Set the new one in',3,'hands'),T('Line it up','mm',[-9,9],[-.8,.8],'ruler',{dec:1}),Q('Tighten it',4,[36,44]),Y('Hold the straight edge to it','within 1 mm',2,'ruler')]),
 // At the top.
 K('bcDark','beacon','Warning light dark','does not flash',{f:null,w:1.5,show:'dark',done:'New lamp in the warning light on the tower.'},[N('beacon'),H('Open the glass',3),H('Change the lamp',3,'hands'),H('Glass back on',3),Y('Look at it','flashes',2.4,'light')]),
 K('shDry','sheave','Hoist rope dry','rust on the rope, it squeals',{f:null,w:1.5,show:'rust',done:'The hoist\'s rope was dry. Greased.'},[H('Brush the rope off',3,'brush'),H('Grease rope and pulley',4,'grease'),Y('Move the car a little','quiet',2.4,'hands')]),
 ...again(take('rail','spliceTurn'),'K',null,{splice:'csplice'}),
 // The entrance gates.
 K('ggAir','gate','Gate cylinder leaks','one of the nine creeps, it hisses',{f:'gate',w:2,show:'spray',done:'A cylinder on the entrance gates was leaking. New seal in, the gate shuts.'},[H('Shut its air off',2,'hands'),N('seal'),H('Change the seal',5),H('Air back on',2,'hands'),Y('Open and shut it','shuts, no hiss',2.6,'air')]),
 K('ggSwitch','gate','Gate switch loose','all shut, one switch does not make',{f:'gate',w:2,show:'gap',done:'A gate switch had worked loose. Set and tight.'},[T('Set the switch','mm',[0,12],[3,5],'feeler',{dec:1}),Q('Tighten the bracket',2,[8,11]),Y('Swing it open and shut','lamp on when shut',2.4,'hands')]),
 // The cabinet of the switches and the transfer track.
 K('sbTrip','sbrk','Pump breaker tripped','breaker Q[2-4] tripped',{f:'frontSwitch',w:1.2,show:'trip',done:'The switch cylinders\' pump had tripped on a loose wire. Tightened and reset.'},[off('switches'),X('Pull at each wire under the breaker',['Wire 1','Wire 2','Wire 3'],'comes loose','tight','hands'),Q('Tighten the terminal',1,[16,20],'in-lb'),H('Reset the breaker',2,'hands'),back('switches')]),
 K('scPit','scont','Pump contactor burned','pitted, sticks',{f:'rearSwitch',w:1.1,show:'burn',done:'The switch pump\'s contactor was burned. New one in.'},[off('switches'),N('contactor'),H('Unclip the old one, note the wires',4,'hands'),H('New one on the rail, wires back',5,'hands'),Q('Tighten the terminals',3,[16,20],'in-lb'),back('switches')])
]
const seats=[
 K('lbOil','restraint','Lap bar cylinder leaks','creeps up when pulled, oil at the hinge',{f:null,seat:'leak',w:2.4,stop:true,show:'oil',done:'New lap bar cylinder'+inCar+', the bar holds at every height.'},[H('Take the side cover off',3),H('Close the seat\'s oil valve',2,'hands'),N('lcyl'),H('Pull both pins, change the cylinder',6,'hammer'),H('Open the valve, bleed the air out',4,'pump'),H('Cover back on',3),Y('Pull up hard at three heights','holds at every height',4,'bar')]),
 K('lbHose','restraint','Oil hose chafed','hose shiny, oil under the seat',{f:null,seat:'leak',w:1.6,stop:true,show:'oil',done:'The lap bar\'s oil hose'+inCar+' had chafed. New one laid clear of the edge.'},[H('Take the side cover off',3),H('Close the seat\'s oil valve',2,'hands'),N('lhose'),H('Change the hose',4),H('Open the valve, bleed the air out',4,'pump'),H('Cover back on',3),Y('Pull up hard at three heights','holds at every height',4,'bar')]),
 K('lbValve','restraint','Release valve sticks','stays down with the restraints released',{f:null,seat:'stuck',w:2,show:'valve',done:'The release valve'+inCar+' was sticking. New one in, the bar comes up by itself.'},[H('Take the side cover off',3),N('valve'),H('Change the release valve',5),H('Cover back on',3),Y('Release it','comes up by itself',3,'bar')]),
 K('lbProx','restraint','Lap bar switch out of place','down, but its signal is missing',{f:'prox',w:2.6,show:'gap',done:'Lap bar switch'+inCar+' adjusted.'},[H('Loosen the switch',2),T('Move it until the lamp comes on','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar up and down','lamp on when down',3,'bar')]),
 K('lbDead','restraint','Lap bar switch dead','down, no lamp, no signal',{f:'prox',w:1.1,show:'dark',done:'New lap bar switch'+inCar+'.'},[N('lsens'),H('Unplug the old one, screw the new one in',4,'hands'),T('Set it','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Bar up and down','lamp on when down',3,'bar')]),
 K('lbPivot','restraint','Lap bar has side play','moves [12-20] mm to the side',{f:null,w:1.3,stop:true,show:'bolt',done:'The pivot of the lap bar'+inCar+' is tight.'},[H('Take the side cover off',3),Q('Tighten the pivot bolts',2,[44,52]),H('Cover back on',3),Y('Pull it to the side','no play',2.4,'bar')]),
 K('lbBuckle','restraint','Belt buckle does not catch','clicks, then lets go at a pull',{f:null,seat:'latch',w:2.2,stop:true,show:'spring',done:'New belt buckle'+inCar+', it holds.'},[N('buckle'),H('Unbolt the old buckle',3),H('New one on',3,'hands'),Q('Tighten it',1,[30,36]),Y('Close it, pull hard','holds',2.4,'hands')]),
 K('lbBelt','restraint','Seat belt frayed','webbing frayed [30-60] mm long',{f:null,w:1.6,stop:true,show:'tear',done:'New seat belt'+inCar+'.'},[N('beltw'),H('Unbolt the old belt',3),H('Bolt the new one in',3),Q('Tighten both ends',2,[30,36]),Y('Close it, pull hard','holds',2.4,'hands')]),
 K('lbVest','restraint','Shoulder strap torn','strap torn at the seam',{f:null,w:1.6,stop:true,show:'tear',done:'New shoulder strap'+inCar+'.'},[N('vest'),H('Unscrew the old strap',3),H('Screw the new one on',3),Y('Pull at it with both hands','holds',2,'hands')]),
 K('lbPad','restraint','Lap bar pad loose','pad hangs by one screw',{f:null,w:1.4,show:'tear',done:'The pad of the lap bar'+inCar+' is tight again.'},[H('Push the pad back on',2,'hands'),H('New screws in',3),Y('Feel round its edge','tight, no sharp edges',1.8,'hands')])
]
const chassis=[
 K('hkWorn','hook','Launch hook worn round','edge rounded by [3-5] mm',{f:null,w:1.5,stop:true,show:'worn',done:'New launch hook on the train.'},[N('hookp'),H('Knock the pin out',4,'hammer'),H('Hang the new hook in',4,'hands'),H('Pin in, clip on',3,'hands'),Y('Push it up and let it go','springs back',2.4,'hands')]),
 K('hkSpring','hook','Launch hook does not spring back','stays up, its spring is broken',{f:null,w:1.5,stop:true,show:'spring',done:'New spring on the launch hook.'},[N('hookS'),H('Unhook the pieces',3),H('Hook the new spring in',3,'hands'),Y('Push it up and let it go','springs back',2.4,'hands')]),
 K('slChips','slot','Steel chips on the magnets','a beard of chips on a magnet',{f:null,w:2,stop:true,show:'dirt',done:'Steel chips on the brake magnets, cleaned off.'},[H('Scrape the chips off with a wood wedge',5,'hands'),H('Wipe the magnet',3,'brush'),Y('Shine along the slot','clean',2,'light')]),
 K('slBolt','slot','Magnet bolts loose','marks off on two bolts',{f:null,w:1.4,stop:true,show:'bolt',done:'Loose bolts on a brake magnet, tightened and marked.'},[Q('Tighten them',4,[36,44]),H('Paint a line across each',3,'paint'),Y('Pull at the magnet','does not move',2,'hands')]),
 ...take('chassis','cableFray','noseLoose','flagBent','axleLine','shellCrack')
]
export const kinds=[...common.switches,...common.tires,...take('lift','fanLeaves','fanDead','couplingWorn','motorTerm','treadLoose','railLoose','topDry','topBear','windWater','windCup','windNest'),...common.cabinets.filter(k=>k.id!=='cfuseBlown'),...common.air,...take('station','estopWorn','lampDead','gateLatch','deckScrew','wasps'),...common.rail,...common.wheels,...own,...seats,...chassis]
export const kindById=Object.fromEntries(kinds.map(k=>[k.id,k]))
export const suspects=suspectsOf(kinds,points,fault=>fault==='slow')
// Which seats or car a defect on a train concerns, in words.
export const carText=d=>d.kind.on==='restraint'?seatName(d.car):String((d.car??0)+1)
