// Rebuilds the moving portfolio strip and reviews on the homepage, the portfolio page, and every service, area, guide, about and contact page.
// Edit src/assets/gallery.json or dev/content/, then: npm run pages
import fs from 'fs';import{build,reviews,samplesBand}from'./inner.mjs';import{fileURLToPath}from'url';
const S=fileURLToPath(new URL('../src/',import.meta.url));
// The photos and everything we say about them live in src/assets/gallery.json, which Bella's guide searches too:
// f file, k group, c caption, a alt text, see what it shows, tip why it helps, facts short labels, tags search words, stone the stone's own colors, main one first, p and m the form choices, es Spanish.
const Q=JSON.parse(fs.readFileSync(S+'assets/gallery.json','utf8')),P=Q.map(q=>[q.f,q.k,q.c,q.a]);
const G=[['','All'],['k','Kitchens'],['b','Vanities'],['f','Fireplaces'],['c','Bars, steps and more']];
const dim=(f,d='work')=>{const b=fs.readFileSync(S+'assets/'+d+'/'+f+'.webp'),t=b.toString('latin1',12,16);return t==='VP8 '?[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]:t==='VP8L'?[(b.readUInt32LE(21)&16383)+1,(b.readUInt32LE(21)>>14&16383)+1]:[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]};
const reel='<div class="reel" role="group" aria-label="Portfolio photos"><div class="run">\n'+P.map(([f,,c,a])=>{const[w,h]=dim(f+'-s');return`  <button type="button" data-f="${f}"><img src="assets/work/${f}-s.webp" width="${w}" height="${h}" alt="${a}" loading="lazy" fetchpriority="low" draggable="false"><span>${c}</span></button>`}).join('\n')+'\n </div></div>';
const hold='<button class="hold" type="button"><svg class="pause" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h2.6v10H2zM7.4 1H10v10H7.4z"/></svg><svg class="play" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1l8 5-8 5z"/></svg><b style="font-weight:400">Pause</b></button>';
let h=fs.readFileSync(S+'index.html','utf8');
const put=(s,k,v)=>{const a=`<!--${k}-->`,b=`<!--/${k}-->`,i=s.indexOf(a),j=s.indexOf(b);if(i<0||j<0)throw Error('missing '+k);return s.slice(0,i+a.length)+v+s.slice(j)},cut=(k)=>{const a=`<!--${k}-->`,b=`<!--/${k}-->`;return h.slice(h.indexOf(a)+a.length,h.indexOf(b))};
h=put(h,'reel',reel+`\n <div class="foot">${hold}<a class="frame" href="portfolio/">See the full portfolio</a></div>`);
h=put(h,'reviews',reviews(3));h=put(h,'samples',samplesBand());
fs.writeFileSync(S+'index.html',h);
// Points a piece of the homepage at the right files from a page deeper in the site. here: the page's own address. own: the page has its own estimate form and reviews.
const up=(s,rel='../',here='portfolio',own=here!=='portfolio')=>s.replace(/(src|href)="(assets\/)/g,`$1="${rel}$2`).replace(/href="#(?!top"|content"|photos")([\w-]+)"/g,(m,id)=>own&&/^(estimate|reviews|questions|samples|mail|size)$/.test(id)?m:id==='contact'&&own?`href="${rel}contact-us/"`:`href="${rel}#${id}"`).replace(/href="(portfolio|about|contact-us|guides|areas-we-serve|free-stone-samples|[a-z-]+-(?:countertops|surrounds|tops|repair))\/([^"]*)"/g,(m,a,b)=>{const u=(a+'/'+b).replace(/\/$/,'');return`href="${rel}${a}/${b}"`+(u===here?' aria-current="page"':'')}).replace(/class="logo" href="#top" aria-label="[^"]*"/,`class="logo" href="${rel}" aria-label="Stone Bellisimo, home"`);
const page=`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Portfolio | Stone Bellisimo, Union City, NJ</title>
<meta name="description" content="Kitchens, vanities, fireplaces, bars and steps in stone, cut and installed by Stone Bellisimo of Union City, NJ.">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#000000">
<link rel="icon" href="../assets/favicon.png">
<link rel="preload" href="../assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/site.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a class="skip" href="#photos">Skip to the photos</a>
${up(cut('top')).replace('<header id="top">','<header id="top" class="on">')}
<main class="page">
<div class="pf"><h1>Portfolio</h1><p>Kitchens, vanities, fireplaces, bars and steps, all cut in our Union City shop. Tap any photo to see it full size, with what to notice about it.</p></div>
<div class="drift">${up(reel)}<div class="foot">${hold}</div></div>
<div class="sorts" id="photos" role="group" aria-label="Show">${G.map(([k,n],i)=>`<button type="button" data-k="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
<div class="grid">
${P.map(([f,k,c,a])=>` <button type="button" data-k="${k}" data-f="${f}"><img src="../assets/work/${f}.webp" alt="${a}" loading="lazy" width="1000" height="1000"><span>${c}</span></button>`).join('\n')}
</div>
<div class="close-cta"><h2>Have a room in mind?</h2><p>We’ll come measure it and give you the price in writing, free.</p><a class="frame" href="../#estimate">Get a free estimate</a></div>
</main>
${up(cut('end'))}
</body>
</html>
`;
fs.mkdirSync(S+'portfolio',{recursive:true});fs.writeFileSync(S+'portfolio/index.html',page);console.log(P.length,'photos, homepage and portfolio written, plus',build({S,up,cut,dim}),'more pages');
