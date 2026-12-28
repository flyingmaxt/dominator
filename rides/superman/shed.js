// The storage shed inside, DOM-free: where its floors and stairs are, for
// whoever walks, works or is drawn there. The hall is measured (track.js); what
// is inside it is an estimate, sized so that somebody reaches a train on both
// storage tracks from above and from below.
import {shed as hall} from './track.js'

// Its floor, level with the plinth's top; the stairs up to
// it from the yard in front, under the transfer track; the raised walkway
// between the two storage tracks and its steps; behind a door in the plinth the
// store room under the floor, level with the ground at its door (low).
export const shop={floor:3.68,deck:5.6,deckZ:-6.7,deckW:.65,walk:{x0:-35.45,x1:-52.9},steps:10,stair:{x0:-33.35,x1:-35.45,w:.78},
 aisles:{plus:-2.72,mid:[-6.02,-7.38],minus:-10.68},front:-32.8,back:-53.35,
 up:{x0:-27.55,x1:-32.15,z:-5.2,w:.92,n:19,y:.04},low:.13,door:{z:-3.35,w:.92,h:2.04},cellar:{x0:hall.x0+.3,x1:hall.x1-.12,z0:hall.z0+.3,z1:hall.z1-.12,ceil:3.4},
 stores:{x:-34.1,y:.13,z:-6.55},
 // The store room itself, and what stands in it: the rack along its far wall,
 // a workbench on the side.
 room:{x0:-37.2,x1:-32.4,z0:-7.8,z1:-2.35,ceil:2.9},rack:{x0:-33,x1:-35.3,z:-7.35},shelves:[[-35.9,-32.6,-7.8,-7.12],[-37.2,-36.5,-6.6,-3.2]]}
// Up a flight by x, on one of its treads.
const tread=(x,a,b,y0,y1,n)=>{const k=(a-x)/(a-b);return k<=0?y0:k>=1?y1:y0+(y1-y0)*Math.min(1,Math.ceil(k*n)/n)}
export const stairY=x=>tread(x,shop.stair.x0,shop.stair.x1,shop.floor,shop.deck,shop.steps)
export const yardY=x=>tread(x,shop.up.x0,shop.up.x1,shop.up.y,shop.floor,shop.up.n)

