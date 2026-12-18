import {pages,stamp,stationStatus,inputs,outputs,psi,lbs,maint,provenCount} from './console.js'
import {catalog,proxOK,pawlOK} from './faults.js'
import {lettering} from './panel-font.js'

// PanelView Standard 600 Color, touch-only. 2711-UM014G, pp. 18, 48, 239.
// The operator application is a reconstruction. All three views use this raster.
export const width=320,height=240
const cell=(id,title,col,row,span,on=false)=>({id,title,x:col*20,y:row*30,w:span*20,h:30,on})
export function regions(s){
 if(!s.power||!s.plc.link||s.time<s.bootUntil)return []
 const cols=[0,3,6,9,11,13,16]
 const keys=pages.map((title,i)=>cell('page'+i,title,cols[i],7,cols[i+1]-cols[i],s.page===i))
 if(s.page===1)keys.push(cell('ack','ACK',0,5,3),cell('silence','SILENCE',3,5,4),
  cell('hist',s.showHistory?'ACTIVE':'HISTORY',7,5,5),cell('prev','▲',12,5,2),cell('next','▼',14,5,2))
 if(s.page===3)keys.push(cell('compReset','COMP RESET',11,5,5))
 if(s.page===5&&maint(s)){
  keys.push(cell('jogUp','JOG UP 5 FT',0,4,6),cell('comp1','COMP 1 '+(s.comps[0].on?'ON':'OFF'),6,4,5),
   cell('comp2','COMP 2 '+(s.comps[1].on?'ON':'OFF'),11,4,5),cell('lcCal','LC ZERO',0,5,6),cell('ack','ACK',11,5,5))
  if(!s.drop)keys.push(cell('valveTest','VALVE TEST',6,5,5))
 }
 return keys
}
export function screenKey(s,x,y){
 return regions(s).find(r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h)
}
const black='#000000',white='#ffffff',navy='#000080',silver='#c0c0c0',gray='#808080'
const green='#00ff00',red='#ff0000',yellow='#ffff00',cyan='#00ffff',maroon='#800000'
const number=n=>String(n).padStart(2,'0')
const labels=['','ALARMS','RESTRAINTS','AIR SYSTEM','I/O STATUS','MAINTENANCE']
const timeAt=(s,time)=>stamp(((s.startHour||0)*3600+time)%86400)

