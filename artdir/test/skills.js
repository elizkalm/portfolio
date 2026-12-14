/* Тест (Лиза 14.12): «Навыки» на телефоне — 5 вариантов по группам. Падение плашек — та же физика, что на сайте (mockup.js, skills()) */
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FALL = { g: 3400, rest: .34, spring: 170, damp: 14, gap: .045, strongAt: 1.25, strongStep: .22 };   // как на сайте
const unit = () => parseFloat(document.documentElement.style.getPropertyValue('--u')) || 1;
const $ = (s, r = document) => r.querySelector(s);

// группы — как стоят кучками на компьютере (Figma 243:733); подписи групп в варианте 3 — мои, их можно переименовать
const KEY = ['Визуальные концепции', 'Дизайн-системы', 'Защита концепции перед основателями'];
const G = {
  brand: { cap: 'Бренд', rows: [['Знак и логотип', 'Фирменный стиль'], ['Брендбук', 'Дизайн pitch deck']] },
  lead: { cap: 'Арт-дирекшн и команда', rows: [['ТЗ и приёмка 3D, иллюстраций, моушна'], ['Работа с подрядчиками', 'Поиск апсейла'], ['Дизайн-ревью и работа с командой'], ['Планирование этапов под бюджет']] },
  tools: { cap: 'Инструменты', rows: [['Figma', 'Пакет Adobe'], ['Tilda', 'Webflow']] },
  ui: { cap: 'Интерфейсы', rows: [['Веб-дизайн и интерфейсы'], ['Мобильные приложения'], ['Информационная архитектура'], ['Прототипы и юзабилити-тесты']] },
  ai: { cap: 'Нейросети', rows: [['Claude Code', 'Nano Banana'], ['Midjourney', 'Kling', 'Recraft']] },
};
const VARIANTS = {
  1: ['Россыпь, как на компьютере', 'Группы идут сверху вниз в том же порядке, что на компьютере, и так же прижаты то влево, то вправо, то к центру. Строки внутри группы сдвинуты лесенкой. Три главных навыка стоят отдельно между группами.'],
  2: ['Группы подряд', 'Сначала три главных навыка, потом группы одна за другой. Внутри группы плашки идут потоком, между группами воздух втрое больше — группы читаются без подписей.'],
  3: ['Группы с подписями', 'То же, что вариант 2, но у каждой группы серая подпись. Названия групп придумала я — их можно поменять.'],
  4: ['Ленты', 'Каждая группа — одна строка. Длинные строки не помещаются в экран и едут вбок вместе с прокруткой, соседние — в разные стороны. Блок получается низким.'],
  5: ['Главное крупно', 'Три главных навыка — большими плашками лесенкой. Остальное мелкими плашками потоком под ними, группы разделены воздухом.'],
};
const v = Math.min(5, Math.max(1, parseInt(new URLSearchParams(location.search).get('v'), 10) || 1));
document.body.classList.add('v' + v);
$('[data-title]').textContent = `Вариант ${v}. ${VARIANTS[v][0]}`;
$('[data-text]').textContent = VARIANTS[v][1];
document.querySelectorAll('.vhead__nav a').forEach((a, k) => a.classList.toggle('is-on', k + 1 === v));
$('[data-end]').textContent = `Это вариант ${v} из 5 — «${VARIANTS[v][0]}».`;
const nx = v % 5 + 1; $('[data-next]').href = `?v=${nx}`; $('[data-next]').textContent = `Вариант ${nx} →`;
$('.vend__top').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); });

/* разметка: grp(тип, строки[, сдвиги строк]) */
const chip = (t, key) => `<span class="chip"${key ? ' data-strong' : ''}>${t}</span>`;
const grp = (cls, rows, ins = [], key = false) => `<div class="grp ${cls}">${rows.map((r, k) => `<div class="row" style="--in: ${ins[k] || 0}">${r.map((t) => chip(t, key)).join('')}</div>`).join('')}</div>`;
const cap = (t) => `<p class="skcap">${t}</p>`;
const order = ['brand', 'lead', 'tools', 'ui', 'ai'];
let html = '';
if (v === 1) html = [   // порядок и стороны — как на компьютере сверху вниз; сдвиги строк — уменьшенные сдвиги с компьютера
  grp('grp--c', [[KEY[0]]], [0], true),
  grp('grp--r', G.brand.rows, [26, 0]),
  grp('grp--l', G.lead.rows, [16, 0, 22, 8]),
  grp('grp--c', [[KEY[1]]], [-30], true),
  grp('grp--r', G.tools.rows, [0, 20]),
  grp('grp--l', G.ui.rows, [44, 110, 0, 56]),
  grp('grp--r', G.ai.rows, [22, 0]),
  grp('grp--l', [[KEY[2]]], [20], true),
].join('');
if (v === 2 || v === 4) html = grp('grp--key', [KEY], [], true) + order.map((g) => grp('', G[g].rows)).join('');
if (v === 3) html = cap('Главное') + grp('grp--key', [KEY], [], true) + order.map((g) => cap(G[g].cap) + grp('', G[g].rows)).join('');
if (v === 5) html = grp('grp--key', KEY.map((t) => [t]), [0, 40, 14], true) + order.map((g) => grp('grp--rest', G[g].rows)).join('');
const list = $('[data-list]');
list.innerHTML = html;

