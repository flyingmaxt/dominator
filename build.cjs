const fs=require('fs'),esbuild=require('esbuild')
// One single-file page per ride. Both share the engine and the career save.
const license='/*\n'+fs.readFileSync('THREE-LICENSE.txt','utf8')+'*/\n/*\nPeople: Microsoft Rocketbox avatar library\n'+fs.readFileSync('people/LICENSE-rocketbox.txt','utf8')+'*/\n'
function page(entry,template,out){
 const code=esbuild.buildSync({entryPoints:[entry],loader:{'.mp3':'dataurl','.wav':'dataurl'},bundle:true,minify:true,write:false,target:'es2020'}).outputFiles[0].text
 const notices=out==='Possessed.html'?['peerjs','peerjs-js-binarypack','eventemitter3','@msgpack/msgpack','webrtc-adapter','sdp'].map(name=>{
  const path='node_modules/'+name+'/LICENSE'
  return '/* '+name+'\n'+fs.readFileSync(path+(name==='webrtc-adapter'?'.md':''),'utf8')+'*/\n'
 }).join(''):''
 const html=fs.readFileSync(template,'utf8').replace('/*BUNDLE*/',()=>license+notices+code.replace(/<\/script/gi,'<\\/script'))
 fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/'+out,html)
 return html
}
fs.writeFileSync('preview.html',page('rides/dominator/main.js','page.html','Dominator.html'))
page('rides/possessed/main.js','rides/possessed/page.html','Possessed.html')
page('rides/iron-menace/main.js','rides/iron-menace/page.html','IronMenace.html')
page('rides/hydra/main.js','rides/hydra/page.html','Hydra.html')
page('rides/eltoro/main.js','rides/eltoro/page.html','ElToro.html')
page('rides/jerseydevil/main.js','rides/jerseydevil/page.html','JerseyDevil.html')
page('rides/superman/main.js','rides/superman/page.html','Superman.html')
page('rides/kingdaka/main.js','rides/kingdaka/page.html','KingdaKa.html')