// Keep the same 4/2/4/2 order as the platform map. The green indication is
// electrical proof, independent of the attendant's manual tug checks.
export function seatBoxes(s){
 const large=s.page===2
 const w=large?50:32,h=large?33:30,step=w+3
 const cx=large?160:98,x0=cx-2*step+2
 const left=large?5:3,right=2*cx-left-w
 const spots=[[x0,35],[x0+step,35],[x0+step*2,35],[x0+step*3,35],
  [right,105-h-2],[right,107],[x0+step*3,175-h],[x0+step*2,175-h],
  [x0+step,175-h],[x0,175-h],[left,107],[left,105-h-2]]
 return spots.map(([x,y],i)=>({x,y,w,h,closed:proxOK(s,i),locked:pawlOK(s,i)}))
}
export function drawPanel(c,s){
 const words=[],write=lettering(c,words),p=s.page,flash=s.time%1<.5
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function edge(x,y,w,h,a,b){
  box(x,y,w,1,a);box(x,y,1,h,a);box(x,y+h-1,w,1,b);box(x+w-1,y,1,h,b)
 }
 function field(x,y,w,h,color=black){
  box(x,y,w,h,color);edge(x,y,w,h,gray,white);edge(x+1,y+1,w-2,h-2,black,gray)
 }
 box(0,0,width,height,s.power?silver:black)
 if(!s.power)return 'Control power off'
 if(s.time<s.bootUntil){
  box(0,0,width,height,black)
  const step=Math.max(0,Math.floor((3.6-s.bootUntil+s.time)/.6))
  ;['ALLEN-BRADLEY COMPANY','PANELVIEW 600','TESTING VERIFICANDO PRUFEN','VERIFICATION AUTOTEST',[1,2,24,30,32,34][step]??34].forEach((msg,i)=>write(msg,0,82+i*18,320,8,white))
  return words.join(' ')
 }
 if(!s.plc.link){
  box(0,0,320,240,navy);field(14,80,292,80)
  write('COMMUNICATION ERROR',14,103,292,12,yellow)
  write('PLC NODE NOT RESPONDING',14,135,292,8,white)
  return words.join(' ')
 }
 const alarm=s.faults.find(f=>!f.acked)||s.faults.find(f=>f.active)||s.faults[0]
 const mode=s.stop?'STOP':maint(s)?'MAINT':s.program.toUpperCase()
 const tankName=s.drop?'TURBO':'SHOT'
 const tower=s.drop?'T2':'T1'
 box(0,0,320,29,navy)
 write(tower+' '+(p===0?(s.drop?'TURBO DROP':'SPACE SHOT'):labels[p]),7,14,216,12,white,'left')
 box(226,3,91,23,s.stop?red:black)
 write(mode,226,14,91,12,s.stop?white:yellow)
 if(p===0||p===2){
  const large=p===2,cx=large?160:98,w=large?204:116
  const seats=seatBoxes(s)
  const n=provenCount(s)
  field(1,30,cx*2-2,150)
  for(const [i,{x,y,w,h,closed,locked}] of seats.entries()){
   const ok=closed&&locked
   box(x,y,w,h,ok?green:red)
   edge(x,y,w,h,white,gray)
   const missing=large&&!ok&&s.bar===1
   write(number(i+1),x,y+Math.floor(h/2)-(missing?5:0),w,12,ok?black:white)
   if(missing)write(closed?'NO LOCK':'OPEN',x,y+25,w,6,white)
  }
  const x=cx-w/2
  box(x,71,w,68,navy)
  edge(x,71,w,68,silver,gray)
  write('RESTRAINTS',x,83,w,8,white)
  write(number(n)+' OF 12',x,104,w,12,n===12?green:yellow)
  const bad=seats.findIndex(b=>!b.closed||!b.locked)
  const released=outputs(s)[0][2]
  const detail=bad<0?'VERIFIED':released?'RELEASED':s.restraintMotion==='locking'?'LOCKING':
   large&&n===11?'NO. '+number(bad+1)+(seats[bad].closed?' NOT LOCKED':' NOT CLOSED'):'NOT VERIFIED'
  write(detail,x,125,w,8,n===12?green:white)
  if(!large){
   const bits=inputs(s)
   for(const [i,[name,ok]] of [['ENTRY LOCK',bits[5][2]],['EXIT LOCK',bits.find(b=>b[0]==='I:1/16')[2]],['ENABLE',bits[10][2]]].entries()){
    const y=32+i*22
    field(198,y,119,21,ok?green:gray)
    write(name,198,y+10,119,8,black)
   }
   for(const [i,[name,value]] of [['WT LB',s.weightValid&&s.mass?lbs(s.mass):'----'],[tankName,psi.tank(s.tank)],['SUPPLY',psi.supply(s.air)]].entries()){
    const y=100+i*26
    write(name,199,y+12,49,8,black,'left')
    field(249,y,68,24)
    write(value,253,y+12,i?37:59,12,yellow,'right')
    if(i)write('PSI',294,y+12,19,6,white)
   }
  }
 }else if(p===1){
  const list=s.showHistory?s.history.filter(r=>r.alarm):s.faults
  const total=Math.max(1,Math.ceil(list.length/4)),index=Math.min(s.historyPage,total-1)
  write(s.showHistory?'ALARM HISTORY':'ACTIVE ALARMS',6,40,210,8,black,'left')
  write((index+1)+' / '+total,222,40,90,8,black,'right')
  field(1,49,318,100)
  if(!list.length)write(s.showHistory?'NO ALARMS RECORDED':'NO ACTIVE ALARMS',4,98,312,8,white)
  list.slice(index*4,index*4+4).forEach((f,i)=>{
   const y=52+i*23
   const inverted=!s.showHistory&&!f.acked&&flash
   const color=inverted?white:f.active?yellow:cyan
   if(inverted)box(4,y,312,22,maroon)
   const tag=s.showHistory?'':!f.acked?'UNACK':f.active?'ACTIVE':catalog[f.id].key?'KEY RST':'RESET'
   write(timeAt(s,f.at),7,y+5,52,6,color,'left')
   if(!s.showHistory)write('F'+f.code+'   '+tag,66,y+5,244,6,color,'left')
   write(s.showHistory?f.message:f.text,7,y+16,306,6,white,'left')
  })
 }else if(p===3){
  const out=outputs(s)
  for(const [i,[name,v,max]] of [['SUPPLY',psi.supply(s.air),400],[tankName,psi.tank(s.tank),300]].entries()){
   const y=33+i*24
   write(name,5,y+10,52,8,black,'left')
   field(59,y,169,21)
   box(62,y+3,Math.min(163,Math.round(163*v/max)),15,cyan)
   if(i&&s.weightValid&&s.mass)box(61+Math.round(162*s.targetTank),y+2,2,17,red)
   write(v+' PSI',231,y+11,84,8,black,'right')
  }
  for(const [i,k] of s.comps.entries()){
   const y=82+i*22
   write('COMP '+(i+1),5,y+10,54,8,black,'left')
   field(60,y,87,20,k.ovl?red:k.run?green:gray)
   write(k.ovl?'OVERLOAD':k.run?'RUNNING':k.on?'STANDBY':'OFF',60,y+10,87,8,k.ovl?white:black)
   write(Math.round(k.temp)+'°F',153,y+10,64,8,black,'left')
  }
  write('SET POINT',223,89,96)
  field(221,98,96,24)
  write((s.mass&&s.weightValid?psi.tank(s.targetTank):'---')+' PSI',221,110,96,8,yellow)
  const valves=[['FILL',out[2][2]],['VENT',out[3][2]],[s.drop?'LIFT':'LAUNCH',out[4][2]],s.drop?['BRAKE',s.phase==='summit']:['WEIGH',out[1][2]]]
  valves.forEach(([name,on],i)=>{
   field(2+i*79,126,78,21,on?green:gray);write(name,2+i*79,136,78)
  })
  field(2,150,216,30)
  for(let ch=1;ch<=2;ch++){
   let prev
   for(const sample of s.samples){
    const x=214-Math.round((s.time-sample[0])*6.97)
    const y=176-Math.round(sample[ch]*(ch===1?23:20))
    if(x>4)box(x,Math.min(prev??y,y),2,1+Math.abs((prev??y)-y),ch===1?cyan:yellow)
    prev=y
   }
  }
 }else if(p===4){
  const io=[...inputs(s),...outputs(s)]
  for(const [i,[address,name,on]] of io.entries()){
   const x=i<12?0:160,y=31+Math.floor((i%12)*12.5)
   field(x+2,y,15,12,on?green:gray)
   write(on?'1':'0',x+3,y+6,13,6)
   write(address,x+20,y+6,37,6,navy,'left')
   const short=name.replace('PRESSURE','PRESS').replace('RESTRAINT','RESTR').replace('PLATFORM','PLAT').replace('PERMISSIVE','PERM').replace('CARRIAGE','CAR').replace('ENTRY GATE','ENTRY').replace('EXIT GATE','EXIT').replace('LAUNCH VLV','LAUNCH')
   write(short,x+60,y+6,100,6,black,'left')
  }
 }else{
  const counters=[['RIDE CYCLES',s.cycles],['TEST CYCLES',s.testCycles],['TESTS DUE',s.testRequired],
   ...s.comps.map((k,i)=>['COMP '+(i+1)+' HOURS',k.hours.toFixed(1)])]
  if(maint(s)){
   write('CARRIAGE  '+Math.round(s.height/.3048)+' FT',4,45,162)
   write('TESTS DUE   '+s.testRequired,169,45,144)
  }else counters.forEach(([name,v],i)=>{
   write(name,12,44+i*21,170,8,black,'left')
   field(184,34+i*21,124,20);write(v,189,44+i*21,111,8,yellow,'right')
  })
  const y=maint(s)?73:148
  write('LOAD CELLS  LB',0,y,320)
  s.cells.forEach((v,i)=>{
   field(i*80+2,y+8,76,22)
   write(lbs(v),i*80+2,y+19,76,8,yellow)
  })
 }
 const msg=s.noticeUntil>s.time&&!/CREW|SIGNOFF|STARTUP CHECK|UNLOAD IN PROGRESS|CAR OCCUPIED|STATION CLOSED|SERVICE ACTIVE/.test(s.notice)?s.notice:''
 const fault=alarm&&p!==1
 const state=msg|| (fault?'F'+alarm.code+' '+alarm.text:stationStatus(s))
 const urgent=s.stop||fault&&!msg
 box(0,181,320,28,urgent?(!alarm?.acked&&flash?red:maroon):navy)
 write(state,4,195,312,state.length<=25?12:8,urgent?white:yellow)
 for(const {x,y,w,h,title,on,id} of regions(s)){
  const selected=on||s.commandTime+.18>s.time&&s.lastCommand===id
  const annunciator=id==='page1'&&alarm&&!selected
  const face=annunciator?red:selected?yellow:silver
  box(x,y,w,h,black);box(x+1,y+1,w-2,h-2,face)
  for(let j=1;j<3;j++)edge(x+j,y+j,w-2*j,h-2*j,selected?gray:white,selected?white:gray)
  write(title,x+3,y+15+Number(selected),w-6,['▲','▼'].includes(title)?12:8,annunciator?white:black)
 }
 return words.join(' ')
}
const cache=new WeakMap()
export function terminal(s){
 let v=cache.get(s)
 if(!v){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
  cache.set(s,v={canvas,version:0,mark:'',desc:''})
 }
 // A different seat can lose proof in the same scan that another recovers.
 const contacts=s.bankSeats.reduce((bits,_,i)=>bits*4+2*proxOK(s,i)+Number(pawlOK(s,i)),0)
 const mark=[Math.floor(s.time*5),s.phase,s.plc.link,s.program,s.power,s.bootUntil,s.page,s.historyPage,s.showHistory,s.commandTime,s.notice,s.faults.length,s.key,contacts,s.crewClear,s.clearHeld,s.exitMagnet,s.stop,s.lastCommand].join('|')
 if(mark!==v.mark){v.mark=mark;v.desc=drawPanel(v.canvas.getContext('2d'),s);v.version++}
 return v
}
