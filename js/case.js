import { $, $$, gsap, reduce, start, weave, sweep, roam, bundleOf, onEnter, coverReel } from './thread.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (p, tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; p.append(e); return e; };
const narrow = innerWidth <= 760;

/* 앞뒤 상태가 있는 그림: 화면에 들어오면 한 번 저절로 넘어가고, 단추로 다시 볼 수 있어요 */
function figure(svg, notes, paint) {
  const fig = svg.closest('figure'), btns = $$('.tabs button', fig), cap = $('figcaption', fig), s = { k: 0 }; let touched = false, now = 0; const note = i => typeof notes[i] === 'function' ? notes[i]() : notes[i];
  const go = (i, auto) => {
    if (auto && touched) return; if (!auto) touched = true;
    btns.forEach((b, n) => b.setAttribute('aria-pressed', n === i)); now = i; cap.textContent = note(i);
    gsap.to(s, { k: i, duration: reduce ? 0 : 1.1, ease: 'power3.inOut', overwrite: true, onUpdate: () => paint(s.k), onComplete: () => paint(i) });
  };
  btns.forEach((b, i) => { b.onclick = () => go(i); }); cap.textContent = note(0); paint(0);
  onEnter(svg, () => setTimeout(() => go(1, true), reduce ? 0 : 2600), .6); s.touch = () => { touched = true; cap.textContent = note(now); }; return s;
}

/* 1. 기분 좌표 옮기기: EmotionCalibrator의 값 그대로. 책 한 권이 한 곡이고(53칸 × 7단 = 371곡), 목표에 가까운 30곡이 켜져요 */
{
  const svg = $('#map'), fig = svg.closest('figure'), box = $('.moods', fig), N = 371, TOP = 30, MIN = .25, MAX = .71;
  const T = narrow ? 1.9 : 1, COL = 53, ROW = 7, BH = narrow ? 46 : 25, GAP = narrow ? 12 : 7, TOPY = narrow ? 290 : 196, END = TOPY + ROW * (BH + GAP), VH = END + (narrow ? 175 : 92), CY = narrow ? 190 : 122, R = narrow ? 13 : 8, X = v => v * 1000;
  svg.setAttribute('viewBox', `0 0 1000 ${VH}`); svg.style.setProperty('--t', T);
  const moods = [['기쁨', .9, '#DE7A22'], ['평온', .7, '#7F9B62'], ['보통', .5, '#8C6B4F'], ['답답', .3, '#8A6FA3'], ['화남', .2, '#C8432F'], ['우울', .2, '#4F6B80'], ['슬픔', .15, '#3F4675']];
  const move = (v, k) => v + (MIN + v * (MAX - MIN) - v) * k, st = { v: .9, c: moods[0][2] }; let cur = moods[0], at = 0;
  el(svg, 'line', { x1: 0, x2: 1000, y1: END, y2: END });
  const PITCH = 460 / COL, songs = Array.from({ length: N }, (_, n) => el(svg, 'rect', { x: (X(MIN) + Math.floor(n / ROW) * PITCH + PITCH * .16).toFixed(2), y: END - (n % ROW + 1) * (BH + GAP) + GAP - 1, width: (PITCH * .68).toFixed(2), height: BH, class: 'song' }));
  const foot = END + 32 * T;
  [[MIN, '0.25'], [MAX, '0.71'], [MIN / 2, '곡 없음'], [(1 + MAX) / 2, '곡 없음']].forEach(([v, t]) => el(svg, 'text', { x: X(v), y: foot, 'text-anchor': 'middle', class: 'm' }, t));
  el(svg, 'text', { x: 0, y: foot + 36 * T, class: 'm' }, '어두운 곡'); el(svg, 'text', { x: 1000, y: foot + 36 * T, 'text-anchor': 'end', class: 'm' }, '밝은 곡');
  const stem = el(svg, 'line', { y1: CY + R, y2: END, class: 'stem' }), dot = el(svg, 'circle', { cy: CY, r: R }), name = el(svg, 'text', { y: CY - R - 16 * T, 'text-anchor': 'middle', class: 'name' });
  const say = k => { const [n, v] = cur, t = move(v, k).toFixed(2);
    if (k) return `${n}의 목표를 ${v.toFixed(2)}에서 ${t}로 옮겼어요. 이제 그 둘레의 30곡에서 골라요.`;
    return v > MAX ? `${n}의 목표 ${t}에는 곡이 없어요. 그래서 가장 밝은 끝의 30곡만 되풀이돼요.` : v < MIN ? `${n}의 목표 ${t}에는 곡이 없어요. 그래서 화남, 우울, 슬픔이 모두 가장 어두운 끝의 같은 30곡을 골라요.` : `${n}의 목표 ${t} 가까이에는 곡이 있어요. 기쁨이나 슬픔을 눌러 비교해 보세요.`; };
  const paint = k => {
    at = k; const v = move(st.v, k), x = X(v), h = TOP / 2, c = Math.min(N - h - .5, Math.max(h - .5, (v - MIN) / (MAX - MIN) * (N - 1)));
    songs.forEach((l, n) => { l.style.fill = Math.abs(n - c) <= h ? st.c : ''; });
    stem.setAttribute('x1', x); stem.setAttribute('x2', x); stem.style.stroke = st.c; dot.setAttribute('cx', x); dot.setAttribute('fill', st.c); name.setAttribute('x', x); name.textContent = `${cur[0]} ${v.toFixed(2)}`;
  };
  const f = figure(svg, [() => say(0), () => say(1)], paint);
  moods.forEach((m, n) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = m[0]; b.style.setProperty('--c', m[2]); b.setAttribute('aria-pressed', n === 0); box.append(b);
    b.onclick = () => { cur = m; f.touch(); $$('button', box).forEach(o => o.setAttribute('aria-pressed', o === b)); gsap.to(st, { v: m[1], c: m[2], duration: reduce ? 0 : .7, ease: 'power3.out', overwrite: true, onUpdate: () => paint(at), onComplete: () => paint(at) }); }; });
}

