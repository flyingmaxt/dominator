// The work card of Jersey Devil Coaster's maintenance: what is in reach, the
// readings with their limits, the steps of a repair and the gauge being
// turned; the morning sheet with all its lines; the places to go to. It shows
// what upkeep.js knows and hands the player's choices back to it.
import {pointById,zones,parts,binOf,restricted,suspects} from './defects.js'
import {gateById} from './fences.js'
import {lockWork} from './gates.js'

export const go=['booth','station','room','motor','lift','top','block','brakes','table','ground','bay','stores']
const E=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
export function workCard({box,sheetBox,sheetDialog,sim,travel,visit}){
 let key='',bar=null,zone=null,needle=null,num=null,hold=null,lis=null
 const press=(b,down,up)=>{b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{};down()};b.onpointerup=b.onpointercancel=up;b.onlostpointercapture=up;return b}
 const work=t=>press(E('button','hold',t),()=>sim().work(true),()=>sim().work(false))
 const act=(t,f,c='')=>{const b=E('button',c,t);b.onclick=f;return b}
 const meter=(q)=>{const g=E('div','gauge');zone=E('i','goal');needle=E('i','needle');num=E('b');if(q){const [a,b]=q.range??[0,q.goal[1]*1.12],w=v=>(v-a)/(b-a)*100;zone.style.left=w(q.goal[0])+'%';zone.style.width=w(q.goal[1])-w(q.goal[0])+'%'}g.append(zone,needle,num);return g}
 function others(s,near){
  const l=s.around.filter(q=>!(q.type===near?.type&&q.id===near?.id)).slice(0,4);if(!l.length)return []
  const d=E('div','also','Also in reach (Tab): ');for(const q of l)d.append(act(q.type==='stores'?'Spare parts':q.type==='gate'?gateById[q.id].name:q.type==='fix'?'Repair: '+s.defects.find(d=>d.n===q.id)?.kind.name:pointById[q.id].name,()=>s.pickNear(q)));return [d]
 }
 function check(s,p){
  const r=s.sheet[p.id],next=s.nextItem(p),why=s.reachWhy(p),done=s.pointDone(p),out=[]
  const rows=E('div','items')
  for(const i of p.items){
   const q=r.reads[i.id],bad=s.defects.find(d=>d.found&&!d.done&&d.p===p.id&&d.item===i.id),row=E('div',bad?'bad':i===next?'next':'')
   row.append(E('b','',i.label),E('span','',bad?'needs repair':q?q.text:'—'),E('small','','Limit: '+i.spec))
   if(q&&!bad)row.append(act('Needs work',()=>s.markBad(i.id)))
   rows.append(row)
  }
  const state=why??(next?'Next: '+next.label:done?r.signed?'Signed by '+r.by+'.':'All measured. Mark what is wrong, then sign.':'The next one is further along.')
  out.push(E('p','',state));bar=E('div','bar');bar.append(E('i'));if(next&&!why){hold=work('Hold H: look and measure');out.push(hold,bar)}
  if(done&&!r.signed)out.push(act('Sign the line · Enter',()=>s.signPoint(),'go'));else if(r.signed&&done)out.push(act('Look at it again · H',()=>{s.work(true);s.work(false)}))
  out.push(rows);return ['Look and measure',p.name,out]
 }
 function fix(s,d){
  const p=pointById[d.p],q=d.kind.steps[d.step],why=s.stepWhy(d),out=[],list=E('ol')
  d.kind.steps.forEach((x,i)=>{const li=E('li',i<d.step?'done':i===d.step?'now':'',x.k==='torque'?x.text+' · '+x.n+' × '+s.goalText(x):x.k==='tune'?x.text+' · '+s.goalText(x):x.text+(x.k==='part'?' · bin '+binOf(x.part):''));list.append(li)})
  out.push(E('p','','Found: '+(s.sheet[d.p].reads[d.item]?.text??d.kind.bad.replace(/\[([\d.]+)-.*?\]/g,'$1'))+'.'))
  if(why)out.push(E('p','warn',why))
  if(q.k==='part'){if(why)out.push(act('Go to the spare parts',()=>travel('stores')))}
  else if(q.k==='cab')out.push(E('p','','The disconnect and its door: '+(q.on?'click the door shut (C), then the handle.':'click the handle'+(q.open?', then the door (C).':'.'))))
  else if(q.k==='pick'){
   const g=E('div','opts');q.opts.forEach((o,i)=>{const r=d.st.reads?.[i],b=act('',()=>s.pickOne(i));b.append(E('b','',(i+1)+' · '+o),E('span','',d.st.at===i?'measuring…':r??'measure'));if(r!=null&&q.bad!=null)b.append(E('small','','press again: this is the one'));g.append(b)});out.push(g)
  }else if(q.k==='tune'){
   out.push(meter(q));const g=E('div','turn');for(const [t,k] of [['◄ A',-1],['D ►',1]])if(!(q.only&&k<0))g.append(press(E('button','',t),()=>s.turnIt(k),()=>s.turnIt(0)));g.append(act('Leave it there · H',()=>{s.work(true);s.work(false)},'go'));out.push(g)
  }else if(q.k==='torque'){out.push(meter({goal:q.goal}));hold=work('Hold H: pull, let go at the click');out.push(hold)}
  else{bar=E('div','bar');bar.append(E('i'));hold=work('Hold H: '+q.text.toLowerCase());out.push(hold,bar);if(q.gauge)out.push(num=E('p','num'))}
  out.push(list)
  if(!s.wrenchOn(d))out.push(act(d.later?'Take it up again':d.kind.stop?'Not today: take that train off':'It can wait: put it off',()=>s.putOff(d),'quiet'))
  return [p.name,s.defectName(d),out]
 }
 // A gate and its lock: what the hands do, and why it does not open.
 const locks={prosafe:'Trapped-key lock · PROSAFE KEY',guard:'Gate switch with a bolt · your ring',padlock:'Padlock · your ring',door:'Door lock · your ring'}
 function gate(s,g){
  const open=s.gates[g.id].open,busy=s.unlocking?.id===g.id?s.unlocking:null,steps=busy?.steps??s.gateSteps(g),why=busy?null:s.gateWhy(g),out=[],list=E('ol')
  if(why)out.push(E('p','warn',why))
  else{bar=E('div','bar');bar.append(E('i'));hold=work('Hold H: '+(busy?busy.open?'unlock and open':'shut and lock':open?'shut and lock':'unlock and open'));out.push(hold,bar)}
  for(const t of steps)list.append(E('li','',t));lis=busy?[...list.children]:null
  out.push(list);if(g.lock==='prosafe')out.push(E('p','','The key stays in the lock while the gate is open, so nothing can run.'));else if(g.lock==='guard')out.push(E('p','','The ride does not start while it stands open.'))
  return [locks[g.lock],g.name+(busy?'':open?' · open':' · locked'),out]
 }
 function stores(s){
  const need=new Set(s.defects.filter(d=>d.found&&!d.done&&d.kind.steps[d.step]?.k==='part').map(d=>d.kind.steps[d.step].part)),g=E('div','opts')
  s.storesList.forEach((q,i)=>{const b=act('',()=>s.takePart(q.id),q.mine?'mine':need.has(q.id)?'need':'');b.append(E('b','',(i+1)+' · '+q.bin+' · '+q.name),E('span','',q.mine?'in your hand':need.has(q.id)?'on your list':''));g.append(b)})
  return ['Storage building','Spare parts',[E('p','',s.carry?'You carry: '+parts[s.carry]+'.':'One part at a time.'),g]]
 }
 function paint(show){
  const s=sim();if(!s.wrench||!show){if(!box.hidden){box.hidden=true;key=''}return}
  const k=s.keyOffer,n=s.near,d=s.fixing,p=s.checking,l=s.locking,q=d?.kind.steps[d.step],own=s.activeFaults.find(f=>f.own&&f.needsTech)
  const id=[k?.do,n?.type,n?.id,d&&[d.step,d.later,d.found,s.stepWhy(d),d.st.at,d.st.reads?.length&&d.st.reads.join('|')].join(),p&&[Object.keys(s.sheet[p.id].reads).length,s.sheet[p.id].signed,s.nextItem(p)?.id,s.reachWhy(p),s.defects.filter(d=>d.found&&!d.done&&d.p===p.id).length].join(),n?.type==='stores'&&s.carry+s.storesList.map(q=>q.id),l&&[s.gates[l.id].open,s.gateWhy(l),!!s.unlocking].join(),s.around.length,own?.id,s.helper!=null].join(';')
  if(id!==key){
   key=id;bar=zone=needle=num=hold=lis=null
   const c=k?['Booth','PROSAFE KEY',[act(k.label+(k.do==='wait'?'':' · H'),()=>s.doKey(),'go')]]:d?fix(s,d):p?check(s,p):n?.type==='stores'?stores(s):l?gate(s,l):null
   box.hidden=!c&&!own;const extra=own&&!own.helper?[act('Send the second technician: '+own.text.toLowerCase(),()=>{s.helpFault(own)},'quiet')]:[]
   if(!box.hidden)box.replaceChildren(E('div','eyebrow',c?.[0]??'Call'),E('h3','',c?.[1]??own.text),...c?.[2]??[],...c?others(s,n):[],...extra)
  }
  const g=s.gauge;if(box.hidden||!g)return
  if(bar)bar.firstChild.style.width=Math.min(100,100*(g.share||0))+'%'
  hold?.classList.toggle('down',s.gripping)
  // Which step the hands are at: a third of the way each, or two.
  if(lis&&s.unlocking){const w=s.unlocking,m=lockWork[gateById[w.id].lock].marks,cut=w.open?m.at(-1)[0]:1-m.at(-1)[0],n=lis.length,at=w.open?w.share>=cut?n-1:Math.min(n-2,Math.floor(w.share/cut*(n-1))):w.share<cut?0:Math.min(n-1,1+Math.floor((w.share-cut)/(1-cut)*(n-1)));lis.forEach((x,i)=>x.className=i<at?'done':i===at?'now':'')}
  if(q&&needle&&d.st.v!=null){const [a,b]=q.range??[0,q.goal[1]*1.12];needle.style.left=Math.max(0,Math.min(100,(d.st.v-a)/(b-a)*100))+'%';num.textContent=s.say(q,d.st.v)+(q.k==='torque'?' · '+(d.st.n??0)+' of '+q.n+' done':'');needle.classList.toggle('in',d.st.v>=q.goal[0]&&d.st.v<=q.goal[1])}
  if(q?.gauge&&num&&!needle)num.textContent=Math.round(q.gauge[0]+(q.gauge[1]-q.gauge[0])*(g.share||0))+' '+q.gauge[2]
 }
 // Enter: the one thing that is ready to be confirmed.
 function confirm(){const s=sim(),p=s.checking;if(p&&s.pointDone(p)&&!s.sheet[p.id].signed)return s.signPoint();return false}
 function digit(i){const s=sim(),d=s.fixing,q=d?.kind.steps[d.step];if(s.near?.type==='stores'){const l=s.storesList[i];if(l)s.takePart(l.id);return true}if(q?.k==='pick'&&i<q.opts.length){s.pickOne(i);return true}return false}
 function cycle(){const s=sim(),l=s.around;if(l.length<2)return;const i=l.findIndex(q=>q.type===s.near?.type&&q.id===s.near?.id);s.pickNear(l[(i+1)%l.length])}
 // ---- The sheet with all its lines.
 function sheet(){
  const s=sim(),l=s.sheetPoints,left=s.sheetLeft,own=s.activeFaults.filter(f=>f.own&&f.needsTech),look=new Set(own.flatMap(f=>suspects(f.id,f.part,f.train).map(p=>p.id)))
  const rows=l.map(p=>{
   const r=s.sheet[p.id],bad=s.defects.filter(d=>d.found&&!d.done&&d.p===p.id),row=E('div',bad.length?'bad':r.signed?'done':look.has(p.id)?'look':'')
   row.append(E('b','',p.name),E('span','',bad.length?bad.map(d=>d.kind.name+(d.later?' (put off)':'')).join(', '):r.signed?'signed by '+r.by:Object.keys(r.reads).length+' of '+p.items.length+(look.has(p.id)?' · may be the cause':'')))
   row.append(act('Go',()=>{sheetDialog.close();visit(p.id)}));return row
  })
  const help=act(s.helper?'The second technician is at it':'Second technician: take the open lines',()=>{s.helpSheet();sheet()},'quiet');help.disabled=!!s.helper||!left.length
  sheetBox.replaceChildren(E('div','eyebrow','JERSEY DEVIL COASTER · DAILY INSPECTION'),E('h2','',left.length?(l.length-left.length)+' of '+l.length+' lines signed':'All '+l.length+' lines signed'),...own.map(f=>E('p','warn','Call: '+f.text)),(()=>{const d=E('div','lines');d.append(...rows);return d})(),help,
   ...s.repairs.length?[E('h3','','Repaired this shift'),...s.repairs.map(r=>E('p','fixed',r.name+(r.by==='you'?'':' · '+r.by)))]:[])
  if(!sheetDialog.open)sheetDialog.showModal()
 }
 const places=()=>{const s=sim(),n=s.upkeepHint?.go,where=n&&(zones[n]?n:null);return [...n?[{id:'next',label:'Where the next job is'+(where?' · '+zones[where].name:pointById[n]?' · '+pointById[n].name:'')}]:[],...go.map(z=>({id:z,label:zones[z].name+(restricted.has(z)&&!s.mayEnter()?' · PROSAFE KEY needed':'')}))]}
 return {paint,confirm,digit,cycle,sheet,places,reset(){key=''}}
}
