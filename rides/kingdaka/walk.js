// Where the player can walk at Ka: the booth and its landing, the platform
// between the tracks, both bridges and every stair, the two queue decks with
// the strip in front of their gates, and the walk past the station that joins
// the front stairs to the rear ones. DOM-free (engine/onfoot.js). Past the
// platforms' ends begins the restricted area.
import {station,levelAt,stairs,inBooth,rowX,columns,UP} from './layout.js'
import {docks,P} from './track.js'
import {onFoot,box} from '../../engine/onfoot.js'
const {booth:b,landing:l,bridge,middle,inner,gate,deck,front,rear}=station,m=.2
// Across a stair, and a little past its ends.
const along=(f,over=.35)=>{const w=f.w/2-m,[a,c]=f.foot,[d,e]=f.top;return box(Math.min(a,d)-over,Math.max(a,d)+over,Math.min(c,e)-w,Math.max(c,e)+w)}
const mirror=a=>[a,{...a,z0:-a.z1,z1:-a.z0}]
const list=[
 box(b.x0+.3,station.desk.x-.42,b.z0+.3,b.z1-.3),box(b.door.x-b.door.w/2+m,b.door.x+b.door.w/2-m,b.z1-.5,l.z0+.5),box(l.x0+m,bridge.front.x0+.3,l.z0+.3,l.z1-.3),
 // The platform between the tracks, round the stairs up from it.
 box(rear+.25,stairs.out.foot[0]-.1,-middle+m,middle-m),box(stairs.out.foot[0]-.3,b.x0-.15,-middle+m,stairs.out.foot[1]-stairs.out.w/2-.25),box(stairs.out.foot[0]-.3,l.x0-.15,stairs.out.foot[1]+stairs.out.w/2+.25,middle-m),
 ...Object.values(stairs).map(f=>along(f)),
 ...Object.values(bridge).map(q=>box(q.x0+.3,q.x1-.3,q.z0+.3,q.z1-.3)),
 // The decks: behind the lanes, before the gates, round row 1's end.
 ...mirror(box(rear+.25,front-.25,station.aisle-1,deck-.3)),...mirror(box(rear+.25,front-.25,inner+m,gate-.25)),...mirror(box(rowX(docks[0],0)+.75,front-.25,inner+m,deck-.3)),
 // Along the walk from the front stairs to the rear ones.
 box(24.3,42,12.3,23),box(-24,42,15,23),box(-27.2,-23.3,10.8,23)
]
const posts=[
 ...columns.x.flatMap(x=>[-1,1].flatMap(k=>[columns.inside,columns.outside].map(z=>({x,z:k*z,hx:.13,hz:.13,y:P})))),
 ...docks.flatMap(d=>{const q=station.panels[d.id].at;return [{x:q.x-.12*d.side,z:q.z+.06*d.side,hx:.42,hz:.12,y:P}]}),
 ...[15.15,16.95].flatMap(x=>[-2.45,-.95,2.25].map(z=>({x,z,hx:.07,hz:.07,y:UP})))
]
export const {step,footing}=onFoot({areas:()=>list,level:levelAt,start:P,solids:(s,me)=>posts.filter(p=>Math.abs(p.y-(me.y??P))<1.2),
 // In and out of the booth only by its door.
 wall:(ax,az,x,z)=>inBooth(x,z)!==inBooth(ax,az)&&Math.abs((x+ax)/2-b.door.x)>b.door.w/2-.1})
