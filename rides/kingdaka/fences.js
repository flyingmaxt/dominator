// What closes Kingda Ka's grounds off, DOM-free: the net fences along the launch
// track and the walls of bamboo behind the storage (photographs), the chain link
// round what trains run through low, the gates in them with their locks, and
// everything on the ground nobody walks through. gates.js opens and locks them,
// walk.js walks between them, gateworks.js builds them.
//
// The fences along the launch and the mats are where photographs and the scan
// have them. What closes the gaps, where the gates are and what locks them are
// estimates after what a ride like this has to have: nobody gets to where
// trains run without the lock that keeps them from running.
import {frame,L,P,ground,storage,RAIL,LANE,joints} from './track.js'
import {station,stairs,landings,HIGH} from './layout.js'
import {trees,thicket,buildings,poles,winchHall} from './scene.js'
import {corner,hill,back2} from './towerplan.js'
import {ends,aisle,aisleY,brakeWalk,cage,bay,shop,house,room,hall,hoist,stepladder} from './outside.js'
import {gate as G,setGates,piecesOf,makeField,heights,within} from '../../engine/fences.js'
export {sideOf,leavesOf,offLine} from '../../engine/fences.js'
export {heights}

const {hypot,min,max,cos,sin,PI}=Math
const deck=station.deck,{front,rear}=station,yardX=38.7
// kind 'net': green netting on posts; 'mats': bamboo on a frame; 'mesh': chain
// link. Drawn by grounds.js (nets, mats) and gateworks.js.
export const fences={
 // Right of the launch track, from the queue deck's corner out past the view
 // from the bridge.
 right:{kind:'net',pts:[[front,8.2],[20.6,8.2],[20.6,9.6],[84,9.4],[253,6.55]]},
 left:{kind:'net',pts:[[84,-5.6],[253,-5.6]]},
 // Between the walk on the left and the track, out to the storage.
 walk:{kind:'mesh',pts:[[landings.left.x1,-9.16],[21.9,-9.16],[21.9,-10.4],[38.7,-10.4]]},
 // Round the storage tracks: along the launch, and toward the transfer piece,
 // with the two tracks' ends standing in the openings.
 yard:{kind:'mesh',pts:[[yardX,storage.z[0]+1.06],[yardX,-2.35],[73,-2.35],[84,-5.6]]},yardMid:{kind:'mesh',pts:[[yardX,storage.z[1]+1.06],[yardX,storage.z[0]-1.06]]},yardEnd:{kind:'mesh',pts:[[shop.x0,-10.4],[yardX,-10.4],[yardX,storage.z[1]-1.06]]},
 shed:{kind:'mesh',pts:[[shop.x0,shop.z0],[shop.x0,-18]]},
 mats:{kind:'mats',pts:[[84,-5.6],[84,-11.8]]},mats2:{kind:'mats',pts:[[84,-13.35],[84,-18.6]]},
 // The plot's edge behind, and round the turn to the queue.
 back:{kind:'mesh',pts:[[-18,-19.6],[36,-19.8],[42,-18]]},backMats:{kind:'mats',pts:[[42,-18],[78,-18]]},back2:{kind:'mesh',pts:[[78,-18],[84,-18.6],[house.x0,-17.9]]},
 // From the building beside the launch to the nets.
 corner:{kind:'mesh',pts:[[house.x1,house.z1],[house.x1,-5.6]]},
 rearMats:{kind:'mats',pts:[[-47.5,-19.5],[-18,-19.6]]},
 rear:{kind:'mesh',pts:[[-47.5,-19.5],[-50,-6],[-47.5,5.5],[-24,5.5],[-21.4,5.5],[-18.6,6.05],[-17,8.2],[rear,8.2]]},
 // The end of the walk behind the left platform: beyond it the brake run comes
 // down and the turn.
 brakes:{kind:'mesh',pts:[[rear,-deck],[-15.5,-13.6],[-15.5,-19.6]]},
 // Across under the end of the launch track; round the tower and the winch.
 mid:{kind:'mesh',pts:[[253,-5.6],[253,6.55]]},
 tower:{kind:'mesh',step:3.6,pts:[[253,-5.6],[253,-16],[275,-16.5],[275,-40],[300,-43],[345,-43],[345,16],[322,18],[290,16],[253,12],[253,6.55]]}
}
const rail={y:P,kind:'rail'}
export const gates=[
 G('front','Gate to the front switch','guard',{at:[front-.05,ends.front.gateZ],turn:PI/2,w:.7,opens:'out',inside:[15,ends.front.gateZ],short:'front gate',...rail}),
 G('frontX','Gate to the front switch, left side','guard',{at:[front-.05,-ends.front.gateZ],turn:-PI/2,w:.7,opens:'out',inside:[15,-ends.front.gateZ],short:'front gate, left side',...rail}),
 G('rear','Gate to the rear switch','guard',{at:[rear+.05,ends.rear.gateZ],turn:PI/2,w:.7,opens:'out',inside:[-16,ends.rear.gateZ],short:'rear gate',...rail}),
 G('rearX','Gate to the rear switch, left side','guard',{at:[rear+.05,-ends.rear.gateZ],turn:-PI/2,w:.7,opens:'out',inside:[-16,-ends.rear.gateZ],short:'rear gate, left side',...rail}),
 G('right','Gate to the launch track, right side','guard',{fence:'right',at:[24.5,null],turn:0,kind:'mesh',inside:[24.5,8],short:'launch gate, right side'}),
 G('launch','Gate to the launch track','guard',{fence:'walk',at:[25,null],turn:0,kind:'mesh',inside:[25,-9],short:'launch gate'}),
 G('brakes','Gate to the brakes and the turn','guard',{fence:'brakes',at:[-15.5,-15.3],turn:PI/2,kind:'mesh',inside:[-17,-15.3],short:'brake gate'}),
 G('cage','Cage at the steps to the brake walkway','padlock',{y:cage.y,at:cage.gate,turn:0,w:.9,h:2.05,kind:'cage',opens:'out',inside:[cage.gate[0],cage.gate[1]+.5],short:'step cage'}),
 G('yard','Gate to the storage tracks','padlock',{fence:'shed',at:[shop.x0,-16.1],turn:PI/2,kind:'mesh',inside:[46,-16.1],short:'storage gate'}),
 G('crew','Crew gate to the lot','padlock',{fence:'back',at:[29,null],turn:0,kind:'mesh',both:true,inside:[29,-18.5],short:'crew gate'}),
 G('mid','Gate from the launch track to the tower','guard',{fence:'mid',at:[253,3.2],turn:PI/2,kind:'mesh',inside:[251.5,3.2],short:'gate at the end of the launch'}),
 G('road','Service road gate','padlock',{fence:'tower',at:[257.7,null],turn:0,w:4.4,leaves:2,kind:'mesh',both:true,inside:[257.7,-14.6],short:'service road gate'}),
 G('lake','Service road gate, lake side','padlock',{fence:'tower',at:[257.2,12.5],turn:0,w:4.4,leaves:2,kind:'mesh',both:true,inside:[257.2,11],short:'lake side road gate'}),
 G('lift','Cage of the tower hoist','guard',{y:hoist.low,at:[hoist.x,hoist.z+hoist.half+.34],turn:0,w:.86,h:2.05,kind:'cage',opens:'out',inside:[hoist.x,hoist.z],short:'hoist cage'}),
 G('stores','Door of the workshop','door',{y:shop.low,at:[shop.x0,shop.door.z],turn:PI/2,w:shop.door.w,h:shop.door.h,kind:'door',opens:'out',inside:[shop.x0+.6,shop.door.z],short:'workshop door'}),
 G('hall','Door of the winch hall','door',{y:hall.y,at:[hall.x0,hall.door.z],turn:PI/2,w:hall.door.w,h:hall.door.h,kind:'door',opens:'out',inside:[hall.x0+.6,hall.door.z],short:'winch hall door'}),
 G('power','Door of the electrical room','door',{y:room.floor,at:[room.wall,(room.door.z0+room.door.z1)/2],turn:PI/2,w:room.door.z1-room.door.z0-.04,kind:'own',opens:'out',inside:[room.wall+.6,(room.door.z0+room.door.z1)/2],short:'electrical room door'})
]
setGates(fences,gates)
for(const g of gates)if(g.fence){g.y=ground(...g.at);g.lockAt.y=g.y+1.04;g.stand.y=g.y}
// Those of two leaves that are reached from either side stand in the road: the
// lock hangs in their middle.
export const gateById=Object.fromEntries(gates.map(g=>[g.id,g]))
export const pieces=piecesOf(fences,gates)
// ---- What stands on the ground.
const field=makeField(),{line,block,tube}=field
export const deepIn=field.deepIn
for(const id of Object.keys(fences))for(const l of pieces(id))for(let i=1;i<l.length;i++)line(...l[i-1],...l[i],.05)
// Track nobody gets under upright: the rails and what hangs from them. The
// lattice under the rails is deeper on the course than at the station.
export const headroom=2.02
for(let s=0;s<L;s+=.5)for(const side of [1,-1]){
 const {p}=frame(s,side);if(side<0&&!(p[0]<joints.front[1]+.1&&p[0]>joints.rear[0]-.1&&p[1]<2.2))continue
 if(p[1]-(p[1]>2.3?1:.45)-ground(p[0],p[2])<headroom)line(p[0],p[2],p[0],p[2],.56)
}
// Where a piece of a switch lies that is not in use.
for(const side of [1,-1]){line(joints.front[1]-2,1.15*side,joints.front[1],1.6*side,.45);line(joints.rear[0]+2,1.15*side,joints.rear[0],1.6*side,.45)}
// The launch track's walkways where they are low, by their railings.
for(let x=aisle.x0;x<aisle.x1;x+=2)if(aisleY(x)-.16-ground(x,0)<headroom){line(x,-1.42,x+2,-1.42,.04);line(x,1.7,x+2,1.7,.04);line(x,-.95,x+2,-.95,.3);line(x,1.16,x+2,1.16,.35)}
// The beams the transfer piece runs on, the storage tracks with their trains.
for(const x of [26.4,32.2,37.9])line(x,-9.2,x,2.2,.16)
for(const z of storage.z)block(storage.x0,storage.x1+.1,z-.74,z+.74)
// The station, its stairs, the bridges' posts.
block(rear,front,-deck,deck);block(front,landings.left.x1,landings.left.z0,-7.3);block(landings.left.x1,stairs.leftDown.foot[0]-.9,-10.95,-9.25)
block(landings.view.x0-.1,landings.view.x1+.1,landings.view.z0+.1,landings.view.z1+.1);block(15.6,21.1,11.95,15.1);block(-23.5,-18.7,8.7,10.4);block(-23.5,-21.1,6,10.4)
for(const [x0,x1,zs] of [[station.bridge.front.x0,station.bridge.front.x1,[-7,-3.4,3.45,7.75,11.7]],[station.bridge.rear.x0,station.bridge.rear.x1,[-13,-9.4,-3.2,3.2,8.5,11.8]]])for(const x of [x0+.12,x1-.12])for(const z of zs)line(x,z,x,z,.12)
// The steps and platforms of outside.js, seen from below.
for(const e of Object.values(ends)){block(e.x0,e.x1,-e.z,e.z);const {foot,top}=e.stairs,d=top[0]>foot[0]?1:-1;block(min(foot[0]+d*.5,top[0]),max(foot[0]+d*.5,top[0]),-.6,.6)}
block(44.1,45.2,-1.45,-.45);block(44.1,45.2,.62,1.72)
block(bay.x0,bay.x1,bay.z0,bay.z1);block(bay.x1,bay.x1+1.5,bay.z-.64,bay.z+.64)
for(const q of brakeWalk.line)if(q.y-.25-ground(q.x,q.z)<headroom)line(q.x,q.z,q.x,q.z,.52)
{const f=brakeWalk.steps;block(f.top[0],f.foot[0]-.4,f.foot[1]-.52,f.foot[1]+.52);const [a,b,c,d]=cage.pts,g=gateById.cage;line(...a,...b,.04);line(...b,...c,.04);line(...d,...a,.04);line(...d,...g.hinge,.04);line(...g.latch,...c,.04)}
// Buildings by their walls; the shed's, the room's and the hall's in pieces
// round their doors, as somebody walks in there.
const walled=(x0,x1,z0,z1,dz,dw,side=-1)=>{const x=side<0?x0:x1,o=side<0?x1:x0;line(x0,z0,x1,z0,.07);line(x0,z1,x1,z1,.07);line(o,z0,o,z1,.07);line(x,z0,x,dz-dw/2,.07);line(x,dz+dw/2,x,z1,.07)}
walled(shop.x0,shop.x1,shop.z0,shop.z1,shop.door.z,shop.door.w);walled(hall.x0,hall.x1,hall.z0,hall.z1,hall.door.z,hall.door.w);block(house.x0+.01,house.x1,house.z0,house.z1)
for(const [x,z,w,d,turn,,,look] of buildings){if(look==='tan')continue;const c=Math.abs(cos(turn)),s=Math.abs(sin(turn)),a=w/2-.6,b=d/2-.6;block(x-a*c-b*s,x+a*c+b*s,z-a*s-b*c,z+a*s+b*c)}
for(const x of [62.4,65.6])block(x-1.2,x+1.2,-14,-11.4)
{const [x,z]=stepladder;block(x-.5,x+.5,z-.5,z+.5)}
block(43.5,58.7,-9.95,-9.05)                                  // the silver ducts along the shed
// The brakes' air tank and the nitrogen tank; columns of tower and hill.
block(47.3,52.7,2.5,4.25);block(309.4,312.2,6.6,9.4)
for(const k of ['A','B','C']){const q=corner[k](0);line(q[0],q[2],q[0],q[2],1)}
for(const [x,z] of [[339.6,12],[338.9,-37.2],[290.9,5.2],[290.9,-5.2],[290.9,-32.6],[290.9,-22.2]])line(x,z,x,z,.85)
line(318.4,-16.7,318.4,-16.7,.72);{const h=hoist,w=h.half+.3;line(h.x-w,h.z-w,h.x-w,h.z+w+.04,.04);line(h.x+w,h.z-w,h.x+w,h.z+w+.04,.04);line(h.x-w,h.z+w+.04,...gateById.lift.hinge,.04);line(...gateById.lift.latch,h.x+w,h.z+w+.04,.04)}
for(const [x,y1,z1] of hill){const p=frame(back2(x)).p;line(x,p[2],x,p[2],.5);if(y1)tube([x,y1,p[2],x,ground(x,z1)+.4,z1,.4],ground(x,z1))}
for(const [x,z] of poles)line(x,z,x,z,.16)
for(const [x,z,h] of trees)if(h>2)line(x,z,x,z,.24)
for(const [x,z,h] of thicket)if(h>4)line(x,z,x,z,.14)
// As far as anybody walks out there.
export const bounds={x0:-62,x1:350,z0:-48,z1:27}
// Where trains run low or parts can fall, only for maintenance: along the
// launch track, and round the turn with the brake run.
export const launchPen=[[front,8.2],[20.6,8.2],[20.6,9.6],[84,9.4],[253,6.55],[253,-5.6],[84,-5.6],[73,-2.35],[38.7,-2.35],[38.7,-10.4],[21.9,-10.4],[21.9,-9.16],[front,-9.16]]
export const rearPen=[[rear,-deck],[-15.5,-13.6],[-15.5,-19.6],[-47.5,-19.5],[-50,-6],[-47.5,5.5],[-21.4,5.5],[-18.6,6.05],[-17,8.2],[rear,8.2]]
export const inLaunch=(x,z)=>within(launchPen,x,z),inRear=(x,z)=>within(rearPen,x,z)
// Inside one of the buildings.
export const indoors=(x,z)=>x>shop.x0&&x<shop.x1&&z>shop.z0&&z<shop.z1?'shop':x>hall.x0&&x<hall.x1&&z>hall.z0&&z<hall.z1?'hall':x>house.x0&&x<house.x1&&z>house.z0&&z<house.z1?'house':null
