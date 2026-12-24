// Where every control of Jersey Devil Coaster's panel sits and what is printed
// on it, measured from the public picture of the panel: Six Flags' own
// construction video, episode 8, straightened to a front view (REALISM.md).
// DOM-free: the tests hold the list against the photograph, panel.js builds it.
//
// u, v: the middle of the control's plate as a share of the face, from its top
// left corner. The size of the face is from the player's photograph of the booth
// while it was built, against the door in it.
export const face={w:.95,h:.55}
export const plate={w:.0874,h:.1534},small={w:.0785,h:.146}      // the key switches' and the buttons' plates, as shares of the face
export const controls=[
 {id:'power',u:.1715,v:.131,kind:'key',label:'CONTROL POWER',marks:['OFF','ON'],plate:'yellow'},
 {id:'mode',u:.1715,v:.2845,kind:'key3',label:'RIDE MODE',marks:['MANUAL','AUTO','TRANSFER'],plate:'yellow'},
 {id:'bypass',u:.1715,v:.438,kind:'key',label:'BYPASS MODE',marks:['OFF','ON'],plate:'yellow'},
 {id:'enable',u:.1715,v:.5915,kind:'key',label:'OPERATOR\nENABLE',marks:['OFF','ON'],plate:'green'},
 {id:'prosafe',u:.1745,v:.795,kind:'trapped',label:'PROSAFE KEY',plate:'red'},
 {id:'lockout',u:.2619,v:.795,kind:'lockout',label:'LOCKOUT',plate:'red'},
 {id:'ack',u:.5135,v:.748,kind:'guarded',label:'ACKNOWLEDGE',cap:'blue',plate:'yellow'},
 {id:'estopReset',u:.777,v:.124,kind:'guarded',label:'EMERGENCY\nSTOP RESET',cap:'blue',plate:'yellow'},
 {id:'estop',u:.855,v:.124,kind:'mushroom',label:'EMERGENCY\nSTOP',plate:'yellow'},
 {id:'rideStart',u:.777,v:.27,kind:'guarded',label:'RIDE START',cap:'green',plate:'yellow'},
 {id:'rideStop',u:.855,v:.27,kind:'mushroom',label:'RIDE STOP',plate:'red'},
 {id:'liftStart',u:.777,v:.4165,kind:'guarded',label:'LIFT START',cap:'green',plate:'yellow'},
 {id:'liftStop',u:.855,v:.4165,kind:'mushroom',label:'LIFT STOP',plate:'red'},
 {id:'stationStart',u:.777,v:.5625,kind:'guarded',label:'STATION START',cap:'green',plate:'yellow'},
 {id:'stationStop',u:.855,v:.5625,kind:'mushroom',label:'STATION STOP',plate:'red'},
 {id:'opAck',u:.8545,v:.7275,kind:'guarded',label:'OPERATOR\nACKNOWLEDGE',cap:'green',plate:'green'}
]
export const screen={u:.485,v:.466,w:.307,h:.38,glass:{w:.217,h:.242}}
export const buzzer={u:.513,v:.142}
export const logos={devil:{u:.358,v:.139,w:.21,h:.268},park:{u:.638,v:.158,w:.18,h:.17},ioe:{u:.325,v:.94,w:.16,h:.12},rmc:{u:.645,v:.94,w:.25,h:.12}}
export const plugs=[[.132,.955],[.894,.92]]

// Where the switches stand (radians, negative to the right).
export const angles={power:{false:.78,true:-.78},enable:{false:.78,true:-.78},bypass:{false:.78,true:-.78},mode:{manual:.78,auto:0,transfer:-.78},lockout:{false:0,true:Math.PI/2},prosafe:{false:0,true:-Math.PI/2}}
export const keyDrop=4.6              // the PROSAFE key and the LOCKOUT sit this far below the middle of their plates, mm
export const nameOf=q=>q.label.replace(/\s+/g,' ')
// What is lit: s.lamps in sim.js, flashing twice a second.
export function lamps(s,t){
 const flash=Math.floor(t*2)%2===0,l=s.lamps,out={}
 for(const q of controls)out[q.id]=l[q.id]==='on'||l[q.id]==='flash'&&flash
 return out
}
