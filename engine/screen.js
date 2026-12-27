// What fills the window: the ride alone, or with the console and the event
// log beside it. Three buttons in the scene's corner and the keys 8, 9 and 0
// (keys: a ride whose panel needs those digits names others).
// Full screen takes the page's bars away too and gives everything back on the
// way out. While the side panel is away, the line that says what to do next
// (and anything that waits for an answer) floats over the scene instead.
const css=`
.screenTools{position:absolute;top:10px;right:10px;display:flex;gap:6px;z-index:6;transition:opacity .35s}
.screenTools button{padding:7px 10px;border:1px solid #ffffff2e;border-radius:7px;background:#0b0f13c9;color:#dbe4ea;font:600 12px -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;cursor:pointer}
.screenTools button[aria-pressed=false]{color:#93a2ad}
.screenTools kbd{font:600 10px Menlo,Consolas,monospace;opacity:.65;margin-left:5px}
.screenFloat{position:absolute;top:10px;left:12px;width:min(400px,calc(100% - 300px));z-index:5;pointer-events:none}
.screenFloat>*{margin:0 0 8px!important}.screenFloat button,.screenFloat #choices{pointer-events:auto}
body.fill{min-height:0!important}
body.fill>header{display:none!important}
body.fill .screenTools.idle{opacity:0}
.sideAway{display:none!important}
body.oneColumn #caption{top:auto;bottom:84px}
.screenTools.low{top:132px}
body.oneColumn .workspace{grid-template-columns:1fr!important;grid-template-rows:1fr!important}
@media(max-width:670px){.screenTools kbd{display:none}.screenFloat{top:50px;width:calc(100% - 24px)}}`
// stage: the box the scene stands in. side: the panel beside it. consoles and
// log: what the first two buttons hide (log may be empty). float: what moves
// over the scene while the side panel is away. low: the buttons
// stand below what else is in that corner.
// before: let go of whatever is held. blocked: when keys do nothing.
export function screenTools({stage,side,consoles,log=[],float=[],low=false,keys={console:'8',log:'9',full:'0'},before=()=>{},blocked=()=>false}){
 const style=document.createElement('style');style.textContent=css;document.head.append(style)
 const bar=document.createElement('div');bar.className='screenTools'+(low?' low':'')
 const over=document.createElement('div');over.className='screenFloat';over.hidden=true
 const homes=float.map(e=>{const mark=document.createComment('');e.before(mark);return [e,mark]})
 const show={console:true,log:true};let filled=false,kept=null,left=-1e9,idle=0
 const button=(text,key,fn)=>{const b=document.createElement('button');b.innerHTML=`<span></span><kbd>${key}</kbd>`;b.firstChild.textContent=text;b.onclick=()=>{b.blur();fn()};bar.append(b);return b}
 const name=(b,t)=>{if(b.firstChild.textContent!==t)b.firstChild.textContent=t}
 const buttons={console:button('Hide console',keys.console,()=>toggle('console'))}
 if(log.length)buttons.log=button('Hide event log',keys.log,()=>toggle('log'))
 buttons.full=button('Full screen',keys.full,()=>fill(!filled))
 stage.append(bar,over)
 function paint(){
  for(const e of consoles)e.classList.toggle('sideAway',!show.console)
  for(const e of log)e.classList.toggle('sideAway',!show.log)
  const away=!show.console&&(!log.length||!show.log)
  side.classList.toggle('sideAway',away);document.body.classList.toggle('oneColumn',away);document.body.classList.toggle('fill',filled)
  over.hidden=!away||!float.length
  for(const [e,mark] of homes)if(away){if(e.parentNode!==over)over.append(e)}else if(e.parentNode===over)mark.after(e)
  name(buttons.console,(show.console?'Hide':'Show')+' console');buttons.console.setAttribute('aria-pressed',show.console)
  if(buttons.log){name(buttons.log,(show.log?'Hide':'Show')+' event log');buttons.log.setAttribute('aria-pressed',show.log)}
  name(buttons.full,filled?'Exit full screen':'Full screen');buttons.full.setAttribute('aria-pressed',filled)
 }
 function toggle(k){before();show[k]=!show[k];paint()}
 function fill(on){
  if(on===filled)return
  before();filled=on
  if(on){kept={...show};show.console=show.log=false}else{Object.assign(show,kept);left=performance.now()}
  paint();wake()
  // Where the browser cannot (iPhone), the page still fills the window.
  if(on)document.documentElement.requestFullscreen?.().catch?.(()=>{})
  else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 }
 // The buttons fade while nobody moves the pointer.
 function wake(){bar.classList.remove('idle');clearTimeout(idle);if(filled)idle=setTimeout(()=>bar.classList.add('idle'),2600)}
 addEventListener('pointermove',wake,{passive:true});addEventListener('pointerdown',wake,{passive:true})
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&filled)fill(false);else if(document.fullscreenElement&&!filled)fill(true)})
 addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||blocked()||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea'))return
  if(e.key===keys.console)toggle('console');else if(e.key===keys.log&&log.length)toggle('log');else if(e.key===keys.full)fill(!filled);else return
  e.preventDefault()
 })
 paint()
 return {
  get filled(){return filled},
  // Escape is the browser's way out of full screen: no ride's button then.
  ownsEscape:()=>filled||!!document.fullscreenElement||performance.now()-left<600,
  // A button deep in the panel needs the console on show.
  reveal(){if(!show.console){show.console=true;paint()}}
 }
}
