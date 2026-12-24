// The room a body has in one of Jersey Devil Coaster's cars: what of the car a
// rider's skin has to stay out of, as plain solids in the photo axes of seat.js
// (x forward, y up, z outward from the middle, the same on both sides). fit.js
// finds a place for the legs and elbows with it, the tests measure with it.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
// How far inside a polygon [x, y] lies, below 0 outside.
function inPoly(P,x,y){
 let d=1e9,c=false
 for(let i=0,j=P.length-1;i<P.length;j=i++){
  const [ax,ay]=P[j],[bx,by]=P[i],ex=bx-ax,ey=by-ay,u=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey||1))
  d=Math.min(d,Math.hypot(x-ax-u*ex,y-ay-u*ey));if(ay>y!==by>y&&x<ax+(y-ay)/(by-ay)*ex)c=!c
 }
 return c?d:-d
}
const line=(P,x)=>{let i=1;while(i<P.length-1&&P[i][0]<x)i++;const [a,b]=[P[i-1],P[i]];return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])))}
export const edge=[[-.045,.8],[.02,.768],[.1,.715],[.17,.65],[.235,.585],[.276,.525],[.286,.46],[.264,.39],[.226,.335]]
const wing=[...edge,[.05,.33],[.03,.46],[-.02,.6],[-.06,.7]]
const saddle=[[.085,.322],[.12,.35],[.158,.398],[.2,.432],[.255,.459],[.31,.468],[.355,.458],[.385,.432],[.394,.402]]
const shieldEdge=[[-.02,.468],[.21,.468],[.25,.46],[.7,.222],[.742,.196],[.756,.15],[.757,0]]
// The slanted plate ahead of the arm: its plan from the arm's front to the
// line where it meets the foot plate.
const wedge=[[.12,.53],[.4,.53],[.537,.345],[.19,.41]]
export const floor=.171,plate=.002,wall=.342,toes=.754
// name -> how deep (m) the point is inside, 0 or less outside.
export const solids={
 back:(x,y,z)=>y<.31||y>1.09?-1:y>.8?Math.min(.008-x,.245-z):Math.min((-.022+(.8-y)*.273-x)*.965,.24-z),
 bolster:(x,y,z)=>z<.2||z>.269||x>.29||y>.81||y<.32?-1:Math.min(inPoly(wing,x,y),z-.2,.269-z),
 saddle:(x,y,z)=>x<.1||x>.394?-1:Math.min(line(saddle,x)-y,mix(.158,.13,clamp((x-.1)*4))-z,.394-x),
 floor:(x,y,z)=>x<.19||x>.65||z>.33?-1:y<.08?-1:Math.min(floor-y,.33-z),
 arm:(x,y,z)=>Math.min(x+.25,.16-x,.277-y,y-.172,z-.42,.533-z),
 wedge:(x,y,z)=>{if(y>.28||x<.12||x>.54||z<.34||z>.54)return -1;const p=inPoly(wedge,x,z);if(p<0)return p;const out=clamp((z-.4)/.13),inner=x<.4?mix(.274,.212,clamp((x-.19)/.21)):mix(.212,.168,clamp((x-.4)/.14)),outer=mix(.273,.072,clamp((x-.17)/.226));return Math.min(p,(mix(inner,outer,out)-y)*.85)},
 wall:(x,y,z)=>x<.53||x>.778?-1:Math.min(z-(wall-.02),wall+.004-z,mix(.168,.19,clamp((x-.545)/.22))-y),
 plate:(x,y,z)=>x<.404||x>.78||z<wall||z>.541?-1:y<-.08?-1:plate-y,
 // The tube at the plate's front corner with its lower clamp.
 tube:(x,y,z)=>y<-.02||y>.23||x<.7?-1:Math.max(.024-Math.hypot(x-mix(.752,.776,clamp((y-.05)/.17)),z-mix(.549,.518,clamp((y-.15)/.07))),Math.min(x-.724,.784-x,y-.036,.076-y,z-.515,.62-z)),
 shield:(x,y,z)=>x>.9?-1:Math.min(x-.757,line(shieldEdge,y)-z,z<.17?y-mix(.246,-.012,clamp((z-.026)/.15)):9)
}
