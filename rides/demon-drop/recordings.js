// Local, session-only cue editing. A single source can supply several cues.
export function recordings(id,bank){
 const file=id('clipFile'),key=id('clipKey'),info=id('clipInfo'),details=id('clipFileInfo')
 let source=null,revision=0
 const reset=()=>{
  bank.preview(null)
  const clip=bank.field.get(key.value)
  id('clipClear').disabled=!clip
  info.textContent=clip?clip.label:'Using simulated audio for this cue.'
 }
 const close=()=>{
  revision++;source=null;file.value='';details.textContent=''
  id('clipPreview').disabled=id('clipUse').disabled=true
  reset()
 }
 id('guide').addEventListener('close',close)
 id('recordings').ontoggle=e=>{if(!e.target.open)bank.preview(null)}
 file.onchange=async()=>{
  const selected=file.files[0],serial=++revision
  reset()
  source=null
  id('clipPreview').disabled=id('clipUse').disabled=true
  if(!selected){details.textContent='';return}
  details.textContent='Reading audio…'
  try{
   const audio=await bank.decode(selected)
   if(serial!==revision)return
   source=audio
   details.textContent=selected.name+' · '+audio.duration.toFixed(2)+' s'
   id('clipStart').value=0
   id('clipPreview').disabled=id('clipUse').disabled=false
  }catch(e){
   if(serial===revision)details.textContent=e.name==='EncodingError'?'Could not decode this file. Try WAV or MP3.':e.message
  }
 }
 key.onchange=reset
 function edit(preview){
  bank.preview(null)
  const at=id('clipStart').valueAsNumber,length=id('clipLength').valueAsNumber
  try{
   const buffer=bank.trim(source,at,length)
   if(preview){bank.preview(buffer);return}
   const label=file.files[0].name+' · '+at.toFixed(2)+' to '+(at+buffer.duration).toFixed(2)+' s'
   bank.field.set(key.value,{buffer,label});reset()
  }catch(e){info.textContent=e.message}
 }
 id('clipPreview').onclick=()=>edit(true)
 id('clipUse').onclick=()=>edit(false)
 id('clipClear').onclick=()=>{bank.field.delete(key.value);reset()}
 reset()
}
