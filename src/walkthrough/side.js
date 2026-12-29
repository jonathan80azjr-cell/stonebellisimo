// The samples on the counter by the wall: twelve on a black stand and four lying in front. They are built here, not in Blender, so they need no new bake.
// They share the picture the racks use (3d/stone/samples), so each one knows its stone and can be clicked like the rest.
// Measurements are Blender metres: x across the room, y away from the street, z up. The counter is x -.64 to -.02, y 2.5 to 4.1, top at .9.
const TOP=.9,W=.1,L=.15,TH=.012,LEAN=18*Math.PI/180;
const BACK=['our-island','soft-grey','taupe','gold','night','rust'],FRONT=['pure','concrete','midnight','statuario','silver','waves'],LOOSE=['pepper','sand','blackgold','soapstone'];
export const onSide=p=>p.x>-.75&&-p.z>2.4;// is this point (three.js axes) on that counter?
/** Add them to the room. lamp: the baked light picture, k: turns its brightness into what these shapes carry. */
export function sideSamples(THREE,room,cells,lamp,k){
 const g=room.getObjectByName('pshow'),find=n=>{let m;room.traverse(o=>{if(!m&&o.isMesh&&o.material.name===n)m=o});return m},top=find('st_coffee'),st=find('st_samples'),bl=find('black');if(!g||!top||!st||!bl)return;
 const light=reader(top,lamp,k),V=(x,y,z)=>[x,y,z];
 const mesh=()=>({p:[],n:[],u:[],c:[]}),S=mesh(),B=mesh();
 // one flat four-sided face, seen from the side its corners run anticlockwise on
 function quad(m,P,U){const a=P[0],e=P[1].map((v,i)=>v-a[i]),f=P[2].map((v,i)=>v-a[i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1,N=n.map(v=>v/l);
  for(const i of[0,1,2,0,2,3]){const q=P[i],b=light(q[0],q[1]),s=Math.sqrt(.6+.4*Math.max(0,N[2]));m.p.push(q[0],q[2],-q[1]);m.n.push(N[0],N[2],-N[1]);m.u.push(...(U?U[i]:[0,0]));m.c.push(b[0]*s,b[1]*s,b[2]*s,1)}}
 function box(m,a,b){const[x0,y0,z0]=a,[x1,y1,z1]=b;quad(m,[V(x0,y0,z1),V(x1,y0,z1),V(x1,y1,z1),V(x0,y1,z1)]);quad(m,[V(x0,y1,z0),V(x0,y0,z0),V(x0,y0,z1),V(x0,y1,z1)]);quad(m,[V(x1,y0,z0),V(x1,y1,z0),V(x1,y1,z1),V(x1,y0,z1)]);quad(m,[V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1)]);quad(m,[V(x1,y1,z0),V(x0,y1,z0),V(x0,y1,z1),V(x1,y1,z1)])}
 // a sample with softened edges. o: middle of its lower edge at the back, ex: across, ey: up its length, ez: the way its face looks
 function sample(k,o,ex,ey,ez){const c=cells.lastIndexOf(k);if(c<0)return;const cx=c%16,cy=c>>4,u0=cx/16+.0012,u1=(cx+1)/16-.0012,v0=(cy*192)/2048+.0012,v1=((cy+1)*192)/2048-.0012,e=.0022;
  const at=(x,y,z)=>o.map((v,i)=>v+ex[i]*x+ey[i]*y+ez[i]*z),uv=(x,y)=>[u0+(u1-u0)*(x/W+.5),v1-(v1-v0)*y/L],a=W/2;
  quad(S,[at(-a+e,e,TH),at(a-e,e,TH),at(a-e,L-e,TH),at(-a+e,L-e,TH)],[uv(-a,0),uv(a,0),uv(a,L),uv(-a,L)]);
  const R=[[-a,0],[a,0],[a,L],[-a,L]],I=R.map(([x,y])=>[Math.max(-a+e,Math.min(a-e,x)),Math.max(e,Math.min(L-e,y))]);
  for(let i=0;i<4;i++){const j=(i+1)%4,T=[uv(...R[i]),uv(...R[j]),uv(...I[j]),uv(...I[i])];quad(S,[at(...R[i],0),at(...R[j],0),at(...R[j],TH-e),at(...R[i],TH-e)],T);quad(S,[at(...R[i],TH-e),at(...R[j],TH-e),at(...I[j],TH),at(...I[i],TH)],T)}}
 const y1=4,step=.107,up=[Math.sin(LEAN),0,Math.cos(LEAN)],face=[-Math.cos(LEAN),0,Math.sin(LEAN)],right=[0,-1,0],y0=y1-6*step;
 // the stand: a base, a step behind it, and a lip on each to hold the samples
 box(B,[-.305,y0-.012,TOP],[-.1,y1+.012,TOP+.014]);box(B,[-.19,y0-.012,TOP+.014],[-.1,y1+.012,TOP+.15]);box(B,[-.305,y0-.012,TOP+.014],[-.297,y1+.012,TOP+.03]);box(B,[-.19,y0-.012,TOP+.15],[-.182,y1+.012,TOP+.166]);
 BACK.forEach((k,i)=>sample(k,[-.166,y1-step*(i+.5),TOP+.152],right,up,face));FRONT.forEach((k,i)=>sample(k,[-.281,y1-step*(i+.5),TOP+.016],right,up,face));
 LOOSE.forEach((k,i)=>{const t=[.1,-.06,.05,-.12][i],c=Math.cos(t),s=Math.sin(t);sample(k,[-.545+.012*(i%2),y1-.09-.15*i,TOP+.0006],[s,-c,0],[c,s,0],[0,0,1])});
 for(const[m,src,n]of[[S,st,'side_samples'],[B,bl,'side_stand']]){const q=new THREE.BufferGeometry();for(const[a,d,z]of[['position',m.p,3],['normal',m.n,3],['uv',m.u,2],['color',m.c,4]])q.setAttribute(a,new THREE.Float32BufferAttribute(d,z));const o=new THREE.Mesh(q,src.material);o.name=n;g.add(o)}
}
/** The light lying on the counter, read off the baked picture, so they always match the room even after a new bake. */
function reader(top,lamp,k){const g=top.geometry,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv1,I=g.index,F=[];let a0=1,b0=1,a1=0,b1=0;
 for(let i=0;i<I.count;i+=3){const t=[0,1,2].map(j=>I.getX(i+j));if(t.some(v=>N.getY(v)<.9||Math.abs(P.getY(v)-TOP)>.01))continue;F.push(t.map(v=>[P.getX(v),-P.getZ(v),T.getX(v),T.getY(v)]));for(const v of t){a0=Math.min(a0,T.getX(v));a1=Math.max(a1,T.getX(v));b0=Math.min(b0,T.getY(v));b1=Math.max(b1,T.getY(v))}}
 if(!F.length)return()=>[.5,.5,.5];const w=48,h=48,c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(lamp,a0*lamp.width,b0*lamp.height,Math.max(1,(a1-a0)*lamp.width),Math.max(1,(b1-b0)*lamp.height),0,0,w,h);const D=x.getImageData(0,0,w,h).data,lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 return(X,Y)=>{let best=null,bd=1e9;for(const[A,B,C]of F){const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-7)continue;const p=((B[1]-C[1])*(X-C[0])+(C[0]-B[0])*(Y-C[1]))/d,q=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/d,r=1-p-q,o=Math.max(0,-p,-q,-r);if(o<bd){bd=o;best=[A[2]*p+B[2]*q+C[2]*r,A[3]*p+B[3]*q+C[3]*r]}}
  const px=Math.max(0,Math.min(w-1,((best[0]-a0)/(a1-a0||1)*w)|0)),py=Math.max(0,Math.min(h-1,((best[1]-b0)/(b1-b0||1)*h)|0)),i=(py*w+px)*4;return[0,1,2].map(j=>Math.sqrt(lin(D[i+j])*k))}}
