// Where a visitor can stand. walk.png is a floor plan with 10 cm squares, drawn by the Blender build: white is something solid.
const X=-12,Y=-12.1,S=.1,W=280,H=272,R=2;
export class Plan{
 ready=false;
 async load(url){const im=await createImageBitmap(await(await fetch(url)).blob()),c=new OffscreenCanvas(W,H),g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,W,H).data,wall=new Uint8Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X+(i+.5)*S,y=Y+(j+.5)*S,out=y<.3?(x<-7||x>15||y<-11.5||y>-.15&&!(x>-4.2&&x<-2.9)):x<-7.3||x>6.4||x>.2&&y>9.6;wall[j*W+i]=d[((H-1-j)*W+i)*4]>127||out?1:0}
  // (the back of the workshop is left out: there is nothing to see there)
  // keep a body's width from everything, then keep only floor you can reach from the street
  const f=new Uint8Array(W*H).fill(1);for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(wall[j*W+i])for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++)if(a*a+b*b<=R*R+1&&i+a>=0&&i+a<W&&j+b>=0&&j+b<H)f[(j+b)*W+i+a]=0;
  const ok=new Uint8Array(W*H),q=[this.cell(0,-8)];ok[q[0]]=1;while(q.length){const c=q.pop();for(const n of[c-1,c+1,c-W,c+W])if(n>=0&&n<W*H&&f[n]&&!ok[n]){ok[n]=1;q.push(n)}}
  this.ok=ok;this.room=new Uint8Array(W*H);for(let j=3;j<H-3;j++)for(let i=3;i<W-3;i++){const c=j*W+i;if(ok[c])this.room[c]=ok[c-3]+ok[c+3]+ok[c-3*W]+ok[c+3*W]===4?2:1}this.ready=true}
 cell(x,y){return Math.floor((y-Y)/S)*W+Math.floor((x-X)/S)}
 at(c){return{x:X+(c%W+.5)*S,y:Y+(Math.floor(c/W)+.5)*S}}
 can(x,y){return this.ok[this.cell(x,y)]===1}
 /** Move, sliding along walls instead of sticking to them. */
 slide(p,dx,dy){let{x,y}=p;if(!this.can(x,y)){const n=this.nearest(x,y,0);if(n){x+=(n.x-x)*.3;y+=(n.y-y)*.3}return{x,y}}if(this.can(x+dx,y+dy))return{x:x+dx,y:y+dy};if(this.can(x+dx,y))x+=dx;else if(this.can(x,y+dy))y+=dy;return{x,y}}
 /** The closest free floor to a point, at least `gap` metres from it, preferring the side you are on. */
 nearest(x,y,gap=0,me){let b=null,s=1e9;const n=Math.ceil((gap+2.5)/S),c0=Math.floor((x-X)/S),r0=Math.floor((y-Y)/S);if(!gap&&this.can(x,y))return{x,y};for(let j=r0-n;j<=r0+n;j++)for(let i=c0-n;i<=c0+n;i++){if(i<0||j<0||i>=W||j>=H||!this.ok[j*W+i])continue;const p=this.at(j*W+i),d=Math.hypot(p.x-x,p.y-y);if(d<gap)continue;const k=d+(me?.3*Math.hypot(p.x-me.x,p.y-me.y):0);if(k<s){s=k;b=p}}return b}
 clear(a,b){const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.05);for(let i=1;i<n;i++)if(!this.can(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true}
 /** Shortest comfortable walk between two points, as corner points. */
 route(a,b){const s=this.nearest(a.x,a.y),e=this.nearest(b.x,b.y);if(!s||!e)return[{...a},{x:b.x,y:b.y}];const A=this.cell(s.x,s.y),Z=this.cell(e.x,e.y),g=new Float32Array(W*H).fill(1e9),from=new Int32Array(W*H).fill(-1),heap=[[0,A]];g[A]=0;const zx=Z%W,zy=Math.floor(Z/W);
  const push=n=>{heap.push(n);let i=heap.length-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let m=i,c=2*i+1;if(c<heap.length&&heap[c][0]<heap[m][0])m=c;if(c+1<heap.length&&heap[c+1][0]<heap[m][0])m=c+1;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
  while(heap.length){const[,c]=pop();if(c===Z)break;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!i&&!j)continue;const n=c+j*W+i;if(!this.ok[n]||i&&j&&!(this.ok[c+i]&&this.ok[c+j*W]))continue;const k=g[c]+(i&&j?1.414:1)*(this.room[n]===2?1:1.7);if(k<g[n]-1e-4){g[n]=k;from[n]=c;push([k+Math.hypot(n%W-zx,Math.floor(n/W)-zy),n])}}}
  let P=[];for(let c=Z;c>=0;c=from[c])P.push(this.at(c));P.reverse();P=[{x:a.x,y:a.y},...P,{x:b.x,y:b.y}];const o=[P[0]];for(let i=0;i<P.length-1;){let j=Math.min(P.length-1,i+90);while(j>i+1&&!this.clear(P[i],P[j]))j--;o.push(P[j]);i=j}return o}
 along(p,s){for(let i=1;i<p.length;i++){const L=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);if(s<=L||i===p.length-1){const u=L?Math.min(1,s/L):1;return{x:p[i-1].x+(p[i].x-p[i-1].x)*u,y:p[i-1].y+(p[i].y-p[i-1].y)*u}}s-=L}return p[p.length-1]}
}
