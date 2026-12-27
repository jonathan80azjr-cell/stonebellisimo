/* Shared by the homepage and the portfolio page. */
(function(){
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

/* full-size photos */
var box=$('.big-ph'),set=[],at=0;
function show(i){at=(i+set.length)%set.length;var b=set[at],m=$('img',b),big=$('.big-ph img');big.src=m.src.replace(/-s\.webp$/,'.webp');big.alt=m.alt;$('.big-ph figcaption').textContent=$('span',b).textContent}
function open(b,list){set=list;show(list.indexOf(b));box.showModal();if(L)L.stop()}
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

/* Google reviews: the page carries a saved copy, then swaps in the newest from the live feed */
var cards=$('.cards');
function clamp(){$$('.card').forEach(function(c){var p=$('blockquote p',c),m=$('.more',c);if(!c.classList.contains('all'))m.hidden=p.scrollHeight<=p.clientHeight+2})}
if(cards){cards.addEventListener('click',function(e){var m=e.target.closest('.more');if(!m)return;var c=m.closest('.card'),a=c.classList.toggle('all');m.textContent=a?'Show less':'Read more';m.setAttribute('aria-expanded',a)});
 clamp();if(d.fonts)d.fonts.ready.then(clamp);addEventListener('resize',clamp);
 new IntersectionObserver(function(e,o){if(!e[0].isIntersecting)return;o.disconnect();
  fetch('/api/google-reviews',{headers:{accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(g){if(!g.configured||!g.reviews||!g.reviews.length)return;
   var tpl=$('.card',cards),out=g.reviews.map(function(r){var c=tpl.cloneNode(true);c.classList.remove('all');$('blockquote p',c).textContent=r.text;$('cite',c).textContent=r.authorName||'Google reviewer';$('small',c).textContent=r.relativeTime||'';$('.more',c).textContent='Read more';
    var n=Math.max(1,Math.min(5,Math.round(r.rating||5)));$$('.stars svg',c).forEach(function(s,i){s.style.opacity=i<n?1:.22});$('.stars',c).setAttribute('aria-label',n+' out of 5 stars');return c});
   cards.replaceChildren.apply(cards,out);if(g.rating)$$('[data-rate]').forEach(function(n){n.textContent=g.rating.toFixed(1)});if(g.userRatingsTotal)$$('[data-count]').forEach(function(n){n.textContent=g.userRatingsTotal});clamp()}).catch(function(){})},{rootMargin:'100% 0px'}).observe(cards)}

/* Bella: same chat service as the live site */
var KEY='sb-bella-chat-v1',st={};try{st=JSON.parse(sessionStorage.getItem(KEY)||'{}')}catch(e){}st.messages=Array.isArray(st.messages)?st.messages:[];
function keep(){try{sessionStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
var chat=$('.chat'),log=$('.chat .log'),ask=$('.chat textarea'),sendB=$('.chat .say button'),opener=$('.dock .talk'),busy=false,back;
function end(){log.scrollTop=log.scrollHeight}
function say(who,t,save){var m=d.createElement('div');m.className='msg'+(who==='visitor'?' me':'');m.textContent=t;log.appendChild(m);if(save!==false){st.messages.push({role:who,text:t});keep()}end();return m}
function mini(pre,save){if($('form',log)&&!$('form',log).hidden){end();return}pre=pre||{};var f=d.createElement('form');f.noValidate=true;
 f.innerHTML='<div class="f"><label for="cn">Name</label><input id="cn" autocomplete="name"><p class="er" hidden>Add your name.</p></div><div class="f"><label for="cp">Phone</label><input id="cp" type="tel" inputmode="tel" autocomplete="tel"><p class="er" hidden>Add a phone number with area code.</p></div><div class="f"><label for="ct">Project</label><select id="ct">'+['Kitchen Countertops','Bathroom Vanity','Fireplace Surround','Multiple Areas','Commercial','Repair','Other'].map(function(o){return'<option>'+o+'</option>'}).join('')+'</select></div><div class="f"><label for="cm">Stone</label><select id="cm">'+['Help me choose','Quartz','Quartzite','Marble','Granite','Soapstone','Porcelain'].map(function(o){return'<option>'+o+'</option>'}).join('')+'</select></div><p class="hint" hidden>Porcelain is by consultation only. We’ll talk through your project first.</p><input class="hp" name="company" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="frame">Send request</button>';
 log.appendChild(f);var n=$('#cn',f),p=$('#cp',f),t=$('#ct',f),m=$('#cm',f),b=$('button',f);if(pre.project)t.value=pre.project;if(pre.material)m.value=pre.material;if(t.selectedIndex<0)t.selectedIndex=0;if(m.selectedIndex<0)m.selectedIndex=0;
 function por(){$('.hint',f).hidden=m.value!=='Porcelain'}m.onchange=por;por();
 function bad(i,x){i.setAttribute('aria-invalid',x);i.nextElementSibling.hidden=!x;return x}
 n.oninput=function(){if(n.value.trim())bad(n,false)};p.oninput=function(){if(!SB.phoneBad(p.value))bad(p,false)};
 f.onsubmit=function(e){e.preventDefault();var a=bad(n,!n.value.trim()),c=bad(p,SB.phoneBad(p.value));if(a||c)return(a?n:p).focus();if(b.disabled)return;b.disabled=true;b.textContent='Sending';
  send({fullName:n.value.trim(),phone:p.value.trim(),email:'',projectType:t.value,material:m.value,message:'Project: '+t.value+'\nMaterial: '+m.value,company:f.company.value,source:'Website Form - Chat Widget'}).then(function(){f.remove();st.formSent=true;st.messages=st.messages.filter(function(x){return x.role!=='form'});say('bella','Thanks. We have your request and will be in touch within one business day.');ask.focus()},function(){b.disabled=false;b.textContent='Send request';say('bella','That didn’t go through. Try again, or call 201.553.1919.',false)})};
 if(save!==false){st.messages.push({role:'form',prefill:pre});keep()}end()}
function post(t){return proof().then(function(h){h.Authorization='Bearer '+st.token;return fetch('/api/chat/message',{method:'POST',headers:h,body:JSON.stringify({message:t,pagePath:location.pathname})})})}
function session(){return proof().then(function(h){return fetch('/api/chat/session',{method:'POST',headers:h,body:'{}'})}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){if(!r.ok||!b.token)throw{say:b.message};st.token=b.token;keep()})})}
function talk(t){t=t.trim().slice(0,1000);if(busy||!t)return;busy=true;sendB.disabled=true;say('visitor',t);track('cta_click',{ctaId:'chat-message',ctaType:'chat',ctaLabel:'Chat message sent',placement:'chat-widget'});var w=say('bella','One moment…',false);w.classList.add('wait');
 (st.token?Promise.resolve():session()).then(function(){return post(t)}).then(function(r){if(r.status===401||r.status===410){st.token='';return session().then(function(){return post(t)})}return r}).then(function(r){return r.json().catch(function(){return{}}).then(function(b){if(!r.ok)throw{say:b.message};w.remove();say('bella',b.reply||'What would you like to know?');if(b.action&&b.action.type==='estimate_form'&&!st.formSent)mini(b.action)})})
 .catch(function(e){w.remove();say('bella',e&&e.say||'I can’t answer right now. Call 201.553.1919, or leave your name and number below and we’ll get back to you.');if(!st.formSent)mini()})
 .then(function(){busy=false;sendB.disabled=false})}
function chatOpen(o){if(!chat)return;chat.classList.toggle('open',o);chat.inert=!o;opener.setAttribute('aria-expanded',o);if(o){back=d.activeElement;setTimeout(function(){(matchMedia('(hover:hover)').matches?ask:$('.x',chat)).focus({preventScroll:true})},60);end();track('cta_click',{ctaId:'chat-open',ctaType:'chat',placement:'chat-widget'})}else if(back&&chat.contains(d.activeElement)||d.activeElement===d.body)back&&back.focus({preventScroll:true})}
if(chat){chat.inert=true;say('bella','Hi, I’m Bella, Stone Bellisimo’s AI assistant. Ask me about stone, prices or timing. ¿Prefiere español? Escríbame en español.',false);
 st.messages.slice().forEach(function(m){m.role==='form'?st.formSent||mini(m.prefill,false):say(m.role,m.text,false)});
 $$('.talk').forEach(function(b){b.onclick=function(){chatOpen(b!==opener||!chat.classList.contains('open'))}});$('.x',chat).onclick=function(){chatOpen(false)};
 $('[data-est]',chat).onclick=function(){if(st.formSent)return say('bella','Your request is already in. We’ll be in touch within one business day.');mini()};$('[data-ask]',chat).onclick=function(e){talk(e.currentTarget.dataset.ask)};
 $('.say',chat).onsubmit=function(e){e.preventDefault();var t=ask.value;ask.value='';talk(t)};ask.onkeydown=function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('.say',chat).requestSubmit()}};
 d.addEventListener('keydown',function(e){if(e.key==='Escape'&&chat.classList.contains('open')&&!$('dialog[open]'))chatOpen(false)})}
})();
