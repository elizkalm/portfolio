/* Перенос макета Figma. Движение — словарь концепции (concept.js), согласованный раньше:
   Lenis; всплывающие слова (подъём 20, наклон 3°, 1,6 с, шаг 0,03 с, кривая float); шторки картинок (кривая osmo);
   линии прорисовываются; цифры — барабаном (0,8 с, шаг 0,04 с справа налево); наведение «текст уезжает вверх»;
   закраска абзаца «Обо мне» по буквам. Новое: карточки опыта встают стопкой, нижняя притеняется (слой «dim» из Figma). */
gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText);
CustomEase.create('float', '.25,1,.5,1');
CustomEase.create('osmo', '0.625, 0.05, 0, 1');

// При открытии исходников двойным кликом папок опубликованного сайта нет.
if (location.protocol === 'file:' && !location.pathname.endsWith('/index.html')) {
  document.querySelectorAll('a[href^="case-"][href$="/"]').forEach(a => a.href = a.getAttribute('href').slice(0, -1) + '.html');
  document.querySelectorAll('a[href^="./"]').forEach(a => a.href = a.getAttribute('href').replace('./', 'mockup.html'));
}

const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLOAT = { y: 20, rot: 3, dur: 1.6, step: .03 };
const STACK = { lift: 22, shrink: .05, depth: 3, dim1: .3, dimMore: .15, below: 20 };   // стопка картинок в «Работах»

/* единица кадра: по ширине 1440, но не больше, чем позволяет высота окна (первый экран — 798, минимум 600 px).
   Уже 1100 — своя раскладка (mockup.css, «Узкие экраны»): телефон ≈ 1 px при ширине 390 (0,9…1,15), планшет — 1,25.
   Та же формула стоит в mockup.html — до первой отрисовки */
const compact = matchMedia('(max-width: 1099.98px)'), phone = matchMedia('(max-width: 767.98px)');
const unit = () => compact.matches ? (phone.matches ? Math.min(Math.max(root.clientWidth / 390, .9), 1.15) : 1.25) : Math.min(root.clientWidth / 1440, Math.max(innerHeight, 600) / 798);
const setU = () => root.style.setProperty('--u', unit() + 'px');
setU();
addEventListener('resize', setU);

/* ===== Наведение: текст уезжает вверх, снизу въезжает копия ===== */
document.querySelectorAll('[data-roll]').forEach((el) => {
  const t = el.textContent.trim();
  el.innerHTML = `<span class="roll"><span class="roll__in">${t}</span><span class="roll__copy" data-text="${t}" aria-hidden="true"></span></span>`;
});

/* ===== Меню при прокрутке (Лиза 09.12): копия меню первого экрана, прибита к верху окна.
   Пока листаешь вниз — спрятана, чуть листнёшь вверх — выезжает. Текущий раздел отмечен; состояние ведёт floatNav() ===== */
const navFloat = document.querySelector('.nav').cloneNode(true);
navFloat.classList.add('nav--float');
navFloat.removeAttribute('data-intro');
navFloat.setAttribute('aria-label', 'Разделы — меню при прокрутке');
document.body.append(navFloat);

/* ===== Плавная прокрутка ===== */
let lenis = null;
if (!reduce && window.Lenis) {
  // На компьютере колесо и тачпад ведёт браузер. Lenis не перезаписывает
  // позицию на каждом кадре, но по-прежнему анимирует переходы по ссылкам.
  lenis = new Lenis({ duration: 1.2, smoothWheel: compact.matches, wheelMultiplier: .9 });
  compact.addEventListener('change', () => { lenis.options.smoothWheel = compact.matches; });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const goTo = (y) => lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const el = document.querySelector(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  goTo(el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
}));

/* показываем, когда меню первого экрана ушло за верх окна и страницу листают вверх; прячем при прокрутке вниз
   и в самом конце, где у подвала своё меню. Над «Работами» плашка тёмная */
function floatNav() {
  const links = [...navFloat.querySelectorAll('a')];
  const secs = links.map((a) => { const h = a.getAttribute('href'); return h.startsWith('#') ? document.querySelector(h) : null; });   // со страницы кейса ссылки ведут на главную (./#works)
  const heroNav = document.querySelector('.nav:not(.nav--float)'), darks = [...document.querySelectorAll('.works, [data-dark]')], foot = document.querySelector('.foot-wrap');   // тёмные блоки: «Работы», на странице кейса — [data-dark]
  // показ — только после явной прокрутки вверх (40 ед. подряд), прятанье — после 12 ед. вниз. Раньше хватало любого сдвига вверх:
  // мышь или система, дающие при прокрутке вниз мелкие откаты назад, заставляли меню мигать (Лиза 14.12)
  // При плавном переходе Lenis хранит цель отдельно от промежуточных кадров.
  // Для нативной прокрутки (жесты, клавиши) берём фактическую позицию.
  const menuY = () => lenis?.isScrolling === 'smooth' ? lenis.targetScroll : scrollY;
  // Короткий откат страницы во время одного жеста не меняет направление меню.
  let wheelDir = 0, wheelUntil = 0;
  addEventListener('wheel', (e) => {
    if (compact.matches || !e.deltaY || e.ctrlKey) return;
    wheelDir = Math.sign(e.deltaY);
    wheelUntil = performance.now() + 180;
  }, { passive: true });
  for (const type of ['pointerdown', 'keydown']) {
    addEventListener(type, () => { wheelUntil = 0; });
  }
  const cover = document.querySelector('.ch');
  const phone = matchMedia('(max-width:767.98px)');
  let shown = false, want = false, run = 0, lastY = menuY();
  // и ещё защита: после показа или прятанья меню 0,4 с не меняет состояние — мигать «туда-сюда» не может ни при каком вводе (Лиза 14.12, второй раз)
  let wantShow = false, lockUntil = 0, timer = 0;
  const apply = () => {
    timer = 0;
    if (wantShow === shown) return;
    const now = performance.now();
    if (now < lockUntil) { timer = setTimeout(apply, lockUntil - now); return; }
    shown = wantShow; lockUntil = now + 400;
    navFloat.classList.toggle('is-shown', shown);
  };
  const updateNav = () => {
    const u = unit(), sy = menuY(), dy = sy - lastY;
    lastY = sy;
    if (dy && !(dy * wheelDir < 0 && Math.abs(dy) < 40 * u && performance.now() < wheelUntil)) {
      if (Math.sign(dy) !== Math.sign(run)) run = 0;
      run += dy;
    }
    if (run < -40 * u) want = true; else if (run > 12 * u) want = false;
    const y = parseFloat(getComputedStyle(navFloat).top) + navFloat.offsetHeight / 2;   // середина плашки (на узком экране она выше)
    // На обложке и в статье работает одна панель.
    const inCover = cover && cover.getBoundingClientRect().bottom > 0;
    navFloat.classList.toggle('on-cover', !!inCover);
    if (inCover) {
      clearTimeout(timer);
      timer = 0;
      lockUntil = 0;
      shown = wantShow = false;
      navFloat.classList.remove('is-shown');
      navFloat.classList.toggle('at-top', !phone.matches && scrollY <= 12 * u);
      return;
    }
    navFloat.classList.remove('at-top');
    const pastMenu = cover || (phone.matches && heroNav.closest('.hero') ? scrollY > 60 * u : heroNav.getBoundingClientRect().bottom < 0);
    const show = pastMenu && foot.getBoundingClientRect().top > innerHeight - foot.offsetHeight + 100 * u && want;   // меню подвала ещё не видно
    wantShow = show; if (!timer) apply();
    // тёмный — только если тёмный блок под самим меню: на странице кейса тёмная плитка мозаики узкая и стоит слева
    const nb = navFloat.getBoundingClientRect(), x = nb.left + nb.width / 2;
    navFloat.classList.toggle('is-dark', darks.some((d) => { const w = d.getBoundingClientRect(); return w.top <= y && w.bottom >= y && w.left <= x && w.right >= x; }));
    let cur = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= innerHeight * .4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-current', i === cur));
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: updateNav, onRefresh: updateNav });
  updateNav();
}

