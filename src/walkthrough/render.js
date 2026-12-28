// The look of the walkthrough. Bounced light is baked; everything a camera would notice up close is worked out live:
// surfaces (procedural noise, relief, roughness, light passing through stone and leaves, bright rims), light (soft sun shadows, contact shading, mirror reflections,
// caustics off water) and air (dusty fog with light shafts), then one film-like tone curve over all of it.
import * as THREE from '../assets/vendor/three/three.module.min.js';
const v3=(x,y,z)=>new THREE.Vector3(x,y,z),C=THREE.ShaderChunk;
// Rooms, for reflections that line up with the walls (three.js axes: x, up, -depth)
export const ROOM={show:{min:v3(-7.2,0,-7.6),max:v3(0,3.35,-.28),at:v3(-3.4,1.55,-1.9),light:v3(-.35,.8,.45)},shop:{min:v3(.3,0,-15),max:v3(9.5,5.4,-.28),at:v3(3,1.8,-6.6),light:v3(-.1,.85,.5)},ext:{light:v3(-.569,.669,.478)},street:{light:v3(-.569,.669,.478)}};
/** How bright the street reads: 1 outside, more when it is seen from indoors through the glass. */
export const OUT={value:1};
/** How much each point is worked over: 2 everything, 1 lighter, 0 the least. FAST is on while a reflection is being drawn: nobody can see fine grain in those. */
export const QUAL={value:2},FAST={value:0};
/** One small block of random values, read instead of worked out: the same soft noise for a fraction of the effort. */
export const GRAIN={value:null};
export function grain(){const n=64,d=new Uint8Array(n*n*n);let x=20131;for(let i=0;i<d.length;i++){x^=x<<13;x^=x>>>17;x^=x<<5;d[i]=x>>>8&255}const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RedFormat;t.type=THREE.UnsignedByteType;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;GRAIN.value=t;return t}
/** Seconds, for water, dust and drifting haze. */
export const TIME={value:0};
const FLAT=new THREE.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2});
/** An unseen twin of a solid shape, drawn before everything else, so the look of a point is only ever worked out for what is in front. Twins sit on layer 1, which reflections and clicks don't look at. */
export function twin(o){const t=new THREE.Mesh(o.geometry,FLAT);t.renderOrder=-10;t.layers.set(1);t.matrixAutoUpdate=false;t.raycast=()=>{};o.add(t);return t}
/** The low sun that comes in through the door and the arched windows. The same direction and strength as 'sunIn' in build2.py, which baked its bounce. */
export const SUN={dir:{value:v3(-.22,.5,.84).normalize()},col:{value:new THREE.Color(9,8.01,6.66)},map:{value:null},mat:{value:new THREE.Matrix4()}};
const SW=21,SD=30; // the shadow picture covers 21 m across and 30 m deep
/** The floor's marble, medallion and border, from floor.py. */
export const FLOOR={tile:{value:null},med:{value:null},bor:{value:null}};
const NOISE=`precision highp sampler3D;uniform sampler3D tN;float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tN,(i+f+.5)/64.,0.).r;}
/* worked out in full where the slope matters: polished stone and walls seen up close */float vs(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return vn(p)*.55+vn(p*2.3+7.)*.3+vn(p*5.1+3.)*.15;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
/* 16 even steps in a 4 by 4 pattern: a 4 by 4 blur takes it away completely */float b4(vec2 p){ivec2 i=ivec2(p)&3;int x=i.x^i.y;return (float(((x&1)<<3)|((i.y&1)<<2)|((x&2))|((i.y&2)>>1))+.5)/16.;}`;
// soft sun shadows: find what is in the way, and blur the edge more the farther away it is
const SHADOW=top=>`uniform sampler2D tSh;uniform mat4 mSh;uniform vec3 uSd,uSc;
float sun(vec3 w,float rot){if(w.y>${top})return 0.;/* above the ceilings there is no sky to see */vec3 c=(mSh*vec4(w,1.)).xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 0.;float b=0.,k=0.,a=rot*6.2832,s=0.;
 if(uF>.5||uQ<.5){for(int i=0;i<8;i++){float t=float(i)*2.39996;s+=step(c.z-.001,textureLod(tSh,c.xy+vec2(cos(t),sin(t))*sqrt(float(i)+.5)*${(.018/SW).toFixed(6)},0.).x);}return s*.125;}
 int n=uQ>1.5?24:18,m=n/2;for(int i=0;i<12;i++){if(i>=m)break;float r=sqrt((float(i)+.5)/float(m)),t=float(i)*2.39996+a;float z=textureLod(tSh,c.xy+r*vec2(cos(t),sin(t))*${(.1/SW).toFixed(6)},0.).x;if(z<c.z-.0009){b+=z;k++;}}
 /* most of a room is either plainly in the sun or plainly out of it: stop there */if(k<.5)return 1.;if(k>float(m)-.5)return 0.;float R=clamp((c.z-b/k)*${(SD*.034).toFixed(3)},.007,.17)/${SW.toFixed(1)};
 for(int i=0;i<24;i++){if(i>=n)break;float r=sqrt((float(i)+.5)/float(n)),t=float(i)*2.39996+a;s+=step(c.z-.0009-R*.02,textureLod(tSh,c.xy+r*vec2(cos(t),sin(t))*R,0.).x);}return s/float(n);}`;
