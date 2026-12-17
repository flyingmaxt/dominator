// The hinge projects to a curve on screen. Find the closest point along the
// handle's swept arc, preserving the original pointer offset on re-grab.
export function gateFraction(points,start,dx,dy){
 const last=points.length-1
 if(Math.hypot(dx,dy)<3)return start
 const n=Math.min(last-1,Math.floor(start*last)),q=start*last-n
 const x=points[n].x*(1-q)+points[n+1].x*q+dx
 const y=points[n].y*(1-q)+points[n+1].y*q+dy
 let fraction=start,best=Infinity
 for(let i=0;i<last;i++){
  const a=points[i],b=points[i+1],vx=b.x-a.x,vy=b.y-a.y
  const t=Math.min(1,Math.max(0,((x-a.x)*vx+(y-a.y)*vy)/(vx*vx+vy*vy||1)))
  const d=(x-a.x-vx*t)**2+(y-a.y-vy*t)**2
  if(d<best){best=d;fraction=(i+t)/last}
 }
 // Let a deliberate straight pull past the ends catch the physical stops.
 const a=points[0],b=points[last]
 if(Math.sqrt(best)>14){
  const u=start+(dx*(b.x-a.x)+dy*(b.y-a.y))/((b.x-a.x)**2+(b.y-a.y)**2||1)
  const w=Math.min(1,(Math.sqrt(best)-14)/38)
  fraction=fraction*(1-w)+Math.max(0,Math.min(1,u))*w
 }
 return fraction>.944?1:fraction<.046?0:fraction
}
