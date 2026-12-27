// Rebuilds the moving portfolio strip on the homepage and the whole portfolio page from one photo list.
// Edit the list, then: node dev/pages.mjs
import fs from 'fs';import{fileURLToPath}from'url';
const S=fileURLToPath(new URL('../src/',import.meta.url));
// file, group, caption, description, in the homepage strip?
const P=[
['kitchen-brick','k','Kitchen with a brick wall','Stone island and counters in a kitchen with dark cabinets and a brick wall'],
['bar','c','Restaurant bar','Long veined stone bar with a thick mitered edge and blue stools'],
['vanity-waterfall','b','Waterfall-edge vanity','Waterfall-edge vanity with grey veining and a brass faucet'],
['fireplace-chandelier','f','Fireplace surround','Veined stone fireplace surround under a round chandelier'],
['kitchen-calacatta','k','Island with gold and grey veining','Kitchen island with gold and grey veining and an undermount sink'],
['outdoor-kitchen','c','Outdoor kitchen','Black stone outdoor kitchen with two grills beside a bridge'],
['island-quartzite','k','Green waterfall island','Green stone waterfall island with a gas cooktop'],
['vanity-vessel','b','Vanity with stone vessel sinks','Brown patterned stone vanity with round stone vessel sinks'],
['reception-waterfall','c','Reception desk','Stone reception desk with a waterfall edge and flowers'],
['kitchen-oak','k','White island, oak cabinets','White stone island in an oak kitchen'],
['fireplace-marble','f','Stepped fireplace surround','Stepped stone surround on a linear fireplace'],
['island-white','k','Island with grey veining','Large white island with flowing grey veining'],
['vanity-double','b','Double vanity','White stone double vanity with black faucets'],
['backlit-wall','k','Backlit stone wall','Backlit stone wall behind a cooktop in a grey kitchen'],
['steps','c','Stone steps','Three dark speckled stone steps outdoors'],
['island-exotic','k','Black and gold waterfall island','Black and gold stone waterfall island'],
['fireplace-white','f','White fireplace and hearth','White veined stone fireplace wall and hearth with a lit fire'],
['kitchen-veined','k','Counters with matching backsplash','White veined counters with a matching full-height backsplash']];
const G=[['','All'],['k','Kitchens'],['b','Vanities'],['f','Fireplaces'],['c','Bars, steps and more']];
const dim=f=>{const b=fs.readFileSync(S+'assets/work/'+f+'.webp'),t=b.toString('latin1',12,16);return t==='VP8 '?[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]:t==='VP8L'?[(b.readUInt32LE(21)&16383)+1,(b.readUInt32LE(21)>>14&16383)+1]:[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]};
const reel='<div class="reel" role="group" aria-label="Portfolio photos"><div class="run">\n'+P.map(([f,,c,a])=>{const[w,h]=dim(f+'-s');return`  <button type="button"><img src="assets/work/${f}-s.webp" width="${w}" height="${h}" alt="${a}" loading="lazy" draggable="false"><span>${c}</span></button>`}).join('\n')+'\n </div></div>';
const hold='<button class="hold" type="button"><svg class="pause" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1h2.6v10H2zM7.4 1H10v10H7.4z"/></svg><svg class="play" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1l8 5-8 5z"/></svg><b style="font-weight:400">Pause</b></button>';
let h=fs.readFileSync(S+'index.html','utf8');
const put=(s,k,v)=>{const a=`<!--${k}-->`,b=`<!--/${k}-->`,i=s.indexOf(a),j=s.indexOf(b);if(i<0||j<0)throw Error('missing '+k);return s.slice(0,i+a.length)+v+s.slice(j)},cut=(k)=>{const a=`<!--${k}-->`,b=`<!--/${k}-->`;return h.slice(h.indexOf(a)+a.length,h.indexOf(b))};
h=put(h,'reel',reel+`\n <div class="foot">${hold}<a class="frame" href="portfolio/">See the full portfolio</a></div>`);
fs.writeFileSync(S+'index.html',h);
const up=s=>s.replace(/(src|href)="assets\//g,'$1="../assets/').replace(/href="#(?!top)([\w-]+)"/g,'href="../#$1"').replace(/href="portfolio\/"/g,'href="./" aria-current="page"').replace(/class="logo" href="#top" aria-label="[^"]*"/,'class="logo" href="../" aria-label="Stone Bellisimo, home"');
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
<div class="pf"><h1>Portfolio</h1><p>Kitchens, vanities, fireplaces, bars and steps, all cut in our Union City shop. Tap any photo to see it full size.</p></div>
<div class="drift">${up(reel)}<div class="foot">${hold}</div></div>
<div class="sorts" id="photos" role="group" aria-label="Show">${G.map(([k,n],i)=>`<button type="button" data-k="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
<div class="grid">
${P.map(([f,k,c,a])=>` <button type="button" data-k="${k}"><img src="../assets/work/${f}.webp" alt="${a}" loading="lazy" width="1000" height="1000"><span>${c}</span></button>`).join('\n')}
</div>
<div class="close-cta"><h2>Have a room in mind?</h2><p>We’ll come measure it and give you the price in writing, free.</p><a class="frame" href="../#estimate">Get a free estimate</a></div>
</main>
${up(cut('end'))}
</body>
</html>
`;
fs.mkdirSync(S+'portfolio',{recursive:true});fs.writeFileSync(S+'portfolio/index.html',page);console.log(P.length,'photos, both pages written');