/* Пока открыт кейс, главная и её изображения остаются в памяти.
   Слой показываем только после декодирования обложки, а убираем за обратной анимацией. */
const homeURL = new URL('./', location.href);
const homeTitle = document.title;
let currentCase = null;
const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

function positionWork(link) {
  const section = link.closest('[data-works]');
  const index = [...section.querySelectorAll('.shot__img')].indexOf(link);
  const y = section.getBoundingClientRect().top + scrollY + index * window.__worksTravel();
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else scrollTo(0, y);
  ScrollTrigger.update();
}

async function openCase(url, link, mode = 'open') {
  if (!link || location.protocol === 'file:' || !history.pushState) {
    location.assign(url);
    return;
  }
  const prev = currentCase;
  if (prev && (prev.busy || mode !== 'next')) return;
  const layer = document.createElement('iframe');
  layer.className = 'case-layer';
  layer.title = link.querySelector('img').alt;
  layer.tabIndex = -1;
  const state = currentCase = { layer, link, busy: true };
  const ready = new Promise(resolve => layer.addEventListener('cover-ready', resolve, { once: true }));
  const timer = setTimeout(() => {
    if (state === currentCase && state.busy) location.assign(url);
  }, 10000);
  // Сохраняем ширину главной. У кейса будет собственная полоса прокрутки.
  if (!prev) root.style.paddingRight = (innerWidth - root.clientWidth) + 'px';
  const source = new URL(url, location.href);
  source.searchParams.set('v', '16');
  layer.src = source.href;
  document.body.append(layer);
  lenis?.stop();
  const grow = mode === 'open' && !reduce
    ? new Promise(done => animateCover(link, false, done)) : Promise.resolve();
  await Promise.all([ready, grow]);
  clearTimeout(timer);
  if (state !== currentCase) return;
  // Не меняем адреса картинок и ссылок главной при pushState.
  if (!document.querySelector('base')) {
    const base = document.createElement('base');
    base.href = homeURL.href;
    document.head.prepend(base);
  }
  if (mode === 'open') {
    history.scrollRestoration = 'manual';
    history.replaceState(history.state, '', homeURL.href + '#works');
    history.pushState({ work: url }, '', url);
  } else if (mode === 'next') history.replaceState({ work: url }, '', url);
  document.title = layer.contentDocument.title;
  layer.style.opacity = '1';
  await nextPaint();
  if (state !== currentCase) return;
  prev?.layer.remove();
  positionWork(link);
  document.querySelector('.case-open')?.remove();
  layer.contentWindow.dispatchEvent(new Event('cover-show'));
  layer.focus({ preventScroll: true });
  state.busy = false;
  if (state.closeRequested) returnFromLayer();
}

function revealResume() {
  if (reduce) return;
  const cta = document.querySelector('.cta');
  gsap.set(cta, { transition: 'none' });
  gsap.fromTo(cta, { yPercent: 102 }, {
    yPercent: 0, duration: 1, ease: 'osmo', overwrite: 'auto', clearProps: 'transform,transition'
  });
}

function returnFromLayer() {
  const state = currentCase;
  if (!state || state.closing) return;
  if (state.busy) { state.closeRequested = true; return; }
  state.closing = true;
  state.busy = true;
  positionWork(state.link);
  const finish = () => {
    revealResume();
    state.layer.remove();
    root.style.paddingRight = '';
    document.title = homeTitle;
    currentCase = null;
    lenis?.start();
    state.link.focus({ preventScroll: true });
    history.scrollRestoration = 'auto';
  };
  if (reduce) { nextPaint().then(() => { positionWork(state.link); finish(); }); return; }
  const shrink = async () => {
    await state.link.querySelector('img').decode().catch(() => {});
    if (state !== currentCase) return;
    positionWork(state.link);
    await nextPaint();
    animateCover(state.link, true, finish, () => state.layer.style.visibility = 'hidden');
  };
  state.layer.addEventListener('cover-exit', shrink, { once: true });
  state.layer.contentWindow.dispatchEvent(new Event('cover-hide'));
}

