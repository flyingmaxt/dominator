// Iron Menace's modelled track: the slope down onto the final brake run, the
// brake run, the transfer section where the next train waits, the station,
// the chain lift, the crest where the chain holds the train, the 95° drop and the
// whole course back to the brakes (course.js). DOM-free.
//
// Published: 2,169 ft of track, 160 ft lift (161.67 ft maximum), a 152 ft
// drop at 95°, 64 mph, a chain lift, a three-second hold right at the top
// of the lift with no long curve before it, 2 trains of 3 cars seating 7 across.
// OpenStreetMap's four straight pieces of this track, in plan: 64.0 m of brake
// run to the station's rear wall, 8.35 m of station, 14.2 m from there to the
// foot of the lift and 45.3 m of lift.
// From the player's two front-row videos, scaled with the row of seven seats
// of the train ahead and the lift's width: the brake run is level with the
// station for about its last 20 m, the train comes down onto it on a slope of
// about 8°; the second train stops with its front row about 3.5 m behind the
// back row of the one in the station; the top is flat for about 7 m.
// From the player's walk round the open station (f60X7NhdKTY): six stills
// fitted together on the train's own parts, seats .62 m apart. They give the
// spacing of the rows and where everything in the station stands.
// (mapX, course.js: how much farther back than first assumed the train stops.)
// The foot of the lift is fitted to the rails traced in one frame from the
// front row (their spacing in the picture gives the distance): level to just
// past the front of the station, then steeply up in a tight curve. The fit
// gives a radius of 6 to 8 m; a wide curve is clearly wrong. It also puts
// the last drive tyres just short of the curve, the start of the chain about
// 1.9 m up it and the foot of the stairs, one straight flight, under the
// lift's own straight. Radii, exact lengths and equipment positions are read off those frames
// and are good to about a metre (see REALISM.md).
// The platform stands a full story up: in the off-ride video (f60X7NhdKTY,
// 4:35) the queue's stairs show about 20 risers up to a landing and seven
// more to the platform, and beside the seats of the train in the station a
// riser measures 7 in. The steepness of the lift follows from that, from its
// foot, from the published height and from where the map has the top.
//
// Coordinates: x along the ride (the train runs +x through the station and
// up the lift), y up from grade, z to the right of a rider facing the lift
// (+z is the exit side, -z the load side). s is metres along the track.
import {layCourse,drag,mapX} from './course.js'
export {mapX}
export const FT=.3048
export const P=27*7*FT/12      // platform deck above grade: 27 risers of 7 in, 4.80 m
// Top of the running rails in the station (estimate). A car's own floor stands
// .55 over them, 8 cm clear of the platform: the seats' hinges are 1.43 m up
// and the casters roll above the concrete (f60X7NhdKTY).
export const RAIL=P-.465
export const CARS=3,SEATS=7
export const CAR=1.82          // car pitch: the rows and the contact plates in the platform edge, one a car, stand this far apart (f60X7NhdKTY)
export const SEAT=.62          // seat pitch across a row (estimate)
export const seatZ=i=>(i-3)*SEAT
export const rowOffset=r=>(1-r)*CAR   // car r's centre ahead of the train centre; r=0 is the front car
export const trainLength=CARS*CAR
export const crestY=161.67*FT-.3      // top of rails on the flat at the crest (49.28 m maximum height)
export const totalLength=2169*FT

