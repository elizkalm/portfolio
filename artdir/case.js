/* Страница кейса — черновик с заглушками (Лиза 14.12), пока только компьютер.
   Общее — меню и меню при прокрутке, «Резюме», подвал, всплытие слов ([data-float]), барабан цифр ([data-odo]), Lenis — делает mockup.js:
   его константы и функции (FLOAT, STACK, root, reduce, unit, floatWords, unmask) видны отсюда в момент запуска.
   Этот файл подключён раньше mockup.js — чтобы успеть подписаться на page-init
   Здесь только своё: интро первого экрана, шторки картинок, стопка экранов. Запуск — по событию page-init из mockup.js
   (после шрифтов, до общих анимаций прокрутки) */
addEventListener('page-init', () => { caseIntro(); caseImages(); caseScreens(); });

/* ===== Интро первого экрана: обложка открывается шторкой снизу (как фото на главной), плашка выезжает снизу, как «Резюме»,
   название и сведения всплывают. Пришли с главной (from-works) — обложка уже на экране, сразу выезжает плашка ===== */
function caseIntro() {
  root.classList.add('is-ready');
  caseCover();
  if (reduce) return;
  const from = root.classList.contains('from-works'), t = from ? -.35 : 0;
  const tl = gsap.timeline({ paused: true });
  // как на главной: начальные положения ставим сразу, а запускаем через кадр после тяжёлого первого кадра
  requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
  tl.eventCallback('onComplete', () => dispatchEvent(new Event('intro-done')));
  if (!from) tl.from('.ch__box img', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'osmo' }, 0).from('.ch__box img', { scale: 1.12, duration: 1.6, ease: 'osmo' }, 0);
  tl.from('.ch__plate', { yPercent: 100, duration: 1, ease: 'osmo' }, .5 + t)
    .from('.logo__copy', { x: (i) => -i * 6.8 * unit(), duration: .9, ease: 'osmo', stagger: .06 }, .6 + t)
    .from('.logo', { autoAlpha: 0, duration: .5, ease: 'power2.out' }, .6 + t);
  document.querySelectorAll('[data-ch-word]').forEach((w) => {
    const split = SplitText.create(w, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false });
    tl.from(split.words, { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', onComplete: () => unmask(split) }, .9 + t);
  });
  tl.from('[data-ch-up]', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .05 }, .9 + t);
  document.querySelectorAll('[data-ch-float]').forEach((el, i) => tl.add(floatWords(el, false), 1 + t + i * .1));
  gsap.set('.cta', { transition: 'none' });   // как на главной: плавный transform кнопки мешает её выезду
  tl.from('.cta', { yPercent: 100, duration: 1, ease: 'osmo', clearProps: 'transform,transition' }, 1.1 + t);
}

/* ===== Кадр сжимается при прокрутке: от экрана до рамки с полями 40 (сверху 120 — под логотипом), угол 30 скругляется.
   Картинка — в своих пропорциях, лишнее срезается по рамке. Плашка привязана к нижнему левому углу рамки каждый кадр —
   они двигаются как одно целое (Лиза 14.12: в тесте плашка отставала и между ними был зазор) ===== */
