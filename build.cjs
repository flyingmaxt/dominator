const fs=require('fs'),esbuild=require('esbuild')
let code=esbuild.buildSync({entryPoints:['rides/dominator/main.js'],loader:{'.mp3':'dataurl'},bundle:true,minify:true,write:false,target:'es2020'}).outputFiles[0].text
let page=fs.readFileSync('page.html','utf8').replace('/*BUNDLE*/',()=> '/*\n'+fs.readFileSync('THREE-LICENSE.txt','utf8')+'*/\n'+code.replace(/<\/script/gi,'<\\/script'))
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/Dominator.html',page)
fs.writeFileSync('preview.html',page)
