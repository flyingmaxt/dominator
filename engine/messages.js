// The three message logs every ride keeps on its state:
//  history: the control system's event log (what a PLC/HMI would record),
//  radio:   calls on the booth phone (maintenance, Park Ops),
//  feed:    what the platform crew sees and hears.
export function record(s,message,alarm=false){
 s.history.unshift({at:s.time,message,alarm})
 s.history.length=Math.min(s.history.length,200)
}
export function radio(s,from,text){
 s.radio.unshift({at:s.time,from,text})
 s.radio.length=Math.min(s.radio.length,30)
 s.event('radio')
}
export function feed(s,text,{who='',heard=false,seat=-1}={}){
 s.feed.unshift({at:s.time,text,who,heard,seat})
 s.feed.length=Math.min(s.feed.length,40)
 s.event?.('feed')
}