// standing water: [x, y, half width, half depth] in Blender metres. Outside after rain, and in the shop where the saw and the wet grinder run.
const POOL={ext:[[-1.75,-.95,.85,.34],[-5.4,-1.2,.8,.36],[2.3,-2.35,1.25,.4],[4.6,-1.05,1.2,.4],[7.6,-2.3,1.0,.42],[-3.6,-3.66,1.7,.17],[4.4,-3.66,1.9,.17],[-1.2,-8.3,1.5,.7]],shop:[[4.75,7.55,.85,.34],[6.6,9.5,1.15,.5],[3.0,10.35,.75,.3],[7.6,11.6,1.3,.5],[2.6,3.6,.6,.24]]};
const WATER=z=>`const int NP=${POOL[z].length};float pool(vec2 p){float m=-9.;vec4 P[NP];${POOL[z].map((q,i)=>`P[${i}]=vec4(${q.map(x=>x.toFixed(3)).join()});`).join('')}
 for(int i=0;i<NP;i++)m=max(m,1.-length((p-P[i].xy)/P[i].zw));return m>-1.?m*.75-.16+(fb(vec3(p*1.7,4.))-.5)*1.1+(vn(vec3(p*7.,2.))-.5)*.07:-1.;}`;
const CAUS=`float caus(vec2 p,float t){vec2 u=mod(p*6.2832,6.2832)-250.,i=u;float c=1.;for(int n=0;n<4;n++){float s=t*(1.-3.5/float(n+1));i=u+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x));c+=1./length(vec2(u.x/(sin(i.x+s)/.005),u.y/(cos(i.y+s)/.005)));}c=1.17-pow(c/4.,1.4);return min(pow(abs(c),8.),3.);}`;
// large tiles laid as a diagonal herringbone, an inlaid border near the walls and a round medallion half under the island
const TILES=`uniform sampler2D tTile,tMed,tBor;vec3 fN;float fR;
vec3 marbleFloor(vec2 p){vec2 q=mat2(.70711,-.70711,.70711,.70711)*p/.305,ci=floor(q);float k=mod(ci.x-ci.y,4.);vec2 o=ci;bool hz=k<1.5;if(abs(k-1.)<.5)o.x-=1.;if(abs(k-2.)<.5)o.y-=1.;
 vec2 sz=hz?vec2(2,1):vec2(1,2),lo=q-o,d=min(lo,sz-lo)*.305,gx=dFdx(p)/1.5,gy=dFdy(p)/1.5;float e=min(d.x,d.y),fw=max(length(fwidth(p)),.0004);
 float h1=h31(vec3(o,3.)),h2=h31(vec3(o,9.)),h3=h31(vec3(o,17.));vec2 l=(hz?lo:lo.yx)*.305/1.5;if(h3>.5)l=vec2(.407,.203)-l;
 vec3 c=textureGrad(tTile,l+vec2(h1*.58,h2*.79),gx,gy).rgb;c=mix(vec3(dot(c,vec3(.33))),c,.78)*vec3(.77,.785,.78);c*=.93+.15*h3;c=mix(c,c*vec3(1.03,.985,.95),h1);
 float cr=smoothstep(.022,.004,abs(vn(vec3(p*7.+vn(vec3(p*3.,1.))*2.,h1*40.))-.5))*smoothstep(.52,.66,vn(vec3(p*2.6,h2*30.)));
 float j=1.-smoothstep(.0021,.0021+fw,e);fR=mix(.27+.16*(fb(vec3(p*3.1,2.))-.5)+cr*.1,.75,j);c=mix(c*(1.-cr*.05),vec3(.56,.46,.40)*(.8+.4*vn(vec3(p*30.,1.))),j);
 vec2 s=vec2(lo.x<sz.x*.5?-1.:1.,lo.y<sz.y*.5?-1.:1.)*(d.x<d.y?vec2(1,0):vec2(0,1))*smoothstep(.007,.002,e)*.16*smoothstep(.01,.002,fw);s=mat2(.70711,.70711,-.70711,.70711)*s;
 vec4 b=vec4(p.x+6.88,p.x+.32,p.y-.66,p.y-7.28);vec2 uv=vec2(-1.);if(p.x>-6.93&&p.x<-.27&&p.y>.61&&p.y<7.33){if(abs(b.x)<.05)uv=vec2(p.y/.4,b.x/.1+.5);else if(abs(b.y)<.05)uv=vec2(p.y/.4,.5-b.y/.1);if(abs(b.z)<.05)uv=vec2(p.x/.4,b.z/.1+.5);else if(abs(b.w)<.05)uv=vec2(p.x/.4,.5-b.w/.1);}
 if(uv.y>=0.){c=textureGrad(tBor,uv,dFdx(p)/.25,dFdy(p)/.25).rgb;fR=.17+.1*(vn(vec3(p*40.,1.))-.5);s*=0.;}
 vec2 m=p-vec2(-3.4,2.98);if(dot(m,m)<.5776){c=textureGrad(tMed,vec2(.5+m.x/1.6,.5-m.y/1.6),dFdx(p)/1.6,dFdy(p)/1.6).rgb;fR=.1+.05*fb(vec3(p*5.,3.));s*=0.;}
 fN=vec3(s.x,0.,-s.y);return c;}`;
