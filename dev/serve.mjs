// The site on this Mac, served the way the live host does it: addresses without .html, and videos that can skip. node dev/serve.mjs [port]
import http from 'http';import{readFileSync,existsSync,statSync}from'fs';import{fileURLToPath}from'url';import{join,normalize}from'path';
const S=fileURLToPath(new URL('../src/',import.meta.url)),PORT=+(process.argv[2]||process.env.PORT||8802);
// Calls from the page: put BELLA_PREVIEW_AGENT=agent_... in a file named .env (never committed) to reach her test voice agent. Without it the call button says to phone her.
let VOICE='';try{VOICE=/^BELLA_PREVIEW_AGENT=(\S+)/m.exec(readFileSync(new URL('../.env',import.meta.url),'utf8'))?.[1]||''}catch{}
const T={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',webp:'image/webp',avif:'image/avif',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',mp4:'video/mp4',woff2:'font/woff2',ics:'text/calendar',pdf:'application/pdf'};
// Preview only: reviews come from the live site's public feed; the form and the chat never leave this Mac.
let rv,rt=0;const J=(r,c,o)=>{r.writeHead(c,{'content-type':'application/json'});r.end(typeof o==='string'?o:JSON.stringify(o))};
async function api(q,r){const p=q.url.split('?')[0];
  if(p==='/api/google-reviews'){try{if(!rv||Date.now()-rt>9e5){const x=await fetch('https://stonebellisimollc.com'+p);if(!x.ok)throw 0;rv=await x.text();rt=Date.now()}return J(r,200,rv)}catch{return J(r,502,{})}}
  if(p==='/api/contact'&&q.method==='POST'){q.resume();return q.on('end',()=>J(r,200,{success:true,preview:true}))}
  if(p.startsWith('/api/chat/')){q.resume();return q.on('end',()=>J(r,503,{message:'I don’t have that one here. This is a preview, so I can only use what’s on the page. Call 201.553.1919 and the team will know.'}))}
  J(r,404,{})}
http.createServer((q,r)=>{
  if(q.url.startsWith("/api/"))return api(q,r);
  let u,p;try{u=new URL(q.url,'http://x');p=decodeURIComponent(u.pathname)}catch{r.writeHead(400);return r.end()}
  if(p.endsWith('.html')){r.writeHead(301,{location:p.replace(/\/index\.html$/,'/').replace(/\.html$/,'')+u.search});return r.end()}
  if(!p.endsWith('/')&&existsSync(join(S,p,'index.html'))){r.writeHead(301,{location:p+'/'+u.search});return r.end()}
  let f=normalize(join(S,p.endsWith('/')?p+'index.html':/\.\w+$/.test(p)?p:p+'.html')),code=200;
  if(!f.startsWith(S)||!existsSync(f)||!statSync(f).isFile()){f=S+'404.html';code=404}
  let b=readFileSync(f);if(VOICE&&f.endsWith('.html'))b=Buffer.from(b.toString().replace('</head>',`<script>window.SB_VOICE=${JSON.stringify(VOICE)}</script>\n</head>`));const h={'content-type':T[f.split('.').pop()]||'application/octet-stream','accept-ranges':'bytes','cache-control':'no-cache'},g=code===200&&/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');
  if(g){const a=+g[1],z=Math.min(g[2]?+g[2]:b.length-1,b.length-1);if(a>z){r.writeHead(416,{'content-range':`bytes */${b.length}`});return r.end()}r.writeHead(206,{...h,'content-range':`bytes ${a}-${z}/${b.length}`,'content-length':z-a+1});return r.end(b.subarray(a,z+1))}
  r.writeHead(code,{...h,'content-length':b.length});r.end(q.method==='HEAD'?undefined:b);
}).listen(PORT,'127.0.0.1',()=>console.log('http://localhost:'+PORT+'/'));
