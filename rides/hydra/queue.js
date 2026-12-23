// Hydra's queue: switchbacks on the concrete beside the brake run under the
// shade sails, up the stairs at the rear of the load side and through two
// lanes under the station's lower roof to the walkway behind the loading
// gates. The video shows the pipe rails, the sails and the stairs; how the
// runs connect is an estimate (see REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,station} from './platform.js'

export const yard={near:-13.6,far:-38.6,top:-9.7,width:1.15,runs:5}
const {near,far,top,width,runs}=yard
const {lanes,laneX:[rear,front],stairs:{load}}=station
// Inside: from the head at the rear end forward along the inner lane, then
// back along the outer one to the stairs.
const nodes=[entry,[front,lanes[0]],[front,lanes[1]],[-1.4,lanes[1]],[-1.4,-9.6],[-1.4,load.top[1]],load.top,...load.way,load.foot,[-9.6,load.foot[1]],[-9.6,top],[near,top]]
for(let i=0;i<runs;i++){
 const zi=top+i*width,end=i%2?near:far
 nodes.push([end,zi])
 if(i+1<runs)nodes.push([end,zi+width])
}
nodes.push([far-3.4,top+(runs-1)*width],[far-3.4,-13.2],[far-9,-15.4])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:-1.05})
