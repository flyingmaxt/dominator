// The touchscreen "OP1" on El Toro's control desk. The page "Train Sensors" is
// drawn after the player's photograph of it (2009): every switch along the
// ride twice, for the safety (S) and the main (M) controller, red and green
// when it is made, the blocks, the track switch, the speeds in ft/s and the
// encoders. The coordinates below are that photograph's pixels. The four pages
// behind its blue buttons are not in any picture; what they show is built from
// their names (REALISM.md). Only what the controls can sense is on any of them.
import {FT,brakes,trims,tires} from './track.js'
import {clock} from '../../engine/park.js'

export const pages=['Train Sensors','MAIN','In Position Status','Train Follow Status','Catch Car']
const X0=135,Y0=45,WW=780,HH=575
const red='#e00a26',green='#7ddc1e',yellow='#ffe14a',blue='#2ba8f0',num='#ff2a3a'
// id: [x, y of the (S) square, x, y of the (M) one]
const row=(ids,xs,ys,d=19)=>ids.map((id,i)=>[id,xs[i],ys[i],xs[i],ys[i]+d])
export const spots=[
 ['MT2',203,83,201,102],['MT3',224,94,222,113],['BA11',482,76,482,94],['BA12',611,84,609,103],['BA13',632,91,630,110],
 ['BA21',852,190,833,190],['BA22',852,213,833,213],['BA23',787,215,787,234],['BA24',760,227,760,246],
 ...row(['WA6','WA5','WA4','WA3','WA2','WA1'],[535,558,581,604,628,651],[270,266,262,258,253,249]),['WA7',447,283,447,301],
 ...row(['ST5','ST7','ST4','ST3','ST2','ST1','ST6'],[232,255,278,301,324,347,370],[314,309,304,300,296,292,288]),['LE1',179,332,179,351],
 ...row(['S5','S4','S3','S2','S1'],[678,699,718,738,757],[327,322,317,313,308]),
 ...row(['LE2','LE3','LE4','LE5','LE6','LE7'],[331,355,379,456,480,504],[572,572,572,571,571,570],20),
 ['LF1',590,497,590,516],['LB1',576,561,575,581],['LB2',597,551,597,570],['LB3',630,532,630,550],['LB4',664,516,664,535],
 ['LT1',769,462,769,481],['LT2',800,443,800,462],['LT3',818,427,818,446],['LT4',848,408,848,428],['LT5',872,408,872,427],['LT6',892,408,892,427],
 ['LF2',802,381,802,400],['MT1',872,361,872,380]
]
// (S) and (M) beside a group: x, y, y.
const sm=[[183,84,103],[461,76,94],[590,84,103],[737,227,246],[517,270,288],[216,314,333],[158,332,351],[657,328,347],[310,573,592],[435,572,592],[569,497,516],[554,561,581],[750,462,481],[781,381,400],[851,361,380],[157,135,154],[430,214,232],[203,250,270],[319,524,543],[565,424,443]]
// The speed a pair of switches saw: id, x, y of the two figures.
const speeds=[['BA11',431,66],['BA12',563,73],['BA13',672,95],['BA21',874,148],['BA22',876,231],['BA23',843,265],['BA24',785,275],['WA1',692,247]]
const buttons=[{page:1,box:[132,575,190,615],label:'MAIN'},{page:2,box:[198,575,289,615],label:'In Position\nStatus'},{page:3,box:[200,482,289,522],label:'Train Follow\nStatus'},{page:4,box:[648,573,738,613],label:'Catch Car'}]
// On the other pages the same blue buttons stand along the bottom.
const strip=[[1,'MAIN'],[0,'Train Sensors'],[2,'In Position\nStatus'],[3,'Train Follow\nStatus'],[4,'Catch Car']].map(([page,label],i)=>({page,label,box:[150+i*152,570,290+i*152,612]}))
const shown=page=>page?strip:buttons
// What is touched at u, v (0 to 1 across and down).
export function hmiHit(u,v,page){
 const x=X0+u*WW,y=Y0+v*HH,b=shown(page).find(({box:[a,b,c,d]})=>x>a-6&&x<c+6&&y>b-6&&y<d+6)
 return b?{kind:'page',page:b.page,label:b.label.replace(/\n/g,' ')}:null
}
// Changes when the picture has to be drawn again.
export function hmiStamp(s,page){
 const q=s.sensed
 return page+JSON.stringify([q.made,q.blocks,q.inPosition,q.eyes,q.switch,q.passing,Math.round(q.winch*4),Math.round(q.winchV*4),q.cars,q.locks,s.alarms,s.activeFaults.map(f=>f.text),q.trains,s.run,s.desk.mode,Math.round(q.air),Math.floor(s.time),s.screenBack>s.time])
}
const font=(g,px,w='bold')=>{g.font=w+' '+px+'px "Arial Narrow", Arial, sans-serif'}
export function drawHMI(g,W,H,s,page){
 const sx=W/WW,sy=H/HH
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H)
 if(!s.desk.power)return
 g.setTransform(sx,0,0,sy,-X0*sx,-Y0*sy);g.textBaseline='middle';g.textAlign='center'
 if(s.screenBack>s.time){font(g,15);g.fillStyle='#e8e8e8';g.fillText('Loading application ...',525,330);return}
 const text=(t,x,y,px=12,color='#fff',align='center')=>{font(g,px);g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}
 const tag=(t,x0,y0,x1,y1,color,ink='#5a6a00')=>{g.fillStyle=color;g.fillRect(x0,y0,x1-x0,y1-y0);text(t,(x0+x1)/2,(y0+y1)/2+.5,11.5,ink)}
 const button=({box:[a,b,c,d],label})=>{g.fillStyle=blue;g.fillRect(a,b,c-a,d-b);g.fillStyle='#9ddcff';g.fillRect(a,b,c-a,2);g.fillRect(a,b,2,d-b);g.fillStyle='#0f6096';g.fillRect(a,d-2,c-a,2);g.fillRect(c-2,b,2,d-b);const l=label.split('\n');l.forEach((t,i)=>text(t,(a+c)/2,(b+d)/2+(i-(l.length-1)/2)*14,13))}
 const q=s.sensed,date=()=>{const d=new Date(2009,9,23);d.setSeconds((s.startHour??15)*3600+s.time);const p=n=>String(n).padStart(2,'0');return ['10 / 23 / 09',[p(d.getHours()),p(d.getMinutes()),p(d.getSeconds())].join(' : ')]}
 const head=title=>{text(title,525,68,24,'#35e8e8');const [a,b]=date();text(a,868,60,12.5);text(b,868,75,12.5)}
 for(const b of shown(page))button(b)
 if(page===0)return sensorsPage(g,s,q,{text,tag,date})
 if(page===1){
  head('El Toro')
  tag(s.run?s.stopping?'RIDE STOPPING':'RIDE ON':'RIDE OFF',150,95,330,125,s.run?s.stopping?yellow:green:red,s.run?'#234000':'#fff')
  tag(({auto:'AUTOMATIC MODE',man:'MANUAL MODE',reset:'BLOCK RESET'})[q.mode],345,95,525,125,q.mode==='auto'?green:'#ff9a1e','#203000')
  tag('AIR  '+Math.round(q.air)+' PSI',540,95,700,125,q.air<95?red:'#d8d8d8','#111');tag(q.trains+' TRAINS IN SERVICE',715,95,900,125,'#fff','#111')
  text('BLOCKS',150,152,14,'#35e8e8','left')
  for(const [i,[id,n]] of [['wait','WAITING BRAKE'],['station','STATION'],['entrance','LIFT ENTRANCE'],['lift','LIFT'],['main','MAIN TRACK']].entries()){text(n,150,176+i*24,12.5,'#fff','left');tag(q.blocks[id]?'OCCUPIED':'CLEAR',290,167+i*24,400,185+i*24,q.blocks[id]?yellow:green)}
  text('HARNESSES IN MINIMUM POSITION',450,152,14,'#35e8e8','left')
  for(let c=0;c<6;c++){text('CAR '+(c+1),466+c*76,176,12);for(let k=0;k<6;k++){const on=q.locks?.[c*6+k];g.fillStyle=q.locks?on?green:red:'#444';g.fillRect(448+c*76+(k%2)*20,188+Math.floor(k/2)*26,18,22);text(String(Math.floor(k/2)+1+c*3),457+c*76+(k%2)*20,199.5+Math.floor(k/2)*26,11)}}
  text('MESSAGES',150,312,14,'#35e8e8','left')
  const list=[...new Set([...s.alarms,...s.activeFaults.map(f=>f.text)])]
  if(!list.length)text('NO FAULTS',150,338,14,green,'left')
  list.slice(0,6).forEach((t,i)=>text(t+(s.activeFaults.some(f=>f.text===t)?'':'   · CLEARED, FAULT RESET'),150,338+i*23,14,'#ff5a4a','left'))
  const why=s.inhibits.filter(t=>!list.includes(t)).slice(0,4)
  text('DISPATCH',150,482,14,'#35e8e8','left');if(!why.length)text('READY',250,482,14,green,'left');else why.forEach((t,i)=>text(t,250+(i%2)*330,482+Math.floor(i/2)*22,12.5,'#ffd84a','left'))
  return
 }
 if(page===2){
  head('In Position Status')
  const line=(y,n,rows)=>{text(n,150,y,14,'#35e8e8','left');rows.forEach(([t,v],i)=>{text(t,170,y+24+i*22,12.5,'#fff','left');for(const [k,m] of [[0,'(S)'],[1,'(M)']]){text(m,470+k*200,y+24+i*22,12);tag(v?'IN POSITION':'NOT IN POSITION',490+k*200,y+15+i*22,630+k*200,y+33+i*22,v?green:red,v?'#234000':'#fff')}})}
  const m=q.made,st=q.inPosition.station
  line(110,'STATION BLOCK',[['TRAIN AT LOADING POSITION · ST 3',st&&m.ST3],['TRAIN CLEAR OF EXIT · ST 5',!m.ST5&&st]])
  line(205,'WAITING BRAKE BLOCK',[['TRAIN AT WAITING POSITION · WA 6',q.inPosition.wait],['TRAIN CLEAR OF STATION · WA 7',!m.WA7]])
  line(300,'LIFT ENTRANCE BLOCK',[['PHOTO EYE CLEAR · PE 1',q.eyes['PE-L']],['CLEAR FOR A TRAIN',!q.blocks.entrance]])
  line(395,'TRACK SWITCH',[['POSITIONED TO RIDE & LOCKED',q.switch.startsWith('POS')]])
  return
 }
 if(page===3){
  head('Train Follow Status')
  text('Each block keeps the number of the train the switches followed into it.',525,100,12,'#aaa')
  const order=[['wait','WAITING BRAKE'],['station','STATION'],['entrance','LIFT ENTRANCE'],['lift','LIFT'],['main','MAIN TRACK']]
  order.forEach(([id,n],i)=>{const t=s.trainIn(id),y=135+i*62;g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(330,y,390,44);text(n,150,y+22,14,'#fff','left');if(t)tag('TRAIN '+'AB'[t.id],345,y+8,470,y+36,yellow);else tag('CLEAR',345,y+8,470,y+36,green);const v=t&&q.passing;text(t?(t.v/FT).toFixed(1)+' FT/S':'',600,y+22,14,num);if(i<4){g.beginPath();g.moveTo(525,y+44);g.lineTo(525,y+62);g.stroke()}})
  return
 }
 head('Catch Car')
 const m=q.made
 g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(170,430);g.lineTo(300,430);g.lineTo(760,190);g.lineTo(880,185);g.stroke()
 const f=Math.max(0,Math.min(1,q.winch/105)),x=300+460*f,y=430-240*f;g.fillStyle=q.catch==='home'?green:yellow;g.fillRect(x-14,y-22,28,16)
 tag(({home:'CATCH CAR HOME',hooked:'TRAIN ON CATCH CAR',back:'CATCH CAR RETURNING'})[q.catch]??'STOPPED',170,120,400,146,q.catch==='home'?green:yellow)
 for(const [id,a,b] of [['LB1',285,455],['LB2',310,455],['LB3',345,430],['LB4',385,410],['LT1',640,280],['LT2',680,260],['LT3',715,240],['LT4',780,215],['LT5',805,215],['LT6',830,215]]){g.fillStyle=m[id]?green:red;g.fillRect(a-10,b-9,20,18);text(id.slice(2),a,b+.5,12)}
 text('WINCH',560,440,13,'#fff','right');text(q.winch.toFixed(3)+' M',700,440,14,num,'right');text('SPEED',560,464,13,'#fff','right');text((q.winchV/FT).toFixed(1)+' FT/S',700,464,14,num,'right')
 for(const i of [0,1]){text('IDLE WHEEL '+i,560,488+i*24,13,'#fff','right');text((q.winch*(1+.0004*(i-.5))).toFixed(3)+' M',700,488+i*24,14,num,'right')}
}
function sensorsPage(g,s,q,{text,tag,date}){
 // The track, a double white line where it is banked in the photograph.
 g.lineWidth=2;g.strokeStyle='#d8d4c8';g.beginPath();g.moveTo(212,70);g.lineTo(742,134);g.bezierCurveTo(850,148,846,250,742,268);g.lineTo(478,309);g.lineTo(222,348);g.bezierCurveTo(130,362,120,548,236,556);g.lineTo(540,556);g.bezierCurveTo(580,556,600,530,640,508);g.lineTo(815,411);g.bezierCurveTo(835,399,850,397,896,397);g.stroke()
 g.beginPath();g.moveTo(478,310);g.bezierCurveTo(505,312,500,327,526,328);g.lineTo(757,295);g.stroke()
 g.beginPath();g.moveTo(247,546);g.lineTo(279,546);g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(283,546);g.lineTo(272,541);g.lineTo(272,551);g.fill()
 for(const [id,xs,ys,xm,ym] of spots)for(const [x,y] of [[xs,ys],[xm,ym]]){g.fillStyle=q.made[id]?green:red;g.fillRect(x-9.5,y-8.7,19,17.4);text(id.slice(-1),x,y+.7,12.5)}
 for(const [x,a,b] of sm){text('(S)',x,a,11);text('(M)',x,b,11)}
 for(const [id,x,y] of speeds){const v=q.passing[id];if(v==null)continue;text(v.toFixed(2),x,y,12.5,num);text((v*1.003).toFixed(2),x,y+13,12.5,num)}
 {const v=q.passing.MT2;if(v!=null){text(v.toFixed(2),277,99,12.5,num);text((v*1.004).toFixed(2),277,112,12.5,num)}text('(S)',245,99,11);text('(M)',245,112,11);text('FT/S',311,98,12.5);text('FT/S',311,111,12.5)}
 for(const [t,x,y] of [['BA1',481,61],['BA1',619,65],['BA2',873,202],['BA2',762,207],['WA',650,234],['WA',447,267],['LET',177,315],['LIFT',588,479],['LIFT',799,363],['MT',871,346],['LB',574,599],['LT',768,498],['PE',603,198],['PE',500,507],['MAIN TRACK BLOCK',216,169],['WAITING BRAKE BLOCK',499,193],['STATION BLOCK',255,231],['LIFT ENTRANCE BLOCK',388,503],['LIFT BLOCK',605,404],['TRACK SWITCH',454,341],['MAINTENANCE TRACK',585,314],['CATCH CAR SENSORS',735,525]])text(t,x,y,12)
 text('(S)',851,176,11);text('(M)',832,176,11)
 const B=q.blocks,pos=q.inPosition
 const block=(on,x0,ys,x1)=>{for(const y of ys)tag(on?'OCCUPIED':'CLEAR',x0,y,x1,y+17.5,on?yellow:green)}
 block(B.main,170,[126,145],243);block(B.lift,578,[415,434],652);block(B.entrance,332,[515,534],408)
 for(const [on,at,x0,ys] of [[B.wait,pos.wait,443,[205,224]],[B.station,pos.station,215,[241,261]]])for(const y of ys){tag(on?'OCCUPIED':'CLEAR',x0,y,x0+73,y+17.5,on?yellow:green);tag('IN POSITION',x0+75.5,y,x0+149.5,y+17.5,at?yellow:'#3a3a2a',at?'#5a6a00':'#777')}
 for(const [id,x,y,d] of [['PE-W',604,214,18],['PE-L',500,522,20]])for(const k of [0,1]){const clear=q.eyes[id],hot=id==='PE-W'?!clear:!clear;g.fillStyle=hot?green:red;g.fillRect(x-9,y-8.7+k*d,18,17.4);text('1',x,y+.7+k*d,12.5)}
 const home=q.switch.startsWith('POS');tag(home?'POSITIONED TO RIDE & LOCKED':'NOT LOCKED',368,350,549,366.5,home?green:red,home?'#234000':'#fff')
 text('Train Sensors',458,419,21,'#35e8e8');tag(q.trains+' TRAINS IN SERVICE',388,434.5,530,452,'#fff','#777')
 text('ENCODERS',858,561,12);for(const [i,[n,v]] of [['WINCH',q.winch-.019],['IDLE WHEEL 0',Math.max(0,q.winch)],['IDLE WHEEL 1',Math.max(0,q.winch*1.0004)]].entries()){text(n,821,576+i*14.5,12,'#fff','right');text(v.toFixed(3),892,576+i*14.5,12.5,num,'right');text('M',900,576+i*14.5,12)}
 const [a,b]=date();text(a,850,57,12.5);text(b,850,70,12.5)
 // Help, and the printer.
 {const c=g.createRadialGradient(775,66,2,780,72,22);c.addColorStop(0,'#cfe8ff');c.addColorStop(.6,'#4a86b8');c.addColorStop(1,'#16344e');g.fillStyle=c;g.beginPath();g.arc(780,72,20,0,7);g.fill();text('?',780,74,27)}
 g.fillStyle='#d9d6c8';g.beginPath();g.moveTo(828,494);g.lineTo(868,482);g.lineTo(900,494);g.lineTo(900,512);g.lineTo(862,528);g.lineTo(828,512);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(842,488);g.lineTo(846,474);g.lineTo(880,474);g.lineTo(880,488);g.fill();g.fillStyle='#9a978a';g.beginPath();g.moveTo(828,498);g.lineTo(862,512);g.lineTo(862,528);g.lineTo(828,512);g.fill();g.fillStyle='#f4f2ea';g.beginPath();g.moveTo(862,520);g.lineTo(896,506);g.lineTo(906,518);g.lineTo(872,533);g.fill()
}
