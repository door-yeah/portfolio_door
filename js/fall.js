import { $, $$, gsap, reduce, start, weave, roam, bundleOf, onEnter } from './thread.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (p, tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; p.append(e); return e; };
const narrow = innerWidth <= 760;

/* 1. 기기 신호: 5초마다 점이 하나 생기고 왼쪽으로 흘러요. 기기를 끄면 점이 끊기고, 20초가 넘으면 고친 화면만 바뀌어요.
   처음부터 꺼진 상태로 시작해서, 화면에 들어오면 바로 두 화면이 달라져요 */
let tickBeat = () => {};
{
  const svg = $('#beat'), now = $('#now'), ago = $('#ago'), btn = $('#power'), SPAN = 60, EVERY = 5, LIMIT = 20, HOLD = 30, SPEED = 4, Y = 95, X = t => 1000 - t / SPAN * 1000;
  el(svg, 'line', { x1: 0, x2: 1000, y1: Y, y2: Y, class: 'base' });
  const quiet = el(svg, 'line', { y1: Y, y2: Y, class: 'quiet' }), R = narrow ? 20 : 12, dots = Array.from({ length: 14 }, () => el(svg, 'circle', { cy: Y, r: 0 }));
  el(svg, 'text', { x: 0, y: 40, class: 'm' }, '기기가 보낸 신호'); const cut = el(svg, 'text', { y: 40, class: 'cut' }, '기기 꺼짐');
  let t = 118, on = false, beats = Array.from({ length: 13 }, (_, i) => 100 - i * EVERY), shown = '';
  const paint = () => {
    dots.forEach((d, i) => { const age = t - (beats[i] ?? -1e3); d.setAttribute('cx', X(age)); d.setAttribute('r', age > SPAN + 3 ? 0 : R * Math.min(1, age * 1.4 + .15)); });
    const gap = t - beats[0], lost = gap > LIMIT; quiet.setAttribute('x1', Math.max(0, X(gap))); quiet.setAttribute('x2', 1000); quiet.style.opacity = cut.style.opacity = on ? 0 : 1; cut.setAttribute('x', Math.min(X(gap), narrow ? 830 : 915));
    const word = lost ? '오프라인' : '안전'; if (now.textContent !== word) { now.textContent = word; now.classList.toggle('off', lost); }
    const say = on ? '5초마다 신호가 와요. 4배 빠르게 보여줘요.' : lost ? '기기가 꺼졌는데도 고치기 전에는 계속 ‘안전’으로 보였어요.' : `신호가 끊긴 지 ${Math.floor(gap)}초예요. 20초가 넘으면 오프라인으로 바꿔요.`; if (say !== shown) ago.textContent = shown = say;
  };
  if (reduce) { t = 100 + HOLD; paint(); }
  else {
    let seen = false; btn.hidden = false; btn.textContent = '기기 다시 켜기'; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .9 }).observe(svg);
    const flip = v => { on = v; if (v) beats.unshift(t); btn.textContent = on ? '기기 끄기' : '기기 다시 켜기'; paint(); };
    btn.onclick = () => flip(!on);
    tickBeat = dt => { if (!seen || (!on && t - beats[0] >= HOLD)) return; t += dt * SPEED; if (on && t - beats[0] >= EVERY) { beats.unshift(Math.max(beats[0] + EVERY, t - EVERY)); beats.length = Math.min(beats.length, 14); } paint(); };
    paint();
  }
}

/* 2. 기다리는 시간: 서버에 다시 보낸 실험 기록(seqs.json의 2번 시행). 1은 사라진 신호예요.
   k번 연속 신호가 없으면 알림. 꺼지기 전에 간 알림은 잘못된 알림이고, 그 끊김이 진짜 고장으로 이어지면 새 알림이 없어요 */
