// Gráficos realistas: materiales con ruido, relieve y rugosidad, y procesado final
// (oclusión ambiental, niebla con volumen, resplandor, rayos de sol y tonos ACES).
import * as T from '../vendor/three.module.js';

/** real: materiales y procesado completos; si no, el dibujo sencillo del modo ligero. */
export const GFX = { real: true };
export const U = { t: { value: 0 }, mir: { value: null }, mirOn: { value: 0 }, res: { value: new T.Vector2(1, 1) } };
/** Color más brillante que el blanco: es lo único que resplandece. */
export const hot = (c, k = 3) => { const q = c.isColor ? c : new T.Color(c); return GFX.real ? q.multiplyScalar(k) : q; };

export const NOISE = `
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return ns(p)*.55+ns(p*2.03+7.)*.29+ns(p*4.1+3.)*.16; }
float caus(vec2 p,float t){ mat2 m=mat2(.8,.6,-.6,.8); float a=1.; vec2 q=p; for(int i=0;i<3;i++){ q=m*q*1.35+vec2(t*.35,-t*.27); vec2 w=q+.55*vec2(sin(q.y*1.7+t),cos(q.x*1.6-t*.8)); a=min(a,abs(sin(w.x)*cos(w.y))+.02); } return pow(1.-a,9.); }
`;
/* Añade efectos a un material estándar. Opciones:
   ground tierra con tres escalas de ruido · rock grietas, capas y desconchones · weave tejido y arrugas · strand mechones
   sss luz que atraviesa la tela o las hojas · skin piel · rim luz de borde · mirror reflejo del suelo (puddle: solo en charcos) · wave bandera al viento · fire fuego · off desplazamiento de la pista */
