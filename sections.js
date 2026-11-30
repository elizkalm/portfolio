// Блоки после первого экрана: появление при прокрутке и смена кейса в «Работах».
// Числа — reference/kalkbrenner-archive/MECHANIC.md. Подключается и на главной, и на странице кейса.

gsap.registerPlugin(ScrollTrigger, SplitText);

const SECT = {
  // появление — та же манера, что смена текста в кейсах: строки выезжают из-под маски
  lineFrom: 110,         // строка стартует на 110% ниже своей маски
  inDuration: 0.6,       // выезд строки / шторки, с
  inSpread: 0.2,         // все строки одного текста распределены на 0,2 с
  groupStagger: 0.06,    // наше: шаг между соседями в группе (у оригинала 0,05 — на шторках чуть растянули)
  revealStart: "top 85%",// наше: порог чуть раньше оригинальных 80%, чтобы текст у нижней кромки не ждал
  inEase: "power3.inOut",
  riseY: 24,             // наше: мягкий подъём всего, что не картинка и не строка текста, px
  riseDuration: 0.7,
  // счётчик и смена кейса
  odoDuration: 0.8,      // барабан цифр, с
  odoDigitStagger: 0.04, // задержка между цифрами справа налево, с
  outDuration: 0.5,      // старый текст уходит вверх, с
  outStagger: 0.01,
  fadeOut: 0.4,          // старый кадр гаснет, с
  fadeIn: 0.4,           // новый кадр проявляется, с
  fadeInAt: 0.15,        // ... через 0,15 с после клика
};
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const trig = (el, start) => ({ trigger: el, start: start || SECT.revealStart, once: true });
// шторка: элемент открывается снизу вверх и чуть приподнимается — как строка из-под маски
const curtain = { clipPath: "inset(100% 0% 0% 0%)", yPercent: 12 };
const open = { clipPath: "inset(0% 0% 0% 0%)", yPercent: 0, duration: SECT.inDuration, ease: SECT.inEase, clearProps: "clipPath,transform" };
// шторка уместна только там, где «открывается» картинка (Лиза, 25.11); номера, плашки, строки и кнопки просто мягко поднимаются
const onPhone = window.matchMedia("(max-width: 1100px)").matches;   // телефон и планшет: фото во всю ширину
const isPicture = el => el.matches("figure, .work__stage");
const low = { y: SECT.riseY, autoAlpha: 0 };
const risen = { y: 0, autoAlpha: 1, duration: SECT.riseDuration, ease: "power3.out", clearProps: "transform,opacity,visibility" };
// на телефоне шторка на крупном фото выглядит рывком — там фото поднимается мягко и дольше остальных
const inFrom = el => (!isPicture(el) ? [low, risen] : onPhone ? [{ y: 36, autoAlpha: 0 }, { ...risen, duration: 1.2, ease: "power2.out" }] : [curtain, open]);

// маска строки чуть ниже самой строки: иначе у «р», «у», «ц» срезаются хвостики; лишняя высота возвращена отрицательным полем
// reduceWhiteSpace: false — иначе SplitText заменяет неразрывные пробелы обычными, и предлоги снова повисают (30.11)
const keepTails = masks => masks.forEach(m => { m.style.paddingBottom = ".12em"; m.style.marginBottom = "-.12em"; });

