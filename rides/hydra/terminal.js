// How a PanelView of that age draws: 640 x 480 points that are on or off, no
// smoothing, one character set of 8 x 16 points and the same one doubled to
// 16 x 24. Both sizes are measured in the player's photograph of the desk
// (labels 8 points a letter, OPERATION and the DAILY note 16, their lines 24
// apart); the letters' shapes are too small there to read and are a plain
// terminal set. DOM-free apart from the canvas context handed in.
//
// Each letter: ten rows from the top of a capital, two more below the line
// where it needs them, a byte a row, the leftmost point first.
const set={
 A:'386cc6c6c6fec6c6c6c6',B:'fcc6c6c6fcc6c6c6c6fc',C:'7cc6c0c0c0c0c0c0c67c',D:'f8ccc6c6c6c6c6c6ccf8',E:'fec0c0c0fcc0c0c0c0fe',F:'fec0c0c0fcc0c0c0c0c0',
 G:'7cc6c0c0c0cec6c6c67c',H:'c6c6c6c6fec6c6c6c6c6',I:'7e18181818181818187e',J:'1e0c0c0c0c0c0ccccc78',K:'c6ccd8f0e0f0d8ccc6c6',L:'c0c0c0c0c0c0c0c0c0fe',
 M:'c6eefefed6c6c6c6c6c6',N:'c6e6f6fedecec6c6c6c6',O:'7cc6c6c6c6c6c6c6c67c',P:'fcc6c6c6fcc0c0c0c0c0',Q:'7cc6c6c6c6c6c6d6de7c0e',R:'fcc6c6c6fcf0d8ccc6c6',
 S:'7cc6c0c07c060606c67c',T:'7e181818181818181818',U:'c6c6c6c6c6c6c6c6c67c',V:'c6c6c6c6c6c66c6c3810',W:'c6c6c6c6d6d6d6feee6c',X:'c6c66c6c38386c6cc6c6',
 Y:'666666663c1818181818',Z:'fe06060c183060c0c0fe',
 0:'7cc6cedefed6f6e6c67c',1:'1838781818181818187e',2:'7cc606060c183060c0fe',3:'7cc606063c060606c67c',4:'0c1c3c6cccccfe0c0c0c',5:'fec0c0c0fc060606c67c',
 6:'3c60c0c0fcc6c6c6c67c',7:'fe0606060c1830303030',8:'7cc6c6c67cc6c6c6c67c',9:'7cc6c6c67e0606060c78',
 '-':'000000007e7e','.':'00000000000000001818',',':'000000000000000018181830',':':'000018180000001818','/':'02060c0c1818306060c0','·':'0000000018180000','+':'00001818187e7e181818',
 '%':'c2c6060c18183060c686','&':'386c6c3876dccccccc76','(':'0c18303030303030180c',')':'30180c0c0c0c0c0c1830','>':'006030180c060c183060','<':'00060c18306030180c06','=':'0000007e7e007e7e',
 '!':'183c3c3c181818001818',"'":'181830',o:'0000007cc6c6c6c6c67c','?':'7cc6c6060c1818001818','°':'386c6c38','#':'6c6cfe6c6c6cfe6c6c','_':'000000000000000000000000ff','"':'666666'
}
const none='ffc3c3c3c3c3c3c3c3ff'                       // a letter it does not have
const rows=new Map()
const rowsOf=c=>{let r=rows.get(c);if(!r){const h=c===' '?'':set[c]??set[c.toUpperCase()]??none;if(h===none)faults.letters.add(c);r=h.match(/../g)?.map(b=>parseInt(b,16))??[];rows.set(c,r)}return r}
// For the tests: letters asked for that it lacks, texts cut off and, with a
// set given, everything written.
export const faults={letters:new Set(),cut:new Set(),words:null}
// Its two sizes: points across and down a letter takes, how high a capital is
// and which row of the picture each of its rows of points shows.
const twice=Array.from({length:20},(_,i)=>Math.floor(i/1.5))
export const sizes={1:{w:8,h:16,cap:10,sx:1,row:i=>i,n:13},2:{w:16,h:24,cap:15,sx:2,row:i=>twice[i]??99,n:20}}

export function terminal(g){
 const T={
  // Points: a bar, an outline, a straight line and round things, all on whole
  // points.
  bar(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))},
  box(x,y,w,h,c,t=1){x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);g.fillStyle=c;g.fillRect(x,y,w,t);g.fillRect(x,y+h-t,w,t);g.fillRect(x,y+t,t,h-2*t);g.fillRect(x+w-t,y+t,t,h-2*t)},
  line(x0,y0,x1,y1,c,t=1){
   x0=Math.round(x0);y0=Math.round(y0);x1=Math.round(x1);y1=Math.round(y1);g.fillStyle=c
   if(x0===x1||y0===y1){g.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0)+t,Math.abs(y1-y0)+t);return}
   const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0)),steep=Math.abs(y1-y0)>Math.abs(x1-x0)
   for(let i=0;i<=n;i++)g.fillRect(Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),steep?t:1,steep?1:t)
  },
  path(p,c,t=1){for(let i=1;i<p.length;i++)T.line(...p[i-1],...p[i],c,t)},
  // An ellipse filled with one color, its edge t points of another.
  round(x,y,rx,ry,edge,fill,t=1){
   x=Math.round(x);y=Math.round(y)
   const half=(r,s,k)=>r<=0||Math.abs(k)>s?-1:Math.floor(r*Math.sqrt(Math.max(0,1-(k/(s+.5))**2))+.3)
   for(let k=-ry;k<=ry;k++){
    const a=half(rx,ry,k),b=half(rx-t,ry-t,k)
    if(b<0){g.fillStyle=edge;g.fillRect(x-a,y+k,2*a+1,1);continue}
    if(fill){g.fillStyle=fill;g.fillRect(x-b,y+k,2*b+1,1)}
    g.fillStyle=edge;const w=Math.max(t,a-b);g.fillRect(x-a,y+k,w,1);g.fillRect(x+a-w+1,y+k,w,1)
   }
  },
  // Text by the middle of its capitals. max: points it may take; what does not
  // fit is cut off, as on the terminal.
  text(s,x,y,{c='#fff',size=1,align='left',max}={}){
   const z=sizes[size];s=String(s);faults.words?.add(s);if(max!=null&&s.length*z.w>max){faults.cut.add(s);s=s.slice(0,Math.max(0,Math.floor(max/z.w)))}
   let u=Math.round(align==='center'?x-s.length*z.w/2:align==='right'?x-s.length*z.w:x);const top=Math.round(y-z.cap/2);g.fillStyle=c
   for(const ch of s){
    const r=rowsOf(ch)
    for(let i=0;i<z.n;i++){const b=r[z.row(i)];if(!b)continue;for(let k=0;k<8;k++)if(b&128>>k){let e=k;while(e<7&&b&128>>(e+1))e++;g.fillRect(u+k*z.sx,top+i,(e-k+1)*z.sx,1);k=e}}
    u+=z.w
   }
   return s.length*z.w
  }
 }
 return T
}
