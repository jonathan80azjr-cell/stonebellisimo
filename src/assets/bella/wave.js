/* Bella, drawn as one orb of polished stone. Clouds drift slowly inside it at rest. When she talks it swells and stirs with every vowel, using the time the voice service gives for every letter:
   "ah" opens it wide, "ee" stirs it fast and tight, "oo" rolls low and slow, "m" nearly closes it. It takes its colors from the stone the visitor picked.
   SBWave.mount(el) puts her somewhere. SBWave.say(letters, clock, loudness, spanish) makes her talk, SBWave.hush() stops, SBWave.mood('listen'|'think'|'idle'), SBWave.hear(level) follows the visitor's voice, SBWave.stone(url) colors her like a stone. */
(function(){
var d=document,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,spots=[],PAL=[[1,.99,.97],[.86,.78,.67],[.55,.42,.29]],goal=PAL.map(function(c){return c.slice()});/* pearl, sand and bronze until a stone is picked */
/* what each sound does: how wide the orb opens, then how much of a slow roll, a swell, a stir and a fine shimmer is in it */
var V={rest:[0,1,0,0,0],A:[1,1,.35,.1,0],O:[.9,1,.05,.12,0],U:[.55,1,0,0,0],E:[.74,.25,1,.3,.05],I:[.6,.05,.35,1,.35],H:[.6,.6,.8,.1,0],R:[.42,.5,.6,.3,0],L:[.46,.3,.6,.5,.1],S:[.26,0,.1,.5,1],F:[.2,0,.2,.4,1],M:[.07,1,0,0,0]};
var cur=V.rest.slice(),talk=null,mood='idle',ear=null,on=false,flow=0,last=0,gl,cv,U;
var isV=function(c){return/[aeiouáéíóúy]/.test(c)};
/** The mouth for one letter, reading its neighbours, because English spells one sound many ways. half = 0 or 1, first or second part of the letter. */
function shape(L,i,half,es){var g=function(k){var x=L[i+k];return x?x[0].normalize('NFD')[0].toLowerCase():' '},c=g(0),n=g(1),p=g(-1),n2=g(2);
 if(!/[a-z]/.test(c))return'rest';if(/[mbp]/.test(c))return'M';if(/[fv]/.test(c))return'F';if(c==='w'||c==='q')return'U';if(!isV(c))return/[szcxjg]/.test(c)?'S':/[ltdnk]/.test(c)?'L':c==='r'?'R':c==='h'?(isV(n)?shape(L,i+1,0,es):'H'):'H';
 if(es)return{a:'A',e:'E',i:'I',y:'I',o:'O',u:'U'}[c];var end=!/[a-z]/.test(n),magic=/[bcdfgklmnprstvz]/.test(n)&&n2==='e'&&!/[a-z]/.test(g(3));
 if(c==='a')return/[iy]/.test(n)?half?'I':'E':/[uw]/.test(n)?'O':p==='e'?'I':magic?half?'I':'E':'A';
 if(c==='e')return n==='e'||n==='a'||p==='e'||p==='i'?'I':/[iy]/.test(n)?half?'I':'E':n==='r'?'R':n==='w'?'U':end&&!isV(p)&&/[a-z]/.test(g(-2))?'S':'E';
 if(c==='i'||c==='y')return end&&c==='y'&&/[a-z]/.test(g(-2))?'I':n==='g'&&n2==='h'||magic||end&&!isV(p)?half?'I':'A':n==='r'?'R':'I';
 if(c==='o')return n==='o'||p==='o'?'U':/[uw]/.test(n)?half?'U':p==='y'||p==='f'?'O':'A':end&&p==='t'?'U':'O';
 return n==='r'?'R':magic||p==='o'||p==='e'||end?'U':'H'}
function letterAt(L,t){var a=talk.i||0;if(L[a]&&L[a][1]>t)a=0;while(a<L.length-1&&L[a+1][1]<=t)a++;talk.i=a;return a}
/** The wave she should be making right now, or null when she is quiet. */
function want(){if(!talk)return null;var t=talk.clock(),L=talk.L;if(t===null||!L.length)return null;t+=40;var i=letterAt(L,t),x=L[i];if(!x||t>x[1]+x[2]+160||t<x[1]-30)return null;var s=shape(L,i,(t-x[1])/Math.max(1,x[2])>.5?1:0,talk.es);
 if(/[LSHRF]/.test(s)&&x[2]<60)for(var k of[1,-1,2]){var y=L[i+k];if(y&&isV(y[0].toLowerCase())&&Math.abs(y[1]-x[1])<130){var v=V[shape(L,i+k,0,talk.es)],u=V[s];return v.map(function(q,j){return q*.65+u[j]*.35})}}return V[s]||V.rest}
var VS='attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
var FS='precision highp float;varying vec2 v;uniform vec2 r;uniform float t,a,px,k;uniform vec3 A,B,C;'+
'float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}'+
'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'+
'float f(vec2 p){return n(p)*.68+n(mat2(1.5,1.1,-1.1,1.5)*p+7.3)*.24+n(p*3.7+2.1)*.08;}'+
'void main(){vec2 p=v*r/min(r.x,r.y);float R=.78+.15*a,g=atan(p.y,p.x);R+=a*.014*(sin(g*3.+t*2.3)+sin(g*2.-t*1.7));float d=length(p)/R,e=px/R;'+
'vec4 o=vec4(0.);if(d<1.+e){float z=sqrt(max(0.,1.-d*d));vec2 q=p/R*(1.-.18*z);'+
'vec2 w=vec2(f(q*1.15+vec2(t*.20,-t*.13)),f(q*1.15+vec2(5.2-t*.17,1.3+t*.19)))-.5;float m=f(q*(1.05+.3*k)+(2.2+1.3*a)*w+vec2(-t*.09,t*.14))-.5;'+
'float x=.52+q.y*.34-q.x*.12+m*(1.5+.7*a);vec3 c=mix(C,B,smoothstep(.02,.52,x));c=mix(c,A,smoothstep(.40,.88,x));'+
'c*=.86+.16*sqrt(z);c=mix(c,C,.22*pow(1.-z,2.6)*smoothstep(.5,-.9,q.y));'+
'float al=1.-smoothstep(1.-e,1.+e,d);o=vec4(min(c,1.)*al,al);}'+
'float s=max(0.,1.-smoothstep(R*.96,1.,length(p)));vec3 hc=mix(A,B,.5);float ha=s*s*(.06+.30*a);o+=vec4(hc,1.)*ha*(1.-o.a);gl_FragColor=o;}';
function build(){cv=d.createElement('canvas');gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)return false;var P=gl.createProgram();[[35633,VS],[35632,FS]].forEach(function(x){var s=gl.createShader(x[0]);gl.shaderSource(s,x[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,35713))console.warn(gl.getShaderInfoLog(s));gl.attachShader(P,s)});gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);gl.useProgram(P);
 gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,5126,false,0,0);U={};['r','t','a','px','k','A','B','C'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});return true}
