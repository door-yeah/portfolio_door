import { $, $$, gsap, reduce, onEnter } from './common.js';
/* 화면에 들어오면 한 번 움직이고 멈춰요. 단추로 다시 볼 수 있어요. 움직임을 줄이면 완성된 그림만 보여요 */
function once(fig, tl) {
  const b = $('.again', fig); b.hidden = false; b.onclick = () => tl.restart(); tl.time(0); fig.classList.add('on'); onEnter(fig, () => gsap.delayedCall(.4, () => tl.play()), .4); // 제목이 먼저 올라온 다음에
}
const grow = (tl, e, d, at, ease = 'none') => tl.fromTo(e, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: d, ease }, at);

/* 한마디: 두 요청이 동시에 출발해요 */
export function lanes(fig) {
  if (reduce) return;
  const [a, b, c, d] = $$('.bar', fig).map(l => [...l.children]), tl = gsap.timeline({ paused: true });
  grow(tl, [a[0], b[0]], .5, .2, 'power2.out'); grow(tl, [a[1], b[1]], .9, .7, 'power3.out'); grow(tl, a[2], .35, 1.65, 'power2.out');
  tl.fromTo(b[2], { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: .35, ease: 'expo.out' }, 1.65);
  grow(tl, [c[0], d[0]], .55, 2.4); grow(tl, c[1], .35, 2.95, 'power2.out'); grow(tl, d[1], .6, 2.95); grow(tl, d[2], .4, 3.55, 'power2.out');
  once(fig, tl);
}

/* 낙상 감지: 신호가 오다 끊기고, 20초를 세면 고친 화면만 바뀌어요 */
export function signal(fig, now) {
  if (reduce) return;
  const tl = gsap.timeline({ paused: true }), k = { v: 0 }, secs = $$('.sec', fig);
  const count = () => { secs.forEach(e => { e.textContent = `${Math.round(k.v)}초`; }); const off = k.v >= 20; now.textContent = off ? '오프라인' : '안전'; now.classList.toggle('off', off); };
  for (const s of $$('svg', fig)) {
    const dots = $$('circle', s), g = $('.gap', s), x1 = +g.getAttribute('x1'), x2 = +g.getAttribute('x2');
    tl.fromTo(dots, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .28, ease: 'power3.out', stagger: 1.3 / dots.length }, .2)
      .fromTo($('.lbl', s), { opacity: 0 }, { opacity: 1, duration: .25 }, 1.7).fromTo(g, { attr: { x2: x1 } }, { attr: { x2 }, duration: 1.6, ease: 'none' }, 1.7)
      .fromTo($('.off', s), { opacity: 0, x: -12 }, { opacity: 1, x: 0, duration: .4, ease: 'expo.out' }, 3.3);
  }
  tl.fromTo(k, { v: 0 }, { v: 20, duration: 1.6, ease: 'none', onUpdate: count }, 1.7); once(fig, tl); count();
}
