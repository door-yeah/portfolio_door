import { $, $$, gsap, reduce, onEnter, rise } from './common.js';
import { signal } from './strip.js';
const NS = 'http://www.w3.org/2000/svg';
const el = (p, tag, at = {}, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; p.append(e); return e; };
const narrow = innerWidth <= 760;

/* 1. 기기 신호: 맨 위 시간표 */
rise(); signal($('#beat'), $('#now'));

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
