/* Тест (Лиза 14.12): четыре мобильных варианта «Избранных работ». Стопка картинок — та же, что на сайте (mockup.js, works()) */
gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText);
CustomEase.create('float', '.25,1,.5,1');
CustomEase.create('osmo', '0.625, 0.05, 0, 1');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLOAT = { y: 20, rot: 3 };                                                           // как на сайте: слова описания всплывают
const STACK = { lift: 10, shrink: .05, depth: 3, dim1: .3, dimMore: .15, below: 20 };     // как на сайте, узкий экран
const unit = () => parseFloat(document.documentElement.style.getPropertyValue('--u')) || 1;

const WORKS = [
  { name: 'BRAX', years: '2024–2025', desc: 'Сайт и 3D для смартфона · <b>+34%</b> времени на странице', img: 'work-brax.webp' },
  { name: 'MOBY Robotics', years: '2025–2026', desc: 'Главная с 3D-спуском подводного аппарата · согласована на живом прототипе', img: 'work-moby.webp' },
  { name: 'HLCard', years: '2024–2025', desc: 'Айдентика, приложение и лендинг криптокарты · за <b>1 месяц</b>', img: 'work-hlcard.webp' },
  { name: 'DevInbox', years: '2024–2025', desc: 'Фирменный стиль и сайт SaaS для разработчиков · <b>+14%</b> к регистрациям', img: 'work-devinbox.webp' },
  { name: 'Ориона', years: '2025–2026', desc: 'Сайт сети салонов красоты · <b>+23%</b> к онлайн-записям', img: 'work-oriona.webp' },
  { name: 'Web3 projects', years: '', desc: '11 сайтов для криптопроектов · <b>9 подряд</b> для одного заказчика', img: '' },
];
const VARIANTS = {
  1: ['Одна строка', 'Видно только текущий проект. Когда приезжает следующая картинка, название сменяется «барабаном»: старое уходит вверх, новое выезжает снизу. Сколько всего работ, показывает счётчик 01 / 06.'],
  2: ['Барабан', 'Названия крутятся вместе с прокруткой: текущее крупно в центре, предыдущее и следующее мелко и бледно сверху и снизу. Видно, что было и что будет дальше. На соседнее можно нажать.'],
  3: ['Подпись на карточке', 'Название и описание — часть карточки: приезжают снизу вместе со своей картинкой, а следующая карточка их закрывает. Строка и картинка всегда вместе.'],
  4: ['Оглавление', 'Все проекты мелким списком сверху, по нему можно перейти к любому. Под списком крупно текущий проект. Видно весь состав, но акцент — на одной строке.'],
};
const v = Math.min(4, Math.max(1, parseInt(new URLSearchParams(location.search).get('v'), 10) || 1));
document.body.classList.add('v' + v);

const $ = (s, r = document) => r.querySelector(s);
const nameHTML = (w) => `<span class="nm"><span>${w.name}</span>${w.years ? `<span class="yr">${w.years}</span>` : ''}</span>`;
const pad = (k) => String(k + 1).padStart(2, '0');

/* шапка и конец страницы */
$('[data-title]').textContent = `Вариант ${v}. ${VARIANTS[v][0]}`;
$('[data-text]').textContent = VARIANTS[v][1];
document.querySelectorAll('.vhead__nav a').forEach((a, k) => a.classList.toggle('is-on', k + 1 === v));
$('[data-end]').textContent = `Это вариант ${v} из 4 — «${VARIANTS[v][0]}».`;
const nx = v % 4 + 1; $('[data-next]').href = `?v=${nx}`; $('[data-next]').textContent = `Вариант ${nx} →`;
$('.vend__top').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });

/* разметка варианта */
const sec = $('[data-works]'), stage = $('.works__stage'), box = $('[data-gallery]'), head = $('[data-head]'), descBox = $('[data-descs]');
box.innerHTML = WORKS.map((w) => `<figure class="shot"><div class="shot__img">${w.img ? `<img src="../assets/mockup/${w.img}" alt="${w.name}">` : ''}</div>${v === 3 ? `<div class="cap">${nameHTML(w)}<p class="desc">${w.desc}</p></div>` : ''}<i class="shot__dim"></i></figure>`).join('');
if (v !== 3) descBox.innerHTML = WORKS.map((w) => `<p class="desc">${w.desc}</p>`).join('');
if (v === 1) head.innerHTML = `<div class="one">${WORKS.map(nameHTML).join('')}</div>`;
if (v === 2) head.innerHTML = `<div class="wheel">${WORKS.map(nameHTML).join('')}</div>`;
if (v === 4) head.innerHTML = `<nav class="toc" aria-label="Работы">${WORKS.map((w, k) => `<a href="#"><i>${pad(k)}</i>${w.name}</a>`).join('')}</nav><div class="big">${WORKS.map(nameHTML).join('')}</div>`;

