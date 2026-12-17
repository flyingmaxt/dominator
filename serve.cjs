// Tiny static server for local preview: node serve.cjs [port]
const http=require('http'),fs=require('fs'),path=require('path')
const root=__dirname,port=+process.argv[2]||8765
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'}
http.createServer((req,res)=>{
 let p=decodeURIComponent(req.url.split('?')[0]);if(p==='/')p='/preview.html'
 const f=path.join(root,path.normalize(p))
 if(!f.startsWith(root))return res.writeHead(403).end()
 fs.readFile(f,(e,d)=>{if(e){res.writeHead(404).end('not found');return}
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(d)})
}).listen(port,'127.0.0.1',()=>console.log('serving on http://localhost:'+port))
