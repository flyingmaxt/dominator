import welcome from './pa/welcome.mp3'
import items from './pa/items.mp3'
import wait from './pa/wait.mp3'
import exit from './pa/exit.mp3'
import last from './pa/last.mp3'
const clips={welcome,items,wait,exit,last}
export function speaker(){
 let playing,recorder,timer,session=0
 function silence(){
  playing?.pause();playing=null
  cancelMic()
 }
 function cancelMic(){
  if(recorder?.state==='recording')recorder.stop()
  clearTimeout(timer)
  session++
 }
 function play(src){
  playing?.pause()
  playing=new Audio(src)
  playing.volume=.76
  return playing.play()
 }
 return {silence,cancelMic,play:k=>{cancelMic();return play(clips[k])},get recording(){return recorder?.state==='recording'},
  async mic(show){
   if(recorder?.state==='recording'){recorder.stop();return}
   const token=++session
   try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true})
    const release=()=>stream.getTracks().forEach(track=>track.stop())
    if(token!==session){release();return}
    try{
     const r=recorder=new MediaRecorder(stream),chunks=[]
     r.ondataavailable=e=>chunks.push(e.data)
     r.onstop=async()=>{
      release();clearTimeout(timer)
      if(token!==session)return
      const url=URL.createObjectURL(new Blob(chunks,{type:r.mimeType}))
      try{await play(url);show('Playing your local announcement.')}
      catch{show('Playback unavailable.')}
      finally{URL.revokeObjectURL(url)}
     }
     r.start();show('Recording locally · select again to play, up to 12 seconds.')
     timer=setTimeout(()=>{if(r.state==='recording')r.stop()},12000)
    }catch(e){release();throw e}
   }catch{show('Microphone unavailable. Use a recorded announcement.')}
  }
 }
}
