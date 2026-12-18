// Demon Drop's queue: switchbacks in front of the station to the entry gate.
// A game layout, not a survey of the real queue.
import {Line,route} from '../../engine/line.js'
// The waiting mark at the entry gate comes first; the route runs back to the midway.
const nodes=[[9.3,-3.5],[9.3,-6.2],[20,-6.2],[20,-7.4],[9.3,-7.4],[9.3,-8.6],[20,-8.6],[20,-9.8],[9.3,-9.8],[9.3,-11],[24,-11],[30,-11]]
export const path=route(nodes,(i,n)=>i<n-2?.55:.8)
export const makeLine=()=>new Line(path,{fastSide:-1.05})