/* 2. 데드락 시간표: 화면에 들어오면 시간이 흐르듯 왼쪽부터 드러나요. 글자는 HTML이라 움직임이 없어도 다 읽혀요 */
{
  const plans = $$('.plan');
  if (!reduce && plans.length) {
    const hide = 'inset(0 100% 0 0)', show = 'inset(0 0% 0 0)', bars = plans.map(p => $$('.lane', p));
    gsap.set(bars.flat(), { clipPath: hide });
    onEnter(plans[0], () => { const tl = gsap.timeline(); bars.forEach((b, n) => tl.to(b, { clipPath: show, duration: 2.4, ease: 'none' }, n * 2.7)); }, .6);
  }
}

/* 3. 요청이 지나가는 길: 점이 지날 때 글자가 굵어져요 */
let tickPath = () => {};
{
  const ol = $('.path'), li = $$('li', ol);
  if (!reduce) {
    const dot = document.createElement('li'); dot.className = 'dot'; dot.setAttribute('aria-hidden', 'true'); ol.append(dot);
    let seen = false, w = 0, h = 0, pos = []; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(ol);
    new ResizeObserver(() => { w = ol.clientWidth; h = ol.clientHeight; pos = li.map(l => innerWidth <= 760 ? l.offsetTop / h : l.offsetLeft / w); }).observe(ol);
    let t = 0; tickPath = dt => { if (!seen) return; t = (t + dt / 6) % 1.12; const v = innerWidth <= 760, p = Math.min(t, 1.02);
      dot.style.transform = v ? `translateY(${p * h}px)` : `translateX(${p * w}px)`; dot.style.opacity = p > .97 ? 0 : 1;
      li.forEach((l, i) => l.classList.toggle('on', p >= pos[i] && p < (pos[i + 1] ?? 1))); };
  }
}

/* 앱 화면 영상은 캔버스에 옮겨 그려요. 영상이 직접 보이면 브라우저가 화면 전체를 초당 30장으로 낮추거든요 */
for (const v of $$('.phones video')) {
  if (!v.requestVideoFrameCallback) continue;
  const c = document.createElement('canvas'), x = c.getContext('2d'), img = new Image(); c.setAttribute('aria-hidden', 'true');
  const draw = (src, w, h) => { if (c.width !== w) { c.width = w; c.height = h; } x.drawImage(src, 0, 0, w, h); }; let live = false;
  img.onload = () => { if (!live) draw(img, img.naturalWidth, img.naturalHeight); v.after(c); v.classList.add('src'); }; img.src = v.poster;
  const f = () => { live = true; draw(v, v.videoWidth, v.videoHeight); v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f);
}

let last = 0;
let pic, name, mail; const ease = gsap.parseEase('power2.inOut');
await start(({ time, y, idle }) => { if (idle && pic) roam([mail]); if (pic) pic.fold = name.fold = ease(Math.min(1, Math.max(0, (y / innerHeight - .22) / .5))); const dt = Math.min(.05, time - last); last = time; tickPath(dt); });
name = bundleOf($('h1')); const covers = coverReel('media/covers.jpg', 8);
if (reduce) { name.art = covers; name.tint = 1; }
if (!reduce) {
  mail = bundleOf($('.mail')); pic = bundleOf($('.open .pic')); $$('[data-weave]').forEach(e => { bundleOf(e).art = pic; });
  name.art = covers; gsap.to(name, { tint: 1, duration: 1.2, delay: 1.7, ease: 'power2.inOut' }); weave(name, .1); $$('h2[data-weave]').forEach(h => onEnter(h, () => { weave(bundleOf(h)); sweep(bundleOf(h), 1.2); }, .5));
  gsap.timeline().to(pic, { draw: 1, duration: .8, ease: 'power3.inOut' }).to(pic, { open: 1, duration: 1.5, ease: 'expo.out' }, .5).to(pic, { color: 1, duration: 1, ease: 'power2.inOut' }, 1.5);
  onEnter($('.mail'), () => weave(mail), .3);
}
const promo = $('.promo video'); promo.volume = .5;
// 사파리가 재생 전 영상을 어둡게 덮어서 기본 조작판 대신 단추 하나로. 자막은 가사처럼 따라가요
{
  const btn = $('.promo .play'), lines = $$('.lyric button'), at = lines.map(b => +b.dataset.at);
  promo.controls = false; btn.hidden = false;
  const toggle = () => promo.paused ? promo.play().catch(() => {}) : promo.pause();
  const sync = () => { const t = promo.currentTime, now = promo.ended ? -1 : at.findLastIndex(a => t >= a - .05); lines.forEach((b, i) => i === now && t < 22 ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); };
  const label = () => { btn.textContent = promo.paused ? (promo.ended ? '다시 재생' : promo.currentTime ? '이어서 재생' : '소리와 함께 재생') : '멈춤'; btn.classList.toggle('on', !promo.paused); };
  btn.onclick = toggle; promo.onclick = toggle;
  ['play', 'pause', 'ended'].forEach(e => promo.addEventListener(e, () => { label(); sync(); }));
  promo.addEventListener('timeupdate', sync); promo.addEventListener('seeked', sync);
  lines.forEach((b, i) => { b.onclick = () => { const go = () => { promo.currentTime = at[i]; }; promo.readyState ? go() : promo.addEventListener('loadedmetadata', go, { once: true }); promo.play().catch(() => {}); }; });
}