// Крупная фраза с фото посреди строки — строки считаем сами. SplitText делит по верхнему краю, а у фото он ниже,
// чем у букв: фото уезжало отдельной строкой (телефон, 30.11). Здесь слова и фото группируются по середине.
// После появления разметка возвращается как была — дальше строки переносит сам браузер.
function phraseIn(el) {
  const nodes = [];   // текст — на слова (неразрывный пробел слово не рвёт), элементы остаются целыми
  [...el.childNodes].forEach(n => {
    if (n.nodeType !== 3) return nodes.push(n);
    n.textContent.split(/([ \t\r\n]+)/).forEach(part => {
      if (!part) return;
      if (/^[ \t\r\n]+$/.test(part)) return nodes.push(document.createTextNode(" "));
      const w = document.createElement("span"); w.textContent = part; nodes.push(w);
    });
  });
  const unwrap = () => el.replaceChildren(...nodes);
  const wrap = () => {
    unwrap();
    const rows = [];
    nodes.forEach((n, i) => {
      if (n.nodeType !== 1 || n.tagName === "BR") return;
      const r = n.getBoundingClientRect(); if (!r.height) return;   // скрытое фото другой ширины экрана
      const mid = (r.top + r.bottom) / 2, row = rows[rows.length - 1];
      if (row && Math.abs(mid - row.mid) < r.height / 2) row.to = i; else rows.push({ mid, from: i, to: i });
    });
    const lines = rows.map(({ from, to }) => {
      const mask = document.createElement("div"), line = document.createElement("div");
      line.style.whiteSpace = "nowrap"; line.append(...nodes.slice(from, to + 1)); mask.append(line); return line;
    });
    el.replaceChildren(...lines.map(l => l.parentNode));
    lines.forEach(l => (l.parentNode.style.overflow = "hidden")); keepTails(lines.map(l => l.parentNode));
    return lines;
  };
  let tween, w = innerWidth;
  const play = () => (tween = gsap.from(wrap(), { yPercent: SECT.lineFrom, duration: SECT.inDuration, ease: SECT.inEase,
    stagger: { amount: SECT.inSpread }, scrollTrigger: trig(el), onComplete: unwrap }));
  play();
  // ширина поменялась до появления (поворот телефона) — пересчитать строки
  addEventListener("resize", () => {
    if (innerWidth === w || tween.progress() > 0) return; w = innerWidth;
    tween.scrollTrigger?.kill(); tween.kill(); play();
  });
}

// ===== Появление при прокрутке =====
document.fonts.ready.then(() => {
  const ready = () => document.documentElement.classList.add("is-ready");   // начальные положения заданы — можно показывать
  if (reduceMotion) { ready(); return; }
  // тексты — по строкам
  gsap.utils.toArray('[data-reveal="lines"]').forEach(el => {
    const { lines, masks } = SplitText.create(el, { type: "lines", mask: "lines", reduceWhiteSpace: false });
    keepTails(masks);
    gsap.from(lines, { yPercent: SECT.lineFrom, duration: SECT.inDuration, ease: SECT.inEase,
      stagger: { amount: SECT.inSpread }, scrollTrigger: trig(el) });
  });
  gsap.utils.toArray('[data-reveal="phrase"]').forEach(phraseIn);
  // картинки — шторкой, плашки и счётчик — мягким подъёмом
  gsap.utils.toArray('[data-reveal]:not([data-reveal="lines"]):not([data-reveal="phrase"])').forEach(el => {
    const [a, b] = inFrom(el);
    gsap.fromTo(el, a, { ...b, scrollTrigger: trig(el) });
  });
  // группы (строки списков, миниатюры, кнопки контактов) — по очереди
  gsap.utils.toArray("[data-reveal-group]").forEach(group => {
    const [a, b] = inFrom(group.children[0]);
    gsap.fromTo(group.children, a, { ...b, stagger: SECT.groupStagger, scrollTrigger: trig(group, group.dataset.start) });
  });
  ready();
});

// ===== Одометр =====
function odometer(el) {
  const digits = el.textContent.trim().split("");
  el.textContent = "";
  el.setAttribute("aria-label", digits.join(""));
  const rolls = digits.map(d => {
    const col = document.createElement("span"); col.className = "odo__col";
    const roll = document.createElement("span"); roll.className = "odo__roll"; roll.setAttribute("aria-hidden", "true");
    roll.innerHTML = "0123456789".split("").map(n => `<span>${n}</span>`).join("");
    col.append(roll); el.append(col);
    gsap.set(roll, { yPercent: -10 * +d });
    return roll;
  });
  return value => {
    const s = String(value).padStart(rolls.length, "0");
    el.setAttribute("aria-label", s);
    s.split("").forEach((d, i) => {
      const fromRight = rolls.length - 1 - i;
      gsap.to(rolls[i], { yPercent: -10 * +d, duration: reduceMotion ? 0 : SECT.odoDuration, delay: reduceMotion ? 0 : fromRight * SECT.odoDigitStagger });
    });
  };
}

