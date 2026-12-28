// Superman: Ultimate Flight's track as the ride uses it: the measured lap
// (course.js) with its places, blocks and the equipment on it. DOM-free.
//
// Published (park, RCDB): 2,759 ft of track, 115 ft high, a 100 ft drop, 51
// mph, two inversions (a pretzel loop and an inline roll), two trains of eight
// cars seating four across, by Bolliger & Mabillard, 2003. One station: the
// scan has one track through one building, and so have the player's videos.
// (Air and the Superman in Georgia have two platforms side by side.)
//
// Measured: the lap is 852 m along the rails, which stand 36.4 m over the
// station's ground at the top of the lift, dead straight at 30 degrees, and go
// down to 1.2 m below it in the pit of the pretzel loop.
//
// From the player's front-row video, with the lift's frames at their measured
// places: the chain runs 2.58 m/s, and a row comes by every .99 s, so the cars
// are 2.56 m apart (8 ft 5 in) and the train is 20.5 m long.
//
// Coordinates: x along the station in the direction the train leaves, y up
// from the ground under it, z to a rider's right (+z the load side, toward the
// lift and the queue; -z the exit side, toward the parking lot); zero under the
// middle of the train as it loads. s: meters along the rails from just before
// the safety brake.
import {L,frame,rise,ground,wrap,hang,spineUp} from './course.js'
export {L,frame,rise,ground,wrap,hang,spineUp}
export const FT=.3048
// The rails' middle in the station, the platform, and the floor under the
// train when it is down. Measured: the platform's edges, which the laser
// reached under the eaves on both sides, lie at 4.62 m, the end of the lowered
// floor at 4.32; from there a short ramp goes down to the red walkway in front.
// The rails 2.33 m over the platform agree with the off-ride video, where the
// seated row's size gives 2.38.
export const RAIL=6.95,P=4.62,floorDrop=.3
export const CARS=8,SEATS=4
export const CAR=2.56
export const SEAT=.66                 // seat pitch across a row (the front car in the off-ride video against a rider)
export const seatZ=i=>(i-1.5)*SEAT    // seat 1 is the rider's left: the exit side
export const rowOffset=r=>(3.5-r)*CAR // row r's middle ahead of the train's; r=0 is the front row
export const stopX=0
export const rowX=r=>rowOffset(r)+stopX
export const trainLength=CARS*CAR
export const half=trainLength/2
export const totalLength=L
// s of a place on the straight through the brakes and the station, by its x.
const s0=(()=>{let a=40,b=62;for(let k=0;k<50;k++){const m=(a+b)/2;if(frame(m).p[0]<0)a=m;else b=m}return a})()
export const sAt=x=>s0+x
export function at(s){
 const {p,t,u}=frame(s)
 return {x:p[0],y:p[1],z:p[2],a:Math.asin(Math.max(-1,Math.min(1,t[1]))),t,u,seg:s<sAt(10.6)?'station':s<chainStart?'entry':s<chainEnd?'lift':'course'}
}
// ---- The lift: straight at 30 degrees between s 94 and 139.
export const liftA=30*Math.PI/180
export const chainStart=86.5,crestS=150.4,chainEnd=153.5
export const crestY=frame(crestS).p[1]
// The blue frames over the lift, measured, and the red one that carries the
// platform at the top of the first drop.
export const liftPortals=[84,96.5,110,123.5,137,150.8],crestFrame=161
// How they stand, measured in the scan: across the track from its middle, to a
// rider's left and right, where the bar on top ends (head), where the tube that
// carries stairs and beam goes across (knee, tube: that far under the rails,
// straight down) and on the ground; legs lean out more below the tube. brace: from
// the left leg, at that height, to the right one's foot.
export const liftFrames={
 96.5:{head:[-3.05,2.65],knee:[-3.35,2.95],foot:[-4.1,3.6],tube:4.36,brace:5.4,r:.23},
 110:{head:[-3.0,2.6],knee:[-3.2,3.0],foot:[-5,4.1],tube:4.4,brace:12.8,r:.23},
 123.5:{head:[-3.05,2.65],knee:[-3.8,3.05],foot:[-7.7,4.9],tube:4.42,brace:18.6,r:.25},
 137:{head:[-3.05,2.65],knee:[-3.55,3.15],foot:[-6.4,5.6],tube:4.42,brace:24.8,r:.27},
 150.8:{head:[-3.2,2.85],knee:[-3.35,2.95],foot:[-4.8,6.2],tube:3.28,brace:31.8,r:.27}
}
// ---- The transfer track: the length of track between the safety brake and the
// station moves sideways, toward the parking lot, on the overhead beams of a
// blue frame, and lines up with one of the two storage tracks in the shed.
export const joints=[-30.7,-10.35]
export const lanes=[-4.5,-8.9]          // z of the storage tracks
export const shed={x0:-53.94,x1:-32.24,z0:-11.3,z1:-2.1,top:10.1}
export const xferFrame={x0:-29.7,x1:-13.2,z0:-11.2,z1:2.4,top:9.6}
export const stored=-43.1               // x of a stored train's middle
export const storeTravel=(joints[0]+joints[1])/2-stored
// ---- Where a train stops (s of its middle).
export const marks={
 sv:799.5,             // service brake
 sf:11.4,              // safety brake: waits here for the station
 table:sAt((joints[0]+joints[1])/2),
 station:sAt(stopX),
 lift:129.4            // held on the chain while the service brake is not clear
}
// ---- PLC blocks. A block is occupied while any car is in it. They are those of
// the OPERATIONS page: safety brake, transfer, station, lift hill, service
// brake; between the lift and the service brake nothing can stop a train.
export const zones={
 sv:[776,818],sf:[L-6,sAt(joints[0])],table:[sAt(joints[0]),sAt(joints[1])],station:[sAt(joints[1]),sAt(10.6)],chain:[chainStart,chainEnd]
}
export const blocks=[
 {id:'sf',name:'Safety brake',from:818,to:sAt(joints[0])},           // with the turn from the service brake; round the end of the lap
 {id:'tt',name:'Transfer track',from:sAt(joints[0]),to:sAt(joints[1])},
 {id:'station',name:'Station',from:sAt(joints[1]),to:sAt(10.6)},
 {id:'lift',name:'Lift hill',from:sAt(10.6),to:chainEnd},
 {id:'course',name:'Course',from:chainEnd,to:776},
 {id:'sv',name:'Service brake',from:776,to:818}
]
// Is s inside from..to, where to may be past the end of the lap?
export const between=(s,a,b)=>a<=b?s>=a&&s<b:s>=a||s<b
export const nextBlock={sf:'tt',tt:'station',station:'lift',lift:'course',course:'sv',sv:'sf'}
// ---- On the spine. Brake units: calipers that close on the fin on top of the
// train; two brakes in the service brake, one in the safety brake.
export const clamps=[
 ...[784.6,788.6,792.6,796.6].map((s,i)=>({id:'SV1-'+(i+1),brake:'sv1',s})),...[801,805,809,813].map((s,i)=>({id:'SV2-'+(i+1),brake:'sv2',s})),
 ...[1.8,5.6,9.4,13.2,17].map((s,i)=>({id:'SF-'+(i+1),brake:'sf',s}))
]
// Drive tires on the spine: the safety brake's end, the transfer track, the
// station, and the feeders at the foot of the lift.
export const tyreSets=[
 {id:'DT1',s:21},{id:'DT2',x:-25.6,table:true},{id:'DT3',x:-19.6,table:true},{id:'DT4',x:-13.6,table:true},
 {id:'DT5',x:-6.4},{id:'DT6',x:0},{id:'DT7',x:6.4},{id:'FM1',s:76},{id:'FM2',s:80.5},{id:'FM3',s:85}
]
// Proximity switches: as many, in the same blocks, as the round marks on the
// OPERATIONS page of the sister ride's screen. A train parked in the station
// makes the first three there, as in the picture of it.
export const sensors=[
 {id:'PX1',s:21.6,z:.6,label:'SAFETY BRAKE STOP',block:'sf'},{id:'PX2',s:L-3.2,z:-.6,label:'SAFETY BRAKE ENTRY',block:'sf'},
 {id:'PX3',x:-30,z:.6,label:'TRANSFER ENTRY',block:'tt',table:true},{id:'PX4',x:-20.5,z:-.6,label:'TRANSFER MIDDLE',block:'tt',table:true},{id:'PX5',x:-11,z:.6,label:'TRANSFER EXIT',block:'tt',table:true},
 {id:'PX6',x:-8.6,z:-.6,label:'STATION ENTRY',block:'station'},{id:'PX7',x:6.6,z:.6,label:'STATION SLOW',block:'station'},{id:'PX8',x:9.3,z:.6,label:'STATION STOP',block:'station'},{id:'PX9',x:10.55,z:-.6,label:'STATION OVERRUN',block:'station'},
 {id:'PX10',s:74,z:.6,label:'LIFT ENTRY',block:'lift'},{id:'PX11',s:90,z:-.6,label:'LIFT FOOT',block:'lift'},{id:'PX12',s:marks.lift+half,z:-.6,label:'LIFT STOP',block:'lift'},{id:'PX13',s:154.5,z:-.6,label:'LIFT CLEAR',block:'lift'},
 {id:'PX14',s:779,z:.6,label:'SERVICE BR. ENTRY',block:'sv'},{id:'PX15',s:798.8,z:-.6,label:'SERVICE BR. SPEED',block:'sv'},{id:'PX16',s:marks.sv+half,z:.6,label:'SERVICE BR. STOP',block:'sv'}
]
for(const e of [...clamps,...tyreSets,...sensors]){e.s??=sAt(e.x);e.x??=frame(e.s).p[0]}
// A car for people walking past it, sitting: how far it and its riders' feet
// reach behind and ahead of its row's middle, half its width with the swing
// arms' bearings; girth: half a person.
export const carHalf=.95,carBox={back:-.71,front:.7,shins:.7,side:1.35},girth=.22
export const carS=s=>Array.from({length:CARS},(_,r)=>s+rowOffset(r))
// ---- The walkways under the track, measured: their floor below the rails'
// middle and half their width. Beside the lift the stairs, on a rider's left.
// beside: how far it reaches toward the storage shed, along its wall.
// At both ends of the station the plates start level with the lowered floor and
// go down to them in a short ramp (x where it starts and ends, seen in the scan).
export const walks={brake:{y:-2.59,w:1.95},beside:.95,transfer:{y:4.05,w:2.4},turn:{y:3.97,w:2.35},sv:[781,817],sf:[L-4.5,23.5],back:[23.5,sAt(-9.9)],front:[sAt(12.45),88.6]}
export const ramp={y:P-floorDrop,front:[11.4,11.95,12.45],rear:[-9.1,-9.12,-9.9]}
// Beside the lift: two red girders, a stairway along the left one, and between
// them the platform that evacuations ride up on. liftTop(s): the girders' upper
// side under the rails' middle. They come up from the walkway's end in one
// straight line while the rails still curve, and keep closer to the rails over
// the top; the treads lie .13 above. (Scan, and the front-row video.)
// The lift's drive stands over the spine at its foot, on a platform of its own:
// where along the track, and how high its deck is.
export const liftDrive={s:86.2,y:7.78}
export const liftWalk={z0:-3,z1:-1.8,tread:.13,beam:[1.97,2.45]}
const topKnots=[[140,-2.74],[145,-2.62],[148,-2.54],[151,-2.45],[155,-2.38],[161,-2.5]]
const liftLine=(()=>{const {p,t,u}=frame(100);return {p:p.map((v,i)=>v-2.74*u[i]),u,t}})()
export function liftTop(s){
 if(s<100){const {p,u}=frame(s),n=liftLine.u,d=liftLine.p.reduce((a,v,i)=>a+(v-p[i])*n[i],0);return d/u.reduce((a,v,i)=>a+v*n[i],0)}
 if(s<=topKnots[0][0])return topKnots[0][1]
 for(let i=1;i<topKnots.length;i++){const [a,x]=topKnots[i-1],[b,y]=topKnots[i];if(s<=b){const k=(s-a)/(b-a);return x+(y-x)*k}}
 return topKnots.at(-1)[1]
}
// Where the first tread is, at the end of the walkway, and the last one.
export const stairFoot=87.6,topS=159
export const brakePortals=[788,799,812.8,L-.1,13,21.5]
// Speeds in m/s. Chain: measured. The train rolls through the service brake
// at some 10 m/s in the front-row video when the way is clear; the others are
// set by the times in the off-ride video, good to a fifth.
export const speeds={chain:2.58,slow:1.1,idle:.8,feed:2.2,launch:1.6,tyre:2,creep:1.1,station:1.7,through:8.4,jog:.5,liftJog:.3}
export const g=9.81
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
export const drag={roll:.1,air:.8e-3}
