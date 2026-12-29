/* Shared by every page. */
(function(){
var BASE=new URL('../',document.currentScript.src).href;
var d=document,root=d.documentElement,$=function(q,r){return(r||d).querySelector(q)},$$=function(q,r){return[].slice.call((r||d).querySelectorAll(q))};
var still=matchMedia('(prefers-reduced-motion:reduce)').matches,OFFICE='<a class="plain" href="tel:+12015531919">201.553.1919</a>';

/* one eased scroll for wheel and menu links; touch keeps the phone's own */
var L=!still&&window.Lenis&&matchMedia('(hover:hover)').matches?new Lenis({lerp:.085,wheelMultiplier:.95}):null;
if(L){(function f(t){L.raf(t);requestAnimationFrame(f)})(performance.now());window.__lenis=L}
function head(){return parseInt(getComputedStyle(root).getPropertyValue('--head'))||0}
function jump(t,id){var top=t.getBoundingClientRect().top+scrollY,y=id==='top'?0:id==='slab'&&root.classList.contains('live')?top+2:top-head()+(id==='stone'?1:0);
 L?L.scrollTo(y,{duration:1.5,easing:function(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}}):scrollTo({top:y,behavior:still?'auto':'smooth'});
 if(id!=='top'){t.tabIndex=-1;t.style.outline='none';t.focus({preventScroll:true})}}
d.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a||e.metaKey||e.ctrlKey)return;var id=a.getAttribute('href').slice(1),t=d.getElementById(id);if(!t)return;e.preventDefault();history.replaceState(null,'',id==='top'?location.pathname:'#'+id);jump(t,id)});

var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('seen');io.unobserve(e.target)}})},{threshold:.12});$$('.in-view').forEach(function(e){io.observe(e)});

/* phone menu */
var hd=$('header'),bg=$('.burger');if(bg){var wasOn=false,menu=function(o){if(o===hd.classList.contains('open'))return;if(o)wasOn=hd.classList.contains('on');hd.classList.toggle('open',o);hd.classList.toggle('on',o||wasOn);bg.setAttribute('aria-expanded',o);$('span',bg).textContent=o?'Close':'Menu';root.style.overflow=o?'hidden':''};
bg.onclick=function(){menu(!hd.classList.contains('open'))};$('nav',hd).addEventListener('click',function(e){if(e.target.closest('a'))menu(false)},true);d.addEventListener('keydown',function(e){if(e.key==='Escape'&&hd.classList.contains('open')){menu(false);bg.focus()}});addEventListener('resize',function(){if(innerWidth>860)menu(false)})}

/* the phone bar steps aside while someone is typing */
function field(e){return e.target.matches&&e.target.matches('input,select,textarea')}
d.addEventListener('focusin',function(e){if(field(e))root.classList.add('typing')});d.addEventListener('focusout',function(e){if(field(e))root.classList.remove('typing')});

/* same address and fields as the live site's forms */
function track(n,o){try{var A=window.StoneBellisimoAnalytics;A&&A.track&&A.track(n,o)}catch(e){}}
function proof(){var A=window.StoneBellisimoAnalytics;return Promise.resolve(A&&A.appCheckHeader?A.appCheckHeader():{}).catch(function(){return{}}).then(function(h){return Object.assign({'Content-Type':'application/json'},h||{})})}
function send(p){var A=window.StoneBellisimoAnalytics;p.dateCreated=new Date().toISOString().split('T')[0];p.attribution=A&&A.attribution?A.attribution():undefined;return proof().then(function(h){return fetch('/api/contact',{method:'POST',headers:h,body:JSON.stringify(p)})}).then(function(r){if(!r.ok)throw 0})}
window.SB={send:send,phoneBad:function(v){return v.replace(/\D/g,'').length<10}};

