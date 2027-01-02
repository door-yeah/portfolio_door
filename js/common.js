export const { gsap } = window;
window.__ready = !!gsap;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const onEnter = (el, fn, threshold = .25) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { fn(); o.disconnect(); } }, { threshold }).observe(el);

/* 보일 때만 재생하고, 단추 하나로 묶음을 멈춰요 */
export function autoplay() {
  const groups = {}; for (const v of $$('video[data-auto]')) (groups[v.dataset.auto || v.id] ||= []).push(v);
  for (const [name, vs] of Object.entries(groups)) {
    const btn = $(`[data-for="${name}"]`), seen = new Set(); let stop = reduce;
    const label = () => { if (btn) btn.textContent = stop ? '영상 재생' : '영상 멈춤'; }; label();
    if (btn) btn.onclick = () => { stop = !stop; label(); vs.forEach(v => stop ? v.pause() : seen.has(v) && v.play().catch(() => {})); };
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (!e.isIntersecting) { seen.delete(v); v.pause(); } else { seen.add(v); if (!stop) v.play().catch(() => {}); } }));
    vs.forEach(v => io.observe(v));
  }
}

/* 큰 제목이 화면에 들어오면 한 줄씩 아래에서 한 번 올라와요. 글자는 그대로라 읽어 주는 기능도 똑같이 읽어요 */
export function rise() {
  if (reduce || !gsap) return;
  for (const h of $$('.rise')) {
    const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), texts = [], words = []; while (walk.nextNode()) texts.push(walk.currentNode);
    for (const t of texts) t.replaceWith(...t.data.split(/(\s+)/).filter(Boolean).map(w => {
      if (!w.trim()) return w;
      const o = document.createElement('span'), i = document.createElement('span'); o.className = 'ww'; i.textContent = w; o.append(i); words.push(i); return o;
    }));
    gsap.set(words, { yPercent: 125 }); h.classList.add('cut');
    onEnter(h, () => { const top = w => w.parentNode.offsetTop, tops = [...new Set(words.map(top))]; gsap.to(words, { yPercent: 0, duration: .8, ease: 'power3.out', delay: i => tops.indexOf(top(words[i])) * .09 }); }, .3);
  }
}
