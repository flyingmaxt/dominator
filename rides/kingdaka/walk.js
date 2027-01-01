// Where the player can walk at Ka: the booth and its landing, the platform
// between the tracks, both bridges and every stair, the two queue decks with
// the strip in front of their gates, and the walk past the station that joins
// the front stairs to the rear ones. DOM-free (engine/onfoot.js). Past the
// platforms' ends begins the restricted area.
import {station,levelAt,stairs,landings,floors,inBooth,columns,UP,HIGH} from './layout.js'
import {docks,P} from './track.js'
import {onFoot,box} from '../../engine/onfoot.js'
const {booth:b,landing:l,middle,inner,gate,deck,front,rear,fence}=station,m=.2
// Across a stair, and a little past its ends.
const along=(f,over=.32)=>{const w=f.w/2-m,[a,c]=f.foot,[d,e]=f.top,x=f.ux?over:w,z=f.ux?w:over;return box(Math.min(a,d)-x,Math.max(a,d)+x,Math.min(c,e)-z,Math.max(c,e)+z)}
const mirror=a=>[a,{...a,z0:-a.z1,z1:-a.z0}],within=(q,k=m)=>box(q.x0+k,q.x1-k,q.z0+k,q.z1-k)
// Inside the fences, along the trains, and through the openings between them.
const inside=fence.z-.24,strip=fence.z+.24,o=stairs.out,side=o.w/2+.27
export const list=[
 box(b.x0+.3,station.desk.x-.4,b.z0+.3,b.z1-.3),box(station.desk.x-.5,b.x1-.3,b.z0+.3,b.door.z+b.door.w/2-m),box(b.x1-.5,l.x0+.4,b.door.z-b.door.w/2+m,b.door.z+b.door.w/2-m),
 box(rear+.25,o.foot[0]-.1,-inside,inside),box(o.foot[0]-.3,landings.a.x0-.15,-inside,o.foot[1]-side),box(o.foot[0]-.3,landings.a.x0-.15,o.foot[1]+side,inside),
 ...mirror(box(rear+.25,front-.25,strip,middle-m)),...fence.gaps.flatMap(x=>mirror(box(x-fence.w/2+m,x+fence.w/2-m,inside-.1,strip+.1))),
 ...Object.values(stairs).map(f=>along(f)),
 ...floors.filter(q=>q.x0!==b.x0||q.z0!==b.z0).map(q=>within(q)),
 box(landings.walk.x1-.4,station.bridge.front.x0+.4,landings.walk.z0+m,landings.walk.z1-m),
 // The front bridge past the booth's landing, and round to the stairs down.
 box(l.x1+m,station.bridge.front.x1-m,-7.2,11.8),box(station.bridge.front.x0+m,stairs.down.top[0]-m,11.6,13.4),
 // The decks: behind the lanes, before the gates, round row 1's end.
 ...mirror(box(rear+.25,front-.25,columns.outside+.35,deck-.3)),...mirror(box(rear+.25,front-.25,inner+m,gate-.2)),...mirror(box(docks[0].x+5.75,front-.25,inner+m,deck-.3)),
 // On the ground: off the front stairs, along the walk, in to the rear ones.
 box(14.6,16.3,13.9,16),box(-24,42,15.3,23),box(-18.55,-17.42,8.9,16),box(18,24,-11,-9.2)
]
export const posts=[
 ...columns.x.flatMap(x=>[-1,1].flatMap(k=>[columns.inside,columns.outside].map(z=>({x,z:k*z,hx:.13,hz:.13,y:P})))),
 ...docks.flatMap(d=>{const q=station.panels[d.id].at;return [{x:q.x+.12*d.side,z:q.z+.06*d.side,hx:.3,hz:.12,y:P}]}),
 {x:14,z:-1.85,hx:.07,hz:.07,y:UP},{x:14,z:-.55,hx:.07,hz:.07,y:HIGH},{x:14,z:2,hx:.07,hz:.07,y:UP},{x:13.62,z:2.2,hx:.07,hz:.07,y:UP},
 ...station.things.map(q=>({...q,y:P}))
]
const door=(z,k=0)=>Math.abs(z-b.door.z)<b.door.w/2-.1+k
export const {step,footing}=onFoot({areas:()=>list,level:levelAt,start:P,solids:(s,me)=>posts.filter(p=>Math.abs(p.y-(me.y??P))<1.2),
 // In and out of the booth only by its door.
 wall:(ax,az,x,z)=>inBooth(x,z)!==inBooth(ax,az)&&!door((z+az)/2)})
