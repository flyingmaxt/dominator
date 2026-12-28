// Where the player can walk around El Toro: the booth and its steps, both
// platforms, across in front of a parked train, the queue's side, the way
// out and round the front of the building to the queue's stairs. DOM-free.
// Rectangles in plan that touch where one leads to the next, each already
// leaving room for the walker's shoulders. Off the platform's ends begins the
// restricted area.
import {station,levelAt,inBooth} from './platform.js'
import {CAR,P,carS,wrap,at} from './track.js'
import {onFoot,box} from '../../engine/onfoot.js'
const away='Stay clear of the track while a train is moving.'
const front=2.5*CAR+1.62                       // the parked train's nose
export function areas(s){
 const t=s.stationTrain,parked=!!t&&!t.v&&!s.trains.some(q=>q!==t&&q.v&&['advance','station'].includes(q.phase)),b=station.booth
 const cross=parked&&!s.clearing?null:away,yard=[-17.5,17.9]
 return [
  // The booth, clear of what stands along the half wall; its two steps.
  box(b.x0+.05,b.x1-.28,b.z0+.24,-2.02),box(b.x0-.75,b.x0+.1,b.z0+.24,-1.62),
  // The unload platform, and past the exit's railing to its door.
  box(-9.1,8.5,-3.02,-1.06),box(-16.05,8.5,-3.02,-2.3),box(-15.35,-13.1,-1.9,-1.06),box(-13.05,-12.95,-3,-1.06),
  // The load platform, up to the gates' railing.
  box(-16.05,13.95,1.06,2.12),
  // Across the track in front of the train, on the wooden deck.
  box(front+.05,9.0,-1.7,1.1,{no:cross}),box(9,13.6,-.95,1.1,{no:cross}),box(8.55,9.05,-1.75,-.8,{no:cross}),
  // The queue's side of the gates and out to its stairs.
  box(-16.05,13.95,2.62,5.6),box(-20.3,-15.9,4.25,5.65),box(-26.3,-20.2,4.35,5.55),
  // Through the unload wall at the rear, down beside the building.
  box(station.exitDoor.x0+.22,station.exitDoor.x1-.22,-4.95,-2.9),box(-15.3,-12.7,-4.95,-4.2),box(-12.9,-7.3,-4.85,-4.05),box(-7.5,15.9,-4.95,-4.2),
  // Round the front of the building over the paving to the queue's stairs.
  box(15.2,yard[1],-4.95,9),box(yard[0],yard[1],6.95,9),box(-27.4,yard[0]+.2,7.1,8.4),box(-27.4,-26.1,4.35,8.4)
 ]
}
// The cars at the platforms: boxes nobody walks into.
function cars(s,me){
 return (me.y??P)>P-.6?s.trains.flatMap(t=>carS(t.s).map((c,k)=>{const q=at(wrap(c)),nose=k?0:.08;return {x:q.x+nose,y:q.y,z:q.z??0,hx:CAR/2+nose,hz:.76}})).filter(c=>c.x>-24&&c.x<20&&Math.abs(c.z)<3&&c.y<P+1):[]
}
// The half wall is not to be walked through where areas come close.
export const {step,footing}=onFoot({areas,level:levelAt,solids:cars,start:P,wall:(ax,az,x,z)=>inBooth(x,z)!==inBooth(ax,az)&&(z>-1.35||az>-1.35)})
