// Where Ka's tower, the columns of the return hill, the mast with the ladder and
// the winch's floor stand, in numbers: from the laser scan of 2018 (tower.js
// builds them, fences.js keeps people out of them). DOM-free.
import {frame,ground,L} from './track.js'
import {winchHall} from './scene.js'
export const levels=[10.9,26.2,41.4,56.6,71.8,87,102.3,117.5]
const at=(ys,vs)=>y=>{let i=0;while(i<ys.length-2&&y>ys[i+1])i++;const k=(y-ys[i])/(ys[i+1]-ys[i]);return vs[i]+(vs[i+1]-vs[i])*k}
const inward=at([87,102.3,117.5],[0,.5,1.5]),back=at([56.6,71.8,87,102.3,117.5],[331.5,331,329.5,328,326])
// The three columns at a height, [x, y, z]: A by the way up, B by the way down,
// C behind.
export const corner={A:y=>[316.6,y,-.25-(y>87?inward(y):0)],B:y=>[316.6,y,-28+(y>87?inward(y):0)],C:y=>[y<56.6?331.5:back(y),y,-14.1]}
export const apex=[316.6,133.4,-14.1],mast={x:318.4,z:-16.7,w:1.1,top:141.6}
// Raking legs: from the fourth level to the ground, [column, foot, knot at 28.3].
export const feet={A:[339.6,-1.7,12],B:[338.9,-1.7,-37.2]}
// The hill's columns: x, where its raking leg starts and where it stands (z),
// height of the tie between the two.
export const hill=[
 [-28],[-16.5],[-4],[8.5],[21],[33.5],[46.1],[58.7,15.6,-28.2],[72.3,18.5,-29.9],[88.5,30.3,-4.7,15.4],[104.5],[121.8,31,-6,15.4],[138.4],[155.4,30.5,-7,15.4],[171.8],[187.4,20,-13.1],[200.4],[211.5,12.7,-17.5],[224.5],[238],[251.5],[265.5],[280,13,-19.6],[288]
]
// s on the return line by its x.
export const back2=x=>{let a=L-330,b=L-26;for(let k=0;k<44;k++){const m=(a+b)/2;if(frame(m).p[0]>x)a=m;else b=m}return a}
// The floor of the winch's hall: its slab lies over the highest ground inside
// the outline.
const {x0,x1,z0,z1}=winchHall
export const floorY=Math.max(...[x0,(x0+x1)/2,x1].flatMap(x=>[z0,z0/2,0,z1/2,z1].map(z=>ground(x,z))))+.1
