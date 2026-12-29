// The showroom on the homepage and the walk behind it.
// The homepage itself is only pictures: one of the room, and one of the counters for each stone, laid over it. A picture is shown only once it is all there, at full sharpness,
// so nothing is ever seen blurred. The 3D model, and the code that draws it, come in later
// (in the background on a good connection, otherwise when someone asks to look around), so nothing on the page ever waits for them.
import {Plan} from './plan.js';
import {sideSamples,onSide} from './side.js';
const B=new URL('./',import.meta.url).href,root=document.documentElement,door=document.querySelector('.door'),$=s=>door.querySelector(s);
const roll=$('.roll'),len=$('.len'),stage=$('.stage'),canvas=$('canvas'),head=document.querySelector('header'),qs=new URLSearchParams(location.search),test=qs.get('t');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=innerWidth<=860,upright=()=>innerWidth<=innerHeight;let THREE;/* arrives with the model */
// The one path, in Blender metres: [walk 0-1, camera xyz, look-at xyz]. It starts at the opening view and passes every place in SPOTS.
const tall=upright(),TOP=tall?(innerHeight<760?-.12:.27):.72; // on a phone held upright, look further down so the counter sits above the words
const START=[[-3.5,.4,1.64],[-3.47,3.4,tall?.12:.86]],COUNTER=[[-3.4,1.42,1.64],[-3.4,3.45,TOP]],RACKS=[[-3.15,2.15,1.64],[-1.5,.5,1.34]];
const PATH=[[0,...START],...(small?[]:[[.1,...START]]),[.38,...COUNTER],[.5,...COUNTER],[.88,...RACKS],[1,...RACKS]];
// Where a visitor can go, how far along the path it is, the words that show there, and where its marker floats
const SPOTS={showroom:{t:0},island:{t:.44,name:'Try a stone',pin:[-3.4,3.4,1.12]},racks:{t:.94,name:'Samples',pin:[-1.62,.75,1.05]}};
// The stops under the picture: name, how far along the path, and which words show there
const RACK=0,PICK=1,STOPS=[['Counter',0,PICK],['Samples',.94,RACK]],CUTS=[.69];
// What the counter changes through when someone first walks in: a few stones that look nothing like each other, each fading into the next, and the one it settles on.
const SPIN=['night','taupe','midnight'],LAND='gold';
/* indoors the baked light is held down a little, so the sun from the door and windows stands out the way it does to a camera */const ROOMLIGHT=.54,EXPO=.86,VIEWLIGHT=6.4,wait=ms=>new Promise(r=>setTimeout(r,ms));
const v=a=>({x:a[0],y:a[2],z:-a[1]}),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),PI=Math.PI,near=a=>a-2*PI*Math.round(a/2/PI);
const aim=(p,l)=>{const a=v(p),b=v(l),d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z};return{p:a,yaw:Math.atan2(-d.x,-d.z),pitch:Math.atan2(d.y,Math.hypot(d.x,d.z))}};
const track=PATH.map(([t,p,l])=>({t,...aim(p,l)}));for(let i=1;i<track.length;i++)track[i].yaw=track[i-1].yaw+near(track[i].yaw-track[i-1].yaw);
function hermite(get,i,u){const n=track.length,k=j=>track[Math.max(0,Math.min(n-1,j))],a=k(i),b=k(i+1),h=b.t-a.t,m=j=>{if(j<=0||j>=n-1)return 0;const x=k(j-1),y=k(j+1),s1=(get(k(j))-get(x))/(k(j).t-x.t),s2=(get(y)-get(k(j)))/(y.t-k(j).t);return s1*s2<=0?0:2*s1*s2/(s1+s2)},u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*get(a)+(u3-2*u2+u)*h*m(i)+(-2*u3+3*u2)*get(b)+(u3-u2)*h*m(i+1)}
function pose(t){let i=0;while(i<track.length-2&&t>track[i+1].t)i++;const u=cl((t-track[i].t)/(track[i+1].t-track[i].t)),g=f=>hermite(f,i,u);return{x:g(k=>k.p.x),y:g(k=>k.p.y),z:g(k=>k.p.z),yaw:g(k=>k.yaw),pitch:g(k=>k.pitch)}}
// How wide the view is: wider on a phone held upright
const lensAt=()=>upright()?76:58;

/* the tour's controls work before the model is in */
let cur=0,inside=false,leaving=false,live=null,spun=false,spin=0,auto=0,stone=0,free=null,go=null,mix=null,led=false,near4=false,forced=0,ty=0,tp=0,ly=0,lp=0;const says=[...door.querySelectorAll('.says li')],stops=$('.stops'),span=()=>roll.scrollHeight-roll.clientHeight;
const want=()=>test!==null?+test:leaving?1:inside?cl(roll.scrollTop/Math.max(1,span())):0;
let gliding=0;function glide(t,ms){cancelAnimationFrame(auto);gliding=performance.now()+(calm?0:ms||0)+250;const a=roll.scrollTop,b=t*span(),s=performance.now();if(calm||!ms){roll.scrollTop=b;return}(function f(n){const u=cl((n-s)/ms),e=u<.5?2*u*u:1-(2-2*u)**2/2;roll.scrollTop=a+(b-a)*e;if(u<1&&inside&&!free)auto=requestAnimationFrame(f)})(s)}
for(const e of['wheel','touchstart','pointerdown'])roll.addEventListener(e,()=>cancelAnimationFrame(auto),{passive:true});
stops.replaceChildren(...STOPS.map(([l,t,li])=>{const b=document.createElement('button');b.type='button';b.textContent=l;b.dataset.li=li;b.onclick=()=>{hush();ty=tp=0;free?rejoin(t):glide(t,900+3200*Math.abs(t-want()))};return b}));
let part=-1,hush=()=>{forced=0};
function show(t){let n;if(led)n=near4?PICK:-1;else if(free)n=forced||near4?PICK:-1;else n=STOPS[CUTS.filter(c=>t>=c).length][2];
 const at=free?zone(free):n,key=n*10+at;if(key===part)return;part=key;says.forEach((l,i)=>{l.classList.toggle('is',i===n);l.inert=i!==n});for(const b of stops.children)b.setAttribute('aria-current',+b.dataset.li===at)}
const zone=p=>near4?PICK:p.y>4.2?-1:p.y<2.6&&Math.hypot(p.x+1.6,p.y-.9)<2.3?RACK:PICK;
const rest=()=>[...document.querySelectorAll('main>*,footer')].filter(e=>e!==door);let back;
function open(push=true){if(inside||door.classList.contains('flat'))return;settle();inside=true;pull1=0;back=document.activeElement;scrollTo(0,0);door.classList.add('in');root.classList.add('touring');head.classList.add('on');window.__lenis?.stop();rest().forEach(e=>e.inert=true);if(push)history.pushState({tour:1},'','#tour');roll.scrollTop=0;roll.focus({preventScroll:true});load();part=-1;show(0);hint();live?.kick();mark()}
/** pop: the browser's Back button did it. down: they scrolled out of the far end, so carry on down the page. */
function close(pop,down){if(!inside)return;inside=false;if(led)spin++;halt();free=mix=null;ty=tp=0;led=false;forced=0;keys.clear();door.classList.remove('free','led');dispatchEvent(new Event('sb-tour-close'));cancelAnimationFrame(auto);door.classList.remove('in');root.classList.remove('touring');window.__lenis?.start();rest().forEach(e=>e.inert=false);roll.scrollTop=0;if(!pop)history.replaceState(null,'',location.pathname+location.search);dispatchEvent(new Event('scroll'));busy(false);out.classList.remove('is');
 if(down&&live){/* the last thing they saw scrolls away like any other picture on the page */leaving=true;door.classList.add('leaving');clearTimeout(leaveT);leaveT=setTimeout(settle,calm?60:1500)}else settle();
 if(down){const y=door.getBoundingClientRect().bottom+scrollY-head.getBoundingClientRect().bottom+1;calm||!window.__lenis?scrollTo({top:y,behavior:calm?'instant':'smooth'}):window.__lenis.scrollTo(y,{duration:1.15,force:true})}else back?.focus?.({preventScroll:true})}
