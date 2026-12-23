// Jersey Devil Coaster's queue: from the plaza through the switchbacks under
// the timber pavilion north of the lift, under the lift, along the paving south
// of it and up the stairs at the front of the platform; then single file behind
// the load side's railing, past the back of the booth, to the opening near the
// rear. The pavilion and the paving are as they lie in New Jersey's 2025 aerial
// photograph, the railings in the player's videos; the runs inside the
// pavilion are an estimate (REALISM.md).
import {Line,route} from '../../engine/line.js'
import {entry,station} from './platform.js'
import {stairs} from './stairs.js'
export const yard={x0:33.8,x1:51.4,z0:9.3,step:1.15,runs:7,aisle:7.1}
const {x0,x1,z0,step,runs,aisle}=yard,{top:up,foot}=stairs.queue,b=station.booth
const nodes=[entry,[b.x0-1,entry[1]],[b.x0-.3,-4.62],[b.x1+.3,-4.62],[b.x1+1.4,up[1]],up,foot,[29,up[1]],[29,6.2],[31.4,aisle],[x1,aisle]]
for(let i=0;i<runs;i++){
 const z=z0+i*step,near=i%2?x1:x0,far=i%2?x0:x1
 nodes.push([far,z],[near,z])
}
nodes.push([32.4,z0+(runs-1)*step],[32.4,8.1],[18.7,7.6],[18.7,12.6],[20.5,25])
export const turns=nodes
export const path=route(nodes,()=>.6)
export const makeLine=()=>new Line(path,{fastSide:.72})