addEventListener('popstate', e => {
  if (currentCase && !e.state?.work) returnFromLayer();
  else if (!currentCase && e.state?.work) {
    const link = [...document.querySelectorAll('a.shot__img')].find(a => a.href === e.state.work);
    if (link) openCase(link.href, link, 'forward');
  }
});
addEventListener('case-link', e => {
  if (currentCase?.busy) return;
  const link = [...document.querySelectorAll('a.shot__img')].find(a => a.href === e.detail);
  if (link) openCase(link.href, link, 'next');
});

// Одна геометрия кадра в обе стороны.
const coverFocus = img => parseFloat(getComputedStyle(img).getPropertyValue('--cover-y') || '50') / 100;
async function animateCover(from, reverse, done, onPaint) {
  const img = from.querySelector('img'), a0 = from.getBoundingClientRect(), u = unit();
  const W = document.body.clientWidth, H = innerHeight, ratio = img.naturalWidth / img.naturalHeight || 1400 / 1131;
  const ov = document.createElement('div');
  ov.className = 'case-open';
  ov.style.width = W + 'px';
  ov.innerHTML = '<div class="case-open__box"><img alt=""></div>';
  const box = ov.firstChild, pic = box.firstChild;
  pic.src = img.currentSrc || img.src;
  const focus = coverFocus(img);
  const cover = (r) => { let w = r.w, h = w / ratio; if (h < r.h) { h = r.h; w = h * ratio; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) * (r === B ? focus : .5), w, h }; };
  const L = (a, b, p) => a + (b - a) * p, LR = (a, b, p) => ({ x: L(a.x, b.x, p), y: L(a.y, b.y, p), w: L(a.w, b.w, p), h: L(a.h, b.h, p) });
  const A = { x: a0.left, y: a0.top, w: a0.width, h: a0.height }, B = { x: 0, y: 0, w: W, h: H }, BW = cover(B).w;
  box.style.width = BW + 'px'; box.style.height = BW / ratio + 'px';
  const paint = (p) => {
    const c = LR(A, B, p), i = LR(cover(A), cover(B), p);
    ov.style.clipPath = `inset(${c.y}px ${W - c.x - c.w}px ${H - c.y - c.h}px ${c.x}px round ${L(30 * u, 0, p)}px 0px 0px 0px)`;
    box.style.transform = `translate(${i.x}px, ${i.y}px) scale(${i.w / BW})`;
  };
  paint(reverse ? 1 : 0);
  if (reverse) ov.style.pointerEvents = 'auto';
  if (lenis) lenis.stop();
  await pic.decode().catch(() => {});
  document.body.append(ov);
  await nextPaint();
  onPaint?.();
  const st = { p: reverse ? 1 : 0 }, ease = gsap.parseEase('osmo');
  gsap.to(st, { p: reverse ? 0 : 1, duration: .9, ease: reverse ? (t) => 1 - ease(1 - t) : ease,
    onUpdate: () => paint(st.p), onComplete: () => {
      if (reverse) { ov.remove(); lenis?.start(); }
      done();
    } });
}
// «Назад» из кейса: браузер может вернуть главную из памяти как была — с картинкой во весь экран. Убираем её
addEventListener('pageshow', (e) => { if (!e.persisted) return; document.querySelectorAll('.case-open').forEach((n) => n.remove()); if (lenis) lenis.start(); });

/* ===== Всплывающие слова ===== */
/* после появления разбивку НЕ снимаем: иначе текст перескакивает — слово через дефис (deep-tech) в разбивке неразрывно,
   а в обычном тексте рвётся на дефисе (Лиза 07.12: «подпись встала одним образом, а через секунду другим»). Маску только открываем. */
const unmask = (split) => split.masks.forEach((m) => { m.style.overflow = "visible"; });
function floatWords(el, trigger = true) {
  const split = SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false });
  return gsap.from(split.words, { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: FLOAT.step,
    onComplete: () => unmask(split),
    scrollTrigger: trigger ? { trigger: el, start: 'top 88%', once: true } : undefined });
}

/* ===== Интро первого экрана ===== */
function intro() {
  root.classList.add('is-ready');
  if (reduce) return;
  // при прокрутке композиция первого экрана чуть уезжает вверх
  gsap.to('[data-hero-stage]', { y: () => -50 * unit(), ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });
  if (returnCover) return;
  // первый кадр с открытым первым экраном браузер рисует долго — 0,1–0,15 с (картинки и тексты впервые уходят в видеокарту).
  // Если часы интро уже идут, начало движения проглатывается рывком. Поэтому начальные положения ставим сразу,
  // а запускаем интро через кадр после этого тяжёлого кадра (замер 09.12)
  const tl = gsap.timeline({ paused: true });
  // на 1,3 с — сигнал объёмной бабочке (mockup-butterfly.js) проявиться: в этот момент выпрыгивает картинка-бабочка
  tl.call(() => { window.__heroBf = true; dispatchEvent(new Event('hero-bf')); }, null, 1.3);
  // время конца интро — для mockup-butterfly.js: запуск бабочки (кадр 0,1 с) ждёт, пока интро не перестанет двигаться.
  // До старта конец неизвестен (Infinity), ставим его в момент запуска
  window.__intro = { end: Infinity };
  requestAnimationFrame(() => requestAnimationFrame(() => { tl.play(); window.__intro = { start: performance.now(), end: performance.now() + tl.duration() * 1000 }; }));
  tl.eventCallback('onComplete', () => dispatchEvent(new Event('intro-done')));   // по нему грузятся картинки проектов (ниже)
  // логотип: три плашки стоят одна на другой и разъезжаются на свои 6.8 — появляются полоски
  tl.from('.logo__copy', { x: (i) => -i * 6.8 * unit(), duration: .9, ease: 'osmo', stagger: .06 }, .2);
  // и проявляется: до интро лого спрятано, как весь первый экран (data-intro) — раньше оно стояло одно ~2 с до остального
  // и появлялось «как здрасьте» (Лиза 11.12)
  tl.from('.logo', { autoAlpha: 0, duration: .5, ease: 'power2.out' }, .2);
  // фото: шторка снизу вверх, картинка чуть отъезжает
  tl.from('[data-curtain]', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'osmo' }, .1)
    .from('[data-curtain] img', { scale: 1.12, duration: 1.6, ease: 'osmo' }, .1);
  // крупные слова — по словам, из-под маски
  document.querySelectorAll('[data-word]').forEach((w, i) => {
    const split = SplitText.create(w, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false });
    tl.from(split.words, { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .06, onComplete: () => unmask(split) }, .45 + i * .08);
  });
  tl.from('.nav a', { y: -12, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .05 }, .7);
  document.querySelectorAll('.hero [data-float]').forEach((el, i) => tl.add(floatWords(el, false), 1.0 + i * .1));
  tl.from('[data-hero-btn]', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .08 }, 1.15);
  tl.from('.hero [data-pop]', { scale: 0, rotation: -25, duration: 1, ease: 'back.out(2.2)' }, 1.3);
  // у кнопки в стилях плавный transform для нажатия: на старте он утягивал её вниз на глазах (видна → уезжает → выезжает),
  // а при выезде отставал от анимации. На время интро переход выключаем; после — убираем след, иначе не сработает нажатие (scale)
  gsap.set('.cta', { transition: 'none' });
  tl.from('.cta', { yPercent: 100, duration: 1, ease: 'osmo', clearProps: 'transform,transition' }, 1.1);

}