/* падение — как на сайте: сначала обычные плашки сверху вниз, главные — последними; стартуют выше верха списка (их там не видно) */
const all = [...list.querySelectorAll('.chip')];
const chips = [...all.filter((c) => !c.hasAttribute('data-strong')), ...all.filter((c) => c.hasAttribute('data-strong'))];
const n = chips.length, rnd = gsap.utils.random;
let st = null, running = false, last = 0, played = false;
const step = (now) => {
  const u = unit(), g = FALL.g * u;
  const dt = Math.max(0, Math.min(.033, (now - last) / 1000)); last = now;
  let alive = false;
  chips.forEach((c, k) => {
    const s = st[k]; if (s.done) return; alive = true; s.t += dt; if (s.t < s.t0) return;
    s.vy += g * dt; s.y += s.vy * dt;
    if (s.y >= 0 && s.vy >= 0) { s.y = 0; s.vy = Math.abs(s.vy) > 150 * u ? -s.vy * FALL.rest : 0; if (!s.hit) s.vr += -s.rot * 3; s.hit = true; }
    if (!s.hit) s.rot += s.vr * dt;
    else { s.vr += (-FALL.spring * s.rot - FALL.damp * s.vr) * dt; s.rot += s.vr * dt; }
    if (s.hit && s.y === 0 && s.vy === 0 && Math.abs(s.rot) < .1 && Math.abs(s.vr) < 2) { s.done = true; s.rot = 0; }
    c.style.transform = s.done ? '' : `translateY(${s.y}px) rotate(${s.rot}deg)`;
  });
  if (alive) requestAnimationFrame(step); else running = false;
};
const play = () => {
  if (reduce) { chips.forEach((c) => { c.style.visibility = 'visible'; }); return; }
  played = true;
  const u = unit(), top = list.getBoundingClientRect().top;
  chips.forEach((c) => { c.style.transform = ''; });
  st = chips.map((c, k) => {
    const strong = c.hasAttribute('data-strong'), r = c.getBoundingClientRect();
    return { y: -(r.bottom - top) - r.height - rnd(0, 200) * u, vy: 0, rot: rnd(-32, 32), vr: rnd(-90, 90), t: 0,
      t0: strong ? FALL.strongAt + (k - n + 3) * FALL.strongStep : k * FALL.gap + rnd(0, .12), hit: false, done: false };
  });
  chips.forEach((c, k) => { c.style.transform = `translateY(${st[k].y}px) rotate(${st[k].rot}deg)`; c.style.visibility = 'visible'; });
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
};
$('[data-again]').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: $('.sk').getBoundingClientRect().top + scrollY - 40 * unit(), behavior: 'smooth' }); setTimeout(play, 600); });

/* 4: ленты едут вбок вместе с прокруткой, пока блок проходит экран; короткая строка (влезает целиком) стоит */
if (v === 4) {
  const rows = [...list.querySelectorAll('.grp')];
  const shift = () => rows.forEach((r, k) => {
    const over = Math.max(0, r.scrollWidth - list.clientWidth);
    r._from = k % 2 ? -over : 0; r._to = k % 2 ? 0 : -over;
  });
  shift(); ScrollTrigger.addEventListener('refreshInit', shift);
  ScrollTrigger.create({ trigger: '.sk', start: 'top bottom', end: 'bottom top', onUpdate: (self) => rows.forEach((r) => { r.style.transform = `translateX(${r._from + (r._to - r._from) * self.progress}px)`; }),
    onRefresh: (self) => rows.forEach((r) => { r.style.transform = `translateX(${r._from + (r._to - r._from) * self.progress}px)`; }) });
}

document.fonts.ready.then(() => {
  ScrollTrigger.refresh();
  ScrollTrigger.create({ trigger: list, start: 'top 70%', once: true, onEnter: play, onLeave: () => { if (!played) play(); } });
});
