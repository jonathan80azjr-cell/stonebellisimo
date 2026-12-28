/* Talking to Bella in the page. The browser's microphone goes to her voice agent and her voice comes back, with a time for every letter so her face can follow.
   Where the link comes from: the live site mints a one-time link at /api/voice/session, so no key is ever in the page. The preview sets window.SB_VOICE to a separate test agent.
   SBCall.start({hello, es, about}) must run from a click. State changes arrive as "sb-call" events: connecting, listening, thinking, speaking, ended, and why it ended. */
(function(){
var state='idle',me=null,wait=function(ms){return new Promise(function(r){setTimeout(r,ms)})};
function set(s,why){if(s===state&&!why)return;state=s;if(me&&me.own||why==='own'){if(me&&me.o.on&&s!=='ended'&&s!=='connecting')me.o.on(s);return}if(window.SBWave)SBWave.mood(s==='listening'?'listen':s==='thinking'||s==='connecting'?'think':'idle');dispatchEvent(new CustomEvent('sb-call',{detail:{state:s,why:why||''}}))}
var MIC='class M extends AudioWorkletProcessor{constructor(){super();this.r=sampleRate/16000;this.p=0;this.a=0;this.n=0;this.o=new Int16Array(800);this.k=0}process(i){const x=i[0][0];if(x)for(let j=0;j<x.length;j++){this.a+=x[j];this.n++;this.p++;if(this.p>=this.r){this.p-=this.r;const v=Math.max(-1,Math.min(1,this.a/this.n));this.a=this.n=0;this.o[this.k++]=v*32767;if(this.k===800){this.port.postMessage(this.o.slice());this.k=0}}}return true}}registerProcessor("sb-mic",M)';
function b64(u8){var s='';for(var i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(0,u8.subarray(i,i+8192));return btoa(s)}
function un64(t){var s=atob(t),u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
var clean=function(t){return String(t||'').replace(/\[[^\]\n]{1,40}\]/g,' ').replace(/\s+([,.!?…])/g,'$1').replace(/\s+/g,' ').trim()};
async function link(){if(window.SB_VOICE)return'wss://api.elevenlabs.io/v1/convai/conversation?agent_id='+encodeURIComponent(window.SB_VOICE);
 var r=await fetch('/api/voice/session',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).catch(function(){return null});if(!r||!r.ok)throw{why:r&&r.status===429?'busy':'off'};var b=await r.json().catch(function(){return{}});if(!b.signedUrl)throw{why:'off'};return b.signedUrl}
async function start(o){o=o||{};if(me)end('restart');var c=me={live:true,o:o,own:!!o.own,t0:Date.now(),L:[],src:[],at:0,cut:-1,tools:0,muted:false,rate:16000};set('connecting');
 if(!navigator.mediaDevices||!window.AudioWorkletNode){me=null;set('ended','unsupported');return false}
 // both sound paths are opened inside the click, or phones keep them silent
 var A=window.AudioContext||window.webkitAudioContext;try{c.out=new A({sampleRate:16000})}catch(e){c.out=new A()}c.out.resume();c.gain=c.out.createGain();c.an=c.out.createAnalyser();c.an.fftSize=256;c.buf=new Float32Array(256);c.gain.connect(c.an);c.an.connect(c.out.destination);
 if(!o.own)try{c.mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}catch(e){if(me===c)finish(c,/NotAllowed|Security/.test(e.name)?'denied':'nomic');return false}
 if(me!==c){c.mic&&c.mic.getTracks().forEach(function(t){t.stop()});return false}
 try{if(c.mic){c.inp=new A();c.inp.resume();await c.inp.audioWorklet.addModule(URL.createObjectURL(new Blob([MIC],{type:'text/javascript'})))}c.url=await link()}catch(e){finish(c,e&&e.why||'failed');return false}if(me!==c)return false;
 var ws=c.ws=new WebSocket(c.url),send=c.send=function(m){if(ws.readyState===1)ws.send(JSON.stringify(m))};
 return new Promise(function(done){var opened=false,late=setTimeout(function(){if(!opened){finish(c,'failed');done(false)}},12000);
  ws.onopen=function(){var a={};if(o.hello!==undefined)a.first_message=o.hello;if(o.es)a.language='es';c.es=!!o.es;send({type:'conversation_initiation_client_data',conversation_config_override:{agent:a}})};
  ws.onerror=function(){clearTimeout(late);if(me===c)finish(c,'failed');done(false)};
  ws.onclose=function(e){clearTimeout(late);if(me===c)drain(c).then(function(){if(me===c)finish(c,e.code===1000||e.code===1005||opened?'done':'failed')});done(opened)};
  ws.onmessage=function(m){if(me!==c)return;var x;try{x=JSON.parse(m.data)}catch(e){return}
   if(x.type==='conversation_initiation_metadata'){opened=true;clearTimeout(late);var f=/_(\d+)$/.exec(x.conversation_initiation_metadata_event.agent_output_audio_format||'');c.rate=f?+f[1]:16000;
     if(c.mic){c.node=new AudioWorkletNode(c.inp,'sb-mic');c.inp.createMediaStreamSource(c.mic).connect(c.node);var z=c.inp.createGain();z.gain.value=0;c.node.connect(z);z.connect(c.inp.destination);/* silent, but some browsers only run what leads to the speakers */c.node.port.onmessage=function(e){var q=0,i;for(i=0;i<800;i+=4)q+=e.data[i]*e.data[i];c.ear=Math.sqrt(q/200)/32768;if(!c.muted)send({user_audio_chunk:b64(new Uint8Array(e.data.buffer))})};SBWave.hear(function(){return c.ear||0})}
     if(o.about)send({type:'contextual_update',text:o.about});if(window.SBWave)SBWave.say(c.L,function(){return c.out.currentTime<c.at?(c.out.currentTime-(c.out.outputLatency||c.out.baseLatency||0))*1000:null},function(){c.an.getFloatTimeDomainData(c.buf);var s=0;for(var i=0;i<256;i++)s+=c.buf[i]*c.buf[i];return Math.sqrt(s/256)},c.es);
     set('listening');c.tick=setInterval(function(){beat(c)},90);done(true)}
   else if(x.type==='ping')setTimeout(function(){send({type:'pong',event_id:x.ping_event.event_id})},x.ping_event.ping_ms||0);
   else if(x.type==='audio')play(c,x.audio_event);
   else if(x.type==='interruption'){dispatchEvent(new Event('sb-call-cut'));c.cut=Math.max(c.cut,x.interruption_event.event_id-1);hush(c)}
   else if(x.type==='agent_response'){c.think=false;var t=clean(x.agent_response_event.agent_response);if(t)tell('bella',t,x.agent_response_event.event_id)}
   else if(x.type==='agent_response_correction'){tell('fix',clean(x.agent_response_correction_event.corrected_agent_response),x.agent_response_correction_event.event_id)}
   else if(x.type==='user_transcript'){var u=String(x.user_transcription_event.user_transcript||'').trim();if(u&&!/^[.…\s]+$/.test(u)){c.think=Date.now();tell('visitor',u)}}
   else if(x.type==='agent_tool_response'&&x.agent_tool_response.tool_name==='language_detection'){}
   else if(x.type==='client_tool_call')tool(c,x.client_tool_call)}})}
function tell(who,text,id){if(me&&me.own&&who==='bella'&&me.o.said)me.o.said(text);dispatchEvent(new CustomEvent('sb-call-line',{detail:{who:who,text:text,id:id}}))}
/** Put a piece of her voice right after the last one, and note when each letter will be heard. */
function play(c,a){if(a.event_id<=c.cut||!a.audio_base_64)return;var u=un64(a.audio_base_64),n=u.length>>1,i16=new Int16Array(u.buffer,0,n),b=c.out.createBuffer(1,n,c.rate),f=b.getChannelData(0);for(var i=0;i<n;i++)f[i]=i16[i]/32768;
 var s=c.out.createBufferSource(),t=Math.max(c.out.currentTime+.06,c.at);s.buffer=b;s.connect(c.gain);s.start(t);c.at=t+b.duration;c.src.push(s);s.onended=function(){c.src=c.src.filter(function(q){return q!==s})};c.think=false;c.heard=Date.now();
 var l=a.alignment;if(l&&l.chars){if(/[¿¡ñáéíóú]/.test(l.chars.join('')))c.esHeard=true;for(i=0;i<l.chars.length;i++)c.L.push([l.chars[i],t*1000+l.char_start_times_ms[i],l.char_durations_ms[i]]);if(c.L.length>900)c.L.splice(0,400)}}
function hush(c){c.src.forEach(function(s){try{s.stop()}catch(e){}});c.src=[];c.at=0;c.L.length=0}
var speaking=function(c){return c.out.currentTime<c.at};
function beat(c){if(me!==c)return;if(c.think&&Date.now()-c.think>9000)c.think=false;set(speaking(c)?'speaking':c.think||c.tools?'thinking':'listening')}
async function drain(c){for(var i=0;i<120&&me===c&&speaking(c);i++)await wait(100)}
/** Wait until she has finished what she is saying, so the screen never runs ahead of her voice. */
async function quiet(){var c=me;if(!c)return;for(var i=0;i<8&&!speaking(c);i++)await wait(90);for(i=0;i<260&&me===c&&speaking(c);i++)await wait(80)}
/** Resolves true once she has said something and finished, or false if she stayed silent or the call ended. */
async function spoke(n0){var c=me;if(!c)return false;for(var i=0;i<(n0||90)&&me===c&&!speaking(c);i++)await wait(90);if(!c||me!==c||!speaking(c))return false;for(var q=0,n=0;q<7&&n<500&&me===c;n++){await wait(100);q=speaking(c)||c.own&&c.tools?0:q+1}return me===c}
/** One question, one answer, then hang up. The microphone is never sent. Used by talk.js. */
async function ask(t,o){o.own=true;o.hello='';if(!await start(o))return false;me.think=Date.now();me.send({type:'user_message',text:t});var ok=await spoke(130);if(me&&me.own)finish(me,'own');return ok}
async function tool(c,q){c.tools++;var r;try{var f=window.SBGuide&&SBGuide.voice[q.tool_name];r=f?await f(q.parameters||{}):{ok:false,note:'That is not available on this page.'}}catch(e){console.warn('tool',q.tool_name,e);r={ok:false,note:'That did not work on their screen. Carry on by voice.'}}c.tools--;if(me===c)c.send({type:'client_tool_result',tool_call_id:q.tool_call_id,result:JSON.stringify(r),is_error:false})}
function finish(c,why){if(!c.live)return;if(c.own)why='own';c.live=false;if(me===c)me=null;clearInterval(c.tick);hush(c);try{c.ws&&c.ws.close()}catch(e){}if(c.mic)c.mic.getTracks().forEach(function(t){t.stop()});[c.inp,c.out].forEach(function(x){if(x&&x.state!=='closed')x.close().catch(function(){})});if(window.SBWave){SBWave.hush();if(!c.own)SBWave.hear(null)}state='';if(!c.own)set('ended',why||'you');state='idle'}
function end(why){if(me)finish(me,why||'you')}
addEventListener('pagehide',function(){end('left')});
window.SBCall={ask:ask,start:start,end:end,quiet:quiet,spoke:spoke,nudge:function(t){if(me&&me.send){me.think=Date.now();me.send({type:'user_message',text:t})}},get live(){return!!me},get state(){return state},get seconds(){return me?Math.round((Date.now()-me.t0)/1000):0},
 mute:function(m){if(me){me.muted=m;me.mic&&me.mic.getAudioTracks().forEach(function(t){t.enabled=!m})}},text:function(t){if(!me||!me.send)return false;hush(me);me.think=Date.now();me.send({type:'user_message',text:t});return true},note:function(t){if(me&&me.send)me.send({type:'contextual_update',text:t})}};
})();