/* full-size photos, with what to notice about each one (src/assets/gallery.json) */
var gallery=fetch(BASE+'assets/gallery.json').then(function(r){return r.json()}).catch(function(){return[]}),GAL={};gallery.then(function(g){g.forEach(function(x){GAL[x.f]=x})});
var box=$('.big-ph'),set=[],at=0,about,spanish=function(){return!!window.SBGuide&&SBGuide.lang()==='es'};
if(box){about=d.createElement('div');about.className='about';$('figure',box).after(about)}
function show(i){at=(i+set.length)%set.length;var b=set[at],big=$('.big-ph img'),g=GAL[b.f];big.src=BASE+'assets/work/'+b.f+'.webp';big.alt=g?g.a:b.alt||'';$('.big-ph figcaption').textContent='';about.textContent='';box.classList.toggle('told',!!g);if(!g){$('.big-ph figcaption').textContent=b.c||'';return}
 var h=d.createElement('h3'),p=d.createElement('p'),t=d.createElement('p'),u=d.createElement('ul'),k=d.createElement('button');var E=spanish();h.textContent=E?g.es[0]:g.c;p.textContent=E?g.es[1]:g.see;t.textContent=E?'':g.tip;t.className='tip';(E?[]:g.facts).forEach(function(f){var l=d.createElement('li');l.textContent=f;u.appendChild(l)});k.type='button';k.className='frame';k.textContent=E?'Quiero algo así':'I want something like this';k.onclick=function(){box.close();window.SBGuide?SBGuide.form({project:g.p,material:g.m,like:g.c}):location.href=BASE+'#estimate'};about.append(h,p,u,t,k);about.scrollTop=0}
function openAt(items,i){set=items;box.classList.toggle('one',items.length<2);show(i);box.showModal();if(L)L.stop()}
function open(b,list){openAt(list.map(function(x){return{f:x.dataset.f,c:$('span',x).textContent,alt:$('img',x).alt}}),list.indexOf(b))}
if(box){$('.x',box).onclick=function(){box.close()};$('.pv',box).onclick=function(){show(at-1)};$('.nx',box).onclick=function(){show(at+1)};
 box.addEventListener('close',function(){if(L)L.start()});box.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)});
 box.addEventListener('click',function(e){if(e.target===box||e.target.tagName==='FIGURE')box.close()});
 var sx=0;box.addEventListener('touchstart',function(e){sx=e.touches[0].clientX},{passive:true});box.addEventListener('touchend',function(e){var x=e.changedTouches[0].clientX-sx;if(Math.abs(x)>50)show(at+(x<0?1:-1))},{passive:true})}

/* portfolio carousel: drifts by itself, can be dragged, stops when you point at it */
$$('.reel').forEach(function(reel){
 var run=$('.run',reel),real=$$('button',run),btn=$('.hold',reel.parentNode);
 real.forEach(function(b){b.addEventListener('click',function(){if(!moved)open(b,real)})});
 var moved=false;
 if(still){reel.classList.add('plain');if(btn)btn.hidden=true;return}
 real.forEach(function(b){var c=b.cloneNode(true);c.tabIndex=-1;c.setAttribute('aria-hidden','true');c.addEventListener('click',function(){if(!moved)open(b,real)});run.appendChild(c)});
 var x=0,v=0,W=0,over=false,off=false,down=false,seen=false,lx=0,sx0=0,last=0,vel=0,pid;
 function size(){W=run.children[real.length].offsetLeft-run.children[0].offsetLeft}size();addEventListener('resize',size);
 function put(){x=((x%W)+W)%W;run.style.transform='translate3d('+(-x).toFixed(2)+'px,0,0)'}
 function tick(t){if(!seen)return;var dt=Math.min(50,t-last);last=t;if(!down){var goal=over||off?0:.042;if(Math.abs(vel)>.02){x+=vel*dt;vel*=Math.pow(.94,dt/16)}else{vel=0;v+=(goal-v)*Math.min(1,dt/320);x+=v*dt}put()}requestAnimationFrame(tick)}
 new IntersectionObserver(function(e){var s=e[0].isIntersecting;if(s&&!seen){seen=true;size();last=performance.now();requestAnimationFrame(tick)}else if(!s)seen=false}).observe(reel);
 reel.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')over=true});reel.addEventListener('pointerleave',function(){over=false});
 reel.addEventListener('pointerdown',function(e){if(e.button)return;down=true;moved=false;pid=e.pointerId;lx=sx0=e.clientX;vel=0});
 addEventListener('pointermove',function(e){if(!down||e.pointerId!==pid)return;var dx=e.clientX-lx;if(Math.abs(e.clientX-sx0)>6){moved=true;reel.classList.add('grab')}if(moved){x-=dx;vel=vel*.6+(-dx/16)*.4;put()}lx=e.clientX});
 function up(e){if(!down||e.pointerId!==pid)return;down=false;v=0;reel.classList.remove('grab');if(!moved)vel=0;setTimeout(function(){moved=false},0)}addEventListener('pointerup',up);addEventListener('pointercancel',up);
 reel.addEventListener('dragstart',function(e){e.preventDefault()});
 reel.addEventListener('wheel',function(e){if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();x+=e.deltaX;put()}},{passive:false});
 reel.addEventListener('focusin',function(e){if(!e.target.matches(':focus-visible'))return;over=true;vel=0;v=0;reel.scrollLeft=0;x=e.target.offsetLeft-Math.max(0,(innerWidth-e.target.offsetWidth)/2);put()});reel.addEventListener('focusout',function(){over=false});
 if(btn)btn.onclick=function(){off=!off;btn.classList.toggle('off',off);$('b',btn).textContent=off?'Play':'Pause'};
});

