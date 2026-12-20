// Possessed's queue: switchbacks behind the load side, reaching the
// platform at the rear end of the row lanes. A game layout, not a survey of
// the real queue.
import {Line,route} from '../../engine/line.js'
import {station} from './sim.js'
const [ex,ez]=station.entry
const x0=ex-1.2,x1=ex-13
const rows=[-5.2,-6.5,-7.8,-9.1,-10.4]
const nodes=[[ex,ez],[x0,ez],[x0,rows[0]]]
rows.forEach((z,i)=>{nodes.push([i%2?x0:x1,z]);if(i<rows.length-1)nodes.push([i%2?x0:x1,rows[i+1]])})
nodes.push([x0+4,rows.at(-1)],[x0+4,-14],[x0+14,-14])
export const path=route(nodes,(i,n)=>i<n-2?.55:.8)
export const makeLine=()=>new Line(path,{fastSide:1.05})
