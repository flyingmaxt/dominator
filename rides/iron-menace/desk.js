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
// reconstruction (see REALISM.md). The HMI's pages are a reconstruction too:
// the photo shows the panel PC at the Windows desktop before commissioning.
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
 {id:'ack',kind:'pb',x:c1,y:r4,label:'ACKNOWLEDGE',color:'blue',key:'A'},
 {id:'lampL',kind:'pilot',x:.405,y:r3,label:'ADVANCE & DISPATCH',color:'green'},
 {id:'lampR',kind:'pilot',x:.595,y:r3,label:'ADVANCE & DISPATCH',color:'green'},
 {id:'dispatchL',kind:'guard',x:.295,y:r4,label:'ADVANCE & DISPATCH',key:'F',hold:true},
 {id:'lockAll',kind:'pb',x:.405,y:r4,label:'LOCK ALL RESTRAINTS',color:'amber',key:'L'},
 {id:'hmiEnable',kind:'flush',x:.5,y:r4,label:'HMI ENABLE',key:'H',hold:true},
 {id:'unlockAll',kind:'pb',x:.595,y:r4,label:'UNLOCK ALL RESTRAINTS',color:'amber',key:'U'},
 {id:'dispatchR',kind:'guard',x:.705,y:r4,label:'ADVANCE & DISPATCH',key:'Space',hold:true},
 {id:'estop',kind:'mush',x:c4,y:r1,label:'E-STOP',key:'Escape'},
 {id:'dropStart',kind:'pb',x:c3,y:r2,label:'DROP START',color:'green',key:'D'},
 {id:'estopReset',kind:'pb',x:c4,y:r2,label:'E-STOP RESET',color:'blue',key:'T'},
 {id:'liftStart',kind:'pb',x:c3,y:r3,label:'LIFT START',color:'green',key:'K'},
 {id:'liftStop',kind:'pb',x:c4,y:r3,label:'LIFT STOP',color:'red',key:'J'},
 {id:'rideStart',kind:'pb',x:c3,y:r4,label:'RIDE START',color:'green',key:'S'},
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
 const moving=s.trains.some(x=>['depart','advance','toTable'].includes(x.phase))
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

