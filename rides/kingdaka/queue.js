// Ka's queue: switchbacks on the ground behind the station's right side and up
// the stairs to the rear bridge, where the line divides. The stairs' and the
// bridge's place are from the scan and the photographs of the station's back;
// the switchbacks are an estimate (REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,stairs} from './layout.js'
export const yard={near:-27.2,far:-35.4,top:11.6,width:1.2,runs:4}
const {near,far,top,width,runs}=yard,up=stairs.up
const nodes=[entry,[up.top[0]+.3,up.top[1]],[far,top]]
for(let i=1;i<runs;i++){const z=top+i*width,end=i%2?far:near;nodes.push([end,z],[i%2?near:far,z])}
nodes.push([near+1.2,top+(runs-1)*width],[near+1.2,18.4])
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:1.05})
