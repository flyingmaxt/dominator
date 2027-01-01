// Ka's sounds, all of them synthesized (engine/soundkit.js): there is no
// recording of the ride in here. What makes a noise is where it stands on the
// real one: the winch in its hall at the end of the launch, the cable and the
// catch car along the track, the brakes that drop before a launch, wheels and
// wind with the train, drive tires, switches, gates and panels in the station.
import {soundKit} from '../../engine/soundkit.js'
import {frame,carS,P,CARS,docks,launch,launchFins,marks,brakeRun,sAt} from './track.js'
import {station,HIGH} from './layout.js'
import {toolSound,doorSound} from '../../engine/toolsound.js'
import {lockSound} from '../../engine/lockout.js'
const point=(s,side)=>{const {p}=frame(s,side);return {x:p[0],y:p[1]+.8,z:p[2]}}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

// room: the middle of the electrical room; hoist: the tower's (outside.js);
// locks: where the LOCKOUT switches hang (lockout.js).
export function soundscape(drum,{room,hoist,locks}){
 const kit=soundKit(),{near,burst,tone}=kit
 let v=null,cam=null
 function start(){
  if(!kit.start())return
  const {hiss,hum}=kit
  v={air:hiss({type:'lowpass',q:.3}),crowd:hiss({q:.9}),
   // Two trains at once are heard: rolling wheels, their note, the wind.
   trains:[0,1].map(()=>({roll:hiss({type:'lowpass',q:.6}),note:hum([[1,.6],[1.5,.25],[2.02,.3]],{type:'triangle',cut:5}),wind:hiss({q:.45})})),
   ear:hiss({type:'lowpass',q:.4}),
   winch:hum([[1,.5],[2.01,.35],[4.03,.3],[7.1,.12]],{cut:9}),oil:hiss({q:1.4}),pumps:hum([[1,.5],[2,.4],[3.98,.2]],{cut:7}),cable:hiss({q:2.4}),
   tires:hum([[1,.5],[2.02,.3],[5.9,.14]],{cut:10}),tread:hiss({q:.9}),table:hum([[1,.5],[2,.35]],{cut:6}),
   // The electrical room's fans and its compressor, and the hoist's motor.
   fans:hiss({q:.8}),comp:hum([[1,.5],[2,.4],[3.02,.25]],{cut:6}),hoist:hum([[1,.5],[2.01,.35],[5.97,.2]],{cut:8})}
 }
 const deck=D=>({x:D.x,y:P+1,z:D.side*5.6}),desk={x:station.desk.x,y:HIGH+1.1,z:station.desk.z},horn={x:6,y:P+4,z:0},launchHorn=point(marks.launch+4)
 // Where a train is heard from: its car nearest the camera.
 const follow=t=>{let best=null,d=1e9;for(let i=0;i<CARS;i+=2){const q=point(carS(t.s)[i],t.side),e=cam?dist(q,cam.position):0;if(e<d){d=e;best=q}}return best}
 const nearest=list=>list.map(s=>typeof s==='number'?point(s):s).sort((a,b)=>near(b)-near(a))[0]
 const carAt=s=>({x:hoist.x,y:s.hoist.y+1,z:hoist.z})
 const puff=(q,vol,at=0,ref=11)=>{const k=vol*near(q,ref);burst({freq:3300,q:.5,dur:.4,attack:.008,vol:.45*k,at,where:q});burst({freq:280,q:1,dur:.09,vol:.35*k,at,where:q})}
 const clank=(q,vol,at=0,ref=12,low=150)=>{const k=vol*near(q,ref);tone({freq:low,to:low*.6,dur:.16,vol:.4*k,type:'triangle',at,where:q});burst({freq:1500,q:1.6,dur:.07,vol:.45*k,at,where:q});tone({freq:low*7.3,dur:.22,vol:.06*k,at,where:q})}
 function oneShots(s,events){
  // Which place of the station somebody just touched.
  const last=s.docks.filter(D=>D.touched).sort((a,b)=>b.touched.at-a.touched.at)[0],atDock=last&&(!s.touched||last.touched.at>=s.touched.at)
  const hand=atDock?deck(last):desk,parked=s.docks.filter(D=>D.train).map(deck),somewhere=parked.length?nearest(parked):deck(docks[0])
  const count={};for(const e of events)count[e]=(count[e]??0)+1
  for(const e of Object.keys(count))switch(e){
   // The sequence: the train rolls back onto the catch car, the brakes along
   // the launch drop pair by pair, the winch pulls.
   case 'launchHorn':for(const [f,a] of [[311,.2],[370,.17],[466,.1]])tone({freq:f,to:f*.995,dur:2.2,vol:a*near(launchHorn,60),type:'sawtooth',where:launchHorn});break
   case 'catchEngage':clank(point(launch.home),1.5,0,16,110);break
   // All of them down at once; up again one group after the other behind the train.
   case 'finsDown':case 'finsUp':{const wave=e==='finsUp'&&s.finWave;for(let i=0;i<11;i++){const q=point(launchFins.from+(launchFins.to-launchFins.from)*i/10),at=wave?[0,.5,.85,1.15,1.42,1.67,1.9,2.15,2.4,2.66,2.93][i]:i*.045;clank(q,1.1,at,16,190);puff(q,.7,at+.03,14)}break}
   case 'launch':{const q=point(marks.launch);burst({freq:240,to:900,q:.5,dur:1.1,attack:.05,vol:.7*near(q,26),where:q});clank(q,1.3,0,20,80);break}
   case 'launchEnd':{const q=point(launch.off);clank(q,1.6,0,26,120);burst({freq:2600,q:.6,dur:.8,vol:.4*near(q,26),where:q});break}
   case 'catchHome':clank(point(launch.home),1.2,0,13,130);break
   case 'charged':burst({freq:2300,q:.6,dur:.5,attack:.03,vol:.3*near(drum,14),where:drum});break
   case 'rollback':for(let i=0;i<4;i++)tone({freq:i%2?660:990,dur:.2,vol:.16*near(desk,5),type:'square',at:i*.22,where:desk});break
   case 'brakeClose':puff(point(marks.brake),1.2,0,16);break
   case 'brakeOpen':puff(point(marks.brake),.8,0,16);break
   case 'arrive':case 'inPosition':puff(e==='arrive'?somewhere:point(marks.launch),.9);break
   case 'halt':for(const q of [somewhere,point(marks.brake),point(marks.launch)]){puff(q,1.2,0,14);puff(q,.6,.16,14)}break
   case 'dispatch':for(const at of [0,.32])tone({freq:660,dur:.24,vol:.09*near(horn,16),type:'square',at,where:horn});puff(somewhere,.7,.4);break
   case 'switchMove':case 'switchLock':{const q=nearest([sAt(18.6),sAt(-19.4)]);clank(q,e==='switchLock'?1.3:.8,0,13,170);puff(q,.6,.05,13);break}
   case 'switchStop':clank(nearest([sAt(18.6),sAt(-19.4)]),.7,0,13,140);break
   // The rows' gates on their air cylinders.
   case 'gatesOpen':case 'gatesShut':{const k=near(somewhere,9);burst({freq:2600,q:.7,dur:.4,attack:.02,vol:.28*k,where:somewhere});for(let i=0;i<9;i++)burst({freq:480+Math.random()*160,q:1.5,dur:.07,vol:.16*k,at:.75+Math.random()*.2,where:somewhere});break}
   // The bars are hydraulic: valves, then eighteen of them rising; no clicks.
   case 'unlock':{const k=near(hand,10);burst({freq:1900,q:.8,dur:.45,attack:.02,vol:.3*k,where:hand});for(let i=0;i<10;i++)burst({freq:420+Math.random()*420,q:1.6,dur:.07,vol:.13*k,at:.2+Math.random()*1.4,where:hand});break}
   case 'tug':{const k=near(hand,6);burst({freq:320,q:.7,dur:.13,attack:.02,vol:.24*k,where:hand});burst({freq:290,q:.7,dur:.13,attack:.02,vol:.18*k,at:.3,where:hand});break}
   case 'belt':{const k=near(somewhere,5);burst({freq:3400,q:3,dur:.035,vol:.3*k,where:somewhere});burst({freq:900,q:.8,dur:.12,vol:.12*k,at:.06,where:somewhere});break}
   case 'button':{const k=near(hand,3);burst({freq:2200,q:3,dur:.025,vol:.32*k,where:hand});burst({freq:1500,q:3,dur:.025,vol:.2*k,at:.06,where:hand});break}
   case 'keyTurn':case 'keyIn':case 'keyOut':{const k=near(hand,3);burst({freq:e==='keyTurn'?1300:3800,q:2,dur:.035,vol:.32*k,where:hand});if(e==='keyTurn')tone({freq:240,dur:.04,vol:.14*k,type:'triangle',where:hand});else for(let i=1;i<4;i++)burst({freq:4600+i*300,q:4,dur:.02,vol:.12*k,at:i*.03,where:hand});break}
   case 'rideStart':for(let i=0;i<2;i++)tone({freq:740,dur:.5,vol:.13*near(horn,18),type:'square',at:i*.75,where:horn});break
   case 'deny':tone({freq:330,dur:.35,vol:.15*near(hand,4),type:'square',where:hand});break
   case 'alarm':for(let i=0;i<3;i++)tone({freq:880,dur:.14,vol:.12*near(desk,4),type:'square',at:i*.25,where:desk});break
   case 'spiel':case 'pa':{const q=e==='pa'?horn:launchHorn,k=Math.max(near(q,18),near(desk,5));burst({freq:1100,q:.8,dur:.09,vol:.25*k,where:q});tone({freq:610,dur:.12,vol:.07*k,at:.05,where:q});break}
   // A disconnect going over; the hoist's brake letting go, its rack taking up.
   case 'breaker':{const k=near(room,4);burst({freq:620,q:1.1,dur:.09,vol:.75*k,where:room});tone({freq:120,dur:.13,vol:.45*k,type:'triangle',where:room});burst({freq:2300,q:2.5,dur:.03,vol:.35*k,at:.012,where:room});burst({freq:380,q:1.2,dur:.12,vol:.35*k,at:.16,where:room});break}
   case 'cabinetOpen':case 'cabinetShut':doorSound(e==='cabinetShut',near(room,4),{burst,tone});break
   case 'hoist':case 'hoistStop':{const q=carAt(s);clank(q,e==='hoist'?.55:.9,0,8,120);break}
   case 'phone':for(const at of [0,.11])tone({freq:at?1336:1209,dur:.07,vol:.05,at});break
   case 'radio':if(s.radio[0]?.from!=='Booth')for(const at of [0,.09,.18,.27])tone({freq:at%.18?1180:940,dur:.08,vol:.1*near(desk,3),type:'triangle',at,where:desk});break
   default:if(e.startsWith('lockout:')){const [,what,where]=e.split(':');lockSound(what,near(locks[where].switch.at,3),{burst,tone})}
    // Maintenance's hands and tools. A lap bar has no clicks: its cylinder takes
    // it down with a breath of oil, and it thuds home on the rider's stop.
    else if(/^(fix|check|gate):/.test(e))toolSound(e,.8,{burst,tone,hit:(n,v,q,rate,at)=>{
     if(n==='barHome'){burst({freq:210,q:.8,dur:.12,vol:.8*v,at});tone({freq:96,dur:.12,vol:.4*v,type:'triangle',at})}
     else burst({freq:700+Math.random()*500,q:.8,dur:.09,attack:.02,vol:.18*v,at})
    }})
  }
 }
 return {
  start,
  update(s,{quiet,camera,events=[],volume=.7,riding=null}={}){
   if(!kit.on||!v)return
   cam=camera;kit.listen(camera,quiet?0:volume);if(quiet)return
   v.air(.035,420);v.crowd(.045*near({x:0,y:P+1,z:0},13)*Math.min(1,s.lanes.reduce((n,l)=>n+l.length,0)/30),620,{x:0,y:P+1.5,z:0},.5)
   // Trains, the two loudest: urethane wheels on tubes, up to 57 m/s.
   const loud=s.trains.filter(t=>Math.abs(t.v)>.6&&t.phase!=='storage').map(t=>{const q=follow(t),k=Math.min(1.15,Math.abs(t.v)/57);return {t,q,k,n:near(q,16+46*k)*(.12+k)}}).sort((a,b)=>b.n-a.n)
   v.trains.forEach((u,i)=>{
    const a=loud[i],k=a?.k??0,own=a&&riding===a.t?1.25:1,n=a?.n??0
    u.roll(a?1.15*own*n*k**.35:0,140+1500*k,a?.q);u.note(a?.16*own*n*k**.4:0,38+215*k,a?.q);u.wind(a?.75*n*k*k:0,900+2300*k,a?.q)
   })
   // On board, the wind takes over.
   const w=riding?Math.min(1.1,Math.abs(riding.v)/57):0;v.ear(.95*w*w,250+2100*w)
   // The winch, heard over the whole launch while it pulls; coming home, a purr.
   const c=s.catch,run=Math.min(1,Math.abs(c.v)/57),pull=c.state==='pull'
   v.winch(pull?(.25+.5*run)*Math.max(near(drum,34),.12*near(point(launch.off),40)):c.v?.12*near(drum,14):0,26+130*run,drum,.05);v.oil(pull?.55*near(drum,30):0,700+1700*run,drum,.05)
   v.pumps(s.live&&!s.accReady?.2*near(drum,13):s.live?.05*near(drum,11):0,s.accReady?47:59,drum,.25)
   const cq=nearest([Math.max(launch.home,c.s),(launch.home+launch.stop)/2,launch.stop-3]);v.cable(Math.abs(c.v)>.05?(pull?.5:.22)*Math.min(1,.35+run)*near(cq,10):0,700+2600*run,cq)
   // Drive tires carrying a train, and the switches' drives.
   const slow=loud.find(a=>['out','home','advance','stopped','settle','held','brakes'].includes(a.t.phase)&&a.t.v<9);v.tires(slow?.16*near(slow.q,12):0,40+46*(slow?.t.v??0),slow?.q);v.tread(slow?.12*near(slow.q,9):0,420+160*(slow?.t.v??0),slow?.q)
   const moves=['front','rear'].find(id=>s.switches[id].at!==s.switches[id].to)??(s.table.moving?'table':null),mq=point(sAt(moves==='rear'?-19.4:moves==='table'?30:18.6));v.table(moves?.16*near(mq,13):0,62,mq)
   // Last wheels in the brake run: the magnets drag, a low falling howl.
   const mag=loud.find(a=>a.t.v>9&&(a.t.phase==='fins'||a.t.s>brakeRun.from&&a.t.s<brakeRun.to));if(mag&&Math.random()<.3)burst({freq:240+14*mag.t.v,q:5,dur:.22,attack:.05,vol:.16*near(mag.q,22),where:mag.q})
   // The hoist's motor on its rack; the electrical room hums as long as the
   // cabinets in it are on.
   {const q=carAt(s),h=Math.min(1,Math.abs(s.hoist.v)/5);v.hoist(h?.3*near(q,9)*(.4+.6*h):0,55+110*h,q)}
   {const k=near(room,4),on=['plc','lift','tires','switches'].filter(c=>s.supply.main&&s.supply[c]).length;v.fans(.09*k*on/4,880,room);v.comp(s.pumping?.32*k:0,49,room)}
   oneShots(s,events)
  }
 }
}
