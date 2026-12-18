// Fixed-pitch raster lettering. Each row is five bits, most significant at left.
// Use whole pixels at every size so the terminal is identical on every host.
const alphabet={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],
 J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],
 Y:[17,17,17,10,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
 3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
 6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],
 9:[14,17,17,15,1,1,14],
 ' ':[0,0,0,0,0,0,0],'/':[1,1,2,4,8,16,16],'-':[0,0,0,31,0,0,0],
 '.':[0,0,0,0,0,12,12],':':[0,12,12,0,12,12,0],',':[0,0,0,0,0,4,8],
 '#':[10,10,31,10,31,10,10],'?':[14,17,1,2,4,0,4],'!':[4,4,4,4,4,0,4],
 '°':[14,10,14,0,0,0,0],'+':[0,4,4,31,4,4,0],'=':[0,31,0,31,0,0,0],
 '▲':[0,4,14,31,31,0,0],'▼':[0,0,31,31,14,4,0],'%':[25,25,2,4,8,19,19]
}
export function lettering(c,words){
 return (value,x,y,width,pitch=8,color='#000000',align='center')=>{
  const text=String(value).toUpperCase().replaceAll('·','-')
  words.push(text)
  if(text.length*pitch>width)pitch=6
  const count=Math.min(text.length,Math.floor(width/pitch))
  const origin=x+Math.floor((width-count*pitch)*(align==='left'?0:align==='right'?1:.5))
  const scale=pitch===12?2:1,bold=pitch===8?1:0
  const top=y-(scale===2?7:bold?5:3)
  c.fillStyle=color
  for(let j=0;j<count;j++){
   const rows=alphabet[text[j]]||alphabet['?']
   for(let v=0;v<7;v++){
    const sy=bold?Math.round(v*10/7):v*scale
    const h=bold?Math.round((v+1)*10/7)-sy:scale
    for(let u=0;u<5;u++)if(rows[v]&(16>>u))c.fillRect(origin+j*pitch+u*scale,top+sy,scale+bold,h)
   }
  }
 }
}