/** Color the orb like a stone the visitor picked: its light, middle and dark tones. */
function stone(url){var im=new Image();im.onload=function(){var c=d.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),n=40;c.width=c.height=n;x.drawImage(im,0,0,n,n);var D=x.getImageData(0,0,n,n).data,L=[];for(var i=0;i<D.length;i+=4)L.push([D[i]/255,D[i+1]/255,D[i+2]/255]);var y=function(q){return q[0]*.3+q[1]*.59+q[2]*.11};L.sort(function(a,b){return y(b)-y(a)});
 var part=function(a,b){var s=[0,0,0],m=L.slice(Math.floor(a*L.length),Math.ceil(b*L.length));m.forEach(function(q){for(var j=0;j<3;j++)s[j]+=q[j]/m.length});return s},g=[part(0,.2),part(.4,.6),part(.93,1)],m=y(g[1]);
 // the light part always stays near white, so she glows even in black stone, and the other two keep enough contrast to swirl
 g[0]=g[0].map(function(q){return .72+.28*q});g[1]=g[1].map(function(q){return Math.max(m>.55?q*.86:q*1.15+.10,.2)});var b=y(g[1]);if(b-y(g[2])<.24)g[2]=g[1].map(function(q){return q*.6});g[2]=g[2].map(function(q){return Math.max(q,.13)});goal=g;wake()};im.src=url}
