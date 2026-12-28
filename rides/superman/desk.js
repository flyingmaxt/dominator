// Superman's operator panel, control by control: ids, legends, lamps and the
// keyboard. DOM-free; panel.js builds it.
//
// From the operators' video of the sister ride at Great America (a still of
// the whole panel, 55 s) and forum photographs of the same one: a green plate
// with the harness buttons and the dispatch, a red one with keys, stops and
// drives, an Allen-Bradley PanelView between them. No photograph of the one
// at Great Adventure has turned up. x and y are millimeters from the middle of
// the PanelView: the still was straightened by the four corners of the
// terminal, whose size is the maker's, and every button measured. At Great
// America a red lockout cover is shut over a second dispatch button at the
// left of the bottom strip; here that button is free (the player), and as on
// the builder's other panels in this game the two are pressed together, one
// with each hand (an estimate, REALISM.md).
//
// Lamps, from the video: a row's button is lit while it is held and once the
// row is locked, and flashes while a seat of it that was told to lock is
// still open. The others follow the rest of the game: flashing while the
// control can be used, steady while its function is active.
import {CARS,SEATS} from './track.js'
const gx=[-455,-381,-306,-230],gy=[73,-16,-108,-199]          // the green plate's columns and rows
const row=r=>({id:'row'+(r+1),x:gx[r%4],y:gy[1+(r>>2)],kind:'pb',long:1.4,plate:'green',label:'ROW '+(r+1),color:'amber',hold:true,key:'Digit'+(r+1)})
export const controls=[
 {id:'allRows',x:-455,y:73,kind:'pb',long:1.4,plate:'green',label:'ALL\nROWS',color:'amber',hold:true,key:'Digit9'},
 ...Array.from({length:CARS},(_,r)=>row(r)),
 {id:'flapUnlock',x:-455,y:-199,kind:'pb',long:1.4,plate:'green',label:'FLAP\nUNLOCK',color:'amber',key:'F'},
 {id:'lockHarness',x:-381,y:-199,kind:'pb',long:1.4,plate:'green',label:'LOCK\nHARNESS',color:'amber',key:'L'},
 {id:'latchHarness',x:-306,y:-199,kind:'pb',long:1.4,plate:'green',label:'LATCH\nHARNESS',color:'amber',key:'K'},
 {id:'unlockHarness',x:-230,y:-199,kind:'pb',long:1.4,plate:'green',label:'UNLOCK\nHARNESS',color:'amber',key:'U'},
 {id:'pvEnable',x:-1,y:-193,kind:'flush',plate:'green',label:'PANELVIEW\nENABLE',hold:true,key:'H'},
 {id:'dispatchL',x:-162,y:-196,kind:'pb',long:1.4,plate:'green',label:'ADVANCE\nDISPATCH',color:'green',hold:true,key:'Enter'},
 {id:'dispatchR',x:160,y:-196,kind:'pb',long:1.4,plate:'green',label:'ADVANCE\nDISPATCH',color:'green',hold:true,key:'Space'},
 {id:'panelPower',x:228,y:74,kind:'key',plate:'red',label:'PANEL',pos:[false,true],ends:['OFF','ENABLE']},
 {id:'power',x:302,y:74,kind:'pilot',plate:'red',label:'CONTROL\nPOWER ON',color:'clear'},
 {id:'estopReset',x:376,y:74,kind:'pb',long:1.4,plate:'red',label:'E-STOP\nRESET',color:'green',key:'T'},
 {id:'estop',x:448,y:74,kind:'mush',plate:'red',label:'E-STOP',key:'Escape'},
 {id:'transferKey',x:228,y:-17,kind:'key',plate:'red',label:'TRANSFER',pos:[false,true],ends:['OFF','ENABLE'],key:'R'},
 {id:'chassisUp',x:302,y:-17,kind:'pb',long:1.4,plate:'red',label:'CHASSIS\nUP',color:'green',hold:true,key:'E'},
 {id:'rideStart',x:376,y:-17,kind:'pb',long:1.4,plate:'red',label:'RIDE START',color:'green',key:'I'},
 {id:'rideStop',x:448,y:-17,kind:'pb',long:1.4,plate:'red',label:'RIDE STOP',color:'red',key:'X'},
 {id:'bypass',x:228,y:-107,kind:'key',plate:'red',label:'MAINTENANCE',pos:[false,true],ends:['OFF','BYPASS'],key:'B'},
 {id:'chassisDown',x:302,y:-107,kind:'pb',long:1.4,plate:'red',label:'CHASSIS\nDOWN',color:'green',hold:true,key:'C'},
 {id:'liftStart',x:376,y:-107,kind:'pb',long:1.4,plate:'red',label:'LIFT START',color:'green',key:'O'},
 {id:'liftStop',x:448,y:-107,kind:'pb',long:1.4,plate:'red',label:'LIFT STOP',color:'red',key:'J'},
 {id:'mode',x:228,y:-195,kind:'key',plate:'red',label:'OPERATION',pos:['auto','manual'],ends:['AUTO','MANUAL'],key:'M'},
 {id:'ack',x:302,y:-195,kind:'pb',long:1.4,plate:'red',label:'ACKNOWLEDGE',color:'green',key:'N'},
 {id:'trainBypass',x:448,y:-195,kind:'key',plate:'red',label:'TRAIN ERROR\nBYPASS',pos:[false,true],ends:['OFF','ON'],key:'Z'}
]
// The gray box to the left of the desk (forum photograph): speakers and
// recorded announcements. Its middle button's label is worn blank there.
const bx=[-664,-607,-551],by=[131,76,18,-41]
const sel=(id,label,c,r,kind='glow')=>({id,label,x:bx[c],y:by[r],kind,color:'green',plate:'box',pos:[false,true],ends:['OFF','ON'],speaker:true})
const say=(id,label,c,r)=>({id,label,x:bx[c],y:by[r],kind:'flush',plate:'box',spiel:true})
export const audio=[
 sel('autoSpiels','AUTO SPIELS',1,0),sel('queueSpeakers','QUEUE SPEAKERS',2,0),
 sel('stationSpeakers','STATION SPEAKERS',0,1,'sel'),sel('liftSpeakers','LIFT SPEAKERS',1,1),sel('brakeSpeakers','BRAKE SPEAKERS',2,1),
 say('spiel1','SPIEL 1:\nLOADING',0,2),say('spiel2','',1,2),say('spiel3','SPIEL 3:\nUNLOADING',2,2),
 say('spiel4','SPIEL 4:\nDOWNTIME',0,3),say('spiel5','SPIEL 5:\nWEATHER',1,3)
]
export const audioBox={x0:-706,y0:-84,x1:-510,y1:180},plugs=[[bx[0],by[0]],[bx[2],by[3]]]
// Plates, the terminal and its picture and the desk's sheet steel: left,
// bottom, right, top.
export const plates=[['green',-492,-223,-191,139],['green',-191,-223,192,-139],['red',193,-223,487,134]]
export const tablet={x0:-185,y0:-133.5,x1:185,y1:133.5},picture={x0:-107,y0:-75,x1:108,y1:79}
export const sheet={x0:-500,y0:-268,x1:496,y1:203}
export const W=1202,H=471,midX=-105,midY=-32.5
// The control nearest a point of the desk, within reach.
export function deskHit(x,y){
 let best=null,bd=30
 for(const c of [...controls,...audio]){const d=Math.hypot(c.x-x,c.y-y);if(d<bd){bd=d;best=c}}
 return best
}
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
 const all=f=>!!st&&st.seats.every(f),can=ok&&flash,send=on&&(!!s.sequence||s.clearing||(d.mode==='auto'?s.dispatchReady:s.canAdvance)&&flash)
 return {
  ...Object.fromEntries(rows.map((v,r)=>['row'+(r+1),v])),allRows:on&&(d.allRows||rows.every(Boolean)),
  flapUnlock:on&&!!st&&(all(x=>x.flap<.05)||can&&!s.locked&&(s.evac?s.feetHeld:!st.flapsOut)),
  latchHarness:on&&!!st&&(all(x=>x.pin===1)||can&&st.seats.some(x=>x.cmd===0)),
  lockHarness:on&&!!st&&(all(x=>x.sensed)||can&&st.seats.some(x=>x.cmd===1)),
  unlockHarness:on&&!!st&&(all(x=>x.pin===0)||can&&s.locked&&!st.unlocked),
  dispatchL:send,dispatchR:send,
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
