// The page's side of the jobs: the microphone, the phone, the trains and the
// places in one menu, what was just said, the next thing the hands do at a
// LOCKOUT switch or a cabinet, the hoist's buttons, the lists of the morning and
// the evening, and the shift report. The words and the rules come from the sim
// (duty.js, trains.js, openclose.js, upkeep.js).
import {cabinets} from './outside.js'

const id=k=>document.getElementById(k)
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
const el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
export function jobPanel({getSim,getRole,atDesk,note,clockAt,releaseInputs,volume,lockGo,cabinetGo,jobSwitch,doorHere,places,goTo}){
 let menu=null,menuKey='',listKey='',callKey='',useKey='',hoistKey='',emptyAt=0
 const op=()=>getRole()==='operator',mech=()=>getRole()==='maintenance',by=()=>op()?'op':mech()?'maintenance':getSim().playerCrew
 // ---- Menus: the microphone and the phone, the trains, the places.
 const entries=()=>menu==='pa'?getSim().speechList:menu==='phone'?getSim().phoneList:menu==='trains'?getSim().trainList:menu==='go'?places():[]
 function open(kind){
  if(kind==='go'?!getSim().wrench:!op()&&!(mech()&&kind==='trains'))return
  if(!atDesk()&&kind!=='go'&&kind!=='trains')return note('The '+(kind==='pa'?'microphone':'phone')+' is in the booth.')
  if(menu===kind)return kind==='trains'||kind==='go'?close():choose(0)
  menu=kind;menuKey='';emptyAt=0;paint()
 }
 function close(){menu=null;menuKey='';emptyAt=0;id('choices').hidden=true}
 function choose(i){
  const s=getSim(),q=entries()[i],was=menu;if(!q)return close()
  close()
  if(was==='go')goTo(q.id)
  else if(was==='pa'){s.announce(q.id);speak(s.pa?.text)}
  else if(was==='trains'){const why=s.orderTrain(q.id);if(why)note(why,4200)}
  else s.phone(q.id)
 }
 // A digit picks from an open menu. True when one is open.
 function digit(k){if(!menu||!/^[1-9]$/.test(k))return false;if(entries()[+k-1])choose(+k-1);return true}
 let voice=false
 function speak(text){
  if(!voice||!text||!('speechSynthesis' in window))return
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=.98;u.pitch=.95;u.volume=volume();speechSynthesis.speak(u)
 }
 id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
 for(const [k,b] of [['pa','paOpen'],['phone','phoneOpen'],['trains','trainsOpen'],['go','goOpen']])id(b).onclick=()=>open(k)
 // ---- The work key: the next thing at the LOCKOUT switch where they stand
 // (lockout.js), the next disconnect, or the nearest cabinet's door. At the
 // desk the key stays a key of the panel until it is time to lock out.
 function locking(){
  const s=getSim(),k=by();if(getRole()==='staff'||k===-1)return null
  const q=s.lockOffer(k)
  return !q||q.at==='room'&&nextCabinet()||op()&&atDesk()&&s.lockWanted(q.at,k)==null&&!s.lockBusy(q.at,k)?null:q
 }
 // A repair's own switch goes before the round of the morning or the evening.
 const nextCabinet=()=>{const s=getSim();return (op()||mech())&&s.inCabinets(op()?s.op:s.fitter)?jobSwitch()??s.nextSwitch:null}
 const here=()=>{const l=locking();return l?{label:l.label,go:()=>lockGo(l.at,l.step)}:(q=>q&&{label:q.label,go:()=>cabinetGo(q.id)})(nextCabinet())??doorHere()}
 function use(){const q=here();if(!q)return false;q.go();return true}
 id('work').onclick=use
 // ---- The hoist in the tower: up and down from its car, or called to a landing.
 const ride=dir=>{const s=getSim();return !!s.hoistOffer&&(s.rideHoist(dir),true)}
 id('hoistUp').onclick=()=>ride(1);id('hoistDown').onclick=()=>ride(-1)
 id('wallStops').onclick=()=>{if(!getSim().testEstops())note(getSim().estopTest?'They are at it.':'Every platform has tried its E-stop, or has nobody at it.')}
 // ---- Drawing.
 function paint(){
  const s=getSim(),o=op(),m=mech()
  id('jobBar').hidden=!o&&!m;for(const k of ['paOpen','phoneOpen'])id(k).hidden=!o;id('trainsOpen').hidden=!o&&!m
  id('paOpen').classList.toggle('lit',o&&s.stranded.length>0&&s.time-s.paAt>25)
  id('phoneOpen').classList.toggle('lit',o&&s.phoneList.some(q=>['down','up','ready','closed'].includes(q.id)||s.opened&&!s.shutdown&&q.id.startsWith('do:')))
  id('trainsOpen').classList.toggle('lit',o&&!!s.wish&&s.time-s.wish.at<120)
  // What was last said over the loudspeakers and the phone, or called out.
  const you=m?'Maintenance':'Booth'
  const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text},...s.radio.slice(0,2).map(q=>({at:q.at,from:(o||m)&&q.from===you?'You, on the phone':q.from+', on the phone',text:q.text})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who||'Platform',text:q.who&&q.text.startsWith(q.who+' · ')?q.text[q.who.length+3].toUpperCase()+q.text.slice(q.who.length+4):q.text}))].filter(q=>q&&s.time-q.at<14).sort((a,b)=>b.at-a.at).slice(0,3)
  const ck=said.map(q=>q.at+q.text).join('|')
  if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=el('div');d.append(el('b','',q.from+' '),q.text);return d}))}
  // The open menu.
  if(menu){
   const q=entries(),k=menu+q.map(e=>e.id+e.label).join()
   if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
    box.replaceChildren(el('span','',menu==='pa'?'Microphone':menu==='trains'?'Trains running: '+s.serviceTrains.length:menu==='go'?'Go to':q.length?'Phone':'Nobody to call right now.'),...q.map((e,i)=>{const b=el('button','',(i+1<10?i+1+' · ':'')+e.label);b.onclick=()=>choose(i);return b}))}
   if(!q.length&&menu==='phone'){emptyAt||=performance.now()+2200;if(performance.now()>emptyAt)close()}
  }
  // What F does right here, and the hoist.
  const q=here(),uk=q?q.label+(q.key??''):'',work=id('work')
  if(uk!==useKey){useKey=uk;work.hidden=!q;if(q)work.textContent=q.label+' · '+(q.key??'F')}
  const h=s.wrench?s.hoistOffer:null,going=!!s.hoist?.v&&s.inHoist,hk=(going?'…':'')+(h?.up?.name??'')+'|'+(h?.down?.name??'')+'|'+(h?.call?.name??'')
  if(hk!==hoistKey){hoistKey=hk
   const up=id('hoistUp'),down=id('hoistDown');id('hoist').hidden=!h?.up&&!h?.down&&!h?.call&&!going;up.hidden=!h?.up&&!h?.call;down.hidden=!h?.down;id('hoistGo').hidden=!going
   up.textContent=h?.call?'Call the hoist to '+h.call.name+' · E':'Up to '+(h?.up?.name??'')+' · E';down.textContent='Down to '+(h?.down?.name??'')+' · Q'}
  // The lists.
  const morning=s.opened?null:s.opening,evening=s.shutdown&&getRole()!=='attendant'
  const list=morning?s.openingList:evening?s.closingList:[],lk=(morning?'o':'c')+list.map(q=>q.text+q.done).join()
  if(lk!==listKey){
   listKey=lk;id('tasks').hidden=!list.length
   if(list.length){id('taskTitle').textContent=morning?'Opening the ride':'Closing the ride';const now=list.findIndex(q=>!q.done);id('taskList').replaceChildren(...list.map((q,i)=>el('div',q.done?'done':i===now?'now':'',q.text)))}
  }
  id('wallStops').hidden=!(morning&&o&&(!morning.full||morning.desk)&&!morning.estops&&!s.estopTest&&s.docks.some(D=>morning.estopsLeft?.includes(D.id)))
 }
 // ---- The shift report.
 function report(){
  releaseInputs()
  const s=getSim(),r=s.shiftReport
  const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Launches',r.launches],['Rollbacks',r.rollbacks],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa],['Trains running',r.running]]
  const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
  const rows=(title,list,none)=>{const d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [el('h3','',title),d]}
  const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
  id('reportBody').replaceChildren(el('div','eyebrow','KINGDA KA · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
   ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
   ...rows('Last launches',s.launchLog.map(q=>[clockAt(s,q.at)+' · '+q.riders+' riders',q.mph.toFixed(1)+' mph']),'None'),
   ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
   ...r.upkeep?upkeep(s,r.upkeep,rows):[],
   ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items handed in',String(r.found)]]),
   ...r.trains.length?rows('Trains on and off',r.trains.map(q=>[q.text,clockAt(s,q.at)])):[],
   ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
  id('report').showModal()
 }
 const upkeep=(s,r,rows)=>[...rows('Maintenance',[['Sheet lines signed',(s.sheetPoints.length-s.sheetLeft.length)+' of '+s.sheetPoints.length],['Repaired by you',String(r.mine)],...r.fixed>r.mine?[['Repaired by the second technician',String(r.fixed-r.mine)]]:[],...r.falseCalls?[['Good parts marked for repair',String(r.falseCalls)]]:[],...r.overTight?[['Bolts pulled past the mark',String(r.overTight)]]:[],...r.gatesOpen?[['Gates left open',String(r.gatesOpen)]]:[]]),
  ...rows('Repairs',r.list.map(q=>[clockAt(s,q.at)+' · '+q.name,q.by==='you'?'':q.by]),'None'),...r.open.length?rows('Still to do',r.open.map(t=>[t,''])):[],...r.missed.length?rows('Signed, but it was not right',r.missed.map(t=>[t,''])):[]]
 id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()
 return {open,close,digit,use,ride,locking,paint,report,speak,get menu(){return menu}}
}
// What a cabinet is called where its switch or its door is pointed at.
export const cabinetText=id=>cabinets.find(c=>c.id===id)
