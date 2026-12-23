// Hydra the Revenge's track as the ride uses it: the measured lap (course.js)
// with its places, blocks and the equipment between the rails. DOM-free.
//
// Published (RCDB, Ultimate Rollercoaster): 3,198 ft of track, 95 ft high, a
// 105 ft drop, 53 mph, 7 inversions, 2 trains of 8 cars seating 4 across.
// Measured: the shape of the whole lap and the ground under it (survey.js);
// the rails stand 28.3 m over the station's ground at the top of the lift and
// come down to 1.9 m below it at the foot of the first drop.
//
// From the player's front-row video, unrolled into a picture from above with
// the lens fitted to the station: the brake units, drive tires and ties of
// the brake run, and how the train goes along it. It comes in at about 9 m/s,
// is slowed to a walk within some 25 m, rolls on, stops for a second with its
// front row 27 m short of the station's middle, just clear of the transfer
// section, then creeps to where it waits behind the other train, front row at
// -15. Good to about half a meter.
//
// Coordinates: x along the station in the direction the train leaves, y up
// from the ground under the station, z to the right of a rider facing the
// front gate (+z the exit side, -z the load side); zero under the middle of
// the station's roof. s: meters along the rails from the start of the
// brake run.
import {L,frame,rise,ground,wrap,heartline} from './course.js'
export {L,frame,rise,ground,wrap,heartline}
export const FT=.3048
// The rails' tops in the station, from the laser scan, and the platform's
// floor above them: 35 cm in the scan, 26 to 29 cm in the video.
export const RAIL=2.55,P=RAIL+.3
export const CARS=8,SEATS=4
export const CAR=1.83                 // car pitch, 6 ft: rows, gates, floor plates and cubbies stand this far apart in the video
export const SEAT=.65                 // seat pitch across a row (the player's photographs)
export const seatZ=i=>(i-1.5)*SEAT
export const rowOffset=r=>(3.5-r)*CAR // row r's middle ahead of the train's; r=0 is the front row
// Where the train loads: its middle stands half a meter behind the roof's.
// From the photograph of the front car beside the gate, the floor's end, the
// booth and the first cubby, and the last car beside the platform's rear end.
export const stopX=-.5
export const rowX=r=>rowOffset(r)+stopX   // where row r stands in the station
export const trainLength=CARS*CAR
export const totalLength=L
// s of a place on the straight through the brakes and the station, by its x.
const s0=(()=>{let a=40,b=70;for(let k=0;k<50;k++){const m=(a+b)/2;if(frame(m).p[0]<0)a=m;else b=m}return a})()
export const sAt=x=>s0+x
export function at(s){
 const {p,t,u}=frame(s)
 return {x:p[0],y:p[1],z:p[2],a:Math.asin(Math.max(-1,Math.min(1,t[1]))),t,u,seg:s<sAt(11)?'station':s<liftFoot?'entry':s<chainEnd?'lift':'course'}
}
export const startX=frame(0).p[0]
// ---- The lift: straight at 26 degrees. liftFoot: where the stairs on
// both sides start; chainStart: where the chain comes up between the rails;
// crestS: the top; chainEnd: where it goes round its wheel.
export const liftA=26.1*Math.PI/180
export const liftFoot=166,chainStart=171,crestS=240.6,chainEnd=242.5
export const crestY=frame(crestS).p[1]
// The transfer section: one length of track with its walkways, 13.8 m, that
// slides sideways to the storage track beside the brake run. Its rear joint
// is where the scan has the storage track end and the video a double tie; the
// front one is just behind the platform.
export const joints=[-22.5,-8.72]
export const tableZ=4.4,storageX=[-52.6,-22.6]
// Where a train stops (s of its middle).
export const marks={
 br1:sAt(-33.3),       // safety brake: just clear of the transfer section
 br2:sAt(-21.5),       // waits behind the train in the station
 table:sAt(-15.6),     // on the transfer section, for a move
 station:sAt(stopX),
 lift:228              // held here on the chain while the way over the top is not clear
}
export const stored=[-30.75,-45.5]      // x of a stored train's middle on the storage track
// How far it is pushed back from the transfer section into storage.
export const storeTravel=-15.6-stored[0]
export const zones={
 br1:[0,sAt(joints[0])],br2:[sAt(joints[0]),sAt(joints[1])],table:[sAt(joints[0]),sAt(joints[1])],
 station:[sAt(joints[1]),sAt(9)],entry:[sAt(9),liftFoot],chain:[chainStart,chainEnd]
}
export const carHalf=.95
// PLC blocks. A block is occupied while any car is in it. br1 holds the
// service brake and, after it, the safety brake (in that order on the
// PanelView in the player's photograph); br2 is the transfer section and the
// place behind the station where the second train waits. entry: the roll
// and the turn to the lift, where nothing can stop a train.
export const blocks=[
 {id:'br1',name:'Brake run',from:0,to:zones.br1[1]},
 {id:'br2',name:'Transfer track',from:zones.br1[1],to:zones.br2[1]},
 {id:'station',name:'Station',from:zones.station[0],to:zones.station[1]},
 {id:'entry',name:'Jojo roll',from:zones.station[1],to:liftFoot},
 {id:'lift',name:'Lift hill',from:liftFoot,to:chainEnd},
 {id:'course',name:'Course',from:chainEnd,to:L}
]
// ---- Between the rails. Brake units: a long green caliper on the spine that
// closes on the fin under the train. table: on the transfer section.
export const clamps=[-54.5,-49.9,-45,-40,-35.8,-31.4,-27.6,-23.15].map((x,i)=>({id:'BR'+(i+1),x,table:x>joints[0]}))
// Drive tires: two pairs in tandem to a set, lying flat, a pair pinching the
// fin from both sides (all seen from the front row; the video shows two sets
// in the station).
export const tyreSets=[
 {id:'DT1',x:-29.6},{id:'DT2',x:-19,table:true},{id:'DT3',x:-14.2,table:true},
 {id:'DT4',x:-.3},{id:'DT5',x:4.1}
]
// Proximity switches: blue caps on the rails (side) and the spine (z 0).
export const sensors=[
 {id:'PX1',x:-57.2,z:.6,label:'BRAKE ENTRY'},{id:'PX2',x:-52.2,z:-.6,label:'BRAKE SPEED'},
 {id:'PX3',x:-37.8,z:.6,label:'SAFETY BRAKE A'},{id:'PX4',x:-37.5,z:.6,label:'SAFETY BRAKE B'},
 {id:'PX5',x:-27.1,z:.6,label:'SAFETY STOP A'},{id:'PX6',x:-26.7,z:.6,label:'SAFETY STOP B'},
 {id:'PX7',x:-21.6,z:-.6,label:'TRANSFER ENTRY',table:true},{id:'PX8',x:-16.6,z:.6,label:'TRANSFER SLOW',table:true},
 {id:'PX9',x:-15.1,z:.6,label:'WAITING STOP',table:true},{id:'PX10',x:-9.2,z:-.6,label:'TRANSFER STOP',table:true},
 {id:'PX11',x:-8.2,z:0,label:'STATION ENTRY'},{id:'PX12',x:5.4,z:.6,label:'STATION SLOW'},{id:'PX13',x:6,z:.6,label:'STATION STOP'},
 {id:'PX14',x:8.6,z:0,label:'STATION EXIT'},
 {id:'PX15',s:liftFoot+1,z:.6,label:'LIFT ENTRY'},{id:'PX16',s:chainStart+6,z:-.6,label:'LIFT FOOT'},
 {id:'PX17',s:205,z:.6,label:'LIFT MIDDLE'},{id:'PX18',s:marks.lift+6.4,z:-.6,label:'LIFT STOP'},
 {id:'PX19',s:chainEnd+1,z:.6,label:'LIFT CLEAR A'},{id:'PX20',s:chainEnd+1.5,z:.6,label:'LIFT CLEAR B'}
]
for(const e of [...clamps,...tyreSets,...sensors]){e.s??=sAt(e.x);e.x??=frame(e.s).p[0]}
export const carS=s=>Array.from({length:CARS},(_,r)=>s+rowOffset(r))
// What a car takes up for somebody on foot, from its row's middle: the seat
// shells behind, the pans in front, half its width; shins: how far a rider's
// legs reach. girth: half a person's width.
export const carBox={back:-.62,front:.36,side:1.24,shins:.72},girth=.22
export const beforeRow=r=>.66          // where somebody stands in front of a row, from its middle
// Speeds in m/s, from the video: 11 m out of the station in 8.8 s, about 21 s
// on the chain, over the top at a walk, the brake run as above. Into the station
// the cubbies, one car length apart, go by every .89 s: 2.05 m/s.
export const speeds={chain:3.2,launch:1.35,tyre:1.75,creep:1.3,station:2.05,jog:.5,liftJog:.3}
export const g=9.81
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
export const drag={roll:.1,air:.8e-3}  // 52 mph at the foot of the drop, 58 s round to the brakes (53 published, about 50 s in the video)
// The train pulls away from the last drive tires here and falls into the roll.
export const freeS=sAt(4.5)