/* portfolio page: sort by room */
var sorts=$$('.sorts button'),shots=$$('.grid button');
sorts.forEach(function(s){s.onclick=function(){sorts.forEach(function(o){o.setAttribute('aria-pressed',o===s)});shots.forEach(function(b){b.hidden=!!s.dataset.k&&b.dataset.k!==s.dataset.k});if(L)L.resize()}});
shots.forEach(function(b){b.onclick=function(){open(b,shots.filter(function(o){return!o.hidden}))}});

/* Google reviews: rows drift in opposite directions and speed up as the page scrolls. The live feed keeps the score fresh and adds anything new. */
$$('.rev').forEach(function(sec){
 var dlg=$('.rv-full',sec),rows=$$('.rv-row',sec).map(function(el,i){var t=$('.rv-track',el);return{el:el,belt:$('.rv-belt',el),t:t,dir:i%2?1:-1,x:0,w:0}}),paused=false,run=false,last=0,ly=scrollY,boost=0,btn=$('.rv-pause',sec);
 var now=new Date(),since=sec.dataset.asOf?Math.max(0,(now-new Date(sec.dataset.asOf))/2629800000):0;
 $$('[data-m]',sec).forEach(function(e){var m=Math.floor(+e.dataset.m+since),y=Math.floor(m/12);e.textContent=(m<1?'This month':m<2?'A month ago':m<12?m+' months ago':y<2?'A year ago':y+' years ago')+' · Google'});
 function short(){$$('.rv-card',sec).forEach(function(c){var p=$('.rv-text',c);c.classList.toggle('short',p.scrollHeight<=p.clientHeight+2)})}short();if(d.fonts)d.fonts.ready.then(short);
 function twin(r){var o=$('.rv-track+.rv-track',r.belt);if(o)o.remove();if(still)return;o=r.t.cloneNode(true);o.setAttribute('aria-hidden','true');$$('button',o).forEach(function(b){b.tabIndex=-1});r.belt.appendChild(o)}rows.forEach(twin);
 sec.addEventListener('click',function(e){var b=e.target.closest('.rv-more');if(!b)return;var c=b.closest('.rv-card');['name','meta','text'].forEach(function(k){$('.rv-'+k,dlg).textContent=$('.rv-'+k,c).textContent});dlg.showModal();dlg.scrollTop=0;if(L)L.stop()});dlg.addEventListener('close',function(){if(L)L.start()});dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
 function size(){rows.forEach(function(r){r.w=r.t.getBoundingClientRect().width;if(!r.x)r.x=r.w*(r.dir<0?.12:.4)})}
 function put(r){r.belt.style.transform='translate3d('+(-r.x).toFixed(1)+'px,0,0)'}
 if(still||!rows.length){if(btn)btn.hidden=true}else{size();addEventListener('resize',size);if(d.fonts)d.fonts.ready.then(size);
  rows.forEach(function(r){put(r);var sx=0,down=false;r.el.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')r.hold=true});r.el.addEventListener('pointerleave',function(){r.hold=false});r.el.addEventListener('focusin',function(){r.hold=true});r.el.addEventListener('focusout',function(){r.hold=false});
   r.el.addEventListener('pointerdown',function(e){down=true;sx=e.clientX});r.el.addEventListener('pointermove',function(e){if(!down)return;r.x=((r.x-(e.clientX-sx))%r.w+r.w)%r.w;sx=e.clientX;put(r)});['pointerup','pointercancel','pointerleave'].forEach(function(n){r.el.addEventListener(n,function(){down=false})})});
  btn.onclick=function(){paused=!paused;btn.setAttribute('aria-pressed',paused);btn.textContent=paused?'Play reviews':'Pause reviews'};
  var tick=function(t){if(!run)return;var dt=last?Math.min(60,t-last):16,y=scrollY;last=t;boost=Math.min(1600,boost*Math.pow(.9,dt/16)+Math.abs(y-ly)*1.1);ly=y;if(!paused&&!dlg.open)rows.forEach(function(r,i){if(!r.w)return;r.x=((r.x+r.dir*-1*((r.hold?0:(.03+i*.006)*dt)+boost*.06*dt/16))%r.w+r.w)%r.w;put(r)});requestAnimationFrame(tick)};
  new IntersectionObserver(function(e){var v=e[0].isIntersecting;if(v&&!run){run=true;last=0;ly=scrollY;size();requestAnimationFrame(tick)}else if(!v)run=false},{rootMargin:'150px 0px'}).observe(sec)}
 new IntersectionObserver(function(e,o){if(!e[0].isIntersecting)return;o.disconnect();
  fetch('/api/google-reviews',{headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(g){if(!g.configured||!g.reviews)return;if(g.rating)$$('[data-rate]').forEach(function(n){n.textContent=g.rating.toFixed(1)});if(g.userRatingsTotal)$$('[data-count]').forEach(function(n){n.textContent=g.userRatingsTotal});
   var from=new Date(sec.dataset.asOf);g.reviews.filter(function(r){return r.rating===5&&r.text&&r.text.length>40&&new Date(r.publishedAt)>from}).reverse().forEach(function(r){var c=$('.rv-card',sec).cloneNode(true),w=(r.authorName||'Google reviewer').trim().split(/\s+/);$('.rv-name',c).textContent=w[0]+(w.length>1?' '+w[w.length-1][0]+'.':'');$('.rv-meta',c).textContent=(r.relativeTime||'New')+' · Google';$('.rv-text',c).textContent=r.text;rows[0].t.prepend(c)});rows.slice(0,1).forEach(twin);short();if(!still)size()}).catch(function(){})},{rootMargin:'100% 0px'}).observe(sec)});

/* Bella: same chat service as the live site */
var KEY='sb-bella-chat-v1',st={};try{st=JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){}st.messages=Array.isArray(st.messages)?st.messages:[];
function keep(){try{sessionStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
var chat=$('.chat'),log=$('.chat .log'),ask=$('.chat textarea'),sendB=$('.chat .say button'),opener=$('.dock .talk'),busy=false,back;
var from=null;function end(){log.scrollTop=chat.classList.contains('tuck')?0:from&&from.isConnected?from.offsetTop-14:log.scrollHeight}
if(log&&window.ResizeObserver)new ResizeObserver(end).observe(log);
/* photo cards and small picture rows inside the chat */
function photos(ids,save){gallery.then(function(){ids=ids.filter(function(f){return GAL[f]});if(!ids.length)return;var w=d.createElement('div');w.className='shots'+(ids.length===1?' solo':'');ids.forEach(function(f,i){var b=d.createElement('button'),m=d.createElement('img'),t=d.createElement('span');b.type='button';m.src=BASE+'assets/work/'+f+'-s.webp';m.alt=GAL[f].a;m.loading='lazy';t.textContent=spanish()?GAL[f].es[0]:GAL[f].c;b.append(m,t);b.onclick=function(){openAt(ids.map(function(x){return{f:x}}),i)};w.appendChild(b)});tuck(false);log.appendChild(w);if(save!==false){st.messages.push({role:'photos',ids:ids});keep()}end()})}
function row(items){var w=d.createElement('div');w.className='stones';items.forEach(function(x){var b=d.createElement('button');b.type='button';b.style.backgroundImage='url('+BASE+x.img+')';b.title=x.t;b.setAttribute('aria-label',x.t);b.onclick=x.go;w.appendChild(b)});tuck(false);log.appendChild(w);end()}
function chips(l){var c=$('.chips',chat);c.replaceChildren.apply(c,l.map(function(x){var b=d.createElement('button');b.type='button';b.textContent=x.t;b.onclick=x.go;return b}));c.scrollLeft=0;end()}
/* her orb: in the chat, on the dock button and in the footer */
if(window.SBWave)$$('[data-wave]').forEach(SBWave.mount);addEventListener('sb-stone',function(e){SBWave.stone(BASE+'walkthrough/3d/stone/'+e.detail.k+'.webp')});
/* a call in the page. Her words and the visitor's appear here as they are said, and are not kept */
var how=$('.how',chat||d),lines={},clock;
function hello(){var E=spanish();return E?'Aquí estoy. ¿Qué le gustaría saber?':'I’m here. What would you like to know?'}
function callHer(o){if(!window.SBTalk)return;o=o||{};if(!chat.classList.contains('open'))chatOpen(true);var g=window.SBGuide,ctx=g&&g.pauseForCall?g.pauseForCall():null;SBTalk.start({es:spanish(),hello:g&&g.met?hello():undefined,about:ctx||'The visitor is on the '+($('.door')?'homepage':'page "'+d.title.split('|')[0].trim()+'"')+'.'}).then(function(ok){if(ok&&o.say)SBTalk.text(o.say)})}
function mmss(n){return(n/60|0)+':'+('0'+n%60).slice(-2)}
var SAYS={connecting:['Connecting','Conectando'],listening:['Listening','Escuchando'],thinking:['Thinking','Pensando'],speaking:['Speaking','Hablando']};
var WHY={idle:['I’ll stop listening now. Press “Talk to me here” when you need me.','Dejo de escuchar por ahora. Presione “Talk to me here” cuando me necesite.'],denied:['I can’t hear you, because the microphone is blocked for this page. Allow it from the icon next to the web address and try again, or call me at 551.313.9438.','No puedo oírle: el micrófono está bloqueado en esta página. Actívelo desde el icono junto a la dirección web, o llámeme al 551.313.9438.'],nomic:['I couldn’t find a microphone on this device. You can type to me here, or call me at 551.313.9438.','No encuentro un micrófono en este equipo. Puede escribirme aquí o llamarme al 551.313.9438.'],unsupported:['This browser can’t take calls. You can type to me here, or call me at 551.313.9438.','Este navegador no permite llamadas. Puede escribirme aquí o llamarme al 551.313.9438.'],off:['Calls from this page aren’t switched on yet. My phone works any time: 551.313.9438.','Las llamadas desde esta página todavía no están activas. Mi teléfono funciona siempre: 551.313.9438.'],busy:['I’m on a few calls right now. Try again in a minute, or call me at 551.313.9438.','Estoy en varias llamadas. Intente en un minuto, o llámeme al 551.313.9438.'],failed:['The call didn’t connect. Try again, or call me at 551.313.9438.','La llamada no se conectó. Intente de nuevo o llámeme al 551.313.9438.']};
if(chat)addEventListener('sb-call',function(e){var t=e.detail.state,E=spanish()?1:0,live=!!SAYS[t];chat.classList.toggle('calling',live);root.classList.toggle('on-call',live);chat.dataset.call=t;if(live){SB.langs&&SB.langs();how.textContent=SAYS[t][E]+(t==='connecting'?'':' · '+mmss(SBTalk.seconds));if(!clock)clock=setInterval(function(){var x=SAYS[SBTalk.state];if(x)how.textContent=x[E]+(SBTalk.state==='connecting'?'':' · '+mmss(SBTalk.seconds))},500);if(t==='connecting')lines={};return}
 clearInterval(clock);clock=null;how.textContent=E?'Asistente de IA':'AI assistant';var gh=$('.ghost',log);if(gh)gh.remove();var mb=$('.mute',chat);mb.setAttribute('aria-pressed',false);mb.textContent='Mute';if(t!=='ended')return;var w=WHY[e.detail.why];if(w){tuck(false);say('bella',w[E],false)}else if(e.detail.why!=='restart'&&e.detail.why!=='left'){var n=d.createElement('p');n.className='ended';n.textContent=E?'Llamada terminada':'Call ended';log.appendChild(n);end()}});
if(chat)addEventListener('sb-call-line',function(e){var x=e.detail;if(x.who==='fix'){if(lines[x.id]&&x.text)lines[x.id].textContent=x.text;return}var m=say(x.who,x.text,false);if(x.id)lines[x.id]=m});
/* what she is hearing, before the sentence is finished */
if(chat)addEventListener('sb-hearing',function(e){var g=$('.ghost',log);if(!e.detail){if(g)g.remove();return}if(!g){g=d.createElement('div');g.className='msg me ghost';log.appendChild(g)}g.textContent=e.detail;log.scrollTop=log.scrollHeight});
function side(o,left){chat.classList.toggle('side',o);chat.classList.toggle('left',o&&left);root.classList.toggle('guiding',o);if(!o)tuck(false)}
/* on a phone she can shrink to a small bar, so the showroom has the screen */
var fold=$('.fold',chat||d);function phone(){return innerWidth<700}
function tuck(o){o=!!o&&phone()&&chat.classList.contains('side');if(o===chat.classList.contains('tuck'))return;chat.classList.toggle('tuck',o);root.classList.toggle('tucked',o);fold.setAttribute('aria-expanded',!o);fold.setAttribute('aria-label',o?'Show the whole chat':'Make the chat smaller');if(o&&chat.contains(d.activeElement))fold.focus({preventScroll:true});end()}
/* the bar holds three lines of her words: keep the one she is saying in view (p: how far through she is) */
function follow(p){if(!chat.classList.contains('tuck'))return;var H=log.scrollHeight,y=Math.max(0,Math.min(H-log.clientHeight,(Math.floor(p*H/20)-1)*20));if(y>log.scrollTop+8)log.scrollTo({top:y,behavior:still?'auto':'smooth'})}
if(fold){fold.onclick=function(e){e.stopPropagation();tuck(!chat.classList.contains('tuck'))};log.addEventListener('click',function(){tuck(false)});addEventListener('resize',function(){if(!phone())tuck(false)})}
function say(who,t,save,parts){var m=d.createElement('div');m.className='msg'+(who==='visitor'?' me':'');m.textContent=t;log.appendChild(m);from=m;if(save!==false){st.messages.push({role:who,text:t});keep()}if(who==='bella'){SB.lastSaid=t;if(save!==false)dispatchEvent(new CustomEvent('sb-said',{detail:{parts:parts||[t],es:!!window.SBGuide&&SBGuide.lang()==='es'}}))}end();return m}
function mini(pre,save){if($('form',log)&&!$('form',log).hidden){end();return}pre=pre||{};var f=d.createElement('form');f.noValidate=true;
 f.innerHTML='<div class="f"><label for="cn">Name</label><input id="cn" autocomplete="name"><p class="er" hidden>Add your name.</p></div><div class="f"><label for="cp">Phone</label><input id="cp" type="tel" inputmode="tel" autocomplete="tel"><p class="er" hidden>Add a phone number with area code.</p></div><div class="f"><label for="ct">Project</label><select id="ct">'+['Kitchen Countertops','Bathroom Vanity','Fireplace Surround','Multiple Areas','Commercial','Repair','Other'].map(function(o){return'<option>'+o+'</option>'}).join('')+'</select></div><div class="f"><label for="cm">Stone</label><select id="cm">'+['Help me choose','Quartz','Quartzite','Marble','Granite','Soapstone','Porcelain'].map(function(o){return'<option>'+o+'</option>'}).join('')+'</select></div><p class="hint" hidden>Porcelain is by consultation only. We’ll talk through your project first.</p><input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="frame">Send request</button>';
 tuck(false);log.appendChild(f);var n=$('#cn',f),p=$('#cp',f),t=$('#ct',f),m=$('#cm',f),b=$('button',f);if(pre.project)t.value=pre.project;if(pre.material)m.value=pre.material;if(t.selectedIndex<0)t.selectedIndex=0;if(m.selectedIndex<0)m.selectedIndex=0;
 function por(){$('.hint',f).hidden=m.value!=='Porcelain'}m.onchange=por;por();
 function bad(i,x){i.setAttribute('aria-invalid',x);i.nextElementSibling.hidden=!x;return x}
 n.oninput=function(){if(n.value.trim())bad(n,false)};p.oninput=function(){if(!SB.phoneBad(p.value))bad(p,false)};
 f.onsubmit=function(e){e.preventDefault();var a=bad(n,!n.value.trim()),c=bad(p,SB.phoneBad(p.value));if(a||c)return(a?n:p).focus();if(b.disabled)return;b.disabled=true;b.textContent='Sending';
  send({fullName:n.value.trim(),phone:p.value.trim(),email:'',projectType:t.value,material:m.value,message:'Project: '+t.value+'\nMaterial: '+m.value,company:f.company.value,source:'Website Form - Chat Widget'}).then(function(){f.remove();st.formSent=true;st.messages=st.messages.filter(function(x){return x.role!=='form'});say('bella','Thanks. We have your request and will be in touch within one business day.');ask.focus()},function(){b.disabled=false;b.textContent='Send request';say('bella','That didn’t go through. Try again, or call 201.553.1919.',false)})};
 if(save!==false){st.messages.push({role:'form',prefill:pre});keep()}end()}
function post(t){return proof().then(function(h){h.Authorization='Bearer '+st.token;return fetch('/api/chat/message',{method:'POST',headers:h,body:JSON.stringify({message:t,pagePath:location.pathname})})})}
function session(){return proof().then(function(h){return fetch('/api/chat/session',{method:'POST',headers:h,body:'{}'})}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){if(!r.ok||!b.token)throw{say:b.message};st.token=b.token;keep()})})}
function talk(t){t=t.trim().slice(0,1000);if(busy||!t)return;if(window.SBTalk&&SBTalk.live){say('visitor',t,false);SBTalk.text(t);return}say('visitor',t);
 // the guide answers what it can right here; names and numbers typed for the form stay in the page and are never saved or sent on
 var mark=st.messages.length-1,r=window.SBGuide&&SBGuide.hear(t);if(r){if(r==='private'){st.messages.splice(mark,1);keep()}return}
 busy=true;sendB.disabled=true;track('cta_click',{ctaId:'chat-message',ctaType:'chat',ctaLabel:'Chat message sent',placement:'chat-widget'});var w=say('bella','One moment…',false);w.classList.add('wait');
 (st.token?Promise.resolve():session()).then(function(){return post(t)}).then(function(r){if(r.status===401||r.status===410){st.token='';return session().then(function(){return post(t)})}return r}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){if(!r.ok)throw{say:b.message};w.remove();say('bella',b.reply||'What would you like to know?');if(b.action&&b.action.type==='guide'&&window.SBGuide)SBGuide.run(b.action.tool,b.action.args);if(b.action&&b.action.type==='estimate_form'&&!st.formSent)window.SBGuide?SBGuide.form({project:b.action.project,material:b.action.material}):mini(b.action)})})
 .catch(function(e){w.remove();say('bella',e&&e.say||'I can’t answer right now. Call 201.553.1919, or leave your name and number below and we’ll get back to you.');if(!st.formSent)mini()})
 .then(function(){busy=false;sendB.disabled=false})}
