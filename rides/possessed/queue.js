// From the train looking forward, the orange approach is on the left.
// The line wraps under the rear spike to silver returns on the right.
// x1ILMAtjusc, 28.1–29.1 s. The roof obscures the crossover itself.
import {Line,route} from '../../engine/line.js'
import {station} from './sim.js'

export const yard={cross:-46.5,back:-39,near:-15.2,width:1.26,edge:5.84,runs:4}
const {cross,back,near,width,edge,runs}=yard
const [x,z]=station.entry
const nodes=[[x,z],[-20,z],[-23,-6.38],[cross,-6.38],[cross,edge+width/2]]
for(let i=0;i<runs;i++){
 const end=i%2?back:near
 nodes.push([end,edge+(i+.5)*width])
 if(i+1<runs)nodes.push([end,edge+(i+1.5)*width])
}
nodes.push([back,12.35],[back+4,12.35])
export const path=route(nodes,()=>.62)
export const apron=station.rear
export function queueY(x,z){
 if(z>0)return .03
 return .03+.22*Math.max(0,Math.min(1,(x+20)/(apron+20)))
}
export const makeLine=()=>new Line(path,{fastSide:1.05})
