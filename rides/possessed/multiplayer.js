import {claim,releasePost,PostInput,packFrame,mirror,validSide,posts,jobs} from './network.js'

const id=k=>document.getElementById(k)
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>alphabet[n%32]).join('')
const clean=value=>value.toUpperCase().replace(/[\s-]/g,'')
const roomId=code=>'possessed-v1-'+code
const now=()=>performance.now()

// PeerJS Cloud introduces the browsers. Simulation data travels on an
// ordered WebRTC data channel. No microphone or camera stream is opened.
export function multiplayer({state,blocked,hostShift,enter,leave,release,notify}){
 const lobby=id('online'),message=id('roomStatus'),codeField=id('roomCode')
 const clients=new Map(),events=[]
 let peer,code,remote,guest,side,hosting=false,waiting=false,active=false
 let lastFrame=0,lastPacket=0,timer,oldBlocked=false
 function status(text){message.textContent=text}
 function present(){
  const online=!!peer
  id('onlineSetup').hidden=online
  id('onlineLive').hidden=!online
  id('roomEnd').hidden=!online
  id('roomButton').hidden=!active
  id('roomBack').textContent=active?'Back to ride':'Back'
  id('roomEnd').textContent=hosting?'End room':'Leave room'
  id('roomInvite').hidden=!hosting||waiting
  id('roomRoster').hidden=waiting
  id('roomButton').textContent=hosting?'Crew · '+(clients.size+1)+'/3':'Online · '+posts[side]
  if(!online)return
  id('inviteCode').textContent=code.slice(0,5)+' '+code.slice(5)
  if(!waiting)for(const i of [0,1]){
   const human=hosting?clients.has(i):state().peers?.[i]
   id('roomPost'+i).textContent=human?(!hosting&&side===i?'You':'Connected'):'Simulated crew'
  }
 }
 function show(){
  release();present()
  if(!lobby.open)lobby.showModal()
 }
 function drop(client){
  if(clients.get(client.side)!==client)return
  client.input.release();clients.delete(client.side)
  releasePost(state(),client.side)
  client.conn.close()
  present()
 }
 function stop(reason=''){
  const previous=peer,wasGuest=active&&!hosting
  peer=null;active=waiting=false
  clearInterval(timer)
  for(const client of clients.values())drop(client)
  guest=null;remote=null;hosting=false;events.length=0
  previous?.destroy()
  if(wasGuest)leave()
  id('speed').hidden=false
  present();status(reason)
  if(reason)show()
  else lobby.close()
 }
 function reject(conn,text){
  conn.send(text)
  setTimeout(()=>conn.close(),400)
 }
 function accept(conn){
  const i=conn.metadata?.side
  if(!validSide(i)||conn.metadata?.version!==1)return reject(conn,'Different game version. Refresh both games.')
  if(clients.has(i))return reject(conn,posts[i]+' is already taken. Try the other post.')
  const view=claim(state(),i)
  if(!view)return reject(conn,'Join when the train is home and stopped.')
  const client={conn,side:i,input:new PostInput(view),seen:now(),count:0}
  clients.set(i,client)
  conn.on('data',data=>{
   if(clients.get(i)!==client)return
   if(++client.count>300)return drop(client)
   client.seen=now()
   if(data!=='ping')client.input.receive(data,blocked(),client.seen)
  })
  conn.on('close',()=>drop(client))
  conn.on('error',()=>drop(client))
  present();lastFrame=0
 }
 function connect(current){
  const conn=guest=current.connect(roomId(code),{reliable:true,serialization:'binary',metadata:{side,version:1}})
  conn.on('data',data=>{
   if(peer!==current)return
   if(typeof data==='string')return stop(data.slice(0,140))
   try{
    lastPacket=now()
    const wasPaused=remote.paused
    const view=remote.receive(data,lastPacket)
    if(!active){
     waiting=false;active=true
     enter(view,jobs[side]);present();lobby.close()
    }
    if(!wasPaused&&remote.paused)release()
    if(lobby.open)present()
    status('Connected. The host runs the booth and the shift clock.')
   }catch{stop('Could not read this shift. Refresh both games and try again.')}
  })
  const lost=()=>{if(peer===current)stop('Host disconnected. You can join again with a room code.')}
  conn.on('close',lost);conn.on('error',lost)
 }
 async function open(host,i){
  if(peer||waiting)return
  code=host?randomCode():clean(codeField.value)
  if(!host&&!/^[A-HJ-NP-Z2-9]{10}$/.test(code))return status('Enter the 10-character code from the host.')
  if(!window.RTCPeerConnection)return status('This browser does not support WebRTC.')
  hosting=host;side=i;waiting=true;lastPacket=now();oldBlocked=false
  status(host?'Creating room…':'Connecting to the booth…')
  try{
   const {Peer}=await import('peerjs')
   if(!waiting)return
   const current=peer=new Peer(host?roomId(code):'crew-'+randomCode(),{secure:true})
   present()
   if(!host)remote=mirror(side,packet=>{if(guest?.open)guest.send(packet)},notify)
   current.on('open',()=>{
    if(peer!==current||!waiting)return
    if(!host)return connect(current)
    hostShift()
    waiting=false;active=true;id('speed').hidden=true
    present();status('Share your code. Back to ride starts the clock. Friends can join while the train is home.')
   })
   current.on('connection',conn=>{
    conn.on('error',()=>{})
    conn.on('open',()=>{
     if(peer!==current||!hosting||!active)conn.close()
     else accept(conn)
    })
   })
   current.on('error',e=>{
    if(peer!==current||active&&hosting&&['peer-unavailable','webrtc'].includes(e.type))return
    stop(e.type==='peer-unavailable'?'Room not found. Check the code and ask the host to stay online.':'Room connection failed. Check your network and try again.')
   })
   current.on('disconnected',()=>{
    if(peer===current&&hosting)stop('The room lost its signaling connection. The booth can continue solo.')
   })
   timer=setInterval(()=>{
    const time=now()
    if(waiting&&time-lastPacket>20000)return stop('Connection timed out. Check the room code and network.')
    if(hosting){
     for(const client of clients.values()){
      client.count=0
      if(time-client.seen>10000)drop(client)
      else if(time-client.seen>2500)client.input.release()
     }
    }else{
     if(guest?.open)guest.send('ping')
     if(active&&time-lastPacket>12000)stop('The booth stopped responding. Ask the host to keep the game visible.')
    }
   },1000)
  }catch{stop('Unable to open WebRTC. Check browser permissions and try again.')}
 }
 function publish(time,paused,sounds){
  if(!hosting||!active||!clients.size)return
  events.push(...sounds)
  if(events.length>64)events.splice(0,events.length-64)
  if(paused!==oldBlocked){
   oldBlocked=paused
   if(paused)for(const {input} of clients.values())input.release()
  }else if(time-lastFrame<(paused?500:80))return
  const ready=[...clients.values()].filter(({conn})=>conn.open&&!conn.bufferSize&&conn.dataChannel.bufferedAmount<64000)
  if(!ready.length)return
  lastFrame=time
  const frame=packFrame(state(),clients,events.splice(0),paused)
  for(const client of ready){
   client.conn.send(frame.buffer.slice(frame.byteOffset,frame.byteOffset+frame.byteLength))
   client.input.view.note=''
  }
 }
 id('multiplayer').onclick=()=>{status('');show()}
 id('roomButton').onclick=show
 id('hostRoom').onclick=()=>open(true)
 id('joinRoom').onclick=()=>open(false,+id('roomSide').value)
 id('roomEnd').onclick=()=>stop()
 id('roomBack').onclick=()=>lobby.close()
 lobby.onclose=()=>{if(waiting)stop()}
 id('copyCode').onclick=async()=>{
  try{await navigator.clipboard.writeText(code);status('Code copied. Share it only with your crew.')}
  catch{status('Select and copy the code above.')}
 }
 window.addEventListener('pagehide',()=>{if(peer)stop()})
 return {
  get active(){return active},get remote(){return active?remote:null},
  stop,publish,
  step(dt,time){for(const {input} of clients.values())input.step(dt,time)}
 }
}
