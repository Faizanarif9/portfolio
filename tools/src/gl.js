/* =========================================================
   Faizan Arif — WebGL layer (three.js)
   1. [data-gl-hero]     liquid-silk shader background (hero + case headers)
   2. [data-gl-portrait] photo → illustration reveal that follows the cursor
   3. img[data-gl-img]   images drawn in WebGL: hover ripple/zoom, RGB split,
                         and a bend that follows scroll speed
   4. [data-gl-sphere]   3D particle sphere in the footer
   Everything falls back to the plain HTML version if WebGL or an image
   can't be used, so nothing ever disappears.
   ========================================================= */
import * as THREE from "three";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
  i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p){float v=0.0,a=0.5; mat2 r=mat2(0.8,-0.6,0.6,0.8); for(int i=0;i<4;i++){v+=a*snoise(p); p=r*p*2.02+vec2(1.7,9.2); a*=0.5;} return v;}
`;

function makeRenderer(canvas, alpha = true) {
  try {
    const r = new THREE.WebGLRenderer({ canvas, alpha, antialias: false, powerPreference: "high-performance", premultipliedAlpha: true });
    r.setClearColor(0x000000, alpha ? 0 : 1);
    return r;
  } catch (e) { return null; }
}

/* Run fn every frame only while el is on screen */
function whileVisible(el, fn) {
  let on = false, raf = 0;
  const loop = (t) => { fn(t); raf = on ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !raf) raf = requestAnimationFrame(loop);
  }, { rootMargin: "100px" }).observe(el);
}

function loadTexture(url) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.decoding = "async";
    im.onload = () => {
      const t = new THREE.Texture(im);
      t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;
      t.needsUpdate = true;
      resolve(t);
    };
    im.onerror = reject;
    im.src = url;
  });
}

/* ---------------------------------------------------------
   1. Liquid silk background
   --------------------------------------------------------- */
const HERO_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uUnit; uniform float uTime; uniform vec2 uMouse; uniform float uMouseAmt; uniform vec3 uAccent; uniform float uGain; uniform float uSeed;
${NOISE}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uRes)/uUnit;
  vec2 m=(uMouse-0.5)*uRes/uUnit;
  float t=uTime*0.045+uSeed;
  vec2 q=vec2(fbm(p*1.15+vec2(0.0,t)), fbm(p*1.15+vec2(5.2,1.3)-t));
  float md=length(p-m);
  vec2 r=vec2(fbm(p*1.45+2.2*q+vec2(1.7,9.2)+t*1.4), fbm(p*1.45+2.2*q+vec2(8.3,2.8)-t));
  r+=(p-m)*exp(-md*3.2)*0.7*uMouseAmt;
  float f=fbm(p*1.05+2.0*r);
  float folds=0.5+0.5*sin(f*5.2+length(q)*4.0);
  float silk=pow(folds,2.6)*smoothstep(-0.65,0.85,f);
  vec3 col=vec3(0.015)+vec3(0.62)*silk*uGain;
  col+=uAccent*silk*exp(-md*2.4)*0.6*uMouseAmt;
  vec2 vp=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  float vig=smoothstep(1.5,0.15,length(vp*vec2(0.75,1.0)));
  col*=mix(0.3,1.0,vig);
  gl_FragColor=vec4(col,1.0);
}`;