// ---- The HMI: a touch application on the tablet. Pages along the top,
// the PLC's sensed signals only.
export const pages=['OVERVIEW','RESTRAINTS','ALARMS','TRANSFER','EVENTS']
// Touch regions (fractions of the screen) for the page tabs and the transfer
// page's buttons.
const tabH=.11
export const transferButtons=[
 {action:'tableStorage',label:'TABLE TO STORAGE',x:.05,y:.62,w:.42,h:.13},
 {action:'tableRide',label:'TABLE TO RIDE',x:.53,y:.62,w:.42,h:.13},
 {action:'trainIn',label:'TRAIN TO STORAGE',x:.05,y:.79,w:.42,h:.13},
 {action:'trainOut',label:'TRAIN FROM STORAGE',x:.53,y:.79,w:.42,h:.13}
]
export function hmiHit(u,v,page){
 if(v<tabH)return {kind:'page',page:Math.max(0,Math.min(pages.length-1,Math.floor(u*pages.length)))}
 if(page===3)for(const b of transferButtons)if(u>=b.x&&u<=b.x+b.w&&v>=b.y&&v<=b.y+b.h)return {kind:'hmi',action:b.action,label:b.label}
 if(page===4||page===2){if(v>.9)return {kind:'scroll',step:u<.5?-1:1}}
 return null
}
const phaseName={station:'STATION',depart:'DISPATCH',lift:'LIFT',crest:'CREST',hold:'HOLD',drop:'DROP',course:'COURSE',br1:'BLOCK BRAKE',br1Hold:'BLOCK BRAKE',br2:'FINAL BRAKE',br2Hold:'FINAL BRAKE',advance:'ADVANCE',toTable:'TO TABLE',table:'TABLE',storage:'STORAGE',storageIn:'TO STORAGE',storageOut:'FROM STORAGE',stopped:'STOPPED'}
export function drawHMI(g,w,h,s,page=0,ui={}){
 const S=s.sensed,d=s.desk
 g.fillStyle='#0b0f13';g.fillRect(0,0,w,h)
 if(!d.power)return
 const f=h/22
 g.textBaseline='middle';g.textAlign='center'
 // Tabs.
 pages.forEach((p,i)=>{
  const x=i*w/pages.length
  g.fillStyle=i===page?'#2f6fb0':'#252c33';g.fillRect(x+2,2,w/pages.length-4,h*tabH-4)
  g.fillStyle=i===page?'#fff':'#aab6c2';g.font='bold '+f*.95+'px Arial';g.fillText(p,x+w/pages.length/2,h*tabH/2,w/pages.length-8)
 })
 const top=h*tabH+4
 const box=(x,y,bw,bh,fill,text,color='#fff',size=f)=>{
  g.fillStyle=fill;g.fillRect(x,y,bw,bh)
  if(text){g.textAlign='center';g.fillStyle=color;g.font='bold '+size+'px Arial';g.fillText(text,x+bw/2,y+bh/2,bw-6)}
 }
 const ok='#1f8a4c',bad='#b3261e',warn='#c98a12',off='#38424c'
 g.textAlign='left'
 if(page===0){
  // Track schematic: blocks left to right as the train runs.
  const blocks=[['br1','BLOCK BRK'],['br2','FINAL BRK'],['station','STATION'],['lift','LIFT'],['hold','HOLD'],['course','COURSE']]
  const bw=(w-20)/blocks.length
  g.textAlign='center'
  blocks.forEach(([id,name],i)=>{
   const x=10+i*bw,y=top+f*.6
   box(x+2,y,bw-4,f*2.2,S.blocks[id]?warn:off,name,'#fff',f*.85)
  })
  g.fillStyle='#8fa3b5';g.font=f*.75+'px Arial'
  g.fillText('OCCUPIED = AMBER',w/2,top+f*3.4)
  const row=(i,label,value,color)=>{
   const y=top+f*4.4+i*f*1.3
   g.textAlign='left';g.fillStyle='#c7d2dc';g.font='bold '+f*.85+'px Arial';g.fillText(label,12,y)
   box(w*.42,y-f*.55,w*.2,f*1.1,color,value,'#fff',f*.8)
  }
  row(0,'MODE',d.mode.toUpperCase(),d.mode==='auto'?ok:warn)
  row(1,'RIDE',s.run?(s.stopping?'STOPPING':'RUNNING'):'STOPPED',s.run&&!s.stopping?ok:bad)
  row(2,'LIFT CHAIN',S.chain?'RUNNING':'STOPPED',S.chain?ok:off)
  row(3,'HOLD BRAKE',S.hold==='open'?'OPEN':'CLOSED',S.hold==='open'?warn:ok)
  row(4,'PLATFORM',S.floorUp?'EXTENDED':S.floorDown?'RETRACTED':'MOVING',S.floorDown?ok:warn)
  row(5,'RESTRAINTS',S.locks?(S.locks.every(Boolean)?'ALL LOCKED':S.locks.filter(x=>!x).length+' OPEN'):'—',S.locks?.every(Boolean)?ok:S.locks?bad:off)
  row(6,'WIND',Math.round(S.wind)+' MPH',S.wind>35?bad:ok)
  row(7,'AIR',Math.round(S.air)+' PSI',S.air<100?bad:ok)
  row(8,'FRONT GATE',S.frontGate.toUpperCase(),S.frontGate==='open'?ok:warn)
  const need=S.enablesNeeded,held=need.filter(k=>S.enables[k]).length
  row(9,'ENABLES',held+' OF '+need.length+' HELD',held===need.length?ok:off)
  row(10,'AIR GATES',S.airGates.toUpperCase(),S.airGates==='closed'?ok:warn)
  // Dispatch permissives on the right.
  const x0=w*.66,inh=s.inhibits
  g.textAlign='left';g.fillStyle='#c7d2dc';g.font='bold '+f*.9+'px Arial'
  g.fillText(d.mode==='auto'?'DISPATCH':'ADVANCE',x0,top+f*4.4)
  if(!inh.length)box(x0,top+f*5.2,w*.32,f*1.4,ok,'READY','#fff',f)
  inh.slice(0,7).forEach((t,i)=>box(x0,top+f*5.2+i*f*1.55,w*.32,f*1.35,i?'#4a2120':bad,t,'#fff',f*.72))
 }else if(page===1){
  const locks=S.locks
  g.textAlign='center'
  g.fillStyle='#c7d2dc';g.font='bold '+f+'px Arial';g.fillText(locks?'RESTRAINT LOCK PROXIMITY · TRAIN IN STATION':'NO TRAIN IN STATION',w/2,top+f)
  const cw=(w-40)/7,ch=f*3.2
  for(let r=0;r<3;r++){
   g.textAlign='left';g.fillStyle='#8fa3b5';g.font='bold '+f*.85+'px Arial';g.fillText('ROW '+(r+1),8,top+f*3+r*(ch+f*.6)+ch/2)
   for(let i=0;i<7;i++){
    const v=locks?.[r*7+i]
    box(34+i*cw,top+f*2.1+r*(ch+f*.6),cw-6,ch,locks?(v?ok:bad):off,String(i+1),'#fff',f*1.1)
   }
  }
  g.fillStyle='#c7d2dc';g.textAlign='left';g.font=f*.85+'px Arial'
  g.fillText('LOCK COMMAND: '+(s.locked?'LOCKED':'RELEASED'),12,h-f*1.2)
 }else if(page===2){
  g.textAlign='left';g.font='bold '+f+'px Arial';g.fillStyle='#c7d2dc'
  g.fillText('ACTIVE ALARMS',12,top+f)
  const list=[...s.alarms.map(a=>({text:a,un:true})),...s.activeFaults.filter(f=>!s.alarms.includes(f.text)).map(f=>({text:f.text,un:false}))]
  if(!list.length){g.fillStyle='#6f8090';g.fillText('NO ACTIVE ALARMS',12,top+f*2.6)}
  const off0=ui.alarmOffset||0
  list.slice(off0,off0+9).forEach((a,i)=>box(10,top+f*1.9+i*f*1.6,w-20,f*1.4,a.un&&Math.floor(s.time*2)%2?bad:'#5a2422',a.text+(a.un?'  · UNACKNOWLEDGED':'  · ACKNOWLEDGED'),'#fff',f*.8))
 }else if(page===3){
  g.textAlign='left';g.fillStyle='#c7d2dc';g.font='bold '+f+'px Arial'
  g.fillText('TRANSFER TABLE',12,top+f)
  // Table schematic: ride track left, storage right.
  const tx=w*.1+(w*.6)*(s.table.pos),ty=top+f*3.6
  g.fillStyle='#3d4852';g.fillRect(w*.08,ty-f*.15,w*.84,f*.3)
  g.fillStyle='#8fa3b5';g.font=f*.8+'px Arial';g.textAlign='center'
  g.fillText('RIDE',w*.13,ty+f*1.4);g.fillText('STORAGE',w*.73,ty+f*1.4)
  const onTable=s.trains.find(t=>t.phase==='table'),stored=s.trains.find(t=>t.phase==='storage')
  box(tx,ty-f*.9,w*.18,f*1.8,onTable?warn:'#55606b',onTable?'TRAIN':'EMPTY','#fff',f*.8)
  const rows=[['MODE',d.mode.toUpperCase(),d.mode==='transfer'?ok:off],['TABLE',S.table.toUpperCase(),S.table==='moving'?warn:ok],['STORAGE TRACK',stored?'TRAIN STORED':'EMPTY',stored?warn:off],['HMI ENABLE',d.hmiEnable?'HELD':'RELEASED',d.hmiEnable?ok:off]]
  rows.forEach(([l,v,c],i)=>{const y=top+f*6+i*f*1.25;g.textAlign='left';g.fillStyle='#c7d2dc';g.font='bold '+f*.8+'px Arial';g.fillText(l,12,y);box(w*.45,y-f*.55,w*.3,f*1.1,c,v,'#fff',f*.75)})
  const live=d.mode==='transfer'&&d.hmiEnable
  for(const b of transferButtons)box(b.x*w,b.y*h,b.w*w,b.h*h,live?'#2f6fb0':'#2a323a',b.label,live?'#fff':'#6f7b86',f*.85)
 }else{
  g.textAlign='left';g.font='bold '+f+'px Arial';g.fillStyle='#c7d2dc'
  g.fillText('EVENT LOG',12,top+f)
  const off0=ui.eventOffset||0
  g.font=f*.78+'px monospace'
  s.history.slice(off0,off0+13).forEach((e,i)=>{
   const clock=s.startHour!=null?hhmm(s.startHour+e.at/3600):e.at.toFixed(0)
   g.fillStyle=e.alarm?'#ff8a7a':'#d6e0e9';g.fillText(clock+'  '+e.message,12,top+f*2.2+i*f*1.25,w-24)
  })
 }
 if(page===2||page===4){g.textAlign='center';box(10,h*.91,w/2-15,h*.08,'#252c33','▲','#fff',f);box(w/2+5,h*.91,w/2-15,h*.08,'#252c33','▼','#fff',f)}
 // Trains strip along the bottom of the overview.
 if(page===0){
  g.textAlign='left';g.fillStyle='#6f8090';g.font=f*.72+'px Arial'
  g.fillText(s.trains.map((t,i)=>'TRAIN '+(i+1)+': '+(S.blocks&&phaseName[t.phase]||t.phase)).join('    '),12,h-f*.7,w-24)
 }
}
function hhmm(hour){const m=Math.floor(((hour%24)+24)%24*60);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
