// The page's side of the operator's job: the microphone and phone menus, what
// was just said, the lists of an evacuation and of the opening checks, working
// the battery pack, and the shift report. The words and rules come from the
// sim (duty.js, evac.js).
import {openingChecks} from './duty.js'
import {evacZone as zone,releaseHold} from './evac.js'

const id=k=>document.getElementById(k),row=n=>'row '+(n+1)
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
export function jobPanel({getSim,getRole,atDesk,note,clockAt,releaseInputs,volume}){
 let menu=null,menuKey='',held=false,listKey='',callKey='',useKey=''
 const op=()=>getRole()==='operator',by=()=>op()?'op':getSim().playerCrew
 // ---- Menus: the microphone and the phone.
 function open(kind){
  if(!op())return
  if(kind==='pa'&&!atDesk())return note('The microphone is on the desk in the booth.')
  if(menu===kind)return choose(0)
  menu=kind;menuKey='';paint()
 }
 function close(){menu=null;menuKey='';id('choices').hidden=true}
 const entries=()=>menu==='pa'?getSim().speechList:menu==='phone'?getSim().phoneList:[]
 function choose(i){
  const s=getSim(),q=entries()[i],was=menu;if(!q)return close()
  if(was==='pa'){s.announce(q.id);speak(s)}else s.phone(q.id)
  close()
 }
 // A digit picks from an open menu. True when it did.
 function digit(k){if(!menu||!/^[1-9]$/.test(k))return false;if(entries()[+k-1])choose(+k-1);return true}
 let voice=false
 function speak(s){
  if(!voice||!s.pa||!('speechSynthesis' in window))return
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.pa.text);u.rate=.98;u.pitch=.95;u.volume=volume();speechSynthesis.speak(u)
 }
 id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
 id('paOpen').onclick=()=>open('pa');id('phoneOpen').onclick=()=>open('phone')
 // ---- The battery pack: F, or the button.
 const near=()=>{const s=getSim(),k=by();return k!==-1&&k!=null?s.packNear(k):null}
 function use(on){
  const s=getSim()
  if(!on){if(held){held=false;s.packUse(by(),false)}return false}
  const q=near();if(!q)return false
  const why=s.packUse(by());if(why)note(why,4200);else held=!!q.hold
  return true
 }
 const work=id('work');work.style.touchAction='none'
 work.onpointerdown=e=>{work.setPointerCapture(e.pointerId);use(true)};work.onpointerup=work.onpointercancel=()=>use(false)
 id('sendPack').onclick=()=>getSim().packToCrew()
 id('wallStops').onclick=()=>{if(!getSim().testEstops())note('Only with empty trains, during the opening checks.')}
 // ---- What to do next while riders are stranded, being walked off, or before
 // the ride may run again. Returns [title, hint] or null.
 function guide(){
  const s=getSim(),e=s.evac,o=op(),f=s.activeFaults.find(f=>f.major)
  if(s.estopTest){
   const c=s.crews[s.estopTest.i]
   return ['Opening checks · E-stops',c?.player?'Your turn: press the E-stop on your panel, then press it again to pull it out.':'The attendants press their wall E-stops one after another and pull them out again.']
  }
  // Somebody holds up a phone on the lift.
  if(o&&!e&&s.filming&&s.filming.told==null)return ['Phone out on the lift','Row '+(Math.floor(s.filming.k/7)+1)+' seat '+(s.filming.k%7+1)+' is filming. Microphone (P), then 1: Phone away, please.']
  if(!e?.pack&&s.rescue&&!s.estopIn&&!s.latched){const q=rescueGuide(s,o);if(q)return q}
  if(!e){
   if(!f)return s.visit&&!s.estopIn?['Maintenance at the train',(s.visit.find[0].toUpperCase()+s.visit.find.slice(1))+'. '+(s.visit.here?'Maintenance is working on it, about '+Math.max(1,Math.ceil(s.visit.fixAt-s.time))+' s to go. ':'Maintenance is on the way. ')+(s.visit.kind==='wheel'?'Riders get off as usual; nobody boards until it is done.':'The attendants hold their ENABLEs back until it is done.')]:null
   const where=s.stranded.length?s.stranded.map(t=>s.evacSite(t)==='lift'?'on the lift':'on the brake run').join(' and '):null
   if(where){
    const t='Riders stopped '+where
    if(!s.alarms.includes(f.text)&&f.verdict)return [t,o?'Maintenance: the riders have to come off the train. Ask Park Ops for the evacuation: phone (Y).':'Maintenance says the riders have to come off. The booth is asking Park Ops.']
    return [t,(f.here?'Maintenance is looking at it. ':'Maintenance is on the way. ')+(o?(s.alarms.includes(f.text)?'Acknowledge the alarm (N), then talk':'Talk')+' to the riders: microphone (P). They get uneasy when nobody says anything.':'Keep the platform calm; the booth is talking to the riders.')]
   }
   if(!f.verdict&&s.trains.some(t=>t.v>.01&&t.seats.some(x=>x.p)))return ['Fault · '+f.text,'The train on the brake run is stopping where it is. '+(o?'Acknowledge the alarm (N) and get the microphone ready (P).':'The booth has called maintenance.')]
   return ['Fault · '+f.text,'Maintenance is repairing it'+(f.fixAt!=null?', about '+Math.max(1,Math.ceil(f.fixAt-s.time))+' s to go':'')+'. The ride stays down until then.']
  }
  const t='Evacuation '+(e.site==='lift'?'on the lift':'on the brake run'),next=s.evacList.find(q=>!q.done)?.id??'back',mine=e.pack?.by===by(),r=e.plug??e.order.find(r=>e.rows[r]!=='off')
  const say=x=>[t,x]
  if(o){
   if(next==='tell')return say('Tell the riders what happens next: microphone (P).')
   if(next==='ok')return say('Park Ops is approving it. Keep the riders informed.')
   if(next==='station'&&s.stuckSeats.length)return say(s.stuckName(s.stuckSeats[0])+' stayed shut. HMI STATION page (2): touch it, hold HMI ENABLE (H), touch RELEASE.')
   if(next==='station')return say(s.locked||s.floor<.995?'First the train in the station: '+(s.floor<.995?'PLATFORM EXTEND (E) in MANUAL (M), then ':'')+'UNLOCK ALL RESTRAINTS (U) and let everybody off.':'The riders in the station are stepping off.')
   if(next==='gate'){
    const st=s.stationTrain,d=s.desk
    return say('The way up the lift is out through the front gate. '+(d.estop?'E-STOP out again (Esc) for a moment.':!d.power?'PANEL POWER back on for a moment (click the key).':st&&!s.locked?'LOCK ALL RESTRAINTS (L); the attendants push the empty vests down.':d.mode!=='manual'?'OPERATION MODE to MANUAL (M).':st?.seats.some(x=>!x.sensed)&&!d.bypass?'Wait until every vest is down (or MAINTENANCE BYPASS, B).':s.floorCmd===0?'The floor goes away and the gate opens.':'PLATFORM RETRACT (R): the floor goes away and the gate opens.'))
   }
   if(next==='key')return say((s.desk.estop?'':'E-STOP in (Esc). ')+(s.desk.power?'Turn the PANEL POWER key off (click it) and take it with you.':'')+' Nothing may move while people are on the track.')
  }
  if(['tell','ok','station','gate','key'].includes(next))return say('The booth clears it with Park Ops, empties the station'+(e.site==='lift'?', opens the front gate from the panel':'')+' and takes the panel key out.')
  if(next==='lock')return say('Maintenance is switching the drives off and hanging a lock and a tag on them.')
  if(e.open!=null)return say('Row '+(e.open+1)+' is getting out one by one and '+(e.site==='lift'?'coming down the stairs on the handrail.':'walking back along the deck.')+' The other rows stay locked.')
  if(mine&&e.plug!=null&&e.rows[e.plug]==='on')return say(near()?.id==='release'?'Hold RELEASE on the pack (F) until the row lets go.':'Go back beside the '+row(e.plug)+' car: the pack is plugged in there.')
  if(mine&&e.plug!=null)return say('Row '+(e.plug+1)+' is empty. Unplug (F) and go to the next car.')
  if(mine&&r!=null)return say(next==='strap'?'Wait for the strap on the rear car and the board at the front row.':near()?.id==='plug'?'Plug the pack in under the end seat (F).':'Take the pack to the '+row(r)+' car: '+(e.site==='lift'?'out through the front gate and up the stairs beside the train.':'out along the deck behind the station.'))
  if(!e.pack&&r!=null&&!e.sent){
   return say((o&&zone(s.op)===2||!o?'Take the battery pack off its charger ('+(o?'on the wall behind you':'on the back wall of the booth')+', F)':'The battery pack is on its charger in the booth (F to take it)')+', or send the exit attendant for it.')
  }
  if(r!=null)return say(next==='strap'?'The exit attendant straps the rear car to the track and sets the board in front of the front row.':'The exit attendant is releasing the rows with the battery pack.')
  if(next==='count')return say(e.out<e.n?'The last riders are on their way down. '+e.out+' of '+e.n+' out.':o?'Everybody is out: '+e.out+' of '+e.n+'. Phone Park Ops the head count (Y).':'Everybody is out. The booth reports the head count.')
  if(mine)return say('Hang the battery pack back on its charger'+(near()?.id==='hang'?' (F).':'.'))
  if(next==='clear')return say('The attendants push the vests down and take the board and the strap off the train.')
  if(next==='fix')return say('Maintenance makes the repair, then takes the lock and the tag off.')
  return say(s.evacOff&&o&&zone(s.op)&&zone(s.op)!==2?'Everybody off the track, you too. Then the ride can be started again, with OPERATION MODE back in AUTO.':'Everybody off the track; then the ride can be started again.')
 }
 // One restraint in the station that the HMI does not open (release.js).
 function rescueGuide(s,o){
  const q=s.rescue,mine=q.pack?.by===by(),row=q.r+1,here=near()?.id,say=x=>[q.name+' will not open',x]
  if(!q.pack){
   if(q.by!=null)return say('RELEASE on the HMI did not do it. The exit attendant is on the way to the booth for the battery pack.')
   return say('RELEASE on the HMI did not do it. Take the battery pack off its charger '+(o?'on the wall behind you':'in the booth')+' (F) and open it with that, or send the exit attendant.')
  }
  if(!mine)return say(q.open?'The vest is open. The attendant takes the pack back to its charger.':'The attendant opens it with the battery pack at the row '+row+' car.')
  if(!q.plug&&!q.open)return say(here==='plug'?'Plug the pack in under the end seat (F).':'Take the pack to the row '+row+' car. The socket is under the end seat, inside its bracket.')
  if(q.plug&&!q.open)return say(here==='release'?'Hold RELEASE on the pack (F) until the vest lets go.':'Go back to the end of the row '+row+' car: the pack is plugged in there.')
  if(q.plug)return say('The vest is open. Unplug (F) so the row can get out past you.')
  return say('Hang the battery pack back on its charger in the booth'+(here==='hang'?' (F).':'.'))
 }
 // ---- Drawing.
 function paint(){
  const s=getSim(),o=op()
  id('jobBar').hidden=!o
  // The last thing said over a loudspeaker or the phone, or called out on
  // the platform.
  const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text,pa:true},...s.radio.slice(0,2).map(q=>({...q,from:q.from==='Booth'?'You, on the phone':q.from+', on the phone'})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who==='Camera'?'Lift camera':q.who==='Maintenance'?'Maintenance':'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<(q.pa?14:q.from==='Platform'||q.from==='Maintenance'||q.from==='Lift camera'?8:16)).sort((a,b)=>b.at-a.at).slice(0,3)
  if(!o)for(const q of said)if(q.from==='You, on the phone')q.from='Booth, on the phone'
  const ck=said.map(q=>q.at+q.text).join('|')
  if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=q.from+' ';d.append(b,q.text);return d}))}
  // The open menu.
  if(menu){
   const q=entries(),k=menu+q.map(e=>e.id+e.label).join()
   if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
    const head=document.createElement('span');head.textContent=menu==='pa'?'Microphone':q.length?'Phone':'Nobody to call right now.';box.replaceChildren(head,...q.map((e,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+e.label;b.onclick=()=>choose(i);return b}))}
   if(!q.length&&menu==='phone'&&!emptyAt)emptyAt=performance.now()+2200
   if(emptyAt&&(q.length||performance.now()>emptyAt)){emptyAt=0;if(!q.length)close()}
  }
  id('paOpen').classList.toggle('lit',o&&atDesk()&&(!!s.evac&&!s.evac.told||s.filming&&s.filming.told==null||s.trains.some(t=>t.stuckAt!=null&&s.time-Math.max(t.stuckAt,s.paAt,t.talkedAt??0)>25)))
  id('phoneOpen').classList.toggle('lit',o&&s.phoneList.some(q=>q.id==='count'&&s.evac?.out>=s.evac?.n||q.id==='evac'&&s.activeFaults.some(f=>f.verdict)))
  // What F does with the pack right here.
  const q=near(),e=s.evac,sec=s.packWork?.hold??0,uk=q?q.label+(q.hold?Math.round(sec*20):''):''
  if(uk!==useKey){useKey=uk;work.hidden=!q;if(q){work.textContent=q.label+' · F';work.style.background=q.hold?'linear-gradient(90deg,#2f8f55 '+Math.round(sec/releaseHold*100)+'%,#304258 0)':'#304258'}}
  id('sendPack').hidden=!(e&&!e.pack&&!e.sent&&getRole()!=='staff'&&e.order.some(r=>e.rows[r]!=='off')||!e?.pack&&s.rescue&&!s.rescue.pack&&s.rescue.by==null&&getRole()!=='staff')
  // The lists.
  const open=s.opening&&!s.opening.done&&s.testing!==false&&(s.testing||!s.opening.cycles)?s.opening:null
  const list=e?s.evacList:open?Object.entries(openingChecks).map(([k,text])=>({text,done:!!open[k]})):[]
  const lk=(e?'e':'o')+list.map(q=>q.text+q.done).join()
  if(lk!==listKey){
   listKey=lk;id('tasks').hidden=!list.length
   if(list.length){id('taskTitle').textContent=e?'Evacuation':'Opening checks';const now=list.findIndex(q=>!q.done);id('taskList').replaceChildren(...list.map((q,i)=>{const d=document.createElement('div');d.className=q.done?'done':e&&i===now?'now':'';d.textContent=q.text;return d}))}
  }
  id('wallStops').hidden=!(open&&o&&!open.estops)
 }
 let emptyAt=0
 // ---- The shift report.
 function report(){
  releaseInputs()
  const s=getSim(),r=s.shiftReport,box=id('reportBody'),el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
  const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Trains sent',r.dispatches],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa]]
  const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
  const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
  const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
  box.replaceChildren(el('div','eyebrow','IRON MENACE · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
   ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
   ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
   ...rows('Evacuations',r.evacuations.map(q=>[clockAt(s,q.at)+' · '+(q.site==='lift'?'Lift':'Brake run'),q.n+' riders · '+mmss(q.seconds)]),'None'),
   ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items in the cubbies or handed in',String(r.found)]]),
   ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
  id('report').showModal()
 }
 id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()
 return {open,close,digit,use,near,guide,paint,report,get menu(){return menu}}
}
