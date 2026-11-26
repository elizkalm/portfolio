// Первый экран: имя собирается вокруг фото.
// Механика и все числа — reference/kalkbrenner-hero/MECHANIC.md

gsap.registerPlugin(CustomEase);

// ===== Числа движения =====
CustomEase.create("osmo", "0.625, 0.05, 0, 1");      // кривая по умолчанию у оригинала («Свои кривые»)
gsap.defaults({ ease: "osmo", duration: 0.6 });       // длительность по умолчанию у оригинала

const MOTION = {
  imgStart: 0.6,        // фото стартует, с («Движение элементов»)
  imgDuration: 1.4,     // фото сжимается в окошко, с
  wordsDelay: 0.2,      // слова — через 0,2 с после старта фото
  wordsDuration: 1.2,   // слова влетают, с
  settleDuration: 1,    // финальная сборка: слова, фото, меню, с
  cycleSeconds: 1,      // смена фото в окошке, раз в N с («Смена состояний фото»)
  // размер фото на старте и общий сдвиг строки в середине: компьютер / узкий экран (≤767 px), «На узком экране»
  wide:   { w: 1.05, h: 1.05, xMid: 0.15 },
  narrow: { w: 1.2,  h: 1.0,  xMid: 0 },      // на телефоне имя в две строки: слова сразу встают на место, без сдвига строки
  // наше, пересчитано под длину наших слов (у оригинала проценты подобраны под «Paul» и «Kalkbrenner»):
  // фото стартует по центру экрана; слова — сразу за краями экрана; в середине вся строка сдвинута на xMid,
  // поэтому слова и фото идут вместе и не наезжают друг на друга
  edgeGap: 0.04,        // зазор за краем экрана, доля ширины окна
  btmShift: 24,         // наше: нижняя строка поднимается на 24 px вместе с меню (решение для переноса)
};

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const hero = document.querySelector("[data-hero]");
const hold = hero.querySelector("[data-img-wrap]");
const words = hero.querySelectorAll("[data-word]");
const nav = document.querySelector("[data-nav]");
const btm = hero.querySelector("[data-hero-btm]");

// ===== Вступление =====
let intro;
function playIntro() {
  intro?.kill();
  gsap.set([hold, ...words, btm], { clearProps: "all" });
  gsap.set(nav, { clearProps: "transform" });
  if (reduce.matches) { gsap.set(hero, { opacity: 1 }); return; }   // «меньше движения»: строка сразу собрана

  const p = window.matchMedia("(max-width: 1100px)").matches ? MOTION.narrow : MOTION.wide;   // телефон и планшет: имя в две строки
  const vw = innerWidth, vh = innerHeight;
  const slot = hold.parentElement.getBoundingClientRect();
  const w0 = words[0].getBoundingClientRect(), w1 = words[1].getBoundingClientRect();
  // сдвиг строки в середине — не больше запаса справа: когда фамилия встречается с фото, она целиком на экране (Лиза, 26.11)
  const xMid = Math.max(0, Math.min(vw * p.xMid, vw - w1.right - vw * MOTION.edgeGap));
  intro = gsap.timeline()
    .set(hero, { opacity: 1 })
    .fromTo(hold, { width: vw * p.w, height: vh * p.h, x: (vw - vw * p.w) / 2 - slot.left, y: (vh - vh * p.h) / 2 - slot.top },
      { width: "100%", height: "100%", x: xMid, y: 0, duration: MOTION.imgDuration }, MOTION.imgStart)
    .fromTo(words[0], { x: -w0.right - vw * MOTION.edgeGap }, { x: xMid, duration: MOTION.wordsDuration }, `<+=${MOTION.wordsDelay}`)
    .fromTo(words[1], { x: vw - w1.left + vw * MOTION.edgeGap }, { x: xMid, duration: MOTION.wordsDuration }, "<")
    .to(words, { x: 0, duration: MOTION.settleDuration })
    .to(hold, { x: 0, duration: MOTION.settleDuration }, "<")
    .fromTo(nav, { yPercent: -200 }, { yPercent: 0, clearProps: "transform", duration: MOTION.settleDuration }, "<")   // ширину меню ведёт nav.js — её не сбрасываем
    .fromTo(btm, { y: MOTION.btmShift, autoAlpha: 0 }, { y: 0, autoAlpha: 1, clearProps: "all", duration: MOTION.settleDuration }, "<");
}
document.fonts.ready.then(playIntro);   // как у оригинала: ждём шрифты, иначе слова измерятся не той ширины

// ===== Смена фото в окошке =====
const items = [...hold.querySelectorAll("[data-cycle-item]")];
let current = 0, timer = null;
items.forEach((el, i) => el.setAttribute("data-cycle-item", i === 0 ? "active" : "not-active"));
function next() {
  const prev = current;
  current = (current + 1) % items.length;
  items[prev].setAttribute("data-cycle-item", "previous");
  if (items.length > 2) setTimeout(() => items[prev].setAttribute("data-cycle-item", "not-active"), MOTION.cycleSeconds * 1000);
  items[current].setAttribute("data-cycle-item", "active");
}
if (items.length > 1) {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !timer) timer = setInterval(next, MOTION.cycleSeconds * 1000);
    else if (!e.isIntersecting) { clearInterval(timer); timer = null; }
  }, { threshold: 0 }).observe(hold);
}
if (reduce.matches) items.forEach(el => el.style.transition = "none");   // наше: при «меньше движения» фото меняются без проявления

// ===== Переключатель стилей (служебный) =====
document.querySelectorAll("[data-set-style]").forEach(b => b.addEventListener("click", () => {
  document.documentElement.dataset.style = b.dataset.setStyle;
  document.documentElement.toggleAttribute("data-air", b.hasAttribute("data-air"));
  document.querySelectorAll("[data-set-style]").forEach(x => x.setAttribute("aria-pressed", x === b));
  if (window.ScrollTrigger) ScrollTrigger.refresh();   // отступы блоков поменялись — пересчитать пороги появления
}));
document.querySelector("[data-replay]")?.addEventListener("click", () => { scrollTo(0, 0); playIntro(); });
