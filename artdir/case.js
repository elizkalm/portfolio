/* Страница кейса (Лиза 14.12): компьютер, планшет и телефон.
   Общее — меню и меню при прокрутке, «Резюме», подвал, всплытие слов ([data-float]), барабан цифр ([data-odo]), Lenis — делает mockup.js:
   его константы и функции (FLOAT, STACK, root, reduce, unit, floatWords, unmask) видны отсюда в момент запуска.
   Этот файл подключён раньше mockup.js — чтобы успеть подписаться на page-init
   Здесь только своё: интро первого экрана, шторки картинок, стопка экранов. Запуск — по событию page-init из mockup.js
   (после шрифтов, до общих анимаций прокрутки) */
const host = window.frameElement?.classList.contains('case-layer') ? window.frameElement : null;
addEventListener('page-init', async () => {
  await document.querySelector('.ch__box img').decode().catch(() => {});
  if (host) {
    root.classList.add('from-works');
    const show = new Promise(resolve => addEventListener('cover-show', resolve, { once: true }));
    caseCover();
    host.dispatchEvent(new Event('cover-ready'));
    await show;
  }
  caseIntro(); caseReturn(); caseImages(); caseScreens(); caseNav(); caseCta();
});

function caseReturn() {
  const back = document.querySelector('.ch__back');
  // Прямая ссылка: сохраняем в браузере последний кадр при смене документов.
  if (!host && !reduce) {
    addEventListener('pageswap', event => { if (!exit) event.viewTransition?.skipTransition(); });
  }
  if (!back) return;
  const floating = document.createElement('div');
  floating.className = 'nav nav--float case-back';
  const link = document.createElement('a');
  link.href = back.href;
  link.append(back.firstElementChild.cloneNode(true));
  floating.append(link);
  navFloat.after(floating);
  const mobileLink = link.cloneNode(true);
  mobileLink.className = 'case-back-inline';
  navFloat.append(mobileLink);
  let exit, leaving = false;
  const requestClose = () => {
    if (leaving || exit) return;
    leaving = true;
    parent.history.back();
  };
  if (host) {
    document.querySelectorAll('a[href]').forEach(a => {
      if (a.origin !== location.origin || a.getAttribute('href').startsWith('#') || a === back) return;
      if (a.matches('.cs-pn__btn, .cta-next')) {
        a.addEventListener('click', e => {
          if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          parent.dispatchEvent(new CustomEvent('case-link', { detail: a.href }));
        });
      } else a.target = '_top';
    });
    addEventListener('keydown', e => { if (e.key === 'Escape') requestClose(); });
    addEventListener('cover-hide', () => leave());
  }
  for (const button of [back, link, mobileLink]) button.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (exit) return;
    if (host) requestClose();
    else leave();
  });
  function leave() {
    const remember = () => {
      try { sessionStorage.setItem('return-to-works', location.pathname.split('/').filter(Boolean).pop().replace(/\.html$/, '') + '/'); } catch (e) {}
    };
    if (reduce) { remember(); location.assign(back.href); return; }
    lenis?.stop();
    const pos = { y: scrollY };
    exit = gsap.timeline({ onComplete: () => {
      if (host) host.dispatchEvent(new Event('cover-exit'));
      else { remember(); location.assign(back.href); }
    } });
    // caseCover уже управляет transform при прокрутке. Сдвигаем плашку отдельно.
    const plate = document.querySelector('.ch__plate');
    const move = { percent: 0 };
    exit.to('.ch__plate > *', { y: 20, opacity: 0, duration: .28, ease: 'power2.in', overwrite: 'auto' }, 0)
      .to('.logo, .cta, .cta-next, .nav--float, .cs', { opacity: 0, duration: .3, overwrite: 'auto' }, 0)
      .to(move, { percent: 100, duration: .55, ease: 'osmo', onUpdate: () => {
        plate.style.translate = '0 ' + move.percent + '%';
      } }, .08)
      .to(pos, { y: 0, duration: .55, ease: 'osmo', onUpdate: () => {
        if (lenis) lenis.scrollTo(pos.y, { immediate: true, force: true });
        else window.scrollTo(0, pos.y);
      } }, 0);
  }
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !exit) return;
    exit.kill();
    exit = null;
    document.querySelector('.ch__plate').style.translate = '';
    gsap.set('.ch__plate > *, .logo, .cta', { clearProps: 'opacity,visibility,transform' });
    gsap.set('.nav--float, .cs, .cta-next', { clearProps: 'opacity' });
    lenis?.start();
  });
}

/* ===== Интро первого экрана: обложка открывается шторкой снизу (как фото на главной), плашка выезжает снизу, как «Резюме»,
   название и сведения всплывают. Пришли с главной (from-works) — обложка уже на экране, сразу выезжает плашка ===== */
function caseIntro() {
  root.classList.add('is-ready');
  if (!host) caseCover();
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
}

