// El Toro's track as the ride uses it: the measured lap (course.js) with its
// places, blocks and the equipment between the rails. DOM-free.
//
// Published (park, RCDB): 4,400 ft of track, 181 ft high, a 176 ft drop at 76
// degrees, 70 mph, an Intamin cable lift, two trains of 6 cars, 3 rows a car,
// 2 abreast. Measured: the shape of the whole lap and the ground under it
// (survey.js); this lap is 4,428 ft long, its first drop 74 degrees.
//
// Where things sit along the rails comes from the player's two front-row
// videos, unrolled into pictures from above and tied to places the laser scan
// has as well: both end walls of the station, the end of the last curve and
// the foot of the lift. Good to about half a meter; the two single tires in
// the first curve to about two. Names of the sensors, their order and the
// speeds through the brakes are the ride's own "Train Sensors" screen in a
// photograph of 2009.
//
// Coordinates: x along the station in the direction the train leaves, y up
// from the ground under the station, z to a rider's right (+z the load side,
// -z the unload side); zero is the middle of the train where it loads. s:
// meters along the rails from the start of the waiting brake.
import {L,frame,rise,ground,wrap,heartline} from './course.js'
export {L,frame,rise,ground,wrap,heartline}
export const FT=.3048
export const CARS=6,ROWS=18,SEATS=2,PERCAR=3
export const CAR=2.917                // 17.5 m of train, nose to tail
// From the player's 2006 station photograph, its camera solved from the end
// wall (whose corners are in the laser scan) and the train's length: the rows,
// the seats, the gauge, the height of the seats and the platform, the line of
// the gates. Good to 2 to 5 cm for the train, 10 cm for the platform.
export const PITCH=.873               // rows inside a car
export const SEAT=.642                // seat pitch across a row
export const STEP=.055                // each row in a car sits this much higher than the one ahead
export const seatZ=i=>(i-.5)*SEAT     // seat 1 on the unload side, 2 on the load side
export const carOffset=c=>(2.5-c)*CAR
export const rowOffset=r=>carOffset(Math.floor(r/PERCAR))+(1-r%PERCAR)*PITCH-.27
export const trainLength=CARS*CAR
export const rowX=r=>rowOffset(r)     // where row r stands in the station
export const totalLength=L
// Rails: a stack of planks either side with a steel strap on top; the wheels
// run along the dark line in the middle of it.
export const rail={in:.447,out:.717,wear:.577}
export const halfWidth=.755           // of a car, over the side panels
// s of a place on the straight through the brakes and the station, by its x.
const s0=(()=>{let a=30,b=60;for(let k=0;k<50;k++){const m=(a+b)/2;if(frame(m).p[0]<0)a=m;else b=m}return a})()
export const sAt=x=>s0+x
export const RAIL=frame(sAt(0)).p[1]
export const P=RAIL+.2                // the platform's floor above the rails
export function at(s){
 const {p,t,u}=frame(s)
 return {x:p[0],y:p[1],z:p[2],a:Math.asin(Math.max(-1,Math.min(1,t[1]))),t,u,seg:s<sAt(15)?'station':s<liftFoot?'entry':s<cableEnd?'lift':'course'}
}
// ---- The cable lift. A catch car runs in a slot between two red channels; it
// waits at the bottom, hooks the front car as the train rolls over it, pulls
// it over the top and lets go. The cable runs over the wheel at the top end of
// the trough and down to a winch at the foot.
export const liftFoot=112.2,cableStart=113.4,crestS=210,cableEnd=221.7
export const hook=carOffset(0)-.2     // from the train's middle to its hook, under the front car
export const catchHome=114.6,catchRelease=219.6
export const crestY=frame(crestS).p[1]
// Seconds count here: 3.6 m/s over the foot and 6.15 m/s up the hill, from the
// ledgers under the train going by every .95 and .556 s (3.42 m apart in the
// laser scan); published 13 mph.
export const lift={slow:3.6,fast:6.15,top:2.1,ramp:catchHome+15,down:catchRelease-9,back:7.5}
export const liftSpeed=c=>c<lift.ramp?lift.slow:c<lift.down?lift.fast:lift.top
// ---- Where a train stops (s of its middle).
export const marks={
 station:sAt(0),
 wait:sAt(-19.3),        // right behind the train in the station (second front-row video)
 brake:6.6,              // on the brakes, clear of the train on the waiting brake
 entrance:catchHome-hook-1.2   // on the tires at the foot, front car just short of the catch car
}
// The track switch: the length of track ahead of the station that moves aside
// for the maintenance track, which lies 4 m to the left of the brakes and half
// a meter lower (laser scan).
export const joints=[21.3-s0,-16.9]      // x of its two joints
export const maintenance={z:-4,drop:.5,from:-50,to:joints[0]}
export const zones={wait:[15.4,sAt(-9.6)],station:[sAt(-9.6),sAt(9.8)],entrance:[sAt(9.8),liftFoot+1],lift:[liftFoot+1,cableEnd]}
export const carHalf=1.3
// The blocks, by the names on the ride's own screen. The main track runs on
// round the lap into brake area 2, where a train can always stop.
export const blocks=[
 {id:'wait',name:'Waiting brake',from:zones.wait[0],to:zones.wait[1]},
 {id:'station',name:'Station',from:zones.station[0],to:zones.station[1]},
 {id:'entrance',name:'Lift entrance',from:zones.entrance[0],to:zones.entrance[1]},
 {id:'lift',name:'Lift',from:zones.lift[0],to:zones.lift[1]},
 {id:'main',name:'Main track',from:zones.lift[1],to:L+zones.wait[0]}
]
// ---- Between the rails.
// Friction brakes: calipers that close on the fin under the train. trims:
// brake area 1, at the bottom of the last hill's far side; run: brake area 2;
// station: six green units right of the middle.
export const trims={from:1300.2,to:1312.7}
export const brakes=[
 ...[1301.6,1303.5,1305.4,1307.4,1309.3,1311.3].map((s,i)=>({id:'TB'+(i+1),s,area:1})),
 ...[7.7,8.8,9.6,10.2,11.5,12.2,12.9,13.7].map((s,i)=>({id:'WB'+(i+1),s,area:2})),
 ...[-3.35,-1.15,1.25,3.35,5.73,7.83].map((x,i)=>({id:'SB'+(i+1),s:sAt(x),x,area:3}))
]
export const beams=[[trims.from,trims.to],[6,16.5]]
// Drive tires, left of the middle with their gear motors.
export const tires=[
 ...[16.1,17.5].map((s,i)=>({id:'WT'+(i+1),s,set:'wait'})),
 ...[-2.1,.05,5.9,9.9].map((x,i)=>({id:'ST'+(i+1),s:sAt(x),x,set:'station'})),
 ...[sAt(15.9),sAt(17.3),sAt(18.5),67.7,81.7].map((s,i)=>({id:'LT'+(i+1),s,set:'turn'})),
 ...[104.4,105,105.6,106.2,107,107.6,108.2,108.8,109.7,110.3,110.9,111.5].map((s,i)=>({id:'LF'+(i+1),s,set:'foot'}))
]
// Position switches, each a pair (S) and (M) for the two controllers. group and
// n as on the screen; pe: photo-eyes either side.
export const sensors=[
 ['WA',1,1.2],['WA',2,7],['WA',3,9.8],['WA',4,11],['WA',5,13.8],['WA',6,16.37],['WA',7,sAt(-10.9)],
 ['ST',6,sAt(-8.38)],['ST',1,sAt(-5.8)],['ST',2,sAt(-4.4)],['ST',3,sAt(6.2)],['ST',4,sAt(8.4)],['ST',7,sAt(8.9)],['ST',5,sAt(9.6)],
 ['LE',1,sAt(11.8)],['LE',2,62],['LE',3,74],['LE',4,86],['LE',5,103.5],['LE',6,104.4],['LE',7,109.4],
 ['LF',1,sAt(0)+70.5],['LB',1,113.8],['LB',2,catchHome],['LB',3,120.5],['LB',4,128],
 ['LT',1,203.5],['LT',2,208.2],['LT',3,211.5],['LT',4,217.4],['LT',5,catchRelease],['LT',6,220.8],['LF',2,212.4],
 ['MT',1,224.5],['MT',2,1291.5],['MT',3,1293],['BA1',1,1300.6],['BA1',2,1309],['BA1',3,1310.5],
 ['BA2',1,1322.5],['BA2',2,1324],['BA2',3,1333],['BA2',4,1334.5]
].map(([group,n,s])=>({id:group+n,group,n,s}))
export const eyes=[{id:'PE-L',s:112.9,block:'entrance'},{id:'PE-W',s:13.6,block:'wait'}]
export const carS=s=>Array.from({length:CARS},(_,c)=>s+carOffset(c))
// Speeds in m/s. Through the brakes from the screen (ft/s): 28.8 into brake
// area 1, 16.95 in its middle, 9.45 after it, 15 out of the last curve, 7.4 on
// the waiting brake. Out of the station and into it from the videos.
export const speeds={launch:2.6,turn:4.4,foot:3.6,run:2.26,wait:2.1,station:1.9,jog:.5,trimMid:16.95*FT,trimOut:9.45*FT}
export const g=9.81
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
export const drag={roll:.12,air:.6e-3}
