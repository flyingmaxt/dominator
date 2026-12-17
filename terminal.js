import {pages,stamp,stationStatus,inputs,outputs,psi,lbs,maint,inhibit,provenCount} from './console.js'
import {catalog,proxOK,pawlOK} from './faults.js'

// A monochrome operator terminal in the style of a late-1990s ride PLC.
// The same rectangles drive the 3D cabinet, the side panel and the enlarged view.
// Coordinates are pixels of the 640 x 416 display.
const keys=(labels,y,h,offset=0,width=640)=>labels.map(([id,title,on],j)=>{
 const w=width/labels.length
 return {id,title,on,x:offset+j*w,y,w,h}
})
export function regions(s){
 if(!s.power||s.time<s.bootUntil)return []
 const rows=keys(pages.map((page,i)=>['page'+i,page,s.page===i]),354,62)
 if(s.page===1)rows.push(...keys([['ack','ACK'],['silence','SILENCE'],['hist',s.showHistory?'ACTIVE':'HISTORY'],['prev','▲'],['next','▼']],258,48))
 if(s.page===3)rows.push({id:'compReset',title:'COMP RESET',on:s.comps.some(c=>c.ovl),x:486,y:236,w:150,h:68})
 if(s.page===5&&maint(s)){
  rows.push(...keys([['jogUp','JOG UP 5 FT'],['comp1','COMP 1 '+(s.comps[0].on?'ON':'OFF'),s.comps[0].on],['comp2','COMP 2 '+(s.comps[1].on?'ON':'OFF'),s.comps[1].on]],170,64))
  rows.push(...keys([['lcCal','LC ZERO'],['valveTest','VALVE TEST'],['ack','ACK']],238,64))
 }
 return rows
}
export function screenKey(s,x,y){
 return regions(s).find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)
}
const ft=m=>Math.round(m/.3048)
export function drawPanel(c,s){
 const ink='#112724',paper='#c1cfb9',shade='#94a990',band='#afc1a9',p=s.page
 const words=[]
 const flash=s.time%1<.6
 function box(x,y,w,h,color=ink){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function frame(x,y,w,h,t=2){box(x,y,w,t);box(x,y+h-t,w,t);box(x,y,t,h);box(x+w-t,y,t,h)}
 function write(str,x,y,w,size=29,align='left',color=ink){
  str=String(str);words.push(str)
  c.fillStyle=color;c.textBaseline='middle';c.textAlign=align
  c.font='bold '+size+'px Menlo, Consolas, monospace'
  c.fillText(str,x,y,w)
 }
 box(0,0,640,416,s.power?paper:'#252e2e')
 if(!s.power)return 'Control power off'
 if(s.time<s.bootUntil){
  const u=1-(s.bootUntil-s.time)/3.6
  box(0,0,640,48);write('SYSTEM START',320,25,600,30,'center',paper)
  write('PLC-5 CPU      RUN',60,110,520,26);write('SAFETY RELAYS  '+(u>.4?'OK':'TEST'),60,150,520,26)
  write('I/O RACKS 1-3  '+(u>.65?'OK':'SCAN'),60,190,520,26);write('HMI           '+(u>.85?'OK':'LOAD'),60,230,520,26)
  frame(60,280,520,34);box(64,284,512*Math.min(1,u),26)
  for(let y=0;y<416;y+=4)box(0,y,640,1,'#071c2210')
  return 'System starting'
 }
 const titles=['CYCLE STATUS','ALARMS','RESTRAINTS','PNEUMATICS','I/O STATUS','MAINTENANCE']
 box(0,0,640,48)
 write('T'+(s.drop?2:1)+' '+titles[p],12,25,330,29,'left',paper)
 const mode=s.stop?'STOP':maint(s)?'MAINT':'RUN'
 if(s.stop&&flash||mode==='MAINT'){box(372,6,112,36,paper);write(mode,428,25,104,28,'center',ink)}
 else write(mode,428,25,104,28,'center',paper)
 write(stamp(s.time),629,25,140,27,'right',paper)
 const tankName=s.drop?'TURBO':'SHOT'
 if(p===0){
  const n=provenCount(s)
  const rows=[['STATE',stationStatus(s)],['GATES',s.exit?'EXIT OPEN':s.entrance?'ENTRY OPEN':s.magnet?'ENTRY LOCKED':'ENTRY UNLOCK'],
   ['RESTR',(s.bar>.99?'LOCKED ':s.bar>0?'MOVING ':'RELEASED ')+n+'/12'],['CREW',s.crewClear&&!s.done?'ALL CLEAR':'--'],
   ['WEIGHT',s.mass?lbs(s.mass).toLocaleString()+(s.weightValid?' LB':' LB ?'):'----- LB'],[tankName,psi.tank(s.tank)+(s.mass?' / '+psi.tank(s.targetTank):'')+' PSI'],
   ['SUPPLY',psi.supply(s.air)+' PSI'],['WIND',Math.round(s.wind)+' MPH'+(s.wind>25?' HIGH':'')]]
  rows.forEach(([a,b],j)=>{
   const y=50+j*32
   if(j%2===0)box(0,y,412,31,band)
   write(a,8,y+17,110,22);write(b,404,y+17,280,23,'right')
  })
  box(412,49,3,258)
  // Tower elevation with the carriage marker.
  const top=60,bottom=296,scale=(bottom-top)/(s.drop?62:56)
  box(462,top-4,4,bottom-top+8);box(498,top-4,4,bottom-top+8)
  for(let f=0;f<=200;f+=50){const y=bottom-f*.3048*scale;box(452,y,10,2);write(String(f),448,y,40,15,'right')}
  const cy=bottom-s.height*scale
  box(456,cy-12,52,14);box(462,cy-2,40,4,paper)
  write(ft(s.height)+' FT',632,84,118,24,'right');write(Math.round(Math.abs(s.v)*2.23694)+' MPH',632,118,118,24,'right')
  write((s.g).toFixed(1)+' G',632,152,118,24,'right')
  write(maint(s)?'TEST':'CYC',530,206,60,18);write(String(maint(s)?s.testCycles:s.cycles),632,206,90,22,'right')
  write('RIDERS',530,236,80,18);write(String(s.riders),632,236,90,22,'right')
  write('ON BD',530,266,80,18);write(String(Math.floor(s.count)),632,266,90,22,'right')
 }else if(p===1){
  const list=s.showHistory?s.history.filter(r=>r.alarm):s.faults
  const pagesN=Math.max(1,Math.ceil(list.length/4))
  s.historyPage=Math.min(s.historyPage,pagesN-1)
  const unack=s.faults.filter(f=>!f.acked).length
  write(s.showHistory?'ALARM HISTORY':'ACTIVE '+s.faults.length+'   UNACK '+unack,10,68,420,22)
  write('PG '+(s.historyPage+1)+'/'+pagesN,630,68,140,22,'right')
  box(4,84,632,2)
  if(!list.length)write(s.showHistory?'NO ALARMS RECORDED':'NO ACTIVE ALARMS',320,170,600,26,'center')
  list.slice(s.historyPage*4,s.historyPage*4+4).forEach((f,i)=>{
   const y=88+i*42
   const tag=s.showHistory?'':!f.acked?'UNACK':f.active?'ACTIVE':catalog[f.id].key?'KEY RST':'RESET'
   const invert=!s.showHistory&&!f.acked&&flash
   if(invert)box(4,y+2,632,38)
   const col=invert?paper:ink
   write(stamp(f.at),10,y+21,120,19,'left',col)
   if(s.showHistory)write(f.message,138,y+21,494,19,'left',col)
   else{write('F'+f.code,138,y+21,70,20,'left',col);write(f.text,212,y+21,330,19,'left',col);write(tag,632,y+21,88,16,'right',col)}
  })
 }else if(p===2){
  // Seat map in car order: four sides of 4, 2, 4 and 2 seats.
  const spots=[[132,58],[226,58],[320,58],[414,58],[520,128],[520,192],[414,250],[320,250],[226,250],[132,250],[28,192],[28,128]]
  // Only what the PLC can sense: each bar past minimum closed (CLSD) and its pawl
  // engaged (LOCK). Crew checks and belts are not wired to the PLC.
  spots.forEach(([x,y],i)=>{
   const closed=proxOK(s,i),pawl=pawlOK(s,i),locked=s.bar>.99,miss=locked&&!(closed&&pawl)
   const invert=miss&&flash,col=invert?paper:ink
   box(x,y,90,52,invert?ink:band);frame(x,y,90,52,3)
   write(String(i+1).padStart(2,'0'),x+10,y+16,40,20,'left',col)
   write(closed?'CLSD':'----',x+82,y+16,66,17,'right',col)
   write(pawl?'LOCK':'----',x+82,y+38,66,17,'right',col)
  })
  frame(132,122,372,118,2)
  const release=s.phase==='unlocking'||s.bar<.5&&s.phase!=='locking'
  write('RELEASE SOL  '+(release?'ON':'OFF'),318,146,340,22,'center')
  write('CLOSED '+s.bankSeats.filter((b,i)=>proxOK(s,i)).length+'/12   LOCKED '+s.bankSeats.filter((b,i)=>pawlOK(s,i)).length+'/12',318,178,340,20,'center')
  write('CLSD = MIN CLOSED  LOCK = PAWL',318,210,340,16,'center')
 }else if(p===3){
  function meter(y,name,value,goal,max){
   write(name,10,y+16,92,21)
   frame(104,y,370,32,2)
   box(107,y+3,364*Math.min(1,value/max),26)
   if(goal){const x=107+364*Math.min(1,goal/max);box(x-1,y-6,3,44)}
   write(value+(goal?'/'+goal:'')+' PSI',632,y+16,150,21,'right')
  }
  meter(56,'SUPPLY',psi.supply(s.air),0,400)
  meter(98,tankName,psi.tank(s.tank),s.mass?psi.tank(s.targetTank):0,300)
  s.comps.forEach((k,i)=>{
   const x=i*320,y=148,state=k.ovl?'OVLD':k.run?'RUN':k.on?'STBY':'OFF'
   if(k.ovl&&flash){box(x+4,y-14,312,28)}
   const col=k.ovl&&flash?paper:ink
   write('COMP '+(i+1),x+10,y,120,21,'left',col);write(state,x+180,y,70,21,'center',col);write(Math.round(k.temp)+'°F',x+310,y,90,20,'right',col)
  })
  const ph=s.phase
  const valves=[['FILL',ph==='charging'||ph==='summit'&&s.drop],['VENT',s.ventOpen||['vent','lower','settle'].includes(ph)],[s.drop?'LIFT':'LAUNCH',ph==='lift'||ph==='flight'&&s.t<.6],s.drop?['BRAKE',ph==='summit']:['WEIGH',['weighing','weighed','charging','fillhold','armed','delay','vent'].includes(ph)]]
  valves.forEach(([n,on],i)=>{
   const x=8+i*158,y=167
   frame(x,y,150,30,2);if(on)box(x+3,y+3,144,24)
   write(n+(on?' OPEN':' SHUT'),x+75,y+16,140,17,'center',on?paper:ink)
  })
  box(12,220,462,1,shade);box(12,302,462,1,shade)
  for(let ch=1;ch<=2;ch++){
   c.beginPath();c.strokeStyle=ink;c.lineWidth=3;c.setLineDash(ch===1?[8,5]:[])
   for(const [time,air,tank] of s.samples)c.lineTo(472-(s.time-time)*15.33,301-(ch===1?air*.85:tank*.75)*80)
   c.stroke()
  }
  c.setLineDash([])
  write('30 S TREND  — '+tankName+'  - - SUPPLY',14,210,460,14)
 }else if(p===4){
  const all=[...inputs(s),...outputs(s)]
  all.forEach(([addr,name,on],i)=>{
   const x=i<11?0:322,y=50+(i%11)*23.4
   if(i%2===0)box(x,y,318,22,band)
   write(addr,x+6,y+12,72,14);write(name,x+80,y+12,196,15)
   box(x+284,y+2,28,19,on?ink:paper);frame(x+284,y+2,28,19,2)
   write(on?'1':'0',x+298,y+12,20,15,'center',on?paper:ink)
  })
  box(319,49,2,258)
 }else{
  if(!maint(s)){
   write('KEY IN RUN · FUNCTIONS LOCKED',320,72,600,22,'center')
   const c0=s.comps[0],c1=s.comps[1]
   ;[['RIDE CYCLES',String(14382+s.cycles)],['TEST CYCLES',String(s.testCycles)],['TESTS DUE',String(s.testRequired)],
    ['COMP 1 HOURS',c0.hours.toFixed(1)],['COMP 2 HOURS',c1.hours.toFixed(1)],['LOAD CELLS',s.cells.map(v=>Math.round(v*2.20462)).join(' ')]].forEach(([a,b],j)=>{
    const y=100+j*34
    if(j%2===0)box(0,y,640,33,band)
    write(a,10,y+17,240,21);write(b,630,y+17,380,21,'right')
   })
  }else{
   write('TESTS DUE '+s.testRequired,10,68,250,22)
   write('CAR '+ft(s.height)+' FT',320,68,200,22,'center')
   write('TEST CYC '+s.testCycles,630,68,220,22,'right')
   write('LC '+s.cells.map(v=>Math.round(v*2.20462)).join(' ')+' LB',320,106,620,19,'center')
   write('JOG NEEDS LOCKED RESTRAINTS · EMPTY CAR',320,140,620,16,'center')
  }
 }
 const alarm=s.faults.find(f=>!f.acked)||s.faults.find(f=>f.active)
 const notice=s.noticeUntil>s.time?s.notice:''
 const banner=notice||(alarm?'F'+alarm.code+' '+alarm.text:'')
 const strong=!!notice||alarm&&(!alarm.acked?flash:true)
 const status=[s.ready?'LAUNCH PERMISSIVE':inhibit(s,'boost')&&s.phase==='armed'?'INHIBIT · '+inhibit(s,'boost'):stationStatus(s),
  'ACK CLEARS FLASHING · FAULT RESET CLEARS',s.bar>.99?'RESTRAINTS PROVEN '+provenCount(s)+'/12':'RESTRAINTS RELEASED',
  'COMP RESET BELOW 180°F',' 1 = ON     0 = OFF',maint(s)?'MAINTENANCE MODE ACTIVE':'TURN MAINT KEY FOR FUNCTIONS'][p]
 box(0,308,640,43,strong?ink:shade)
 write(banner||status,320,331,624,24,'center',strong?paper:ink)
 for(const r of regions(s)){
  const {x,y,w,h,title,on,id}=r
  const selected=on||s.commandTime+.18>s.time&&s.lastCommand===id
  box(x+2,y+2,w-4,h-4)
  box(x+5,y+5,w-10,h-10,selected?ink:'#d3dfc9')
  if(!selected){box(x+6,y+h-9,w-12,4,shade);box(x+w-9,y+7,4,h-15,shade)}
  write(title,x+w/2,y+h/2+2,w-16,id.startsWith('page')?24:20,'center',selected?paper:ink)
 }
 for(let y=0;y<416;y+=4)box(0,y,640,1,'#071c2210')
 return words.join(' ')
}
const cache=new WeakMap()
export function terminal(s){
 let v=cache.get(s)
 if(!v){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=416
  cache.set(s,v={canvas,version:0,mark:'',desc:''})
 }
 const mark=[Math.floor(s.time*5),s.power,s.page,s.historyPage,s.showHistory,s.commandTime,s.notice,s.faults.length,s.key].join('|')
 if(mark!==v.mark){v.mark=mark;v.desc=drawPanel(v.canvas.getContext('2d'),s);v.version++}
 return v
}