function caseCover() {
  const head = document.querySelector('.ch'), stage = head.querySelector('.ch__stage'), wrap = head.querySelector('.ch__pic'), box = head.querySelector('.ch__box'), img = box.querySelector('img');
  const plate = head.querySelector('.ch__plate'), setX = gsap.quickSetter(plate, 'x', 'px'), setY = gsap.quickSetter(plate, 'y', 'px');
  const L = (a, b, p) => a + (b - a) * p, LR = (a, b, p) => ({ x: L(a.x, b.x, p), y: L(a.y, b.y, p), w: L(a.w, b.w, p), h: L(a.h, b.h, p) });
  let W, H, u, ratio, BW, A, B;
  const cover = (r) => { let w = r.w, h = w / ratio; if (h < r.h) { h = r.h; w = h * ratio; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }; };
  const measure = () => {
    W = stage.clientWidth; H = stage.clientHeight; u = unit(); ratio = img.naturalWidth / img.naturalHeight || 1400 / 1131;
    A = { x: 0, y: 0, w: W, h: H }; B = { x: 40 * u, y: 120 * u, w: W - 80 * u, h: H - 160 * u };
    BW = cover(A).w; Object.assign(box.style, { right: 'auto', bottom: 'auto', width: BW + 'px', height: BW / ratio + 'px' });
  };
  const ease = gsap.parseEase('power2.inOut');
  const paint = (q) => {
    const p = ease(q), c = LR(A, B, p), i = LR(cover(A), cover(B), p);
    wrap.style.clipPath = `inset(${c.y}px ${W - c.x - c.w}px ${H - c.y - c.h}px ${c.x}px round ${30 * u * p}px 0px 0px 0px)`;
    box.style.transform = `translate(${i.x}px, ${i.y}px) scale(${i.w / BW})`;
    setX(c.x); setY(c.y + c.h - H);   // низ-лево плашки = низ-лево рамки
  };
  measure(); paint(0);
  if (!img.complete) img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  if (reduce) return;
  ScrollTrigger.create({ trigger: head, start: 'top top', end: () => '+=' + (head.offsetHeight - stage.offsetHeight),
    onRefresh: (self) => { measure(); paint(self.progress); }, onUpdate: (self) => paint(self.progress) });
}

/* ===== Картинки открываются шторкой снизу вверх и чуть отъезжают — как фото на первом экране главной.
   Шторка — только у картинок (правило Лизы); текст всплывает ===== */
function caseImages() {
  if (reduce) return;
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
      .from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'osmo' }, 0)
      .from(el.children, { scale: 1.12, duration: 1.6, ease: 'osmo' }, 0);
  });
}

/* ===== Экраны стопкой — та же стопка, что в «Избранных работах» (STACK из mockup.js): следующий экран выезжает снизу
   ровно со страницей и ложится сверху, накрытые уходят назад (выше, меньше, темнее), глубже трёх слоёв гаснут.
   Прокрутка на один экран = 0,8 высоты окна ===== */
function caseScreens() {
  const sec = document.querySelector('[data-screens]'); if (!sec) return;
  const shots = [...sec.querySelectorAll('.shot')], dims = shots.map((s) => s.querySelector('.shot__dim'));
  const names = [...sec.querySelectorAll('.cs-screens__list li')], num = sec.querySelector('[data-screen-n]');
  const n = shots.length, clamp = gsap.utils.clamp(0, 1);
  const travel = () => Math.max(innerHeight, 600) * .8;
  const fit = () => sec.style.setProperty('--run', (n - 1) * travel() + 'px');
  fit();
  ScrollTrigger.addEventListener('refreshInit', fit);
  let active = 0;
  const update = () => {
    const u = unit(), from = travel();
    const f = clamp(-sec.getBoundingClientRect().top / ((n - 1) * from)) * (n - 1);
    const e = shots.map((s, k) => (k === 0 ? 1 : clamp(f - k + 1)));
    shots.forEach((s, k) => {
      const d = Math.min(e.slice(k + 1).reduce((a, b) => a + b, 0), STACK.depth + 1);
      s.style.zIndex = k;
      s.style.transform = `translateY(${(1 - e[k]) * from - Math.min(d, STACK.depth) * STACK.lift * u}px) scale(${1 - Math.min(d, STACK.depth) * STACK.shrink})`;
      s.style.opacity = d > STACK.depth ? STACK.depth + 1 - d : 1;
      dims[k].style.opacity = STACK.dim1 * Math.min(d, 1) + STACK.dimMore * Math.min(Math.max(d - 1, 0), 2);
    });
    const i = Math.round(f);
    if (i !== active) {
      active = i;
      names.forEach((li, k) => li.classList.toggle('is-on', k === i));
      num.textContent = String(i + 1).padStart(2, '0');
    }
  };
  ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: update });
  update();
}
