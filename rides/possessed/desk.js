// Vertical Velocity reference panel with the player's Dorney Park corrections.
// The two uncovered guarded buttons share the simulator's dispatch request.
// What the buttons and lamps do follows the Vertical Velocity lead's
// walkthrough of that panel (2014): HOME POSITION and HARNESS RELEASE are
// push and hold, TEST runs the LIM test, AUTO MODE blinks rapidly after a
// stop or an error, the trouble lamp blinks rapidly for some errors and is
// lit solid for severe ones.
export const controls=[
 // id, kind, x, y (fractions of the desk), label, colour
 {id:'autoLamp',kind:'pb',x:.084,y:.15,label:'AUTO\nMODE',color:'green'},
 {id:'manualLamp',kind:'pb',x:.212,y:.15,label:'MANUAL\nMODE',color:'amber'},
 {id:'troubleReset',kind:'pb',x:.337,y:.15,label:'TROUBLE\nRESET',color:'red',key:'T'},
 {id:'rideOn',kind:'pb',x:.337,y:.33,label:'RIDE ON',color:'white',key:'O'},
 {id:'test',kind:'pb',x:.337,y:.5,label:'TEST',color:'amber',key:'P',hold:true},
 {id:'jogR',kind:'pb',x:.084,y:.68,label:'JOG\nREVERSE',color:'amber',hold:true},
 {id:'jogF',kind:'pb',x:.212,y:.68,label:'JOG\nFORWARD',color:'amber',hold:true},
 {id:'home',kind:'pb',x:.337,y:.68,label:'HOME\nPOSITION',color:'amber',key:'H',hold:true},
 {id:'reset',kind:'key',x:.084,y:.89,label:'RIDE\nRESET',pos:['','RESET'],spring:true,key:'K'},
 {id:'mode',kind:'key',x:.212,y:.89,label:'MAN     AUTO',pos:['manual','auto'],key:'M'},
 {id:'system',kind:'key',x:.337,y:.89,label:'OFF   START\nAUTO',pos:['off','start','auto'],key:'U'},
 {id:'estop0',kind:'mush',x:.472,y:.15,label:'E STOP',color:'red',key:'Escape'},
 {id:'rideStop',kind:'mush',x:.472,y:.33,label:'RIDE STOP',color:'red'},
 {id:'power',kind:'key',x:.472,y:.89,label:'CONTROL\nPOWER\nOFF        ON',pos:[false,true]},
 {id:'entrance',kind:'sel',x:.635,y:.68,label:'ENTRANCE\nGATES\nLOCK        UNLOCK',key:'G'},
 {id:'exit',kind:'sel',x:.8,y:.68,label:'EXIT\nGATE\nLOCK        UNLOCK',key:'X'},
 {id:'release',kind:'pb',x:.952,y:.66,label:'HARNESS\nRELEASE',color:'green',key:'R',hold:true},
 {id:'operatorGates',kind:'sel',x:.635,y:.88,label:'OPERATOR GATES\nLOCK        UNLOCK',key:'L'},
 {id:'dispatchLeft',kind:'pb',x:.8,y:.88,label:'DISPATCH',color:'green',hold:true},
 {id:'dispatch',kind:'pb',x:.952,y:.88,label:'DISPATCH',color:'green',key:'Space',hold:true}
]
export const zones={yellow:[.012,.418],red:[.418,.528],green:[.528,.988]}
// Lamp states from what the PLC knows. flash is a 1 Hz square wave for a
// control that can be used; rapid is Intamin's fast blink (rate estimated).
export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0,rapid=Math.floor(t*6)%2===0
 const manual=d.mode==='manual'
 const jog=s.manualReady&&s.train.phase==='stopped'
 const active=s.faults.filter(f=>f.active)
 const severe=d.estop.some(Boolean)||d.latched||active.some(f=>f.needsTech)
 const l={
  // AUTO MODE: lit while the ride runs in auto, blinking rapidly once it
  // has stopped or has an error.
  autoLamp:on&&d.mode==='auto'&&d.system!=='off'&&(s.run&&!active.length||rapid),
  manualLamp:on&&manual,
  // The trouble lamp: solid for a severe error, a rapid blink otherwise.
  troubleReset:on&&(severe||active.length>0&&rapid),
  test:on&&!!d.test,
  // RIDE ON: lit while the ride is on; flashes when it can be pressed.
  rideOn:on&&(d.rideOn&&d.pump||!d.latched&&!d.estop.some(Boolean)&&flash),
  jogR:jog&&(d.jog===-1||flash),jogF:jog&&(d.jog===1||flash),
  home:on&&manual&&(s.train.phase==='creep'&&!!s.train.homing||jog&&!s.home&&flash),
  release:on&&(s.canRelease&&flash||s.releasing),
  dispatch:on&&(s.canDispatch&&flash||s.dispatching||s.train.phase==='launch'||s.recovering&&(s.train.phase==='drive'||flash))
 }
 l.dispatchLeft=l.dispatch
 return l
}
// The control under a point on the desk (fractions).
export function deskHit(nx,ny,aspect=1.85){
 let best=null,bd=1e9
 for(const c of controls){
  const d=Math.hypot((c.x-nx)*aspect,c.y-ny)
  if(d<bd){bd=d;best=c}
 }
 return bd<.075?best:null
}
// ---- The PanelView 550 screen: a monochrome page chosen with F1-F5.
export const pages=['MAIN','HARNESS','ALARMS','CYCLE','EVENTS']
export function drawHMI(ctx,w,h,s,page=0){
 const S=s.sensed,d=s.desk
 ctx.fillStyle=d.power?'#b8b29a':'#4a4a40';ctx.fillRect(0,0,w,h)
 if(!d.power){return}
 ctx.fillStyle='#1e2018';ctx.textAlign='left';ctx.textBaseline='top'
 const f=Math.min(h/12.5,w/22),line=(i,t,x=.03)=>ctx.fillText(t,x*w,(.2+i*1.05)*f,w*(.98-x))
 ctx.font='bold '+f+'px "Courier New", monospace'
 ctx.fillText('POSSESSED   '+pages[page],.03*w,.15*f)
 ctx.fillRect(.03*w,1.25*f,.94*w,Math.max(1,f*.06))
 ctx.font=f*.92+'px "Courier New", monospace'
 const inh=s.inhibits.filter(text=>!['WEATHER HOLD','SERVICE HOLD'].includes(text))
 if(page===0){
  // The main screen as on Vertical Velocity's PanelView: the gates and the
  // light curtains, the cycle and the train position, the last message,
  // then a reading for each swing past the station sensor, the time and
  // the cycle count. The curtain boxes and the swing units are illegible
  // in the footage; they are estimates here.
  ctx.fillStyle=d.power?'#b8b29a':'#4a4a40';ctx.fillRect(0,0,w,1.3*f)
  ctx.fillStyle='#1e2018';ctx.font='bold '+f+'px "Courier New", monospace'
  const mid=(y,t)=>{ctx.textAlign='center';ctx.fillText(t,w/2,y*f,w*.94);ctx.textAlign='left'}
  mid(.15,d.mode==='manual'?'ManualMode':d.system==='off'?'SystemOff':'AutoMode')
  ctx.font=f*.92+'px "Courier New", monospace'
  const box=(x,y,t)=>{ctx.fillText(t,x*w,y*f);ctx.strokeRect(x*w-f*.15,(y-.1)*f,ctx.measureText(t).width+f*.3,f*1.05)}
  const cur=i=>S.curtains[i]?'Fault':S.muted[i]?'Mute ':' OK  '
  ctx.lineWidth=Math.max(1,f*.06)
  ctx.fillText('Entrance',.04*w,1.6*f);box(.33,1.6,S.entranceClosed?'Locked':' Open ')
  ctx.fillText('LightCurtain',.55*w,1.6*f);box(.86,1.6,cur(0))
  ctx.fillText('Exit Gate',.04*w,2.85*f);box(.33,2.85,S.exitClosed?'Locked':' Open ')
  ctx.fillText('LightCurtain',.55*w,2.85*f);box(.86,2.85,cur(1))
  ctx.fillRect(.03*w,4.15*f,.94*w,Math.max(1,f*.05))
  mid(4.5,d.mode==='manual'?'Manual':'AutoCycle')
  mid(5.6,d.test&&s.plant.scan?'LIM Test '+Math.floor(s.plant.scan)+'/'+s.train.banks.length:S.home?'Load Unload':s.dispatching?S.clear?'Launch Delay':'Retracting':S.parked?'At Mark / Pins Off':s.recovering?'Hold To Run':S.phase==='stopped'?'Out Of Position':'')
  const msg=s.stop&&!s.run?s.stop.text:s.horn?'Starting':s.dispatching?'':S.phase!=='stopped'?'':inh.length?inh[0]:'Ready'
  mid(6.7,msg)
  if(!s.stop&&inh.length>1&&S.phase==='stopped')mid(7.7,inh[1])
  ctx.fillRect(.03*w,8.75*f,.94*w,Math.max(1,f*.05))
  const sw=S.swings.slice(0,5).map(v=>String(Math.min(9999,Math.round(1000/v))))
  while(sw.length<5)sw.push('0')
  const hh=Math.floor(s.hour??12),mm=Math.floor(((s.hour??12)%1)*60)
  ctx.fillText(sw.map(v=>v.padStart(4)).join(' ')+'  '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' '+String(s.cycles).padStart(4),.03*w,9.05*f,w*.94)
 }else if(page===1){
  // Two seats per row, row 1 at the front.
  const cw=w*.065
  for(let r=0;r<14;r++){
   const x=(.04+r*.066)*w
   ctx.fillText(String(r+1).padStart(2),x,2.2*f)
   for(let a=0;a<2;a++){
    const ok=S.locked[r*2+a],y=(3.6+a*1.5)*f
    ctx.strokeRect(x,y,cw*.8,f*1.2)
    if(ok)ctx.fillRect(x+2,y+2,cw*.8-4,f*1.2-4)
   }
  }
  line(7,s.contacts?'CONTACTS DISCONNECTED':'FILLED = HARNESS LOCKED')
  line(8,'SEAT 1 LOAD SIDE  SEAT 2 EXIT SIDE')
 }else if(page===2){
  const active=s.faults.filter(f=>f.active).sort((a,b)=>Number(b.needsTech||false)-Number(a.needsTech||false)||a.at-b.at)
  const stopped=s.stop&&!s.run
  if(!active.length&&!S.estop&&!stopped&&!d.latched)line(1.4,'NO ACTIVE ALARMS')
  let i=1.4
  if(S.estop){line(i,'E-STOP PRESSED');i++}
  if(stopped&&!S.estop){line(i,s.stop.text.toUpperCase());i++}
  for(const a of active.slice(s.alarmOffset||0)){if(i>8)break;line(i++,(a.ack?'  ':'* ')+a.text)}
  line(9.6,S.estop?'E-STOP CIRCUIT OPEN':d.latched?'RIDE RESET REQUIRED':active.length?'ENTER ACK    '+(active.some(a=>a.needsTech||a.supervisor)?'SERVICE':'TROUBLE RESET'):stopped?'START AUTO':'')
 }else if(page===3){
  line(1.4,'PHASE   '+(S.phase==='creep'?'JOG TO HOME':S.phase==='drive'?'HOLD TO RUN':S.phase.toUpperCase()))
  line(2.4,'PASS    '+(s.dispatching||S.phase==='stopped'||S.phase==='idle'?'-':Math.min(5,S.pass+1)+' OF 5'))
  line(3.4,'SPEED   '+S.speed.toFixed(1)+' MPH')
  line(4.4,'CYCLE   '+(s.away&&!s.dispatching?(s.train.t).toFixed(1)+' S':'-'))
  line(5.4,'CYCLES  '+s.cycles)
  line(6.4,'CONTACTS  '+(S.clear?'CLEAR':S.contacts?'CONNECTED':'TRANSIT'))
  line(7.4,'COOL    '+(s.coolLeft>0?Math.ceil(s.coolLeft)+' S':'MET')+'   PUMP '+(S.pump?'ON':'OFF'))
  line(8.4,'WIND    '+Math.round(S.wind)+' MPH   FANS '+(s.fans?'ON':'OFF'))
 }else{
  s.history.slice(s.eventOffset||0,(s.eventOffset||0)+9).forEach((e,i)=>{
   const seconds=Math.floor((s.startHour||0)*3600+e.at),m=Math.floor(seconds/60)%60,sec=seconds%60
   line(1.4+i,String(Math.floor(seconds/3600)%24).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0')+' '+e.message.slice(0,31))
  })
 }
 // Function key legend along the bottom.
 ctx.font=f*.75+'px "Courier New", monospace'
 pages.forEach((p,i)=>{ctx.fillText('F'+(i+1)+' '+(i===1?'LOCKS':p.slice(0,5)),(.02+i*.196)*w,h-f*1.05,w*.18)})
}
