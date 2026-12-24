// The way from a ride's mixer to the speakers: a compressor, and after it a
// soft limit. A compressor alone lets the first milliseconds of a loud sound
// through and then turns the whole mix up, so several sounds at once went over
// full scale and crackled; here peaks bend over below it instead.
export function toSpeakers(ctx,master){
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.2
 const trim=ctx.createGain(),limit=ctx.createWaveShaper(),n=2049,curve=new Float32Array(n),knee=.62
 trim.gain.value=.5                       // the curve covers twice full scale either way
 for(let i=0;i<n;i++){const x=(i/(n-1)*2-1)*2,a=Math.abs(x);curve[i]=Math.sign(x)*(a<knee?a:knee+(.97-knee)*Math.tanh((a-knee)/(.97-knee)))}
 limit.curve=curve;limit.oversample='2x'
 master.connect(comp).connect(trim).connect(limit).connect(ctx.destination)
 return limit
}