// ===== Работы: смена кейса =====
const work = document.querySelector("[data-work]");
if (work) {
  const infos = [...work.querySelectorAll("[data-info]")];
  const visuals = [...work.querySelectorAll("[data-visual]")];
  const triggers = [...work.querySelectorAll("[data-trigger]")];
  const caseLink = work.querySelector("[data-case-link]");
  const total = work.querySelector("[data-odo-total]");
  const count = () => triggers.filter(t => t.getClientRects().length).length;   // на телефоне «Скоро» спрятан — его не считаем
  total.textContent = String(count()).padStart(2, "0");
  const setCount = odometer(work.querySelector("[data-odo-count]"));
  const setTotal = odometer(total);

  let lines = [];
  document.fonts.ready.then(() => {
    lines = infos.map(info => { const s = SplitText.create(info.querySelectorAll("p, h3"), { type: "lines", mask: "lines", reduceWhiteSpace: false }); keepTails(s.masks); return s.lines; });
    // первый кейс появляется так же, как потом сменяются остальные
    if (!reduceMotion) gsap.from(lines[0], { yPercent: SECT.lineFrom, duration: SECT.inDuration, ease: SECT.inEase,
      stagger: { amount: SECT.inSpread }, scrollTrigger: trig(infos[0]) });
  });

  // у кейса «скоро» кнопка не ведёт на страницу
  function setLink(i) {
    const locked = infos[i].hasAttribute("data-locked");
    caseLink.toggleAttribute("aria-disabled", locked);
    caseLink.classList.toggle("is-disabled", locked);
    caseLink.textContent = locked ? "Скоро появится" : "Смотреть кейс →";
  }

  let cur = 0, busy = false;
  function show(i) {
    if (busy || i === cur) return;
    triggers.forEach((t, k) => t.classList.toggle("is-active", k === i));
    setCount(i + 1);
    setLink(i);
    if (reduceMotion || !lines.length) {
      infos[cur].classList.remove("is-active"); visuals[cur].classList.remove("is-active");
      infos[i].classList.add("is-active"); visuals[i].classList.add("is-active");
      cur = i; return;
    }
    busy = true;
    const prev = cur;
    gsap.timeline({ defaults: { ease: "power3.inOut" },
      onComplete: () => { infos[prev].classList.remove("is-active"); visuals[prev].classList.remove("is-active"); cur = i; busy = false; } })
      .add(() => {
        infos[i].classList.add("is-active"); visuals[i].classList.add("is-active");
        gsap.set(lines[i], { yPercent: 110 }); gsap.set(visuals[i], { autoAlpha: 0 });
      }, 0)
      .to(lines[prev], { yPercent: -110, stagger: SECT.outStagger, duration: SECT.outDuration }, 0)
      .to(visuals[prev], { autoAlpha: 0, duration: SECT.fadeOut }, 0)
      .to(visuals[i], { autoAlpha: 1, duration: SECT.fadeIn }, SECT.fadeInAt)
      .to(lines[i], { yPercent: 0, stagger: { amount: SECT.inSpread }, duration: SECT.inDuration }, ">")
      .set(lines[prev], { yPercent: 0 });
  }
  triggers.forEach((t, k) => t.addEventListener("click", () => show(k)));
  window.matchMedia("(max-width: 767.98px)").addEventListener("change", () => { setTotal(count()); if (cur >= count()) show(0); });
  // кейсы листаются и пальцем по картинке
  const stage = work.querySelector(".work__stage");
  let from = null;
  stage.addEventListener("touchstart", e => { from = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.3) return;   // это прокрутка страницы, а не свайп
    const n = count();
    show((cur + (dx < 0 ? 1 : n - 1)) % n);
  }, { passive: true });
  caseLink.addEventListener("click", e => { if (caseLink.classList.contains("is-disabled")) e.preventDefault(); });
}