let asked='';let leaveT=0;function settle(){clearTimeout(leaveT);leaving=false;door.classList.remove('leaving');cur=0;view0();show(0);mark()}
/* scrolling past either end leaves the tour: down past the shop carries on down the page, up past the counter goes back to the top of it */
const out=$('.onward');let pull1=0,pullT=0,touchY=null;const atEnd=()=>roll.scrollTop>=span()-2&&cur>.985,atTop=()=>roll.scrollTop<=1&&cur<.012;
function tug(d,need){if(!inside||led||free||!live)return false;if(!(d>0?atEnd():atTop())){pull1=0;return false}if(Math.sign(d)!==Math.sign(pull1))pull1=0;pull1+=d;clearTimeout(pullT);pullT=setTimeout(()=>{pull1=0;out.style.setProperty('--p',0)},700);out.style.setProperty('--p',Math.min(1,Math.abs(pull1)/need));if(Math.abs(pull1)<need)return false;pull1=0;out.style.setProperty('--p',0);d>0?close(false,true):close();return true}
roll.addEventListener('wheel',e=>{tug(e.deltaY*(e.deltaMode===1?30:e.deltaMode===2?innerHeight:1),420)},{passive:true});
roll.addEventListener('touchstart',e=>{touchY=e.touches.length===1?e.touches[0].clientY:null;pull1=0},{passive:true});
roll.addEventListener('touchmove',e=>{if(touchY===null)return;const y=e.touches[0].clientY,d=touchY-y;touchY=y;tug(d,90)},{passive:true});
roll.addEventListener('keydown',e=>{if(e.target!==roll||e.metaKey||e.ctrlKey||e.altKey)return;const d=e.code==='PageDown'||e.code==='End'||e.code==='Space'&&!e.shiftKey?1:e.code==='PageUp'||e.code==='Home'||e.code==='Space'?-1:0;if(d&&tug(d*500,420))e.preventDefault()});
/** The line at the bottom that says the page goes on. */
function onward(t){const n=inside&&!led&&!free&&live?t>.975?1:0:0;if(out._n!==n){out._n=n;out.classList.toggle('is',!!n)}}
/** Up to the counter by the wall, with the stones to pick from: it changes along with the others. */
function toSide(){forced=1;/* the samples land beside the grid, or above it on a phone */travel(upright()?{x:-1.72,y:3.62,yaw:-1.55,pitch:-.7}:{x:-1.72,y:3.05,yaw:-1.02,pitch:-.4},()=>{forced=1})}
$('.walk').onclick=()=>open();$('.leave').onclick=()=>close();
addEventListener('keydown',e=>{if(e.key==='Escape'&&inside&&!document.querySelector('.chat.open,dialog[open],header.open'))close()});
addEventListener('popstate',()=>{if(location.hash==='#tour')open(false);else close(true)});
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;if(a.hash==='#tour'&&a.pathname===location.pathname){e.preventDefault();open()}else if(inside&&a.getAttribute('href').startsWith('#'))close()},true);
$('.use').onclick=()=>{const s=STONES[stone],m=document.querySelector('#fm'),o=document.querySelector('#fo');if(m)m.value=s.kind;if(o){const l='Stone I liked in the walkthrough: ';o.value=(o.value.split('\n').filter(x=>!x.startsWith(l)).join('\n')+'\n'+l+title(s)).trim()}close();document.querySelector('header .est-link').click()};
const title=s=>s.name+(s.ask?` (like ${s.ask})`:'');

/* walking freely: W A S D or arrows to move, Q and E (or left and right arrows) to turn, Shift to hurry */
const keys=new Set(),plan=new Plan(),MOVE={KeyW:1,KeyS:1,KeyA:1,KeyD:1,KeyQ:1,KeyE:1,ArrowUp:1,ArrowDown:1,ArrowLeft:1,ArrowRight:1},typing=e=>e.target.closest?.('input,textarea,select,[contenteditable]');
let here={x:START[0][0],y:START[0][1],h:1.65,yaw:0,pitch:0};
addEventListener('keydown',e=>{/* from the homepage, only the letters step in: the arrows still scroll the page */if(!inside&&(!/^Key[WASD]$/.test(e.code)||scrollY>innerHeight*.3||door.classList.contains('flat')||document.querySelector('.chat.open,header.open')))return;if(!MOVE[e.code]||e.metaKey||e.ctrlKey||e.altKey||typing(e)||document.querySelector('dialog[open]')||!plan.ready&&live)return;if(e.code.startsWith('Arrow')&&e.target.closest?.('.swatches'))return;e.preventDefault();open();dispatchEvent(new CustomEvent('sb-self',{detail:'move'}));loose();halt();keys.add(e.code)});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
function loose(){if(free)return;cancelAnimationFrame(auto);free={...here,vx:0,vy:0};ty=tp=ly=lp=0;door.classList.add('free');quiet()}
/** Walk around everything in the way to a spot, then face where it says. */
/** Stop a walk that is under way, and tell whoever asked for it. */
function halt(){const g=go;go=null;g?.drop?.()}
function travel(to,done,drop){if(!plan.ready){drop?.();return}loose();halt();if(calm){Object.assign(free,to);go=null;mix=null;done?.();return}const path=plan.route(free,to);let L=0;for(let i=1;i<path.length;i++)L+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);go={path,L,s:0,v:0,top:Math.max(1.7,Math.min(4.6,L/3)),to,done,drop}}
/** From free walking back onto the tour. */
function rejoin(t){const k=pose(t),back=()=>{const f={...here};free=go=null;door.classList.remove('free');cancelAnimationFrame(auto);roll.scrollTop=t*span();cur=t;mix=calm?null:{from:f,t:performance.now(),ms:700}};travel({x:k.x,y:-k.z,yaw:k.yaw,pitch:k.pitch},back)}
/** The point on the path nearest to where they stand, preferring the way they are already facing. */
function nearest(p){let b=0,d=1e9;for(let t=0;t<=1;t+=.005){const k=pose(t),q=Math.hypot(k.x-p.x,-k.z-p.y)+.25*Math.abs(near(k.yaw-p.yaw));if(q<d){d=q;b=t}}return b}
let parked=null;/* scrollTop is kept at the nearest point of the path while they wander, so the first scroll carries on from there */
function park(t){parked=Math.round(t*span());roll.scrollTop=parked}
function onPath(){if(!free||led)return;const t=cl(roll.scrollTop/Math.max(1,span())),k=pose(t),far=Math.hypot(k.x-free.x,-k.z-free.y);if(far>1.6&&!calm){if(!go||go.back!==1){const n=nearest(free);travel({x:pose(n).x,y:-pose(n).z,yaw:pose(n).yaw,pitch:pose(n).pitch},()=>take(n));if(go)go.back=1}return}take(t)}
function take(t){const f={...here};free=go=null;keys.clear();door.classList.remove('free');cur=t;roll.scrollTop=t*span();mix=calm?null:{from:f,t:performance.now(),ms:650}}
let drag0=null;roll.addEventListener('wheel',e=>{if(free&&!led&&Math.abs(e.deltaY)>2)onPath()},{passive:true});roll.addEventListener('touchstart',e=>{drag0=[e.touches[0].clientX,e.touches[0].clientY];/* so a swipe carries on from where Bella has them standing */if(led&&live)park(nearest(here))},{passive:true});roll.addEventListener('touchmove',e=>{if(!drag0||!live)return;const x=Math.abs(e.touches[0].clientX-drag0[0]),y=Math.abs(e.touches[0].clientY-drag0[1]);if(y<=14||y<=1.4*x)return;/* walking on by hand while she leads: she pauses, and the walk is theirs */if(led){SBTour.lead(false);halt();dispatchEvent(new CustomEvent('sb-self',{detail:'swipe'}))}if(free)onPath()},{passive:true});
const tip=$('.hint');let tipT=0;function hint(){tip.classList.add('is');clearTimeout(tipT);tipT=setTimeout(quiet,14000)}function quiet(){clearTimeout(tipT);tipT=setTimeout(()=>tip.classList.remove('is'),2500)}
const note=$('.note3d');let noteT=0;function tell(t){note.textContent=t;note.classList.add('is');clearTimeout(noteT);noteT=setTimeout(()=>note.classList.remove('is'),6500)}

