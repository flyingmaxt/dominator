// Jersey Devil Coaster's track as the ride uses it: the measured lap
// (course.js) with its places, blocks and the equipment on the rail. DOM-free.
//
// Published (park, RCDB, Rocky Mountain Construction): 3,000 ft of single box
// rail, 130 ft high, a 122 ft drop at 87 degrees, 58 mph, three inversions,
// four trains of 12 riders in single file, loaded while they roll through the
// station. Measured: this lap is 2,957 ft long, 127 ft at the top of the rail,
// and its fastest place 57 mph (survey.js; REALISM.md).
//
// Where things stand comes from New Jersey's aerial photographs of 2020 and
// 2025 and the player's two 4K videos: the front seat of the whole lap, and the
// ride from outside with a train being unloaded. The names of the blocks, and
// that every sensor is a pair A and B, are those of the player's photograph of
// Stunt Pilot's screen, a sister ride with the same control maker.
//
// Coordinates: x along the station in the direction the train leaves (west), y
// up from the ground, z to a rider's right (+z the unload side, north; -z the
// load side, south); zero is the middle of the station. s: meters along the
// rail from 23 m before it.
import {L,frame,rise,wrap} from './course.js'
export {L,frame,rise,wrap}
export const FT=.3048
export const CARS=12,ROWS=12,SEATS=1
// Car to car: the 4K platform view gives 1.2 to 1.25 m by the size of the
// people, and the train's 13 pairs of wheels have to stand on the table.
export const PITCH=1.2
export const half=CARS*PITCH/2+.2       // from the train's middle to its nose and its tail
export const carOffset=c=>(CARS/2-.5-c)*PITCH
export const carS=s=>Array.from({length:CARS},(_,c)=>s+carOffset(c))
// The box rail: 15.5 in wide (published); its depth, its overhanging top and
// the half width under that from the off-ride video's side views, scaled by
// the cars.
export const beam={w:.394,h:.38,lip:.09,web:.158}
const s0=(()=>{let a=15,b=30;for(let k=0;k<50;k++){const m=(a+b)/2;if(frame(m).p[0]<0)a=m;else b=m}return a})()
export const sAt=x=>s0+x
export const xAt=s=>s>L/2?s-L-s0:s-s0   // along the station and the straight behind it
export const RAIL=frame(sAt(0)).p[1]
export const P=RAIL+.03                 // the deck: level with the top of the rail
// ---- The storage bays. The straight behind the station is a table: it slides
// north on beams in the pad and lines up with one of the four bays of the
// maintenance building, one for each train (the player; their front-seat video
// shows the four openings with a rail in each, the back-seat one the building's
// long wall right beside the walkway of the brake run).
export const table={x0:-15.9,x1:-30.5,lanes:[3.5,5.6,7.7,9.8],speed:.22}
export const bay={x:-30.6,x1:-51.6,z0:2,z1:11.15,eaves:4.95,ridge:6.2,door:{w:1.35,y0:2.42,y1:4.27}}
export const onTable=-23.2              // x of a train's middle, all of it on the table
// The frame of car c of a train: on the main track, or on the table and the
// storage tracks (t.lane: how far the table is over; t.back: how far the train
// is behind its place on the table).
export function carFrame(t,c){
 const s=t.s+carOffset(c)
 if(!t.lane&&!t.back)return frame(s)
 return {p:[xAt(t.s)+carOffset(c)-(t.back||0),RAIL,t.lane||0],t:[1,0,0],u:[0,1,0]}
}
// ---- Places, s of the rail unless they say x.
export const chainStart=44.6            // the slot in the rail where the chain comes up
export const crestS=(()=>{let b=90;for(let s=85;s<105;s+=.05)if(frame(s).p[1]>frame(b).p[1])b=s;return b})()
export const crestY=frame(crestS).p[1]
export const chainEnd=crestS-.6
export const holds={
 station:14.4,                          // x of the nose: the end of the platform
 entry:-16.4                            // x of the nose: behind the platform
}
// The stretch of the platform where the contacts beside the rail let the
// restraints go, car by car, and where the bar has to be down again.
export const release={from:-14.1,to:-6.3}
export const zones={
 station:[sAt(-15.2),sAt(17.2)],lift:[sAt(17.2),crestS+half],course:[crestS+half,603],
 block:[603,625.6],course2:[625.6,839.5],brakes:[839.5,861.5],prestation:[861.5,L+sAt(-15.2)]
}
export const gap=3.8                    // kept between two trains on the station tires
export const blocks=[
 {id:'station',name:'Station',from:zones.station[0],to:zones.station[1]},
 {id:'lift',name:'Lift',from:zones.lift[0],to:zones.lift[1]},
 {id:'course',name:'Course 1',from:zones.course[0],to:zones.course[1]},
 {id:'block',name:'Block Brake',from:zones.block[0],to:zones.block[1]},
 {id:'course2',name:'Course 2',from:zones.course2[0],to:zones.course2[1]},
 {id:'brakes',name:'Brakes',from:zones.brakes[0],to:zones.brakes[1]},
 {id:'prestation',name:'Prestation',from:zones.prestation[0],to:zones.prestation[1]}
]
// Where a held train stands (s of its middle).
export const marks={
 station:sAt(holds.station)-half,entry:L+sAt(holds.entry)-half,
 block:zones.block[1]-1.2-half,brakes:zones.brakes[1]-1.2-half
}
// ---- On the rail, as in the front-seat video. The drive tires are motorcycle
// tires that stand in slots in its top, all the way from the final brakes to
// the foot of the lift; between them, in slots of their own, the brakes: long
// aluminum boxes that come up against the plate under each car.
const run=(a,b,step)=>{const n=Math.round((b-a)/step);return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)}
export const tires=[
 ...run(841,860.5,2.4).map((s,i)=>({id:'B'+(i+1),s,set:'brakes'})),
 ...run(863.6,888.4,2.25).map((s,i)=>({id:'U'+(i+1),s,set:'turn'})),
 ...run(-31.6,-17,1.85).map((x,i)=>({id:'P'+(i+1),s:wrap(sAt(x)),set:'pre'})),
 ...run(-14.6,16.4,1.55).map((x,i)=>({id:'S'+(i+1),s:sAt(x),set:'station'})),
 ...run(18,20.6,1.3).map((x,i)=>({id:'L'+(i+1),s:sAt(x),set:'launch'})),
 ...run(605,624.6,2.45).map((s,i)=>({id:'K'+(i+1),s,set:'block'}))
]
export const brakes=[
 ...run(604.2,618.6,2.4).map((s,i)=>({id:'BB'+(i+1),s,area:'block'})),
 ...run(840.2,857,2.4).map((s,i)=>({id:'FB'+(i+1),s,area:'brakes'})),
 ...run(864.75,887.25,2.25).map((s,i)=>({id:'TB'+(i+1),s,area:'turn'})),
 ...run(-30.68,-19.7,1.83).map((x,i)=>({id:'PB'+(i+1),s:wrap(sAt(x)),area:'prestation'}))
]
// Proximity switches in pairs, A and B, for the two controllers. group: the
// block they report for on the screen.
export const sensors=[
 ['ST1',sAt(-14.9),'station'],['ST2',sAt(-6.3),'station'],['ST3',sAt(3.2),'station'],['ST4',sAt(11.2),'station'],['ST5',sAt(14.4),'station'],
 ['LF1',sAt(18.6),'lift'],['LF2',47,'lift'],['LF3',68,'lift'],['LF4',crestS-9,'lift'],['LF5',crestS-1.5,'lift'],['LF6',crestS+3.5,'lift'],
 ['CR1',crestS+16,'course'],['CR2',597.5,'course'],
 ['BB1',603.4,'block'],['BB2',611,'block'],['BB3',618,'block'],['BB4',624.4,'block'],
 ['CR3',633,'course2'],['CR4',834,'course2'],
 ['BR1',839.9,'brakes'],['BR2',847.5,'brakes'],['BR3',854.5,'brakes'],['BR4',860.3,'brakes'],
 ['PS1',864.6,'prestation'],['PS2',876,'prestation'],['PS3',887,'prestation'],['PS4',wrap(sAt(-29.8)),'prestation'],['PS5',wrap(sAt(-23)),'prestation'],['PS6',wrap(sAt(-16.4)),'prestation']
].map(([id,s,group])=>({id,s,group}))
// Speeds in m/s: through the station from the video (a car every 3.0 to 3.3 s),
// the chain and the way home from the front seat.
export const speeds={creep:.4,launch:2.3,lift:2.6,top:1.6,turn:3.2,pre:1.35,brakes:4.1,blockOut:5.6,jog:.4}
export const g=9.81
export const at=s=>{const p=frame(wrap(s)).p;return {x:p[0],y:p[1],z:p[2]}}
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
// Fitted to the times of the whole lap in the front-seat video, with the
// height of the rail as measured.
export const drag={roll:.02,air:1.13e-3}