// what each material is made of. bump: [fine grain per metre, its height, slow unevenness per metre, its height]. sss: how much light passes through, and its colour. smudge: how uneven the polish is.
const PAINT=[110,.00009,3.1,.0005],FX={cream:{bump:[64,.0006,1.7,.0022]},ceil:{bump:[150,.0014,3,.0004]},trim:{bump:PAINT},white:{bump:PAINT},navy:{bump:PAINT,smudge:.5},greyA:{bump:PAINT,smudge:.4},greyB:{bump:PAINT,smudge:.4},greyC:{bump:PAINT,smudge:.4},black:{bump:PAINT,smudge:.6},espresso:{smudge:.5},cherry:{smudge:.5},basetile:{bump:[40,.0003,4,.0004],smudge:.4},
 rollup:{bump:[90,.0001,2.2,.0012]},steel:{smudge:.7},chrome:{smudge:.6},alu:{smudge:.6},darksteel:{bump:[70,.0002,3,.0006],smudge:.5},paint2:{bump:PAINT},
 leaf:{sss:[.62,1,.22,.85]},ph_potted_plant_04:{sss:[.62,1,.25,.6]},bowl:{sss:[1,.86,.68,.4],bump:[38,.0003,6,.0005]},paper:{sss:[1,.96,.88,.35]},leather:{sss:[1,.8,.66,.14]},taupe:{sss:[1,.85,.7,.12]},rugp:{bump:[420,.0009,4,.0006]},weave:{sss:[1,.8,.5,.12]},weaved:{sss:[1,.7,.4,.1]}};
