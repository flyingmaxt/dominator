// Iron Menace's modelled track: the final brake run, the drop into the
// station, the station, the chain lift, the crest with its holding brake and
// the 95° drop down to the start of the omitted course. DOM-free.
//
// Published: 2,169 ft of track, 160 ft lift (161.67 ft maximum), a 152 ft
// drop at 95°, 64 mph, a chain lift, a holding brake right at the top of the
// lift with no long curve before it, 2 trains of 3 cars seating 7 across.
// From photographs: the brake run comes into the rear of the station from
// higher ground and the lift leaves the front. Radii, lengths, the lift angle
// and every height below that is not one of those figures are estimates (see
// REALISM.md).
//
// Coordinates: x along the ride (the train runs +x through the station and
// up the lift), y up from grade, z to the right of a rider facing the lift
// (+z is the exit side, -z the load side). s is metres along the track.
export const FT=.3048
export const P=2.2             // platform deck above grade (estimate)
export const RAIL=P-.55        // top of the running rails in the station (estimate)
export const CARS=3,SEATS=7
export const CAR=2.55          // car pitch (estimate from station photos)
export const SEAT=.62          // seat pitch across a row (estimate)
export const seatZ=i=>(i-3)*SEAT
export const rowOffset=r=>(1-r)*CAR   // car r's centre ahead of the train centre; r=0 is the front car
export const trainLength=CARS*CAR
export const crestY=161.67*FT-.3      // top of rails at the hold brake (49.28 m maximum height)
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
// The final brake run, level, about 5.6 m above the station rails.
export const brakeY=RAIL+5.75
const dip=14*deg,dipR=60,liftR=25,liftA=45*deg,lipR=7,dropA=95*deg
start(-100,brakeY,0)
add(42,0,'brake run')
add(dipR*dip,-1/dipR,'descent')
const fall=brakeY-RAIL-2*dipR*(1-Math.cos(dip))
add(fall/Math.sin(dip),0,'descent')
add(dipR*dip,1/dipR,'descent')
add(11-cx,0,'station')                 // the approach and the station, level
export const stationEnd=11
add(liftR*liftA,1/liftR,'lift')
const top=crestY-liftR*(1-Math.cos(liftA))
add((top-cy)/Math.sin(liftA),0,'lift')
add(liftR*liftA,-1/liftR,'crest')
export const holdStartX=cx
add(6,0,'hold')
export const lipS=len
add(lipR*dropA,-1/lipR,'drop')
export const dropEndY=4
add((cy-dropEndY)/Math.sin(dropA),0,'drop')
export const L=len                     // modelled track length
export const courseLength=totalLength-L // the omitted course, drop to brake run
const near=(a,b)=>Math.abs(a-b)<1e-6
// Position and pitch at s (clamped to the modelled track).
export function at(s){
 s=Math.max(0,Math.min(L,s))
 let i=0
 while(i<segs.length-1&&segs[i+1].s0<=s)i++
 const g=segs[i],d=s-g.s0
 if(!g.k)return {x:g.x0+d*Math.cos(g.a0),y:g.y0+d*Math.sin(g.a0),a:g.a0,seg:g.name}
 const a=g.a0+g.k*d
 return {x:g.x0+(Math.sin(a)-Math.sin(g.a0))/g.k,y:g.y0-(Math.cos(a)-Math.cos(g.a0))/g.k,a,seg:g.name}
}
// s of a point on a level or rising stretch by its x (bisection).
export function sAt(x,from=0,to=lipS){
 let a=from,b=to
 for(let k=0;k<60;k++){const m=(a+b)/2;if(at(m).x<x)a=m;else b=m}
 return (a+b)/2
}
export const segments=segs
// Marks and zones (s of the train centre unless noted). All are estimates
// placed on the reconstructed layout.
export const marks={
 br1:sAt(-87),        // block brake stop
 br2:sAt(-66),        // final brake stop: the next train waits here
 table:sAt(-16),      // transfer table centre
 station:sAt(0),      // load and unload position
 hold:lipS+2          // hold brake: the front car over the edge
}
export const zones={
 br1:[sAt(-98),sAt(-81)],
 br2:[sAt(-79),sAt(-58.5)],
 descent:[sAt(-58.5),sAt(-20.4)],
 table:[sAt(-20.4),sAt(-11.6)],
 approach:[sAt(-11.6),sAt(-9.6)],
 station:[sAt(-9.6),sAt(15)],
 chain:[sAt(14),0],
 hold:[sAt(holdStartX-12),lipS+4.5]
}
zones.chain[1]=zones.hold[0]+1.5
// PLC blocks along the track. A block is occupied while any car is in it.
export const blocks=[
 {id:'br1',name:'Block brake',from:0,to:zones.br2[0]},
 {id:'br2',name:'Final brake',from:zones.br2[0],to:zones.table[0]},
 {id:'station',name:'Station',from:zones.table[0],to:zones.station[1]},
 {id:'lift',name:'Lift',from:zones.station[1],to:zones.hold[0]},
 {id:'hold',name:'Holding brake',from:zones.hold[0],to:lipS+8},
 {id:'course',name:'Course (not modelled)',from:lipS+8,to:L}
]
// Car centres of a train at s, front first.
export const carS=s=>[0,1,2].map(r=>s+rowOffset(r))
// Speeds (m/s): estimates fitted to the published 1:30 ride time.
export const speeds={chain:3.2,tyre:4.5,creep:.7,station:1.8,brakeEntry:11.5}
export const g=9.81
// The drop's pull: the mean of the cars' slopes.
export const slope=s=>carS(s).reduce((a,c)=>a+Math.sin(at(c).a),0)/CARS
// Trains leave the model at the bottom of the drop and come back into it at
// the start of the brake run. Expected time on the omitted course (s): from
// the drop's speed down to the brake run entry.
export function courseTime(v0){return 2*courseLength/(v0+speeds.brakeEntry)}
export function check(){return near(at(marks.station).x,0)}
