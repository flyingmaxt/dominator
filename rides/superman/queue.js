// Superman's queue: back and forth under the shelter beside the lift, up the
// stairs at the rear of the load side and through two lanes to the walkway
// behind the loading gates; beyond the shelter the long walk under the ride.
// The path, the shelter and the stairs are measured in the laser scan
// (layout.js); how the runs under the roof connect is an estimate, and on a
// normal day only the first of them are open.
import {Line,route} from '../../engine/line.js'
import {entry,station} from './platform.js'
import {queuePath} from './layout.js'
export const yard={x0:-7.4,x1:8.9,z0:19.4,width:1.2,runs:3}
const {lanes,laneX:[,front],stairs:{load}}=station,f=load.flights[0],top=[f.x,f.z-f.n*f.g-.3],foot=[f.x,f.z+.6]
const nodes=[entry,[front,lanes[0]],[front,lanes[1]],[f.x,lanes[1]],top,foot,[f.x,yard.z0]]
for(let i=0;i<yard.runs;i++){
 const z=yard.z0+i*yard.width,end=i%2?yard.x0:yard.x1
 nodes.push([end,z]);if(i+1<yard.runs)nodes.push([end,z+yard.width])
}
// And out along the path, back to its start on the midway.
export const path=route([...nodes,...[...queuePath].reverse()],()=>.5)
export const makeLine=()=>new Line(path,{fastSide:1.05})