function chatOpen(o){if(!chat)return;chat.classList.toggle('open',o);chat.inert=!o;opener.setAttribute('aria-expanded',o);if(o){back=d.activeElement;setTimeout(function(){(matchMedia('(hover:hover)').matches?ask:$('.x',chat)).focus({preventScroll:true})},60);end();track('cta_click',{ctaId:'chat-open',ctaType:'chat',placement:'chat-widget'})}else if(back&&chat.contains(d.activeElement)||d.activeElement===d.body)back&&back.focus({preventScroll:true})}
if(chat){chat.inert=true;say('bella','Hi, I’m Bella, Stone Bellisimo’s AI assistant. I can walk you through the shop, show you finished rooms, answer questions, or fill in your estimate form while you watch. Talk to me or type. ¿Prefiere español? Hábleme o escríbame en español.',false);
 st.messages.slice().forEach(function(m){m.role==='form'?st.formSent||mini(m.prefill,false):m.role==='photos'?photos(m.ids,false):say(m.role,m.text,false)});
 $$('.talk').forEach(function(b){b.onclick=function(){if(!root.classList.contains('touring'))side(false);else if(phone())side(true);/* never over the whole tour */chatOpen(b!==opener||!chat.classList.contains('open'))}});$('.x',chat).onclick=function(){if(window.SBTalk&&SBTalk.live)SBTalk.end();if(root.classList.contains('touring')&&(phone()||matchMedia('(hover:none)').matches)){/* closing her during the tour gives them the room to themselves */if(window.SBGuide)SBGuide.rest();side(false)}chatOpen(false)};
 $$('.here').forEach(function(b){b.onclick=function(){callHer()}});$('.hang',chat).onclick=function(){SBTalk.end()};$('.wave',chat).onclick=function(){SBTalk.cut()};$('.lang',chat).onclick=function(){SBGuide.setLang(!spanish());langs()};function langs(){var E=spanish();$('.lang',chat).textContent=E?'English':'Español'}SB.langs=langs;langs();$('.mute',chat).onclick=function(){var o=this.getAttribute('aria-pressed')!=='true';this.setAttribute('aria-pressed',o);this.textContent=o?'Muted':'Mute';SBTalk.mute(o)};
 Object.assign(SB,{gallery:gallery,say:say,photos:photos,row:row,chips:chips,side:side,tuck:tuck,follow:follow,jump:jump,call:callHer,base:BASE,open:function(o){if(o!==chat.classList.contains('open'))chatOpen(o)},focus:function(){if(matchMedia('(hover:hover)').matches&&chat.classList.contains('open'))ask.focus({preventScroll:true})}});
 $('[data-est]',chat).onclick=function(){if(st.formSent)return say('bella','Your request is already in. We’ll be in touch within one business day.');mini()};$('[data-ask]',chat).onclick=function(e){talk(e.currentTarget.dataset.ask)};
 $('.say',chat).onsubmit=function(e){e.preventDefault();var t=ask.value;ask.value='';talk(t)};ask.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('.say',chat).requestSubmit()}};
 d.addEventListener('keydown',function(e){if(e.key==='Escape'&&chat.classList.contains('open')&&!$('dialog[open]')&&!(window.SBTalk&&SBTalk.live))chatOpen(false)})}
})();