const n = WORKS.length;
const shots = [...box.querySelectorAll('.shot')], dims = shots.map((s) => $('.shot__dim', s));
const names = [...head.querySelectorAll('.nm')];
const descs = [...descBox.querySelectorAll('.desc')];
const links = [...head.querySelectorAll('.toc a')];
const digits = $('[data-digits]');
const clamp = gsap.utils.clamp(0, 1);

// путь картинки = прокрутка на одну работу: от низа экрана (+ запас) до места картинки; длина блока считается по нему
const travel = () => stage.clientHeight - (box.getBoundingClientRect().top - stage.getBoundingClientRect().top) + STACK.below * unit();
const fit = () => sec.style.setProperty('--run', (n - 1) * travel() + 'px');
const goTo = (k) => scrollTo({ top: sec.getBoundingClientRect().top + scrollY + k * travel(), behavior: reduce ? 'auto' : 'smooth' });

function init() {
  const descWords = descs.map((d) => SplitText.create(d, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false }).words);
  let active = -1;

  // 1 и 4: название сменяется барабаном — старое уходит, новое выезжает с той стороны, куда листают
  const roll = (i, prev) => {
    const dir = i > prev ? 1 : -1;
    names.forEach((el, k) => {
      const y = gsap.getProperty(el, 'yPercent');
      if (k === i) gsap.fromTo(el, { yPercent: Math.abs(y) < 100 ? y : dir * 100 }, { yPercent: 0, duration: reduce ? 0 : .8, ease: 'osmo', overwrite: true });
      else if (Math.abs(y) < 100) gsap.to(el, { yPercent: -dir * 100, duration: reduce ? 0 : .8, ease: 'osmo', overwrite: true });
    });
  };

  const setActive = (i) => {
    if (i === active) return;
    const prev = active; active = i;
    gsap.to(digits, { y: -i * 25 * unit(), duration: reduce ? 0 : .5, ease: 'power2.out', overwrite: true });
    if (v === 1 || v === 4) { if (prev < 0) names.forEach((el, k) => gsap.set(el, { yPercent: k === i ? 0 : 100 })); else roll(i, prev); }
    links.forEach((a, k) => a.classList.toggle('is-on', k === i));
    descs.forEach((d, k) => d.classList.toggle('is-on', k === i));
    if (descWords.length && !reduce && prev >= 0) gsap.fromTo(descWords[i], { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 1.2, ease: 'float', stagger: .025, delay: .12, overwrite: true });
  };

  const update = () => {
    const u = unit(), from = travel(), dist = (n - 1) * from;
    const f = clamp(-sec.getBoundingClientRect().top / dist) * (n - 1);
    // стопка — как на сайте: e[k] — насколько картинка k легла на место, d — сколько слоёв поверх неё
    const e = shots.map((s, k) => (k === 0 ? 1 : clamp(f - k + 1)));
    shots.forEach((s, k) => {
      const d = Math.min(e.slice(k + 1).reduce((a, b) => a + b, 0), STACK.depth + 1);
      s.style.zIndex = k;
      s.style.transform = `translateY(${(1 - e[k]) * from - Math.min(d, STACK.depth) * STACK.lift * u}px) scale(${1 - Math.min(d, STACK.depth) * STACK.shrink})`;
      s.style.opacity = d > STACK.depth ? STACK.depth + 1 - d : 1;
      dims[k].style.opacity = STACK.dim1 * Math.min(d, 1) + STACK.dimMore * Math.min(Math.max(d - 1, 0), 2);
    });
    // 2: барабан крутится вместе с прокруткой; соседние строки — 55% размера и 35% яркости
    if (v === 2) names.forEach((el, k) => {
      const dd = k - f, a = Math.abs(dd);
      el.style.transform = `translateY(${dd * 40 * u}px) scale(${1 - .45 * Math.min(a, 1)})`;
      el.style.opacity = a <= 1 ? 1 - .65 * a : Math.max(0, .35 * (2 - a) * 1.6 - .21);
    });
    setActive(Math.round(f));
  };

  links.forEach((a, k) => a.addEventListener('click', (ev) => { ev.preventDefault(); goTo(k); }));
  if (v === 2) names.forEach((el, k) => el.addEventListener('click', () => goTo(k)));
  fit();
  ScrollTrigger.addEventListener('refreshInit', fit);
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });
  update();
  document.documentElement.classList.add('is-ready');
}
Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))]).then(init);
