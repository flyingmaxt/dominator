// Ka's station in numbers: platforms, queue decks, the two bridges over the
// tracks, stairs, the booth, and who stands where. DOM-free.
//
// Measured in the scan: a gabled roof 28.4 m long with a raised strip along
// its middle, seven frames 4.36 m apart; floors 1.76 m over the ground on both
// sides, out to 12.3 m from the middle line; a floor 2.7 m wide and 4.03 m up
// across the front and one like it at the rear; a landing at 4.6 m before the
// booth with a few steps at either end; the stairs outside.
// From two photographs, one of the hall's inside, one of its front, whose
// cameras are solved against that scan: the columns, the booth right under
// the front gable with its floor at 4.6 m, its doorway and its sill; the
// stairs from the middle platform, in three short flights round the booth's
// corner; the fences along the middle platform; and the crew's panel at its
// edge between the first two rows of the train in front. The player's
// photographs of the launch panel put it next to that doorway, against the
// wall below the window that looks down the launch.
// Photographs: the line waits along both outer sides and boards from there;
// everybody gets off to the platform between the tracks and leaves up the
// stairs at its front. The panel counts LEFT and RIGHT as somebody sees them
// who faces the launch.
// Estimates: which way the line walks from the rear bridge to the decks, the
// openings in the fences, and that the other three panels of the platform
// stand to their trains as the one in the photograph does.
import {P,LANE,ROWS,SEATS,docks,rowOffset,ground,seatZ} from './track.js'
import {box} from './desk.js'
export const UP=4.03,HIGH=4.6,REAR=4.1     // the front bridge's floor, the booth's and the landing's before it, the rear bridge's
export const station={
 P,front:13.5,rear:-14.2,
 roof:{x0:-15.26,x1:13.12,half:9.95,eaves:5.1,shoulder:[3.45,7.42],lantern:[4.2,8.85],ridge:10.2},
 porch:{x1:14.57,half:2.27,z:.16,y:7.2},
 middle:4.66,inner:6.54,gate:7.15,wait:7.62,lane:8.8,aisle:11.15,deck:12.3,      // distances from the middle line: platform edges, gates, the lanes' ends, queue deck
 gateW:.62,
 // The fences on the middle platform and the openings riders leave by.
 fence:{z:3.0,gaps:[9.3,5.35,1.15,-3.2,-7.6,-12],w:1.15},
 bridge:{front:{x0:13.95,x1:16.65,z0:-7.4,z1:13.6},rear:{x0:-17.2,x1:-14.9,z0:-13.4,z1:12}},
 booth:{x0:11.7,x1:13.85,z0:-1.9,z1:2.05,floor:HIGH,height:2.5,door:{z:-1.15,w:1.1}},
 landing:{x0:13.85,x1:15.1,z0:-3.5,z1:0},
 // The launch panel's middle, and where its operator stands.
 desk:{x:13.42,z:.05},console:{x:12.72,z:.05,face:Math.PI/2},
 grouper:{x:-15.4,z:9.3},
 thumbsOut:true,
 // What stands on the middle platform: bins for loose articles, two black
 // cabinets by the stairs' foot (photograph), trash cans.
 bins:[-9.2,-1.9],cabinets:[[6.95,.98],[7.75,.98]],table:[10.3,-2.5],
 // The panel of a place stands at the edge of the middle platform between
 // rows 1 and 2, and so does one of its two operators.
 panelX:4.4,panelZ:4.33
}
station.things=[...station.bins.map(x=>({x,z:-.2,hx:1.2,hz:.23})),...station.cabinets.map(([x,z])=>({x,z,hx:.23,hz:.23})),{x:station.table[0],z:station.table[1],hx:.3,hz:.2}]
// The roof's columns, by both platforms' edges.
export const columns={x:[-14.2,-9.84,-5.44,-1.07,3.3,7.62,11.95],inside:3.23,outside:9.07}
// ---- Stairs: along x or z from foot to top.
const flight=(foot,top,w,n0)=>{const l=Math.hypot(top[0]-foot[0],top[1]-foot[1]),h=top[2]-foot[2],n=n0??Math.max(2,Math.round(h/.172));return {foot,top,w,l,n,h:h/n,g:l/n,ux:(top[0]-foot[0])/l,uz:(top[1]-foot[1])/l}}
const g=(x,z)=>Math.round(ground(x,z)*100)/100
// Landings between the flights.
export const landings={
 a:{x0:10.5,x1:11.65,z0:-1.1,z1:.5,y:3.12},b:{x0:10.5,x1:11.65,z0:1.3,z1:3.02,y:3.6},walk:{x0:12.33,x1:13.95,z0:2.12,z1:3.02,y:UP},
 exit:{x0:19.5,x1:21,z0:12,z1:15.05,y:1.8},view:{x0:18.4,x1:20.3,z0:8.9,z1:11.6,y:3},
 left:{x0:13.1,x1:17,z0:-11,z1:-9.2,y:2.7},line:{x0:-23.4,x1:-21.7,z0:6.1,z1:10.3,y:1.72}
}
const {a,b,walk,exit,view,left,line}=landings
export const stairs={
 // From the middle platform to the front bridge: up, round the corner, up.
 out:flight([8.1,-.3,P],[a.x0,-.3,a.y],1.5),out2:flight([11.07,a.z1,a.y],[11.07,b.z0,b.y],1.1),out3:flight([b.x1,2.57,b.y],[walk.x0,2.57,UP],.88),
 // Off the front bridge to the ground on the right.
 down:flight([exit.x0,12.68,exit.y],[15.7,12.68,UP],1.3),down2:flight([16.2,14.38,g(16.2,14.38)],[exit.x0,14.38,exit.y],1.3),
 view:flight([view.x0,9.7,view.y],[16.65,9.7,UP],1.4),
 // Up to the booth's landing from both sides.
 near:flight([14.5,.8,UP],[14.5,0,HIGH],1.15),far:flight([14.5,-4.3,UP],[14.5,-3.5,HIGH],1.15),
 // From the left deck to the front bridge and to the ground.
 leftUp:flight([11.7,-10.4,P],[left.x0,-10.4,left.y],1.25),leftOn:flight([15.1,left.z1,left.y],[15.1,-7.4,UP],2.5),leftDown:flight([21.1,-10.1,g(21.1,-10.1)],[left.x1,-10.1,left.y],1.6),
 // The line comes up to the rear bridge.
 up0:flight([-18.6,9.5,g(-18.6,9.5)],[line.x1,9.5,line.y],1.5),up:flight([line.x1,7.1,line.y],[-17.2,7.1,REAR],1.9),
 // And from there down to the two queue decks.
 right:flight([-11.3,11.1,P],[-14.9,11.1,REAR],1.7),left:flight([-11.3,-11.1,P],[-14.9,-11.1,REAR],1.7)
}
const on=(f,x,z)=>{const u=(x-f.foot[0])*f.ux+(z-f.foot[1])*f.uz,v=(x-f.foot[0])*f.uz-(z-f.foot[1])*f.ux;return u>=0&&u<=f.l&&Math.abs(v)<=f.w/2+.1?f.foot[2]+Math.min(f.n,Math.floor(u/f.g)+1)*f.h:null}
// The front bridge ends in the stairs down from it.
const {front,rear}=station.bridge,cut={x0:stairs.down.top[0],x1:front.x1,z0:exit.z0,z1:front.z1}
export const floors=[
 {...station.landing,y:HIGH},{...station.booth,y:HIGH},
 {...front,z1:cut.z0,y:UP},{...front,x1:cut.x0,z0:cut.z0,y:UP},{...rear,y:REAR},
 ...Object.values(landings)
]
const flat=[...floors,{x0:station.rear,x1:station.front,z0:-station.deck,z1:station.deck,y:P}]
// Height of the floor under somebody.
export function levelAt(x,z){
 for(const f of Object.values(stairs)){const y=on(f,x,z);if(y!=null)return y}
 for(const f of flat)if(x>=f.x0&&x<=f.x1&&z>=f.z0&&z<=f.z1)return f.y
 return ground(x,z)
}
export const inBooth=(x,z)=>{const b=station.booth;return x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1}
// ---- The eight on the platforms: at each place one on the middle platform,
// with the panel, and one on the side where guests get on.
export const rowX=(d,r)=>d.x+rowOffset(r)
export const crewSpots=docks.flatMap(d=>[
 {dock:d.i,post:'panel',x:d.x+station.panelX,z:d.side*(station.panelZ-.55),heading:d.side>0?0:Math.PI},
 {dock:d.i,post:'gates',x:rowX(d,0)-.49,z:d.side*(station.inner+.3),heading:d.side>0?Math.PI:0}
])
station.crew=crewSpots
station.panels=Object.fromEntries(docks.map(d=>[d.id,{at:{x:d.x+station.panelX,z:d.side*station.panelZ},spot:{x:d.x+station.panelX,z:d.side*(station.panelZ-.55)},watch:d.side>0?0:Math.PI,name:d.name}]))
// What the panel and its small box take of the platform's edge, along x. The
// operator's left is toward the launch on the right side, away on the left.
export const panelSpan=d=>{const x=d.x+station.panelX,a=box.W/2000+.02,b=-(box.side.x-box.side.W/2)/1000+.02;return d.side>0?[x-a,x+b]:[x-b,x+a]}
// Seats next to somebody on the middle platform and on the outer one, and
// where they stand by them: beside the panel where it is in the way.
export const nearSeat=(d,post)=>(post==='panel')===(d.side>0)?0:1
export const seatsOf=(d,post)=>Array.from({length:ROWS},(_,r)=>r*SEATS+nearSeat(d,post))
export const seatSpot=(d,k,post)=>{
 let x=rowX(d,Math.floor(k/SEATS))+.1
 if(post==='panel'){const [a,b]=panelSpan(d);if(x>a-.26&&x<b+.26)x=x<(a+b)/2?a-.26:b+.26}
 return {x,z:d.side*(LANE+(post==='panel'?-1.3:1.24))}
}
export const seatPlace=(d,k)=>({x:rowX(d,Math.floor(k/SEATS)),z:d.side*LANE+seatZ(k%SEATS)})
// ---- Guests' ways. The head of the line is at the top of the rear stairs,
// where the grouper sends them to a side.
export const entry=[-16.3,7.1]
export const laneSpot=(d,r,i)=>({x:rowX(d,r)+(i%2?.2:-.2),z:d.side*(station.wait+.1+(i>>1)*.62)})
// Into a lane past the roof's column where one stands at its end.
const past=x=>{const c=columns.x.find(c=>Math.abs(c-x)<.34);return c==null?x:c+(x<c?-.36:.36)}
export function wayIn(d,r,sway){
 const z=d.side*(station.aisle-.45+.6*sway),x=rowX(d,r),s=d.side>0?stairs.right:stairs.left
 return [...(d.side>0?[[-16+.4*sway,9.4]]:[[-16+.4*sway,5.4],[-16+.4*sway,-9.6]]),[s.top[0]-.5,s.top[1]],[s.foot[0]+.25,s.foot[1]],[x,z],[past(x),d.side*(columns.outside+.3)],[past(x),d.side*(station.lane-.05)]]
}
// Off to the middle, through an opening in the fence, up the three flights
// round the booth's corner, over the bridge and down.
export function wayOut(d,x,sway){
 const k=d.side,g=station.fence.gaps.reduce((a,b)=>Math.abs(b-x)+(b<x?0:.4)<Math.abs(a-x)+(a<x?0:.4)?b:a),q=g-.3+.6*sway,o=stairs
 return [[q,k*(3.85+.35*sway)],[q,k*2.5],...(k>0?[[Math.min(q,5.4+.4*sway),k*(1.9+.5*sway)],[5.4+.4*sway,-.1-.3*sway]]:[...(q<6?[[Math.min(q+1,6.2),k*(1.5+.7*sway)]]:[]),[7,k*(1.2-.5*sway)]]),
  [o.out.foot[0]-.2,-.55+.5*sway],[o.out.top[0]+.35,-.55+.5*sway],[10.95+.24*sway,.2],[10.95+.24*sway,b.z0+.3],[b.x1-.25,2.45+.24*sway],[o.out3.top[0]+.2,2.45+.24*sway],
  [15.5+.7*sway,2.6+.4*sway],[15.2+.25*sway,11.6],[o.down.top[0]-.05,12.45+.45*sway],[exit.x0+.15,12.45+.45*sway],[20+.5*sway,13.5],[exit.x0+.1,14.15+.45*sway],[o.down2.foot[0]-.3,14.15+.45*sway],[15.3,17],[31,18],[40,24]]
}
// Back from a gate to the rear bridge and down the stairs the line came up.
export function wayBack(d,r){const x=rowX(d,r),s=d.side>0?stairs.right:stairs.left,u=stairs.up,v=stairs.up0;return [[past(x),d.side*(station.lane+.1)],[past(x),d.side*(columns.outside+.35)],[x,d.side*(station.aisle+.25)],[s.foot[0]+.25,s.foot[1]],[s.top[0]-.5,s.top[1]],...(d.side>0?[]:[[-15.4,-9.6],[-15.4,5.4]]),[-16.6,7.7],[u.top[0],7.7],[u.foot[0]-.4,7.7],[-22.4,9.9],[v.top[0],9.9],[v.foot[0]+.5,9.9],[-17.7,14],[-20,17.5]]}