/* Contour lines on black (inside pages) */
const LINES_FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uUnit; uniform float uTime; uniform vec2 uMouse; uniform float uMouseAmt; uniform vec3 uAccent; uniform float uGain; uniform float uSeed;
${NOISE}
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*uRes)/uUnit;
  vec2 m=(uMouse-0.5)*uRes/uUnit;
  float t=uTime*0.025+uSeed;
  vec2 q=vec2(fbm(p*0.7+vec2(0.0,t)), fbm(p*0.7+vec2(4.1,2.3)-t));
  float md=length(p-m);
  float h=fbm(p*0.75+1.3*q+vec2(t*0.6,-t*0.4));
  h+=0.22*exp(-md*4.0)*uMouseAmt;
  float v=h*11.0;
  float w=fwidth(v);
  float f=fract(v);
  float line=1.0-smoothstep(0.0,w*1.25,min(f,1.0-f));
  float major=1.0-smoothstep(0.0,w*1.6,min(fract(v/4.0),1.0-fract(v/4.0))*4.0);
  /* large soft patches fade the lines into black */
  float shade=smoothstep(-0.35,0.55,fbm(p*0.45-q*0.6+t*0.3));
  float glow=exp(-md*7.0)*uMouseAmt;
  vec3 ink=mix(vec3(0.62),uAccent,clamp(glow*1.2,0.0,0.85));
  float a=(line*0.16+major*0.22)*(0.25+0.75*shade)+line*glow*0.4;
  vec3 col=vec3(0.012)+ink*a*uGain;
  col+=uAccent*0.02*glow;
  vec2 vp=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  col*=smoothstep(1.35,0.2,length(vp*vec2(0.7,1.0)));
  gl_FragColor=vec4(col,1.0);
}`;

function initSilk(host) {
  const canvas = document.createElement("canvas");
  const keep = host.hasAttribute("data-gl-keep");
  canvas.className = keep ? "gl-silk gl-blend" : "gl-silk";
  canvas.setAttribute("aria-hidden", "true");
  if (keep) host.append(canvas); else host.prepend(canvas);
  const renderer = makeRenderer(canvas, false);
  if (!renderer) { canvas.remove(); return; }
  const lines = host.dataset.glMode === "lines";
  /* thin lines need more pixels than the soft silk */
  const base = parseFloat(host.dataset.glScale || (lines ? (fine ? "0.85" : "0.75") : (fine ? "0.5" : "0.45")));
  let scale = base;
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = {
    uRes: { value: new THREE.Vector2(1, 1) }, uUnit: { value: 1 }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(0.5, 0.6) },
    uMouseAmt: { value: 0 }, uAccent: { value: new THREE.Color(host.dataset.glAccent || "#85ee00") },
    uGain: { value: parseFloat(host.dataset.glGain || "1") }, uSeed: { value: parseFloat(host.dataset.glSeed || "0") },
  };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, vertexShader: "void main(){gl_Position=vec4(position,1.0);}", fragmentShader: lines ? LINES_FRAG : HERO_FRAG, depthTest: false,
  })));
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    /* small screens: keep at least ~560 render px across so the pattern stays smooth */
    scale = Math.min(1, Math.max(base, 560 / Math.max(w, 1)));
    /* …but never more than ~380k shaded pixels per frame */
    scale = Math.min(scale, Math.sqrt((lines ? 900000 : 380000) / Math.max(w * h, 1)));
    renderer.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), false);
    uniforms.uRes.value.set(Math.round(w * scale), Math.round(h * scale));
    /* pattern size in CSS px stays similar on every screen (about 1000px per unit) */
    uniforms.uUnit.value = Math.max(h, 1000) * scale;
  };
  new ResizeObserver(size).observe(host);
  size();
  host.classList.add("gl-on");
  const target = new THREE.Vector2(0.5, 0.6);
  let amt = 0, last = 0, frame = 0;
  const render = (t) => {
    const r = host.getBoundingClientRect();
    const inside = mouse.x >= r.left && mouse.x <= r.right && mouse.y >= r.top && mouse.y <= r.bottom;
    target.set((mouse.x - r.left) / r.width, 1 - (mouse.y - r.top) / r.height);
    uniforms.uMouse.value.lerp(target, 0.06);
    amt += ((inside && fine ? 1 : 0) - amt) * 0.05;
    uniforms.uMouseAmt.value = amt;
    uniforms.uTime.value = t / 1000;
    renderer.render(scene, camera);
  };
  if (reduce) { render(0); return; }
  whileVisible(host, (t) => { frame++; if (frame % 2 === 0 || t - last > 50) { last = t; render(t); } });
}

/* ---------------------------------------------------------
   2. Portrait: photo → illustration revealed around the cursor
   --------------------------------------------------------- */
const PORTRAIT_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uA; uniform sampler2D uB; uniform vec2 uSize; uniform vec2 uImg; uniform vec2 uMouse;
uniform float uHover; uniform float uFull; uniform float uTime; uniform vec3 uAccent; uniform vec3 uMapB;
varying vec2 vUv;
${NOISE}
vec2 cover(vec2 uv){
  float rs=uSize.x/uSize.y, ri=uImg.x/uImg.y;
  vec2 s = rs<ri ? vec2(rs/ri,1.0) : vec2(1.0,ri/rs);
  vec2 o = rs<ri ? vec2((1.0-s.x)*0.5,0.0) : vec2(0.0,0.0);
  return uv*s+o;
}
void main(){
  vec2 asp=vec2(uSize.x/uSize.y,1.0);
  float d=length((vUv-uMouse)*asp);
  float n=snoise(vUv*5.0+uTime*0.35)*0.05+snoise(vUv*13.0-uTime*0.5)*0.02;
  float radius=uHover*0.3+uFull*1.6;
  float edge=d+n-radius;
  float mask=1.0-smoothstep(-0.03,0.03,edge);
  vec2 uv=cover(vUv);
  vec2 warp=normalize((vUv-uMouse)*asp+1e-5)*0.012*smoothstep(0.12,0.0,abs(edge))*uHover;
  vec4 a=texture2D(uA,uv);
  /* uMapB = (scale, x offset, y offset): places the back image so its figure sits exactly on the front one */
  vec4 b=texture2D(uB,(uv-uMapB.yz)/uMapB.x+warp);
  vec4 c=mix(a,b,mask);
  float ring=smoothstep(0.018,0.0,abs(edge))*uHover*(1.0-uFull);
  c.rgb+=uAccent*ring*0.9*max(a.a,b.a);
  gl_FragColor=c;
}`;

