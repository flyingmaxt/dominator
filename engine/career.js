// Career mode: a persistent seasonal job at the park. Rides join with
// addRide(); each brings its posts and training order. DOM-free so the Node
// tests can drive it. careerui.js owns storage and screens.
//
// The structure follows how seasonal ride crews are commonly run: new hires
// train on one position at a time with a trainer, are signed off after
// supervised shifts, rotate between positions every half hour, and are
// disciplined progressively. Pay rates, the schedule and the evaluation
// weights are game values, not any park's actual policy.
import {codes} from './conduct.js'

// The rides on the career, in hiring order. A ride definition carries:
//  id, name, park, crew (who you work for), teaser,
//  units: names of its towers, trains or stations, by index,
//  posts: {key:{tower,role:'attendant'|'operator',name,short}}, where tower is
//         the unit index the post is on,
//  path: the training order of its posts,
//  targetInterval: seconds per dispatch a full queue should see.
// Post keys are global, so a later ride prefixes its own (for example 'xy.op0').
export const rides=[]
export const posts={}
// Training order across every ride. Each position needs two passing supervised shifts.
export const path=[]
export function addRide(ride){
 if(rides.some(r=>r.id===ride.id))return ride
 for(const k of Object.keys(ride.posts))if(posts[k])throw Error('Duplicate career post '+k)
 rides.push(ride)
 for(const [k,p] of Object.entries(ride.posts))posts[k]={...p,ride:ride.id}
 path.push(...ride.path)
 return ride
}
export const rideOf=post=>rides.find(r=>r.id===posts[post]?.ride)||null
export const signOff={shifts:2,overall:75,safety:100}
export const leadRule={shifts:6,overall:85}
const rates={trainee:15,attendant:15.5,operator:16.25,lead:17.5}
const titles={trainee:'Ride Attendant Trainee',attendant:'Ride Attendant',operator:'Ride Operator',lead:'Lead Ride Operator'}
// Progressive discipline on active points. A clean shift retires 3 points.
export const discipline=[
 {at:24,level:'Termination'},
 {at:18,level:'Final written warning'},
 {at:12,level:'Written warning'},
 {at:6,level:'Documented coaching'}
]
// Fallback pace for a ride that names none, in seconds per dispatch.
export const targetInterval=165

const pad=n=>String(n).padStart(2,'0')
export const iso=d=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())
const parse=s=>new Date(s+'T12:00:00Z')
const day=(y,m,d)=>new Date(Date.UTC(y,m,d,12))
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
const months=['January','February','March','April','May','June','July','August','September','October','November','December']
export const longDate=s=>{const d=parse(s);return days[d.getUTCDay()]+', '+months[d.getUTCMonth()]+' '+d.getUTCDate()}

// Deterministic random numbers from a career seed and a date.
function rng(seed){
 let x=seed>>>0||1
 return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)
}
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}

// Holidays that change the crowd.
function holiday(d){
 const y=d.getUTCFullYear(),m=d.getUTCMonth(),n=d.getUTCDate(),w=d.getUTCDay()
 if(m===6&&n===4)return 'Independence Day'
 if(m===4&&w===1&&n>24)return 'Memorial Day'
 if(m===8&&w===1&&n<8)return 'Labor Day'
 return ''
}
// The operating calendar: weekends in May and September, daily in summer,
// Friday to Sunday in October. A game schedule, not the park's published one.
export function operating(d){
 const m=d.getUTCMonth(),w=d.getUTCDay(),weekend=w===0||w===6
 if(m<4||m>9)return false
 if(m===4)return weekend||!!holiday(d)||d.getUTCDate()>=27
 if(m>=5&&m<=7)return true
 if(m===8)return weekend||!!holiday(d)
 return w===0||w>=5
}
export function hoursFor(d){
 const m=d.getUTCMonth(),w=d.getUTCDay(),weekend=w===0||w===6
 if(m===9)return {open:12,close:22}
 if(m>=5&&m<=7)return {open:10,close:weekend||holiday(d)?22:21}
 return {open:10,close:weekend?20:19}
}
export function crowdFor(d){
 const m=d.getUTCMonth(),w=d.getUTCDay(),weekend=w===0||w===6||w===5&&m===9
 let c=.62+(weekend?.42:0)+(m===6?.3:m===5||m===7?.18:0)+(holiday(d)?.45:0)
 return Math.min(1.6,Math.round(c*100)/100)
}
export function weatherFor(d,r){
 const m=d.getUTCMonth(),x=r()
 if(m>=5&&m<=7){
  if(x<.13)return 'storm'
  if(x<.2)return 'rain'
  if(m>=6&&x<.48)return 'hot'
  if(x<.53)return 'gusts'
  return 'fair'
 }
 if(x<.06)return 'storm'
 if(x<.2)return 'rain'
 if(x<.34)return 'gusts'
 return 'fair'
}
export const weatherNames={fair:'Fair',hot:'Hot and humid',rain:'Showers',gusts:'Windy',storm:'Thunderstorms likely'}

