// Possessed's operator desk, drawn from a photograph of the desk at
// Vertical Velocity (Six Flags Great America), an Intamin Impulse of the
// same generation. The player says Possessed's is similar, without the
// guarded second dispatch button, which is left off here.
// Three painted zones: yellow (ride mode and manual moves), a red strip
// (emergency stops and control power) and green (the Allen-Bradley PanelView
// 550 keypad terminal, the gate selectors, HARNESS RELEASE and DISPATCH).
// Labels are as printed on that desk. Two are only partly legible in the
// photo; the player, who works the ride, reads them as TROUBLE RESET and
// RIDE ON. DISPATCH is cut off in the photo, and the two mushroom heads
// carry no visible label. What each lamp means is a game assumption.
export const controls=[
 // id, kind, x, y (fractions of the desk), label, colour
 {id:'autoLamp',kind:'pb',x:.084,y:.15,label:'AUTO\nMODE',color:'green'},
 {id:'manualLamp',kind:'pb',x:.212,y:.15,label:'MANUAL\nMODE',color:'amber'},
 {id:'troubleReset',kind:'pb',x:.337,y:.15,label:'TROUBLE\nRESET',color:'red',key:'T'},
 {id:'pump',kind:'pb',x:.337,y:.33,label:'PUMP ON',color:'white',key:'P'},
 {id:'rideOn',kind:'pb',x:.337,y:.5,label:'RIDE ON',color:'amber',key:'O'},
 {id:'jogR',kind:'pb',x:.084,y:.68,label:'JOG\nREVERSE',color:'amber',hold:true},
 {id:'jogF',kind:'pb',x:.212,y:.68,label:'JOG\nFORWARD',color:'amber',hold:true},
 {id:'home',kind:'pb',x:.337,y:.68,label:'HOME\nPOSITION',color:'amber',key:'H'},
 {id:'reset',kind:'key',x:.084,y:.89,label:'RIDE\nRESET',pos:['','RESET'],spring:true,key:'K'},
 {id:'mode',kind:'key',x:.212,y:.89,label:'MAN     AUTO',pos:['manual','auto'],key:'M'},
 {id:'system',kind:'key',x:.337,y:.89,label:'OFF   START\nAUTO',pos:['off','start','auto']},
 {id:'estop0',kind:'mush',x:.472,y:.13,color:'clear',key:'Escape'},
 {id:'estop1',kind:'mush',x:.472,y:.32,color:'red'},
 {id:'power',kind:'key',x:.472,y:.89,label:'CONTROL\nPOWER\nOFF        ON',pos:[false,true]},
 {id:'entrance',kind:'sel',x:.635,y:.68,label:'ENTRANCE\nGATES\nCLOSE        OPEN',key:'G'},
 {id:'exit',kind:'sel',x:.8,y:.68,label:'EXIT\nGATE\nCLOSE        OPEN',key:'X'},
 {id:'release',kind:'pb',x:.952,y:.66,label:'HARNESS\nRELEASE',color:'green',key:'R'},
 {id:'dispatch',kind:'pb',x:.952,y:.88,label:'DISPATCH',color:'green',key:'D'}
]
export const zones={yellow:[.012,.418],red:[.418,.528],green:[.528,.988]}
// Lamp states from what the PLC knows. flash is a 1 Hz square wave.
export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0
 const manual=d.mode==='manual'
 const jog=on&&d.rideOn&&!d.latched&&manual&&s.train.phase==='stopped'&&s.train.inStation&&d.pump&&!d.estop.some(Boolean)
 const l={
  autoLamp:on&&d.mode==='auto'&&d.system==='auto',
  manualLamp:on&&manual,
  // TROUBLE RESET flashes while a fault or the E-stop circuit needs it.
  troubleReset:on&&(s.faults.some(f=>f.active)||d.estop.some(Boolean)||d.latched)&&flash,
  pump:on&&(d.pump||flash),
  // RIDE ON: lit while the ride is on; flashes when it can be pressed.
  rideOn:on&&(d.rideOn||!d.latched&&!d.estop.some(Boolean)&&flash),
  jogR:jog&&(d.jog===-1||flash),jogF:jog&&(d.jog===1||flash),
  home:on&&manual&&(s.train.phase==='creep'||jog&&!s.home&&flash),
  release:on&&(s.canRelease&&flash||t-s.releasedAt<2.5&&s.home),
  dispatch:on&&(s.canDispatch&&flash||s.train.phase==='launch')
 }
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
 const inh=s.inhibits
 if(page===0){
  line(1.4,'MODE    '+(S.auto?'AUTO':d.mode==='manual'?'MANUAL':'SYSTEM '+d.system.toUpperCase()))
  line(2.4,'TRAIN   '+(S.home?'HOME':S.phase==='stopped'?'NOT HOME':'IN CYCLE  PASS '+Math.min(5,S.pass+1)))
  line(3.4,'PUMP    '+(S.pump?'RUNNING':'OFF'))
  line(4.4,'GATES   ENT '+(S.entranceClosed?'CLOSED':'OPEN  ')+' EXIT '+(S.exitClosed?'CLOSED':'OPEN'))
  line(5.4,'HARNESS '+S.locked.filter(Boolean).length+'/28 LOCKED')
  line(6.4,'WIND    '+Math.round(S.wind)+' MPH   RIDE '+(S.rideOn?'ON':'OFF')+'  ENABLE '+(S.enable?'ON':'OFF'))
  line(8,inh.length?'NOT READY: '+inh[0]:'READY TO DISPATCH')
  if(inh.length>1)line(9,'          '+inh[1])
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
  line(7,'FILLED = HARNESS LOCKED')
  line(8,'SEAT 1 LOAD SIDE  SEAT 2 EXIT SIDE')
 }else if(page===2){
  const active=S.faults
  if(!active.length&&!S.estop)line(1.4,'NO ACTIVE ALARMS')
  let i=1.4
  if(S.estop){line(i,'E-STOP PRESSED');i++}
  for(const a of active.slice(0,6)){line(i,a);i++}
  line(9.6,'TROUBLE RESET TO CLEAR')
 }else if(page===3){
  line(1.4,'PHASE   '+S.phase.toUpperCase())
  line(2.4,'PASS    '+(S.phase==='stopped'||S.phase==='idle'?'-':Math.min(5,S.pass+1)+' OF 5'))
  line(3.4,'SPEED   '+S.speed.toFixed(1)+' MPH')
  line(4.4,'CYCLE   '+(s.away?(s.train.t).toFixed(1)+' S':'-'))
  line(5.4,'CYCLES  '+s.cycles)
  line(6.4,'RIDERS  '+s.riders)
 }else{
  s.history.slice(0,9).forEach((e,i)=>{
   const m=Math.floor(e.at/60),sec=Math.floor(e.at%60)
   line(1.4+i,String(m).padStart(3)+':'+String(sec).padStart(2,'0')+' '+e.message.slice(0,31))
  })
 }
 // Function key legend along the bottom.
 ctx.font=f*.75+'px "Courier New", monospace'
 pages.forEach((p,i)=>{ctx.fillText('F'+(i+1)+' '+(i===1?'LOCKS':p.slice(0,5)),(.02+i*.196)*w,h-f*1.05,w*.18)})
}