function initPortrait(host) {
  const front = host.dataset.front, back = host.dataset.back;
  if (!front || !back) return;
  Promise.all([loadTexture(front), loadTexture(back)]).then(([ta, tb]) => {
    const canvas = document.createElement("canvas");
    canvas.className = "gl-portrait";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    const renderer = makeRenderer(canvas, true);
    if (!renderer) { canvas.remove(); return; }
    renderer.setPixelRatio(DPR);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 1);
    const uniforms = {
      uA: { value: ta }, uB: { value: tb }, uSize: { value: new THREE.Vector2(1, 1) },
      uImg: { value: new THREE.Vector2(ta.image.naturalWidth, ta.image.naturalHeight) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uHover: { value: 0 }, uFull: { value: 0 }, uTime: { value: 0 },
      uAccent: { value: new THREE.Color("#85ee00") },
      /* scale and offset (fractions of the image) that put the back image's figure exactly on the front one */
      uMapB: { value: new THREE.Vector3(...(host.dataset.backMap || "1,0,0").split(",").map(Number)) },
    };
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms, transparent: true,
      vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
      fragmentShader: PORTRAIT_FRAG,
    })));
    const size = () => { const w = host.clientWidth, h = host.clientHeight; renderer.setSize(w, h, false); uniforms.uSize.value.set(w, h); };
    new ResizeObserver(size).observe(host); size();
    host.classList.add("gl-on");
    let hover = 0, full = 0, hovering = false, flipped = false;
    const target = new THREE.Vector2(0.5, 0.5);
    host.addEventListener("pointerenter", () => { hovering = true; });
    host.addEventListener("pointerleave", () => { hovering = false; });
    host.addEventListener("click", () => { flipped = !flipped; });
    const tilt = host.closest(".hero-card") || host;
    /* phones and tablets have no hover: the reveal circle drifts over the face on its own,
       starting from the illustration (about 3 s), then the photo shows through for about 3.5 s */
    let start = -1;
    whileVisible(host, (t) => {
      const r = host.getBoundingClientRect();
      let autoOn = false;
      if (!fine) {
        if (start < 0) {
          const card = host.closest("[data-appear]");
          const shown = !document.documentElement.classList.contains("ld") && (!card || card.classList.contains("is-in"));
          if (shown) start = t + 900; /* wait for the card's fade-in */
        }
        const s = start < 0 || t < start ? 0 : (t - start) / 1000, cyc = s % 7.5;
        autoOn = !flipped && cyc > 3 && cyc < 6.5;
        target.set(0.5 + 0.16 * Math.sin(s * 0.9), 0.66 + 0.1 * Math.sin(s * 1.3));
      } else {
        target.set((mouse.x - r.left) / r.width, 1 - (mouse.y - r.top) / r.height);
      }
      uniforms.uMouse.value.lerp(target, fine ? 0.18 : 0.06);
      hover += (((fine ? hovering : autoOn) ? 1 : 0) - hover) * (fine ? 0.08 : 0.05);
      full += ((flipped ? 1 : 0) - full) * 0.05;
      uniforms.uHover.value = hover; uniforms.uFull.value = full; uniforms.uTime.value = t / 1000;
      if (fine && !reduce) {
        const cx = (mouse.x - (r.left + r.width / 2)) / innerWidth, cy = (mouse.y - (r.top + r.height / 2)) / innerHeight;
        host.style.transform = `perspective(900px) rotateY(${(cx * 10).toFixed(2)}deg) rotateX(${(-cy * 8).toFixed(2)}deg)`;
      }
      renderer.render(scene, camera);
    });
    void tilt;
  }).catch(() => { /* images not usable in WebGL: keep the CSS flip card */ });
}