/* ===== Работы: сцена закреплена; картинки лежат стопкой (Лиза 09.12, вариант «Стопка» без эха): следующая выезжает снизу
   и ложится сверху, накрытые уходят назад — на 22 вверх и на 5 % меньше за каждый слой поверх и темнеют, глубже трёх слоёв гаснут;
   активное название белое, описание раскрывается и всплывает по словам, номер — барабан.
   Картинка едет ровно вместе со страницей, как карточки «Опыта» (Лиза 09.12): прокрутка на одну работу = путь картинки
   из-за низа экрана в рамку. Было 440 на работу с рывком на старте — картинка неслась в 1,7–3,4 раза быстрее страницы ===== */
function works() {
  const sec = document.querySelector('[data-works]');
  const items = [...sec.querySelectorAll('.work')];
  const shots = [...sec.querySelectorAll('.shot')];
  const stage = sec.querySelector('.works__stage');
  const dims = shots.map((s) => s.querySelector('.shot__dim'));
  const clamp = gsap.utils.clamp(0, 1);
  // путь картинки = прокрутка на одну работу, px: от низа экрана (+ запас) до рамки; длину сцены задаём по нему
  // на компьютере рамка по центру экрана; на узком — где стоит (внизу или справа), берём замером — рамка сама не двигается, двигаются картинки.
  // Сама функция — в mockup.html сразу после «Работ»: длину сцены она ставит ещё до шрифтов (запас под экраном там — те же STACK.below = 20)
  const travel = () => window.__worksTravel();
  const fit = () => sec.style.setProperty('--works-run', (n - 1) * travel() + 'px');
  ScrollTrigger.addEventListener('refreshInit', fit);
  const digits = sec.querySelector('[data-digits]');
  const count = sec.querySelector('[data-count]');
  const descWords = items.map((it) => SplitText.create(it.querySelector('.work__desc'), { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false }).words);
  const n = items.length;
  let active = 0;
  // телефон и планшет стоя — вариант 4 (Лиза 14.12): оглавление, крупное название сменяется «барабаном», своё описание под ним
  const v4 = matchMedia('(max-width: 767.98px), (max-width: 1099.98px) and (orientation: portrait)');
  const toc = [...sec.querySelectorAll('.works__toc a')];
  const big = [...sec.querySelectorAll('.wnm')];
  const cDescs = [...sec.querySelectorAll('.wds')];
  const cWords = cDescs.map((d) => SplitText.create(d, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false }).words);
  // названия — одна лента-барабан, как номер: позиция pos плавно едет к активной работе, каждое название стоит на (k − pos)·100 %.
  // Соседние названия всегда встык, наложиться не могут — ни при быстрой прокрутке, ни при прыжке из меню (Лиза 14.12:
  // раньше каждое название ехало своей анимацией, и прерванные догоняли друг друга внахлёст). Прыжок через несколько — пролистывает ленту
  const strip = { pos: 0 };
  const lay = () => big.forEach((el, k) => gsap.set(el, { yPercent: Math.max(-100, Math.min(100, (k - strip.pos) * 100)) }));
  lay();
  const roll = (i) => gsap.to(strip, { pos: i, duration: reduce ? 0 : .8, ease: 'osmo', overwrite: true, onUpdate: lay });

  const setActive = (i) => {
    if (i === active) return;
    active = i;
    toc.forEach((a, k) => a.classList.toggle('is-on', k === i));
    cDescs.forEach((d, k) => d.classList.toggle('is-on', k === i));
    roll(i);
    items.forEach((it, k) => it.classList.toggle('is-active', k === i));
    count.setAttribute('aria-label', `Работа ${i + 1} из ${n}`);
    gsap.to(digits, { y: -i * 25 * unit(), duration: reduce ? 0 : .5, ease: 'power2.out', overwrite: true });
    if (!reduce) gsap.fromTo(v4.matches ? cWords[i] : descWords[i], { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0 }, { y: 0, rotate: 0, autoAlpha: 1, duration: 1.2, ease: 'float', stagger: .025, delay: .12, overwrite: true });
  };

  const update = () => {
    const u = unit(), from = travel(), dist = (n - 1) * from, lift = compact.matches ? 10 : STACK.lift;   // на узком экране список над картинкой — стопка поднимается ниже
    const f = Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / dist)) * (n - 1);
    // e[k] — насколько картинка k уже легла на место (0 — за низом экрана, 1 — в рамке); d — сколько слоёв лежит поверх неё
    const e = shots.map((s, k) => (k === 0 ? 1 : clamp(f - k + 1)));   // ровно, без разгона и торможения
    shots.forEach((s, k) => {
      const d = Math.min(e.slice(k + 1).reduce((a, b) => a + b, 0), STACK.depth + 1);
      s.style.zIndex = k;
      const hidden = d >= STACK.depth + 1 || e[k] === 0;
      if (s.inert !== hidden) s.inert = hidden;
      s.style.transform = `translateY(${(1 - e[k]) * from - Math.min(d, STACK.depth) * lift * u}px) scale(${1 - Math.min(d, STACK.depth) * STACK.shrink})`;
      s.style.opacity = d > STACK.depth ? STACK.depth + 1 - d : 1;
      dims[k].style.opacity = STACK.dim1 * Math.min(d, 1) + STACK.dimMore * Math.min(Math.max(d - 1, 0), 2);
    });
    setActive(Math.round(f));
  };

  // Пока у hlcard готова только широкая версия, на узкой обложка остаётся закрытой.
  shots.forEach((shot, i) => {
    const link = shot.querySelector('[data-desktop-case]');
    if (!link) return;
    const href = link.getAttribute('href'), route = items[i].dataset.case;
    const sync = () => {
      link.classList.toggle('shot__img--locked', compact.matches);
      link.querySelector('.shot__lock').style.display = compact.matches ? 'flex' : 'none';
      if (compact.matches) {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
        delete items[i].dataset.case;
      } else {
        link.setAttribute('href', href);
        link.removeAttribute('aria-disabled');
        items[i].dataset.case = route;
      }
    };
    sync();
    compact.addEventListener('change', sync);
  });
  const caseOf = (i) => shots[i].querySelector('a.shot__img[href]')?.href;
  items.forEach((it, i) => it.addEventListener('click', () => { if (i === active && !caseOf(i)) return; if (i === active) openCase(caseOf(i), shots[i].querySelector('.shot__img')); else goTo(sec.getBoundingClientRect().top + scrollY + i * travel()); }));
  shots.forEach((shot, i) => {
    const link = shot.querySelector('a.shot__img');
    if (!link) return;
    link.addEventListener('click', (event) => {
      if (!link.hasAttribute('href') || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!document.querySelector('.case-open')) openCase(caseOf(i), link);
    });
  });
  toc.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(sec.getBoundingClientRect().top + scrollY + i * travel()); }));
  fit();
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });
  addEventListener('resize', () => gsap.set(digits, { y: -active * 25 * unit() }));
  update();
}

