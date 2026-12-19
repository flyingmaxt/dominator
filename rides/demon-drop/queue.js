// Demon Drop's queue: switchbacks beside the station, ending at the load area behind the entry gates.
// A game layout, not a survey of the real queue.
import {Line,route} from '../../engine/line.js'
// The waiting mark at the entry gate comes first; the route runs back to the midway.
// Laid out beside the 4.6 m load-side fence: the switchbacks start 0.3 m outside it.
const dz=1.7
const nodes=[[12.6,-4.2],[21.4,-4.2],[21.4,-5.45],[6.6,-5.45],[6.6,-6.7],[21.4,-6.7],[21.4,-7.95],[6.6,-7.95],[6.6,-9.2],[25,-9.2]].map(([x,z])=>[x,z-dz]).concat([[25,-12.8],[34,-12.8]])
export const path=route(nodes,(i,n)=>i<n-2?.55:.8)
export const makeLine=()=>new Line(path,{fastSide:-1.05})