/* ---------------------------------------------------------
   3. Images in WebGL (one shared full-screen canvas)
   --------------------------------------------------------- */
const IMG_VERT = /* glsl */ `
uniform float uVel; uniform vec2 uSize; varying vec2 vUv;
void main(){
  vUv=uv;
  vec3 p=position;
  p.y+=sin(uv.x*3.14159)*uVel/uSize.y;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);
}`;
const IMG_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex; uniform vec2 uSize; uniform vec2 uImg; uniform vec2 uMouse;
uniform float uHover; uniform float uTime; uniform float uRadius; uniform float uClip; uniform float uDim;
uniform float uVel; uniform float uDpr; uniform float uViewH; uniform float uReveal;
varying vec2 vUv;
${NOISE}
float sdRound(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
void main(){
  float sy=uViewH-gl_FragCoord.y/uDpr;
  if(sy>uClip) discard;
  if(1.0-vUv.y>uReveal) discard;
  vec2 uv=vUv;
  uv=(uv-0.5)*(1.0-0.06*uHover-0.08*(1.0-uReveal))+0.5;
  vec2 asp=vec2(uSize.x/uSize.y,1.0);
  vec2 dm=(vUv-uMouse)*asp; float dist=length(dm);
  /* water: rings spreading out from the cursor */
  float fall=exp(-dist*1.9);
  float ring=sin(dist*32.0-uTime*6.0);
  uv+=normalize(dm+1e-5)*ring*0.016*uHover*fall;
  /* water: slow flowing warp over the whole image */
  vec2 flow=vec2(snoise(vUv*2.6+vec2(uTime*0.32,0.0)), snoise(vUv*2.6+vec2(5.2,uTime*0.27)));
  uv+=flow*0.011*uHover;
  /* water: gentle wave while scrolling */
  float sv=min(abs(uVel),60.0)/60.0;
  uv.x+=sin(vUv.y*12.0+uTime*4.0)*0.007*sv;
  float rs=uSize.x/uSize.y, ri=uImg.x/uImg.y;
  vec2 s = rs<ri ? vec2(rs/ri,1.0) : vec2(1.0,ri/rs);
  vec2 cuv=(uv-0.5)*s+0.5;
  float shift=0.0035*uHover+min(abs(uVel),60.0)*0.00012;
  vec4 c=texture2D(uTex,cuv);
  c.r=texture2D(uTex,cuv+vec2(shift,0.0)).r;
  c.b=texture2D(uTex,cuv-vec2(shift,0.0)).b;
  c.rgb+=vec3(ring*0.035*uHover*fall);   /* light catching the ripple crests */
  c.rgb*=1.0-0.55*uDim;
  vec2 px=(vUv-0.5)*uSize;
  float d=sdRound(px,uSize*0.5,uRadius);
  float a=1.0-smoothstep(-0.75,0.75,d);
  gl_FragColor=vec4(c.rgb,c.a*a);
}`;

function initImages(imgs) {
  const canvas = document.createElement("canvas");
  canvas.className = "gl-overlay";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const renderer = makeRenderer(canvas, true);
  if (!renderer) { canvas.remove(); return; }
  renderer.setPixelRatio(DPR);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
  const geo = new THREE.PlaneGeometry(1, 1, 24, 24);
  const items = [];
  let W = 0, H = 0, corsBlocked = false;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.left = 0; camera.right = W; camera.top = 0; camera.bottom = -H; camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize); resize();

  const add = (img) => {
    if (img.__gl || corsBlocked) return;
    img.__gl = "loading";
    const src = img.dataset.glSrc || img.currentSrc || img.src;
    loadTexture(src).then((tex) => {
      const uniforms = {
        uTex: { value: tex }, uSize: { value: new THREE.Vector2(1, 1) },
        uImg: { value: new THREE.Vector2(tex.image.naturalWidth, tex.image.naturalHeight) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uHover: { value: 0 }, uTime: { value: 0 },
        uRadius: { value: parseFloat(getComputedStyle(img.closest("[data-gl-frame]") || img).borderTopLeftRadius) || 0 },
        uClip: { value: 1e6 }, uDim: { value: 0 }, uVel: { value: 0 }, uDpr: { value: DPR }, uViewH: { value: H },
        uReveal: { value: img.closest(".rv") && !img.closest(".rv").classList.contains("in") ? 0 : 1 },
      };
      const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: IMG_VERT, fragmentShader: IMG_FRAG, transparent: true }));
      mesh.frustumCulled = false;
      scene.add(mesh);
      const frame = img.closest("[data-gl-frame]") || img;
      const item = { img, frame, mesh, uniforms, hover: 0, hovering: false, reveal: uniforms.uReveal.value };
      const hit = img.closest("a") || frame;
      hit.addEventListener("pointerenter", () => { item.hovering = true; });
      hit.addEventListener("pointerleave", () => { item.hovering = false; });
      items.push(item);
      img.__gl = "on";
      frame.classList.add("gl-img-on");
    }).catch(() => { corsBlocked = true; img.__gl = "off"; });
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { add(e.target); io.unobserve(e.target); } });
  }, { rootMargin: "60% 0px" });
  imgs.forEach((img) => io.observe(img));

  let lastY = scrollY, vel = 0;
  const loop = (t) => {
    const lenis = window.__lenis;
    const raw = lenis ? lenis.velocity * 1.2 : (scrollY - lastY);
    lastY = scrollY;
    vel += (raw - vel) * 0.15;
    for (const it of items) {
      const r = it.frame.getBoundingClientRect();
      const visible = r.bottom > -50 && r.top < H + 50 && r.width > 0;
      it.mesh.visible = visible;
      if (!visible) continue;
      const u = it.uniforms;
      it.mesh.scale.set(r.width, r.height, 1);
      it.mesh.position.set(r.left + r.width / 2, -(r.top + r.height / 2), 0);
      u.uSize.value.set(r.width, r.height);
      u.uViewH.value = H;
      u.uVel.value = reduce ? 0 : Math.max(-60, Math.min(60, vel));
      it.hover += ((it.hovering && !reduce ? 1 : 0) - it.hover) * 0.08;
      u.uHover.value = it.hover;
      u.uMouse.value.set((mouse.x - r.left) / r.width, 1 - (mouse.y - r.top) / r.height);
      u.uTime.value = t / 1000;
      u.uClip.value = it.frame.__clip ?? 1e6;
      u.uDim.value = it.frame.__dim ?? 0;
      const rv = it.img.closest(".rv");
      const want = !rv || rv.classList.contains("in") ? 1 : 0;
      it.reveal += (want - it.reveal) * (reduce ? 1 : 0.06);
      u.uReveal.value = it.reveal;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------------------------------------------------------
   4. Particle sphere
   --------------------------------------------------------- */
function initSphere(canvas) {
  const renderer = makeRenderer(canvas, true);
  if (!renderer) { sphere2D(canvas); return; }
  renderer.setPixelRatio(DPR);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.z = 4.2;
  const N = 2600, pos = new Float32Array(N * 3), rnd = new Float32Array(N);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = golden * i;
    pos[i * 3] = Math.cos(t) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(t) * r;
    rnd[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));
  const uniforms = { uTime: { value: 0 }, uSize: { value: 2.2 * DPR }, uPulse: { value: 0 } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uSize; uniform float uPulse; attribute float aRand; varying float vA; varying float vG;
      void main(){
        vec3 p=position*(1.0+0.035*sin(uTime*1.3+aRand*6.2831)+0.08*uPulse*aRand);
        vec4 mv=modelViewMatrix*vec4(p,1.0);
        gl_Position=projectionMatrix*mv;
        vA=smoothstep(-5.2,-3.2,mv.z)*0.85+0.12;
        vG=step(0.965,aRand);
        gl_PointSize=uSize*(0.7+aRand*0.8)*(4.2/-mv.z);
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; varying float vA; varying float vG;
      void main(){
        float d=length(gl_PointCoord-0.5); if(d>0.5) discard;
        vec3 col=mix(vec3(1.0),vec3(0.52,0.93,0.0),vG);
        gl_FragColor=vec4(col,vA*(1.0-smoothstep(0.25,0.5,d)));
      }`,
  }));
  pts.rotation.z = 0.35;
  scene.add(pts);
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(canvas); size();
  let rx = 0, ry = 0, pulse = 0, hovering = false;
  const zone = canvas.closest("footer") || canvas;
  zone.addEventListener("pointerenter", () => { hovering = true; });
  zone.addEventListener("pointerleave", () => { hovering = false; });
  const draw = (t) => {
    const r = canvas.getBoundingClientRect();
    const tx = ((mouse.y - (r.top + r.height / 2)) / innerHeight) * 0.8, ty = ((mouse.x - (r.left + r.width / 2)) / innerWidth) * 0.8;
    rx += (tx - rx) * 0.05; ry += (ty - ry) * 0.05;
    pulse += ((hovering ? 1 : 0) - pulse) * 0.04;
    pts.rotation.x = rx; pts.rotation.y = t / 1000 * 0.18 + ry;
    uniforms.uTime.value = t / 1000; uniforms.uPulse.value = pulse;
    renderer.render(scene, camera);
  };
  canvas.classList.add("gl-on");
  if (reduce) { draw(0); return; }
  whileVisible(canvas, draw);
}