/* the model: loads after the page has, so the photo and text never wait for it */
let arrive;const ready=new Promise(r=>arrive=r);let begun=false;
/* files: each is asked for once, and can be fetched long before it is used */
const got={},far={};function pull(n){return got[n]||(got[n]=(async()=>{const s=far[n]=[0,3e5],r=await fetch(B+'3d/'+n,{priority:inside?'high':'low'});if(!r.ok)throw Error(n+' '+r.status);s[1]=+r.headers.get('content-length')||s[1];const rd=r.body.getReader(),c=[];for(;;){const{done,value}=await rd.read();if(done)break;c.push(value);s[0]+=value.length;tick()}s[1]=s[0];return new Blob(c)})().catch(e=>{delete got[n];throw e}))}
/* phones, and slow connections, get the smaller of the two light pictures */
const conn=navigator.connection,slowNet=()=>{if(conn?.saveData)return true;/* timed on the picture of the room, which has only just come in; the browser's own guess if it was already here */const e=performance.getEntriesByType('resource').find(e=>/view\/[dp](-s)?\.(avif|webp)/.test(e.name));return e&&e.encodedBodySize>2e4&&e.transferSize>e.encodedBodySize*.5?e.encodedBodySize*8/Math.max(1,e.responseEnd-e.responseStart)<3500:!!conn&&(/2g|3g/.test(conn.effectiveType||'')||conn.downlink<2.5)},weak=(navigator.deviceMemory||8)<4||(navigator.hardwareConcurrency||8)<4;
let q='';const FILES=()=>['room.glb',`light-ext${q}.webp`,`light-show${q}.webp`,`outside${q}.webp`,'env-show.webp','floor.webp','medallion.webp','border.webp'];
/** Show that the visitor is waiting for the room, and how far along it is. */
let waiting=false;const bar=$('.load');function tick(){if(!waiting)return;let a=0,b=0;for(const n of FILES()){const s=far[n]||[0,3e5];a+=s[0];b+=s[1]}bar.lastElementChild.style.setProperty('--p',Math.min(.96,a/b))}
function busy(on){if(waiting===on)return;waiting=on;door.classList.toggle('loading',on);if(on)tick()}
function load(){if(inside&&!live&&!door.classList.contains('flat'))busy(true);if(begun)return;begun=true;q=small||slowNet()?'-m':'';start().catch(fail)}
function fail(e){console.error('walkthrough',e);busy(false);door.classList.add('flat');if(inside)close();arrive()}
for(const b of[$('.walk'),$('.guide')])for(const e of['pointerenter','touchstart','focus'])b.addEventListener(e,()=>load(),{passive:true,once:true});
addEventListener('resize',()=>{if(!inside)mark()});

/* the stones, on pictures. The strip holds the counter with each stone, small; the full picture of one comes in when it stays. */
let STONES=[];const VIEW={d:[0.0, 31.9444, 100.0, 68.0556],p:[10.7143, 25.0, 89.2857, 38.0952]},still=$('.still'),slab=$('.full'),box=$('.swatches'),tiles=[],now=$('.now'),byKey=k=>STONES.findIndex(s=>s.k===k),side=upright()?'p':'d';
['left','top','width','height'].forEach((k,i)=>slab.style[k]=VIEW[side][i]+'%');
/* each stone's picture is asked for once. The size follows the screen, and the kind follows what the browser chose for the room. */
const pics={};function picOf(k,rush){return pics[k]||(pics[k]=(async()=>{await $('.poster').decode().catch(()=>{});const im=new Image,u=$('.poster').currentSrc;im.alt='';im.fetchPriority=rush?'high':'auto';im.src=`${B}3d/view/${side}-${k}`+(/avif/.test(u)?/-s\.avif/.test(u)?'-s.avif':'.avif':'.webp');await im.decode();return im})().catch(e=>{delete pics[k];throw e}))}
/** Put a stone on the pictured counter. The one that is there stays until the new one is ready, then the new one fades in over it. */
let brush=0;async function paint(i,ms=380){const me=++brush;let im=null;const slow=setTimeout(()=>tiles[i]?.classList.add('wait'),180);try{if(i)im=await picOf(STONES[i].k,true)/* the first stone is the picture of the room itself */}catch{return}finally{clearTimeout(slow);tiles[i]?.classList.remove('wait')}
 if(me!==brush)return;const old=[...slab.children].filter(x=>x!==im),t={duration:calm?0:ms,easing:'ease-in-out',fill:'both'};for(const x of[...old,...(im?[im]:[])])for(const a of x.getAnimations())a.commitStyles?.();
 if(im){if(im.parentNode!==slab)im.style.opacity=0;slab.append(im)}const f=im?im.animate([{opacity:im.style.opacity||0},{opacity:1}],t):null,o=im?[]:old.map(x=>x.animate([{opacity:x.style.opacity||1},{opacity:0}],t));await Promise.all([f,...o].filter(Boolean).map(a=>a.finished.catch(()=>{})));
 if(me===brush){if(im)im.style.opacity=1;for(const x of old){x.getAnimations().forEach(a=>a.cancel());x.remove()}}}
/* on a phone one button stands in for the whole grid: it shows the stone that is on now, and opens every stone full screen */
const pickBtn=$('.pickbtn');function badge(i){const t=pickBtn.firstChild;if(!STONES[i])return;t.style.backgroundImage=`url(${B}3d/view/swatches.webp)`;t.style.backgroundSize=STONES.length*100+'% 100%';t.style.backgroundPosition=i/(STONES.length-1)*100+'% 0';pickBtn.querySelector('small').textContent=STONES[i].name}
function aimAt(i,smooth){badge(i);tiles.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));const b=tiles[i];/* the row only: scrollIntoView would drag the page back up */box.scrollTo({left:b.offsetLeft-box.clientWidth/2+b.offsetWidth/2,behavior:smooth&&!calm?'smooth':'auto'})}
async function pick(i,quietly,own){if(!own)spin++;if(!quietly)spun=true;stone=i;const s=STONES[i];if(quietly){badge(i);tiles.forEach((b,n)=>b.setAttribute('aria-pressed',n===i))}else aimAt(i,true);
 now.replaceChildren(Object.assign(document.createElement('b'),{textContent:s.name+'.'}),` ${s.kind}. `+(s.own?s.like+'.':s.ask?`On our racks, ask for ${s.ask}.`:'Ask to see slabs like this one.')+' ',Object.assign(document.createElement('span'),{textContent:'Every slab is a little different.'}));
 paint(i);if(live){const t=await live.tex(i);if(stone!==i)return;live.wear(i,t)}if(!quietly)dispatchEvent(new CustomEvent('sb-stone',{detail:s}))}
/* the shuffle: a few stones, each fading into the next, so it is plain that the counter can be changed. It plays once per visit, and any choice of their own ends it.
   It never waits on a slow line: if the next picture isn't there yet it goes straight to the last one. */
async function shuffle(land){const end=byKey(land||LAND);if(calm){spun=true;await pick(end,false,true);return true}spun=true;const me=++spin,box4=$('.choose'),real=()=>live&&(inside||test!==null),run=SPIN.map(byKey).filter(i=>i>=0&&i!==end&&i!==stone);now.setAttribute('aria-live','off');box4.classList.add('spinning');
 for(const i of run){const k=STONES[i].k;if(real()){const t=await live.tex(i);if(me!==spin)break;live.wear(i,t);paint(i,0)}else{const ok=await Promise.race([picOf(k).then(()=>1,()=>0),wait(900)]);if(me!==spin)break;if(!ok)break;paint(i,460)}
  if(!near4)break;stone=i;aimAt(i,true);now.replaceChildren(Object.assign(document.createElement('b'),{textContent:STONES[i].name+'.'}));await wait(real()?620:780);if(me!==spin)break}
 now.setAttribute('aria-live','polite');box4.classList.remove('spinning');if(me!==spin)return false;await pick(end,false,true);if(me===spin){box4.classList.add('landed');setTimeout(()=>box4.classList.remove('landed'),2600)}return me===spin}
