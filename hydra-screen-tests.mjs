// Hydra's PanelView: every page draws in every state with letters it has,
// nothing cut off and nothing over the edge, shows only what the control
// system can sense, and every touch area lies where its page puts it.
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {newShift}=await import('./rides/hydra/shift.js')
const dt=.05,calm={faultRate:0,issueRate:0,seed:5}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}
const {SW,SH,pages,hmiButtons,hmiHit,hmiStamp,drawHMI,conditions}=await import('./rides/hydra/hmi.js'),{faults,terminal}=await import('./rides/hydra/terminal.js')
let out=null,n=0;faults.words=new Set();const g={save(){},restore(){},scale(){},set fillStyle(v){assert(v,'a color')},fillRect(x,y,w,h){n++;if(!(x>=0&&y>=0&&w>=0&&h>=0&&x+w<=SW&&y+h<=SH+1))out??=[x,y,w,h].join()}}
const draw=s=>{for(let p=0;p<pages.length;p++){out=null;drawHMI(g,SW,SH,s,p,{});assert(!out,pages[p]+' over the edge '+out);assert(hmiStamp(s,p,{}).length)}}
const s=newShift({role:'staff',hour:12,crowd:1.2,faultRate:20,issueRate:2,seed:21});let k=0,ready=0
for(let i=0;i<20*60*16;i++){s.tick(dt);s.events.length=0;if(i%10===0){assert.equal(conditions(s).every(c=>c[1]),s.dispatchReady,JSON.stringify([conditions(s).filter(c=>!c[1]),s.inhibits]));ready+=s.dispatchReady}if(i%130===0){draw(s);k++}}
const o=newShift({role:'operator',hour:12,crowd:0,testCycles:0,...calm})
for(const f of [()=>key(o,'mode','manual'),()=>key(o,'bypass',true),()=>o.press('estop'),()=>o.press('estop'),()=>o.press('estopReset'),()=>key(o,'bypass',false),()=>key(o,'transferKey',true),()=>o.panelPress('forward',true),()=>run(o,60,o=>!!o.onTransfer),()=>o.panelPress('forward',false),()=>o.panelPress('storage',true),()=>run(o,60,o=>o.table.pos>.5),()=>run(o,60,o=>o.table.pos===1),()=>{o.panelPress('storage',false);run(o,3);o.panelPress('reverse',true);run(o,20)},()=>run(o,60,o=>!!o.stored),()=>{o.screenBack=o.time+20},()=>run(o,9)]){f();o.tick(dt);draw(o)}
assert(o.stored&&k>100&&ready>5&&n>1e5)
const word=[...faults.words].find(w=>/LIGHTNING|BELT|HEIGHT|LOOSE|RIDERS?\b|GUEST|PADLOCK|HASP/.test(w));assert(!word,'nothing the controls cannot sense: '+word);assert(faults.words.size>150)
assert(!faults.letters.size,'letters it lacks '+[...faults.letters]);assert(!faults.cut.size,'cut off '+[...faults.cut])
for(const b of hmiButtons){assert(b.x>=0&&b.x+b.w<=SW&&b.y+b.h<=SH);assert.equal(hmiHit((b.x+b.w/2)/SW,(b.y+b.h/2)/SH,b.page).action,b.action)}
for(let p=0;p<pages.length;p++)assert.equal(hmiHit((p+.5)/pages.length,.96,1).page,p)
const seen=new Set();for(let x=2;x<SW;x+=8)for(let y=2;y<SH;y+=8){const h=hmiHit(x/SW,y/SH,0);if(h){assert.equal(h.kind,'page');seen.add(h.page)}}
for(const p of [1,2,3,4,5,7])assert(seen.has(p),'the main screen leads to '+pages[p])
assert.equal(terminal(g).text('HYDRA',0,20),40)
console.log('Hydra screen tests passed')
