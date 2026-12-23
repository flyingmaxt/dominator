// Hydra's operator console, from the player's numbered photograph of the
// installed desk: a light grey sheet-metal desk with an Allen-Bradley PanelView
// 1000 in the middle, a green plate down its left and along the bottom, a red
// one down its right (the player's colors; the photograph is black and
// white). With the perspective out, scaled by the PanelView's 329 mm bezel, the
// plates span 678 x 365 mm; columns are 77 mm, the bottom row 81 mm, rows 96 mm
// apart. Legends are the photographed ones, HARNESSESS with its extra S
// included.
//
// Button colors follow Iron Menace's panel, ADVANCE & DISPATCH are the ride's
// green mushrooms at the photograph's 57 mm, and UNLOADING GATES, blacked out
// there, is a rotary switch (all from the player). The black selector under
// DISPATCH READY has no legend and is taken for the station floor's. What each
// lamp shows is not visible; the rules are the other rides' (a lamp flashes
// when its control can be used and is lit steadily while its function is
// active). See REALISM.md. The PanelView's application is in hmi.js.
export const W=678,H=365          // the plates' outline, mm
const c1=.06,c2=.174,c3=.822,c4=.936,r1=.139,r2=.402,r3=.665,r4=.928
export const controls=[
 // id, kind, x, y (fractions of the desk), label, color, key, hold
 {id:'transferKey',kind:'key',x:c1,y:r1,label:'TRANSFER MODE',pos:[false,true],ends:['OFF','ENABLE'],key:'R'},
 {id:'ready',kind:'pilot',x:c2,y:r1,label:'DISPATCH\nREADY',color:'green'},
 {id:'bypass',kind:'key',x:c1,y:r2,label:'MAINTENANCE\nBYPASS',pos:[false,true],ends:['OFF','ON'],key:'B'},
 {id:'floor',kind:'sel',x:c2,y:r2,label:'',name:'STATION FLOOR',pos:[0,1],key:'E'},
 {id:'mode',kind:'key',x:c1,y:r3,label:'OPERATION\nMODE SELECTION',pos:['auto','manual'],ends:['AUTO','MANUAL'],key:'M'},
 {id:'ack',kind:'pb',x:c2,y:r3,label:'ACKNOWLEDGE',color:'blue',key:'N'},
 {id:'unloadGates',kind:'sel',x:c1,y:r4,label:'UNLOADING\nGATES',pos:['hold','release'],ends:['HOLD','RELEASE'],key:'O'},
 {id:'lockAll',kind:'pb',x:c2,y:r4,label:'LOCK ALL\nHARNESSESS',color:'amber',key:'L'},
 {id:'dispatchL',kind:'dome',jumbo:true,x:.317,y:r4,label:'ADVANCE &\nDISPATCH',key:'F',hold:true},
 {id:'hmiEnable',kind:'flush',x:.435,y:r4,label:'PANELVIEW\nENABLE',key:'H',hold:true},
 {id:'unlockAll',kind:'pb',x:.554,y:r4,label:'UNLOCK\nHARNESSESS',color:'amber',key:'U'},
 {id:'dispatchR',kind:'dome',jumbo:true,x:.673,y:r4,label:'ADVANCE &\nDISPATCH',key:'Space',hold:true},
 {id:'power',kind:'pilot',x:c3,y:r1,label:'CONTROL ON',color:'clear'},
 {id:'panelPower',kind:'key',x:c4,y:r1,label:'CONTROL POWER',pos:[false,true],ends:['OFF','ON']},
 {id:'estop',kind:'mush',x:c3,y:r2,label:'EMERGENCY\nSTOP',key:'Escape'},
 {id:'estopReset',kind:'pb',x:c4,y:r2,label:'EMERGENCY\nRESET',color:'blue',key:'T'},
 {id:'rideStop',kind:'pb',x:c3,y:r3,label:'RIDE STOP',color:'red',key:'X'},
 {id:'rideStart',kind:'pb',x:c4,y:r3,label:'RIDE START',color:'green',key:'I'},
 {id:'liftStop',kind:'pb',x:c3,y:r4,label:'LIFT STOP',color:'red',key:'J'},
 {id:'liftStart',kind:'pb',x:c4,y:r4,label:'LIFT START',color:'green',key:'K'}
]
// Engraved plates: [color, x0, y0, x1, y1] in desk fractions.
export const plates=[['green',0,0,.245,1],['green',.241,.79,.745,1],['red',.748,0,1,1]]
// The PanelView's bezel, and the picture in it.
export const tablet={x0:.255,y0:.09,x1:.74,y1:.77}
export const picture={x0:.353,y0:.212,x1:.643,y1:.612}
// Key angles (radians, negative to the right); the floor's selector points up
// to the left with the floor up, as photographed.
export const keyAngle={auto:.6,manual:-.6,hold:.6,release:-.6,false:.6,true:-.6,1:.6,0:-.6}

export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0,rapid=Math.floor(t*5)%2===0
 const st=s.stationTrain,auto=d.mode==='auto'
 const moving=s.trains.some(x=>['depart','advance'].includes(x.phase))
 const locks=st?st.seats.map(x=>x.sensed):[]
 const allLocked=locks.length&&locks.every(Boolean)
 const latched=d.estop||s.latched
 const faults=s.activeFaults.length>0,ready=on&&(moving||!!s.sequence||(auto?s.dispatchReady:s.canAdvance)&&flash)
 return {
  power:on,
  ready,dispatchL:ready,dispatchR:ready,
  lockAll:on&&!!st&&(s.locked&&(allLocked||flash)),
  unlockAll:on&&!!st&&!s.locked,
  ack:on&&(s.alarms.length?rapid:faults),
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
  if(d<.115&&d<bd){bd=d;best=c}
 }
 return best
}
