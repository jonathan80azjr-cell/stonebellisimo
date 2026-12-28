/* Talking to Bella without a meter running.
   Calls to her voice agent are billed for every connected minute, even while nobody speaks. So the page listens with the browser's own speech recognition, which is free,
   answers what it knows with lines recorded once in her voice, and opens the paid line only for a question it doesn't know: one question, one answer, then it hangs up.
   Browsers without speech recognition get the live call for the whole conversation (call.js).
   Same events and controls as a live call: "sb-call" for the state, "sb-call-line" for what was said. */
(function(){
var SR=window.SpeechRecognition||window.webkitSpeechRecognition,S=null,IDX=null,A=null,BASE=new URL('./',document.currentScript.src).href,touch=matchMedia('(hover:none)').matches,wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
function set(s,why){if(S&&S.state===s&&!why)return;if(S)S.state=s;SBWave.mood(s==='listening'?'listen':s==='thinking'||s==='connecting'?'think':'idle');dispatchEvent(new CustomEvent('sb-call',{detail:{state:s,why:why||''}}))}
function tell(who,t){dispatchEvent(new CustomEvent('sb-call-line',{detail:{who:who,text:t}}))}
/* ---- her recorded lines: say/index.json has the words and the time of every letter; the key is a short code made from the text ---- */
function key(t,es){var h=2166136261;t=(es?'es|':'en|')+t;for(var i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(36)}
function index(){return IDX||(IDX=fetch(BASE+'say/index.json').then(function(r){return r.ok?r.json():{}}).catch(function(){return{}}))}
/** One audio player for everything recorded. Phones only let it play later if it was first used inside a tap. */
function audio(tap){if(!A){A=new Audio();A.preload='auto'}if(tap){A.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';var p=A.play();p&&p.catch(function(){})}return A}
async function clip(k,e,es,mine){var a=audio(),T=0,L=[].map.call(e.s,function(c,i){var x=[c,T,e.d[i]];T+=e.d[i];return x});a.src=BASE+'say/'+k+'.mp3';var ok=await a.play().then(function(){return true},function(){return false});if(!mine())return;if(!ok){a.pause();return}
 SBWave.say(L,function(){return a.paused||a.ended?null:a.currentTime*1000},null,es);var t0=Date.now();while(mine()&&!a.ended&&!a.error&&Date.now()-t0<T+5000)await wait(50);if(mine())SBWave.hush()}
/* ---- speaking: whatever the guide says in the chat is also said out loud, one piece after another ---- */
addEventListener('sb-said',function(e){if(S&&!S.hold&&e.detail.parts.length){S.q.push({p:e.detail.parts,es:e.detail.es});if(!S.talking)speak()}});
async function speak(){var s=S,n=++s.turn,mine=function(){return S===s&&s.turn===n};s.talking=true;deaf();var I=await index();while(mine()&&s.q.length){var x=s.q.shift();for(var i=0;i<x.p.length&&mine();i++){var k=key(x.p[i],x.es),e=I[k];if(e){set('speaking');await clip(k,e,x.es,mine)}else console.info('no recording:',x.p[i])}}
 if(mine()){s.talking=false;s.heard=Date.now();if(s.bye)end('done');else listen()}}
function hush(){if(!S)return;S.turn++;S.q=[];S.talking=false;if(A)A.pause();SBWave.hush()}
/* ---- listening ---- */
function deaf(){var r=S&&S.rec;if(r){S.rec=null;r.onend=r.onresult=r.onerror=null;try{r.abort()}catch(e){}ghost('')}}
function ghost(t){dispatchEvent(new CustomEvent('sb-hearing',{detail:t}))}
function listen(){var s=S;if(!s||s.rec||s.talking||s.hold||s.busy)return;set('listening');if(s.muted)return;var r=s.rec=new SR();r.lang=s.es?'es-US':'en-US';r.interimResults=true;r.continuous=!touch;r.maxAlternatives=1;
 r.onresult=function(e){var t='',f='';for(var i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)f+=e.results[i][0].transcript;else t+=e.results[i][0].transcript}s.level=1;s.heard=Date.now();if(t)ghost(t);if(f.trim()){ghost('');heard(f.trim())}};
 r.onspeechstart=function(){s.level=.7};
 r.onerror=function(e){if(S!==s)return;if(e.error==='not-allowed'&&!s.mic)return end('denied');if(e.error==='audio-capture')return end('nomic');if(/network|service-not-allowed|not-allowed|language-not-supported/.test(e.error))live(s)};
 r.onend=function(){if(S!==s||s.rec!==r)return;s.rec=null;setTimeout(function(){if(S===s)listen()},s.tries++>40?1500:180)};
 try{r.start()}catch(e){s.rec=null;setTimeout(function(){if(S===s)listen()},400)}}
/** The browser can't do speech recognition after all: carry on as a live call. */
function live(s){if(s.gone)return;s.gone=true;var o=s.o;quit();SBCall.start({es:s.es,hello:s.said?'':undefined,about:o.about})}
async function heard(t,typed){var s=S;if(!s)return;deaf();s.tries=0;s.busy=true;if(!typed)tell('visitor',t);s.log.push('Visitor: '+t);set('thinking');await wait(120);if(S!==s)return;
 if(/^\W*(bye|goodbye|that'?s all|that is all|hang up|end call|adios|chao|eso es todo|colgar)\b/i.test(t.normalize('NFD').replace(/[\u0300-\u036f]/g,'')))s.bye=true;
 var r=SBGuide.hear(t,true);s.es=SBGuide.lang()==='es';if(r==='private')s.log.pop();if(!r){s.bye=false;await askLive(s,t)}s.busy=false;if(S!==s)return;await wait(60);if(S===s&&!s.talking)listen()}
/** A question the page has no answer for: open the paid line, get one answer, hang up. */
async function askLive(s,t){set('thinking');s.paid++;var ok=window.SBCall&&await SBCall.ask(t,{es:s.es,about:'You are answering one question by voice, then the line closes; the page listens for free in between. Answer in one or two short sentences. The talk so far:\n'+s.log.slice(-7,-1).join('\n'),on:function(x){if(S===s)set(x==='speaking'?x:'thinking')},said:function(x){s.log.push('Bella: '+x)}});if(!ok&&S===s)SBGuide.dunno()}
function quit(){var s=S;if(!s)return;deaf();hush();S=null;clearInterval(s.tick);if(s.mic)s.mic.getTracks().forEach(function(x){x.stop()});if(s.ctx)s.ctx.close().catch(function(){});SBWave.hear(null);ghost('')}
function end(why){if(!S){if(window.SBCall)SBCall.end(why);return}if(window.SBCall)SBCall.end('own');quit();SBWave.mood('idle');dispatchEvent(new CustomEvent('sb-call',{detail:{state:'ended',why:why||'you'}}))}
/** Must run from a click. o: hello (say this first), es, about */
async function start(o){o=o||{};if(S)quit();if(!SR||window.SB_LIVE)return SBCall.start(o);audio(true);index();var s=S={o:o,state:'',es:!!o.es,q:[],turn:0,log:[],tries:0,paid:0,level:0,heard:Date.now(),t0:Date.now()};set('connecting');
 if(!touch&&navigator.mediaDevices){try{s.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){if(S===s)end(/NotAllowed|Security/.test(e.name)?'denied':'nomic');return false}if(S!==s){s.mic.getTracks().forEach(function(x){x.stop()});return false}
  try{var C=s.ctx=new(window.AudioContext||window.webkitAudioContext)(),n=C.createAnalyser(),b=new Float32Array(512);n.fftSize=512;C.createMediaStreamSource(s.mic).connect(n);SBWave.hear(function(){n.getFloatTimeDomainData(b);var q=0;for(var i=0;i<512;i++)q+=b[i]*b[i];return Math.sqrt(q/512)})}catch(e){}}
 else SBWave.hear(function(){s.level*=.95;return s.level*.12*(.6+.4*Math.sin(Date.now()/90))});
 s.tick=setInterval(function(){if(S===s&&s.state==='listening'&&Date.now()-s.heard>120000)end('idle')},4000);s.said=true;SBGuide.hello(!!o.hello);return true}
window.SBTalk={start:start,end:end,audio:audio,key:key,hush:hush,get live(){return!!S||!!(window.SBCall&&SBCall.live)},get state(){return S?S.state:window.SBCall?SBCall.state:'idle'},get seconds(){return S?Math.round((Date.now()-S.t0)/1000):window.SBCall?SBCall.seconds:0},get paid(){return S?S.paid:0},get saver(){return!!S},
 mute:function(m){if(!S)return SBCall.mute(m);S.muted=m;if(S.mic)S.mic.getAudioTracks().forEach(function(t){t.enabled=!m});m?deaf():listen()},
 text:function(t){if(!S)return SBCall.text(t);hush();heard(t,true)},
 /** Tap her while she talks and she stops to listen. */
 cut:function(){if(S&&(S.talking||S.hold)){dispatchEvent(new Event('sb-self'));hush();if(S){S.hold=false;listen()}return true}return false},
 /** The recorded tour has the floor. */
 hold:function(h){if(!S)return;S.hold=h;if(h){deaf();hush();set('speaking')}else if(!S.talking)listen()},
 lang:function(e){if(S){S.es=e;if(S.rec){deaf();listen()}}}};
addEventListener('pagehide',function(){quit()});
})();
