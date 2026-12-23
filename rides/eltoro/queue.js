// El Toro's queue: from the arch off the plaza along the station to the
// switchbacks on the paving behind it, up the stairs and in through the opening
// at the rear of the load side. The opening and the handrail behind it are in the player's
// photograph and the laser scan; the switchbacks are an estimate (REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,station} from './platform.js'

export const yard={near:-14.5,far:-35.5,top:9.2,width:1.15,runs:6}
const {near,far,top,width,runs}=yard,{top:up,foot}=station.stairs.load
const nodes=[entry,up,foot,[-27.6,foot[1]],[-27.6,7.6],[near,7.6],[near,top]]
for(let i=0;i<runs;i++){
 const zi=top+i*width,end=i%2?near:far
 nodes.push([end,zi])
 if(i+1<runs)nodes.push([end,zi+width])
}
nodes.push([near+3.2,top+(runs-1)*width],[near+3.2,17.1],[near+13,18.6],[18.5,15.8],[33,12.9],[41,9.9])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:1.05})