export function newCareer(name,season=2027,seed=Date.now()){
 return {v:1,name:String(name||'Crew member').slice(0,32),season,seed:seed>>>0,hired:iso(day(season,4,1)),
  last:iso(day(season,4,1)),certs:{},training:{},points:0,status:'active',lead:false,
  discipline:[],shifts:[],totals:{shifts:0,hours:0,riders:0,cycles:0,earned:0,safeStreak:0,bestStreak:0},
  plan:null,notes:[]}
}
const holds=(c,role)=>Object.keys(c.certs).some(p=>c.certs[p]&&posts[p]?.role===role)
const grade=c=>c.lead?'lead':holds(c,'operator')?'operator':holds(c,'attendant')?'attendant':'trainee'
export const titleOf=c=>titles[grade(c)]
export function rate(c){
 const base=rates[grade(c)]
 return base+.25*Math.floor(c.totals.shifts/20)
}
export const nextTraining=c=>path.find(p=>!c.certs[p])||null
export function standing(c){
 return discipline.find(d=>c.points>=d.at)?.level||'Good standing'
}

// The next scheduled shift: the next operating day you are on the schedule.
export function planShift(c){
 if(c.status!=='active')return null
 let d=parse(c.last),r=rng(hash(c.seed+':'+c.last+':'+c.totals.shifts))
 for(let i=0;i<400;i++){
  d=new Date(d.getTime()+864e5)
  if(d.getUTCFullYear()>c.season||d.getUTCMonth()>9){
   // Season over. Returning crew keep their certifications.
   c.season++;d=day(c.season,4,1)
   c.notes.unshift('Season '+(c.season-1)+' complete. Welcome back for '+c.season+'.')
   continue
  }
  if(!operating(d))continue
  // Schedules run about five days a week in summer, every open day otherwise.
  if(d.getUTCMonth()>=5&&d.getUTCMonth()<=7&&r()<.28)continue
  break
 }
 const date=iso(d),{open,close}=hoursFor(d),crowd=crowdFor(d),weather=weatherFor(d,r)
 const train=nextTraining(c)
 // Shift type: trainees work mid shifts; leads open and close.
 const kinds=c.lead?['open','mid','close','mid']:['mid','mid','close']
 const kind=train&&!Object.keys(c.certs).length?'mid':kinds[Math.floor(r()*kinds.length)]
 const start=kind==='open'?open-1:kind==='close'?close-1:Math.min(close-1.5,open+3.5+Math.floor(r()*3)*.5)
 // Two half-hour rotations of the shift, on the busiest part of your day.
 const certified=path.filter(p=>c.certs[p])
 const first=train||certified[Math.floor(r()*certified.length)]
 let second=train&&certified.length?certified[Math.floor(r()*certified.length)]:train||certified[Math.floor(r()*certified.length)]
 // Rotations normally move you to the other position on the same tower.
 const sameTower=certified.find(p=>posts[p].ride===posts[first].ride&&posts[p].tower===posts[first].tower&&p!==first)
 if(!train&&sameTower)second=sameTower
 const rotations=[{post:first,minutes:30,training:first===train},{post:second,minutes:30,training:second===train}]
 if(kind==='open'&&c.lead)rotations[0]={post:path.find(p=>posts[p].role==='operator'&&c.certs[p])||first,minutes:30,training:false,opening:true}
 // A shift stays on one ride: both rotations are worked on the same page.
 if(posts[rotations[1].post].ride!==posts[rotations[0].post].ride)rotations[1]={...rotations[0],opening:false}
 const notes=[]
 // A neighbouring unit of the same ride down for the day.
 const units=rideOf(first)?.units||[]
 const neighborDown=units.length>1&&r()<.08
 if(neighborDown)notes.push(units.find((u,i)=>i!==posts[first].tower)+' is down for maintenance today. Expect a longer line on yours.')
 if(weather==='storm')notes.push('Storms are in the forecast. Park Ops calls lightning holds on the booth phone.')
 if(weather==='gusts')notes.push('High winds forecast. The anemometer will hold the ride above the limit.')
 if(crowd>=1.2)notes.push('Heavy attendance expected. Keep dispatch intervals tight and the Fast Lane merge moving.')
 if(rotations.some(x=>x.training))notes.push('Training shift: a trainer shadows you on '+posts[train].name+'. Hints stay on.')
 c.plan={date,kind,open,close,start,crowd,weather,rotations,neighborDown,notes,
  fastShare:crowd>=1.2?.22:.14,stormStart:weather==='storm'?Math.round(240+r()*1500):null,
  paidHours:kind==='open'?9:kind==='close'?7:8}
 return c.plan
}

