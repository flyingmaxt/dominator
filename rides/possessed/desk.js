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
// The drawing works on any 2D canvas context: the side panel draws it in
// the page and the booth view draws it into the desk's texture.
export const controls=[
 // id, kind, x, y (fractions of the desk), label, colour
 {id:'autoLamp',kind:'pb',x:.115,y:.15,label:'AUTO\nMODE',color:'green'},
 {id:'manualLamp',kind:'pb',x:.235,y:.15,label:'MANUAL\nMODE',color:'amber'},
 {id:'troubleReset',kind:'pb',x:.355,y:.15,label:'TROUBLE\nRESET',color:'red',key:'T'},
 {id:'pump',kind:'pb',x:.355,y:.33,label:'PUMP ON',color:'white',key:'P'},
 {id:'rideOn',kind:'pb',x:.355,y:.5,label:'RIDE ON',color:'amber',key:'O'},
 {id:'jogR',kind:'pb',x:.115,y:.69,label:'JOG\nREVERSE',color:'amber',hold:true},
 {id:'jogF',kind:'pb',x:.235,y:.69,label:'JOG\nFORWARD',color:'amber',hold:true},
 {id:'home',kind:'pb',x:.355,y:.69,label:'HOME\nPOSITION',color:'amber',key:'H'},
 {id:'reset',kind:'key',x:.09,y:.89,label:'RIDE\nRESET',pos:['','RESET'],spring:true,key:'K'},
 {id:'mode',kind:'key',x:.22,y:.89,label:'MAN     AUTO',pos:['manual','auto'],key:'M'},
 {id:'system',kind:'key',x:.355,y:.89,label:'OFF   START\nAUTO',pos:['off','start','auto']},
 {id:'estop0',kind:'mush',x:.472,y:.13,color:'clear',key:'Escape'},
 {id:'estop1',kind:'mush',x:.472,y:.32,color:'red'},
 {id:'power',kind:'key',x:.472,y:.89,label:'CONTROL\nPOWER\nOFF        ON',pos:[false,true]},
 {id:'entrance',kind:'sel',x:.635,y:.69,label:'ENTRANCE\nGATES\nCLOSE        OPEN',key:'G'},
 {id:'exit',kind:'sel',x:.8,y:.69,label:'EXIT\nGATE\nCLOSE        OPEN',key:'X'},
 {id:'release',kind:'pb',x:.952,y:.66,label:'HARNESS\nRELEASE',color:'green',key:'R'},
 {id:'dispatch',kind:'pb',x:.952,y:.88,label:'DISPATCH',color:'green',key:'D'}
]
export const zones={yellow:[.012,.418],red:[.418,.528],green:[.528,.988]}
export const screen={x:.585,y:.05,w:.36,h:.33}
const colors={
 green:['#1a5a2a','#55ff7a'],amber:['#7a3d10','#ffad3a'],red:['#3a0b10','#ff3d3d'],white:['#8f877b','#fff6dc'],clear:['#d8d2d0','#fff']
}
// Lamp states from what the PLC knows. flash is a 1 Hz square wave.
export function lamps(s,t){
 const d=s.desk,on=d.power,flash=Math.floor(t*2)%2===0
 const manual=d.mode==='manual'
 const jog=on&&manual&&s.train.phase==='stopped'&&s.train.inStation&&d.pump&&!d.estop.some(Boolean)
 const l={
  autoLamp:on&&d.mode==='auto'&&d.system==='auto',
  manualLamp:on&&manual,
  // TROUBLE RESET flashes while a fault or the E-stop circuit needs it.
  troubleReset:on&&(s.faults.some(f=>f.active)||d.estop.some(Boolean)||d.latched)&&flash,
  pump:on&&d.pump,
  // RIDE ON: lit while the ride is on; flashes when it can be pressed.
  rideOn:on&&(d.rideOn||!d.latched&&!d.estop.some(Boolean)&&flash),
  jogR:jog,jogF:jog,home:jog&&!s.home,
  release:on&&s.canRelease,
  dispatch:on&&s.canDispatch
 }
 return l
}
function wrap(ctx,text,x,y,size){
 const lines=text.split('\n')
 lines.forEach((ln,i)=>ctx.fillText(ln,x,y+(i-(lines.length-1))*size*1.12))
}
// Draw the desk face into a w x h region. ui: {lamps, pressed:Set, desk}.
export function drawDesk(ctx,w,h,ui){
 const {lamps:L,pressed,desk}=ui
 ctx.save()
 ctx.fillStyle='#9ea3a6';ctx.fillRect(0,0,w,h)
 ctx.fillStyle='#7d8286';ctx.fillRect(0,0,w,h*.025);ctx.fillRect(0,h*.975,w,h*.025)
 const paint=(a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(a*w,h*.03,(b-a)*w,h*.94)}
 paint(...zones.yellow,'#c9a22a');paint(...zones.red,'#b3171d');paint(...zones.green,'#3c7a3a')
 // Wear: darker streaks and grime on the painted plates.
 ctx.globalAlpha=.08;ctx.fillStyle='#000'
 for(let i=0;i<40;i++){const x=((i*97)%100)/100*w,y=((i*61)%100)/100*h;ctx.fillRect(x,y,w*.004,h*.06)}
 ctx.globalAlpha=1
 // Screws round the frame.
 ctx.fillStyle='#d8dcde'
 for(const [x,y] of [[.01,.02],[.5,.02],[.99,.02],[.01,.98],[.99,.98],[.01,.5],[.99,.5]]){ctx.beginPath();ctx.arc(x*w,y*h,w*.004,0,7);ctx.fill()}
 const r=Math.min(w,h)*.045,font=Math.max(8,h*.024)
 ctx.textAlign='center';ctx.textBaseline='alphabetic'
 for(const c of controls){
  const x=c.x*w,y=c.y*h,down=pressed?.has(c.id)
  ctx.fillStyle='#161616';ctx.font='600 '+font+'px Arial, sans-serif'
  if(c.label){
   const top=c.kind==='key'||c.kind==='sel'?y-r*1.45:y-r*1.25
   wrap(ctx,c.label,x,top,font)
  }
  if(c.kind==='pb'){
   // Chrome bezel and lens; lit lenses glow.
   ctx.fillStyle='#c9ccce';ctx.beginPath();ctx.arc(x,y,r*1.08,0,7);ctx.fill()
   ctx.fillStyle='#8a8e91';ctx.beginPath();ctx.arc(x,y,r*.98,0,7);ctx.fill()
   const [off,lit]=colors[c.color]||colors.amber,on=L?.[c.id]
   const g=ctx.createRadialGradient(x-r*.25,y-r*.3,r*.1,x,y,r*.85)
   g.addColorStop(0,on?'#fff':shade(off,1.6));g.addColorStop(.35,on?lit:off);g.addColorStop(1,on?shade(lit,.7):shade(off,.6))
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y+(down?r*.06:0),r*.8,0,7);ctx.fill()
   if(on){ctx.globalAlpha=.25;ctx.fillStyle=lit;ctx.beginPath();ctx.arc(x,y,r*1.5,0,7);ctx.fill();ctx.globalAlpha=1}
  }else if(c.kind==='mush'){
   ctx.fillStyle='#c9ccce';ctx.beginPath();ctx.arc(x,y,r*1.1,0,7);ctx.fill()
   const head=c.color==='red'?['#ff9a9a','#e0505a']:['#fbf7f5','#cfc4c2']
   const g=ctx.createRadialGradient(x-r*.3,y-r*.35,r*.2,x,y,r*1.45)
   g.addColorStop(0,head[0]);g.addColorStop(1,head[1])
   const out=desk?.estop?.[+c.id.at(-1)]
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*(out?1.3:1.42),0,7);ctx.fill()
   ctx.strokeStyle='#0003';ctx.lineWidth=r*.08;ctx.stroke()
  }else if(c.kind==='key'||c.kind==='sel'){
   ctx.fillStyle='#c9ccce';ctx.beginPath();ctx.arc(x,y,r*.95,0,7);ctx.fill()
   ctx.fillStyle=c.kind==='sel'?'#111':'#9aa0a4';ctx.beginPath();ctx.arc(x,y,r*.75,0,7);ctx.fill()
   // Turned position.
   let a=0
   if(c.kind==='sel')a=desk?.[c.id]?.6:-.6
   else if(c.id==='reset')a=down?.6:0
   else if(c.id==='mode')a=desk?.mode==='auto'?.6:-.6
   else if(c.id==='system')a=desk?.system==='off'?-.7:desk?.system==='start'?0:.7
   else if(c.id==='power')a=desk?.power?.6:-.6
   ctx.save();ctx.translate(x,y);ctx.rotate(a)
   if(c.kind==='sel'){ctx.fillStyle='#000';ctx.fillRect(-r*.22,-r*.72,r*.44,r*1.44);ctx.fillStyle='#fff';ctx.fillRect(-r*.06,-r*.68,r*.12,r*.6)}
   else{ctx.fillStyle='#3a3d40';ctx.fillRect(-r*.08,-r*.4,r*.16,r*.8);ctx.fillStyle='#c9b46a';ctx.fillRect(-r*.18,-r*1.15,r*.36,r*.75)}
   ctx.restore()
  }
 }
 ctx.restore()
}
function shade(hex,k){
 const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))))
 return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')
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
 const f=h/12.5,line=(i,t,x=.03)=>ctx.fillText(t,x*w,(.2+i*1.05)*f)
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
 pages.forEach((p,i)=>{ctx.fillText('F'+(i+1)+' '+p.slice(0,5),(.03+i*.19)*w,h-f*1.05)})
}
