// Brush lettering redrawn from the car flank, crown and terminal references.
// One coordinate system lets the same strokes be printed on the angled car
// panels, the horizontal fascia and the stacked PanelView splash.
const letters={
 D:'M12 92L31 10M7 24Q63 -8 71 26Q80 61 3 92',
 E:'M63 9L25 17L8 90L61 79M12 57L54 44',
 M:'M4 93L30 12L38 64L81 9L63 90',
 O:'M57 20C29 -8 -14 97 25 86C64 79 83 6 44 9',
 N:'M6 90L28 10L47 78L74 0',
 R:'M5 93L28 12M9 22Q65 -6 69 19Q72 39 23 53L59 87',
 P:'M7 99L30 11M11 23Q76 -7 68 25Q62 53 13 57'
}
export function logo(g,x,y,w,h,style='sign'){
 const stack=style==='login'
 g.save();g.translate(x,y);g.scale(w/(stack?481:652),h/(stack?204:145))
 g.translate(12,stack?35:52);g.transform(1,-.076,-.087,1,0,0)
 const p=new Path2D()
 let cursor=0
 for(const [i,ch] of [...'DEMONDROP'].entries()){
  if(i===5)cursor=stack?180:cursor+14
  const row=i>=5&&stack?84:0
  p.addPath(new Path2D(letters[ch]),new DOMMatrix().translate(cursor,row+(i%3-1)*4).scale(1,i===0||i===5?1.06:.98))
  cursor+=ch==='M'?78:ch==='E'?56:68
 }
 g.lineJoin='round';g.lineCap='round'
 const ink=(w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.stroke(p)}
 if(!stack){
  g.save();g.translate(4,7);ink(33,'#09243b');g.restore()
  ink(31,style==='car'?'#96e8ff':'#142433');ink(24,style==='car'?'#153861':'#842a13')
 }
 const gradient=g.createLinearGradient(0,0,0,96)
 gradient.addColorStop(0,stack?'#c6322a':'#ffdc70');gradient.addColorStop(.62,stack?'#a3191d':'#ff832e');gradient.addColorStop(1,stack?'#bb2427':'#ed4237')
 ink(17,gradient);g.lineCap='butt';g.translate(2,3);ink(9,gradient)
 g.restore()
}