// Counters a rotation is scored on, taken at its start and end.
export function snapshot(s){
 return {time:s.time,riders:s.riders,cycles:s.cycles,conduct:(s.conduct||[]).length,denied:s.denied||0,repeats:s.repeats||0,
  departed:s.line.departed,lost:s.lostItems||0,items:s.riderStats.items,removed:s.riderStats.removed,
  busy:(s.stats.busyIntervals||[]).length,served:s.stats.served,wait:s.stats.wait,fast:s.line.fastServed}
}
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x))
export function scoreRotation(s,before,post,extra={}){
 const after=snapshot(s),d=k=>after[k]-before[k]
 const events=(s.conduct||[]).slice(before.conduct)
 const points=events.reduce((a,e)=>a+e.points,0)
 const busy=(s.stats.busyIntervals||[]).slice(before.busy)
 const pace=busy.length?busy.reduce((a,b)=>a+b,0)/busy.length:null
 const role=posts[post]?.role
 const safety=clamp(100-9*points)
 const procedure=clamp(100-(role==='operator'?4*d('denied')+3*d('repeats'):5*d('denied'))-(extra.abandoned?30:0))
 const guests=d('riders')+d('departed')
 const refused=events.filter(e=>e.code==='heightRefused').length
 // A queue left standing while the ride sits idle is a guest problem too.
 const stalled=!d('cycles')&&(extra.busySeconds||0)>240
 const service=clamp(100-(guests?55*d('departed')/guests:0)-6*d('lost')-12*refused-(stalled?40:0))
 // Pace: the spacing of full-queue dispatches, or, when guests waited and
 // little went out, the cycles run against the time the queue was ready.
 const ready=extra.busySeconds||0
 const target=rideOf(post)?.targetInterval??targetInterval
 let efficiency=pace?clamp(100*target/pace,0,110):null
 if(ready>240){
  const output=clamp(100*d('cycles')*target/ready,0,110)
  efficiency=efficiency==null?output:Math.min(efficiency,output)
 }
 const parts=[[safety,.4],[procedure,.2],[service,.2]]
 if(efficiency!=null)parts.push([efficiency,.2])
 let overall=parts.reduce((a,[v,w])=>a+v*w,0)/parts.reduce((a,[,w])=>a+w,0)
 if(events.some(e=>e.points>=8))overall=Math.min(overall,55)
 overall=Math.min(100,overall)
 // Guests waiting while the ride stands still is not a passing rotation.
 if(efficiency!=null&&efficiency<40)overall=Math.min(overall,60)
 return {post,minutes:Math.round(d('time')/60),riders:d('riders'),cycles:d('cycles'),departed:d('departed'),fast:d('fast'),
  pace:pace&&Math.round(pace),safety:Math.round(safety),procedure:Math.round(procedure),service:Math.round(service),
  efficiency:efficiency==null?null:Math.round(efficiency),overall:Math.round(overall),points,events:events.map(e=>e.text),abandoned:!!extra.abandoned}
}
export const rating=x=>x>=90?'Exceeds expectations':x>=75?'Meets expectations':x>=60?'Needs improvement':'Unsatisfactory'