const segs=[]
let cx,cy,ca,len=0
function start(x,y,a){cx=x;cy=y;ca=a}
function add(l,k=0,name=''){
 segs.push({s0:len,l,x0:cx,y0:cy,a0:ca,k,name})
 if(k){const a1=ca+k*l;cx+=(Math.sin(a1)-Math.sin(ca))/k;cy-=(Math.cos(a1)-Math.cos(ca))/k;ca=a1}
 else{cx+=l*Math.cos(ca);cy+=l*Math.sin(ca)}
 len+=l
}
const deg=Math.PI/180
const dip=8.5*deg,dipR=60,liftR=8,lipR=7,dropA=95*deg
// The brake run's start: 64.0 m behind the station's rear wall (x -4.1).
export const startX=-69.7+mapX,levelX=-26.4+mapX
const slopeRun=levelX-startX-dipR*Math.sin(dip)
export const brakeY=RAIL+dipR*(1-Math.cos(dip))+slopeRun*Math.tan(dip)   // rails at the start of the model
start(startX,brakeY,-dip)
add(slopeRun/Math.cos(dip),0,'brake slope')
add(dipR*dip,1/dipR,'brake slope')
cy=RAIL;ca=0
export const stationEnd=4.7+mapX       // the lift's curve starts here
// The flat at the crest starts here (x; the map and the course's first frame).
// The lift's angle takes the straight from the curve at its foot to it.
export const holdStartX=60.99786,crestR=10
export const liftA=(()=>{
 let a=.6,b=.9
 for(let k=0;k<60;k++){const m=(a+b)/2;if((liftR+crestR)*Math.tan(m/2)+(crestY-RAIL)/Math.tan(m)>holdStartX-stationEnd)a=m;else b=m}
 return (a+b)/2
})()
add(stationEnd-cx,0,'station')         // brake run, transfer section and station, level
add(liftR*liftA,1/liftR,'lift')
const top=crestY-crestR*(1-Math.cos(liftA))
add((top-cy)/Math.sin(liftA),0,'lift')
add(crestR*liftA,-1/crestR,'crest')
export const liftFoot=stationEnd+liftR*Math.tan(liftA/2)   // where the lift's straight would meet the level rails (x)
add(7,0,'hold')
export const lipS=len
add(lipR*dropA,-1/lipR,'drop')
// From where the drop stands at 95° the course takes over, and closes the
// circuit at the start of the brake slope: s runs from 0 to L and round again.
// (The fit had the brakes 2.6 m lower; its last turn climbs to them instead.)
export const courseS=len
export const L=totalLength
export const courseLength=L-courseS
const flat=(x,y,a)=>({p:[x,y,0],t:[Math.cos(a),Math.sin(a),0],u:[-Math.sin(a),Math.cos(a),0]})
export const course=layCourse(flat(cx,cy,ca),flat(startX,brakeY,-dip),courseLength,[200,420])
const near=(a,b)=>Math.abs(a-b)<1e-6
// The foot of the drop: past here a train belongs to the course.
export const dropFoot=lipS+49
export const wrap=s=>((s%L)+L)%L
// Position and pitch at s; on the course also z. Clamped to one lap.
export function at(s){
 s=Math.max(0,Math.min(L,s))
 if(s>courseS){const {p,t}=course.frame(s-courseS);return {x:p[0],y:p[1],z:p[2],a:Math.atan2(t[1],t[0]),seg:'course'}}
 let i=0
 while(i<segs.length-1&&segs[i+1].s0<=s)i++
 const g=segs[i],d=s-g.s0
 if(!g.k)return {x:g.x0+d*Math.cos(g.a0),y:g.y0+d*Math.sin(g.a0),a:g.a0,seg:g.name}
 const a=g.a0+g.k*d
 return {x:g.x0+(Math.sin(a)-Math.sin(g.a0))/g.k,y:g.y0-(Math.cos(a)-Math.cos(g.a0))/g.k,a,seg:g.name}
}
// The track's frame anywhere on the circuit: rails' centre, direction, up.
export function frame(s){s=wrap(s);if(s>courseS)return course.frame(s-courseS);const q=at(s);return flat(q.x,q.y,q.a)}
// Climb per metre of track for whatever is at s.
// The mass sits a meter over the rails, so it falls further than they do as a
// car tips over the crest.
const mass=s=>{const q=at(s);return q.y+Math.cos(q.a)}
export const rise=s=>{s=wrap(s);return s>courseS?course.rise(s-courseS):s<.3||s>courseS-.3?Math.sin(at(s).a):(mass(s+.3)-mass(s-.3))/.6}
// s of a point on a level or rising stretch by its x (bisection).
export function sAt(x,from=0,to=lipS){
 let a=from,b=to
 for(let k=0;k<60;k++){const m=(a+b)/2;if(at(m).x<x)a=m;else b=m}
 return (a+b)/2
}
export const segments=segs
// Marks and zones (s of the train centre unless noted).
export const marks={
 br1:sAt(-15.27),    // held by the two clamp brakes, short of the transfer joint
 br2:sAt(-7.1),          // the next train waits here, on the transfer section's drive tyres
 station:sAt(0),      // load and unload position
 hold:lipS+3.73       // the chain stops here: the front car over the edge, 45° down
}
// One chain from the foot of the lift over the edge to the first bolted joint
// of the drop (the player's second video, 36 to 45 s). The front car lets go
// of it there: chainOut, s of the train's centre.
export const chainEnd=lipS+7.3,chainOut=chainEnd-CAR
export const joints=[-13.7+mapX,-5.6+mapX]      // the transfer section's ends (x)
export const zones={
 magnets:[sAt(-49.4+mapX),sAt(-20.6+mapX)],
 br1:[sAt(-49.4+mapX),sAt(joints[0])],
 br2:[sAt(joints[0]),sAt(joints[1])],
 table:[sAt(joints[0]),sAt(joints[1])],
 station:[sAt(joints[1]),sAt(6.1+mapX)],
 chain:[0,0],
 hold:[sAt(holdStartX-3),lipS+5.5]
}
export const curveS=sAt(stationEnd)       // the foot of the lift's curve
// The chain comes up into its guide on the hill, past the last drive tyres
// (the videos; the player).
zones.chain[0]=curveS+1.86
zones.chain[1]=sAt(holdStartX-1.2)     // here the chain slows down with the train on it
// Half a car, for block occupancy.
export const carHalf=1
// PLC blocks along the track. A block is occupied while any car is in it.
export const blocks=[
 {id:'br1',name:'Brake run',from:0,to:zones.br2[0]},
 {id:'br2',name:'Transfer track',from:zones.br2[0],to:zones.br2[1]},
 {id:'station',name:'Station',from:zones.station[0],to:zones.station[1]},
 {id:'lift',name:'Lift',from:zones.station[1],to:zones.hold[0]},
 {id:'hold',name:'Crest hold',from:zones.hold[0],to:lipS+8},
 {id:'course',name:'Course',from:lipS+8,to:L}
]
// ---- The equipment between the rails, in the order the videos show it
// coming in from the course (x; the crest's from the lip).
const lipX=at(lipS).x
// Magnetic brakes: eight pairs of sections, each on its own lifting frame.
export const magnets=Array.from({length:8},(_,i)=>({id:'MB'+(i+1),x0:mapX-49.4+i*3.6,x1:mapX-49.4+(i+1)*3.6-.12,trim:i>=6}))
// Clamp brakes: scalloped caliper plates carrying a pair of long pads.
export const clamps=[{id:'FB1',x:-15.3},{id:'FB2',x:-13.75},{id:'FB3',x:-5.45,table:true}]
// Drive tyres: two tandem pairs a set, a gearmotor for each tyre. The two in
// the station are under the train in every frame, so they are assumed.
export const tyreSets=[
 {id:'DT1',x:-10.4,table:true},{id:'DT2',x:-7.45,table:true},{id:'DT3',x:-2.6},
 {id:'DT4',x:.2},{id:'DT5',x:3.1},{id:'DT6',x:6},
 {id:'DT7',x:lipX-4.4,crest:true},{id:'DT8',x:lipX-2.5,crest:true}
]
// Proximity switches: on the centre bar (z 0), on a rail (side) or beside
// the chain at the lift.
export const sensors=[
 {id:'PX1',x:-48.8,z:.6,label:'BRAKE ENTRY'},{id:'PX2',x:-33.8,z:-.6,label:'BRAKE SPEED'},
 {id:'PX3',x:-18.55,z:0,label:'MAGNETS CLEAR A'},{id:'PX4',x:-18.2,z:0,label:'MAGNETS CLEAR B'},
 {id:'PX5',x:-15.5,z:0,label:'CLAMP 1 A'},{id:'PX6',x:-15.15,z:0,label:'CLAMP 1 B'},
 {id:'PX7',x:-15.3,z:-.6,label:'SLOW'},{id:'PX8',x:-14.3,z:.6,label:'STOP'},
 {id:'PX9',x:-12.95,z:.6,label:'BLOCK END'},
 {id:'PX10',x:-11.35,z:0,label:'TRANSFER ENTRY A',table:true},{id:'PX11',x:-11.05,z:0,label:'TRANSFER ENTRY B',table:true},
 {id:'PX12',x:-9.15,z:0,label:'TRAIN ON TRANSFER A',table:true},{id:'PX13',x:-8.85,z:0,label:'TRAIN ON TRANSFER B',table:true},
 {id:'PX14',x:-6.03,z:0,label:'WAIT SLOW',table:true},{id:'PX15',x:-5.73,z:0,label:'WAIT STOP',table:true},{id:'PX16',x:-4.4,z:0,label:'TRANSFER END',table:true},
 {id:'PX17',x:-3.3,z:0,label:'STATION ENTRY'},{id:'PX18',x:1.62,z:0,label:'STATION SLOW'},{id:'PX19',x:2.42,z:0,label:'STATION STOP'},
 {id:'PX20',x:2.65,z:0,label:'STATION EXIT A'},{id:'PX21',x:2.95,z:0,label:'STATION EXIT B'},
 {id:'PX22',x:7.2,z:.42,label:'CHAIN ENGAGE A'},{id:'PX23',x:7.43,z:.42,label:'CHAIN ENGAGE B'},
 {id:'PX24',x:9.23,z:-.6,label:'LIFT FOOT'},{id:'PX25',x:31.6,z:.6,label:'LIFT MIDDLE'},
 {id:'PX26',x:lipX-6.4,z:.6,label:'CREST'},{id:'PX27',x:lipX-2.5,z:-.6,label:'CREST SLOW L'},{id:'PX28',x:lipX-2.4,z:.6,label:'CREST SLOW R'},
 {id:'PX29',x:lipX-1.5,z:.42,label:'HOLD SLOW A'},{id:'PX30',x:lipX-1.2,z:.42,label:'HOLD SLOW B'},
 {id:'PX31',x:lipX-.6,z:.42,label:'HOLD STOP A'},{id:'PX32',x:lipX-.3,z:.42,label:'HOLD STOP B'},
 // Three at the joint where the chain ends, on the right rail.
 ...[-.12,.06,.24].map((d,i)=>({id:'PX'+(33+i),s:chainEnd+d,x:at(chainEnd+d).x,z:.6,label:'DROP CLEAR '+'ABC'[i]}))
]
for(const e of [...clamps,...tyreSets,...sensors])e.s??=sAt(e.x,0,lipS+2)
for(const m of magnets)Object.assign(m,{s0:sAt(m.x0),s1:sAt(m.x1)})
// Car centres of a train at s, front first.
export const carS=s=>[0,1,2].map(r=>s+rowOffset(r))
// What a car takes up for somebody on foot, from its row's middle: the trays
// behind the seats, the seat pans in front, the wing seats either side
// (measured off the model); shins: how far a rider's own legs reach. Between
// two rows there is just room for somebody to go along sideways. girth: half
// a person's width.
export const carBox={back:-.9,front:.4,side:2.2,shins:.65},girth=.24
// Where somebody stands in front of a row, from the row's middle.
export const beforeRow=r=>r?.66:.92
// Speeds (m/s). launch: the station's tyres pushing a train out to the chain;
// it fits the 3.8 s from the train moving to the thump of the chain taking it
// in the first video. The chain's fits 20 s from the station to the top in the
// video; the brake run's and the crest's are from how the frames advance; the
// whole ride then takes the published 1:30.
export const speeds={chain:3.2,idle:.22,launch:1.8,crest:1.5,tyre:1.1,creep:.85,station:1.5,jog:.5,liftJog:.6,release:3.8}
export const g=9.81
// The drop's pull: the mean of the cars' slopes.
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
export {drag}
export function check(){return near(at(marks.station).x,0)}
