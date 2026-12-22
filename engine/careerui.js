// Career screens and the clock: the next scheduled shift, clock in, rotation
// timing, clock out and the evaluation. Rules live in career.js; the ride's
// own text (park, crew, teaser) comes from its addRide() definition.
import {rides,rideOf,posts,path,newCareer,planShift,snapshot,scoreRotation,fileShift,titleOf,rate,standing,longDate,weatherNames,nextTraining,signOff,restoreCareer,rating} from './career.js'
import {noteConduct} from './conduct.js'
import {clock} from './park.js'

const id=k=>document.getElementById(k)
// The Dominator's original key, kept so existing saves still load.
const KEY='dominator-career-v1'
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const money=n=>'$'+n.toFixed(2)
const hhmm=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0')
const crowdName=c=>c>=1.3?'Very busy':c>=1.05?'Busy':c>=.8?'Typical':'Quiet'
const kindName={open:'Opening',mid:'Mid shift',close:'Closing'}

// ride is the id of the ride this page runs. A shift on another ride's post
// opens that ride's page, which clocks in on arrival (#clock-in).
// dayDone(s) says the unit has closed for the day, so a rotation can end.
export function careerScreens({startShift,takePost,postFree,getSim,roles,ride,dayDone}){
 const dialog=id('career'),body=id('careerBody'),review=id('review'),hud=id('careerHud')
 let c=load(),live=null
 function load(){try{return restoreCareer(localStorage.getItem(KEY))}catch{return null}}
 function save(){try{if(c)localStorage.setItem(KEY,JSON.stringify(c));else localStorage.removeItem(KEY)}catch{}}
 function teaser(){
  const t=id('careerTeaser')
  if(!c)t.textContent=rides[0]?.teaser||'A season on the ride crew: training, sign-offs, rotations and evaluations.'
  else if(c.status!=='active')t.textContent=c.name+' · employment ended'
  else{const p=c.plan||planShift(c);save();t.textContent=c.name+' · '+titleOf(c)+' · next: '+longDate(p.date)+', '+hhmm(p.start)}
 }
 function open(){roles.close();paint();dialog.showModal()}
 id('careerOpen').onclick=open
 function paint(){
  if(!c){
   body.innerHTML='<div class="eyebrow">'+esc(rides.map(r=>r.park).filter((x,i,a)=>a.indexOf(x)===i).join(' · ')).toUpperCase()+' &nbsp; / &nbsp; '+esc(rides.map(r=>r.name).join(' · ')).toUpperCase()+'</div><h2 id="careerTitle">Seasonal ride crew</h2>'+
   '<p>You are hired for the season on '+esc(rides.map(r=>r.crew).join(' and '))+'. Train one position at a time with a trainer beside you, get signed off after two passing shifts, then rotate between positions every half hour like a real crew.</p>'+
   '<p>Every shift is scored on safety, procedure, guest service and dispatch pace. Safety events are written up and add points. Points lead to coaching, warnings, retraining and, at the limit, termination. Clean shifts retire points.</p>'+
   '<p>Your record is kept in this browser only.</p>'+
   '<h3>Your name</h3><input id="careerName" maxlength="32" placeholder="Crew member" autocomplete="off">'+
   '<button class="go" data-c="hire">Start as a new hire</button><button class="quiet" data-c="close">Back</button>'
   return
  }
  const p=c.status==='active'?c.plan||planShift(c):null
  save()
  let html='<div class="eyebrow">'+esc(c.name.toUpperCase())+' &nbsp; / &nbsp; SEASON '+c.season+'</div><h2 id="careerTitle">'+esc(titleOf(c))+'</h2>'+
  '<div class="facts"><div>Standing<b'+(c.points?' class="warnline"':'')+'>'+esc(standing(c))+'</b></div><div>Active points<b>'+c.points+'</b></div><div>Pay rate<b>'+money(rate(c))+'/h</b></div><div>Shifts<b>'+c.totals.shifts+'</b></div><div>Earned<b>'+money(c.totals.earned)+'</b></div><div>Safe streak<b>'+c.totals.safeStreak+'</b></div></div>'
  if(c.status!=='active'){
   html+='<div class="card"><strong>Employment ended</strong><p>'+esc(c.discipline[0]?.text||'')+'</p><p>Your full record is below. You can reapply as a new hire.</p></div>'
  }else{
   html+='<h3>Next shift</h3><div class="card"><strong>'+longDate(p.date)+'</strong><p>'+kindName[p.kind]+' · clock in '+hhmm(p.start)+' · park hours '+hhmm(p.open)+'–'+hhmm(p.close)+' · '+p.paidHours+' paid hours</p>'+
   '<div class="facts"><div>Weather<b>'+weatherNames[p.weather]+'</b></div><div>Attendance<b>'+crowdName(p.crowd)+'</b></div></div>'+
   '<div class="rows">'+p.rotations.map((r,i)=>'<div><span>Rotation '+(i+1)+' · '+r.minutes+' min'+(r.opening?' · opening checks':'')+'</span><b>'+esc(posts[r.post].name)+(r.training?' · training':'')+'</b></div>').join('')+'</div>'+
   p.notes.map(n=>'<p>'+esc(n)+'</p>').join('')+
   '<button class="go" data-c="clock">Clock in</button></div>'
  }
  const train=nextTraining(c)
  html+='<h3>Positions</h3><div class="rows">'+path.map(k=>{
   const t=c.training[k]||[],passed=t.filter(x=>x>=signOff.overall).length
   return '<div><span>'+esc(posts[k].name)+'</span><b>'+(c.certs[k]?'Certified':k===train?'Training · '+passed+' of '+signOff.shifts:'Not yet')+'</b></div>'
  }).join('')+'<div><span>Lead ride operator</span><b>'+(c.lead?'Promoted':'Every position and six strong shifts')+'</b></div></div>'
  if(c.discipline.length)html+='<h3>Discipline record</h3><div class="rows">'+c.discipline.slice(0,6).map(d=>'<div><span>'+esc(d.date)+' · '+esc(d.text)+'</span><b>'+esc(d.level)+'</b></div>').join('')+'</div>'
  if(c.shifts.length)html+='<h3>Recent shifts</h3><div class="rows">'+c.shifts.slice(0,8).map(s=>'<div><span>'+esc(s.date)+' · '+kindName[s.kind]+' · '+esc(s.rating)+'</span><b>'+s.overall+' · '+money(s.pay)+'</b></div>').join('')+'</div>'
  if(c.notes.length)html+='<p>'+esc(c.notes[0])+'</p>'
  html+='<button class="quiet" data-c="close">Back to shift choice</button> <button class="quiet" data-c="quit">'+(c.status==='active'?'Resign and start over':'Reapply as a new hire')+'</button>'
  body.innerHTML=html
 }
 body.addEventListener('click',e=>{
  const k=e.target.closest('[data-c]')?.dataset.c
  if(!k)return
  if(k==='hire'){c=newCareer(id('careerName').value.trim()||'Crew member');planShift(c);save();paint()}
  if(k==='close'){dialog.close();roles.showModal()}
  if(k==='quit'&&confirm(c.status==='active'?'Resign? Your record on this device is erased.':'Erase this record and apply again?')){c=null;save();paint()}
  if(k==='clock')clockIn()
 })
 dialog.oncancel=e=>{e.preventDefault();dialog.close();roles.showModal()}
 function clockIn(){
  const p=c.plan,r=p.rotations[0],post=posts[r.post],there=rideOf(r.post)
  if(ride&&there&&there.id!==ride&&there.page){save();location.href=there.page+'#clock-in';return}
  dialog.close()
  startShift(post.role,{tower:post.tower,startHour:p.start,crowd:p.crowd*(p.neighborDown?1.2:1),weather:p.weather,neighbor:p.neighborDown?'closed':'open',
   risk:post.role==='operator'?'.12':'.12',guests:'normal',program:'auto',tutorial:false,expert:false,hints:r.training?true:undefined,
   day:{openHour:p.open,closeHour:p.close,fastShare:p.fastShare,storm:p.stormStart!=null?{strikes:strikesFrom(p.stormStart,c.seed),clearAfter:1800}:undefined}})
  live={plan:p,rot:0,start:getSim().time,snap:snapshot(getSim()),results:[],post:r.post,busy:0,seen:null}
  hud.hidden=false
 }
 function strikesFrom(start,seed){
  let x=(seed^start)>>>0||1;const r=()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
  const length=420+r()*780,out=[]
  for(let t=start;t<start+length;t+=50+r()*190)out.push(Math.round(t))
  return out
 }
 // The station is in a state a relief can take over, or the unit has closed.
 const handover=s=>postFree(s)||(dayDone?dayDone(s):s.closing&&s.closed&&!s.count&&s.phase==='idle'&&!s.done&&!s.bar)
 function step(){
  if(!live)return
  const s=getSim(),r=live.plan.rotations[live.rot],left=r.minutes*60-(s.time-live.start)
  // Time a full group stood ready in the queue: the clock pace is judged on.
  if(live.seen!=null&&s.line.people.length+s.line.fast.length>=8)live.busy+=Math.max(0,s.time-live.seen)
  live.seen=s.time
  const due=left<=0,free=handover(s)
  hud.classList.toggle('due',due)
  hud.textContent='Rotation '+(live.rot+1)+'/'+live.plan.rotations.length+' · '+posts[r.post].short+(r.training?' · training':'')+' · '+(due?free?'relief here':'relief waiting · finish this load':clockLeft(left))+' · '+clock(s)
  if(due&&free)endRotation(false)
 }
 const clockLeft=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+' left'
 function endRotation(abandoned){
  const s=getSim()
  if(abandoned)noteConduct(s,'abandoned','',s.role)
  live.results.push(scoreRotation(s,live.snap,live.post,{abandoned,busySeconds:live.busy}))
  live.busy=0
  live.rot++
  if(!abandoned&&live.rot<live.plan.rotations.length){
   const r=live.plan.rotations[live.rot],post=posts[r.post]
   takePost(post.tower,post.role)
   live.start=getSim().time;live.snap=snapshot(getSim());live.post=r.post
   return
  }
  clockOut()
 }
 function clockOut(){
  const out=fileShift(c,live.plan,live.results)
  live=null;hud.hidden=true;save()
  showReview(out)
 }
 function showReview(out){
  const html='<div class="eyebrow">SHIFT EVALUATION &nbsp; / &nbsp; '+longDate(out.date).toUpperCase()+'</div><h2 id="reviewTitle">'+esc(out.rating)+' · '+out.overall+'</h2>'+
  out.results.map((r,i)=>'<div class="card"><strong>Rotation '+(i+1)+' · '+esc(posts[r.post].name)+'</strong>'+
   '<div class="score"><div>Overall<b>'+r.overall+'</b></div><div>Safety<b>'+r.safety+'</b></div><div>Procedure<b>'+r.procedure+'</b></div><div>Guests<b>'+r.service+'</b></div><div>Pace<b>'+(r.efficiency??'—')+'</b></div></div>'+
   '<p>'+r.minutes+' min · '+r.cycles+' cycles · '+r.riders+' riders'+(r.fast?' ('+r.fast+' Fast Lane)':'')+(r.pace?' · '+r.pace+' s between full-queue dispatches':'')+(r.departed?' · '+r.departed+' guests left the line':'')+'</p>'+
   (r.events.length?r.events.map(e=>'<p class="warnline">'+esc(e)+'</p>').join(''):'<p>No safety or procedure events written up.</p>')+'</div>').join('')+
  '<h3>Record</h3><div class="rows">'+out.changes.map(x=>'<div><span>'+esc(x)+'</span></div>').join('')+
  '<div><span>Pay · '+out.hours+' h at '+money(rate(c))+'</span><b>'+money(out.pay)+'</b></div><div><span>Standing</span><b>'+esc(standing(c))+'</b></div></div>'+
  '<button class="go" data-r="career">Career and next shift</button>'
  id('reviewBody').innerHTML=html
  review.showModal()
 }
 id('reviewBody').addEventListener('click',e=>{if(e.target.closest('[data-r]')){review.close();open()}})
 review.oncancel=e=>{e.preventDefault();review.close();open()}
 teaser()
 // Arriving from another ride's page to start a scheduled shift here.
 if(location.hash==='#clock-in'){
  history.replaceState(null,'',location.pathname+location.search)
  if(c?.status==='active'&&c.plan&&rideOf(c.plan.rotations[0].post)?.id===ride)setTimeout(clockIn)
 }
 return {
  step,open,
  get active(){return !!live},
  // Starting another shift walks off the career shift.
  leave(){if(live){endRotation(true)}},
  blocked:()=>dialog.open||review.open,
  teaser
 }
}
