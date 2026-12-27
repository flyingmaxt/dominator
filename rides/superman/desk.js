// Superman's operator panel, control by control: ids, legends, lamps and the
// keyboard. DOM-free; panel.js builds it.
//
// From the operators' video of the sister ride at Great America (a still of
// the whole panel, 55 s) and forum photographs of the same one: a green plate
// with the harness buttons and the dispatch, a red one with keys, stops and
// drives, an Allen-Bradley PanelView between them. No photograph of the one
// at Great Adventure has turned up; its single station matches the single
// dispatch button of the one shown (REALISM.md). x and y are millimeters on
// each plate; plates and spacing are scaled from the 800T buttons.
//
// Lamps, from the video: a row's button is lit while it is held and once the
// row is locked, and flashes while a seat of it that was told to lock is
// still open. The others follow the rest of the game: flashing while the
// control can be used, steady while its function is active.
import {CARS,SEATS} from './track.js'
const row=r=>({id:'row'+(r+1),kind:'guard',plate:'green',label:'ROW '+(r+1),color:'amber',hold:true,key:'Digit'+(r+1)})
export const controls=[
 {id:'allRows',kind:'guard',plate:'green',label:'ALL ROWS',color:'amber',hold:true,key:'Digit9'},
 ...Array.from({length:CARS},(_,r)=>row(r)),
 {id:'flapUnlock',kind:'guard',plate:'green',label:'FLAP\nUNLOCK',color:'amber',key:'F'},
 {id:'lockHarness',kind:'guard',plate:'green',label:'LOCK\nHARNESS',color:'amber',key:'L'},
 {id:'latchHarness',kind:'guard',plate:'green',label:'LATCH\nHARNESS',color:'amber',key:'K'},
 {id:'unlockHarness',kind:'guard',plate:'green',label:'UNLOCK\nHARNESS',color:'amber',key:'U'},
 {id:'pvEnable',kind:'flush',plate:'green',label:'PANELVIEW\nENABLE',hold:true,key:'H'},
 {id:'dispatch',kind:'guard',plate:'green',label:'ADVANCE\nDISPATCH',color:'green',hold:true,key:'Space'},
 {id:'panelPower',kind:'key',plate:'red',label:'PANEL',pos:[false,true],ends:['OFF','ENABLE']},
 {id:'power',kind:'pilot',plate:'red',label:'CONTROL\nPOWER ON',color:'clear'},
 {id:'estopReset',kind:'guard',plate:'red',label:'E-STOP\nRESET',color:'green',key:'T'},
 {id:'estop',kind:'mush',plate:'red',label:'E-STOP',key:'Escape'},
 {id:'transferKey',kind:'key',plate:'red',label:'TRANSFER',pos:[false,true],ends:['OFF','ENABLE'],key:'R'},
 {id:'chassisUp',kind:'guard',plate:'red',label:'CHASSIS\nUP',color:'green',hold:true,key:'Y'},
 {id:'rideStart',kind:'guard',plate:'red',label:'RIDE\nSTART',color:'green',key:'I'},
 {id:'rideStop',kind:'guard',plate:'red',label:'RIDE\nSTOP',color:'red',key:'X'},
 {id:'bypass',kind:'key',plate:'red',label:'MAINTENANCE',pos:[false,true],ends:['OFF','BYPASS'],key:'B'},
 {id:'chassisDown',kind:'guard',plate:'red',label:'CHASSIS\nDOWN',color:'green',hold:true,key:'J'},
 {id:'liftStart',kind:'guard',plate:'red',label:'LIFT\nSTART',color:'green',key:'O'},
 {id:'liftStop',kind:'guard',plate:'red',label:'LIFT\nSTOP',color:'red',key:'P'},
 {id:'mode',kind:'key',plate:'red',label:'OPERATION',pos:['auto','manual'],ends:['AUTO','MANUAL'],key:'M'},
 {id:'ack',kind:'guard',plate:'red',label:'ACKNOWLEDGE',color:'green',key:'N'},
 {id:'trainBypass',kind:'key',plate:'red',label:'TRAIN ERROR\nBYPASS',pos:[false,true],ends:['OFF','ON']}
]
export const keyAngle={auto:.6,manual:-.6,false:.6,true:-.6}

export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0,rapid=Math.floor(t*5)%2===0
 const st=s.stationTrain,ok=on&&!!st&&!s.harnessBlock,latched=d.estop||s.latched,faults=s.activeFaults.length>0
 const rows=Array.from({length:CARS},(_,r)=>{
  if(!on)return false
  if(d['row'+(r+1)]||d.allRows)return true
  if(!st||st.v)return false
  const q=st.seats.slice(r*SEATS,r*SEATS+SEATS)
  // Told to lock, or to open, and not there yet.
  return q.some(x=>x.cmd===2&&!x.sensed||x.cmd===0&&x.pin>0)?rapid:q.every(x=>x.sensed)
 })
 const all=f=>!!st&&st.seats.every(f),can=ok&&flash
 return {
  ...Object.fromEntries(rows.map((v,r)=>['row'+(r+1),v])),allRows:on&&(d.allRows||rows.every(Boolean)),
  flapUnlock:on&&!!st&&(all(x=>x.flap<.05)||can&&!s.locked&&!st.flapsOut),
  latchHarness:on&&!!st&&(all(x=>x.pin===1)||can&&st.seats.some(x=>x.cmd===0)),
  lockHarness:on&&!!st&&(all(x=>x.sensed)||can&&st.seats.some(x=>x.cmd===1)),
  unlockHarness:on&&!!st&&(all(x=>x.pin===0)||can&&s.locked&&!st.unlocked),
  dispatch:on&&(!!s.sequence||s.clearing||(d.mode==='auto'?s.dispatchReady:s.canAdvance)&&flash),
  power:on,
  estopReset:on&&(d.estop||s.latched&&flash),
  chassisUp:on&&!!st&&(st.tilt>.999||!s.raiseBlock&&flash),
  chassisDown:on&&!!st&&(st.tilt<.001&&s.floor>.995||s.chassisStuck&&rapid),
  rideStart:on&&(s.run&&!s.stopping||!s.run&&!latched&&!faults&&!s.alarms.length&&flash),
  rideStop:on&&(s.stopping?flash:!s.run),
  liftStart:on&&(s.chainOn||s.run&&!s.liftRun&&!latched&&flash),
  liftStop:on&&s.run&&!s.liftRun,
  ack:on&&(s.alarms.length?rapid:faults)
 }
}