/* ===== Цифры крутятся барабаном; ширина каждого столбика — ширина нужной цифры, чтобы ничего не прыгало ===== */
function odometers() {
  document.querySelectorAll('[data-odo]').forEach((el) => {
    const val = el.textContent.trim();
    // высота окошка — строка цифры в px: единицу lh (1lh) старые Safari (iOS до 16.4) не знают, и столбик цифр стоял бы во всю высоту
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 0;
    el.setAttribute('aria-label', val);
    if (reduce) return;
    const wrap = document.createElement('span'); wrap.className = 'odo'; wrap.setAttribute('aria-hidden', 'true');
    const cols = [];
    for (const ch of val) {
      if (/\d/.test(ch)) {
        const col = document.createElement('span'); col.className = 'odo__col';
        const inner = document.createElement('span');
        for (let k = 0; k <= 9; k++) { const i = document.createElement('i'); i.textContent = k; if (lh) i.style.height = lh + 'px'; inner.appendChild(i); }
        if (lh) col.style.height = lh + 'px';
        col.appendChild(inner); wrap.appendChild(col); cols.push({ col, inner, d: +ch });
      } else {
        const s = document.createElement('span'); s.textContent = ch === ' ' ? ' ' : ch; wrap.appendChild(s);
      }
    }
    el.textContent = ''; el.appendChild(wrap);
    cols.forEach((c) => {
      const m = document.createElement('span'); m.textContent = c.d; m.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
      el.appendChild(m); c.col.style.width = m.getBoundingClientRect().width + 'px'; m.remove();
    });
    gsap.to(cols.map((c) => c.inner).reverse(), {
      yPercent: (i) => -cols[cols.length - 1 - i].d * 10, duration: .8, ease: 'power1.out', stagger: .04,
      onComplete: () => { el.textContent = val; },   // после прокрутки — обычный текст: при смене размера окна ничего не съедет
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });
}

/* ===== Обо мне: абзац закрашивается при прокрутке — из бледного (12 %) в цвет текста, строка за строкой, с мягким краем.
   Не разбиваем на буквы: разбивка убивает кернинг, и абзац переезжал с 3 строк на 4. Заливка идёт по самому тексту (CSS .paint). ===== */
// Лиза 09.12: по прокрутке выходило либо медленно и поздно ('top 78%' → 'bottom 42%'), либо рано и быстро ('top 92%' → 'bottom 76%').
// Теперь заливка идёт сама своим темпом: начинается, когда абзац показался (верх на 80 % окна), и длится 2,4 с.
const PAINT = { start: 'top 80%', dur: 2.4, ease: 'sine.inOut' };
function paint() {
  const p = document.querySelector('[data-paint]'); if (!p || reduce) return;
  const span = document.createElement('span'); span.className = 'paint';
  span.append(...p.childNodes); p.append(span);
  gsap.fromTo(span, { '--p': 0 }, { '--p': 1, duration: PAINT.dur, ease: PAINT.ease, scrollTrigger: { trigger: p, start: PAINT.start, once: true } });
}

/* ===== Появление при прокрутке: заголовки и подписи всплывают, бабочка выпрыгивает, кнопка всплывает ===== */
function reveals() {
  if (reduce) return;
  // подвал прибит к окну — его элементы не годятся в триггеры; их выводит contacts() по обёртке .foot-wrap
  document.querySelectorAll('[data-float]').forEach((el) => { if (!el.closest('.hero, .foot')) floatWords(el); });
  document.querySelectorAll('section:not(.hero) [data-pop]').forEach((el) => gsap.from(el, { scale: 0, rotation: -25, duration: 1, ease: 'back.out(2.2)', scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
  document.querySelectorAll('[data-rise]').forEach((el) => !el.closest('.foot') && gsap.from(el, { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
}

/* ===== Опыт: карточка въезжает — линия прорисовывается, шапка и текст всплывают, плашки по очереди;
   следующая карточка наезжает — предыдущая притеняется ===== */
function experience() {
  const cards = [...document.querySelectorAll('.card')];
  const dims = cards.map((c) => c.querySelector('.card__dim'));
  if (!reduce) cards.forEach((c) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: c, start: 'top 85%', once: true } });
    tl.from(c.querySelector('.card__line'), { scaleX: 0, duration: 1.1, ease: 'osmo' }, 0)
      .from(c.querySelectorAll('.card__name, .card__role, .card__years'), { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .05 }, .05)
      .add(floatWords(c.querySelector('.card__about'), false), .2)
      .from(c.querySelectorAll('.card__chips li'), { y: 16, autoAlpha: 0, duration: 1.1, ease: 'float', stagger: .04 }, .25)
      .from(c.querySelectorAll('.card__cap'), { y: FLOAT.y, autoAlpha: 0, duration: 1.2, ease: 'float', stagger: .06 }, .35);
  });
  // узкий экран (Лиза 14.12: стопку вернуть): карточки разной высоты и часто выше экрана. Все делаем одной высоты (по самой высокой).
  // Влезают со шапками (планшет) — встают как на компьютере: сверху 20, шапки по 64, нижние отступы растут к первой, чтобы стопка уходила целиком.
  // Не влезают (телефон) — прилипают низом к низу окна (12 над ним): карточку видно целиком, следующая наезжает на неё полностью
  const stack = () => {
    if (!compact.matches) { cards.forEach((c) => { c.style.top = c.style.minHeight = c.style.marginBottom = ''; }); return; }
    cards.forEach((c) => { c.style.minHeight = ''; });
    const u = unit(), H = Math.max(...cards.map((c) => c.offsetHeight)), vh = document.querySelector('.works__stage').clientHeight;   // высота окна без панелей браузера (100svh)
    const top0 = 20 * u, peek = 64 * u, gap = 12 * u, fits = top0 + (cards.length - 1) * peek + H + gap <= vh;
    cards.forEach((c, i) => { c.style.minHeight = H + 'px'; c.style.top = (fits ? top0 + i * peek : vh - H - gap) + 'px'; c.style.marginBottom = gap + (fits ? (cards.length - 1 - i) * peek : 0) + 'px'; });
  };
  stack();
  ScrollTrigger.addEventListener('refreshInit', stack);
  const update = () => {
    const u = unit(), narrow = compact.matches;
    // c[k] — насколько карточка k уже наехала на своё место (0…1); глубина карточки — сумма наехавших поверх неё.
    // Место и путь: на компьютере — 40 + k·96 и высота 448; на узком — верх, поставленный stack(), и высота карточки
    const c = cards.map((card, k) => k === 0 ? 0 : Math.min(1, Math.max(0, 1 - (card.getBoundingClientRect().top - (narrow ? parseFloat(card.style.top) : (40 + k * 96) * u)) / (narrow ? card.offsetHeight : 448 * u))));
    for (let i = 0; i < cards.length - 1; i++) {
      const depth = c.slice(i + 1).reduce((s, v) => s + v, 0);
      // одна сверху — 45 % (как в Figma у E2), две — 57 %, три — 67 % (глубже — текст уже не читается)
      dims[i].style.opacity = .45 * Math.min(depth, 1) + .12 * Math.min(Math.max(depth - 1, 0), 1) + .1 * Math.min(Math.max(depth - 2, 0), 1);
    }
  };
  ScrollTrigger.create({ trigger: '[data-exp]', start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });
}

/* ===== Навыки: «Падают сверху» (Лиза 09.12, вариант 1 со страницы вариантов). Простая физика: тяжесть 3400·u px/с²,
   плашка падает на своё место из-за верха блока, отскакивает (теряет 2/3 скорости), наклон в полёте гасится пружиной.
   Порядок — сверху вниз; три сильные плашки падают последними, по очереди.
   Отклик на касание (Лиза 11.12): курсор задел приземлившуюся плашку — она подпрыгивает на 10 ед. и качается на месте
   той же физикой (отскок, пружина наклона). Качается в сторону, откуда пришёл курсор: зашёл слева — по часовой ===== */
const FALL = { g: 3400, rest: .34, spring: 170, damp: 14, gap: .045, strongAt: 1.25, strongStep: .22 };
const HOP = { h: 10, sway: 110 };  // высота подскока, ед.; толчок наклона, °/с (≈4° размаха)
function skills() {
  if (reduce) return;
  const sec = document.querySelector('[data-skills]');
  const y = (c) => parseFloat(c.style.getPropertyValue('--y'));
  const all = [...sec.querySelectorAll('[data-chips] .chip')];
  // порядок падения: сначала обычные плашки сверху вниз, главные — последними. На компьютере «сверху вниз» — по координате из макета, на узком экране — как плашки встали в группы
  const order = (key) => [...all.filter((c) => !c.hasAttribute('data-strong')).sort(key), ...all.filter((c) => c.hasAttribute('data-strong')).sort(key)];
  let chips = order((a, b) => y(a) - y(b));
  const caps = [...sec.querySelectorAll('.skills__cap')];
  const n = chips.length, rnd = gsap.utils.random;
  const cards = document.querySelectorAll('.card'), cover = cards[cards.length - 1];   // до падения плашки скрыты стилями (.skills .chip)
  let played = false, st = null, running = false, last = 0, t = 0;
  const step = (now) => {
    const u = unit(), G = FALL.g * u;
    // время кадра rAF бывает раньше момента запуска (run из обработчика касания) — отрицательный шаг гасил подскок
    const dt = Math.max(0, Math.min(.033, (now - last) / 1000)); last = now; t += dt;
    let alive = false;
    chips.forEach((c, k) => {
      const s = st[k]; if (s.done) return; alive = true; if (t < s.t0) return;
      s.vy += G * dt; s.y += s.vy * dt;
      // приземление — только когда летит вниз: в первом кадре подскока плашка ещё на полу, и отскок съедал толчок
      if (s.y >= 0 && s.vy >= 0) { s.y = 0; s.vy = Math.abs(s.vy) > 150 * u ? -s.vy * FALL.rest : 0; if (!s.hit) s.vr += -s.rot * 3; s.hit = true; }
      if (!s.hit) s.rot += s.vr * dt;
      else { s.vr += (-FALL.spring * s.rot - FALL.damp * s.vr) * dt; s.rot += s.vr * dt; }
      if (s.hit && s.y === 0 && s.vy === 0 && Math.abs(s.rot) < .1 && Math.abs(s.vr) < 2) { s.done = true; s.rot = 0; }
      c.style.transform = s.done ? '' : `translateY(${s.y}px) rotate(${s.rot}deg)`;
    });
    if (alive) requestAnimationFrame(step); else running = false;
  };
  const run = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(step); };
  const play = () => {
    if (played) return; played = true;
    if (compact.matches) chips = order((a, b) => { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return p.top - q.top || p.left - q.left; });
    // старт — за нижней карточкой «Опыта»: самая нижняя точка плашки (с учётом наклона — у длинной плашки угол уходит ниже)
    // выше края карточки на 0…200, поэтому плашку не видно, пока она не выпала из-под карточки
    const u = unit(), edge = cover.getBoundingClientRect().bottom;
    st = chips.map((c, k) => {
      const strong = c.hasAttribute('data-strong'), r = c.getBoundingClientRect(), rot = rnd(-32, 32), th = Math.abs(rot) * Math.PI / 180;
      const half = (r.width * Math.sin(th) + r.height * Math.cos(th)) / 2;   // половина высоты повёрнутой плашки
      return { y: Math.min(0, edge - half - rnd(0, 200) * u - (r.top + r.height / 2)), vy: 0, rot, vr: rnd(-90, 90),
        t0: strong ? FALL.strongAt + (k - n + 3) * FALL.strongStep : k * FALL.gap + rnd(0, .12), hit: false, done: false };
    });
    chips.forEach((c, k) => { c.style.transform = `translateY(${st[k].y}px) rotate(${st[k].rot}deg)`; c.style.visibility = 'visible'; });
    // узкий экран: подпись группы всплывает, когда начинает падать первая плашка её группы (Лиза 14.12: «чтобы появлялись, а не ждали показанными»)
    if (compact.matches) caps.forEach((cap) => {
      const at = Math.min(...chips.map((c, k) => (c.dataset.g === cap.dataset.g ? st[k].t0 : Infinity)));
      const split = SplitText.create(cap, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false });
      cap.style.visibility = 'visible';
      gsap.from(split.words, { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: FLOAT.step, delay: at + .1, onComplete: () => unmask(split) });
    });
    run();
  };
  // касание: только мышь; плашка ещё не приземлилась или уже в прыжке — не трогаем, качание на месте можно подтолкнуть
  const kick = (c, e) => {
    const s = st && st[chips.indexOf(c)];
    if (!s || !s.hit || s.y < -2 * unit()) return;
    const r = c.getBoundingClientRect(), dir = e.clientX < r.left + r.width / 2 ? 1 : -1;
    s.done = false;
    s.vy = -Math.sqrt(2 * FALL.g * HOP.h) * unit();
    s.vr += dir * HOP.sway * rnd(.8, 1.2);
    run();
  };
  chips.forEach((c) => c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') kick(c, e); }));
  // проскочили блок (переход по меню, загрузка ниже) — всё равно запускаем, чтобы плашки не остались невидимыми
  ScrollTrigger.create({ trigger: sec, start: 'top 70%', once: true, onEnter: play, onLeave: play });
}

/* ===== Контакты: крупные ссылки всплывают по очереди (как в концепции), меню подвала опускается;
   «Почта» по клику копирует адрес — подпись на 1,6 с меняется на «скопировано»; не вышло — открываем почтовую программу ===== */
function contacts() {
  const m = document.querySelector('[data-copy]');
  if (m) {
    const sup = m.querySelector('[data-sup]'), txt = sup.textContent;
    m.addEventListener('click', async (e) => {
      e.preventDefault();
      try { await navigator.clipboard.writeText(m.dataset.copy); } catch (err) { location.href = m.getAttribute('href'); return; }
      sup.textContent = 'скопировано'; clearTimeout(m._t); m._t = setTimeout(() => { sup.textContent = txt; }, 1600);
    });
  }
  if (reduce) return;
  // наведение «А»: имя разбито на буквы, у каждой снизу копия (для чтения с экрана — целое слово в .sr)
  document.querySelectorAll('.contact__name').forEach((el) => {
    const t = el.textContent;
    el.innerHTML = `<span class="sr">${t}</span><span aria-hidden="true">${[...t].map((ch, i) => `<span class="lt" style="--i: ${i}"><span class="lt__a">${ch}</span><span class="lt__b">${ch}</span></span>`).join('')}</span>`;
  });
  // подвал открывается снизу вверх: сначала видны ссылки и текст, верхняя строка — в самом конце
  const wrap = document.querySelector('.foot-wrap');
  gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top 80%', once: true } })
    .from('.contact', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .06, clearProps: 'transform' }, 0)
    .add(floatWords(document.querySelector('.foot__text'), false), .1)
    .from('.foot__status', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float' }, .3);
  // верхняя строка подвала (подвал 660, прибит к низу окна) — когда до полного открытия осталось 120
  gsap.timeline({ scrollTrigger: { trigger: wrap, start: () => 'top ' + (innerHeight - wrap.offsetHeight + 120 * unit()) + 'px', once: true } })
    .add(floatWords(document.querySelector('.foot__label'), false), 0)
    .from('.foot__nav a, .foot__top', { y: -12, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .05 }, 0);
}

/* ===== Резюме: скачивается сразу ===== */
// Лиза 11.12: «резюме сразу скачиваться должно». Файл живёт на Яндекс Диске (обновляет его там сама). По нажатию берём у Диска
// прямую ссылку (она временная, поэтому не вшита в разметку) и идём по ней — Диск отдаёт PDF «на скачивание», страница остаётся.
// Диск не ответил за 3 с или ошибка — открываем его страницу в новой вкладке, как было. Ctrl/Cmd/Shift-клик — как обычная ссылка.
// Ссылку у Диска просим уже при наведении на кнопку: сам запрос ~0,85 с, ещё ~1,5 с Диск отдаёт файл (замер 11.12) — так первая
// часть успевает до нажатия. Полученная ссылка годится 10 минут. Повторные нажатия, пока ждём, не считаем — иначе два файла
document.querySelectorAll('a[href^="https://disk.yandex.ru/"]').forEach((a) => {
  let link = null, busy = false;
  const getLink = () => {
    if (!link || Date.now() - link.t > 6e5) {
      link = { t: Date.now(), p: fetch('https://cloud-api.yandex.net/v1/disk/public/resources/download?public_key=' + encodeURIComponent(a.href))
        .then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => d.href) };
      link.p.catch(() => { link = null; });
    }
    return link.p;
  };
  a.addEventListener('pointerenter', getLink);
  a.addEventListener('focus', getLink);
  a.addEventListener('click', (e) => {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (busy) return;
    busy = true;
    const late = new Promise((_, no) => setTimeout(no, 3000));
    Promise.race([getLink(), late])
      // переходим без адреса нашей страницы (no-referrer): видя чужой сайт, Диск отвечает 403 «запрещено» (замер 11.12)
      .then((href) => { const l = Object.assign(document.createElement('a'), { href, referrerPolicy: 'no-referrer', rel: 'noreferrer' }); document.body.append(l); l.click(); l.remove(); })
      .catch(() => { window.open(a.href, '_blank', 'noopener'); })
      .finally(() => { setTimeout(() => { busy = false; }, 1500); });
  });
});

// интро ждёт шрифты, потом бабочку: её запуск — кадр 100–130 мс, он не должен попасть на движение интро (Лиза 11.12).
// Сначала до 0,4 с ждём, пока скачаются её файлы (bf-fetched из mockup-butterfly.js), скачались — до 1 с ждём запуска (bf-ready).
// Не успела — интро идёт без неё, а бабочка проявляется после интро. Бабочки не будет (телефон, планшет, «уменьшить движение», нет WebGL) — bf-ready сразу
const bfReady = new Promise((r) => { if (window.__bfReady) r(); else addEventListener('bf-ready', r, { once: true }); });
const bfFetched = new Promise((r) => { if (window.__bfFetched || window.__bfReady) r(); else { addEventListener('bf-fetched', r, { once: true }); addEventListener('bf-ready', r, { once: true }); } });
const upTo = (p, ms) => Promise.race([p.then(() => true), new Promise((r) => setTimeout(() => r(false), ms))]);
// фото первого экрана распаковываем до старта: иначе браузер распаковывает его в кадре, где шторка начинает открываться,
// и этот кадр длится ~0,1 с — всё, что уже едет, перескакивает (замер 11.12)
const heroDecoded = Promise.all([...document.querySelectorAll('.hero__photo img:not(.hero__wink)')].map((i) => i.decode().catch(() => {})));
const returnCover = document.getElementById('return-cover');
function returnToWorks() {
  const uncover = () => {
    window.returnTransition?.skipTransition();
    root.classList.remove('wait-cover');
    returnCover.remove();
  };
  const sec = document.querySelector('[data-works]');
  const index = [...sec.querySelectorAll('.work')].findIndex(item => item.dataset.case === returnCover.dataset.case);
  const frame = sec.querySelectorAll('.shot__img')[index];
  const finish = () => {
    revealResume();
    window.__intro.end = performance.now();
    window.__heroBf = true;
    dispatchEvent(new Event('hero-bf'));
    dispatchEvent(new Event('intro-done'));
  };
  const y = sec.getBoundingClientRect().top + scrollY + Math.max(0, index) * window.__worksTravel();
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
  ScrollTrigger.refresh();
  requestAnimationFrame(() => {
    if (!reduce && frame && frame.querySelector('img').naturalWidth) animateCover(frame, true, finish, uncover);
    else { uncover(); finish(); }
  });
}
const ready = returnCover ? returnCover.decode().catch(() => {}) : document.fonts.ready.then(() => heroDecoded).then(() => upTo(bfFetched, 400)).then((got) => got && upTo(bfReady, 1000));
Promise.all([document.fonts.ready, ready]).then(() => {
  setU();
  const has = (sel) => document.querySelector(sel);
  // При входе по якорю браузер уже мог пролистать несколько секций.
  // Создаём все триггеры до того, как одноразовые начнут удаляться.
  // Обе смены позиции синхронны, между ними нет кадра отрисовки.
  const anchorY = !returnCover && has('.hero') && location.hash && scrollY;
  if (anchorY) window.scrollTo(0, 0);
  if (has('.hero')) intro(); else dispatchEvent(new Event('page-init'));   // страница кейса: своё интро и свои блоки — case.js
  if (has('[data-works]')) works();
  odometers(); paint(); reveals();
  if (has('[data-exp]')) experience();
  if (has('[data-skills]')) skills();
  contacts(); floatNav();
  if (anchorY) {
    window.scrollTo(0, anchorY);
    ScrollTrigger.update();
  }
  // фото с подмигиванием (нужно только при наведении) грузим после интро; начал листать раньше — сразу; страховка — 6 с.
  // Картинки проектов так откладывать нельзя: при быстрой прокрутке сразу после открытия они приходили и распаковывались
  // прямо на ходу — рывки до 110 мс (Лиза 14.12). Они грузятся с начала, но с пометкой «не срочно» (fetchpriority=low в разметке),
  // чтобы не отнимать канал у шрифтов и скриптов
  let restLoaded = false;
  const loadRest = () => {
    if (restLoaded) return; restLoaded = true;
    document.querySelectorAll('img[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
    const wink = document.querySelector('.hero__wink');
    if (wink) wink.decode().then(() => wink.parentElement.classList.add('has-wink')).catch(() => {});
  };
  if (reduce) loadRest();
  else { addEventListener('intro-done', loadRest, { once: true }); addEventListener('scroll', loadRest, { once: true, passive: true }); setTimeout(loadRest, 6000); }
  if (returnCover) returnToWorks();
  else requestAnimationFrame(() => ScrollTrigger.refresh());
});