/* ===== Кадр сжимается при прокрутке: от экрана до рамки с полями 40 (сверху 120 — под логотипом), угол 30 скругляется.
   Картинка — в своих пропорциях, лишнее срезается по рамке. Плашка привязана к нижнему левому углу рамки каждый кадр —
   они двигаются как одно целое (Лиза 14.12: в тесте плашка отставала и между ними был зазор) ===== */
function caseCover() {
  const head = document.querySelector('.ch'), stage = head.querySelector('.ch__stage'), box = head.querySelector('.ch__box'), img = box.querySelector('img');
  const plate = head.querySelector('.ch__plate'), setX = gsap.quickSetter(plate, 'x', 'px'), setY = gsap.quickSetter(plate, 'y', 'px');
  const L = (a, b, p) => a + (b - a) * p, LR = (a, b, p) => ({ x: L(a.x, b.x, p), y: L(a.y, b.y, p), w: L(a.w, b.w, p), h: L(a.h, b.h, p) });
  let W, H, u, ratio, BW, A, B, focus;
  const cover = (r) => { let w = r.w, h = w / ratio; if (h < r.h) { h = r.h; w = h * ratio; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) * focus, w, h }; };
  const measure = () => {
    focus = coverFocus(img);
    W = stage.clientWidth; H = stage.clientHeight; u = unit(); ratio = img.naturalWidth / img.naturalHeight || 1400 / 1131;
    A = { x: 0, y: 0, w: W, h: H };
    // на узком экране поля 20, сверху 72 — под уменьшенным логотипом
    B = compact.matches ? { x: 20 * u, y: 72 * u, w: W - 40 * u, h: H - 92 * u } : { x: 40 * u, y: 120 * u, w: W - 80 * u, h: H - 160 * u };
    BW = cover(A).w; Object.assign(box.style, { right: 'auto', bottom: 'auto', width: BW + 'px', height: BW / ratio + 'px' });
  };
  const ease = gsap.parseEase('power2.inOut');
  const paint = (q) => {
    const p = ease(q), c = LR(A, B, p), i = LR(cover(A), cover(B), p);
    // Край маски между физическими пикселями просвечивает при наложении слоёв.
    const bottom = Math.round((H - c.y - c.h) * devicePixelRatio) / devicePixelRatio;
    stage.style.clipPath = `inset(${c.y}px ${W - c.x - c.w}px ${bottom}px ${c.x}px round ${30 * u * p}px 0px 0px 0px)`;
    box.style.transform = `translate(${i.x}px, ${i.y}px) scale(${i.w / BW})`;
    setX(c.x); setY(-bottom);   // низ-лево плашки = низ-лево рамки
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
    const u = unit(), from = travel(), lift = compact.matches ? 10 : STACK.lift;   // на узком экране список над картинкой — стопка поднимается меньше, как в «Работах»
    const f = clamp(-sec.getBoundingClientRect().top / ((n - 1) * from)) * (n - 1);
    const e = shots.map((s, k) => (k === 0 ? 1 : clamp(f - k + 1)));
    shots.forEach((s, k) => {
      const d = Math.min(e.slice(k + 1).reduce((a, b) => a + b, 0), STACK.depth + 1);
      s.style.zIndex = k;
      s.style.transform = `translateY(${(1 - e[k]) * from - Math.min(d, STACK.depth) * lift * u}px) scale(${1 - Math.min(d, STACK.depth) * STACK.shrink})`;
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

/* ===== Навигация по кейсу (Лиза 14.12, вариант 4 из теста; телефон и планшет — 15.12).
   Разделы — строки с подписью, цифры и экраны; названия берутся из подписей, так что у продуктового кейса список свой.
   Видна после первого экрана и до соседних кейсов. На компьютере — номера справа под меню, на тёмном блоке светлые.
   На узком экране — плашка с текущим разделом внизу слева, по нажатию — список (вид — case.css) ===== */
function caseNav() {
  if (document.querySelector('.nx')) return;   // тестовая страница с вариантами — там своя навигация (test/case-end.js)
  const secs = [...document.querySelectorAll('.cs-row, .cs-stats, .cs-screens')];
  if (!secs.length) return;
  const names = secs.map((s) => s.classList.contains('cs-stats') ? 'Цифры' : s.classList.contains('cs-screens') ? 'Экраны' : s.querySelector('.cs-row__label').textContent.trim());
  const pad = (i) => String(i + 1).padStart(2, '0');
  const nav = document.createElement('nav');
  nav.className = 'cnav';
  nav.setAttribute('aria-label', 'Разделы кейса');
  nav.innerHTML = `<div class="cnav__list" id="cnav-list" data-lenis-prevent>${names.map((n, i) => `<a href="#" data-i="${i}"><span class="cnav__tip">${n}</span><span class="cnav__n">${pad(i)}</span></a>`).join('')}</div>
    <button class="cnav__now" type="button" aria-expanded="false" aria-controls="cnav-list"><span class="cnav__name"><span class="cnav__win"><span class="cnav__tape">${names.map((n, i) => `<span class="cnav__row">${pad(i)}&ensp;${n}</span>`).join('')}</span></span></span><span class="cnav__arrow"><img src="${new URL("assets/mockup/arrow.svg", document.querySelector(".logo").href).href}" alt=""></span></button>`;
  document.body.append(nav);
  const links = [...nav.querySelectorAll('a')], btn = nav.querySelector('.cnav__now'), win = nav.querySelector('.cnav__win'), tape = nav.querySelector('.cnav__tape'), rows = [...tape.children];
  const open = (on) => { nav.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', on); };
  btn.addEventListener('click', () => open(!nav.classList.contains('is-open')));
  document.addEventListener('pointerdown', (e) => { if (!nav.contains(e.target)) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  // на узком экране сверху меньше воздуха, а «Экраны» встают ровно в начало — там сцена закреплена на весь экран
  links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); open(false); const s = secs[+a.dataset.i];
    goTo(s.getBoundingClientRect().top + scrollY - (compact.matches ? (s.matches('.cs-screens') ? 0 : 64) : 120) * unit()); }));
  const head = document.querySelector('.ch'), end = document.querySelector('.cs-pn') || document.querySelector('.foot-wrap');
  const darks = [...document.querySelectorAll('.cs-screens, .cs-quote')];
  let cur = -1;
  const upd = () => {
    const on = head.getBoundingClientRect().bottom < innerHeight * .3 && end.getBoundingClientRect().top > innerHeight * .6;
    nav.classList.toggle('is-on', on);
    if (!on) open(false);
    // раздел — текущий, когда его начало дошло до верхней четверти окна. Ниже нельзя: после короткого раздела («Что сделала») подсвечивался бы следующий
    let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= innerHeight * .25) i = k; });
    if (i !== cur) {
      cur = i;
      links.forEach((a, k) => { a.classList.toggle('is-cur', k === i); if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      btn.setAttribute('aria-label', 'Разделы кейса, сейчас: ' + names[i]);
      tape.style.transform = `translateY(${-100 * i / rows.length}%)`;
      fit();
    }
    const r = nav.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    nav.classList.toggle('is-dark', darks.some((d) => { const w = d.getBoundingClientRect(); return w.left <= x && w.right >= x && w.top <= y && w.bottom >= y; }));
  };
  // ширина плашки — по текущему названию
  function fit() { win.style.width = compact.matches ? Math.ceil(rows[cur].getBoundingClientRect().width) + 'px' : ''; }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: upd, onRefresh: () => { upd(); fit(); } });
  upd();
}

