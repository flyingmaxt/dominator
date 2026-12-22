// Iron Menace's operator console, from the photograph of the installed desk:
// a light grey sloped cabinet; a green left column, a grey centre holding a
// widescreen panel PC over a green lower band, a yellow block for the E-STOP
// over a red right column. The photo's camera was solved from its 30 mm
// operators; with the perspective out, the desk is about 990 x 513 mm (39 x
// 20 in) and every control sits on a grid 100 mm apart, the left and right
// halves mirrored. Labels are the photographed legends; DROP START's and
// E-STOP RESET's ends are hidden by their guards and are read from what
// shows. The one control under the plastic, on the free grid place beside
// CONTROL POWER, is a key switch, PANEL POWER (the player); its OFF and ON
// follow the bypass switch's.
//
// What each lamp shows is not visible in the photo. The rules below follow
// the convention used for the other rides (a lamp flashes when its control
// can be used and is lit steadily while its function is active) and are a
// reconstruction (see REALISM.md). The panel PC's application is in hmi.js.
export const W=990,H=513          // desk face, mm
const c1=.0715,c2=.1755,c3=.822,c4=.923,r1=.2,r2=.48,r3=.683,r4=.882
export const controls=[
 // id, kind, x, y (fractions of the desk), label, colour, key, hold
 {id:'panelPower',kind:'key',x:c1,y:r1,label:'PANEL POWER',pos:[false,true]},
 {id:'power',kind:'pilot',x:c2,y:r1,label:'CONTROL POWER',color:'green'},
 {id:'mode',kind:'key',x:c1,y:r2,label:'OPERATION MODE',pos:['auto','manual','transfer'],key:'M'},
 {id:'platformExtend',kind:'pb',x:c2,y:r2,label:'PLATFORM\nEXTEND',color:'clear',key:'E'},
 {id:'bypass',kind:'key',x:c1,y:r3,label:'MAINTENANCE BYPASS',pos:[false,true],key:'B'},
 {id:'platformRetract',kind:'pb',x:c2,y:r3,label:'PLATFORM\nRETRACT',color:'clear',key:'R'},
 {id:'ack',kind:'pb',x:c1,y:r4,label:'ACKNOWLEDGE',color:'blue',key:'N'},
 {id:'lampL',kind:'pilot',x:.405,y:r3,label:'ADVANCE & DISPATCH',color:'green'},
 {id:'lampR',kind:'pilot',x:.595,y:r3,label:'ADVANCE & DISPATCH',color:'green'},
 {id:'dispatchL',kind:'guard',x:.295,y:r4,label:'ADVANCE & DISPATCH',key:'F',hold:true},
 {id:'lockAll',kind:'pb',x:.405,y:r4,label:'LOCK ALL RESTRAINTS',color:'amber',key:'L'},
 {id:'hmiEnable',kind:'flush',x:.5,y:r4,label:'HMI ENABLE',key:'H',hold:true},
 {id:'unlockAll',kind:'pb',x:.595,y:r4,label:'UNLOCK ALL RESTRAINTS',color:'amber',key:'U'},
 {id:'dispatchR',kind:'guard',x:.705,y:r4,label:'ADVANCE & DISPATCH',key:'Space',hold:true},
 {id:'estop',kind:'mush',x:c4,y:r1,label:'E-STOP',key:'Escape'},
 {id:'dropStart',kind:'pb',x:c3,y:r2,label:'DROP START',color:'green',key:'O'},
 {id:'estopReset',kind:'pb',x:c4,y:r2,label:'E-STOP RESET',color:'blue',key:'T'},
 {id:'liftStart',kind:'pb',x:c3,y:r3,label:'LIFT START',color:'green',key:'K'},
 {id:'liftStop',kind:'pb',x:c4,y:r3,label:'LIFT STOP',color:'red',key:'J'},
 {id:'rideStart',kind:'pb',x:c3,y:r4,label:'RIDE START',color:'green',key:'I'},
 {id:'rideStop',kind:'pb',x:c4,y:r4,label:'RIDE STOP',color:'red',key:'X'}
]
// Painted plates: [colour, x0, y0, x1, y1] in desk fractions.
export const plates=[
 ['green',0,0,.243,.299],['green',0,.299,.243,1],
 ['grey',.243,0,.758,.601],['green',.243,.601,.758,1],
 ['yellow',.758,0,1,.305],['red',.758,.305,1,1]
]
// The panel PC's outline (desk fractions; photo: about 388 x 259 mm with the
// grey strip under its glass).
export const tablet={x0:.304,y0:.085,x1:.696,y1:.59}
// Key angles (radians, negative to the right): AUTO left, MANUAL up,
// TRANSFER right; OFF left, ON right on the other two.
export const keyAngle={auto:.72,manual:0,transfer:-.72,false:.6,true:-.6}

export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0,rapid=Math.floor(t*5)%2===0
 const st=s.stationTrain,auto=d.mode==='auto'
 const moving=s.trains.some(x=>['depart','advance'].includes(x.phase))
 const ready=auto?s.dispatchReady:s.canAdvance
 const locks=st?st.seats.map(x=>x.sensed):[]
 const allLocked=locks.length&&locks.every(Boolean)
 const latched=d.estop||s.latched
 const faults=s.activeFaults.length>0
 // Flashes when a hold would dispatch: in AUTO once every ENABLE is held
 // (the player); lit steadily through the sequence and while a train moves.
 const dispatch=on&&(moving||!!s.sequence||ready&&flash)
 return {
  power:on,
  lampL:dispatch,lampR:dispatch,
  platformExtend:on&&(s.floorCmd===1&&s.floor<.995?flash:s.floor>.995),
  platformRetract:on&&!!st&&(s.floorCmd===0&&s.floor>.005?flash:s.floor<.005),
  lockAll:on&&!!st&&(s.locked&&(allLocked||flash)),
  unlockAll:on&&!!st&&!s.locked,
  ack:on&&(s.alarms.length?rapid:faults),
  dropStart:on&&(s.holdOpen&&s.trains.some(x=>x.phase==='drop')||!auto&&!!s.holding&&s.run&&!s.stopping&&!s.occupied('course')&&!s.occupied('br1')&&flash),
  estopReset:on&&(d.estop||s.latched&&flash),
  liftStart:on&&(s.chainOn||s.run&&!s.liftRun&&!latched&&flash),
  liftStop:on&&s.run&&!s.liftRun,
  rideStart:on&&(s.run&&!s.stopping||!s.run&&!latched&&!faults&&!s.alarms.length&&flash),
  rideStop:on&&(s.stopping?flash:!s.run)
 }
}
// The control nearest a point on the desk (fractions), within reach.
export function deskHit(nx,ny){
 let best=null,bd=1e9
 for(const c of controls){
  const d=Math.hypot((c.x-nx)*W/H,c.y-ny)
  const reach=c.kind==='guard'?.11:.085
  if(d<reach&&d<bd){bd=d;best=c}
 }
 return best
}