function paint(now){spots=spots.filter(function(s){return s.el.isConnected});if(!spots.length||d.hidden){on=false;return}var dt=Math.min(.05,(now-last)/1000)||.016;last=now;
 var g=want(),loud=g&&talk.loud?talk.loud():null,amp=1,e=1-Math.exp(-dt*17);if(loud!==null)amp=Math.max(.35,Math.min(1.15,.4+loud*4));var lv=0;
 if(!g){if(mood==='listen'){lv=ear?Math.min(1,ear()*7):0;g=[.17+lv*.55,.9,.5,.2+lv*.35,.1]}else if(mood==='think')g=[.16,.1,.3,1,0];else g=[.2,1,.35,.05,0]}
 if(calm&&!talk)g=[.12,1,.3,0,0];for(var i=0;i<5;i++)cur[i]+=((i?g[i]:Math.max(talk&&!calm?.24:0,g[0]*amp*1))-cur[i])*e;flow+=dt*(calm?0:.5+cur[0]*1.1+cur[3]*cur[0]*1.2);for(i=0;i<3;i++)for(var j=0;j<3;j++)PAL[i][j]+=(goal[i][j]-PAL[i][j])*(calm?1:1-Math.exp(-dt*3));
 spots.forEach(function(s){if(!s.el.offsetParent&&getComputedStyle(s.el).position!=='fixed')return;var W=s.c.clientWidth,H=s.c.clientHeight,q=Math.min(2,devicePixelRatio||1),w=Math.round(W*q),h=Math.round(H*q);if(!w||!h)return;if(s.c.width!==w||s.c.height!==h){s.c.width=w;s.c.height=h}if(cv.width<w||cv.height<h){cv.width=Math.max(cv.width,w);cv.height=Math.max(cv.height,h)}
  gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.enable(3089);gl.clearColor(0,0,0,0);gl.clear(16384);var n=cur[1]+cur[2]+cur[3]+cur[4]||1;gl.uniform2f(U.r,w,h);gl.uniform1f(U.t,flow);gl.uniform1f(U.a,Math.min(1.05,cur[0]));gl.uniform1f(U.px,1.6/Math.min(w,h));gl.uniform1f(U.k,Math.min(w,h)<130?0:(cur[3]+cur[4])/n);gl.uniform3fv(U.A,PAL[0]);gl.uniform3fv(U.B,PAL[1]);gl.uniform3fv(U.C,PAL[2]);gl.drawArrays(4,0,3);
  s.x.clearRect(0,0,w,h);s.x.drawImage(cv,0,cv.height-h,w,h,0,0,w,h)});
 if(calm&&!talk&&(paint.still=(paint.still||0)+1)>40){on=false;paint.still=0;return}requestAnimationFrame(paint)}
function wake(){if(!on&&spots.length&&gl){on=true;last=performance.now();requestAnimationFrame(paint)}}
d.addEventListener('visibilitychange',wake);addEventListener('resize',wake);
window.SBWave={mount:function(el){if(!gl&&!build()){el.hidden=true;return el}var c=d.createElement('canvas');c.setAttribute('aria-hidden','true');el.appendChild(c);spots.push({el:el,c:c,x:c.getContext('2d')});wake();return el},
 say:function(letters,clock,loud,es){talk={L:letters,clock:clock,loud:loud,es:!!es};wake()},hush:function(){talk=null},mood:function(m){mood=m;wake()},hear:function(f){ear=f},stone:stone,shape:shape,V:V};
})();