/* ===== Жёлтая кнопка в конце кейса (Лиза 15.12): у соседних кейсов «Резюме» прокручивается в «Дальше →» и ведёт на следующий кейс,
   назад — снова «Резюме». Это отдельная ссылка поверх: на «Резюме» висит скачивание файла (mockup.js). Адрес — у кнопки «Следующий кейс» ===== */
function caseCta() {
  const cta = document.querySelector('.cta'), next = document.querySelector('.cta-next'), btn = document.querySelector('.cs-pn__btn--next');
  if (!cta || !next || !btn) return;
  const adjacent = document.querySelector('[data-compact-case]');
  const wideHref = adjacent?.getAttribute('href');
  const sync = () => {
    if (adjacent) {
      const small = compact.matches, fallback = adjacent.dataset.compactCase;
      adjacent.href = small ? wideHref.replace('case-hlcard', 'case-' + fallback.toLowerCase()) : wideHref;
      adjacent.querySelector('.cs-pn__k span:last-child').textContent = (small ? adjacent.dataset.compactNum : '04') + ' / 06';
      const title = small ? fallback : 'HLCard';
      adjacent.querySelector('.roll__in').textContent = title;
      adjacent.querySelector('.roll__copy').dataset.text = title;
    }
    next.href = btn.getAttribute('href');
    next.setAttribute('aria-label', 'Следующий кейс — ' + btn.querySelector('.cs-pn__name .roll__in, .cs-pn__name').textContent.trim());
  };
  sync();
  if (adjacent) compact.addEventListener('change', sync);
  const block = document.querySelector('.cs-pn');
  const cover = document.querySelector('.ch');
  const floating = document.querySelector('.case-back');
  const upd = () => {
    const bottom = cover.getBoundingClientRect().bottom;
    document.body.classList.toggle('has-content', bottom <= innerHeight - cta.offsetHeight);
    floating?.classList.toggle('is-available', bottom <= 0);
    navFloat.classList.toggle('has-back', bottom <= 0);
    const on = block.getBoundingClientRect().top <= innerHeight * .6;   // та же граница, на которой прячется навигация по кейсу
    root.classList.toggle('is-next', on);
    cta.tabIndex = on ? -1 : 0;
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: upd, onRefresh: upd });
  upd();
}