// ===== Опыт: точка на линии = место работы. Год крутится одометром, содержимое сменяется; плюс раскрывает один проект =====
const exp = document.querySelector("[data-exp]");
if (exp) {
  const tabs = [...exp.querySelectorAll("[data-exp-tab]")];
  const panels = [...exp.querySelectorAll("[data-exp-panel]")];
  const setYear = odometer(exp.querySelector("[data-exp-year]"));
  const when = exp.querySelector("[data-exp-when]");   // даты стоят под крупным годом
  const closeAll = root => root.querySelectorAll(".exp__proj.is-open").forEach(x => { x.classList.remove("is-open"); x.querySelector(".exp__p").setAttribute("aria-expanded", "false"); });
  let cur = 0, tl;
  function showPlace(i) {
    if (i === cur) return;
    const prev = cur; cur = i;
    tabs.forEach((t, k) => { t.classList.toggle("is-active", k === i); t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    tabs[i].scrollIntoView({ block: "nearest", inline: "center", behavior: reduceMotion ? "auto" : "smooth" });
    setYear(tabs[i].dataset.expTab);
    tl?.progress(1);                                   // быстрый клик: прошлая смена сразу доигрывает
    const swap = () => { closeAll(panels[prev]); panels[prev].classList.remove("is-active"); panels[i].classList.add("is-active"); gsap.set(panels[prev], { clearProps: "all" }); when.textContent = tabs[i].dataset.when; ScrollTrigger.refresh(); };
    if (reduceMotion) { swap(); return; }
    tl = gsap.timeline()
      .to([panels[prev], when], { autoAlpha: 0, y: -12, duration: 0.25, ease: "power2.in" })
      .add(swap)
      .fromTo(when, low, { ...risen, duration: 0.6 })
      .fromTo(panels[i].querySelectorAll(".exp__top, .exp__about, .exp__proj"), low, { ...risen, duration: 0.6, stagger: 0.05 }, "<");
  }
  tabs.forEach((t, k) => {
    t.addEventListener("click", () => showPlace(k));
    t.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
      e.preventDefault();
      const n = (k + d + tabs.length) % tabs.length; showPlace(n); tabs[n].focus({ preventScroll: true });
    });
  });
  exp.addEventListener("click", e => {
    const b = e.target.closest(".exp__p"); if (!b) return;
    const art = b.closest(".exp__proj"), was = art.classList.contains("is-open");
    closeAll(exp);                                     // открыт только один проект
    art.classList.toggle("is-open", !was); b.setAttribute("aria-expanded", String(!was));
  });
  exp.addEventListener("transitionend", e => { if (e.propertyName === "grid-template-rows") ScrollTrigger.refresh(); });   // высота страницы изменилась
}

// ===== Пятно: горит на первом экране и у контактов, в середине страницы гаснет, чтобы не ложиться под текст и линии =====
const rootEl = document.documentElement;
if (rootEl.hasAttribute("data-glow")) {
  const zones = [...document.querySelectorAll("[data-hero], #contacts")];
  const glow = () => {
    const mid = innerHeight * 0.55;
    const end = zones.length && scrollY + innerHeight > document.documentElement.scrollHeight - 120;   // самый низ страницы — контакты
    const on = end || (zones.length ? zones.some(z => { const r = z.getBoundingClientRect(); return r.top < mid && r.bottom > mid; }) : scrollY < innerHeight * 0.35);
    rootEl.dataset.glow = on ? "on" : "off";
  };
  addEventListener("scroll", glow, { passive: true }); addEventListener("resize", glow); glow();
}

// ===== Навыки: на телефоне группы раскрываются строками, открыта одна; на компьютере всё видно сразу =====
{
  const mq = window.matchMedia("(max-width: 767.98px)");
  const cols = [...document.querySelectorAll(".skills__col")].filter(x => x.querySelector(".skills__btn"));
  const sync = () => cols.forEach(x => { const b = x.querySelector(".skills__btn"); b.tabIndex = mq.matches ? 0 : -1; b.setAttribute("aria-expanded", String(!mq.matches || x.classList.contains("is-open"))); });
  cols.forEach(x => x.querySelector(".skills__btn").addEventListener("click", () => {
    const was = x.classList.contains("is-open");
    cols.forEach(y => y.classList.remove("is-open"));
    x.classList.toggle("is-open", !was);
    sync();
  }));
  document.querySelector(".skills__cols")?.addEventListener("transitionend", e => { if (e.propertyName === "grid-template-rows") ScrollTrigger.refresh(); });
  mq.addEventListener("change", sync);
  sync();
}
