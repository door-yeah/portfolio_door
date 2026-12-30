import { $, $$, gsap, clamp, reduce, start, weave, roam, bundleOf, onEnter, size, isCalm } from './thread.js';
const video = $('#book'), rows = $$('.row'), heroEl = $('.hero'), ease = gsap.parseEase('power2.inOut');
const intro = { open: 0 }; let hero, name, mail;
/* 선이 풀리는 건 맨 위 그림과 이름뿐이에요. 아래 작업은 사진이 그대로 떠올라요 */
if (!reduce) rows.forEach(row => { row.classList.add('wait'); onEnter(row, () => row.classList.remove('wait'), .2); });
/* 하루에 한 곡: 앨범 그림이 천천히 다음 그림으로 바뀌어요 */
const box = $('[data-songs]'), songs = [$('img', box)]; let now = 0, turnAt = 0, turning = false;
if (!reduce) onEnter(box, async () => { for (const n of box.dataset.songs.split(' ')) {
  const i = Object.assign(new Image(), { src: `media/song-${n}.jpg`, alt: '' }); await i.decode().then(() => songs.push(i)).catch(() => {});
} }, 0);
function turn(time) {
  const r = box.getBoundingClientRect();
  if (isCalm() || turning || songs.length < 2 || r.bottom < 0 || r.top > size().H) { turnAt = time + 3; return; }
  if (time < turnAt) return;
  turning = true; now = (now + 1) % songs.length;
  const old = box.lastElementChild, img = songs[now];
  img.className = 'next'; box.append(img); img.getBoundingClientRect(); img.classList.add('in');
  gsap.delayedCall(1.7, () => { old.remove(); turning = false; });
}
const shift = gsap.utils.clamp(-4, 4);
await start(({ time, y, idle }) => {
  if (!mail) return; const { H } = size();
  hero.open = intro.open; hero.fold = name.fold = ease(clamp((clamp(y / (heroEl.offsetHeight - H)) - .12) / .8)); // 그림과 이름이 함께 선으로 접혀요
  if (idle) roam([hero, name, mail]);
  for (const row of rows) { const r = row.getBoundingClientRect(); if (r.bottom > 0 && r.top < H) row.style.setProperty('--y', shift(((r.top + r.height / 2) / H - .5) * -6).toFixed(2) + '%'); }
  turn(time);
});
hero = bundleOf(video); name = bundleOf($('h1'));
if (!reduce) {
  gsap.to(hero, { draw: 1, duration: .8, ease: 'power3.inOut' }); gsap.to(intro, { open: 1, duration: 1.7, ease: 'expo.out', delay: .6 });
  mail = bundleOf($('.mail')); mail.draw = mail.open = mail.color = 1; name.art = mail.art = hero;
  weave(name, .15);
}