const fx=n=>/^st_/.test(n)?{sss:n==='st_pepper'?[1,.95,.9,.12]:[1,.93,.84,.34],bump:[0,0,4.5,.00007],smudge:.9}:/^lf/.test(n)?{sss:[.9,.8,.35,.7]}:FX[n]||{};
/** Dress a glTF material. o: zone, vlight (baked light kept in the corners of the shape), wear, mirror, leaf, name, taps (shadow quality) */
export function dress(m,o){
 const R=ROOM[o.zone],F=fx(o.name||''),indoor=o.zone==='show'||o.zone==='shop',tile=o.name==='tile',wet=o.zone==='shop'?o.name==='concrete':/^(paver|road|walk|curb)$/.test(o.name),wz=o.zone==='shop'?'shop':'ext',glow=!wet&&(o.zone==='ext'||o.zone==='shop'&&/^(block|st_hoist|st_table|st_slab.|slat|timber|white)$/.test(o.name)),none=[0,0,0,0];
 const U={uL:{value:R.light.clone().normalize()},uV:{value:o.vlight||0},uWear:{value:o.wear||0},uOcc:{value:o.occ||1},uHaze:{value:o.zone==='street'?.0015:0},uTime:TIME,tN:GRAIN,uQ:QUAL,uF:FAST,uB:{value:new THREE.Vector4(...(F.bump||none))},uS:{value:new THREE.Vector4(...(F.sss||none))},uSm:{value:F.smudge||0}};
 if(indoor)Object.assign(U,{tSh:SUN.map,mSh:SUN.mat,uSd:SUN.dir,uSc:SUN.col});if(tile)Object.assign(U,{tTile:FLOOR.tile,tMed:FLOOR.med,tBor:FLOOR.bor});
 if(o.zone==='street')U.uOut=OUT;if(R.min)Object.assign(U,{uMin:{value:R.min},uMax:{value:R.max},uAt:{value:R.at}});if(o.mirror)Object.assign(U,{uMir:{value:o.mirror.tex},uRes:o.mirror.res,uMirY:o.mirror.yv,uMirOn:o.mirror.on});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;${o.vlight?'attribute vec4 light;varying vec3 vL;':''}`).replace('#include <project_vertex>',`#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;${o.vlight?'vL=light.rgb;':''}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;uniform vec3 uL;uniform float uV,uWear,uOcc,uHaze,uTime,uQ,uF,uSm;uniform vec4 uB,uS;${o.zone==='street'?'uniform float uOut;':''}${R.min?'uniform vec3 uMin,uMax,uAt;':''}${o.vlight?'varying vec3 vL;':''}${o.mirror?'uniform sampler2D uMir;uniform vec2 uRes;uniform float uMirY,uMirOn;':''}\n${NOISE}\n${indoor?SHADOW(o.zone==='show'?'3.2':'4.9'):''}\n${wet||glow?WATER(wz)+CAUS:''}\n${tile?TILES:''}
vec3 bumpN(vec3 p,vec3 n,float h){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1)*(gl_FrontFacing?1.:-1.);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}`)
  // surface colour: slow and fine procedural noise, so no wall or board is one flat colour
  .replace('#include <map_fragment>',`#include <map_fragment>\nfloat nA=fb(vW*.6),nB=fb(vW*3.4+11.);vec3 gN=normalize(cross(dFdx(vW),dFdy(vW)));float wat=0.,dmp=0.;
   ${tile?'diffuseColor.rgb=marbleFloor(vec2(vW.x,-vW.z));':''}
   diffuseColor.rgb*=1.+uWear*((nA*.6+nB*.4)*1.5-.85);
   ${wet?'if(gN.y>.8){float pw=pool(vec2(vW.x,-vW.z));dmp=smoothstep(-.3,.0,pw);wat=smoothstep(.0,.035,pw);diffuseColor.rgb*=mix(1.,.5,dmp)*mix(1.,.3,wat);}':''}`)
  .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${tile?'roughnessFactor=fR;':''}roughnessFactor=clamp(roughnessFactor*(1.+uWear*1.6*(nB-.5)),.04,1.);
   if(uSm>0.&&uF<.5&&uQ>.5){float sm=smoothstep(.35,.75,fb(vW*vec3(5.,7.,5.)+3.))*.7+smoothstep(.45,.8,vn(vW*vec3(23.,31.,23.)))*.3;roughnessFactor=clamp(roughnessFactor*(1.+uSm*(sm*1.5-.45)),.04,1.);}
   ${wet?'roughnessFactor=mix(mix(roughnessFactor,min(roughnessFactor,.34),dmp),.035,wat);':''}`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   if(uF<.5&&uQ>.5&&uB.z>0.){float fp=length(fwidth(vW)),hh=0.;if(uB.x>0.){float fa=1.-smoothstep(.12,.55,fp*uB.x);hh+=(vn(vW*uB.x)+.5*vn(vW*uB.x*2.1+5.))*uB.y*fa;}if(uQ>1.5)hh+=(vs(vW*uB.z+2.)+.4*vs(vW*uB.z*2.7+9.))*uB.w;normal=bumpN(-vViewPosition,normal,hh);}
   ${tile?'normal=normalize(normal+(viewMatrix*vec4(fN,0.)).xyz);':''}
   ${wet?'if(wat>0.){vec2 rp=vec2(vW.x,-vW.z)*7.;float t=uTime*.55;vec3 rn=vec3(vn(vec3(rp,t))-vn(vec3(rp+vec2(.35,0),t)),0.,vn(vec3(rp+vec2(0,.35),t))-vn(vec3(rp,t)))*.035;normal=normalize(mix(normal,(viewMatrix*vec4(normalize(vec3(0,1,0)+rn),0.)).xyz,wat));}':''}`)
  .replace('#include <envmap_physical_pars_fragment>',C.envmap_physical_pars_fragment.replace('reflectVec = inverseTransformDirection( reflectVec, viewMatrix );','reflectVec = inverseTransformDirection( reflectVec, viewMatrix );'+(R.min?'\nvec3 q1=(uMax-vW)/reflectVec,q2=(uMin-vW)/reflectVec,q=max(q1,q2);reflectVec=normalize(vW+reflectVec*max(.05,min(min(q.x,q.y),q.z))-uAt);':'')))
  .replace('#include <lights_fragment_maps>',`
   vec3 nW=inverseTransformDirection(normal,viewMatrix),nF=inverseTransformDirection(nonPerturbedNormal,viewMatrix);float nv=saturate(dot(geometryNormal,geometryViewDir));
   #ifdef USE_LIGHTMAP
    irradiance+=texture2D(lightMap,vLightMapUv).rgb*lightMapIntensity;
   #endif
   ${o.vlight?'irradiance+=vL*vL*uV;':''}
   irradiance*=clamp(1.+(dot(nW,uL)-dot(nF,uL))*1.9,.2,1.9);
   ${o.leaf?'irradiance*=vec3(1.25,1.3,.95);':''}
   irradiance*=1.+uS.rgb*uS.a*.8*pow(1.-nv,3.);/* light that has travelled through the edge */
   ${indoor?`{float nl=dot(nW,uSd),fl=dot(nF,uSd);if((fl>0.&&nl>0.)||uS.a>0.){float sh=sun(vW+nF*(fl>0.?.014:-.03)+uSd*.004,ign(gl_FragCoord.xy));
     if(nl>0.&&fl>0.){IncidentLight dl;dl.color=uSc*sh;dl.direction=(viewMatrix*vec4(uSd,0.)).xyz;dl.visible=true;RE_Direct(dl,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
     if(uS.a>0.){/* light inside the stone, the leaf or the bowl: it wraps past the edge of the light and shows through from behind */float w=.45,wr=max(0.,(nl+w)/(1.+w))-max(0.,nl);reflectedLight.directDiffuse+=uSc*sh*BRDF_Lambert(material.diffuseColor)*uS.rgb*uS.a*(wr+max(0.,-nl)*.7);}}}`:''}
   ${glow?`if(uF<.5&&uQ>.5){/* sunlight thrown back up by the water */float zz=vW.y,tt=zz/${wz==='ext'?'.669':'.72'};if(zz<3.2&&abs(nF.y)<.6){vec2 g=vec2(vW.x,-vW.z)-vec2(${wz==='ext'?'.569,.478':'.15,.62'})*tt;float w=smoothstep(-.12,.12,pool(g));if(w>0.)irradiance+=${wz==='ext'?'vec3(24.,22.6,20.)':'vec3(7.,6.9,6.5)'}*w*caus(g*.55,uTime*.42+23.)*smoothstep(3.2,.4,zz);}}`:''}
   ${wet?`irradiance+=irradiance*dmp*(1.-wat*.4)*caus(vec2(vW.x,-vW.z)*.8,uTime*.4+7.)*.5*wat;`:''}
   {float oc=${o.metal?'1.':'clamp(dot(irradiance,vec3(.333))*uOcc,.12,1.)'};vec3 rf=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
   ${o.mirror?`if(uMirOn>.5&&nF.y>.9&&abs(vW.y-uMirY)<${wet&&wz==='ext'?'.16':'.03'}){vec2 uv=gl_FragCoord.xy/uRes;uv.y=1.-uv.y;uv+=(nW.xz-nF.xz)*vec2(.12,-.12);float lod=clamp(material.roughness*7.5-.4,0.,6.);vec3 mr=textureLod(uMir,uv,lod).rgb*.6+textureLod(uMir,uv+vec2(0.,.004*lod),lod+.8).rgb*.4;${wet&&wz==='ext'?'rf=mix(rf,mr*3.4,wat);oc=mix(oc,1.,wat);':`rf=mr*${o.gloss||'1.'}${wet?'*(1.+1.6*wat)':''};oc=1.;`}}`:''}
   radiance+=rf*oc;}`)
  // the thin bright edge where a surface turns away from you
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n${o.metal||wet?'':'reflectedLight.indirectSpecular+=irradiance*RECIPROCAL_PI*pow(1.-nv,5.)*(.1+.32*material.roughness);'}`)
  .replace('#include <opaque_fragment>',`#include <opaque_fragment>\n${o.zone==='street'?'{float d=max(0.,distance(cameraPosition,vW)-12.);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.74,.84,1.),1.-exp(-d*uHaze))*uOut;}':''}`)};
 m.customProgramCacheKey=()=>[o.zone,!!o.vlight,!!o.mirror,!!o.leaf,!!o.metal,o.gloss,tile,wet,glow].join();return m}