let sheet;pickBtn.onclick=()=>{hush();if(!STONES.length)return;spin++;$('.choose').classList.remove('spinning');now.setAttribute('aria-live','polite');(sheet||(sheet=picker())).show()};
/** Every stone, full screen, for phones: the counter stays in view at the top and changes with each tap, so stones can be compared without going back and forth. */
function picker(){const D=document.createElement('dialog'),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};D.className='pk';D.setAttribute('aria-label','Choose your stone');D.setAttribute('data-lenis-prevent','');
 D.innerHTML='<div class="hd"><h2>Choose your stone</h2><button class="x" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="pv" aria-hidden="true"><div class="sq"><img alt=""><i></i></div></div><div class="fl" role="group" aria-label="Type of stone"></div><div class="gr" role="group" aria-label="Stones"></div><div class="ft"><p aria-live="polite"><b></b><span></span></p><div><button class="ok" type="button">Done</button><a class="sm" href="free-stone-samples/">Mail me free samples<small>Projects of 100+ sq ft</small></a></div></div>';
 const q=s=>D.querySelector(s),gr=q('.gr'),fl=q('.fl'),lay=q('.pv i'),base=q('.pv img'),kinds=['All',...new Set(STONES.map(s=>s.kind))],cards=[];let turn=0,back=false;['left','top','width','height'].forEach((k,i)=>lay.style[k]=VIEW.p[i]+'%');
 base.src=side==='p'?$('.poster').currentSrc:`${B}3d/view/p-s.avif`;
 STONES.forEach((s,i)=>{const b=el('button'),im=el('img');b.type='button';im.alt='';im.width=640;im.height=480;im.loading=i<8?'eager':'lazy';im.decoding='async';im.src=`${B}../assets/stones/${s.k}.webp`;b.append(im,el('b','',s.name),el('small','',s.kind));b.onclick=()=>{set(i);pick(i);chose(i)};cards.push(b);gr.append(b)});
 kinds.forEach((k,n)=>{const b=el('button','',k);b.type='button';b.setAttribute('aria-pressed',!n);b.onclick=()=>{[...fl.children].forEach(x=>x.setAttribute('aria-pressed',x===b));cards.forEach((c,i)=>c.hidden=k!=='All'&&STONES[i].kind!==k);gr.scrollTop=0;fl.scrollTo({left:b.offsetLeft-20,behavior:calm?'auto':'smooth'})};fl.append(b)});
 async function set(i){const s=STONES[i],me=++turn;cards.forEach((c,n)=>c.setAttribute('aria-pressed',n===i));q('.ft b').textContent=s.name;q('.ft span').textContent=s.own?s.like:s.ask?`Ask for ${s.ask}`:'Ask to see slabs like this one';q('.sm').href='free-stone-samples/?stones='+s.k;
  let im=null;if(i||side!=='p')try{im=(await picOf(s.k,true)).cloneNode()}catch{return}if(me!==turn)return;if(side!=='p')return;const old=[...lay.children];if(im){lay.append(im);await im.animate([{opacity:0},{opacity:1}],{duration:calm?0:280,easing:'ease-in-out'}).finished.catch(()=>{})}else await Promise.all(old.map(o=>o.animate([{opacity:1},{opacity:0}],{duration:calm?0:280,fill:'forwards'}).finished.catch(()=>{})));old.forEach(o=>o.remove())}
 const shut=()=>D.close();q('.x').onclick=shut;q('.ok').onclick=shut;
 D.addEventListener('close',()=>{root.classList.remove('picking');if(!inside)window.__lenis?.start();if(!back&&history.state?.pick)history.back();back=false;pickBtn.focus({preventScroll:true})});
 // the phone's own Back button closes it
 addEventListener('popstate',e=>{if(D.open){back=true;D.close();e.stopImmediatePropagation()}},true);
 return{show(){history.pushState({...history.state,pick:1},'');window.__lenis?.stop();root.classList.add('picking');D.parentNode||document.body.append(D);D.showModal();set(stone);const c=cards[stone];const r=c.getBoundingClientRect(),g=gr.getBoundingClientRect();if(r.bottom>g.bottom||r.top<g.top)gr.scrollTop+=r.top-g.top-2;q('.x').focus({preventScroll:true})}}}
const stones=(async()=>{if(!calm&&test===null&&!qs.has('s'))[...SPIN,LAND].forEach((k,i)=>picOf(k,i<2).catch(()=>{}));const list=await fetch(B+'3d/stone/stones.json').then(r=>r.json());
 // "ask" is the closest name on our own racks; the pictures are open-license photos of similar stone, except the two filmed in the shop
 STONES=list.map(s=>({...s,ask:/^(Photographed|The slab)/.test(s.like)?'':s.like,own:/^(Photographed|The slab)/.test(s.like)}));
 STONES.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.style.backgroundImage=`url(${B}3d/view/swatches.webp)`;b.style.backgroundSize=STONES.length*100+'% 100%';b.style.backgroundPosition=i/(STONES.length-1)*100+'% 0';b.setAttribute('aria-label',s.name+', '+s.kind);b.title=s.name;b.onclick=()=>{pick(i);chose(i)};for(const e of['pointerenter','focus','touchstart'])b.addEventListener(e,()=>i&&picOf(s.k).catch(()=>{}),{passive:true,once:true});tiles.push(b);box.append(b)});
 /* the last square of the grid walks over to the racks */const more=document.createElement('button');more.type='button';more.className='racks';more.textContent='More samples';more.onclick=()=>{if(led)return dispatchEvent(new Event('sb-more'));open();hush();visit('racks')};box.append(more);
 await $('.poster').decode().catch(()=>{});await pick(+(qs.get('s')||0),true);door.classList.add('dressed')})();
stones.catch(e=>console.error('stones',e));
/* a small marker floats over each place you can go from here */
const pins=Object.entries(SPOTS).filter(([,s])=>s.pin).map(([n,s])=>{const b=document.createElement('button');b.type='button';b.className='spot';b.innerHTML='<i></i><span></span>';b.lastChild.textContent=s.name;b.onclick=()=>{open();hush();dispatchEvent(new Event('sb-self'));visit(n)};$('.pins').append(b);return{b,n,s}});
/** Where a point in the room lands on the screen, from -1 to 1 each way. */
function spotAt(p,a){const P=here,s=Math.sin(P.yaw),c=Math.cos(P.yaw),dx=p[0]-P.x,dy=p[1]-P.y,up=p[2]-P.h,f=-s*dx+c*dy,d=f*Math.cos(P.pitch)+up*Math.sin(P.pitch),k=1/Math.tan(P.fov*PI/360)*(live&&inside?1:Math.max(1,a/(upright()?1:2.2)));return{x:(c*dx+s*dy)/d*k/a,y:(up*Math.cos(P.pitch)-f*Math.sin(P.pitch))/d*k,ok:d>.05}}
function mark(){const W=stage.clientWidth,H=stage.clientHeight,on=!led&&performance.now()>gliding&&!leaving,top=head.getBoundingClientRect().bottom+8,put=[];for(const{b,s}of pins){let ok=on&&Math.hypot(s.pin[0]-here.x,s.pin[1]-here.y)>(s.gap||2.2);if(ok){const q=spotAt(s.pin,W/H);const x=(q.x+1)/2*W,y=(1-q.y)/2*H;ok=q.ok&&x>30&&x<W-142&&y>top&&y<H-150&&!(inside&&x>W-330&&y<top+(W>860?0:70))/* clear of the edge, of Leave the tour on small screens, and of each other */&&!put.some(p=>Math.abs(p[0]-x)<130&&Math.abs(p[1]-y)<40);if(ok)put.push([x,y]);if(ok)b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}if(b._on!==ok){b._on=ok;b.classList.toggle('on',ok);b.tabIndex=ok?0:-1}}}
function view0(){const k=pose(0);here={x:k.x,y:-k.z,h:k.y,yaw:k.yaw,pitch:k.pitch,fov:lensAt()};near4=true}
view0();
/* clicking or dragging the picture on the homepage steps into it */
{let d=null;stage.addEventListener('pointerdown',e=>{d=inside||e.button||e.target.closest('button,a')?null:[e.clientX,e.clientY,e.timeStamp];if(d)load()});
 stage.addEventListener('pointermove',e=>{if(d&&!inside&&e.pointerType==='mouse'&&Math.hypot(e.clientX-d[0],e.clientY-d[1])>8){d=null;open();if(live)stage.setPointerCapture(e.pointerId)}});
 stage.addEventListener('pointerup',e=>{if(d&&!live&&!inside&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<6&&e.timeStamp-d[2]<500)open();d=null});addEventListener('pointercancel',()=>d=null)}

