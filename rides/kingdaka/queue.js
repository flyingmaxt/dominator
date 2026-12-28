// Ka's queue: switchbacks on the ground behind the station's right side, in
// under the rear bridge, up a flight to a landing and back up another to the
// bridge, where the line divides. Stairs, landing and bridge are the scan's;
// the switchbacks are an estimate (REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,stairs} from './layout.js'
export const yard={near:-27.2,far:-35.4,top:11.6,width:1.2,runs:4}
const {near,far,top,width,runs}=yard,{up,up0}=stairs,turn=-22.5,in_=-17.75
const nodes=[entry,[turn,up.foot[1]],[turn,up0.top[1]],[in_,up0.foot[1]],[in_,top+.9],[near+2,top],[far,top]]
for(let i=1;i<runs;i++){const z=top+i*width,end=i%2?far:near;nodes.push([end,z],[i%2?near:far,z])}
nodes.push([near+1.2,top+(runs-1)*width],[near+1.2,18.4])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:1.05})
