/* Тест для Лизы (14.12): варианты «Следующего кейса» и навигации по кейсу. Подключён после case.js и до mockup.js;
   запускается по page-init — к этому моменту есть goTo, unit, reduce из mockup.js */
addEventListener('page-init', () => { caseNav(); caseNext(); });

/* ---- навигация ---- */
function caseNav() {
  const v = document.documentElement.dataset.nav;
  const secs = [...document.querySelectorAll('.cs-row, .cs-stats, .cs-screens')];
  const names = secs.map((s) => s.classList.contains('cs-stats') ? 'Цифры' : s.classList.contains('cs-screens') ? 'Экраны' : s.querySelector('.cs-row__label').textContent.trim());
  const pad = (i) => String(i + 1).padStart(2, '0');
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Разделы кейса');
  const link = (i, inner) => `<a href="#" data-i="${i}">${inner}</a>`;
  if (v === '1') { nav.className = 'cn cn--plate cn1'; nav.innerHTML = names.map((n, i) => link(i, `<span class="cn__n">${pad(i)}</span>${n}`)).join(''); }
  if (v === '2') { nav.className = 'cn cn2'; nav.innerHTML = `<div class="cn2__list"><div>${names.map((n, i) => link(i, `<span class="cn__n">${pad(i)}</span>${n}`)).join('')}</div></div><button class="cn2__now" type="button"><span class="cn2__k"></span><span class="cn2__t"></span><i>↑</i></button>`; }
  if (v === '3') { nav.className = 'cn cn--plate cn3'; nav.innerHTML = '<a class="cn3__back" href="../#works">← Все работы</a>' + names.map((n, i) => link(i, n)).join(''); }
  if (v === '4') { nav.className = 'cn cn4'; nav.innerHTML = names.map((n, i) => link(i, `<span class="cn4__tip">${n}</span>${pad(i)}`)).join(''); }
  document.body.append(nav);
  const links = [...nav.querySelectorAll('a[data-i]')];
  links.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(secs[+a.dataset.i].getBoundingClientRect().top + scrollY - 120 * unit()); }));
  const head = document.querySelector('.ch'), end = document.querySelector('.nx');
  const darks = [...document.querySelectorAll('.cs-screens, .cs-quote, .nx-b')];
  const upd = () => {
    nav.classList.toggle('is-on', head.getBoundingClientRect().bottom < innerHeight * .3 && end.getBoundingClientRect().top > innerHeight * .6);
    let cur = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * .45) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-cur', i === cur));
    if (v === '2') { nav.querySelector('.cn2__k').textContent = `${pad(cur)} / ${pad(secs.length - 1)}`; nav.querySelector('.cn2__t').textContent = names[cur]; }
    const r = nav.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    nav.classList.toggle('is-dark', darks.some((d) => { const w = d.getBoundingClientRect(); return w.left <= x && w.right >= x && w.top <= y && w.bottom >= y; }));
  };
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: upd, onRefresh: upd });
  upd();
}

/* ---- следующий кейс: нажатие — картинка вырастает на весь экран (как открытие кейса с главной), потом переход.
   Страницы MOBY пока нет — ведёт к «Работам» на главной ---- */
function caseNext() {
  const box = document.querySelector('.nx');
  if (box.classList.contains('nx-b')) {
    const items = [...box.querySelectorAll('.nx-b__item')], pics = [...box.querySelectorAll('.nx-b__frame > *')];
    const show = (k) => pics.forEach((p, i) => p.classList.toggle('is-on', i === k));
    items.forEach((it, i) => {
      it.addEventListener('mouseenter', () => { show(+it.dataset.img); it.classList.add('is-hover'); });
      it.addEventListener('mouseleave', () => { show(1); it.classList.remove('is-hover'); });
    });
    box.querySelectorAll('.nx-b__item.is-next a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); growOpen(box.querySelector('.nx-b__frame'), pics[1], a.href); }));
    return;
  }
  if (box.classList.contains('nx-d')) return;   // Г — обычные ссылки
  if (box.classList.contains('nx-e')) {          // Д — кнопки в углу: видны после первого экрана, прячутся, когда открывается подвал
    const bar = box.querySelector('.nx-e__bar'), head = document.querySelector('.ch');
    const upd = () => bar.classList.toggle('is-on', head.getBoundingClientRect().bottom < innerHeight * .3 && box.getBoundingClientRect().top > innerHeight * .5);
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: upd, onRefresh: upd }); upd();
    return;
  }
  const pic = box.querySelector('[data-grow]');
  const go = box.matches('a') ? box : box.querySelector('.nx-c__card--next');
  go.addEventListener('click', (e) => { e.preventDefault(); growOpen(pic, pic.querySelector('img'), go.href); });
}

function growOpen(from, img, url) {
  if (reduce || document.querySelector('.case-open')) { location.href = url; return; }
  const a0 = from.getBoundingClientRect(), u = unit(), W = document.documentElement.clientWidth, H = innerHeight;
  const ratio = img.naturalWidth / img.naturalHeight || 1400 / 1131;
  const ov = document.createElement('div');
  ov.className = 'case-open';
  ov.innerHTML = '<div class="case-open__box"><img alt=""></div>';
  const bx = ov.firstChild; bx.firstChild.src = img.currentSrc || img.src;
  const cover = (r) => { let w = r.w, h = w / ratio; if (h < r.h) { h = r.h; w = h * ratio; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }; };
  const L = (a, b, p) => a + (b - a) * p, LR = (a, b, p) => ({ x: L(a.x, b.x, p), y: L(a.y, b.y, p), w: L(a.w, b.w, p), h: L(a.h, b.h, p) });
  const A = { x: a0.left, y: a0.top, w: a0.width, h: a0.height }, B = { x: 0, y: 0, w: W, h: H }, BW = cover(B).w;
  bx.style.width = BW + 'px'; bx.style.height = BW / ratio + 'px';
  const paint = (p) => { const c = LR(A, B, p), i = LR(cover(A), cover(B), p);
    ov.style.clipPath = `inset(${c.y}px ${W - c.x - c.w}px ${H - c.y - c.h}px ${c.x}px round ${L(30 * u, 0, p)}px 0px 0px 0px)`;
    bx.style.transform = `translate(${i.x}px, ${i.y}px) scale(${i.w / BW})`; };
  paint(0); document.body.append(ov);
  if (lenis) lenis.stop();
  const st = { p: 0 };
  gsap.to(st, { p: 1, duration: .9, ease: 'osmo', onUpdate: () => paint(st.p), onComplete: () => { location.href = url; } });
}