(async function(){/* what happens on its own: the shuffle as soon as the pictures are there, then the model behind the scenes */
 if(test!==null){canvas.style.opacity=1;return stones.then(load)}if(location.hash==='#tour'){history.replaceState(null,'',location.pathname+location.search);open(true)}show(want());mark();document.fonts?.ready.then(mark);
 await stones.catch(()=>{});const seen=new Promise(r=>{const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){o.disconnect();r()}},{threshold:.5});o.observe(stage)});await seen;if(!spun&&!led)await shuffle();
 if(document.readyState!=='complete')await new Promise(r=>addEventListener('load',r,{once:true}));await idle();plan.load(B+'3d/walk.png').catch(e=>console.warn('floor plan',e));
 {const g=document.createElement('canvas').getContext('webgl2');if(!g)return begun||fail('no 3D on this device');const x=g.getExtension('WEBGL_debug_renderer_info'),n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();if(!begun&&/swiftshader|llvmpipe|software|basic render/i.test(n))return fail('no graphics chip: '+n)}
 if(begun||slowNet()||weak)return;await wait(600);await idle();if(small){/* a phone only fetches: it draws nothing until asked */q='-m';FILES().forEach(n=>pull(n).catch(()=>{}));lib()}else load()})();
function idle(){return new Promise(r=>'requestIdleCallback'in window?requestIdleCallback(r,{timeout:2000}):setTimeout(r,300))}
/** Let the page breathe between two pieces of work. */
const breathe=()=>inside||test!==null?new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=r;c.port2.postMessage(0)}):new Promise(r=>'requestIdleCallback'in window?requestIdleCallback(r,{timeout:120}):setTimeout(r,12));
let libs;const lib=()=>libs||(libs=Promise.all(['../assets/vendor/three/three.module.min.js','../assets/vendor/three/GLTFLoader.js','../assets/vendor/three/DRACOLoader.js','./render.js'].map(u=>import(u))));

