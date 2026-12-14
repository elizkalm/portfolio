/* Тест для Лизы (14.12): три варианта первого экрана кейса. Подключён после case.js и до mockup.js:
   своя caseIntro() заменяет интро из case.js (там — шторка G&W), остальное на странице работает как в кейсе */
const CV = document.querySelector('[data-variant]');
const CV_N = CV ? CV.dataset.variant : '1';

/* рамки в координатах экрана-сцены: откуда и куда растёт картинка */
const RATIO = 1400 / 1131;   // пропорции обложки
function cvRects(stage) {
  const W = stage.clientWidth, H = stage.clientHeight, u = unit(), full = { x: 0, y: 0, w: W, h: H };
  if (CV_N === '1') { const x = W / 2, w = W - x - 40 * u, h = w * 420 / 520; return { a: { x, y: (H - h) / 2, w, h }, b: full, ra: 30 * u, rb: 0 }; }
  if (CV_N === '2') { const cx = (W - 1440 * u) / 2, cy = (H - 798 * u) / 2; return { a: { x: cx + 519 * u, y: cy + 172 * u, w: 402 * u, h: 453 * u }, b: full, ra: 0, rb: 0 }; }
  return { a: full, b: { x: 40 * u, y: 120 * u, w: W - 80 * u, h: H - 160 * u }, ra: 0, rb: 30 * u };
}
const lerp = (a, b, p) => a + (b - a) * p;
const lerpR = (a, b, p) => ({ x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), w: lerp(a.w, b.w, p), h: lerp(a.h, b.h, p) });
const cover = (r) => { let w = r.w, h = w / RATIO; if (h < r.h) { h = r.h; w = h * RATIO; } return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h }; };

function cvPic() {
  const stage = CV.querySelector('.cv-stage'), wrap = CV.querySelector('.cv-pic'), box = wrap.querySelector('.cv-pic__box');
  let R, W, H, BW;
  const measure = () => { W = stage.clientWidth; H = stage.clientHeight; R = cvRects(stage); BW = cover(R.a.w > R.b.w ? R.a : R.b).w; const c = cover({ x: 0, y: 0, w: BW, h: BW / RATIO }); box.style.width = BW + 'px'; box.style.height = c.h + 'px'; };
  const paint = (p) => {
    const c = lerpR(R.a, R.b, p), i = lerpR(cover(R.a), cover(R.b), p), r = lerp(R.ra, R.rb, p);
    wrap.style.clipPath = `inset(${c.y}px ${W - c.x - c.w}px ${H - c.y - c.h}px ${c.x}px round ${r}px 0px 0px 0px)`;
    box.style.transform = `translate(${i.x}px, ${i.y}px) scale(${i.w / BW})`;
  };
  measure(); paint(0);
  const ease = gsap.parseEase('power2.inOut');
  const tl = gsap.timeline({ paused: true });
  if (CV_N === '1') tl.to('.cv1__item:not(.is-on)', { autoAlpha: 0, x: -30 * unit(), duration: .4, stagger: .03 }, 0).to('.cv1__lead, .cv1__back, .cv1__num, .cv1__what', { autoAlpha: 0, duration: .3 }, 0).to('.cv1__item.is-on', { autoAlpha: 0, duration: .3 }, .45);   // белое название на светлом фото не читается — гаснет вслед за остальными
  if (CV_N === '2') tl.to('.cv2__w--l', { x: -260 * unit(), autoAlpha: 0, duration: .6 }, 0).to('.cv2__w--r', { x: 260 * unit(), autoAlpha: 0, duration: .6 }, 0).to('.cv2__back, .cv2__num, .cv2__lead', { autoAlpha: 0, duration: .3 }, 0);
  if (CV_N === '3') tl.to('.cv3__plate', { x: 40 * unit(), y: -40 * unit(), duration: 1 }, 0);   // плашка встаёт в нижний левый угол рамки
  tl.to({}, { duration: 1 }, 0);
  let last = 0;
  ScrollTrigger.create({ trigger: CV, start: 'top top', end: () => '+=' + (CV.offsetHeight - stage.offsetHeight),
    onRefresh: (self) => { measure(); paint(ease(self.progress)); },
    onUpdate: (self) => { last = ease(self.progress); paint(last); tl.progress(last); } });
}

function caseIntro() {
  root.classList.add('is-ready');
  cvPic();
  if (reduce) return;
  const tl = gsap.timeline({ paused: true });
  requestAnimationFrame(() => requestAnimationFrame(() => tl.play()));
  tl.eventCallback('onComplete', () => dispatchEvent(new Event('intro-done')));
  const img = CV.querySelector('.cv-pic__box img');
  tl.from(img, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'osmo' }, CV_N === '3' ? 0 : .4)
    .from(img, { scale: 1.12, duration: 1.6, ease: 'osmo' }, CV_N === '3' ? 0 : .4)
    .from('.logo__copy', { x: (i) => -i * 6.8 * unit(), duration: .9, ease: 'osmo', stagger: .06 }, .6)
    .from('.logo', { autoAlpha: 0, duration: .5, ease: 'power2.out' }, .6);
  if (CV_N === '1') tl.from('.cv1__name', { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .06 }, .2);
  if (CV_N === '2') tl.from('.cv2__w', { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .08 }, .2);
  if (CV_N === '3') {
    gsap.set('.cv3__plate', { transition: 'none' });
    tl.from('.cv3__plate', { yPercent: 100, duration: 1, ease: 'osmo' }, .5);
    const split = SplitText.create('.cv3__title', { type: 'words', mask: 'words', wordsClass: 'sw' });
    tl.from(split.words, { y: FLOAT.y * 2, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', onComplete: () => unmask(split) }, .9);
  }
  tl.from('[data-cv-up]', { y: FLOAT.y, rotate: FLOAT.rot, autoAlpha: 0, duration: FLOAT.dur, ease: 'float', stagger: .05 }, .8);
  document.querySelectorAll('[data-cv-float]').forEach((el, i) => tl.add(floatWords(el, false), .9 + i * .1));
  gsap.set('.cta', { transition: 'none' });
  tl.from('.cta', { yPercent: 100, duration: 1, ease: 'osmo', clearProps: 'transform,transition' }, 1.1);
}