/** One picture from the sun, taken once: everything it can't see is in shade. */
let sunRT;export function sunShadow(gl,scene,hide,size){const c=new THREE.OrthographicCamera(-SW/2,SW/2,SW/2,-SW/2,0,SD),at=v3(1.1,1.6,-7.2);c.position.copy(at).addScaledVector(SUN.dir.value,SD/2);c.up.set(0,1,0);c.lookAt(at);c.updateMatrixWorld();c.updateProjectionMatrix();
 const t=new THREE.WebGLRenderTarget(size,size,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});t.depthTexture=new THREE.DepthTexture(size,size,THREE.UnsignedIntType);t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.NearestFilter;
 const was=hide.map(o=>o.visible),bg=scene.background;hide.forEach(o=>o.visible=false);scene.background=null;scene.overrideMaterial=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false});gl.setRenderTarget(t);gl.clear();gl.render(scene,c);gl.setRenderTarget(null);scene.overrideMaterial=null;scene.background=bg;hide.forEach((o,i)=>o.visible=was[i]);
 sunRT?.dispose();sunRT=t;SUN.map.value=t.depthTexture;SUN.mat.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}

const LAMPS=[[2.6,3.2],[2.6,7.4],[2.6,11.6],[6.9,3.2],[6.9,7.4],[6.9,11.6]].map(([x,y])=>`vec3(${x.toFixed(1)},4.8,${(-y).toFixed(1)})`).join();
/** Dust that hangs in the light: thick in the shop, and only where the sun catches it in the showroom. */
export function dust(small){const n=small?260:700,p=new Float32Array(n*3),k=new Float32Array(n);for(let i=0;i<n;i++){const shop=i<n*.62;p[i*3]=shop?.5+Math.random()*8.8:-6.6+Math.random()*5.4;p[i*3+1]=shop?.1+Math.random()**1.3*3.6:.1+Math.random()*2.3;p[i*3+2]=shop?-(.6+Math.random()*13.6):-(.5+Math.random()*4.6);k[i]=Math.random()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('k',new THREE.BufferAttribute(k,1));
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{uTime:TIME,uH:{value:900},d:{value:null},res:{value:new THREE.Vector2(1,1)},tSh:SUN.map,mSh:SUN.mat,uSc:SUN.col},vertexShader:`uniform float uTime,uH;uniform sampler2D tSh;uniform mat4 mSh;uniform vec3 uSc;attribute float k;varying vec3 c;const vec3 L[6]=vec3[6](${LAMPS});
void main(){vec3 p=position;float t=uTime*.16+k*40.;p+=vec3(sin(t+k*9.),sin(t*.7+k*31.)*.7-.1*sin(uTime*.05+k*7.),cos(t*.8+k*17.))*.22;vec3 q=(mSh*vec4(p,1.)).xyz*.5+.5;float s=step(q.z-.0006,textureLod(tSh,q.xy,0.).x);c=uSc*s*.16;if(p.x>.3){float a=.05;for(int i=0;i<6;i++){vec3 d=L[i]-p;float r=dot(d,d);a+=max(0.,d.y)/sqrt(r)/(r+.5);}c+=vec3(1.,.98,.94)*a*.55;}
c*=.35+.65*k;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=max(.3,-v.z);gl_PointSize=clamp((.0035+.005*k*k)*uH/z,1.2,uH*.012);c*=smoothstep(.35,1.1,z)*smoothstep(9.,5.,z);if(dot(c,c)<1e-5)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:`varying vec3 c;uniform sampler2D d;uniform vec2 res;void main(){if(gl_FragCoord.z>textureLod(d,gl_FragCoord.xy/res,0.).x)discard;float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*exp(-r*r*4.)*(1.-smoothstep(.8,1.,r)),1.);}`});
 const o=new THREE.Points(g,m);o.frustumCulled=false;return o}

/** Draws the scene into a high-range picture, adds contact shading, dusty air and glow, then brings it to the screen through one tone curve. */
export class Lens{
 constructor(gl,small){this.gl=gl;this.small=small;const H=THREE.HalfFloatType,o={type:H,depthBuffer:false},rt=()=>new THREE.WebGLRenderTarget(4,4,o);this.main=new THREE.WebGLRenderTarget(4,4,{type:H,samples:small?2:4});this.air=new THREE.Scene;this.q={ao:1,fog:2,steps:26,glow:1,aa:small?2:4};this.main.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);this.dn=[];for(let i=0;i<5;i++)this.dn.push(rt());this.up=[0,1,2,3].map(rt);
  this.ao=[0,1].map(()=>new THREE.WebGLRenderTarget(4,4,{depthBuffer:false}));this.fog=[0,1].map(rt);this.comp=rt();
  this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.tri=new THREE.Mesh(g);this.tri.frustumCulled=false;this.sc=new THREE.Scene().add(this.tri);
  const V='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',M=(u,f,x={})=>new THREE.ShaderMaterial({uniforms:u,vertexShader:V,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false,...x});
  const D={d:{value:this.main.depthTexture},k:{value:new THREE.Vector4}},DZ=`uniform sampler2D d;uniform vec4 k;float vz(vec2 v){return k.x*k.y/((k.y-k.x)*textureLod(d,v,0.).x-k.y);}vec3 vp(vec2 v){float z=vz(v);return vec3((v*2.-1.)*k.zw*-z,z);}`;this.D=D;
  // contact shading: how much of the space just above each point is filled by something else
  this.mA=M({...D,tN:GRAIN,p:{value:new THREE.Vector2}},`${NOISE}${DZ}uniform vec2 p;vec2 sn(vec2 q){return(floor(q/p)+.5)*p;}/* always read a pixel at its centre */void main(){vec2 v0=sn(v);vec3 P=vp(v0);if(P.z<-60.){gl_FragColor=vec4(1.);return;}vec3 a=vp(v0+vec2(p.x,0))-P,b=P-vp(v0-vec2(p.x,0)),c=vp(v0+vec2(0,p.y))-P,e=P-vp(v0-vec2(0,p.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
   const int N=${small?8:12};float R=.42,o=0.,r0=b4(gl_FragCoord.xy)*6.2832,r1=fract(b4(gl_FragCoord.xy)*7.+.31);vec2 s=min(vec2(.16),R*.5/(k.zw*-P.z));for(int i=0;i<N;i++){float f=(float(i)+r1)/float(N),t=float(i)*2.39996+r0;vec2 u=v+vec2(cos(t),sin(t))*s*f;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;/* nothing is known past the edge of the picture */vec3 q=vp(sn(u))-P;float l=dot(q,q);o+=max(0.,dot(q,n)-.013-.003*-P.z)/(l+.012)*max(0.,1.-l/(R*R));}
   gl_FragColor=vec4(vec3(clamp(1.-o*1.35/float(N),0.,1.)),1.);}`);
  this.mB=M({...D,a:{value:null},p:{value:new THREE.Vector2}},`${DZ}uniform sampler2D a;uniform vec2 p;void main(){float z=vz(v),w=0.;vec4 c=vec4(0.);for(int i=-1;i<=2;i++){vec2 q=v+p*float(i);float h=.002+exp(-abs(vz(q)-z)*9./(1.-z*.2));c+=texture2D(a,q)*h;w+=h;}gl_FragColor=c/w;}`);
  // the air: a slow walk along each line of sight, adding the light the dust throws back
  this.mG=M({...D,tN:GRAIN,uN:{value:26},W:{value:new THREE.Matrix4},E:{value:v3(0,0,0)},uTime:TIME,tSh:SUN.map,mSh:SUN.mat,uSd:SUN.dir,uSc:SUN.col},`${NOISE}${DZ}uniform mat4 W,mSh;uniform vec3 E,uSd,uSc;uniform float uTime;uniform int uN;uniform sampler2D tSh;const vec3 L[6]=vec3[6](${LAMPS});
   float sh(vec3 w){vec3 c=(mSh*vec4(w,1.)).xyz*.5+.5;return step(c.z-.0004,textureLod(tSh,c.xy,0.).x);}vec2 bx(vec3 r,vec3 a,vec3 b){vec3 p=(a-E)/r,q=(b-E)/r,l=min(p,q),h=max(p,q);return vec2(max(max(l.x,l.y),max(l.z,0.)),min(min(h.x,h.y),h.z));}
   void main(){vec3 P=vp(v);float far=length(P);vec3 r=normalize((W*vec4(P,0.)).xyz),S=vec3(0.);float T=1.,j=b4(gl_FragCoord.xy),mu=dot(r,uSd),ph=.32+.9*pow(max(0.,mu*.5+.5),6.);
    vec2 t=bx(r,vec3(.3,0,-15),vec3(9.5,5.4,-.28));t.y=min(t.y,far);if(t.y>t.x){float dt=(t.y-t.x)/float(uN);for(int i=0;i<26;i++){if(i>=uN)break;vec3 p=E+r*(t.x+(float(i)+j)*dt);float n=fb(p*vec3(.55,.8,.55)+vec3(uTime*.035,-uTime*.012,uTime*.02)),g=(.018+.062*smoothstep(.3,.75,n))*(1.+.7*exp(-p.y*1.1))*(1.+1.2*exp(-dot(p.xz-vec2(5.6,-9.5),p.xz-vec2(5.6,-9.5))*.08));
      float a=.028;for(int l=0;l<6;l++){vec3 d=L[l]-p;float q=dot(d,d),c=max(0.,d.y)/sqrt(q);a+=c*c*c*.62/(q+.35);}vec3 I=vec3(1.,.985,.95)*a+uSc*sh(p)*ph*.075;float e=exp(-g*dt*1.35);S+=T*I*(1.-e)*1.5;T*=e;}}
    t=bx(r,vec3(-7.2,0,-7.6),vec3(0,3.35,-.28));t.y=min(t.y,far);if(t.y>t.x){int M=uN*3/4;float dt=(t.y-t.x)/float(M),s=0.;for(int i=0;i<20;i++){if(i>=M)break;vec3 p=E+r*(t.x+(float(i)+j)*dt);s+=sh(p)*(.55+.9*vn(p*1.3+vec3(uTime*.05,0.,uTime*.03)));}S+=T*uSc*ph*s*dt*.0052;T*=exp(-(t.y-t.x)*.004);}
    gl_FragColor=vec4(S,T);}`);
  this.mC=M({a:{value:null},o:{value:null},f:{value:null},...D,q:{value:1}},`${DZ}uniform sampler2D a,o,f;uniform float q;void main(){vec3 c=texture2D(a,v).rgb;float k0=texture2D(o,v).r;k0=mix(k0,1.,smoothstep(1.2,4.,max(c.r,max(c.g,c.b))));vec4 g=texture2D(f,v);/* shade keeps a little of the surface's own warmth, as bounced light would */vec3 t=c/max(1e-3,max(c.r,max(c.g,c.b)));c*=mix(vec3(k0),vec3(1.),(1.-k0)*t*.12);gl_FragColor=vec4(c*g.a+g.rgb,1.);}`);
  this.mD=M({a:{value:null},p:{value:new THREE.Vector2},k:{value:0}},`uniform sampler2D a;uniform vec2 p;uniform float k;vec3 g(vec2 o){vec3 c=min(texture2D(a,v+o*p).rgb,vec3(24.));return k>0.?c*smoothstep(k,k*2.6,max(c.r,max(c.g,c.b))):c;}void main(){gl_FragColor=vec4(g(vec2(0))*.25+(g(vec2(1,1))+g(vec2(-1,1))+g(vec2(1,-1))+g(vec2(-1,-1)))*.1875,1.);}`);
  this.mU=M({a:{value:null},b:{value:null},p:{value:new THREE.Vector2}},`uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*.25;c+=(texture2D(a,v+vec2(p.x,0)).rgb+texture2D(a,v-vec2(p.x,0)).rgb+texture2D(a,v+vec2(0,p.y)).rgb+texture2D(a,v-vec2(0,p.y)).rgb)*.125+(texture2D(a,v+p).rgb+texture2D(a,v-p).rgb+texture2D(a,v+vec2(p.x,-p.y)).rgb+texture2D(a,v+vec2(-p.x,p.y)).rgb)*.0625;gl_FragColor=vec4(texture2D(b,v).rgb*.75+c*1.05,1.);}`);
  // one tone curve for every room: bright things roll off softly instead of clipping, and shadows and highlights lean slightly cool and warm
  this.mF=M({a:{value:null},b:{value:null},s:{value:.05},ar:{value:1}},`uniform sampler2D a,b;uniform float s,ar;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec3 c=texture2D(a,v).rgb+texture2D(b,v).rgb*s;vec2 q=(v-.5)*vec2(min(ar,1.4),1.);c*=1.-.3*smoothstep(.35,1.05,length(q));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
c=gl_FragColor.rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.72);c+=mix(vec3(-.005,0.,.009),vec3(.002,.001,.004),smoothstep(.15,.85,l))*(1.-abs(l*2.-1.)*.6);c+=(h(gl_FragCoord.xy)-.5)*.014;gl_FragColor.rgb=c;}`,{toneMapped:true})}
 size(w,h){this.main.setSize(w,h);this.comp.setSize(w,h);const f=Math.max(2,this.q.fog),W=x=>Math.max(2,Math.ceil(x/2)),F=x=>Math.max(2,Math.ceil(x/f));for(const t of this.ao)t.setSize(W(w),W(h));for(const t of this.fog)t.setSize(F(w),F(h));this.dn.forEach((t,i)=>t.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)));this.up.forEach((t,i)=>t.setSize(Math.max(2,w>>i+1),Math.max(2,h>>i+1)));this.mF.uniforms.ar.value=w/h;this.mG.uniforms.uN.value=this.q.steps||1;for(const o of this.air.children){o.material.uniforms.uH.value=h;o.material.uniforms.res.value.set(w,h);o.material.uniforms.d.value=this.main.depthTexture}}
 /** How much this device can take on. ao: contact shading. fog: haze is worked out at one part in this many. steps: how finely. glow: around bright things. */
 set(q){this.q=q;if(this.main.samples!==q.aa){this.main.dispose();this.main.samples=q.aa}}
 /** Get every step ready in the background, so the first picture doesn't hold up the page. */
 async warm(){const g=this.gl,S=new THREE.Scene,m=[this.mA,this.mB,this.mG,this.mC,this.mD,this.mU];for(const x of m){const t=new THREE.Mesh(this.tri.geometry,x);t.frustumCulled=false;S.add(t)}g.setRenderTarget(this.comp);const p=g.compileAsync(S,this.cam);g.setRenderTarget(null);this.tri.material=this.mF;await Promise.all([p,g.compileAsync(this.sc,this.cam)])}
 pass(m,to){this.tri.material=m;this.gl.setRenderTarget(to);this.gl.render(this.sc,this.cam)}
 blur(p,step){const u=this.mB.uniforms;for(const i of[0,1]){u.a.value=p[i].texture;u.p.value.set(i?0:step/p[0].width,i?step/p[0].height:0);this.pass(this.mB,p[1-i])}}
 /** still: nothing in the room has moved, so only the air is drawn again over the picture that is already there. */
 draw(scene,cam,glow,knee,still){const g=this.gl,q=this.q,ty=Math.tan(cam.fov*Math.PI/360);this.D.k.value.set(cam.near,cam.far,ty*cam.aspect,ty);
  if(!still){g.setRenderTarget(this.main);g.render(scene,cam);
   if(q.ao){this.mA.uniforms.p.value.set(1/this.main.width,1/this.main.height);this.pass(this.mA,this.ao[0]);this.blur(this.ao,1)}}
  if(q.fog){const G=this.mG.uniforms;G.W.value.copy(cam.matrixWorld);G.E.value.copy(cam.position);this.pass(this.mG,this.fog[0]);this.blur(this.fog,1)}
  let src=this.main;if(q.ao||q.fog){const c=this.mC.uniforms;c.a.value=this.main.texture;c.o.value=this.ao[0].texture;c.f.value=this.fog[0].texture;this.pass(this.mC,this.comp);if(q.fog){g.autoClear=false;g.setRenderTarget(this.comp);g.render(this.air,cam);g.autoClear=true}src=this.comp}const lit=src;
  if(q.glow){this.dn.forEach((t,i)=>{const u=this.mD.uniforms;u.a.value=src.texture;u.p.value.set(1/src.width,1/src.height);u.k.value=i?0:knee;this.pass(this.mD,t);src=t});
  for(let i=3;i>=0;i--){const u=this.mU.uniforms;u.a.value=src.texture;u.b.value=this.dn[i].texture;u.p.value.set(1/src.width,1/src.height);this.pass(this.mU,this.up[i]);src=this.up[i]}}else glow=0;
  const u=this.mF.uniforms;u.a.value=lit.texture;u.b.value=src.texture;u.s.value=glow;this.pass(this.mF,null)}
}
/** A flat mirror at height y: the scene from the mirrored camera, softened by roughness when it is sampled. */
export class Mirror{
 constructor(y){this.yv={value:y};this.on={value:1};this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,samples:0});this.tex=this.rt.texture;this.res={value:new THREE.Vector2(1,1)};this.cam=new THREE.PerspectiveCamera();this.cam.rotation.order='YXZ';this.pl=new THREE.Plane;this.q=new THREE.Vector4;this.hide=[]}
 get y(){return this.yv.value}set y(v){this.yv.value=v}
 size(w,h,k){this.res.value.set(w,h);this.rt.setSize(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)))}
 draw(gl,scene,cam){const c=this.cam;c.fov=cam.fov;c.aspect=cam.aspect;c.near=cam.near;c.far=cam.far;c.updateProjectionMatrix();c.position.set(cam.position.x,2*this.y-cam.position.y,cam.position.z);c.rotation.set(-cam.rotation.x,cam.rotation.y,0);c.updateMatrixWorld();{const P=this.pl.set(v3(0,1,0),-this.y-.004).applyMatrix4(c.matrixWorldInverse),k=this.q.set(P.normal.x,P.normal.y,P.normal.z,P.constant),m=c.projectionMatrix.elements,x=(Math.sign(k.x)+m[8])/m[0],y=(Math.sign(k.y)+m[9])/m[5],w=(1+m[10])/m[14],s=2/(k.x*x+k.y*y-k.z+k.w*w);m[2]=k.x*s;m[6]=k.y*s;m[10]=k.z*s+1;m[14]=k.w*s;c.projectionMatrixInverse.copy(c.projectionMatrix).invert()}const was=this.hide.map(o=>o.visible);this.hide.forEach(o=>o.visible=false);FAST.value=1;gl.setRenderTarget(this.rt);gl.render(scene,c);FAST.value=0;this.hide.forEach((o,i)=>o.visible=was[i])}
}
