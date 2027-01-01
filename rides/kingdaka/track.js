// Kingda Ka's track as the ride uses it: the measured lap (course.js) with its
// places, blocks and the equipment on it. DOM-free.
//
// Published (park, RCDB): 3,118 ft of track, 456 ft high, a 418 ft drop, 128
// mph in 3.5 s from a hydraulic winch, a 129 ft hill, four trains of five
// cars with two rows of two (18 riders: the last car has one row), a station
// with two tracks between two track switches, by Intamin/Stakotra and Werner
// Stengel, 2005. Taken down in 2025.
//
// Measured in the scan of 2018: the lap (survey.js), the two station tracks
// 5.6 m either side of the launch's own line, the piece of track between the
// front switch and the launch that carries trains across to the two storage
// tracks beside the launch, the platforms' height. From a photograph of a
// train going over the top, scaled by the scan's curve there, and from one of
// the station's inside with its camera solved: cars 2.25 m apart, the two rows
// of a car .98 m, 13.1 m from nose to tail; so two trains fill the platform's
// 27.7 m, as the panels' LEFT / RIGHT STATION 1 and 2 say.
//
// Coordinates: x along the station in the direction the trains leave, y up
// from the ground under it, z to a rider's right; zero in the middle of the
// station, on the launch's line. s: meters along the rails from just before
// the rear switch. side: -1 the left station, 1 the right one.
import {L,frame,rise,press,felt,ground,wrap,forkEnd} from './course.js'
export {L,frame,rise,press,felt,ground,wrap,forkEnd}
export const FT=.3048,g=9.81,mph=.44704
export const RAIL=1.4,P=1.76          // the rails' middle in the station and the platforms' floor
export const LANE=5.6                 // z of the station tracks, either side
export const CARS=5,ROWS=9,SEATS=2,SEATCOUNT=ROWS*SEATS
export const CAR=2.25,ROW=.98
export const rowIn=r=>.39-r*ROW            // a row's seats ahead of their car's middle
export const seatZ=i=>i?.38:-.38      // seat 1 is the rider's left; from the track's middle
export const carOffset=c=>(2-c)*CAR   // a car's middle ahead of the train's
export const carOf=r=>Math.floor(r/2)
export const rowOffset=r=>carOffset(carOf(r))+rowIn(r%2)   // r 0: the front row
export const nose=6.95,tail=6.15      // the train's ends ahead of and behind its middle
export const totalLength=L
// s of a place on the straight from the rear switch out to the pull-up, by its x.
export const sAt=x=>{let a=0,b=290;for(let k=0;k<44;k++){const m=(a+b)/2;if(frame(m).p[0]<x)a=m;else b=m}return a}
// s of a place on the return line, by its x (x -32 to 200).
const sBack=x=>{let a=L-262,b=L-26;for(let k=0;k<44;k++){const m=(a+b)/2;if(frame(m).p[0]>x)a=m;else b=m}return a}
// ---- The four places where trains load: 1 in front, 2 behind it.
export const docks=[
 {id:'R1',side:1,n:1,x:6.6},{id:'R2',side:1,n:2,x:-6.9},{id:'L1',side:-1,n:1,x:6.6},{id:'L2',side:-1,n:2,x:-6.9}
].map((d,i)=>({...d,i,s:sAt(d.x),name:(d.side>0?'RIGHT':'LEFT')+' STATION '+d.n}))
export const dockAt=(side,n)=>docks.find(d=>d.side===side&&d.n===n)
// ---- Joints: ends of the moving pieces of track.
export const joints={rear:[-23.4,-15.4],front:[15.4,22.4],transfer:[22.4,38.3]}
export const storage={z:[-4.08,-7.98],x0:39.1,x1:68.2,at:[60.9,47.3]}   // measured; two trains one behind the other fit on each
// ---- Where a train's middle stops.
export const marks={launch:sAt(45.5),transfer:sAt(30.4),brake:sBack(-14)}
// The winch pulls from the launch mark to where the catch car lets go; from
// there on its own brake stops it before the pull-up. Forward ends and
// lengths follow from 128 mph in 3.5 s and the straight track there is.
// home: the middle of the catch car's red head when it waits. It was 45.03 to
// 45.78 in a photograph of the launch position taken from the front bridge in
// 2006, whose camera is solved from the rails and the storage track beside it.
export const launch={from:marks.launch,home:sAt(45.4),speed:128*mph,time:3.5,run:101,stop:sAt(236)}
launch.off=launch.from+launch.run
export const top=(()=>{let b=0,h=0;for(let s=300;s<700;s+=.25){const y=frame(s).p[1];if(y>h){h=y;b=s}}return b})()
export const topY=frame(top).p[1]
export const hillTop=(()=>{let b=0,h=0;for(let s=L-260;s<L-90;s+=.25){const y=frame(s).p[1];if(y>h){h=y;b=s}}return b})()
// The launch track stands on a pair of posts every meter (same photograph).
// Between them, from the eighth pair on, its brakes: pairs of magnetic fins
// that stand up in the way of a train rolling back, and go down for every
// launch; one valve moves eight pairs. Brake run: fixed fins.
export const bays={from:sAt(45.05),n:205}
bays.pitch=(sAt(250.05)-bays.from)/bays.n
export const finSet={n:22,l:8*bays.pitch}
export const launchFins={from:bays.from+7*bays.pitch,to:bays.from+183*bays.pitch}
// The magnetic brakes start just over the hill's crest: photographs show their
// fins on the way down, and from there on the scan has twice as many returns
// between the rails.
export const brakeRun={from:758,to:sBack(-11),slow:sBack(8)}
export const turnFrom=sBack(-32)
// ---- PLC blocks, by the panel's own names. A block is occupied while any
// part of a train is in it. The turn behind the station and the rear switch
// have no block of their own on the panel: here they belong to the rear place
// of the side that a train is on its way to.
export const blocks=[
 {id:'R2',name:'RIGHT STATION 2',side:1,from:turnFrom+9-L,to:sAt(.25)},{id:'R1',name:'RIGHT STATION 1',side:1,from:sAt(.25),to:sAt(14.2)},
 {id:'L2',name:'LEFT STATION 2',side:-1,from:turnFrom+9-L,to:sAt(.25)},{id:'L1',name:'LEFT STATION 1',side:-1,from:sAt(.25),to:sAt(14.2)},
 {id:'transfer',name:'TRANSFER',from:sAt(14.2),to:sAt(38.3)},
 {id:'launch',name:'LAUNCH',from:sAt(38.3),to:sAt(237)},
 {id:'tower',name:'TOWER',from:sAt(237),to:brakeRun.from},
 {id:'brake',name:'BRAKE',from:brakeRun.from,to:turnFrom+9}
]
export const blockOf=Object.fromEntries(blocks.map(b=>[b.id,b]))
// Between the ends of a train at s and a block's?
export const inBlock=(s,side,b)=>{
 if(b.side&&b.side!==side)return false
 const a=s-tail,c=s+nose,hit=(p,q)=>c>p&&a<q
 return hit(b.from,b.to)||hit(b.from-L,b.to-L)||hit(b.from+L,b.to+L)
}
// ---- Drive tires, in pairs between the rails (photographs: at every few
// meters, a green gearmotor under each).
export const tyreSets=[
 ...[-10,-2,6,14].map((d,i)=>({id:'BR'+(i+1),s:marks.brake+d,group:'brake'})),
 ...[0,6.4,12.8,19.2,25.6].map((d,i)=>({id:'TN'+(i+1),s:turnFrom+4+d,group:'turn'})),
 {id:'RS1',x:-26,group:'rear'},{id:'RS2',x:-19.6,group:'rear',fork:true},
 ...docks.flatMap(d=>[4.3,-.4,-5].map((o,i)=>({id:d.id+'-'+(i+1),x:d.x+o,group:d.id,side:d.side}))),
 {id:'FS1',x:18.6,group:'front',fork:true},{id:'TR1',x:25.4,group:'transfer'},{id:'TR2',x:30.4,group:'transfer'},{id:'TR3',x:35.4,group:'transfer'},
 {id:'LA1',x:39.5,group:'launch'},{id:'LA2',x:41.8,group:'launch'}
]
// ---- Proximity switches: a train's ends and its place in every block.
export const sensors=[
 {id:'PX1',s:brakeRun.from+3,label:'BRAKE ENTRY',block:'brake'},{id:'PX2',s:brakeRun.slow,label:'BRAKE SPEED',block:'brake'},{id:'PX3',s:marks.brake+nose-.4,label:'BRAKE STOP',block:'brake'},{id:'PX4',s:L+sAt(-24)-L,label:'REAR SWITCH ENTRY',block:'brake'},
 ...docks.flatMap(d=>[{id:'PX-'+d.id+'A',x:d.x+4.1,side:d.side,label:d.name+' SLOW',block:d.id},{id:'PX-'+d.id+'B',x:d.x+nose-.35,side:d.side,label:d.name+' STOP',block:d.id}]),
 {id:'PX13',x:23,label:'TRANSFER ENTRY',block:'transfer'},{id:'PX14',x:37.6,label:'TRANSFER CLEAR',block:'transfer'},
 {id:'PX15',s:marks.launch+nose-.35,label:'LAUNCH POSITION',block:'launch'},{id:'PX16',s:launch.home-.75,label:'CATCH CAR HOME',block:'launch',car:true},
 {id:'PX17',s:launch.off-30,label:'LAUNCH SPEED 1',block:'launch'},{id:'PX18',s:launch.off,label:'LAUNCH SPEED 2',block:'launch'},{id:'PX19',s:launchFins.to,label:'LAUNCH TRACK CLEAR',block:'launch'},
 {id:'PX20',s:top,label:'TOWER TOP',block:'tower'}
]
for(const e of [...tyreSets,...sensors]){e.s??=sAt(e.x);e.x??=frame(e.s).p[0]}
export const carS=s=>Array.from({length:CARS},(_,c)=>s+carOffset(c))
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
export const pressOn=(s,v)=>carS(s).reduce((a,c)=>a+press(c,v),0)/CARS
// Speeds in m/s of what the tires drive; estimates that give the published
// 1,400 riders an hour with four trains.
export const speeds={dock:1.7,out:2.7,turn:4.2,creep:.45,jog:.5,shunt:.6,run:6.6}
// What holds a train back: rolling on its wheels, more the harder the track
// presses on them, and the air. Set so that a launch at 128 mph goes over the
// top at a walk to a run, as rollbacks on calm days show it did.
export const drag={roll:.022,air:3.1e-4}
// What a magnet does on a moving fin: nothing at rest, most at one speed (vc),
// less again above it. k: m/s2 with the whole train over fins, estimates: a
// train is down to the tires' speed at the foot of the hill, with 1.3 g on the
// riders at most, and one that rolls back stops about half way along the launch.
export const magnets={launch:{k:14,vc:22},hill:{k:13,vc:20}}
export const eddy=(m,v)=>{const r=Math.abs(v)/m.vc;return 2*m.k*r/(1+r*r)}
