// The train check screen on the exit side, laid out from the player's
// photograph of it: the train's number on top, how long the train has been in
// the station at the left, and the seven seats of each row under their
// numbers. A seat is filled green as soon as its restraint is down past
// minimum verify, whether or not the booth has locked it yet (the lock only
// holds it there), and has been open since the train was released (cycled);
// otherwise it is a white outline. All seats go blank the moment the train is
// dispatched, not when it is out of the station (the player). Straightened out, the
// photograph gives the positions below as shares of the screen, and its
// lettering a screen about 4:3; the lines inside an open seat's outline are
// only a blur in it, so those, and what the screen shows with no train in,
// are estimates.
import {CARS,SEATS} from './track.js'

export const cell={x:.383,dx:.0885,y:[.27,.495,.72],w:.082,h:.186}
export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
// A seat from the front: headrest, round shoulders, straight sides, flat foot.
function seat(c,x,y,w,h,down){
 const l=x-w/2,r=x+w/2,n=w*.13
 const body=()=>{
  c.beginPath();c.moveTo(x-n,y+h*.13)
  c.lineTo(x-n,y+h*.03);c.quadraticCurveTo(x-n,y,x-n*.4,y);c.lineTo(x+n*.4,y);c.quadraticCurveTo(x+n,y,x+n,y+h*.03);c.lineTo(x+n,y+h*.13)
  c.bezierCurveTo(x+w*.36,y+h*.16,r,y+h*.27,r,y+h*.42);c.lineTo(r-w*.03,y+h);c.lineTo(l+w*.03,y+h);c.lineTo(l,y+h*.42)
  c.bezierCurveTo(l,y+h*.27,x-w*.36,y+h*.16,x-n,y+h*.13);c.closePath()
 }
 body()
 if(down){
  c.fillStyle='#24bd45';c.fill()
  c.strokeStyle='#c4efce';c.lineWidth=w*.035;c.stroke()
  c.beginPath();c.moveTo(l+w*.05,y+h*.985);c.lineTo(r-w*.05,y+h*.985);c.lineWidth=w*.07;c.stroke()
  return
 }
 c.strokeStyle='#eef3fb';c.lineWidth=w*.04;c.stroke()
 // The open vest: its two horns and the bar and belt between them.
 c.lineWidth=w*.034
 c.beginPath();c.moveTo(x-w*.27,y+h*.7);c.bezierCurveTo(x-w*.36,y+h*.4,x-w*.2,y+h*.24,x,y+h*.24);c.bezierCurveTo(x+w*.2,y+h*.24,x+w*.36,y+h*.4,x+w*.27,y+h*.7);c.stroke()
 c.beginPath();c.moveTo(x-w*.27,y+h*.55);c.lineTo(x+w*.27,y+h*.55);c.moveTo(x-w*.33,y+h*.7);c.lineTo(x+w*.33,y+h*.7);c.moveTo(l+w*.05,y+h*.84);c.lineTo(r-w*.05,y+h*.84);c.moveTo(x,y+h*.7);c.lineTo(x,y+h*.84);c.stroke()
}
export function drawCheck(c,W,H,s){
 const st=s.stationTrain,gone=!st||!!s.sequence||st.phase!=='station'
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3a3d68');g.addColorStop(1,'#3a4e6c');c.fillStyle=g;c.fillRect(0,0,W,H)
 c.fillStyle='#ffffff';c.textBaseline='middle'
 const text=(t,x,y,size,align='center',max)=>{c.font='bold '+size*H+'px Arial';c.textAlign=align;c.fillText(t,x*W,y*H,max*W||undefined)}
 text('Train ID: '+(st?st.id+1:''),.34,.105,.058,'left')
 text(clock(st&&s.parkedAt!=null?Math.max(0,s.time-s.parkedAt):0),.306,.372,.18,'right',.27)
 for(let i=0;i<SEATS;i++)text(String(i+1),cell.x+i*cell.dx,.222,.05)
 for(let r=0;r<CARS;r++)for(let i=0;i<SEATS;i++)seat(c,(cell.x+i*cell.dx)*W,cell.y[r]*H,cell.w*W,cell.h*H,!gone&&st.seats[r*SEATS+i].past&&st.seats[r*SEATS+i].cycled)
}
