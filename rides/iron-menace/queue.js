// Iron Menace's queue: switchbacks at grade on the load side behind the
// station, up the stairs to the walkway behind the row corrals. Where the real
// queue runs relative to the station is not visible in the references, so
// this layout is an estimate (see REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry} from './platform.js'

export const yard={near:-23.4,far:-38.6,top:-11.4,width:1.26,runs:5}
const {near,far,top,width,runs}=yard
const [x,z]=entry
const nodes=[[x,z],[near,z],[near,top]]
for(let i=0;i<runs;i++){
 const zi=top-i*width,end=i%2?near:far
 nodes.push([end,zi])
 if(i+1<runs)nodes.push([end,zi-width])
}
nodes.push([far-4.6,top-(runs-1)*width])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:-1.05})
