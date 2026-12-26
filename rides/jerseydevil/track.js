// Jersey Devil Coaster's track as the ride uses it: the measured lap
// (course.js) with its places, blocks and the equipment on the rail. DOM-free.
//
// Published (park, RCDB, Rocky Mountain Construction): 3,000 ft of single box
// rail, 130 ft high, a 122 ft drop at 87 degrees, 58 mph, three inversions,
// four trains of 12 riders in single file, loaded while they roll through the
// station. Measured: this lap is 2,961 ft long, 127 ft at the top of the rail,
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
// The deck: the rail stands 12 cm out of it (the shadow of the roof's end
// across deck, rail and edge board in the front-seat video, REALISM.md).
export const P=RAIL-.12
// ---- The storage bays. The straight behind the station is a table: it slides
// north on beams in the pad and lines up with one of the four bays of the
// maintenance building, one for each train (the player; their front-seat video
// shows the four openings with a rail in each, the back-seat one the building's
// long wall right beside the walkway of the brake run).
export const table={x0:-15.9,x1:-30.5,lanes:[3.5,5.6,7.7,9.8],speed:.22}
// Every opening has a roll-up door of its own on the front (the player): up is
// how long it takes to go all the way.
export const bay={x:-30.6,x1:-51.6,z0:2,z1:11.15,eaves:4.95,ridge:6.2,door:{w:1.35,y0:2.42,y1:4.27,up:7}}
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
 station:17.4,                          // x of the nose: past the front of the platform, its last car across from the booth (the back-seat video, 8 to 11 s)
 entry:-16.4                            // x of the nose: behind the platform
}
// The stretch of the platform where the contacts beside the rail let the
// restraints go, car by car, and where the bar has to be down again.
export const release={from:-14.1,to:-6.3}
export const zones={
 station:[sAt(-15.2),sAt(18.2)],lift:[sAt(18.2),crestS+half],course:[crestS+half,603],
 block:[603,625.8],course2:[625.8,837.5],brakes:[837.5,865.8],prestation:[865.8,L+sAt(-15.2)]
}
export const gap=3.4                    // kept between two trains on the station tires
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
 block:zones.block[1]-1.2-half,brakes:zones.brakes[1]-1.2-half,
 turn:wrap(sAt(-31))-half             // on the three brakes before the transfer table
}
// ---- On the rail, each one counted and placed in the front-seat video (block
// brake 74.2 to 76.7 s, final brakes 93.9 to 101.9 s, transfer table 107.4 to
// 119 s, station 119 to 134 s). Only eleven drive tires turn the whole ride:
// motorcycle tires in slots in the rail's top, four on the transfer table and
// seven in the station, far enough apart that every train always stands on one
// or two. From the final brakes round the turn it rolls downhill by itself. The
// brakes are long aluminum boxes that come up against the plate under each car.
const run=(a,n,step)=>Array.from({length:n},(_,i)=>a+i*step),onRail=(l,id,more)=>l.map((s,i)=>({id:id+(i+1),s:wrap(s),...more}))
export const tires=[
 ...onRail([-28.95,-27.05,-20.5,-19.06].map(sAt),'P',{set:'pre'}),
 ...onRail([-13.3,-10.25,-3.95,-1.05,3.6,10.7,17.1].map(sAt),'S',{set:'station'})
]
// Where the turn's free run begins and ends: a train is held as long as one of
// its cars is over the final brakes, and again by the three before the table.
export const freeRun=[865.4,wrap(sAt(-33.5))]
export const brakes=[
 ...onRail([...run(604.3,7,1.45),...run(615.6,3,1.45),...run(622.1,3,1.45)],'BB',{area:'block'}),
 ...onRail([...run(838.3,6,1.45),...run(847.5,4,1.45),854.85,...run(860.2,4,1.5)],'FB',{area:'brakes'}),
 ...onRail(run(sAt(-32.95),3,.95),'TB',{area:'turn'}),
 ...onRail([-25.96,-24.4,-17.2].map(sAt),'PB',{area:'prestation'}),
 ...onRail([-8.3,2.5].map(sAt),'SB',{area:'station'})
]
// Proximity switches in pairs, A and B, for the two controllers. group: the
// block they report for on the screen.
export const sensors=[
 ['ST1',sAt(-14.75),'station'],['ST2',sAt(-7.5),'station'],['ST3',sAt(-5.3),'station'],['ST4',sAt(9.9),'station'],['ST5',sAt(16.3),'station'],
 ['LF1',sAt(18.9),'lift'],['LF2',47,'lift'],['LF3',68,'lift'],['LF4',crestS-9,'lift'],['LF5',crestS-1.5,'lift'],['LF6',crestS+3.5,'lift'],
 ['CR1',crestS+16,'course'],['CR2',597.5,'course'],
 ['BB1',602.6,'block'],['BB2',614.4,'block'],['BB3',620.3,'block'],['BB4',625.9,'block'],
 ['CR3',633,'course2'],['CR4',834,'course2'],
 ['BR1',837.2,'brakes'],['BR2',846.55,'brakes'],['BR3',857.4,'brakes'],['BR4',865.7,'brakes'],
 ['PS1',867.5,'prestation'],['PS2',876,'prestation'],['PS3',wrap(sAt(-30.54)),'prestation'],['PS4',wrap(sAt(-30.05)),'prestation'],['PS5',wrap(sAt(-23.4)),'prestation'],['PS6',wrap(sAt(-16.25)),'prestation']
].map(([id,s,group])=>({id,s,group}))
// Speeds in m/s: through the station from the video (a car every 3.0 to 3.3 s),
// the chain and the way home from the front seat. The tires bring a train to
// the chain at 1.2 m/s, and the chain takes it at that; it comes up to its full
// speed once the last car is off the last tire (front seat 11 to 26 s, back
// seat 11 to 26 s). With no train near it only turns over slowly (the player).
export const speeds={creep:.4,idle:.25,launch:1.2,lift:2.6,top:1.6,turn:3.2,pre:1.35,brakes:4.1,blockOut:5.6,jog:.4}
export const g=9.81
export const at=s=>{const p=frame(wrap(s)).p;return {x:p[0],y:p[1],z:p[2]}}
export const slope=s=>carS(s).reduce((a,c)=>a+rise(c),0)/CARS
// Fitted to the times of the whole lap in the front-seat video, with the
// height of the rail as measured.
export const drag={roll:.02,air:1.13e-3}