export const LOSS = '110111111010110000111110011011';
export function judge(loss, k) {
  const n = loss.length, runs = []; let last = loss.indexOf('0');
  for (let i = last + 1; i < n; i++) if (loss[i] === '0') { if (i - last - 1 >= k) runs.push(last); last = i; }
  const masked = n - 1 - last >= k; if (masked) runs.push(last);
  return { runs, last, masked, fp: runs.length };
}
{
  const svg = $('#log'), fig = svg.closest('figure'), btns = $$('.tabs button', fig), cap = $('figcaption', fig), N = 30, T = narrow ? 1.9 : 1;
  const TAIL = 10, W = 1000 / (N + TAIL), H = narrow ? 74 : 50, Y1 = narrow ? 56 : 40, Y2 = Y1 + H + (narrow ? 92 : 58), END = N * W;
  svg.setAttribute('viewBox', `0 0 1000 ${Y2 + H + (narrow ? 24 : 14)}`); svg.style.setProperty('--t', T);
  el(svg, 'text', { x: 0, y: Y1 - 16, class: 'm' }, '기기가 보낸 신호'); el(svg, 'text', { x: 0, y: Y2 - 16, class: 'm' }, '서버의 판단');
  [...LOSS].forEach((c, i) => el(svg, 'rect', { x: i * W + W * .16, y: Y1, width: W * .68, height: H, class: c === '1' ? 'miss' : 'hit' }));
  el(svg, 'line', { x1: END, x2: END, y1: Y1 - 6, y2: Y2 + H, class: 'end' }); el(svg, 'text', { x: END + 12, y: Y1 + H * .62 }, '꺼짐');
  const g = el(svg, 'g');
  const DATA = { 5: ['6.94건', '39.2%', '2.5초'], 10: ['2.69건', '15.9%', '6.1초'], 20: ['0.40건', '2.4%', '14.7초'], 40: ['0.01건', '0.1%', '34.3초'] };
  const show = s => {
    const k = s / 5, r = judge(LOSS, k); g.replaceChildren();
    const bar = (from, cls) => { el(g, 'rect', { x: (from + .84) * W, y: Y2, width: (k - .68) * W, height: H, class: 'hold' }); el(g, 'rect', { x: (from + k + .16) * W, y: Y2, width: W * .68, height: H, class: cls }); };
    r.runs.forEach(f => bar(f, 'false')); if (!r.masked) bar(r.last, 'true');
    btns.forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === s)); DATA[s].forEach((v, i) => { $(`#n${i + 1}`).textContent = v; });
    cap.textContent = `${s}초를 기다리면 ${r.fp ? `잘못된 알림이 ${r.fp}번 가고` : '잘못된 알림이 없고'}, 진짜 꺼졌을 때 ${r.masked ? '새 알림이 가지 않아요. 앞선 잘못된 알림에 묻혀요.' : '새 알림이 가요.'}`;
    if (!reduce) gsap.fromTo(g.children, { opacity: 0 }, { opacity: 1, duration: .3, stagger: .03, ease: 'power2.out' });
  };
  btns.forEach(b => { b.onclick = () => show(+b.dataset.t); }); show(20);
}

/* 3. 저장과 푸시: 한마디 화면의 시간표와 같은 방식으로 왼쪽부터 드러나요 */
if (!reduce) {
  const plans = $$('.plan'), bars = plans.map(p => $$('.lane', p)); gsap.set(bars.flat(), { clipPath: 'inset(0 100% 0 0)' });
  onEnter(plans[0], () => { const tl = gsap.timeline(); bars.forEach((b, n) => tl.to(b, { clipPath: 'inset(0 0% 0 0)', duration: 2.2, ease: 'none' }, n * 2.4)); }, .6);
}

let last = 0, pic, name, mail; const ease = gsap.parseEase('power2.inOut');
await start(({ time, y, idle }) => {
  if (pic) { if (idle) roam([pic, name, mail]); pic.fold = name.fold = ease(Math.min(1, Math.max(0, (y / innerHeight - .22) / .5))); }
  const dt = Math.min(.05, time - last); last = time; tickBeat(dt);
});
if (!reduce) {
  mail = bundleOf($('.mail')); name = bundleOf($('h1')); pic = bundleOf($('.open .pic')); name.art = mail.art = pic;
  mail.draw = mail.open = mail.color = 1; weave(name, .1);
  gsap.timeline().to(pic, { draw: 1, duration: .8, ease: 'power3.inOut' }).to(pic, { open: 1, duration: 1.5, ease: 'expo.out' }, .5).to(pic, { color: 1, duration: 1, ease: 'power2.inOut' }, 1.5);
}
