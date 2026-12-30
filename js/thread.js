/* 한 가닥: 화면의 그림과 큰 글자는 모두 선 한 줄이 풀려서 만들어져요.
   묶음(bundle) = 화면을 가로지르는 선 한 줄 + 그 선이 짜는 그림이나 글자 하나 */
export const { gsap, Lenis } = window;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = gsap.utils.clamp(0, 1);
const root = document.documentElement;
const FAMILY = '"Pretendard Variable"';

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aA; // 한 줄일 때 y, 풀렸을 때 y, 선 간격, 중심에서의 거리(-1~1)
uniform vec2 uRes; uniform vec4 uRect,uCrop; uniform sampler2D uTex;
uniform float uSeg,uOpen,uColor,uDraw,uTime,uBase,uFun,uLens,uDpr,uText,uLoose,uSweep,uHasArt,uTint; uniform vec4 uArtCrop; uniform vec3 uPtr; uniform int uMid;
out vec2 vUv,vArt; out float vTint,vD,vH,vCol,vA;
float soft(float k){ k=clamp(k,0.,1.); return k*k*(3.-2.*k); }
float wide(float x,float o){ return soft((x-uRect.x+uFun)/uFun)*soft((uRect.x+uRect.z+uFun-x)/uFun)*o; }
float path(float x,float w,float inside){ return mix(aA.x,aA.y,w)+sin(x*.006+uTime*.7+aA.w*2.6)*min(28.,uRect.w*.022)*(1.-inside)*w*(1.-w); }
void main(){
  float x=float(gl_VertexID/2)/uSeg*uRes.x, side=float(gl_VertexID%2)*2.-1.;
  float o=clamp(uOpen*1.55-abs(aA.w)*.55,0.,1.); o=1.-pow(1.-o,3.);
  float w=wide(x,o);
  float inside=step(uRect.x,x)*step(x,uRect.x+uRect.z);
  float y=path(x,w,inside);
  // 기울기만큼 세로 폭을 늘려야 가파른 곳에서도 굵기가 같고 계단이 안 져요
  float slope=(path(x+1.,wide(x+1.,o),inside)-path(x-1.,wide(x-1.,o),inside))*.5, lean=mix(min(sqrt(1.+slope*slope),8.),1.,inside);
  // 글자는 원래 줄을 그대로 물고 다녀서, 접히면 통째로 선 하나로 눌려요
  vec2 q=vec2((x-uRect.x)/uRect.z,(mix(y,aA.y,uText)-uRect.y)/uRect.w);
  vec2 dp=vec2(x,y)-uPtr.xy; float lens=exp(-dot(dp,dp)/(2.*uLens*uLens))*uPtr.z;
  float far=abs(aA.y-aA.x)*w, lead=float(gl_InstanceID==uMid);
  float th,col,tone=-1.,grow=1.; vTint=0.; vArt=vec2(0.);
  if(uText>.5){
    // 쉬는 제목은 흑백 결, 켜지면 꽉 찬 글자. 렌즈나 빛줄기가 지나는 곳에는 그림의 색이 비쳐요
    float g=(q.x-uSweep)/.16;
    col=uColor*(1.-uLoose);
    vTint=max(uTint,max(smoothstep(.2,.7,lens),exp(-g*g)))*uHasArt*uColor;
    float cov=textureLod(uTex,clamp(q,0.,1.),1.).a;
    th=mix(mix(uBase,aA.z*.66,smoothstep(.1,.7,cov)*inside*o),aA.z,col);
    float sq=mix(uBase,aA.z,w); grow=aA.z/sq; th=max(th/grow,min(uBase,th));
    vA=inside*smoothstep(.04,.35,o); // 글자 바깥에는 선을 그리지 않고, 다 접히면 사라져요
  }else{
    vec3 c=textureLod(uTex,mix(uCrop.xy,uCrop.zw,clamp(q,0.,1.)),0.).rgb;
    float dark=1.-dot(c,vec3(.299,.587,.114));
    // 양옆에서 가는 선 그대로 들어와 서서히 그림이 돼요. 색 띠도 가늘어지다가 끝에서 검은 선으로 이어져요
    float melt=soft(min(q.x,1.-q.x)*uRect.z/min(uRect.z*.2,120.));
    col=clamp(max(uColor,smoothstep(.25,.75,lens))*melt,0.,1.)*inside*o;
    tone=max(col,uColor*smoothstep(.02,.4,melt)*inside*o);
    y-=(dark-.45)*5.*inside*o*(1.-col)*melt;
    th=mix(uBase,aA.z*.86,smoothstep(.06,.92,dark)*inside*o*melt);
    th=mix(th,aA.z+1.5,col);
    // 모든 선이 끝까지 모여요. 가운데 선은 한 줄일 때만 진하고, 풀리면 다른 선과 똑같아져요
    float fan=smoothstep(0.,.02,w)*mix(.35,1.,smoothstep(.02,.4,w));
    vA=max(max(lead*(1.-smoothstep(0.,.03,w)),fan),inside*smoothstep(.5,.95,o));
  }
  vA*=step(x,uDraw*uRes.x);
  float h=th*.5,e=h+(1.-uText*step(.999,col))/uDpr;
  vD=side*e*uDpr; vH=h*uDpr; vCol=tone<0.?col:tone;
  vUv=mix(uCrop.xy,uCrop.zw,vec2(q.x,(mix(y,aA.y,uText)+side*e*grow-uRect.y)/uRect.w));
  if(uText>.5) vArt=mix(uArtCrop.xy,uArtCrop.zw,vUv); // 줄 하나 안에서도 그림이 이어지게
  gl_Position=vec4(x/uRes.x*2.-1.,1.-(y+side*e*lean)/uRes.y*2.,0.,1.);
}`;
const FRAG = `#version 300 es
precision highp float; in vec2 vUv,vArt; in float vTint,vD,vH,vCol,vA; uniform sampler2D uTex,uArt; uniform vec3 uInk; uniform float uText; out vec4 o;
void main(){
  float a=mix(clamp(vH-abs(vD)+.5,0.,1.),1.,uText*step(.999,vCol))*vA; if(a<.004)discard;
  vec4 t=texture(uTex,clamp(vUv,0.,1.));
  if(uText>.5){ a*=t.a; vec3 c=texture(uArt,vArt).rgb; float l=dot(c,vec3(.299,.587,.114));
    c=clamp(mix(vec3(l),c,1.35),0.,1.)*min(1.,.5/max(l,.01)); // 밝은 색도 바탕에서 읽히게 눌러요
    o=vec4(mix(uInk,c,vTint)*a,a); }
  else { vec3 c=mix(uInk,t.rgb,smoothstep(0.,.7,vCol)); o=vec4(c*a,a); }
}`;

let gl, u, W = innerWidth, H = innerHeight, dpr = 1, canvas;
export const size = () => ({ W, H, narrow: W <= 760 });
export const bundles = [];
export const ptr = { x: W * .6, y: H * .45, z: 0, tx: W * .6, ty: H * .45, tz: 0, last: -1e9 };
let clock = 0, calm = false; // calm: 멈춤 단추를 누르면 저절로 움직이는 것도 멈춰요

export const isCalm = () => calm;
function initGL() {
  canvas = $('#thread'); gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) return (gl = null);
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return (gl = null); }
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  root.classList.add('gl');
  canvas.addEventListener('webglcontextlost', () => { gl = null; root.classList.remove('gl'); });
}
function upload(b, src, w, h) {
  if (!gl) return;
  gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, b.text);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); b.tw = w; b.th = h; b.ready = true;
}
function setLines(b, n) {
  if (b.n === n) return; b.n = n; b.data = new Float32Array(n * 4);
  gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferData(gl.ARRAY_BUFFER, b.data.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
}
function drawText(b) {
  const cs = getComputedStyle(b.el), fs = parseFloat(cs.fontSize), r = b.el.getBoundingClientRect();
  const k = dpr, c = b.cv ||= document.createElement('canvas'); c.width = Math.max(2, Math.ceil(r.width * k)); c.height = Math.max(2, Math.ceil(r.height * k));
  const x = c.getContext('2d'); x.scale(k, k); x.font = `${cs.fontWeight} ${fs}px ${FAMILY}`; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  const m = x.measureText('한'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent, rg = document.createRange(), t = b.el.firstChild; 
  for (let i = 0; i < t.length; i++) { if (!t.data[i].trim()) continue; rg.setStart(t, i); rg.setEnd(t, i + 1); const c = rg.getBoundingClientRect();
    x.fillText(t.data[i], c.left - r.left, c.top - r.top + (c.height - (a + d)) / 2 + a); }
  setLines(b, Math.max(12, Math.round(r.height / (fs > 110 ? 7.5 : fs > 60 ? 4.6 : 3.4)))); upload(b, c, c.width, c.height); b.fw = r.width; b.fh = r.height;
}
function add(el) {
  const b = { el, text: el.hasAttribute('data-weave'), video: el.tagName === 'VIDEO', open: reduce ? 1 : 0, color: 0, draw: reduce ? 1 : 0, n: 0, ready: false, fold: 0, loose: 0, sweep: -1, tint: 0, art: null, anchor: null };
  if (reduce) b.color = 1;
  bundles.push(b); if (!gl) return b;
  b.tex = gl.createTexture(); b.buf = gl.createBuffer(); b.vao = gl.createVertexArray(); gl.bindTexture(gl.TEXTURE_2D, b.tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (b.text) return b;
  setLines(b, +el.dataset.lines || 64);
  const img = b.video ? Object.assign(new Image(), { src: el.poster }) : el;
  img.decode().then(() => { if (!b.live) upload(b, img, img.naturalWidth, img.naturalHeight); if (reduce) render(0); }).catch(() => {});
  if (b.video && el.requestVideoFrameCallback) { const f = () => { b.live = b.fresh = true; if (reduce) render(0); el.requestVideoFrameCallback(f); }; el.requestVideoFrameCallback(f); }
  return b;
}
export const bundleOf = el => bundles.find(b => b.el === el);

function resize() {
  W = root.clientWidth; H = canvas.getBoundingClientRect().height; dpr = Math.min(devicePixelRatio || 1, 2);
  const w = Math.round(W * dpr), h = Math.round(H * dpr);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl?.viewport(0, 0, w, h); }
  if (gl) bundles.forEach(b => { if (!b.text) return; const r = b.el.getBoundingClientRect(); if (r.width !== b.fw || r.height !== b.fh) drawText(b); });
}
const cover = (ar, ta) => ta > ar ? [(1 - ar / ta) / 2, 0] : [0, (1 - ta / ar) / 2];
/* 앨범 커버를 한 줄로 이어 붙인 띠. 글자 안쪽으로 천천히 지나가요. 뒤에는 앞의 커버를 한 번 더 붙여 끊김 없이 돌아요 */
export function coverReel(src, count) {
  const a = { reel: count, ready: false }; if (!gl) return a;
  a.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, a.tex);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const img = Object.assign(new Image(), { src }); img.decode().then(() => { upload(a, img, img.naturalWidth, img.naturalHeight); if (reduce) render(0); }).catch(() => {});
  return a;
}
const reelAt = (a, ar) => { const x = (clock / 9 % a.reel) * a.th / a.tw; return [x, 0, x + ar * a.th / a.tw]; };
export function render(time) {
  if (!gl) return;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const seg = Math.min(760, Math.round(W / 2.2)), narrow = W <= 760;
  gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uSeg, seg); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uBase, dpr > 1 ? .75 : 1);
  gl.uniform3f(u.uPtr, ptr.x, ptr.y, ptr.z); gl.uniform3f(u.uInk, .063, .067, .075); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uArt, 1); gl.activeTexture(gl.TEXTURE0);
  for (const b of bundles) {
    if (!b.ready || !b.n) continue;
    const r = b.el.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || !r.width) continue;
    if (b.fresh && b.el.readyState > 1) { upload(b, b.el, b.el.videoWidth, b.el.videoHeight); b.fresh = false; }
    const ar0 = !narrow && b.anchor?.getBoundingClientRect(), mid = ar0 ? ar0.top + ar0.height / 2 : r.top + r.height / 2, sp = r.height / b.n;
    for (let i = 0, k = 0; i < b.n; i++, k += 4) { b.data[k] = mid; b.data[k + 1] = r.top + (i + .5) * sp; b.data[k + 2] = sp; b.data[k + 3] = (i / (b.n - 1)) * 2 - 1; }
    const [cx, cy] = b.text ? [0, 0] : cover(r.width / r.height, b.tw / b.th);
    gl.uniform4f(u.uRect, r.left, r.top, r.width, r.height); gl.uniform4f(u.uCrop, cx, cy, 1 - cx, 1 - cy);
    const art = b.art?.ready ? b.art : null; gl.uniform1f(u.uHasArt, art ? 1 : 0);
    gl.uniform1f(u.uTint, b.tint);
    if (art) { const c = art.reel ? reelAt(art, r.width / r.height) : cover(r.width / r.height, art.tw / art.th); gl.uniform4f(u.uArtCrop, c[0], c[1], c[2] ?? 1 - c[0], 1 - c[1]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, art.tex); gl.activeTexture(gl.TEXTURE0); }
    gl.uniform1f(u.uText, +b.text); gl.uniform1f(u.uLoose, b.loose); gl.uniform1f(u.uSweep, b.sweep);
    gl.uniform1f(u.uLens, b.text ? Math.max(46, r.height * .5) : narrow ? 62 : Math.min(130, W * .085));
    gl.uniform1f(u.uOpen, b.open * (1 - b.fold)); gl.uniform1f(u.uColor, b.color * (1 - clamp(b.fold * 2.2))); gl.uniform1f(u.uDraw, b.draw); gl.uniform1i(u.uMid, b.n >> 1);
    gl.uniform1f(u.uFun, b.text ? Math.max(24, W * .05) : narrow ? W * .08 : gsap.utils.clamp(W * .06, W * .1, r.height * .3));
    gl.bindTexture(gl.TEXTURE_2D, b.tex); gl.bindVertexArray(b.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, b.n);
  }
}

/* 가만히 있으면 색이 그림과 큰 글자 사이를 천천히 옮겨 다녀요 */
export function roam(list) {
  const seen = list.filter(b => { const r = b.el.getBoundingClientRect(); return b.color + b.open > .9 && b.fold < .1 && r.top > -r.height * .3 && r.bottom < H + r.height * .3; });
  if (!seen.length) return;
  const n = Math.floor(clock / 5), t = clock / 5 - n, b = seen[n % seen.length], r = b.el.getBoundingClientRect();
  ptr.tx = r.left + r.width * (b.text ? t * 1.1 : .5 + .3 * Math.sin(clock * .9)); ptr.ty = r.top + r.height * (b.text ? .5 : .42 + .22 * Math.sin(clock * 1.3)); ptr.tz = 1;
}
/* 색 한 줄기가 글자를 훑고 지나가요 */
export const sweep = (b, delay = 0) => gsap.fromTo(b, { sweep: -.4 }, { sweep: 1.5, duration: 1.7, delay, ease: 'power1.inOut', overwrite: 'auto' });
/* 글자 묶음이 짜이는 순서: 선이 지나가고 → 결로 풀리고 → 꽉 찬 글자가 돼요 */
export function weave(b, delay = 0) {
  return gsap.timeline({ delay }).to(b, { draw: 1, duration: .7, ease: 'power3.inOut' }).to(b, { open: 1, duration: 1.1, ease: 'expo.out' }, .4)
    .to(b, { color: 1, duration: .8, ease: 'power2.inOut' }, 1);
}
export const onEnter = (el, fn, threshold = .25) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { fn(); o.disconnect(); } }, { threshold }).observe(el);

/* 문장을 단어로 나눠요 */
export function splitWave(el) {
  const text = el.textContent; el.setAttribute('aria-label', text); if (!/^(H[1-6]|P)$/.test(el.tagName)) el.setAttribute('role', 'text');
  el.textContent = ''; let i = 0;
  for (const word of text.split(/(\s+)/)) {
    if (!word.trim()) { el.append(' '); continue; }
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of word) { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; s.style.setProperty('--i', i++); w.append(s); } el.append(w);
  }
}
/* 큰 문단: 스크롤을 따라 단어가 굵어져요 */
const flows = [];
function flow(el) { splitWave(el); el.classList.add('flowing'); flows.push({ el, ws: $$('.w', el), last: [] }); }
function runFlows() {
  const end = 1 - clamp((lenis.limit - lenis.scroll) / (H * .25)); // 페이지 끝의 문장도 끝까지 굵어지게
  for (const f of flows) { const r = f.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) continue;
    const p = Math.max(clamp((H * .92 - r.top) / (H * .5 + r.height * .6)), end) * 1.35;
    f.ws.forEach((w, i) => { const v = Math.round((120 + 260 * clamp((p - i / f.ws.length) / .3)) / 6) * 6; if (f.last[i] !== v) { w.style.fontWeight = f.last[i] = v; } }); }
}

export let lenis = null;
export async function start(onTick = () => {}) {
  initGL(); if (!gl) root.classList.remove('gl'); window.__thread = true; if (!canvas) canvas = $('#thread');
  $$('[data-lines],[data-weave]').forEach(add);
  await Promise.all($$('[data-weave]').map(e => document.fonts.load(`${getComputedStyle(e).fontWeight} 100px ${FAMILY}`, e.textContent))).catch(() => {});
  await document.fonts.ready; resize(); new ResizeObserver(() => { resize(); if (reduce) render(0); }).observe(root);
  const groups = {}; for (const v of $$('video[data-auto]')) (groups[v.dataset.auto || v.id] ||= []).push(v);
  for (const [name, vs] of Object.entries(groups)) { // 보일 때만 재생하고, 단추 하나로 묶음을 멈춰요
    const btn = $(`[data-for="${name}"]`), seen = new Set(); let stop = reduce;
    const label = () => { if (btn) btn.textContent = stop ? '영상 재생' : '영상 멈춤'; }; label();
    if (btn) btn.onclick = () => { stop = !stop; calm = stop; label(); vs.forEach(v => stop ? v.pause() : seen.has(v) && v.play().catch(() => {})); };
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (!e.isIntersecting) { seen.delete(v); v.pause(); } else { seen.add(v); if (!stop) v.play().catch(() => {}); } }));
    vs.forEach(v => io.observe(v));
  }
  if (reduce) { addEventListener('scroll', () => render(0), { passive: true }); render(0); return; }
  $$('.flow').forEach(flow);
  lenis = new Lenis({ lerp: .13, anchors: true });
  const move = (x, y) => { ptr.tx = x; ptr.ty = y; ptr.tz = 1; if (ptr.last < 0) { ptr.x = x; ptr.y = y; } ptr.last = gsap.ticker.time; };
  addEventListener('pointermove', e => move(e.clientX, e.clientY), { passive: true });
  addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  addEventListener('touchend', () => { ptr.last = gsap.ticker.time - 1.6; }, { passive: true });
  root.addEventListener('pointerleave', () => { ptr.last = -1e9; });
  const top = $('.top'); let lastY = 0;
  gsap.ticker.lagSmoothing(500, 33);
  gsap.ticker.add((time, dt) => {
    lenis.raf(time * 1000); const y = lenis.scroll, k = 1 - Math.exp(-Math.min(dt, 50) / 90);
    if (Math.abs(y - lastY) > 4) { top.classList.toggle('away', y > lastY && y > 120); lastY = y; }
    const idle = time - ptr.last > 2.5; if (idle) ptr.tz = 0;
    if (!calm) clock += Math.min(dt, 50) / 1000; onTick({ time, y, idle: idle && !calm });
    const m = idle ? k * .16 : k; ptr.x += (ptr.tx - ptr.x) * m; ptr.y += (ptr.ty - ptr.y) * m; ptr.z += (ptr.tz - ptr.z) * k * .6;
    runFlows(); render(clock);
  });
}