/* ---- everything below here needs the model ---- */
async function start(){
 const files=FILES().map(pull);files.forEach(p=>p.catch(()=>{}));if(!plan.ready)plan.load(B+'3d/walk.png').catch(e=>console.warn('floor plan',e));
 const[T3,{GLTFLoader},{DRACOLoader},{TIME,QUAL,FLOOR,dress,sunShadow,dust,Lens,Mirror,grain,twin}]=await lib();THREE=T3;
 const gl=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});gl.toneMapping=THREE.AgXToneMapping;gl.toneMappingExposure=EXPO;gl.info.autoReset=true;gl.debug.checkShaderErrors=test!==null;
 const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.06,420);cam.rotation.order='YXZ';cam.layers.enable(1);scene.background=new THREE.Color(1.6,1.75,1.95);grain();
 const pic=b=>createImageBitmap(b,{imageOrientation:'none',colorSpaceConversion:'none'}),tex=async b=>{const t=new THREE.Texture(await pic(b));t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
 // reflection panoramas are stored on a log curve so lamps keep their punch
 async function pano(b,K,M){const im=await pic(b),c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,im.height).data,o=new Uint16Array(d.length),lut=new Uint16Array(256),L=Math.log2(1+M*K);for(let i=0;i<256;i++)lut[i]=THREE.DataUtils.toHalfFloat((2**(i/255*L)-1)/K);const w=im.width,h=im.height,one=THREE.DataUtils.toHalfFloat(1);for(let y=0;y<h;y++)for(let i=0;i<w;i++){const s=(y*w+i)*4,t=((h-1-y)*w+i)*4;o[t]=lut[d[s]];o[t+1]=lut[d[s+1]];o[t+2]=lut[d[s+2]];o[t+3]=one}const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
 const dr=new DRACOLoader().setDecoderPath(new URL('../assets/vendor/three/draco/',import.meta.url).href);dr.preload();
 const lm={},env={},samples=[],pm=new THREE.PMREMGenerator(gl),info=await fetch(B+'3d/light.json').then(r=>r.json());
 async function light(z,l,e){if(l){const t=await tex(await l);t.channel=1;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;lm[z]=t;gl.initTexture(t);await breathe()}if(e){const p=await pano(await e,info.K,info.M);env[z]=pm.fromEquirectangular(p).texture;p.dispose();await breathe()}}
 const model=async b=>(await new GLTFLoader().setDRACOLoader(dr).parseAsync(await(await b).arrayBuffer(),'')).scene;
 const[glb,le,ls,sight,es,...floorPics]=files;await light('ext',le);await light('show',ls,es);const roomScene=await model(glb);await breathe();
 const aniso=Math.min(8,gl.capabilities.getMaxAnisotropy()),floor=small?null:new Mirror(0),lens=new Lens(gl,small),top=new Mirror(.92),island=[],lit=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)});
 const WEAR={brick:.34,block:.3,concrete:.3,tile:.2,paver:.3,asphalt:.3,road:.16,walk:.16,redbrick:.2,tanbrick:.2,brnbrick:.2,redbrick2:.15,crmbrick:.2,siding:.12,cream:.012,cherry:.05,cherryd:.05,espresso:.05,print:0,braidA:0,braidB:0,sconce:0,dry:.05,white:.012,trim:.012,navy:.02,greyB:.03,greyC:.03,taupe:.03,paper:.01,boxg:.03,bookA:.03,bookB:.03,slat:.3,timber:.3,ply:.2,orangeW:.26,forkcream:.3,darksteel:.3,black:.16,lpg:.3,steel:.2,greyA:.03,yellow:.3,lintel:.35,jamb:.35,roof:.3,paint2:.3,leather:0,meter:.2};
 const solid=[];function put(root){for(const g of[...root.children]){const z=g.name.replace(/^p/,''),vl=g.name[0]==='p',mats={};g.traverse(o=>{if(!o.isMesh)return;const n=o.material.name,top3=/^st_(island|counter|desk|coffee)$/.test(n);
   if(vl&&o.geometry.attributes.color){o.geometry.setAttribute('light',o.geometry.attributes.color);o.geometry.deleteAttribute('color');
    // the bake can't light the clock face under its glass
    const L=o.geometry.attributes.light,P=o.geometry.attributes.position,at=n.startsWith('ph_wall_clock')?()=>true:null;
    if(at){let m=.62;const I=[];for(let i=0;i<P.count;i++)if(at(i)){I.push(i);m=Math.max(m,L.getX(i))}for(const i of I)L.setXYZ(i,m,m,m)}}
   if(!mats[n]){let m=o.material.clone();
    if(/^ph_.*glass/.test(n)){o.visible=false}
    if(n==='glass')m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.03,metalness:0,transparent:true,opacity:.1,envMap:env.show,envMapIntensity:1,depthWrite:false,side:THREE.DoubleSide});
    else if(n==='lamp')m=lit(9,8.8,8.3);else if(n==='sconce')m=lit(7.2,3.5,1.2);else if(n==='exit')m=lit(2.4,.14,.08);else if(n==='amber')m=lit(2.2,1,.2);else if(n==='tail')m=lit(.9,.06,.04);
    else{m.vertexColors=false;m.emissive?.set(0);m.envMap=env.show;m.envMapIntensity=1;if(!vl){m.lightMap=lm[z];m.lightMapIntensity=info[z]*Math.PI*(z==='show'?ROOMLIGHT:1)}
     for(const k of['map','normalMap','roughnessMap'])if(m[k])m[k].anisotropy=aniso;if(/^lf|^leaf$/.test(n))m.side=THREE.DoubleSide;if(n==='winpane')m.roughness=.06;const st=n.startsWith('st_');if(st&&m.map&&n!=='st_samples'){m.map.wrapS=m.map.wrapT=THREE.MirroredRepeatWrapping;m.map.needsUpdate=true}if(st)m.roughness=n==='st_samples'?.2:.12;if(n==='leaf')m.side=THREE.DoubleSide;if(n==='brick')m.color.setRGB(.87,1.01,1.03);if(n==='leather')m.normalScale.setScalar(.35);if(n==='brass')m.color.setRGB(.42,.35,.24);if(/wicker/.test(n)){m.metalness=0;m.metalnessMap=null;m.roughnessMap=null;m.roughness=.95;m.normalScale.setScalar(.4)}if(n==='tile'){m.color.setRGB(1,1,1);m.map=m.normalMap=m.roughnessMap=null}
     const mir=top3?top:n==='tile'?floor:null;if(mir)mir.hide.push(o);/* a surface can't be drawn into its own reflection */
     dress(m,{name:n,zone:z,vlight:vl?info['p'+z]*Math.PI*(z==='show'?ROOMLIGHT:1):0,wear:st||n.startsWith('ph_')||/^(c[a-z]+|alloy|tyre|winpane|lf.*|rpaint|ypaint)$/.test(n)&&n!=='cream'&&n!=='concrete'&&n!=='cherry'&&n!=='ceil'&&n!=='curb'?0:WEAR[n]??.08,occ:z==='ext'?.5:1,mirror:mir,gloss:mir===top?'1.5':'1.15',metal:(m.metalness>.5&&!m.metalnessMap)||/^(cglass|wdark|winpane)$/.test(n),leaf:n==='leaf'})}
    m.name=n;mats[n]=m;if(top3)island.push(m)}else if(n==='tile')floor?.hide.push(o);else if(top3)top.hide.push(o);
   if(n==='st_samples')samples.push(o);o.material=mats[n];const M=mats[n];if(o.visible&&!M.transparent&&!M.alphaTest)solid.push(o)})}for(const o of solid.splice(0))twin(o)}
 /** Hand everything over to the graphics chip a little at a time, so the page never freezes, and only then put it in the room. */
 const tiny=new THREE.WebGLRenderTarget(48,32,{type:THREE.HalfFloatType,samples:small?2:4});
 async function prime(r){put(r);await breathe();const T=new Set;r.traverse(o=>{const m=o.material;if(m)for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap','alphaMap','emissiveMap'])if(m[k])T.add(m[k])});for(const t of T){gl.initTexture(t);await breathe()}
  r.updateMatrixWorld(true);gl.setRenderTarget(tiny);const p=gl.compileAsync(r,cam,scene);gl.setRenderTarget(null);await p;const L=[];r.traverse(o=>{if(o.isMesh&&o.visible&&o.layers.mask===1)L.push(o)});for(const o of L){const c=o.frustumCulled;o.frustumCulled=false;gl.setRenderTarget(tiny);gl.render(o,cam);gl.setRenderTarget(null);o.frustumCulled=c;await breathe()}scene.add(r)}
 /* the sun's own picture of the building, for soft shadows and for the light in the dust */
 const shade=()=>{const c=[];scene.traverse(o=>{if(o.isMesh&&/^(glass|lamp|sconce|exit|amber|tail|winpane|outside)$|glass/.test(o.material.name))c.push(o)});sunShadow(gl,scene,c,small||tier?2048:4096)};
 {const F=await Promise.all(floorPics.map(p=>p.then(tex)));for(const[t,k]of[[F[0],'tile'],[F[1],'med'],[F[2],'bor']]){t.wrapS=THREE.RepeatWrapping;t.wrapT=k==='bor'?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;FLOOR[k].value=t;gl.initTexture(t);await breathe()}}
 lens.air.add(dust(small));
 /* what you see out of the windows: one wrap-around picture of the block, drawn from the full street model. It is laid on the ground up to the parked cars, and stands up from there, so it shifts the way the real view would when you walk. */
 {const t=await tex(await sight);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=aniso;gl.initTexture(t);const m=new THREE.ShaderMaterial({name:'outside',side:THREE.BackSide,depthWrite:false,toneMapped:false,uniforms:{t:{value:t},k:{value:VIEWLIGHT}},vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`varying vec3 p;uniform sampler2D t;uniform float k;void main(){vec3 d=normalize(p-vec3(-4.2,1.6,-3.));float y=degrees(atan(-d.x,-d.z));if(y<0.)y+=360.;vec2 u=vec2((y-20.)/240.,(degrees(asin(d.y))+26.)/70.);gl_FragColor=vec4(textureLod(t,vec2(u.x,1.-u.y),0.).rgb*k,1.);}`});
  const b=new THREE.Mesh(new THREE.BoxGeometry(24.6,50,32),m);b.position.set(1.7,24.94,-4);b.renderOrder=-1;b.frustumCulled=false;scene.add(b)}

 /* the stone on the island, the counter and the desk */
 const cache={},tiny2={};let dirty=true,tier=0;const cells=await fetch(B+'3d/stone/samples.json').then(r=>r.json());
 const slabTex=(i,f)=>fetch(`${B}3d/stone/${f}.webp`).then(r=>r.blob()).then(tex).then(t=>{const s=STONES[i];t.wrapS=t.wrapT=s.k==='shop-green'?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;t.anisotropy=aniso;t.repeat.set(1/s.size[0],1/s.size[1]);t.channel=0;gl.initTexture(t);return t});
 /** quick: a small picture will do if the full one isn't here yet */
 function stoneTex(i,quick){const k=STONES[i].k;if(cache[k]?.done||!quick)return cache[k]||(cache[k]=slabTex(i,k).then(t=>{cache[k].done=1;return t}));return tiny2[k]||(tiny2[k]=slabTex(i,k+'-s'))}
 function wear(i,t){for(const m of island){const first=!m.map;m.map=t;m.color.setScalar(.84);m.roughness=STONES[i].rough;if(first)m.needsUpdate=true}dirty=true}
 const spinSet=()=>[...SPIN,LAND].map(byKey).filter((x,i,a)=>x>=0&&a.indexOf(x)===i),warm=()=>Promise.all(spinSet().map(i=>stoneTex(i,slowNet()))).catch(()=>{});

 /* look around, and click things */
 if(test!==null){ly=ty=+(qs.get('y')||0);lp=tp=+(qs.get('p')||0)}
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),tag=$('.tag3d');let px,py,sx=0,sy=0,st0=0,down=false,hov=null;
 const beam=e=>{const r=stage.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pt,cam);ray.far=60};
 // which stone a rack sample shows: its place in the sample sheet says so
 const sampleAt=h=>{if(!h?.uv)return null;const x=cl(h.uv.x,0,.9999)*2048,y=cl(h.uv.y,0,.9999)*2048;return y<1536?cells.cells[(y/192|0)*16+(x/128|0)]:cells.big[((y-1536)/256|0)*4+(x/512|0)]};
 const over=()=>ray.intersectObjects(samples,false)[0];
 function press(e){beam(e);hov=null;tag.classList.remove('is');if(!samples.length)return;const s=over();if(s&&s.distance<8){const i=byKey(sampleAt(s));if(i>=0){forced=1;pick(i);loose();chose(i,true);const a=Math.atan2(3.4+here.x,3.45-here.y);/* the counters are behind you at the racks, so turn and walk over to see them */if(Math.abs(near(a-here.yaw))>.75&&!led&&!onSide(s.point))setTimeout(()=>inside&&visit('island'),350);return}}
  const h=ray.intersectObjects(scene.children,true).find(h=>h.object.visible&&!/^(glass|outside)$/.test(h.object.material.name));if(!h)return;
  if(h.object.material.name==='st_coffee'&&!led)return toSide();
  if(/^st_(island|counter|desk|coffee)$/.test(h.object.material.name)){if(!led)visit('island');return}
  door.classList.remove('nudge');void door.offsetWidth;door.classList.add('nudge')}
 stage.addEventListener('pointerdown',e=>{if(e.target.closest('button,a')||e.button)return;down=true;px=sx=e.clientX;py=sy=e.clientY;st0=e.timeStamp;stage.classList.add('drag');if(inside&&e.pointerType==='mouse')stage.setPointerCapture(e.pointerId)});
 const hovers=matchMedia('(hover:hover)').matches;stage.addEventListener('pointermove',e=>{if(!inside)return;if(!down){if(hovers&&e.pointerType==='mouse')hov=e;return}
  if(Math.hypot(e.clientX-sx,e.clientY-sy)>5){hov=null;tag.classList.remove('is')}const dx=(e.clientX-px)*.0042,dy=e.pointerType==='mouse'?(e.clientY-py)*.003:0;if(free){free.yaw+=dx;free.pitch=cl(free.pitch+dy,-1.1,.9);if(go&&Math.hypot(e.clientX-sx,e.clientY-sy)>12)halt()}else{ty=cl(ty+dx,-1.5,1.5);tp=cl(tp+dy,-.6,.6)}px=e.clientX;py=e.clientY});
 stage.addEventListener('pointerup',e=>{if(down&&plan.ready&&Math.hypot(e.clientX-sx,e.clientY-sy)<6&&e.timeStamp-st0<500){if(inside)press(e);else{open();requestAnimationFrame(()=>requestAnimationFrame(()=>press(e)))}}});
 for(const n of['pointerup','pointercancel'])addEventListener(n,()=>{down=false;stage.classList.remove('drag')});stage.addEventListener('pointerleave',()=>{hov=null;tag.classList.remove('is')});
 roll.addEventListener('scroll',()=>{if(!down){ty*=.86;tp*=.86}},{passive:true});
 function hover(){if(!hov)return;const e=hov;hov=null;if(e.target.closest?.('button,a')){tag.classList.remove('is');stage.classList.remove('pick');return}beam(e);const s=over(),k=s&&s.distance<8?STONES[byKey(sampleAt(s))]:null;stage.classList.toggle('pick',!!k);tag.classList.toggle('is',!!k);if(k){const r=stage.getBoundingClientRect();tag.textContent=k.name;tag.style.transform=`translate(${Math.min(e.clientX-r.left+16,r.width-240)}px,${e.clientY-r.top+18}px)`}}

 /* three grades of the same picture, for fast, ordinary and slow graphics. While you move it is drawn lighter; once you stand still it is drawn again at the size under `rest`, and `fine` slightly shifted pictures of it are averaged. */
 const GRADE=[{q:2,ratio:small?1.5:1.35,px:2.4e6,rest:{ratio:2,px:4e6},fine:20,lens:{ao:1,fog:2,steps:18,glow:1,aa:2},floor:.45,top:.5},{q:1,ratio:1.1,px:1.3e6,rest:{ratio:1.6,px:2.6e6},fine:12,lens:{ao:1,fog:3,steps:11,glow:1,aa:2},floor:0,top:.35},{q:0,ratio:.85,px:.75e6,rest:{ratio:1.25,px:1.5e6},fine:8,lens:{ao:0,fog:0,steps:0,glow:0,aa:0},floor:0,top:0}];
 let w=0,h=0,running=false,seen=true,slow=0,frames=0,last={},cut=1,atRest=false,stoodAt=0;cur=want();
 function grade(k){tier=k;const g=GRADE[k];QUAL.value=g.q;lens.set(g.lens);if(floor)floor.on.value=g.floor?1:0;top.on.value=g.top?1:0;w=0;size()}
 const size=()=>{const g=GRADE[tier],f=atRest?g.rest:g,a=stage.clientWidth||2,b=stage.clientHeight||2,k=Math.min(devicePixelRatio||1,f.ratio,Math.sqrt(f.px/(a*b)))*(atRest?1:cut),W=Math.max(2,Math.round(a*k)),H=Math.max(2,Math.round(b*k));if(W===w&&H===h)return;w=W;h=H;gl.setPixelRatio(1);gl.setSize(W,H,false);lens.size(W,H);if(g.floor)floor?.size(W,H,g.floor);if(g.top)top.size(W,H,g.top);cam.aspect=W/H;dirty=true};
 new ResizeObserver(()=>{if(inside||leaving||test!==null)size()}).observe(stage);
 /** One step of free walking, or of the walk to somewhere. */
 function step(dt){const f=free;let tx=0,tyy=0;
  if(go){const g=go,left=g.L-g.s;g.v+=(Math.min(g.top,Math.sqrt(2*2.9*Math.max(0,left))+.12)-g.v)*Math.min(1,dt*3.2);g.s=Math.min(g.L,g.s+g.v*dt);const p=plan.along(g.path,g.s),q=plan.along(g.path,Math.min(g.L,g.s+1.1)),e=Math.min(1,dt*7);f.x+=(p.x-f.x)*e;f.y+=(p.y-f.y)*e;
   const end=cl(1-(left-.3)/2),hd=Math.hypot(q.x-f.x,q.y-f.y)>.25?Math.atan2(-(q.x-f.x),q.y-f.y):g.to.yaw,yw=hd+near(g.to.yaw-hd)*end*end*(3-2*end),da=near(yw-f.yaw);f.yaw+=cl(da*Math.min(1,dt*3.4),-2.4*dt,2.4*dt);f.pitch+=((end*g.to.pitch)-f.pitch)*Math.min(1,dt*2.6);
   if(left<.02&&Math.hypot(g.to.x-f.x,g.to.y-f.y)<.12&&Math.abs(near(g.to.yaw-f.yaw))<.02&&Math.abs(g.to.pitch-f.pitch)<.02||g.wait>2.5){go=null;f.vx=f.vy=0;g.done?.();if(!free)return}else if(left<.02)g.wait=(g.wait||0)+dt}
  else{const k=c=>keys.has(c)?1:0,fw=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown'),sd=k('KeyD')-k('KeyA'),tn=k('KeyQ')+k('ArrowLeft')-k('KeyE')-k('ArrowRight'),n=Math.hypot(fw,sd)||1,sp=(fast?3.6:1.9)/n,s=Math.sin(f.yaw),c=Math.cos(f.yaw);tx=(-s*fw+c*sd)*sp;tyy=(c*fw+s*sd)*sp;f.turn=(f.turn||0)+(tn*1.7-(f.turn||0))*Math.min(1,dt*9);f.yaw+=f.turn*dt;
   const e=Math.min(1,dt*8);f.vx+=(tx-f.vx)*e;f.vy+=(tyy-f.vy)*e;if(Math.abs(f.vx)+Math.abs(f.vy)>.004){const m=plan.slide(f,f.vx*dt,f.vy*dt);f.x=m.x;f.y=m.y;if(tx||tyy)forced=0}else f.vx=f.vy=0}
  f.h+=(1.64-f.h)*Math.min(1,dt*7)}
 let fast=false;for(const n of['keydown','keyup'])addEventListener(n,e=>fast=e.shiftKey);
 let clock=0,lastAir=0,air=false,settled=false;
 
 const paintAll=still=>{if(!still){const g=GRADE[tier];if(g.top)top.draw(gl,scene,cam);if(g.floor)floor?.draw(gl,scene,cam)}lens.draw(scene,cam,.055,1.6/EXPO,still)};
 const kick=()=>{if(running)return;running=true;clock=0;size();dirty=true;last={};requestAnimationFrame(frame)};
 function frame(T=0){if(!(inside||leaving||test!==null)||!seen){running=false;return}
  /* slower than it should be while walking: take the next grade down, then draw smaller. Half a second is enough to tell. */
  const gap=clock?T-clock:16;if(!settled&&gap<400&&test===null){frames++;slow+=gap;if(frames>=12&&slow>450){if(slow/frames>26){if(tier<2)grade(tier+1);else if(cut>.7){cut-=.15;w=0;size()}}frames=slow=0}}else frames=slow=0;
  const dt=cl(gap/1000,0,.05);clock=T;hover();if(free&&test===null)step(dt);
  const t=want(),d=t-cur;if(!free)cur=calm||test!==null?t:Math.abs(d)<.00004?t:cur+d*(inside?.085:.12);ly+=(ty-ly)*(inside?.14:.05);lp+=(tp-lp)*(inside?.14:.05);
  const k=pose(cur);let P;
  if(free)P={x:free.x,y:free.y,h:free.h,yaw:free.yaw,pitch:free.pitch,fov:lensAt()};
  else P={x:k.x,y:-k.z,h:k.y,yaw:k.yaw+ly,pitch:k.pitch+lp,fov:lensAt()};
  if(mix){const u=cl((performance.now()-mix.t)/mix.ms),e=u*u*(3-2*u),m=mix.from;for(const n of['x','y','h','pitch','fov'])P[n]=m[n]+(P[n]-m[n])*e;P.yaw=m.yaw+near(P.yaw-m.yaw)*e;if(u===1)mix=null}
  if(free){P.fov=here.fov?here.fov+(P.fov-here.fov)*.07:P.fov;if(Math.abs(P.fov-lensAt())<.05)P.fov=lensAt()}
  here=P;if(free&&!go&&!keys.size&&T-(frame.pt||0)>350){frame.pt=T;const n=nearest(free);if(Math.abs(n*span()-roll.scrollTop)>3)park(n)}near4=P.x<-1.2&&P.x>-5.6&&P.y>0&&P.y<2.6&&P.pitch<-.12&&Math.abs(near(P.yaw))<.7;show(t);onward(cur);
  const moving=['x','y','h','yaw','pitch','fov'].some(n=>Math.abs(P[n]-(last[n]??9))>.00003);if(moving){last={...P};stoodAt=T;if(atRest){atRest=false;size()}}else if(!atRest&&!dirty&&test===null&&T-stoodAt>160&&!mix&&!go){atRest=true;size()}
  /* the dust keeps drifting while you stand still, about 24 times a second. Nothing else moves, so the room itself isn't drawn again. */
  air=!calm&&test===null&&!dirty&&!moving&&T-lastAir>40&&tier<1&&!document.hidden;if(!calm&&test===null)TIME.value=T/1000;
  /* standing still: use the quiet moments to sharpen the picture, one frame at a time */
  if(!dirty&&!moving&&settled&&lens.n<GRADE[tier].fine&&!document.hidden){lens.refine(scene,cam);if(lens.n>1&&(lens.n<4||lens.n%4===0||lens.n===GRADE[tier].fine)){lastAir=T;paintAll(true)}requestAnimationFrame(frame);return}
  settled=!dirty&&!moving;
  if(dirty||moving||air){lastAir=T;cam.fov=P.fov;cam.updateProjectionMatrix();cam.position.set(P.x,P.h,-P.y);cam.rotation.set(P.pitch,P.yaw,0);cam.updateMatrixWorld();if(!air)mark();paintAll(air);dirty=false}
  requestAnimationFrame(frame)}
 /* the first view, drawn out of sight: it warms everything up, and shows how fast this device is */
 grade(test!==null?+(qs.get('q')||0):weak?1:0);await lens.warm();await breathe();sideSamples(THREE,roomScene,cells.cells,lm.show.image,info.show/info.pshow);await prime(roomScene);shade();wear(stone,await stoneTex(stone));
 const place=t=>{const k=pose(t);cam.fov=lensAt();cam.updateProjectionMatrix();cam.position.set(k.x,k.y,k.z);cam.rotation.set(k.pitch,k.yaw,0);cam.updateMatrixWorld()},c2=gl.getContext(),px1=new Uint8Array(4),turn=()=>new Promise(r=>{const c=new MessageChannel;c.port1.onmessage=r;c.port2.postMessage(0)});
 /** How long the graphics chip needs for one picture, without making the page wait for it. */
 const timed=async()=>{const a=performance.now();paintAll();const f=c2.fenceSync(c2.SYNC_GPU_COMMANDS_COMPLETE,0);c2.flush();for(;;){const s=c2.clientWaitSync(f,0,0);if(s!==c2.TIMEOUT_EXPIRED||performance.now()-a>1500)break;await turn()}c2.deleteSync(f);return performance.now()-a};
 const shot=(n=0)=>{const a=performance.now();paintAll();for(let i=0;i<n;i++)lens.refine(scene,cam);if(n)paintAll(true);c2.readPixels(0,0,1,1,c2.RGBA,c2.UNSIGNED_BYTE,px1);return performance.now()-a};
 place(0);if(test!==null)shot();else for(;;){await timed();await breathe();let b=1e9;for(let i=0;i<3;i++){b=Math.min(b,await timed());await breathe()}if(b<[15,22,0][tier]||tier===2)break;grade(tier+1)}
 new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)kick()}).observe(stage);
 live={tex:stoneTex,wear,warm,kick};
 if(test!==null){window.__sb={gl,scene,cam,lens,THREE,lm,floor,top,plan,grade,shot,place,get tier(){return tier},redraw(){dirty=true}};if(qs.get('at')){const a=qs.get('at').split(',').map(Number);free={x:a[0],y:a[1],h:1.64,yaw:a[2]||0,pitch:a[3]||0,vx:0,vy:0}}}
 kick();door.dataset.grade=tier;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));busy(false);door.classList.add('ready');arrive();if(inside&&!led)hint();if(inside&&led&&asked==='island')visit('island');
 if(!slowNet())idle().then(warm)
}