export function fx(mat, o) {
  const f = k => (+(o[k] || 0)).toFixed(3), on = k => !!o[k], off = o.off || { value: 0 }; mat.mirror = on('mirror');
  mat.customProgramCacheKey = () => JSON.stringify({ ...o, off: 0 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.t, uMir: U.mir, uMirOn: U.mirOn, uRes: U.res, uOff: off });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vO; uniform float uT;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz; vO=position;');
    if (on('wave')) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nfloat wv=modelMatrix[3].z*.0+uT*6.; objectNormal=normalize(vec3(-cos(position.x*7.-wv)*.75*uv.x,0.,1.));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*7.-uT*6.)*.1*uv.x; transformed.y-=uv.x*uv.x*.06;');
    let c = '', h = '', r = '', l = '', e = '';
    if (on('ground')) { c += `{ vec3 p=vec3(vW.x,0.,vW.z+uOff); float a=fbm(p*.23), b=fbm(p*1.3+9.), g=ns(p*42.); vec3 d=diffuseColor.rgb; float k=${f('ground')}; d*=mix(1.,mix(.62,1.32,smoothstep(.25,.75,a)),k); d=mix(d,d*vec3(1.12,1.0,.8),smoothstep(.45,.8,b)*k*.6); d*=1.+(g-.5)*.3*k*(1.-smoothstep(.02,.3,fwidth(p.x*4.)+fwidth(p.z*4.))); diffuseColor.rgb=d; }`;
      h += `H+=(fbm(vec3(vW.x,0.,vW.z+uOff)*2.4)*.05+ns(vec3(vW.x,0.,vW.z+uOff)*30.)*.004)*${f('ground')};`; }
    if (on('rock')) { c += `{ vec3 p=vW+vec3(0.,0.,uOff); float a=fbm(p*1.1), st=sin(p.y*9.+fbm(p*.9)*7.)*.5+.5; diffuseColor.rgb*=.7+.45*a+.16*st; diffuseColor.rgb*=1.-.45*smoothstep(.07,.0,abs(fbm(vec3(p.x*1.9,p.y*.45,p.z*1.9))-.5)); }`;
      h += `{ vec3 p=vW+vec3(0.,0.,uOff); H+=(smoothstep(.0,.07,abs(fbm(vec3(p.x*1.9,p.y*.45,p.z*1.9))-.5))*.05+(sin(p.y*9.+fbm(p*.9)*7.)*.5+.5)*.03+fbm(p*6.)*.045)*${f('rock')}; }`; }
    if (on('weave')) h += `{ float w=1.-smoothstep(.15,.7,fwidth(vO.y*170.)); H+=(sin(vO.x*340.)*sin(vO.y*340.)*.0007*w+ns(vec3(vO.x*9.,vO.y*17.,vO.z*9.))*.011)*${f('weave')}; }`;
    if (on('strand')) { h += `H+=ns(vec3(atan(vO.x,vO.z)*13.,vO.y*9.,3.))*.0085*${f('strand')};`; c += `diffuseColor.rgb*=.78+.44*ns(vec3(atan(vO.x,vO.z)*13.,vO.y*9.,3.));`; }
    if (on('puddle')) c += `float wet=smoothstep(.5,.6,fbm(vec3(vW.x*.42+3.,0.,vW.z*.42+1.5))); diffuseColor.rgb*=1.-.5*wet;`; else if (on('mirror')) c += 'float wet=1.;';
    if (on('puddle')) r += 'roughnessFactor=mix(roughnessFactor,.06,wet);';
    if (on('sss')) l += `{ float bk=max(0.,-dot(normal,L)), gl=pow(max(0.,dot(-V,L)),3.); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,.95,.7)*LC*(bk*.34+gl*.3)*${f('sss')}; }`;
    if (on('skin')) l += `{ float d=dot(normal,L); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.26,.13)*LC*.1*smoothstep(-.5,.05,d)*(1.-smoothstep(.05,.55,d)); }`;
    if (on('rim')) l += `{ float d=max(0.,dot(normal,L)), q=pow(1.-max(0.,dot(normal,V)),3.6); totalEmissiveRadiance+=mix(vec3(1.),LC*.4,.7)*vec3(1.,.86,.66)*q*(.25+.75*(1.-d))*${f('rim')}; }`;
    if (on('fire')) l += `{ float q=ns(vec3(vO.x*22.,vO.y*16.-uT*5.,vO.z*22.)), y=clamp(vO.y*7.+.5,0.,1.); vec3 a=mix(vec3(2.6,2.,1.1),vec3(2.6,1.05,.12),smoothstep(.0,.55,y+q*.4-.2)); totalEmissiveRadiance+=mix(a,vec3(1.7,.28,.03),smoothstep(.5,1.,y+q*.3-.1))*(.7+q*.6)*${f('fire')}; }`;
    if (on('mirror')) e = `{ vec3 V=normalize(vViewPosition); float F=.05+.95*pow(1.-max(0.,dot(normalize(vNormal),V)),4.); vec2 q=gl_FragCoord.xy/uRes+(normal.xy-normalize(vNormal).xy)*${on('puddle') ? '.012' : '.016'}; vec3 m=texture2D(uMir,q).rgb*.5+(texture2D(uMir,q+vec2(.0025,.004)).rgb+texture2D(uMir,q-vec2(.0025,.004)).rgb)*.25; outgoingLight=mix(outgoingLight,m,clamp(F*${f('mirror')}*wet,0.,.9)*uMirOn); }`;
    let q = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vO; uniform float uT,uMirOn,uOff; uniform sampler2D uMir; uniform vec2 uRes;' + NOISE)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + c).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + r);
    if (h) q = q.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ float H=0.; ${h} vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; vec3 gr=sign(dt)*(dFdx(H)*r1+dFdy(H)*r2); normal=normalize(abs(dt)*normal-gr*smoothstep(.05,.4,abs(dot(normal,normalize(vViewPosition))))); }`);
    if (l) q = q.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{ vec3 L=directionalLights[0].direction, LC=directionalLights[0].color, V=normalize(vViewPosition); ${l} }\n#endif`);
    if (e) q = q.replace('#include <opaque_fragment>', e + '\n#include <opaque_fragment>'); s.fragmentShader = q;
  };
  return mat;
}
/** Material de los escenarios. El relieve sale de la propia textura; `fx` añade efectos. */
export function surface({ fx: o, ...p }) {
  if (!GFX.real) { for (const k of ['roughness', 'metalness', 'bumpScale']) delete p[k]; return new T.MeshLambertMaterial(p); }
  const m = new T.MeshStandardMaterial({ roughness: .82, bumpMap: p.map || null, bumpScale: 1.6, ...p }); return o ? fx(m, o) : m;
}
/** Agua poco profunda: reflejo, ondas, cáusticas en el fondo y destellos. shore: expresión GLSL, 0 en la orilla y 1 en lo hondo. */
export function water({ shore, sand = '#e8c88c', deep = '#0a7f95', sky = '#9fdcf0', off = { value: 0 }, sun = [-3, 6, 5] }) {
  const u = T.UniformsUtils.merge([T.UniformsLib.fog, { sand: { value: new T.Color(sand) }, deep: { value: new T.Color(deep) }, sky: { value: new T.Color(sky) }, sun: { value: new T.Vector3(...sun).normalize() } }]); Object.assign(u, { uT: U.t, uMir: U.mir, uMirOn: U.mirOn, uRes: U.res, uOff: off });
  const m = new T.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: false,
    vertexShader: '#include <fog_pars_vertex>\nvarying vec3 vW; varying vec2 vU; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nvarying vec3 vW; varying vec2 vU; uniform vec3 sand,deep,sky,sun; uniform float uT,uMirOn,uOff; uniform sampler2D uMir; uniform vec2 uRes;' + NOISE + `
    float wv(vec2 p){ return ns(vec3(p*1.7,uT*.6))*.6+ns(vec3(p*vec2(3.4,5.1)+4.,uT*.9))*.3+ns(vec3(p*11.,uT*1.3))*.1; }
    void main(){ vec2 p=vec2(vW.x,vW.z+uOff); float d=${shore}; float e=.06, a=wv(p); vec3 n=normalize(vec3(a-wv(p+vec2(e,0.)),.42,a-wv(p+vec2(0.,e)))); vec3 V=normalize(cameraPosition-vW);
      vec3 bed=sand*(.55+.6*fbm(vec3(p*3.+n.xz,0.)))*mix(1.,.6,smoothstep(.45,.6,ns(vec3(p*6.,2.))));
      bed+=vec3(1.,.95,.75)*caus(p*1.5+n.xz*.6,uT)*.9*smoothstep(.02,.16,d)*(1.-smoothstep(.2,.75,d));
      vec3 c=mix(bed*vec3(.75,1.,.98),deep*(.75+.5*a),smoothstep(.05,.7,d)); float F=.04+.9*pow(1.-max(0.,dot(n,V)),4.); vec3 m=mix(sky,texture2D(uMir,gl_FragCoord.xy/uRes+n.xz*vec2(.05,.035)).rgb,uMirOn); c=mix(c,m,clamp(F,0.,.85));
      c+=vec3(1.,.9,.7)*pow(max(0.,dot(reflect(-sun,n),V)),260.)*5.; gl_FragColor=vec4(c,smoothstep(0.,.05,d)*.97);
      #include <fog_fragment>
      }` }); m.mirror = true; return m;
}
/** Llama: núcleo casi blanco, cuerpo amarillo y puntas naranjas, movida con ruido. */
export const flame = () => new T.ShaderMaterial({ uniforms: { uT: U.t }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec2 vU; varying float s; void main(){ vU=uv; s=modelMatrix[3].x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 vU; varying float s; uniform float uT;' + NOISE + 'void main(){ float y=vU.y, n=fbm(vec3(vU.x*3.5+s,y*3.-uT*2.6,uT*.5)); float x=(vU.x-.5)*2.+(n-.5)*y*1.5; float w=(1.-y)*.85*smoothstep(0.,.18,y+.05), k=smoothstep(w,w*.15,abs(x)+(n-.4)*.35*y); vec3 c=mix(vec3(1.6,.25,.02),vec3(2.8,1.25,.15),smoothstep(.1,.6,k)); c=mix(c,vec3(3.4,2.8,1.7),smoothstep(.65,1.,k)*(1.-y)); gl_FragColor=vec4(c*k,k); }' });

/** Cielo y luces que reflejan los materiales de cada fondo. */
export function environment(r, b) {
  const s = new T.Scene(), geo = new T.SphereGeometry(20, 32, 20), sky = new T.Color(b.amb[0]), gr = new T.Color(b.amb[1]);
  s.add(new T.Mesh(geo, new T.ShaderMaterial({ side: T.BackSide, uniforms: { a: { value: sky }, b: { value: gr } }, vertexShader: 'varying float y; void main(){ y=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float y; uniform vec3 a,b; void main(){ vec3 c=mix(b*.45,a*.8,smoothstep(-.25,.35,y)); c+=a*.55*exp(-abs(y)*9.); gl_FragColor=vec4(c,1.); }' })));
  const box = (x, y, z, w, h, k, c) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const p = new T.Vector3(...b.sun[2]).normalize().multiplyScalar(12); box(p.x, p.y, p.z, 5, 5, 9, b.sun[0]); box(9, 6, 6, 3, 8, 3, '#ffffff'); box(-9, 3, -7, 2, 9, 2.4, '#ffffff');
  const g = new T.PMREMGenerator(r), e = g.fromScene(s, .02), t = e.texture; t.dispose = () => e.dispose(); g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', S = v => ({ value: v });
/** Cadena de procesado. Niveles: 3 completo, 2 a menor resolución, 1 sin oclusión, niebla con volumen ni reflejos. */
export class Pipeline {
  constructor(r) {
    this.r = r; this.ok = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float')); this.level = 3; this.w = this.h = 0;
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
    const mk = (uniforms, fragmentShader, extra = {}) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
    // oclusión ambiental (rojo) y niebla con volumen (verde), a media resolución
    this.aoM = mk({ dep: S(null), ip: S(new T.Matrix4()), pr: S(new T.Matrix4()), cw: S(new T.Matrix4()), cam: S(new T.Vector3()), fogK: S(new T.Vector3()), uT: U.t }, `uniform sampler2D dep; uniform mat4 ip,pr,cw; uniform vec3 cam,fogK; uniform float uT;` + NOISE + `
      vec3 vp(vec2 u){ vec4 q=ip*vec4(vec3(u,texture2D(dep,u).x)*2.-1.,1.); return q.xyz/q.w; }
      void main(){ float z=texture2D(dep,v).x; vec3 P=vp(v); vec2 px=vec2(dFdx(v.x),dFdy(v.y)); float ao=1.; float dn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(z<.9999 && -P.z<26.){ vec3 a=vp(v+vec2(px.x,0.))-P, a2=P-vp(v-vec2(px.x,0.)), b=vp(v+vec2(0.,px.y))-P, b2=P-vp(v-vec2(0.,px.y)); vec3 N=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
          float R=.26, o=0.; for(int i=0;i<10;i++){ float k=(float(i)+dn)/10., g=float(i)*2.39996+dn*6.2831; vec2 d=vec2(cos(g),sin(g))*k*R*vec2(pr[0][0],pr[1][1])*.5/-P.z; vec3 D=vp(v+d)-P; float l=length(D)+1e-4; o+=max(0.,dot(N,D)/l-.12)*smoothstep(R*1.6,R*.4,l); } ao=1.-min(.72,o*.165)*smoothstep(26.,12.,-P.z); }
        vec3 W=(cw*vec4(P,1.)).xyz, D=W-cam; float L=min(length(D),60.), fo=0.; D=normalize(D); float s0=fogK.z; if(L>s0 && fogK.x>0.){ float st=(L-s0)/7.; for(int i=0;i<7;i++){ vec3 q=cam+D*(s0+(float(i)+dn)*st); fo+=exp(-max(q.y,0.)*fogK.y)*(.35+1.3*ns(q*vec3(.35,.7,.35)+vec3(uT*.12,0.,uT*.05)))*st; } fo=1.-exp(-fo*fogK.x); } gl_FragColor=vec4(ao,fo,0.,1.); }`);
    this.brM = mk({ t: S(null), px: S(new T.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec3 q=min(texture2D(t,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb,vec3(12.)); float l=max(q.r,max(q.g,q.b)); c+=q*smoothstep(1.25,2.2,l)/(1.+l*.12); } gl_FragColor=vec4(c*.25,1.); }`);
    this.dnM = mk({ t: S(null), px: S(new T.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ gl_FragColor=vec4((texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb)*.25,1.); }`);
    this.upM = mk({ t: S(null), px: S(new T.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,v).rgb*4.; for(int i=-1;i<2;i+=2){ c+=(texture2D(t,v+vec2(i,0)*px).rgb+texture2D(t,v+vec2(0,i)*px).rgb)*2.; c+=texture2D(t,v+vec2(i,i)*px).rgb+texture2D(t,v+vec2(i,-i)*px).rgb; } gl_FragColor=vec4(c/16.,1.); }`, { blending: T.AdditiveBlending, transparent: true });
    this.shM = mk({ t: S(null), at: S(new T.Vector2()), k: S(0) }, `uniform sampler2D t; uniform vec2 at; uniform float k; void main(){ vec2 d=(at-v)/22.; vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.067,.0058)))); vec3 c=vec3(0.); float w=1.; for(int i=0;i<22;i++){ c+=min(texture2D(t,clamp(p,0.,1.)).rgb,vec3(3.))*w; w*=.95; p+=d; } gl_FragColor=vec4(c/22.*k,1.); }`);
    this.outM = mk({ t: S(null), ao: S(null), bl: S(null), sh: S(null), px: S(new T.Vector2()), fogC: S(new T.Color()), k: S(new T.Vector4()), uT: U.t }, `uniform sampler2D t,ao,bl,sh; uniform vec2 px; uniform vec3 fogC; uniform vec4 k; uniform float uT;
      vec3 fit(vec3 q){ return (q*(q+.0245786)-.000090537)/(q*(.983729*q+.4329510)+.238081); }
      vec3 aces(vec3 c){ c*=k.x/.6; c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=fit(c); c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c; return clamp(c,0.,1.); }
      void main(){ vec3 c=texture2D(t,v).rgb; if(k.y>0.){ vec2 a=vec2(0.); for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++) a+=texture2D(ao,v+(vec2(x,y)-.5)*px).rg; a/=16.; c*=mix(vec3(1.),vec3(a.r)*vec3(1.,.97,.97)+vec3(.03,0.,.0)*(1.-a.r),k.y); c=mix(c,fogC,a.g); }
        c+=texture2D(bl,v).rgb*k.z+texture2D(sh,v).rgb*k.w; c=aces(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=clamp(mix(vec3(l),c,1.16),0.,1.);
        c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; gl_FragColor=vec4(c,1.); }`);
    this.black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true; U.mir.value = this.black;
  }
  setLevel(n) { if (n !== this.level) { this.level = n; this.w = 0; } }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.free(); this.w = w; this.h = h; const L = this.level, H = { type: T.HalfFloatType, depthBuffer: false }, d = (n, o = H) => new T.WebGLRenderTarget(Math.max(1, Math.round(w * n)), Math.max(1, Math.round(h * n)), o);
    this.main = d(1, { type: T.HalfFloatType, samples: L > 1 ? 4 : 2, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); this.mip = [.5, .25, .125, .0625, .03125].map(n => d(n)); this.shaft = d(.25); if (L > 1) { this.ao = d(.5, { depthBuffer: false }); this.mirror = d(L > 2 ? .5 : .33, { type: T.HalfFloatType }); } U.res.value.set(w, h);
  }
  free() { for (const t of [this.main, this.shaft, this.ao, this.mirror, ...(this.mip || [])]) { t?.depthTexture?.dispose(); t?.dispose(); } this.ao = this.mirror = null; }
  pass(m, to, clear = true) { const r = this.r; this.quad.material = m; r.autoClear = clear; r.setRenderTarget(to); r.render(this.qs, this.qc); r.autoClear = true; }
  /** look: { fogC, fogK:[densidad, altura, inicio], sunAt:[x,y,z], shafts, exposure, bloom, mirror } */
  render(scene, cam, sun, look) {
    const r = this.r, s = r.getDrawingBufferSize(new T.Vector2()); this.size(s.x, s.y); cam.updateMatrixWorld(); U.mirOn.value = 0;
    // reflejo del suelo: la misma escena vuelta del revés respecto al plano y = 0
    if (this.mirror && look.mirror && (!sun.castShadow || sun.shadow.map)) {
      const M = sun.shadow.matrix, keep = M.clone(), auto = r.shadowMap.autoUpdate, lay = cam.layers.mask; M.multiply(new T.Matrix4().makeScale(1, -1, 1)); r.shadowMap.autoUpdate = false; scene.scale.y = -1; cam.layers.set(0); U.mir.value = this.black; r.setRenderTarget(this.mirror); r.clear(); r.render(scene, cam); scene.scale.y = 1; cam.layers.mask = lay; M.copy(keep); r.shadowMap.autoUpdate = auto; U.mir.value = this.mirror.texture; U.mirOn.value = 1;
    }
    r.setRenderTarget(this.main); r.render(scene, cam); U.mir.value = this.black; const t = this.main.texture, W = this.w, H = this.h;
    if (this.ao) { const u = this.aoM.uniforms; u.dep.value = this.main.depthTexture; u.ip.value.copy(cam.projectionMatrixInverse); u.pr.value.copy(cam.projectionMatrix); u.cw.value.copy(cam.matrixWorld); u.cam.value.setFromMatrixPosition(cam.matrixWorld); u.fogK.value.set(...(look.fogK || [0, 1, 0])); this.pass(this.aoM, this.ao); }
    const m = this.mip; this.brM.uniforms.t.value = t; this.brM.uniforms.px.value.set(.5 / W, .5 / H); this.pass(this.brM, m[0]);
    for (let i = 1; i < m.length; i++) { this.dnM.uniforms.t.value = m[i - 1].texture; this.dnM.uniforms.px.value.set(.75 / m[i - 1].width, .75 / m[i - 1].height); this.pass(this.dnM, m[i]); }
    let sk = 0; if (look.sunAt && this.level > 1) { const p = new T.Vector3(...look.sunAt).applyMatrix4(cam.matrixWorldInverse); if (p.z < 0) { p.applyMatrix4(cam.projectionMatrix); const e = Math.max(Math.abs(p.x), Math.abs(p.y)); sk = Math.max(0, 1 - Math.max(0, e - 1) * 2); if (sk) { const u = this.shM.uniforms; u.t.value = m[1].texture; u.at.value.set(p.x * .5 + .5, p.y * .5 + .5); u.k.value = 1; this.pass(this.shM, this.shaft); } } }
    for (let i = m.length - 1; i > 0; i--) { this.upM.uniforms.t.value = m[i].texture; this.upM.uniforms.px.value.set(1 / m[i].width, 1 / m[i].height); this.pass(this.upM, m[i - 1], false); }
    const u = this.outM.uniforms; u.t.value = t; u.ao.value = this.ao?.texture || this.black; u.bl.value = m[0].texture; u.sh.value = sk ? this.shaft.texture : this.black; u.px.value.set(2 / W, 2 / H); u.fogC.value.set(look.fogC || '#ffffff'); u.k.value.set(look.exposure || .86, this.ao ? 1 : 0, look.bloom ?? .3, sk * (look.shafts ?? .5)); this.pass(this.outM, null);
  }
}