function sphere2D(cv) {
  const ctx = cv.getContext("2d"); if (!ctx) return;
  const N = 900, pts = [], golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = golden * i; pts.push([Math.cos(t) * r, y, Math.sin(t) * r]); }
  let a = 0;
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight; cv.width = w * DPR; cv.height = h * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, w, h); const R = Math.min(w, h) / 2 - 2;
    for (const p of pts) { const x = p[0] * Math.cos(a) + p[2] * Math.sin(a), z = -p[0] * Math.sin(a) + p[2] * Math.cos(a); ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.85 * (z + 1) / 2})`; ctx.fillRect(w / 2 + x * R, h / 2 + p[1] * R, 1.3, 1.3); }
    a += 0.004;
  };
  if (reduce) draw(); else whileVisible(cv, draw);
}

/* ---------------------------------------------------------
   Boot
   --------------------------------------------------------- */
function boot() {
  document.querySelectorAll("[data-gl-hero]").forEach(initSilk);
  document.querySelectorAll("[data-gl-sphere]").forEach(initSphere);
  if (!reduce) document.querySelectorAll("[data-gl-portrait]").forEach(initPortrait);
  const imgs = Array.from(document.querySelectorAll("img[data-gl-img]"));
  if (imgs.length && fine && !reduce) initImages(imgs);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
