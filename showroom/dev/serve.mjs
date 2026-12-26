// The site on this Mac, served the way the live host does it: addresses without .html, and videos that can skip. node dev/serve.mjs [port]
import http from 'http';import{readFileSync,existsSync,statSync}from'fs';import{fileURLToPath}from'url';import{join,normalize}from'path';
const S=fileURLToPath(new URL('../site/',import.meta.url)),PORT=+(process.argv[2]||process.env.PORT||8801);
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',mp4:'video/mp4',woff2:'font/woff2',ics:'text/calendar',pdf:'application/pdf'};
http.createServer((q,r)=>{
  let u,p;try{u=new URL(q.url,'http://x');p=decodeURIComponent(u.pathname)}catch{r.writeHead(400);return r.end()}
  if(p.endsWith('.html')){r.writeHead(301,{location:p.replace(/\/index\.html$/,'/').replace(/\.html$/,'')+u.search});return r.end()}
  let f=normalize(join(S,p.endsWith('/')?p+'index.html':/\.\w+$/.test(p)?p:p+'.html')),code=200;
  if(!f.startsWith(S)||!existsSync(f)||!statSync(f).isFile()){f=S+'404.html';code=404}
  const b=readFileSync(f),h={'content-type':T[f.split('.').pop()]||'application/octet-stream','accept-ranges':'bytes','cache-control':'no-cache'},g=code===200&&/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
  if(g){const a=+g[1],z=Math.min(g[2]?+g[2]:b.length-1,b.length-1);if(a>z){r.writeHead(416,{'content-range':`bytes */${b.length}`});return r.end()}r.writeHead(206,{...h,'content-range':`bytes ${a}-${z}/${b.length}`,'content-length':z-a+1});return r.end(b.subarray(a,z+1))}
  r.writeHead(code,{...h,'content-length':b.length});r.end(q.method==='HEAD'?undefined:b);
}).listen(PORT,'127.0.0.1',()=>console.log('http://localhost:'+PORT+'/'));
