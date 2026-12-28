// Ka's station in numbers: platforms, queue decks, the two bridges over the
// tracks, stairs, the booth, and who stands where. DOM-free.
//
// Measured in the scan: a gabled roof 34 m long and 20.4 m wide with a raised
// strip along its middle; floors 1.76 m over the ground outside the tracks on
// both sides; a floor 3 m wide and 4 m up across the front, from the left
// track over the right one and on to the right, and one like it at the rear.
// Photographs: the line waits along both outer sides and boards from there;
// everybody gets off to the platform between the tracks and leaves up the
// stairs at its front; the booth is upstairs at the front, behind big windows.
// The panel counts LEFT and RIGHT as somebody sees them who faces the launch.
// Estimates: where the stairs of the two decks stand, the gates' line, and
// how the booth sits between the front stairs and the left track.
import {P,LANE,ROWS,SEATS,docks,rowOffset,ground,seatZ} from './track.js'
export const UP=3.96                       // the bridges' floor and the booth's
export const station={
 P,front:12.6,rear:-12.6,
 roof:{x0:-17.3,x1:16.7,half:10.2,eaves:4.95,shoulder:[4.2,7.15],lantern:[4.4,8.85],ridge:10.2},
 middle:4.66,inner:6.54,gate:8.55,wait:9.0,aisle:11.3,deck:13.4,      // distances from the middle line: platform edges, gates, queue deck
 gateW:.62,
 bridge:{front:{x0:15.1,x1:18,z0:-8.6,z1:14.6},rear:{x0:-16.7,x1:-13.7,z0:-13.4,z1:13.4}},
 booth:{x0:11.9,x1:15,z0:-3.7,z1:.6,floor:UP,height:2.75,door:{x:12.75,w:.9}},
 landing:{x0:11.75,x1:15.1,z0:.7,z1:3.3},
 // The launch panel's middle, and where its operator stands.
 desk:{x:14.12,z:-1.55},console:{x:13.5,z:-1.55,face:Math.PI/2},
 grouper:{x:-14.4,z:9.2},
 thumbsOut:true,
 // The panel of a place stands at the edge of the middle platform, by the
 // front of its train, and so does one of its two operators.
 panelX:3.1,panelZ:4.3
}
// The roof's columns, by both platforms' edges.
export const columns={x:[-12.2,-6.1,-.08,5.95,12.1],inside:3.75,outside:10}
// ---- Stairs: along x or z from foot to top.
const flight=(foot,top,w)=>{const l=Math.hypot(top[0]-foot[0],top[1]-foot[1]),h=top[2]-foot[2],n=Math.max(2,Math.round(h/.172));return {foot,top,w,l,n,h:h/n,g:l/n,ux:(top[0]-foot[0])/l,uz:(top[1]-foot[1])/l}}
const g=(x,z)=>Math.round(ground(x,z)*100)/100
export const stairs={
 out:flight([8.15,2,P],[11.75,2,UP],2.2),                                     // from the middle platform to the front bridge
 down:flight([24.6,13.2,g(24.6,13.2)],[18,13.2,UP],2.2),                      // off the front bridge to the ground on the right
 up:flight([-23.6,11.6,g(-23.6,11.6)],[-16.7,11.6,UP],2.2),                   // the line comes up to the rear bridge
 right:flight([-10.05,12.45,P],[-13.7,12.45,UP],1.7),                         // down to the two queue decks
 left:flight([-10.05,-12.45,P],[-13.7,-12.45,UP],1.7)
}
const on=(f,x,z)=>{const u=(x-f.foot[0])*f.ux+(z-f.foot[1])*f.uz,v=(x-f.foot[0])*f.uz-(z-f.foot[1])*f.ux;return u>=0&&u<=f.l&&Math.abs(v)<=f.w/2+.1?f.foot[2]+Math.min(f.n,Math.floor(u/f.g)+1)*f.h:null}
const flat=[
 [station.bridge.front.x0,station.bridge.front.x1,station.bridge.front.z0,station.bridge.front.z1,UP],
 [station.bridge.rear.x0,station.bridge.rear.x1,station.bridge.rear.z0,station.bridge.rear.z1,UP],
 [station.landing.x0,station.landing.x1,station.landing.z0,station.landing.z1,UP],
 [station.booth.x0,station.booth.x1,station.booth.z0,station.booth.z1+.1,UP],
 [station.rear,station.front,-station.deck,station.deck,P]
]
// Height of the floor under somebody.
export function levelAt(x,z){
 for(const f of Object.values(stairs)){const y=on(f,x,z);if(y!=null)return y}
 for(const [a,b,c,d,y] of flat)if(x>=a&&x<=b&&z>=c&&z<=d)return y
 return ground(x,z)
}
export const inBooth=(x,z)=>{const b=station.booth;return x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1}
// ---- The eight on the platforms: at each place one on the middle platform,
// with the panel, and one on the side where guests get on.
export const rowX=(d,r)=>d.x+rowOffset(r)
export const crewSpots=docks.flatMap(d=>[
 {dock:d.i,post:'panel',x:d.x+station.panelX-.05,z:d.side*(station.panelZ-.55),heading:d.side>0?0:Math.PI},
 {dock:d.i,post:'gates',x:d.x+station.panelX-2.1,z:d.side*(station.inner+.62),heading:d.side>0?Math.PI:0}
])
station.crew=crewSpots
station.panels=Object.fromEntries(docks.map(d=>[d.id,{at:{x:d.x+station.panelX,z:d.side*station.panelZ},spot:{x:d.x+station.panelX-.05,z:d.side*(station.panelZ-.55)},watch:d.side>0?0:Math.PI,name:d.name}]))
// Seats next to somebody on the middle platform and on the outer one.
export const nearSeat=(d,post)=>(post==='panel')===(d.side>0)?0:1
export const seatsOf=(d,post)=>Array.from({length:ROWS},(_,r)=>r*SEATS+nearSeat(d,post))
export const seatSpot=(d,k,post)=>({x:rowX(d,Math.floor(k/SEATS))+.1,z:d.side*(LANE+(post==='panel'?-1.3:1.3))})
export const seatPlace=(d,k)=>({x:rowX(d,Math.floor(k/SEATS)),z:d.side*LANE+seatZ(k%SEATS)})
// ---- Guests' ways. The head of the line is at the top of the rear stairs,
// where the grouper sends them to a side.
export const entry=[-15.4,11.4]
export const laneSpot=(d,r,i)=>({x:rowX(d,r)+(i%2?.2:-.2),z:d.side*(station.wait+.12+(i>>1)*.6)})
export function wayIn(d,r,sway){
 const z=d.side*(station.aisle-.35+.6*sway),x=rowX(d,r),s=d.side>0?stairs.right:stairs.left
 return [...(d.side>0?[]:[[-15.2+.5*sway,9.4],[-15.2+.5*sway,-10.9]]),[s.top[0]-.4,s.top[1]],[s.foot[0]+.3,s.foot[1]],[x,z],[x,d.side*(station.wait+1.5)]]
}
export function wayOut(d,x,sway){
 const z=d.side>0?2.6+.7*sway:-(2.4+.8*sway),o=stairs.out,b=station.bridge.front
 return [...(x<7?[[Math.min(x+1.4,7),z]]:[]),...(d.side<0?[[7.2,-1.4+.8*sway]]:[]),[o.foot[0]-.35,1.4+1.2*sway],[o.top[0]+.4,1.4+1.2*sway],[b.x0+.9+sway,2+sway],[b.x0+.9+sway,12.4+sway],[stairs.down.top[0]+.2,stairs.down.top[1]-.3+.6*sway],[stairs.down.foot[0]+.4,stairs.down.foot[1]],[31,16],[40,24]]
}
// Back from a gate to the rear bridge and down the stairs the line came up.
export function wayBack(d,r){const x=rowX(d,r),s=d.side>0?stairs.right:stairs.left;return [[x,d.side*(station.aisle+.4)],[s.foot[0]+.3,s.foot[1]],[s.top[0]-.4,s.top[1]],...(d.side>0?[]:[[-14.2,-10.9],[-14.2,9.4]]),[-14.4,12.6],[-16.7,12.3],[stairs.up.foot[0]-.4,12.3],[-27,16]]}
