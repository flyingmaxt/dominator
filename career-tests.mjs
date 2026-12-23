// Career rules: calendar, training sign-off, discipline, pay and scoring.
const dir=new URL('./',import.meta.url).href
await import(dir+'rides/dominator/ride.js')
const C=await import(dir+'engine/career.js')
const {Shift}=await import(dir+'rides/dominator/shift.js')
const {noteConduct}=await import(dir+'engine/conduct.js')
const assert=(ok,msg)=>{if(!ok){console.error('FAIL',msg);process.exit(1)}}
const D=(y,m,d)=>new Date(Date.UTC(y,m-1,d,12))

assert(!C.operating(D(2027,5,5))&&C.operating(D(2027,5,8)),'May: weekends only')
assert(C.operating(D(2027,5,31)),'Memorial Day open')
assert(C.operating(D(2027,7,14)),'July: daily')
assert(C.operating(D(2027,10,2))&&!C.operating(D(2027,10,6)),'October: Friday to Sunday')
assert(!C.operating(D(2027,11,6)),'closed in November')
assert(C.crowdFor(D(2027,7,4))>C.crowdFor(D(2027,6,9)),'holiday crowd beats a June weekday')

const perfect=(post,extra={})=>({post,minutes:30,riders:100,cycles:10,departed:0,fast:4,pace:160,safety:100,procedure:100,service:100,efficiency:100,overall:95,points:0,events:[],abandoned:false,...extra})
// Shift dates move forward through operating days, rolling into next season.
{
 const c=C.newCareer('Test',2027,42)
 let last=''
 for(let i=0;i<120;i++){
  const p=C.planShift(c)
  assert(p.date>last,'shift dates increase ('+p.date+' after '+last+')')
  assert(C.operating(new Date(p.date+'T12:00:00Z')),p.date+' is an operating day')
  assert(p.rotations.length===2&&p.start>=p.open-1&&p.start<p.close,'two rotations inside park hours')
  last=p.date
  C.fileShift(c,p,p.rotations.map(r=>perfect(r.post)))
 }
 assert(c.season>2027,'season rolls over after October')
 assert(C.path.every(p=>c.certs[p])&&c.lead,'a strong record reaches lead')
 console.log('Calendar and progression passed ·',c.totals.shifts,'shifts to',C.titleOf(c),'· earned $'+c.totals.earned)
}
// Sign-off takes two separate passing shifts, not two rotations of one.
{
 const c=C.newCareer('Trainee',2027,7)
 const p=C.planShift(c)
 assert(p.rotations.every(r=>r.post==='att0'&&r.training),'first shift trains on Space Shot attendant')
 C.fileShift(c,p,[perfect('att0'),perfect('att0')])
 assert(!c.certs.att0,'one shift is not enough to certify')
 C.fileShift(c,C.planShift(c),[perfect('att0'),perfect('att0')])
 assert(c.certs.att0,'second passing shift certifies')
 assert(C.titleOf(c)==='Ride Attendant','title follows certification')
 assert(C.nextTraining(c)==='att1','next training is Turbo Drop attendant')
 console.log('Training sign-off passed.')
}
// Discipline: a serious event, retraining, decay and termination.
{
 const c=C.newCareer('Risky',2027,9)
 c.certs={att0:'x',att1:'x',op0:'x'}
 let p=C.planShift(c)
 C.fileShift(c,p,[perfect('op0',{points:10,safety:10,overall:40,events:['Dispatched against a STOP signal']}),perfect('att0')])
 assert(c.points===12&&C.standing(c)==='Written warning','STOP ignored is a written warning')
 assert(!c.certs.op0,'serious event suspends the position')
 p=C.planShift(c);C.fileShift(c,p,[perfect(p.rotations[0].post),perfect(p.rotations[1].post)])
 assert(c.points===9,'a clean shift retires three points')
 p=C.planShift(c);C.fileShift(c,p,[perfect('att0',{points:8,overall:50,safety:28,events:['Admitted a guest under the 48 in minimum']})])
 p=C.planShift(c);C.fileShift(c,p,[perfect('att0',{points:8,overall:50,safety:28,events:['Admitted a guest under the 48 in minimum']})])
 assert(c.status==='terminated'&&!C.planShift(c),'repeated serious events end employment')
 console.log('Discipline passed ·',c.discipline.map(d=>d.level).join(' → '))
}
// Scoring a real rotation from the simulator.
{
 const s=new Shift(false,()=>{},'staff');s.faultRate=0;s.issueRate=0
 const before=C.snapshot(s)
 for(let t=0;t<1800;t+=.25)s.tick(.25)
 const r=C.scoreRotation(s,before,'op0',{busySeconds:0})
 assert(r.cycles>0&&r.safety===100&&r.overall>=75,'a normal half hour passes ('+r.overall+')')
 const idle=C.scoreRotation(s,C.snapshot(s),'att0',{busySeconds:1800})
 assert(idle.efficiency===0&&idle.overall<=60,'standing idle with a full queue fails ('+idle.overall+')')
 console.log('Rotation scoring passed ·',r.cycles,'cycles, overall',r.overall)
}
// Dispatching during a weather hold is written up for the player operator.
{
 const s=new Shift(false,()=>{},'operator')
 s.weatherHold={since:0}
 s.mode('flight')
 assert(s.conduct?.[0]?.code==='weatherDispatch','weather hold dispatch is a write-up')
 const a=new Shift(false,()=>{},'staff');a.weatherHold={since:0};a.mode('flight')
 assert(!a.conduct,'the simulated booth is not written up')
 assert(noteConduct(a,'abandoned','', 'operator')===null,'conduct filters by post')
 console.log('Weather hold write-up passed.')
}
// A career saved while Demon Drop was still in the game: its certificates and
// past shifts stay on the record, and a shift planned there is planned again.
{
 await import('./rides/index.js')
 const C=await import('./engine/career.js')
 const old=C.newCareer('Old hand');C.planShift(old)
 old.certs['dd.att']=old.certs['dd.op']='2026-06-01'
 old.plan.rotations=[{post:'dd.op',minutes:30},{post:'dd.att',minutes:30}]
 old.shifts=[{date:'2026-06-01',kind:'mid',results:[],changes:[],overall:90,safety:100,points:0}]
 const c=C.restoreCareer(JSON.stringify(old))
 assert(c&&c.plan===null&&c.shifts.length===1&&c.certs['dd.op'])
 const p=C.planShift(c);assert(p.rotations.every(r=>C.posts[r.post]&&C.rideOf(r.post).page))
 assert(C.titleOf(c))
 const kept=C.newCareer('Now');C.planShift(kept);assert(C.restoreCareer(JSON.stringify(kept)).plan,'a good plan is kept')
 console.log('Careers with a retired ride load.')
}
