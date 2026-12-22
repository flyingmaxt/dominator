// Iron Menace's queue: switchbacks at grade behind the station on the load
// side, up the stairs at the rear corner and through three lanes inside the
// load side to the walkway behind the row corrals. The stills show guests
// behind railings inside the load side; the lanes and the yard are
// estimates (see REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,station} from './platform.js'

export const yard={near:-23.4,far:-38.6,top:-11.4,width:1.26,runs:5}
const {near,far,top,width,runs}=yard
const {lanes,laneX:[rear,front],stairs:{load}}=station
// Inside: the head lane runs back from the head, the next forward, the
// last back to the stairs.
const nodes=[entry,[rear,lanes[0]],[rear,lanes[1]],[front,lanes[1]],[front,lanes[2]],load.top,load.foot,[near,load.foot[1]],[near,top]]
for(let i=0;i<runs;i++){
 const zi=top-i*width,end=i%2?near:far
 nodes.push([end,zi])
 if(i+1<runs)nodes.push([end,zi-width])
}
nodes.push([far-4.6,top-(runs-1)*width])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:-1.05})