/* what the guide can ask the tour to do. Places are spots a person can stand in, and what they look at from there. */
async function visit(n){const s=SPOTS[n];forced=0;if(!live){if(n==='showroom'||n==='island'||door.classList.contains('flat'))return;await ready;if(!live)return}let to;{const k=pose(s.t);to={x:k.x,y:-k.z,yaw:k.yaw,pitch:k.pitch}}/* keep the racks clear of Bella's panel */if(led&&n==='racks'&&innerWidth>860)to.yaw-=.2;if(led&&(n==='island'||n==='showroom')&&innerWidth<700)to.pitch=-.43;/* the picture is only the top half of the screen then */return new Promise(r=>{travel(to,()=>{if(!led)take(s.t);r()},r);setTimeout(r,15000)})}
/** Tell the guide which stone a visitor picked, and whether it was off the racks. */
function chose(i,rack){dispatchEvent(new CustomEvent('sb-picked',{detail:{k:STONES[i].k,rack:!!rack}}))}
window.SBTour={spots:Object.keys(SPOTS),get on(){return inside},get stones(){return STONES},get stone(){return STONES[stone]},ready,get live(){return!!live},here:()=>({...here}),close:()=>close(),
 lead(o){led=o;if(o){spin++;spun=true}door.classList.toggle('led',o);part=-1},
 /** Open the tour if needed and walk to a spot. Resolves on arrival. */
 async go(n){if(!SPOTS[n])throw Error('no such place: '+n);if(!inside){open(true,false);await wait(80)}/* the counter is on the picture too, so she can start there before the model is in */asked=n;if(!live&&(n==='showroom'||n==='island'))return;await ready;for(let i=0;i<60&&!plan.ready;i++)await wait(100);return visit(n)},
 async pick(k){await stones;const i=byKey(k);if(i>=0)await pick(i);return STONES[i]},
 /** Shuffle the counter and land on this stone. False when the visitor picked one first. */
 async spin(k){await stones;for(let i=0;i<50&&!near4;i++)await wait(60);return shuffle(k)}};
dispatchEvent(new Event('sb-tour'));
