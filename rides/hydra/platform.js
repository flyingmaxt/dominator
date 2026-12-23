// Hydra's platform: the row lanes behind the loading gates, boarding, the
// cubbies on the exit side, unloading, the attendants' checks and the
// simulated crew. DOM-free; installed on the simulator by sim.js.
//
// From the player's front-row video: eight silver gates on the load side, one
// to a row, with a pipe rail along them; eight cubbies on the exit side, one
// to a row, black frames with a steel door and four shelves; guests walk out
// behind them toward the booth. How deep the lanes are, the walking routes
// and every timing are game estimates.
//
// The player: the rear load attendant has a green mushroom ENABLE, the GATES
// switch and an E-stop, the rear unload attendant a guarded green 800T; a
// third ENABLE like that one, at the front of the load side, is optional.
// The gates are held shut by magnets. In the player's photograph the two
// rear attendants stand at the silver rail behind the train, one hand on
// their box, the other arm out with a thumb up to the booth.
import {feed,record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {guestIssues,verify,proven,click} from './guests.js'
import {CARS,SEATS,seatZ,rowX,P,ground,carBox,girth,beforeRow} from './track.js'
import {stairs,onStairs} from './stairs.js'

// Layout in meters, x along the track toward the front gate, z across (load
// side negative). Measured in the video with its lens fitted to the station's
// roof, whose corners are in the laser scan: the platform's ends and edges,
// the front gate, the loading gates, the cubbies, the booth's rear wall and
// the rails at the back. Good to about 10 cm near the train, 30 cm at the
// walls. The lanes, the booth's depth, its door and the way out are estimates.
const cubby=r=>rowX(r)-.43
const gap=r=>cubby(Math.max(1,r))+.915      // between two cubbies, the way out for a row
export const station={
 front:8.65,rear:-8.6,P,
 nose:12.9,                             // the platform runs on to here in front of the load side
 // The front gate's posts, load and exit side: silver leaves that swing away
 // from the train.
 gateX:7.65,posts:[-2.1,2.27],bars:[-8.0,7.4],
 aisle:r=>rowX(r)+beforeRow(r),
 gate:r=>rowX(r),gateW:.72,
 edge:1.455,                            // the platform's edges along the train
 strip:[-1.82,1.82],band:[[-2.74,-1.82],[1.82,2.74]],   // the steel along them, and the yellow behind it
 // The current that opens the harnesses comes through contacts beside each
 // car (as the player explained on Iron Menace); where they sit is assumed.
 contact:r=>rowX(r)-.22,contactZ:1.3,
 gateZ:-3.42,cornerZ:-5.35,walkZ:-6,    // load side: gates, end of the lanes, walkway behind
 waitZ:-3.72,
 // The last of the queue: two lanes under the lower roof, from the stairs
 // at the back of the load side forward along the outer one and back along
 // the inner.
 lanes:[-6.93,-7.88],laneX:[-6.5,8.6],
 // Exit side: one cubby to a row, front row first.
 binSpots:Array.from({length:CARS},(_,r)=>({x:cubby(r),z:4.05})),
 cubbies:Array.from({length:CARS},(_,r)=>({x0:cubby(r)-.495,x1:cubby(r)+.495,z:4.5,d:.62})),
 exitZ:3.5,exitWalk:6.1,exitSide:7.35,gap,
 stairs:{load:{top:[-2.4,-12.9],way:[],foot:[-6.8,-12.9]},exit:{top:[4.45,8.65],way:[],foot:[-.2,8.65],out:[[-2.4,9.5],[-14,10.8]]}},
 // All clear is a thumb up on an arm stretched out toward the booth.
 thumbsOut:true,
 // Two attendants at the rear, each with their whole side; with the optional
 // third the load side is split between the front four rows and the rear four.
 crew:[{panel:'backLoad',rows:[4,5,6,7]},{panel:'backUnload',rows:[0,1,2,3,4,5,6,7]},{panel:'frontLoad',rows:[0,1,2,3]}],
 crewOfTwo:[{panel:'backLoad',rows:[0,1,2,3,4,5,6,7]},{panel:'backUnload',rows:[0,1,2,3,4,5,6,7]}],
 // The booth, 1.8 m along the platform and 2.6 m deep: its walls, window and
 // roof measured in four frames of the player's front-row video solved
 // together, its front wall in line with the platform's end, its door in the
 // side away from the track, next to the rear wall (the player's photograph
 // shows it standing open there). How it is laid out inside is an estimate:
 // the panel along the track side, so the operator has the train in front,
 // the whole platform through the rear window on the left and the front gate
 // on the right, and a counter with the camera monitor along the front wall.
 booth:{x0:6.85,x1:8.65,z0:3.15,z1:5.7,door:{x0:7.03,x1:7.86}},
 // The panel fills the space between the rear wall and the counter (the
 // player); its middle, where the operator stands at it, and the chair.
 console:{x:7.508,z:4.24,back:3.55},
 desks:{console:{x0:6.96,x1:8.1,z0:3.25,z1:3.9},counter:{x0:8.12,x1:8.55,z0:3.29,z1:5.02},chair:{x0:7.7,x1:8.12,z0:4.42,z1:4.86}},
 // The boxes: small grey consoles with a sloped lid on the silver rail behind
 // the train, the lid falling away from the track toward the attendant (the
 // player's photograph); the front load one on the
 // rail beside the front gate (assumed). at: the middle of the box, y: its
 // foot over the platform, out: which way across the track its lid falls;
 // spot: where its attendant stands, face: which way, looking to the booth.
 panels:{
  backLoad:{side:0,name:'REAR LOAD',at:{x:-8.15,z:-2.72},y:1.07,out:-1,spot:{x:-7.8,z:-3.12},face:.53,watch:1.05,hand:'R',mushroom:true,estop:true,airGates:true},
  backUnload:{side:1,name:'REAR UNLOAD',at:{x:-8.2,z:3.02},y:1.07,out:1,spot:{x:-7.8,z:3.45},face:2.72,watch:2.05,hand:'L'},
  frontLoad:{side:0,name:'FRONT LOAD',at:{x:8.05,z:-3.05},y:1.09,out:1,spot:{x:7.62,z:-2.72},face:.95,watch:-.9,hand:'L'}
 },
}
export const panelIds=Object.keys(station.panels)
// The head of the queue, where guests leave it for a lane.
export const entry=[station.laneX[0],station.lanes[0]]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const openTime=1.7                      // belt off an empty seat and its harness up
const clearZ=1.75                       // past this a guest is clear of the train
// Seats checked from each side: 1 and 2 from the load side, 3 and 4 from the exit.
export const sideSeats=[[0,1],[2,3]]
// Every seat an attendant checks on this train, as train seat numbers. c.own
// are the rows that are always theirs; c.rows has the shared one too once
// they have taken it.
const sideOf=k=>sideSeats[0].includes(k%SEATS)?0:1
export const crewSeats=c=>c.rows.flatMap(r=>sideSeats[c.side].map(i=>r*SEATS+i))
// People are not clockwork: 0–1, the same for the same moment and seat.
const sway=(t,k)=>{const v=Math.sin(t*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
export const seatName=k=>'Row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1)

export function installPlatform(s){
 Object.assign(s,{
  lanes:Array.from({length:CARS},()=>[]),gates:Array(CARS).fill(0),gateCmd:Array(CARS).fill(false),
  panels:Object.fromEntries(panelIds.map(k=>[k,{estop:false,enable:false,made:false,...station.panels[k].airGates?{airGates:false}:{}}])),
  exitGate:0,exitWait:0,                 // the gate at the exit stairs, how long guests have stood at it held
  walkers:[],binItems:[],lostFound:[],
  crews:(s.attendants===2?station.crewOfTwo:station.crew).map(({panel,rows:own,shared=null})=>{const {side,spot,post=spot,watch}=station.panels[panel];return {panel,own,shared,rows:[...own],side,x:post.x,z:post.z,heading:watch,path:[],action:null,task:null,holding:null,signal:null,checked:new Set(),player:false,t:0}}),
  op:{x:station.console.x,z:station.console.z,y:P,heading:Math.PI,stride:0},
  playerCrew:-1,ai:{wait:0}
 })
}
// Off the platform: across to the cubbies, out between two of them and
// forward behind them to the stairs under the roof's edge.
export function exitRoute(x){
 const e=station.stairs.exit,r=[...Array(CARS).keys()].sort((a,b)=>Math.abs(gap(a)-x)-Math.abs(gap(b)-x))[0],g=gap(r)
 return [[g,station.exitZ],[g,station.exitWalk-.25],[Math.max(g,e.top[0]-.4)===g?g-.3:g+.4,station.exitWalk],...(g<3.8?[[4.75,station.exitWalk+.1]]:[]),[4.95,7.4],e.top,e.foot,...e.out]
}
// From a row's aisle to its cubby.
export const toCubby=r=>[[station.aisle(r),2.9],[station.binSpots[r].x,station.binSpots[r].z]]
// Height of the floor under a walker: the deck, the stairs, or the ground.
const decks=[[station.rear-.13,station.front+.1,-10.4,station.exitSide],[station.front,station.nose,-10.1,-3],[station.booth.x0-.1,station.booth.x1,station.booth.z0,station.booth.z1],[-3.05,2.05,-14.1,-10.2],[4.25,5.5,station.exitSide-.1,9.35]]
export const onDeck=(x,z)=>decks.some(d=>x>d[0]&&x<d[1]&&z>d[2]&&z<d[3])
export function levelAt(x,z){return onDeck(x,z)?P:onStairs(stairs.load,x,z)??onStairs(stairs.exit,x,z)??ground(x,z)}
// Routes are lists of {x,z}. A person walks them at pace.
function go(p,points){p.path=points.map(([x,z])=>({x,z}))}
export function stepWalk(p,dt,pace=1.15){
 let left=pace*dt
 while(left>0&&p.path?.length){
  const q=p.path[0],d=dist(p,q)
  if(d<1e-3){p.path.shift();continue}
  p.heading=Math.atan2(q.x-p.x,q.z-p.z)
  if(left<d){p.x+=(q.x-p.x)*left/d;p.z+=(q.z-p.z)*left/d;break}
  p.x=q.x;p.z=q.z;left-=d;p.path.shift()
 }
 return !p.path?.length
}
export const platformMethods={
 // ---- Guests.
 platformStep(dt){
  this.line?.update(dt,null,SEATS)
  this.fillLanes()
  this.gateStep(dt);this.exitGateStep(dt)
  this.guestStep(dt)
  this.seatStep(dt)
  this.fenceStep(dt)
  this.fidgets(this.stationTrain,dt)
  this.crewStep(dt)
  if(this.role!=='operator'){this.operatorAI(dt);this.aiRelease()}
 },
 fillLanes(){
  if(!this.line||this.closed)return
  const lane=this.lanes.map((l,r)=>[l.length+this.walkers.filter(w=>w.lane===r&&w.state==='toLane').length,r]).sort((a,b)=>a[0]-b[0])[0]
  const space=SEATS-lane[0]
  if(space<1)return
  const line=this.line
  // With the standby line empty, Fast Lane guests at the merge walk straight in.
  const fastOnly=!line.people.length&&!line.overflow.length&&line.fast.length&&line.fast[0].d<=line.fastSlot(0)+.01
  const n=fastOnly?Math.min(space,line.fast.filter((p,i)=>p.d<=line.fastSlot(i)+.01).length):Math.min(space,Math.max(1,line.staged))
  if(!fastOnly&&!line.ready(n))return
  if(fastOnly)line.fastServed+=n
  for(const p of fastOnly?line.fast.splice(0,n):line.take(n)){
   const r=lane[1],w={...p,x:entry[0],z:entry[1],heading:Math.PI/2,state:'toLane',lane:r,joinedAt:this.time}
   this.prepareGuest(w)
   w.noBelt=this.random()<.08;w.item=p.bag?(this.random()<.5?'phone':'bag'):this.random()<.05?'phone':null
   w.keepsItem=!!w.item&&this.random()<.3
   const a=station.gate(r)
   go(w,[[entry[0],station.walkZ],[a,station.walkZ],[a,station.cornerZ-.1]])
   this.walkers.push(w)
   this.stats.wait+=Math.max(0,this.line.clock-(p.joined??this.line.clock));this.stats.served++
  }
 },
 // Guests wait two abreast.
 laneSpot(r,i){return {x:station.gate(r)+(i%2?.21:-.21),z:station.waitZ-.15-(i>>1)*.6}},
 // The loading gates (the player: magnets hold them). The GATES switch lets go
 // of all eight at once, only with a train standing in the station and no
 // E-stop in; the guests push them open and they swing shut by themselves
 // behind the last one. The switch back, and the magnets hold again.
 gateStep(dt){
  const st=this.stationTrain,open=this.panels.backLoad.airGates&&!!st&&!st.v&&!this.estopIn&&this.desk.power
  if(open&&!this.gateCmd.some(Boolean))this.event('gatesOpen')
  if(!open&&this.gateCmd.some(Boolean))this.event('gatesHold')
  for(let r=0;r<CARS;r++){
   this.gateCmd[r]=open
   const through=this.walkers.some(w=>w.state==='board'&&w.lane===r&&w.z<station.gateZ+.75&&w.z>station.waitZ-1.6),push=open&&(through||this.lanes[r].length&&this.floor>.995&&!this.locked&&this.seatsFree(st,r)&&!this.lanes[r][0].path?.length&&st.seats.slice(r*SEATS,r*SEATS+SEATS).every(x=>!x.p||x.p.state!=='riding'))
   let to=push?1:0
   // A leaf that does not swing home by itself: the load attendant pushes it.
   const g=this.gremlins.gate
   if(g?.r===r&&!push&&(g.t!=null||this.gates[r]>.3)){
    g.t=(g.t??0)+dt;to=.16
    if(!g.told&&g.t>3){g.told=true;feed(this,'The row '+(r+1)+' gate has not swung shut. The attendant pushes it to its magnet.',{who:'Load'})}
    if(g.t>9){this.gremlins.gate=null;to=0}
   }
   this.gates[r]+=Math.max(-dt*1.1,Math.min(dt*2,to-this.gates[r]))
  }
 },
 // The gate at the head of the exit stairs swings out and falls shut by
 // itself. UNLOADING GATES on the desk holds it with a magnet, which lets go
 // with the control power or an E-stop. The crew can always get out.
 get exitHeld(){return this.desk.unload==='hold'&&this.desk.power&&!this.estopIn},
 exitGateStep(dt){
  if(this.role!=='operator'&&this.desk.unload==='hold')this.turn('unloadGates','release')
  const near=q=>q.z>6.55&&q.z<8.35&&q.x>4.1&&q.x<5.7&&Math.abs((q.y??P)-P)<.6
  const push=this.walkers.some(w=>near(w)&&w.path?.length&&(!this.exitHeld||w.state==='evac'||w.z>7.2))||[this.op,...this.crews].some(near)
  this.exitGate+=Math.max(-dt*.9,Math.min(dt*2.2,(push?1:0)-this.exitGate))
  const n=this.walkers.filter(w=>w.exitSpot).length;this.exitWait=n?this.exitWait+dt:0
  if(this.exitWait>12){this.exitWait=-40;feed(this,(n>1?n+' guests are':'A guest is')+' standing at the exit gate and cannot get out. The attendant points at it for the booth: UNLOADING GATES to RELEASE.',{who:'Exit'})}
 },
 // Whether a guest on the way out may take another step. Held, the gate
 // collects them side by side in front of it.
 exitWay(w){
  const q=w.path?.[0];if(!q)return true
  if(w.exitSpot){
   if(this.exitHeld){if(q===w.exitSpot)return true;w.heading=0;return false}
   if(q===w.exitSpot)w.path.shift();w.exitSpot=null;return true
  }
  if(q.z<7.28||q.z>9||w.z>7.15)return true
  if(!this.exitHeld)return w.z<6.75||this.exitGate>.55
  const taken=new Set(this.walkers.map(o=>o.exitSpot?.i));let i=0;while(taken.has(i))i++
  w.exitSpot={i,x:4.95+[0,1,-1,2,-2,3,-3,-4,-5][i%9]*.54,z:6.86-.5*Math.floor(i/9)};w.path.unshift(w.exitSpot);return true
 },
 // ---- The attendant panels.
 // The green mushroom flashes: every restraint verified, this one not held.
 enableWanted(id){return this.enablePermit&&this.enablePanels.includes(id)&&!this.panels[id].made},
 // Buttons pressed before the restraints were proven do not count: they must
 // be let go and pressed again.
 dropEnables(){for(const k of panelIds)this.panels[k].made=false},
 releaseEnable(c){if(!c.holding)return;const p=this.panels[c.holding];p.enable=p.made=false;c.holding=null},
 panel(id,button,value){
  const p=this.panels[id],info=station.panels[id];if(!p)return false
  if(button==='estop'){
   if(!info.estop)return false
   if(p.estop){p.estop=false;this.record('E-STOP PULLED OUT · '+info.name+' PANEL');return true}
   p.estop=true;this.halt('E-STOP PRESSED · '+info.name+' PANEL',true);return true
  }
  if(!this.desk.power)return false
  // ENABLE is held, not latched: value true while it is down.
  if(button==='enable'){
   const down=value??true
   if(down===p.enable)return false
   p.enable=down;p.made=down&&this.enablePermit
   if(!down)return true
   if(p.made){this.record('ENABLE · '+info.name);this.event('enable')}
   return p.made
  }
  if(button==='airGates'&&info.airGates){
   const next=value??!p.airGates
   if(next===p.airGates)return false
   p.airGates=next;this.record('LOADING GATES '+(next?'RELEASED':'HELD'));this.event('gate')
   return true
  }
  return false
 },
 guestStep(dt){
  const st=this.stationTrain
  // Guests in the lanes shuffle to the front.
  this.lanes.forEach((l,r)=>l.forEach((w,i)=>{
   const q=this.laneSpot(r,i)
   if(!w.path?.length&&dist(w,q)>.05)go(w,[[q.x,q.z]])
   if(stepWalk(w,dt,.9))w.heading=0
  }))
  for(const w of [...this.walkers]){
   if(w.state==='evac')continue                     // walked out by the crew: evac.js
   if(!this.exitWay(w))continue
   const arrived=stepWalk(w,dt,this.guestPace(w))
   if(w.state==='toLane'&&arrived){w.state='lane';this.walkers.splice(this.walkers.indexOf(w),1);this.lanes[w.lane].push(w)}
   else if(w.state==='away'&&arrived)this.walkers.splice(this.walkers.indexOf(w),1)
   else if(w.state==='return'&&arrived){w.state='lane';this.walkers.splice(this.walkers.indexOf(w),1);this.lanes[w.lane].push(w)}
   else if(w.state==='board'&&arrived){
    if(w.toBin){w.toBin=false;this.binItems.push({id:w.id,item:w.item,row:w.lane,owner:w.id,train:st?.id});w.item=null;w.binned=true
     go(w,[...toCubby(w.lane).reverse().slice(1),[station.aisle(w.lane),seatZ(w.seat)]]);continue}
    const t=st;if(!t){continue}
    const x=t.seats[w.lane*SEATS+w.seat]
    if(x.p){continue}
    // Closed again meanwhile: they wait beside it until an attendant has
    // opened it.
    if(x.buckled||x.h>.25)continue
    x.p=w;w.state='seated';w.sitT=0;this.walkers.splice(this.walkers.indexOf(w),1)
   }else if(w.state==='leave'&&arrived){
    if(w.toBin){
     w.toBin=false
     const k=this.binItems.findIndex(b=>b.owner===w.id)
     if(k>=0)this.binItems.splice(k,1)
     go(w,exitRoute(w.x));continue
    }
    this.walkers.splice(this.walkers.indexOf(w),1)
   }
  }
  for(const p of this.walkers)p.heading??=0
  // Boarding: an open gate lets its lane walk to the row.
  if(st&&this.floor>.995&&!this.locked)this.lanes.forEach((l,r)=>{
   if(this.gates[r]<.9)return
   while(l.length){
    const used=new Set([...this.walkers.filter(w=>w.state==='board'&&w.lane===r).map(w=>w.seat)])
    for(let i=0;i<SEATS;i++){const x=st.seats[r*SEATS+i];if(x.p||x.out||x.dirty||x.buckled||x.h>.25)used.add(i)}
    // Fill from the far side.
    const w=l[0];let seat=-1
    for(let i=SEATS-1;i>=0;i--)if(!used.has(i)){seat=i;break}
    if(seat<0)break
    this.boardAt=this.time
    l.shift();w.state='board';w.seat=seat;w.lane=r;(st.opened??=Array(CARS).fill(false))[r]=true
    const a=station.aisle(r)
    w.toBin=!!w.item&&!w.keepsItem
    go(w,[[station.gate(r),station.gateZ+.2],[a,-1.75],...(w.toBin?toCubby(r):[[a,seatZ(seat)]])])
    this.walkers.push(w)
   }
  })
 },
 boardingNow(){return this.walkers.some(w=>w.state==='board')},
 seatStep(dt){
  for(const t of this.trains){
   for(let k=0;k<t.seats.length;k++){
    const x=t.seats[k],p=x.p,stop=this.stopOf(x)
    let target=x.h
    if((t.phase==='station'||this.evac?.train===t.id)&&!x.lock){
     // Open, a harness rises, but goes nowhere while the belt is fastened to it,
     // empty seat or not; whoever is staying holds theirs down.
     if(!p)target=x.buckled?x.h:0
     else if(p.state==='seated'&&!p.off){p.sitT+=dt;if(p.sitT>1.4)target=Math.max(x.h,stop-p.slack);else target=0}
     else if(!x.buckled)target=0
    }
    // Locked, the ratchet still lets a harness down: whoever sits down in a
    // locked seat pulls theirs to the chest.
    else if(t.phase==='station'&&p?.state==='seated'&&!p.off&&!x.leak){p.sitT+=dt;if(p.sitT>1.4)target=Math.max(x.h,stop-p.slack)}
    // Pushed down by an attendant, or a rider still pulling: the lock only
    // lets it come down.
    if(x.push>0){x.push-=dt;target=Math.max(target,stop)}
    if(x.lock)target=Math.max(target,x.h)
    const was=x.h;x.h+=Math.max(-dt/1.1,Math.min(dt/.7,target-x.h))
    if(x.lock&&t.phase==='station'&&Math.floor(x.h/click)>Math.floor(was/click))this.event('click')
    if(x.leak&&t.phase==='station')this.creep(x,dt)
    if(p&&p.state==='seated'&&!p.off&&!x.buckled&&!p.noBelt&&!x.checked&&!(p.issue?.kind==='unbuckle'&&p.issue.done)&&p.sitT>2.6+p.id%3)x.buckled=true
    // The belt itself takes a moment either way.
    x.belt+=Math.max(-dt/.7,Math.min(dt/.8,(x.buckled?1:0)-x.belt))
    // past: the harness is down past minimum verify, locked or not. sensed:
    // and proven locked there.
    x.past=x.h>=verify-1e-6
    // cycled: seen open in the station since the train was released there.
    if(t.phase==='station'&&!t.v&&!x.lock&&!x.past)x.cycled=true
    if(x.lock&&x.past){const f=this.fault('prox');x.sensed=!(f&&f.seat===k&&t.phase==='station')}
    else x.sensed=false
   }
  }
  // Unloading: once unlocked, riders open their belts, push the harness up and
  // leave toward the exit side, each in their own time. A guest who is
  // getting off goes the same way once their seat is opened.
  const st=this.stationTrain
  if(st&&this.floor>.995){this.forgetful(st);st.seats.forEach((x,k)=>{
   const p=x.p
   if(!p||x.lock||!(p.state==='riding'||p.off))return
   if(p.aidUntil>this.time)return
   p.unbeltAt??=this.time+.35+this.random()*1.5
   if(x.buckled){
    if(this.time<p.unbeltAt)return
    // A buckle that has jammed: an attendant opens it.
    const i=p.issue
    if(i?.kind==='jam'&&!i.done){if(!i.seen){i.seen=true;feed(this,seatName(k)+' · the belt buckle has jammed. The attendant opens it.',{who:sideOf(k)?'Exit':'Load'})}return}
    x.buckled=false;return
   }
   // Not past somebody still kneeling at the plug in the end of the car.
   if(x.h>.2||this.rescue?.plug&&this.rescue.r===Math.floor(k/SEATS))return
   p.standAt??=this.time+.15+this.random()*1.1
   if(this.time<p.standAt)return
   p.standAt=p.unbeltAt=null
   const off=p.off
   x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
   const r=Math.floor(k/SEATS),a=station.aisle(r)
   p.state='leave';p.x=rowX(r)+.55;p.z=seatZ(k%SEATS);p.heading=0;if(p.rode&&(p.id*7919%100)<9)p.shaky=5
   // A seat that is no good stays empty until it has been looked at.
   if(off&&guestIssues[p.issue?.kind]?.seat){x.out=true;x.outUntil=this.time+(x.leak?1e9:360);x.latch=null}
   if(off){this.riderStats.removed++;feed(this,seatName(k)+' · guest '+(guestIssues[p.issue?.kind]?.say||'gets off')+' and is walked to the exit.',{who:sideOf(k)?'Exit':'Load'})}
   const bin=this.binItems.find(b=>b.owner===p.id)
   p.toBin=!!bin
   go(p,bin?[[a,p.z],...toCubby(r)]:[[a,p.z],...exitRoute(a)])
   this.walkers.push(p)
  })}
 },
 // From seat k over to the cubbies; guestStep brings them back.
 backToBin(p,k){const r=Math.floor(k/SEATS),a=station.aisle(r);p.x=rowX(r)+.55;p.z=seatZ(k%SEATS);p.heading=0;p.lane=r;p.seat=k%SEATS;go(p,[[a,p.z],...toCubby(r)])},
 // How fast a guest walks: everybody at their own pace, a few of them wobbly
 // for the first steps off the ride, nobody through the one ahead of them.
 guestPace(w){
  let v=w.assistance?.8:1.15*Math.max(.84,Math.min(1.13,(w.pace??1.56)/1.56))
  if(w.shaky>0&&w.state==='leave'){v*=.62;w.shaky-=1/20}
  const q=w.path?.[0];if(!q)return v
  const dx=q.x-w.x,dz=q.z-w.z,n=Math.hypot(dx,dz);if(n<.05)return v
  for(const o of this.walkers){
   if(o===w||o.state!==w.state||!o.path?.length)continue
   const ax=o.x-w.x,az=o.z-w.z,d=Math.hypot(ax,az);if(d>.75||d<.01||(ax*dx+az*dz)<.72*d*n)continue
   const p=o.path[0],bx=p.x-o.x,bz=p.z-o.z,m=Math.hypot(bx,bz);if(m<.05||(bx*dx+bz*dz)<.3*m*n)continue     // coming the other way
   v=Math.min(v,Math.max(.35,1.6*(d-.32)))
  }
  // Slower for an attendant who is walking just ahead, who then steps aside.
  for(const c of this.crews){const ax=c.x-w.x,az=c.z-w.z,d=Math.hypot(ax,az);if(c.path.length&&!(c.held>.5)&&d<.6&&d>.01&&(ax*dx+az*dz)>.5*d*n)v=Math.min(v,.4)}
  return v
 },
 // Back out of a lane, or over the gate and back again.
 goAway(w,r){const a=station.gate(r),l=station.stairs.load;go(w,[[a,station.cornerZ-.1],[a,station.walkZ],[entry[0],station.walkZ],l.top,...l.way,l.foot])},
 climb(w,r){
  const a=station.gate(r);w.state='over';this.over={w,r,t:0}
  go(w,[[a,station.gateZ+.35],[a,-1.55]]);this.walkers.push(w)
  feed(this,'A guest has climbed over the row '+(r+1)+' gate after a dropped hat, with a train moving. STOP.',{who:'Load'})
  this.event('deny')
 },
 returnGuest(w,r){const a=station.gate(r);w.state='return';go(w,[[a,station.gateZ+.35],[a,station.waitZ-.2]])},
 sideOf,
 afterDispatch(t){
  for(const x of t.seats)if(x.p){x.p.state='riding'}
  if(!t.seats.some(x=>x.p)&&this.testCycles>0)this.testCycles--
  if(this.busySince!=null)this.stats.busyIntervals.push(this.time-this.busySince)
  this.busySince=this.line&&(this.line.people.length>=CARS*SEATS)?this.time:null
  this.lastDispatch=this.time
 },
 arrivedPlatform(t){this.signalsReset();for(const x of t.seats)x.checked=false;this.rideAftermath(t)},
 signalsReset(){this.dropEnables();for(const c of this.crews){c.signal=null;c.checked.clear();c.early=false;c.offAt=null;c.rows=[...c.own]}},
 // ---- The row both attendants on a side share: whose it is on this train,
 // and taking it.
 sharedBy(c){return c.shared==null?null:this.crews.find(o=>o.side===c.side&&o.rows.includes(c.shared))??null},
 takeShared(c){if(c.shared==null||this.sharedBy(c))return false;c.rows=[...c.own,c.shared];return true},
 // Empty seats still closed from the last ride, now that they are released.
 // Nobody rides on a restraint that has not been cycled, so an attendant takes
 // the belt off and brings the harness up (the player); at the check it is pushed
 // down and belted again.
 get shutSeats(){const t=this.stationTrain;return t&&!t.v&&this.floor>.995?t.seats.flatMap((x,k)=>!x.p&&x.buckled&&!x.lock&&!x.stuck&&(!x.cycled||!this.locked)?[k]:[]):[]},
 // The one an attendant opens next: the nearest of theirs that nobody else is
 // on their way to and no guest is still climbing out beside.
 nextShut(c){
  const taken=new Set(this.crews.flatMap(o=>o===c?[]:[o.opening,o.action?.kind==='open'?o.action.k:null])),mine=new Set(this.seatsFor(c)),far=k=>dist(c,this.seatSpot(k,c.side))
  return this.shutSeats.filter(k=>mine.has(k)&&!taken.has(k)&&!this.comingOut(Math.floor(k/SEATS))).sort((a,b)=>far(a)-far(b))[0]??null
 },
 // Every seat that is an attendant's to look after right now: the shared row
 // until the other one on that side has it.
 seatsFor(c){const by=this.sharedBy(c),rows=c.shared==null||by&&by!==c?c.rows:[...c.own,c.shared].sort();return rows.flatMap(r=>sideSeats[c.side].map(i=>r*SEATS+i))},
 // What the operator cannot see on the PLC but answers for.
 dispatchChecks(t){
  const open=t.seats.some(x=>!x.buckled||x.p?.item&&x.p.keepsItem)
  const clear=this.crews.every(c=>c.signal==='clear')
  if(this.crews.some(c=>c.signal==='stop'||c.signal==='open'||c.signal==='fist'))noteConduct(this,'stopIgnored','','operator')
  else if(!clear)noteConduct(this,'noAllClear','','operator')
  if(this.playerCrew>=0){
   const mine=crewSeats(this.crews[this.playerCrew]).map(k=>t.seats[k])
   if(mine.some(x=>!x.buckled||x.p?.item&&x.p.keepsItem))noteConduct(this,'missedLoose','','attendant')
  }else if(open)noteConduct(this,'missedLoose','','operator')
  if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','operator')
  for(const x of t.seats)if(x.p&&x.p.item&&x.p.keepsItem){this.lostItems++;this.riderStats.items++;x.p.keepsItem=false;x.p.item=null}
 },
 // ---- Crew.
 seatSpot(k,side){
  const r=Math.floor(k/SEATS),i=k%SEATS
  return {x:rowX(r)+beforeRow(r),z:seatZ(i)+(side?.31:-.31)}
 },
 crewStep(dt){
  const st=this.stationTrain,clearing=this.clearing
  // The train is out of the station: thumbs down, ENABLEs done.
  if(this.wasClearing&&!clearing)this.signalsReset()
  this.wasClearing=clearing
  for(const c of this.crews){
   c.t+=dt
   // A held ENABLE comes up when the attendant leaves it, or, for the
   // simulated crew, once the train has cleared the station or the restraints are released.
   if(c.holding&&(c.path.length||c.action||dist(c,station.panels[c.holding].spot)>1.1||!c.player&&(!this.enablePermit&&!clearing||!this.panels[c.holding].made)))this.releaseEnable(c)
   if(c.path.length&&!this.letsBy(c,dt)){stepWalk(c,dt,1.45);if(!c.path.length&&c.face!=null)c.heading=c.face}
   if(c.path.length&&!c.player&&(c.y==null||c.y===P))this.makeRoom(c)
   if(c.action){
    const a=c.action,was=a.t
    a.t+=dt
    if(a.kind==='check'&&st)this.checkStep(c,a,was,st)
    if(a.kind==='open'&&st)this.openStep(a,st)
    if(a.t>=a.len){c.action=null;this.finishAction(c,a)}
   }
   if(c.player)continue
   if(this.rescueCrew(c))continue
   if((this.evac||c.y!=null&&c.y!==P)&&this.evacCrew(c))continue
   this.crewAI(c,st)
  }
 },
 // On their way, they stop for a guest crossing just ahead of them.
 letsBy(c,dt){
  const q=c.path[0],ux=q.x-c.x,uz=q.z-c.z,l=Math.hypot(ux,uz)||1
  // One coming straight at them goes first, however long it takes them.
  let near=false,meets=false
  if(!c.player)for(const w of this.walkers){
   const dx=w.x-c.x,dz=w.z-c.z,d=Math.hypot(dx,dz);if(d>=.75||(dx*ux+dz*uz)/l<=.25*d)continue
   const p=w.path?.[0],on=!!p&&-((p.x-w.x)*dx+(p.z-w.z)*dz)>.7*d*Math.hypot(p.x-w.x,p.z-w.z)
   if(on)meets=true;if(on||d>.3)near=true
  }
  c.held=near?(c.held??0)+dt:0
  return near&&c.held<(meets?9:4)
 },
 // The row somebody stands in front of, if any; whether a guest is on their
 // way out of it; and where to let them by, at the end of the
 // row's wing seat (beside the panel for the front row's exit side).
 rowAt(c){const r=[...Array(CARS).keys()].find(r=>Math.abs(c.x-station.aisle(r))<.4);return r!=null&&Math.abs(c.z)<clearZ?r:null},
 comingOut(r){
  const st=this.stationTrain
  return this.walkers.some(w=>w.state==='leave'&&Math.abs(w.z)<clearZ&&Math.abs(w.x-station.aisle(r))<.6)||!!st&&st.seats.some((x,k)=>Math.floor(k/SEATS)===r&&x.p&&!x.lock&&!(x.p.issue?.kind==='jam'&&x.p.issue.seen&&!x.p.issue.done)&&(x.p.off||x.p.state==='riding'&&!(x.p.aidUntil>this.time)))
 },
 aside(r,side){return {x:rowX(r)-.35,z:side?2.3:-2.3}},
 // The operator on foot by the booth's door, and no guest in the way.
 get operatorByDoor(){const o=this.op;return !!o&&Math.abs(o.y-P)<.5&&false},
 crewAI(c,st){
  if(c.action||c.path.length||c.holding)return
  // A guest is coming out of the row they stand in front of: out of the way.
  const row=this.rowAt(c)
  if(row!=null&&this.comingOut(row)&&c.signal!=='open'){const q=this.aside(row,c.side);this.walk(c,q.x,q.z,null);return}
  this.findTask(c,st)
  if(c.task){this.taskStep(c,st);return}
  const at0=station.panels[c.panel],home=at0.byDoor&&this.operatorByDoor?at0.byDoor:at0.post??at0.spot,gates=!!station.panels[c.panel].airGates
  const atPost=dist(c,home)<.3
  c.opening=null
  if(!st||st.v){if(!atPost)this.walk(c,home.x,home.z,station.panels[c.panel].watch);return}
  // Load side: once every rider is off and clear of the train, let go of
  // the gates from the rear load box; close them behind the last new rider.
  const sw=this.panels.backLoad.airGates
  if(gates&&this.floor>.995&&!this.locked){
   // Tried once before the ride opens.
   const trial=!this.opened&&!this.opening.gates
   const unloaded=st.seats.every(x=>(!x.p||x.p.state!=='riding')&&!x.dirty&&!x.stuck)&&!this.visit&&!this.walkers.some(w=>w.state==='leave'&&w.z<clearZ)
   // Nobody boards during the empty test cycles or while a train is being
   // evacuated.
   const toBoard=!this.evac&&!this.testing&&st.seats.every(x=>x.p||!x.buckled&&x.h<=.25)&&this.lanes.some((l,r)=>l.length&&this.seatsFree(st,r))
   if(!sw&&(toBoard||trial)&&unloaded)return this.reachPanel(c,'backLoad','airGates')
   // With a seat free they stay open a moment for whoever is walking up to a lane.
   const coming=!trial&&this.time-(this.boardAt??0)<6&&st.seats.some(x=>!x.p&&!x.out&&!x.dirty&&!x.buckled)&&this.walkers.some(w=>w.state==='toLane')
   if(sw&&!toBoard&&!coming&&!(trial&&(this.trialAt??=this.time)>this.time-2)&&!this.walkers.some(w=>w.state==='board'&&w.z<station.gateZ+.75))return this.reachPanel(c,'backLoad','airGates')
  }
  if(gates&&sw&&(this.locked||this.floor<.995))return this.reachPanel(c,'backLoad','airGates')
  // Released, and an empty seat of theirs is still closed: open it.
  c.opening=!this.shutdown&&!this.evac?this.nextShut(c):null
  if(c.opening!=null){this.reach(c,'open',c.opening);return}
  if(!this.locked){if(!atPost)this.walk(c,home.x,home.z,station.panels[c.panel].watch);return}
  // (Or an empty train whose harnesses have to be down for the front gate.)
  if(this.boardingNow()||!st.unlocked&&!this.gateNeeded)return
  // While a restraint is open again, wait for the lock.
  if(this.reopened)return
  // After the lock: push each harness and check the belt, then back to the
  // ENABLE: once it flashes, hold it with a thumb up to the booth.
  const todo=()=>crewSeats(c).find(k=>!c.checked.has(k)||st.seats[k].h<verify&&!(st.seats[k].leak?.seen>1)),next=todo()??(this.takeShared(c)?todo():null)
  if(next!=null){
   // Not everybody sets off at once after the lock.
   c.offAt??=this.time+(c.checked.size?0:2*sway(this.time,next))
   if(this.time>=c.offAt&&!this.comingOut(Math.floor(next/SEATS)))this.reach(c,'check',next)
   return
  }
  // Nothing goes while a train is being evacuated, the pack is plugged in or
  // maintenance looks at a wheel.
  if(this.evac||this.rescue||this.visit){if(!atPost)this.walk(c,home.x,home.z,at0.watch);return}
  // Closed for the day: nothing leaves any more.
  if(this.shutdown){if(!atPost)this.walk(c,home.x,home.z,at0.watch);return}
  const id=c.panel,at=station.panels[id].spot
  if(dist(c,at)>.12){this.walk(c,at.x,at.z,station.panels[id].face);return}
  if(!this.enableWanted(id)||this.gateCmd.some(Boolean))return
  this.reachPanel(c,id,'enable')
 },
 reachPanel(c,id,button){
  const P=station.panels[id]
  if(dist(c,P.spot)>.12){this.walk(c,P.spot.x,P.spot.z,P.face);return}
  c.heading=P.face
  c.action={kind:'panel',id,button,t:0,len:button==='estop'?.3:.6}
 },
 thumb(c,kind){c.signal=kind;c.signalAt=this.time;this.event('thumb')},
 // Press an ENABLE and keep it down.
 holdEnable(c,id){if(this.panels[id].enable)return false;c.holding=id;return this.panel(id,'enable',true)},
 seatsFree(t,r){let n=0;for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];if(!x.p&&!x.out&&!x.dirty&&!this.walkers.some(w=>w.state==='board'&&w.lane===r&&w.seat===i))n++}return n},
 // Walk to a seat, then act.
 reach(c,kind,k){
  const spot=this.seatSpot(k,c.side)
  if(dist(c,spot)>.12){this.walk(c,spot.x,spot.z,-Math.PI/2);return}
  c.heading=-Math.PI/2
  c.action={kind,k,t:0,len:kind==='open'?openTime*(.85+.3*sway(this.time,k)):this.checkTime(k,1)*(kind==='check'?.75+.6*sway(this.time,k):1)}
 },
 // Longer at an empty seat whose belt still has to be fastened.
 checkTime(k,len){const x=this.stationTrain?.seats[k];return x&&!x.p&&!x.buckled?1.75:len},
 // Opening an empty seat: the belt off, then both hands on the harness as it
 // comes up.
 openStep(a,st){
  const x=st.seats[a.k]
  if(a.t/a.len>=.36&&x.buckled&&!x.p&&!x.lock){x.buckled=false;this.event('belt')}
 },
 // A check: both hands pull the harness down, then one pulls on the belt. On an
 // empty seat the attendant fastens the belt first (the player).
 checkStep(c,a,was,st){
  const x=st.seats[a.k],hump=(u,b,e)=>u<b||u>e?0:Math.sin((u-b)/(e-b)*Math.PI),u=a.t/a.len
  x.pull=hump(u,.12,.5);x.tug=x.belt>.5?hump(u,.58,.95):0
  if(!x.p&&!x.buckled&&x.lock&&u>=.42&&x.h>.7){x.buckled=true;this.event('belt')}
  if(was<=0){a.from=x.h;x.push=x.h<.5?1.1:.55;this.event('tug')}
  if(was/a.len<.6&&u>=.6&&x.belt>.5)this.event('belt')
  if(u>=1)x.pull=x.tug=0
 },
 finishAction(c,a){
  const st=this.stationTrain
  if(a.kind==='panel'){
   // An ENABLE before every one of the attendant's seats is checked.
   if(c.player&&a.button==='enable'&&this.enableWanted(c.panel)&&!c.early){
    if(crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
   }
   // A belt opened again on the way back to the panel sends them back.
   if(a.button==='enable'){if(!c.player&&crewSeats(c).some(k=>!c.checked.has(k)))return;if(this.holdEnable(c,a.id)&&!c.player)this.thumb(c,'clear')}
   else this.panel(a.id,a.button)
   return
  }
  if(a.kind==='evac'){const i=this.crews.indexOf(c);return this.rescue?.by===i?this.packDid(a.job,i):this.evacDid(i,a.job,a.r)}
  if(this.finishTask(c,a))return
  if(a.kind==='open'){
   c.opening=null
   if(c.player&&st){const n=this.shutSeats.filter(k=>this.seatsFor(c).includes(k)).length;this.tell(seatName(a.k)+(st.seats[a.k].buckled?' · locked again before the belt was off.':' · belt off, harness up.'+(n?' '+n+' more to open.':'')))}
   return
  }
  if(a.kind==='check'&&st){
   this.creepSeen(c,a.k,a.from)
   const x=st.seats[a.k],p=x.p,off=this.settleSeat(c,a.k)
   if(off==='again'){if(!c.player)c.action={kind:'check',k:a.k,t:0,len:1.3};return}
   if(off){
    if(!c.player)c.task={kind:'off',k:a.k,id:p.id}
    return
   }
   // Still short of the verify switch, whoever is in it: another push.
   if((x.h<verify||!x.p&&!x.buckled)&&x.lock&&!x.leak&&!c.player&&(a.tries??0)<4){c.action={kind:'check',k:a.k,t:0,len:this.checkTime(a.k,1),tries:(a.tries??0)+1};return}
   // Opened again under their hands: that was no check.
   if(!x.lock)return
   // Down and locked, but never up since the train came in: the control
   // system does not count it.
   if(!x.cycled&&!this.shutdown){if(c.player)this.tell(seatName(a.k)+' · it was never opened after the last ride, so it does not verify. Signal the booth to open the row (O), take the belt off and bring the harness up.');return}
   if(!x.p&&!x.buckled){this.tell(seatName(a.k)+' · empty, and its belt is still open. Once more.');return}
   c.checked.add(a.k);x.checked=true;this.event('check')
   const more=c.player&&crewSeats(c).every(k=>c.checked.has(k))&&this.takeShared(c)?' You finished first: row '+(c.shared+1)+' is yours too.':''
   if(c.player&&this.notice?.at!==this.time)this.tell(seatName(a.k)+' · '+(p?this.vestText(x)+', belt fastened.':'empty, harness down and belt fastened.')+more)
  }
 },
 vestText(x){const d=x.h-verify;return d<-1e-6?'harness short of the verify click':d<.04?'harness just past the verify click':d<.14?'harness down, past the verify click':'harness snug, well past the verify click'},
 // ---- Player attendant.
 jammed(x){return !!x.p&&x.buckled&&!x.lock&&x.p.issue?.kind==='jam'&&!!x.p.issue.seen&&!x.p.issue.done},
 // k for a box: {id, button} with button 'estop', 'enable' or 'airGates'.
 // The E-stop is anyone's in reach; ENABLE only at the attendant's own box,
 // held until releaseEnable; the gates only from the rear load box.
 attendantAction(kind,k){
  const c=this.crews[this.playerCrew];if(!c||c.action)return false
  if(c.holding){if(kind==='panel'&&k.button==='enable')return true;this.releaseEnable(c)}
  if(kind==='panel'){
   const P=station.panels[k.id];if(!P||dist(c,P.spot)>1.1)return false
   if(k.button==='enable'&&k.id!==c.panel||k.button==='airGates'&&!P.airGates||k.button==='estop'&&!P.estop)return false
   if(k.button==='airGates'&&!this.panels[k.id].airGates&&this.trains.some(t=>t.phase==='advance'))noteConduct(this,'gateMoving','','attendant')
   c.action={kind,id:k.id,button:k.button,t:0,len:k.button==='estop'?.2:.5};return true
  }
  if(kind==='check'){
   const st=this.stationTrain;if(!st||!this.locked)return false
   const spot=this.seatSpot(k,c.side)
   if(dist(c,spot)>1.2)return false
   // Starting on the shared row takes it.
   if(Math.floor(k/SEATS)===c.shared&&sideOf(k)===c.side)this.takeShared(c)
   c.action={kind,k,t:0,len:this.checkTime(k,1.05)};return true
  }
  // An empty seat still closed from the last ride.
  if(kind==='open'){
   if(!this.shutSeats.includes(k)||sideOf(k)!==c.side||dist(c,this.seatSpot(k,c.side))>1.2)return false
   c.action={kind,k,t:0,len:openTime};return true
  }
  // A belt buckle that has jammed under a rider.
  if(kind==='belt'){
   const st=this.stationTrain;if(!st||st.v||!this.jammed(st.seats[k])||dist(c,this.seatSpot(k,c.side))>1.2)return false
   c.action={kind,k,t:0,len:2.4};return true
  }
  if(kind==='clean'){
   const st=this.stationTrain;if(!st||st.v||!st.seats[k].dirty||st.seats[k].p||dist(c,this.seatSpot(k,c.side))>1.2)return false
   c.action={kind,k,t:0,len:12};return true
  }
  // A guest in a lane against the height stick.
  if(kind==='measure'){
   if(Math.abs(c.z-station.gateZ)>1||Math.abs(c.x-station.gate(k.r))>1)return false
   c.action={kind,id:k.id,r:k.r,t:0,len:1.6};return true
  }
  return false
 },
 signal(kind){
  const c=this.crews[this.playerCrew];if(!c)return
  if(kind==='clear'&&!c.early){
   if(crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
  }
  // Asking for a restraint means standing at its row.
  if(kind==='open'||kind==='fist'){
   const r=[...Array(CARS).keys()].find(r=>Math.abs(c.x-station.aisle(r))<.7);if(r==null||Math.abs(c.z)>2.4){this.tell('Stand in front of the row first, so the booth can see which one you mean.');return}
   c.row=r
   const st=this.stationTrain
   if(kind==='fist'&&!this.reopened&&this.locked){this.tell('No fist on a normal lock: it is for a restraint that was opened again.')}
   if(kind==='open'&&st)for(const k of crewSeats(c))if(Math.floor(k/SEATS)===r){const p=st.seats[k].p;if(p?.issue?.found&&guestIssues[p.issue.kind]?.off)p.off=true}
  }
  this.thumb(c,kind)
 },
 // ---- Simulated operator.
 operatorAI(dt){
  const ai=this.ai,d=this.desk
  ai.wait-=dt;if(ai.wait>0)return
  ai.wait=.6+this.random()*.5
  // On the way to the LOCKOUT switch, or back.
  if(ai.lockGoal!=null)return
  // A train that has to be evacuated comes before everything else.
  if((this.evac||this.op.out||this.op.path?.length||this.activeFaults.some(f=>f.major))&&this.evacOperator())return
  // Back from it: their own lock off again before the power.
  if(this.lockBusy('booth','op')||!this.lockout.booth.on&&!this.lockout.booth.locks.length){ai.lockGoal=false;return}
  if(!d.power){this.darkAI();return}
  if(this.openingStops())return
  // Someone else's E-stop at the desk: the operator finds out why before
  // pulling it out. A wall E-stop is pulled out on the platform by whoever
  // pressed it; the booth waits.
  if(d.estop){ai.estopAt??=this.time;if(this.time-ai.estopAt>10&&!this.activeFaults.some(f=>f.needsTech||f.cause())){this.press('estop');ai.estopAt=null;ai.wait=2}return}
  if(this.estopIn)return
  if(this.latched){this.press('estopReset');ai.wait=1.5;return}
  if(this.alarms.length&&!this.activeFaults.some(f=>f.needsTech)){this.press('ack');return}
  if(this.activeFaults.some(f=>f.needsTech))return
  // Its cause is gone: acknowledge once more to clear it.
  if(!this.alarms.length&&this.activeFaults.length){if(this.activeFaults.every(f=>!f.cause()))this.press('ack');return}
  if(this.alarms.length){this.press('ack');return}
  if(this.openingAI()||this.closingAI())return
  if(d.transferKey){this.turnKey('transferKey',false);return}
  if(d.mode!=='auto'){this.turnKey('mode','auto');return}
  if(d.bypass){this.turnKey('bypass',false);return}
  for(const k of ['mode','transferKey','bypass'])if(d.keys[k]){this.takeKey(k);return}
  if(!this.run){if(!this.stopping&&!this.closed||this.trains.some(t=>t.phase==='br1Hold')){if(!this.supplyBlock)this.press('rideStart')}return}
  if(this.run&&!this.liftRun){this.press('liftStart');return}
  const st=this.stationTrain
  if(!st||st.v)return
  // An attendant's hand at a row: open it, or lock it again on the fist.
  const ask=this.crews.find(c=>c.signal==='open'),fist=this.crews.find(c=>c.signal==='fist')
  if((ask||fist)&&this.locked&&!this.sequence){
   const q=ask||fist
   if(this.time-(q.signalAt??0)<1.1){ai.wait=.3;return}
   if(ask){this.sel={row:ask.row,seat:null};d.hmiEnable=true;this.releaseSelected();d.hmiEnable=false}
   else if(this.reopened&&!ask)this.press('lockAll')
   ai.wait=1.2;return
  }
  if(this.openStuck())return
  const riders=st.seats.some(x=>x.p&&x.p.state==='riding')
  // An empty train still goes when riders wait behind it (and on test runs).
  const send=this.testCycles>0||this.trains.some(t=>t!==st&&t.seats.some(x=>x.p))
  const waiting=this.lanes.some(l=>l.length)||this.walkers.some(w=>w.state==='board')
  if(this.floor>.995&&this.locked&&!st.unlocked&&(riders||waiting||send)){this.press('unlockAll');ai.wait=2;return}
  // A weather hold: guests already seated are asked to step off.
  if(this.weatherHold&&!this.locked&&this.floor>.995)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  if(!this.locked){
   const settled=!riders&&!this.boardingNow()&&!this.walkers.some(w=>w.state==='leave'&&Math.abs(w.z)<clearZ)&&!this.gateCmd.some(Boolean)&&st.seats.every(x=>x.cycled)
   const seated=st.seats.every(x=>!x.p||x.p.sitT>3)
   // The crew's try of the gates before the ride opens comes first.
   if(!this.opened&&!this.opening.gates&&!this.crews.find(c=>c.panel==='backLoad')?.player)return
   // Lock once nobody is still to come from a lane this train.
   const toCome=!this.testing&&this.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&this.seatsFree(st,r))
   if(settled&&seated&&!toCome&&(st.seats.some(x=>x.p)&&!this.weatherHold||send)){this.press('lockAll');ai.wait=1}
   return
  }
  // Locked before every seat had been opened: release them again.
  if(st.unlocked&&!this.sequence&&!this.reopened&&st.seats.some(x=>!x.cycled)){this.press('unlockAll');ai.wait=2;return}
  if(!st.unlocked||!this.crews.every(c=>c.signal==='clear'))return
  if(!st.seats.every(proven))return
  // Buttons already down do nothing: let go, then press them afresh.
  if(d.dispatchL||d.dispatchR){ai.release??=this.time;return}
  if(!this.sequence&&this.dispatchReady){d.dispatchL=d.dispatchR=true;ai.release=this.time+.5;this.ai.wait=.4}
 },
 aiRelease(){if(this.role!=='operator'&&this.ai.release&&this.time>this.ai.release){this.desk.dispatchL=this.desk.dispatchR=false;this.ai.release=null}}
}
