import { $, gsap, reduce, rise } from './common.js';
/* 달력에 일기가 꽂히고, 다 차면 옆에서 사람이 넘어지고 알림이 떠요. 한 번만 움직여요 */
rise();
if (!reduce && gsap) {
  const v = $('.heat video'), toast = gsap.fromTo('.toast', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, ease: 'expo.out', paused: true });
  const still = () => { v.remove(); toast.play(); }; // 재생이 막히면 완성된 그림을 보여줘요
  v.addEventListener('ended', () => toast.play()); v.addEventListener('error', still);
  const fall = () => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); v.play().catch(still); } }, { threshold: .5 }).observe($('.heat'));
  const img = $('.sc img'); await Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 1500))]);
  window.__tl = gsap.timeline({ onComplete: fall })
    .fromTo('.c b', { y: -26, opacity: 0 }, { y: 0, opacity: 1, duration: .32, ease: 'power3.out', stagger: .07 }, .55)
    .fromTo('.s', { clipPath: 'inset(0 0 0 0%)' }, { clipPath: 'inset(0 0 0 100%)', duration: 1.54, ease: 'steps(22)' }, .65)
    .to('.n', { opacity: 0, duration: .3 }, 2.2);
}
