/* Страница кейса — черновик с заглушками (Лиза 14.12), пока только компьютер.
   Общее — меню и меню при прокрутке, «Резюме», подвал, всплытие слов ([data-float]), барабан цифр ([data-odo]), Lenis — делает mockup.js:
   его константы и функции (FLOAT, STACK, root, reduce, unit, floatWords, unmask) видны отсюда в момент запуска.
   Этот файл подключён раньше mockup.js — чтобы успеть подписаться на page-init
   Здесь только своё: интро первого экрана, шторки картинок, стопка экранов. Запуск — по событию page-init из mockup.js
   (после шрифтов, до общих анимаций прокрутки) */
addEventListener('page-init', () => { caseIntro(); caseImages(); caseScreens(); });

/* ===== Интро: жёлтая шторка опускается сверху, под ней проявляется обложка; затем название, сведения и фраза всплывают.
   Числа движения — те же, что в интро главной (кривые osmo и float, шторка картинки 1,2 с, подъём слов) ===== */
function caseIntro() {
  root.classList.add('is-ready');
  if (reduce) return;
  const tl = gsap.timeline({ paused: true });
  // как на главной: начальные положения ставим сразу, а запускаем через кадр после тяжёлого первого кадра
  requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
  tl.eventCallback('onComplete', () => dispatchEvent(new Event('intro-done')));
  tl.from('.ch__curtain', { yPercent: -100, duration: 1.1, ease: 'osmo' }, 0)
    .from('.ch__bg', { autoAlpha: 0, scale: 1.08, duration: 1.6, ease: 'osmo' }, .2)
    .from('.ch__pic', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'osmo' }, .5)
    .from('.ch__pic img', { scale: 1.12, duration: 1.6, ease: 'osmo' }, .5)
    .from('.logo__copy', { x: (i) => -i * 6.8 * unit(), duration: .9, ease: 'osmo', stagger: .06 }, .6)
    .from('.logo', { autoAlpha: 0, duration: .5, ease: 'power2.out' }, .6)
    .from('.nav a', { y: -12, autoAlpha: 0, duration: .9, ease: 'expo.out', stagger: .05 }, .8);
  document.querySelectorAll('[data-ch-word]').forEach((w) => {
    const split = SplitText.create(w, { type: 'words', mask: 'words', wordsClass: 'sw', reduceWhiteSpace: false });
    tl.from(split.words, { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', onComplete: () => unmask(split) }, .7);
  });
  tl.from('[data-ch-up]', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .05 }, .8);
  document.querySelectorAll('[data-ch-float]').forEach((el, i) => tl.add(floatWords(el, false), .9 + i * .1));
  gsap.set('.cta', { transition: 'none' });   // как на главной: плавный transform кнопки мешает её выезду
  tl.from('.cta', { yPercent: 100, duration: 1, ease: 'osmo', clearProps: 'transform,transition' }, 1.1);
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
