// The shared engine on its own: a made-up one-unit ride with no Dominator code
// loaded, to prove the park day, queue, weather hold and career need nothing
// from rides/dominator.
import assert from 'node:assert/strict'
import {addRide,rides,posts,path,newCareer,planShift,fileShift,titleOf} from './engine/career.js'
import {startPark,updatePark,planStorm,clock} from './engine/park.js'
import {Line,route} from './engine/line.js'
import {noteConduct,conductPoints} from './engine/conduct.js'
import {heightLook} from './engine/guests.js'

let seed=11
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

addRide({id:'test',name:'Test Drop',park:'Test Park',crew:'the test drop',units:['Test Drop'],
 posts:{'td.att':{tower:0,role:'attendant',name:'Attendant · Test Drop',short:'Att'},'td.op':{tower:0,role:'operator',name:'Operator · Test Drop',short:'Op'}},
 path:['td.att','td.op'],targetInterval:90})
assert.equal(rides.length,1)
assert.deepEqual(path,['td.att','td.op'])
assert.equal(posts['td.op'].ride,'test')
assert.throws(()=>addRide({id:'dup',posts:{'td.op':{}},path:[]}),/Duplicate/)

// A minimal ride state: everything engine/park.js documents, nothing more.
function rideState(){
 const s={time:0,role:'operator',closed:false,tech:false,run:true,history:[],radio:[],feed:[],events:[],
  line:new Line(route([[0,0],[0,20],[10,20]]),{fastSide:1}),event(n){this.events.push(n)},conduct:[]}
 return s
}
const s=rideState()
const steps=[]
startPark([s],12,1,'storm',{closeHour:13,storm:planStorm(60),fastShare:.2},{open:x=>{x.opened=true},step:x=>steps.push(x.time)})
assert(s.opened&&s.parkDay&&s.storm&&s.line.fastShare===.2)
let held=false,lifted=false
for(let t=0;t<4800;t++){
 s.time=t;updatePark(s,{},{step:x=>steps.push(x.time)})
 s.line.update(1,null,8)
 if(s.weatherHold)held=true
 if(held&&!s.weatherHold)lifted=true
}
assert(held&&lifted,'storm hold called and lifted')
assert(s.radio.some(r=>r.from==='Park Ops'),'Park Ops called the hold')
assert(s.events.includes('thunder'))
assert(s.closing,'closing time reached')
assert.equal(clock(s),'13:19')
assert(steps.length>4000,'the ride hook ran every update')
assert(s.line.people.length+s.line.overflow.length>0,'guests arrived')

// Career on the made-up ride.
const c=newCareer('Tester',2027,5)
const p=planShift(c)
assert.equal(p.rotations[0].post,'td.att')
assert(!p.neighborDown,'a one-unit ride has no neighbour to close')
noteConduct(s,'prematureClear')
assert.equal(conductPoints(s),3)
const r={post:'td.att',minutes:30,riders:40,cycles:6,departed:0,fast:0,pace:90,safety:100,procedure:100,service:100,efficiency:100,overall:95,points:0,events:[],abandoned:false}
fileShift(c,p,[r]);fileShift(c,planShift(c),[r])
assert(c.certs['td.att'],'certified on the made-up ride')
assert.equal(titleOf(c),'Ride Attendant')
assert.match(heightLook(52,54),/54 in bar/)
// A colour that is not a number never leaves a material (engine/finite.js):
// the glow turns one such pixel into a black box over half the screen.
{
 await import('./engine/finite.js')
 const T=await import('three'),{readFileSync:read,readdirSync:list}=await import('node:fs')
 assert.match(T.ShaderChunk.opaque_fragment,/outgoingLight=diffuseColor/)
 for(const d of ['engine','rides/hydra','rides/iron-menace','rides/possessed','rides/dominator'])for(const f of list(d).filter(f=>f.endsWith('.js')))
  for(const l of read(d+'/'+f,'utf8').split('\n'))if(l.includes('gl_FragColor=vec4(outgoingLight'))assert.match(l,/sound\('outgoingLight'/,d+'/'+f+' writes a colour unchecked')
}
console.log('Engine passed on a one-unit ride with no Dominator modules.')
// Hints that need the desk, read by an operator who stands somewhere else.
{
 const {needsDesk}=await import('./engine/away.js')
 for(const h of ['TRANSFER to OFF (R).','E-STOP RESET (T), then ACKNOWLEDGE (N).','Hold CHASSIS DOWN (C) until','Pull E-STOP out again (Esc).'])assert(needsDesk(h),h)
 for(const h of ['Hold TRAIN FORWARD (C), or TRACK TO RIDE (Q) to go back empty.','hold JOG LIFT (C)','Go back to the desk and turn TRANSFER to OFF (R).','Next: hasp on (F).','phone (Y).'])assert(!needsDesk(h),h)
}
