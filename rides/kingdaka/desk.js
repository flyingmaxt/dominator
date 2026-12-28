// Where everything sits on Ka's two kinds of panels, in millimeters from the
// middle of their faces (y up the slope). DOM-free.
//
// Launch panel: solved from the player's photograph of it. Eleven of its flat
// blank plugs lie on one grid of ten columns by six rows within a pixel or
// two, its cells square and, by the plugs' 41 mm, 76 mm wide; the lid's edges
// and those of the red, yellow and green plates follow in the same grid.
// Station panel: from the photograph of RIGHT STATION 1's, scaled by its
// 30 mm hardware.
import {controls as list} from './controls.js'
export const pitch=76
const col=c=>(c-3.47)*pitch,row=r=>(2.78-r)*pitch
const from={main:[0,0],red:[-1,0],green:[-1,4]}
const kinds={guard:'pb',dome:'ribbed',estop:'mush',lens:'pilot'}
export const desk={W:820,H:490}
export const controls=list.map(q=>{
 const [plate,c,r]=q.at,[a,b]=from[plate]
 return {...q,plate:plate==='main'?'yellow':plate,x:col(a+c),y:row(b+r),what:q.kind,kind:kinds[q.kind]||q.kind,color:q.color==='white'?'clear':q.color,...(q.kind==='guard'?{long:1.18}:q.kind==='key'?{tall:true}:q.kind==='estop'?{shroud:true}:{})}
})
export const blanks=[[2,0],[8,0],[0,1],[2,1],[6,4],[7,4],[8,4],[3,5],[-1,1],[1,5]].map(([c,r])=>[col(c),row(r)])
const poly=(...p)=>p.map(([c,r])=>[col(c),row(r)])
export const plates=[
 ['yellow',poly([-.5,-.46],[8.52,-.46],[8.52,5.54],[2.5,5.54],[2.5,3.45],[-.5,3.45])],
 ['red',poly([-1.44,-.46],[-.56,-.46],[-.56,3.42],[-1.44,3.42])],
 ['green',poly([-1.44,3.5],[2.45,3.5],[2.45,5.54],[-1.44,5.54])]
]
const turn=.72
// What a key shows, and how far it is turned for each of its positions.
export const keyAt=(d,id,time=0)=>id==='power'?d.resetting>time?2:d.power?1:0:id==='operation'?+(d.operation==='many'):id==='mode'?['reset','man','auto'].indexOf(d.mode):id==='fleet'?+(d.fleet==='three'):id==='boostTest'?+(d.boostTest==='2'):+!!d[id]
export const angleOf=(n,at)=>n===3?[turn,0,-turn][at]:[turn*.8,-turn*.8][at]
// ---- The station panels: a hinged box of 305 by 203 mm, and beside it the
// small one with the E-STOP.
export const box={W:305,H:203,D:90,side:{x:-205,y:-7,W:82,H:88}}
export const buttons=[
 {id:'park',kind:'pb',color:'green',label:'PARK TRAIN',x:-80,y:42},
 {id:'reset',kind:'pb',color:'blue',label:'{S}\nBLOCK RESET',x:1,y:42},
 {id:'verify',kind:'pb',color:'amber',label:'RESTRAINTS ARE IN\nMINIMUM POSITION\nFOR LARGEST GUEST',under:'PUSH TO VERIFY ALL\nRESTRAINTS CHECKED',x:81,y:42},
 {id:'advance',kind:'pb',color:'green',label:'{S}\nADVANCE',x:-80,y:-27},
 {id:'dispatch',kind:'pb',color:'green',label:'{B}\nDISPATCH',x:1,y:-27},
 {id:'gates',kind:'glow',color:'green',label:'{S}\nENTRANCE GATES\nCLOSE        OPEN',x:81,y:-27},
 {id:'estop',kind:'mush',label:'EMERGENCY STOP',x:box.side.x,y:box.side.y}
]