// File a finished shift: scores, training sign-offs, discipline and pay.
export function fileShift(c,plan,results){
 const out={date:plan.date,kind:plan.kind,results,changes:[]}
 const n=results.length||1
 const avg=k=>Math.round(results.reduce((a,r)=>a+r[k],0)/n)
 out.overall=avg('overall');out.safety=avg('safety')
 out.points=results.reduce((a,r)=>a+r.points,0)
 out.rating=rating(out.overall)
 out.abandoned=results.some(r=>r.abandoned)
 // Training: each passing supervised shift counts toward sign-off, once per
 // position however many rotations it covered.
 for(const p of new Set(results.map(r=>r.post))){
  if(!posts[p]||c.certs[p])continue
  const mine=results.filter(r=>r.post===p)
  const r={overall:Math.round(mine.reduce((a,x)=>a+x.overall,0)/mine.length),safety:Math.min(...mine.map(x=>x.safety))}
  const t=c.training[p]??=[]
  t.push(r.overall)
  if(r.overall>=signOff.overall&&r.safety>=signOff.safety){
   const passed=t.filter(x=>x>=signOff.overall).length
   if(passed>=signOff.shifts){c.certs[p]=plan.date;out.changes.push('Certified · '+posts[p].name)}
   else out.changes.push('Trainer sign-off '+passed+' of '+signOff.shifts+' · '+posts[p].name)
  }else out.changes.push('Training continues · '+posts[p].name+(r.safety<100?' (safety event)':''))
 }
 // Discipline. A serious event triggers retraining on that position.
 const before=discipline.find(d=>c.points>=d.at)?.at??0
 c.points=Math.max(0,c.points+out.points-(out.points?0:3))
 const serious=results.filter(r=>r.events.length&&r.points>=8)
 for(const r of serious)if(c.certs[r.post]){delete c.certs[r.post];c.training[r.post]=[];out.changes.push('Certification suspended · retrain on '+posts[r.post].name)}
 if(serious.length&&c.points<12)c.points=12
 const after=standing(c),level=discipline.find(d=>c.points>=d.at)?.at??0
 // A record entry only when the level rises; retiring points is silent.
 if(level>before){
  c.discipline.unshift({date:plan.date,level:after,text:results.flatMap(r=>r.events).join('; ')||'Accumulated points'})
  out.changes.push(after)
 }
 if(after==='Termination'){c.status='terminated';out.changes.push('Employment ended. Your record is kept.')}
 // Lead: certified on every position with consistently strong shifts.
 if(!c.lead&&path.every(p=>c.certs[p])){
  const recent=c.shifts.slice(0,leadRule.shifts-1).map(s=>s.overall).concat(out.overall)
  if(recent.length>=leadRule.shifts&&recent.every(x=>x>=leadRule.overall)&&c.points===0){c.lead=true;out.changes.push('Promoted · Lead Ride Operator')}
 }
 // Pay for the scheduled shift, less time if you walked off.
 const hours=out.abandoned?Math.max(2,plan.paidHours/2):plan.paidHours
 out.pay=Math.round(hours*rate(c)*100)/100;out.hours=hours
 const t=c.totals
 t.shifts++;t.hours+=hours;t.earned=Math.round((t.earned+out.pay)*100)/100
 t.riders+=results.reduce((a,r)=>a+r.riders,0);t.cycles+=results.reduce((a,r)=>a+r.cycles,0)
 t.safeStreak=out.points?0:t.safeStreak+1;t.bestStreak=Math.max(t.bestStreak,t.safeStreak)
 if(t.safeStreak&&t.safeStreak%10===0)out.changes.push(t.safeStreak+' shifts in a row without a safety event')
 c.shifts.unshift(out);c.shifts.length=Math.min(60,c.shifts.length)
 c.last=plan.date;c.plan=null
 return out
}
export const conductTitles=Object.fromEntries(Object.entries(codes).map(([k,v])=>[k,v.title]))
// Storage-agnostic load with a shape check; anything odd starts fresh.
export function restoreCareer(text){
 try{
  const c=JSON.parse(text)
  if(c?.v!==1||typeof c.certs!=='object'||!Array.isArray(c.shifts)||!c.totals)return null
  // A shift planned on a ride that has since left the game is planned again.
  if(c.plan&&!c.plan.rotations?.every(r=>posts[r.post]))c.plan=null
  return c
 }catch{return null}
}
