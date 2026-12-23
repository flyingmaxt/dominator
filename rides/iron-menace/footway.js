// The height of a walker's feet anywhere along the ride's walkways: the decks
// beside the brake run, the platform, the landing at the foot of the lift, its
// stairs and the platform at the crest. DOM-free, the same flight as
// trackwork.js builds.
import {P,RAIL,at,sAt,liftFoot,liftA,crestR,holdStartX,crestY} from './track.js'
import {station} from './platform.js'
export const deckY=P-.13,topY=crestY+.22
// The checker-plate ramp between the platform's back edge and the brake deck.
export const ramp={x0:station.rear-.6,x1:station.rear-.02}
export const rampY=x=>x>ramp.x1?P:x<ramp.x0?deckY:deckY+.13*(x-ramp.x0)/(ramp.x1-ramp.x0)
const deckN=deckY-RAIL
export const stairX=liftFoot-deckN*Math.tan(liftA/2)
const grade=Math.tan(liftA),run=.2/grade
// The flight's plane: as steep as the lift beside it, bending over with the
// crest.
export const bendS=sAt(holdStartX-crestR*Math.sin(liftA))
const bend=[]
for(let k=0;k<=60;k++){const q=at(bendS+k*.15);bend.push([q.x-Math.sin(q.a)*deckN,q.y+Math.cos(q.a)*deckN])}
export function plane(x){
 if(x<=stairX)return deckY
 if(x<=bend[0][0])return deckY+(x-stairX)*grade
 for(let k=1;k<bend.length;k++)if(bend[k][0]>=x){const [a,b]=bend[k-1],[c,d]=bend[k];return Math.min(topY,b+(d-b)*(x-a)/(c-a))}
 return topY
}
// Treads rise 20 cm at a time; someone standing on one stands in its middle.
export function tread(x){
 const n=Math.round((x-run/2-stairX)/run)
 if(n<1||stairX+n*run>bend[0][0])return {x,y:n<1?deckY:plane(x)}
 return {x:stairX+(n+.5)*run,y:deckY+n*.2}
}
// Someone walking: halfway between the nosings and the treads on the slope.
export const footY=x=>x>station.front?plane(x)-(x>stairX+.1&&x<bend[0][0]?.1:0):rampY(x)
export {deckN}
