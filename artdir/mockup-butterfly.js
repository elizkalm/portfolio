// mockup-butterfly.js — объёмная бабочка для mockup.html (Лиза 09.12: «полный, давай»).
// Перенос бабочки черновика draft3-butterfly.js: сидит на первом экране на месте картинки из макета (.hero__sticker),
// взлетает и сопровождает зрителя по разделам, при возврате наверх садится обратно.
// Механика и числа полёта — из reference/chande-butterfly/MECHANIC.md (как в черновике, без изменений).
// Решения Лизы (30.11, в силе): при «меньше движения» бабочки нет; с 14.12 и на телефоне — там она садится на свободные места (SPOTS), на планшете её нет;
// прежнее «только компьютер» отменено; при «меньше движения» бабочки нет —
// остаётся картинка; размер — по макету (в гнезде и в полёте одинаковый); тень на всех разделах; бабочка под меню и кнопкой.
// Рисует three.js r185 (vendor/three, MIT). На компьютере картинки-бабочки нет — сразу объёмная (10.12).
// Обычный скрипт, не модуль (11.12): Лиза открывает mockup.html файлом, а Chrome не грузит модули со страницы-файла.
// Поэтому three — vendor/three/three.classic.min.js (execution/three-classic.cjs), картинка крыльев — строкой в assets/mockup/butterfly-3d.data.js.
(() => {
"use strict";

// ===== Числа движения. Px полёта заданы на ширине окна 1920 и масштабируются u = innerWidth / 1920 (как у оригинала) =====
const MOTION = {
  base: 1920,            // ширина, на которой заданы px полёта                               — карточка, «Сокращения»
  speed: 520,            // макс. скорость, px/с @1920                                         — CONFIG.speed
  steer: 2.4,            // подруливание: скорость_хочу = min(vmax, d·steer), ускорение ×steer  — CONFIG.steer
  wander: 70,            // радиус кружения вокруг точки раздела, px@1920                      — CONFIG.wander
  flap: 1.1,             // взмахов в секунду в полёте                                          — CONFIG.flap
  flapBoost: 0.4,        // +40 % частоты на макс. скорости                                     — flyer:598
  holdIn: 1.2,           // сколько секунд просидеть на виду до вылета                          — CONFIG.holdIn
  shadow: 0.22,          // непрозрачность тени                                                 — CONFIG.shadow
  releaseAt: 0.35,       // вылет по прокрутке: низ гнезда выше 35 % окна                       — flyer:680
  kickX: 160, kickY: 220,// толчок при вылете, px/с @1920 (вперёд по курсу и вверх)             — flyer:307–308
  headingRate: 6,        // курс догоняет направление полёта: 1 − e^(−6·dt)                     — flyer:564
  headingMinSpeed: 12,   // курс меняется только быстрее 12 px/с @1920                          — flyer:560
  rollGain: 0.25,        // крен = −0,25 × скорость поворота (рад/с)                            — flyer:568
  rollMax: 0.6,          // предел крена, рад (≈34°)                                             — flyer:568
  rollRate: 5,           // сглаживание крена: 1 − e^(−5·dt)                                     — flyer:568
  fadeRate: 4,           // проявление: 1 − e^(−4·dt)                                             — flyer:595
  ampRate: 6,            // амплитуда взмаха догоняет цель: 1 − e^(−6·dt)                         — flyer:622
  perchSnap: 10,         // ближе 10 px@1920 к гнезду — садится                                   — flyer:546
  perchHeadingRate: 5,   // сидя курс доворачивается к курсу гнезда: 1 − e^(−5·dt)               — flyer:555
  perchAmp: 0.15,        // сидя крылья почти плоско                                             — CONFIG.posterPerch.flat
  perchRest: 0.35,       // сидя покачивание крыльями, Гц                                        — CONFIG.perch.rest
  perchGap: 4,           // сидя взмах раз в gap·(0,5…1,5) с                                     — CONFIG.perch.gap
  perchFlapRate: 1.3,    // сидя взмах с частотой flap·1,3                                       — flyer:604
  perchFlapAmp: 0.75,    // … и амплитудой 0,75                                                  — flyer:608
  perchTwoFlaps: 0.35,   // вероятность двух взмахов подряд                                      — flyer:602
  firstFlap: [1.5, 2],   // первый взмах после посадки через 1,5 + (0…2) с                       — flyer:620
  wingUp: 0.42,          // доля цикла на подъём крыла (вниз — 0,58)                             — flyer:174
  wingMin: -0.12,        // угол крыла внизу, рад; вверху −0,12 + 1,15 = 1,03 рад                  — flyer:176
  wingRange: 1.15,
  wingRest: 0.1,         // угол, к которому стремится крыло при амплитуде < 1, рад               — flyer:176
  bob: 0.06,             // покачивание тела вверх-вниз: (0,5 − k)·размах·0,06                    — flyer:636
  dtMax: 0.05,           // кадр не длиннее 0,05 с                                                — flyer:459
  dprMax: 1.5,           // плотность пикселей canvas не выше 1,5                                 — flyer:234
  box: 2.6, boxStep: 64, boxMin: 128,  // холст: сторона 2,6 размаха, шаг 64 px, не меньше 128     — flyer:262
};

// ===== Гнездо — картинка первого экрана из макета (.hero__sticker, кадр Figma 243:323) =====
// В стилях: рамка 134.652 × 93.671 ед. повёрнута на −60° вокруг левого верхнего угла; внутри картинка 414×626 px
// шириной 134.652 ед. (0.325246 ед. на px), сдвинута вверх на 109.934 ед. — видна нижняя бабочка.
// Текстура крыльев — вырезка 344×234 из той же картинки от (48; 354): тело бабочки ровно по центру (ось симметрии
// x = 220.5 px по замеру прозрачности), голова вверх. Центр вырезки (220; 471) в осях рамки — (71.554; 43.258) ед.;
// туда ставим невидимую метку, браузер сам довернёт её на −60° и повезёт вместе с первым экраном.
const NEST = {
  sel: ".hero__sticker",
  x: 71.554, y: 43.258,                         // центр бабочки в осях рамки, ед.
  heading: -Math.PI / 2 - (60 * Math.PI) / 180, // голова вверх, повёрнута против часовой на 60° (rotate(-60deg))
  span: 344 * 0.325246,                         // ширина текстуры = размах, ед. (111.9)
};

// Точки разделов — доли окна (x слева, y сверху), как CONFIG.pos у оригинала. Подобраны расчётом (09.12):
// для каждой точки окна — сколько текста, картинок и плашек проезжает под бабочкой с кружением, пока раздел
// в середине экрана; окна 1440×900, 1887×864, 1280×720, берётся худшее. Среди почти лучших — ближайшая к прежней точке.
// В скобках — доля перекрытия: в «Опыте» карточки во всю ширину, 13 % — меньше не бывает.
const POINTS = {
  top:        { x: 0.92, y: 0.44, w: 0.6 },  // справа под гнездом, правее надписи «digital designer» (0 %)
  about:      { x: 0.42, y: 0.20, w: 0.6 },  // над абзацем, между заголовком и «70+» (1 %)
  experience: { x: 0.54, y: 0.22, w: 0.6 },  // над шапками карточек, посередине (13 %)
  skills:     { x: 0.58, y: 0.88, w: 0.6 },  // под облаком плашек (8 %)
};
// Узкий экран (Лиза 14.12, вариант 2): точки разделов не годятся — текст во всю ширину. Бабочка садится на свободные места и едет
// вместе со страницей, как в гнезде. Места — центр сидящей бабочки в ед. макета (--u) от левого верхнего угла блока; подобраны расчётом
// на 390: прямоугольник 60×50 (бабочка с тенью) без текста, картинок и плашек с запасом 6 px. a — наклон от «головой вверх», °.
// Место годится, когда оно на экране и его ничто не накрывает (следующая карточка, кнопка «Резюме», меню, падающая плашка) — проверка касанием точек.
// Свободного места на экране нет — бабочка улетает за край окна в сторону прокрутки; тёмные блоки — как на компьютере.
const SPOTS = [
  { sel: "#about", x: 340, y: 30, a: -16 },      // справа от «Обо мне»
  { sel: "#about", x: 352, y: 101, a: 12 },      // справа от «70+»
  { sel: "#about", x: 306, y: 553, a: -10 },     // под кнопкой
  { sel: ".card", i: 0, x: 314, y: 541, a: 10 },
  { sel: ".card", i: 1, x: 300, y: 377, a: -12 },
  { sel: ".card", i: 1, x: 286, y: 645, a: 14 }, // нижнее поле карточки — видно, пока она лежит в стопке
  { sel: ".card", i: 2, x: 314, y: 389, a: -14 },
  { sel: ".card", i: 3, x: 314, y: 465, a: 12 },
  { sel: ".card", i: 3, x: 290, y: 645, a: -10 },
  { sel: "#skills", x: 330, y: 29, a: -14 },     // справа от «Навыки»
  { sel: "#skills", x: 354, y: 741, a: 10 },     // у коротких строк плашек
  { sel: "#skills", x: 354, y: 813, a: -12 },
];
const NARROW_SPEED = 2.2;   // узкий экран: полёт быстрее (места в сотнях px друг от друга по прокрутке), ×2,2 к единице оригинала
const NARROW_STEER = 1.7;   // … и подруливание резче: садится за ~1 с, а не плавает над текстом по 2–2,5 с
const SECTIONS = ["top", "works", "about", "experience", "skills", "contacts"];
// Тёмные блоки (Лиза 10.12): в них бабочки нет — тёмный блок как бы ближе к зрителю, бабочка улетает за его край
// и прячется (холст обрезается ровно по краю блока), на светлом блоке вылетает обратно из-за края
const DARK = ["works", "contacts"];

// Картинка: вид сверху, голова вверх, тело по центру; 344×234 (берётся строкой из butterfly-3d.data.js, см. loadThree)
const IMG_ASPECT = 234 / 344;
// Тело-капсула закрывает шов между половинками крыльев. По замеру картинки тёмное тело идёт от головы (−0,003 размаха)
// до конца брюшка (−0,235); толщина ~7 px из 344. Цвет — средний цвет тела на картинке (#280c0c).
const BODY = { color: "#280c0c", radius: 0.011, length: 0.21, x: -0.119, z: 0.011, headR: 0.015, headX: 0.004, headZ: 0.012 };

// Свет — как в черновике (flyer:238–241): общая яркость k такая, чтобы раскрытое крыло показывало цвета картинки как есть
const LIGHT = { hemi: 1.15, sun: 1.6, dir: [-2, 2.2, 1.6] };
LIGHT.k = Math.PI / (LIGHT.hemi + LIGHT.sun * LIGHT.dir[2] / Math.hypot(...LIGHT.dir));

let THREE = null;
const addScript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
// Запуск бабочки (разбор three, WebGL, шейдеры) — один кадр 100–130 мс. Попав на движение интро, он заставлял всё, что едет,
// разом перескочить (Лиза 11.12: «при первой загрузке всё будто сдвигается»; на живом сайте three долетал посреди интро).
// Поэтому: файлы качаются заранее (подсказка в <head> mockup.html, вместе со шрифтами), но выполняются, только пока интро
// не движется. Интро (mockup.js) после шрифтов ждёт, пока файлы скачаются (bf-fetched, до 0,4 с), и тогда — запуска (bf-ready,
// до 1 с). Не дождалось — бабочка запускается после конца интро (mockup.js пишет его время в window.__intro.end)
const THREE_SRC = "vendor/three/three.classic.min.js", TEX_SRC = "assets/mockup/butterfly-3d.data.js";
const signalReady = () => { if (window.__bfReady) return; window.__bfReady = true; dispatchEvent(new Event("bf-ready")); };
const prefetch = (src) => (window.__pre && window.__pre[src]) || new Promise((ok) => { const l = document.createElement("link"); Object.assign(l, { rel: "preload", as: "script", href: src }); l.onload = l.onerror = ok; document.head.append(l); });
const calm = () => new Promise((ok) => { const wait = () => { const I = window.__intro, left = I ? I.end - performance.now() : 0; if (left <= 0) ok(); else setTimeout(wait, Math.min(left, 300) + 30); }; wait(); });   // до старта интро конец неизвестен (Infinity) — переспрашиваем
const loadThree = () => (THREE ? Promise.resolve(THREE) : Promise.all([prefetch(THREE_SRC), prefetch(TEX_SRC)]).then(() => { window.__bfFetched = true; dispatchEvent(new Event("bf-fetched")); }).then(calm)
  .then(() => Promise.all([addScript(THREE_SRC), addScript(TEX_SRC)])).then(() => (THREE = window.THREE)));

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wide = matchMedia("(min-width: 1100px)");   // с той же ширины, где начинается раскладка компьютера (mockup.css); уже — картинка
// планшет (768–1099): бабочки нет, как было до 14.12 — места SPOTS подобраны под телефон, на планшете они попадают на текст (замер 14.12)
const tablet = matchMedia("(min-width: 768px) and (max-width: 1099.98px)");

// ===== Бабочка: плоская картинка, разрезанная по телу на два крыла, крылья машут вокруг оси тела =====
// Оси: размах — Y, тело — X (голова к +X), спина — к камере (+Z). Как у оригинала.
function buildButterfly(onReady) {
  const group = new THREE.Group();
  const tex = new THREE.TextureLoader().load(window.__bfTex, onReady);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, alphaTest: 0.04 });
  Object.assign(mat, { map: tex, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  const half = (sd) => {
    const geo = new THREE.PlaneGeometry(0.5, IMG_ASPECT);
    geo.translate(sd > 0 ? -0.25 : 0.25, 0, 0);
    const uv = geo.attributes.uv;
    const from = sd > 0 ? 0 : 0.5;   // левая или правая половина картинки
    for (let j = 0; j < uv.count; j += 1) uv.setX(j, from + 0.5 * uv.getX(j));
    geo.rotateZ(-Math.PI / 2);
    const pivot = new THREE.Group();
    pivot.add(new THREE.Mesh(geo, mat));
    group.add(pivot);
    return { pivot, sd };
  };
  const wings = [half(1), half(-1)];
  const bodyMat = new THREE.MeshStandardMaterial({ color: BODY.color, roughness: 0.7, transparent: true });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(BODY.radius, BODY.length, 6, 12), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(BODY.x, 0, BODY.z);
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(BODY.headR, 12, 10), bodyMat);
  head.position.set(BODY.headX, 0, BODY.headZ);
  group.add(head);

  let ph = 0;
  // взмах: подъём 42 % цикла, опускание 58 %, сглаженный треугольник; amp < 1 — крылья ближе к плоскости
  function update(dt, rate, amp) {
    ph = (ph + dt * rate) % 1;
    const e = ph < MOTION.wingUp ? ph / MOTION.wingUp : 1 - (ph - MOTION.wingUp) / (1 - MOTION.wingUp);
    const k = e * e * (3 - 2 * e);
    const lift = (MOTION.wingMin + MOTION.wingRange * k) * amp + (1 - amp) * MOTION.wingRest;
    wings.forEach(({ pivot, sd }) => (pivot.rotation.x = sd * lift));
    return k;
  }
  update(0, 0, 1);
  return { group, update, setPhase: (v) => (ph = v), mats: [mat, bodyMat], tex };
}

// ===== Сцена: маленький canvas вокруг бабочки, едет за ней (не на весь экран — так легче, как у оригинала) =====
function makeStage() {
  const canvas = document.createElement("canvas");
  canvas.className = "bfly";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOTION.dprMax));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -1000, 1000);   // в px экрана, y вверх = −y экрана
  scene.add(new THREE.HemisphereLight("#ffffff", "#ffffff", LIGHT.hemi * LIGHT.k));
  const sun = new THREE.DirectionalLight("#ffffff", LIGHT.sun * LIGHT.k);
  sun.position.set(...LIGHT.dir);
  scene.add(sun);
  // тень: радиальный градиент, чёрный в центре → прозрачный
  const sc = document.createElement("canvas");
  sc.width = sc.height = 128;
  const g = sc.getContext("2d");
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(0,0,0,1)");
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const shadowMat = new THREE.MeshBasicMaterial({ opacity: 0, transparent: true, depthWrite: false });
  shadowMat.map = new THREE.CanvasTexture(sc);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
  shadow.renderOrder = -1;
  scene.add(shadow);
  const view = { S: 0, vx: 0, vy: 0 };
  // сторона квадрата — 2,6 размаха, округлённая вверх до шага 64 px, не меньше 128 (меньше перевыделений);
  // квадрат стоит центром на бабочке, двигается transform, камера смотрит ровно в этот квадрат экрана
  const side = (size) => Math.max(MOTION.boxMin, MOTION.boxStep * Math.ceil(size * MOTION.box / MOTION.boxStep));
  const place = (cx, cy, size) => {
    const want = side(size);
    if (view.S !== want) {
      view.S = want;
      renderer.setSize(want, want, false);
      Object.assign(canvas.style, { width: want + "px", height: want + "px" });
    }
    const half = want / 2;
    view.vx = Math.round(cx - half);
    view.vy = Math.round(cy - half);
    Object.assign(camera, { left: view.vx, right: view.vx + want, top: -view.vy, bottom: -view.vy - want });
    camera.updateProjectionMatrix();
    canvas.style.transform = "translate3d(" + view.vx + "px, " + view.vy + "px, 0)";
  };
  return { canvas, renderer, scene, camera, shadow, place, view };
}

// ===== Полёт =====
let live = null;

function mount() {
  destroy();
  if (reduced || tablet.matches) return signalReady();   // бабочки не будет — интро не ждёт
  const sections = SECTIONS.map((key) => ({ key, el: document.getElementById(key) })).filter((o) => o.el);
  const sticker = document.querySelector(NEST.sel);
  if (!sticker || !sections.length) return signalReady();
  const dark = Object.fromEntries(DARK.map((id) => [id, document.getElementById(id)]).filter(([, el]) => el));
  // на компьютере картинки нет совсем (Лиза 10.12: «без картинки», как в продуктовом) — сразу объёмная;
  // картинка возвращается, только если объёмная не смогла запуститься (нет WebGL) или окно стало узким
  sticker.style.visibility = "hidden";
  // метка центра бабочки внутри повёрнутой рамки картинки — в долях рамки: на узком экране рамка меньше (макет 318:2), метка едет с ней
  const mark = document.createElement("i");
  mark.style.cssText = `position:absolute;left:${(NEST.x / 134.652) * 100}%;top:${(NEST.y / 93.671) * 100}%;width:0;height:0;pointer-events:none`;
  sticker.append(mark);

  const root = document.documentElement;
  const narrow = !wide.matches;                                                                    // телефон — садится на места SPOTS
  const steer = MOTION.steer * (narrow ? NARROW_STEER : 1);
  const u = () => (innerWidth / MOTION.base) * (narrow ? NARROW_SPEED : 1);                       // единица полёта — как у оригинала
  const fu = () => parseFloat(root.style.getPropertyValue("--u")) || root.clientWidth / 1440;     // единица макета — --u страницы
  let stW = 0;                                                                                     // ширина рамки картинки, px
  const measure = () => (stW = parseFloat(getComputedStyle(sticker).width) || 134.652 * fu());
  measure();
  const wing = () => (NEST.span / 134.652) * stW;                                                  // размах — как картинка в макете (на компьютере = NEST.span ед.)
  const spots = narrow ? SPOTS.map((o) => ({ ...o, host: o.i === undefined ? document.querySelector(o.sel) : document.querySelectorAll(o.sel)[o.i], h: -Math.PI / 2 + (o.a * Math.PI) / 180 })).filter((o) => o.host) : [];
  const spotXY = (o) => { const r = o.host.getBoundingClientRect(), f = fu(); return { x: r.left + o.x * f, y: r.top + o.y * f }; };
  // место годится: целиком на экране (ниже меню, выше низа) и все пять точек под бабочкой принадлежат своему блоку
  const inBounds = (o) => { const { x, y } = spotXY(o), H = innerHeight; return y >= H * 0.1 && y <= H - P.s * 1.2 && x >= 0 && x <= innerWidth; };
  const isFree = (o) => {
    if (!inBounds(o)) return false;
    const { x, y } = spotXY(o), w = P.s;
    return [[0, 0], [-0.45, 0], [0.45, 0], [0, -0.3], [0, 0.35]].every(([a, b]) => { const e = document.elementFromPoint(x + a * w, y + b * w); return e && o.host.contains(e) && !e.closest(".chip"); });   // падающая плашка «Навыков» — вспархивает
  };
  let spot = null, pickAt = -1, sitting = null, lastDir = 1;
  // выбор места не чаще раза в 0,12 с: прежнее, пока годится, иначе ближайшее к бабочке. Ушло за край окна — выбор сразу,
  // иначе при быстрой прокрутке бабочка уезжала бы с ним за экран (проверка касанием дороже — она раз в 0,12 с)
  const pick = () => {
    if (t - pickAt < 0.12 && (!spot || inBounds(spot))) return spot;
    pickAt = t;
    if (spot && isFree(spot)) return spot;
    const ok = spots.filter(isFree), d = (o) => { const q = spotXY(o); return Math.hypot(q.x - P.x, q.y - P.y); };
    return (spot = ok.length ? ok.reduce((a, b) => (d(a) < d(b) ? a : b)) : null);
  };
  const nest = () => {
    const m = mark.getBoundingClientRect(), r = sticker.getBoundingClientRect();
    return { x: m.left, y: m.top, top: r.top, bottom: r.bottom };
  };

  let st = null, bf = null, raf = 0, lastT = 0, t = 0;
  let ready = false;          // three, картинка и шейдеры готовы
  let perched = true;         // сидит в гнезде
  let released = false;       // улетела из гнезда
  let returning = false;      // летит обратно в гнездо
  let clip = "";              // текущая обрезка холста по краю тёмного блока
  let shownFor = 0;           // сколько секунд сидит на виду
  let lastScroll = scrollY;
  let key = "top";
  const n0 = nest();
  const P = { x: n0.x, y: n0.y, vx: 0, vy: 0, heading: NEST.heading, roll: 0, s: wing(), a: 0, amp: MOTION.perchAmp, flapEnd: 0, nextFlap: 0 };

  // раздел, пересекающий середину окна; если ни один — прежний
  function currentKey() {
    const mid = innerHeight * 0.5;
    for (const o of sections) {
      const r = o.el.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) return o.key;
    }
    const last = sections[sections.length - 1];
    return last.el.getBoundingClientRect().bottom < innerHeight ? last.key : key;
  }

  function release() {
    if (released) return;
    released = true;
    returning = false;
    perched = false;
    sitting = null;
    shownFor = 0;
    const N = nest();            // вылетает из гнезда — там, где оно сейчас на экране
    P.x = N.x;
    P.y = N.y;
    if (P.a < 0.02) P.a = 0;    // улетела, не показавшись (страницу листнули до появления) — проявится в полёте
    P.vx = Math.cos(P.heading) * MOTION.kickX * u();
    P.vy = -MOTION.kickY * u();
  }

  function tick(now) {
    raf = 0;
    if (live !== me) return;
    const dt = lastT ? Math.min(MOTION.dtMax, (now - lastT) / 1000) : 0;
    lastT = now;
    t += dt;
    const U = u();
    key = currentKey();
    const N = nest();

    // цель: гнездо (сидит или возвращается) или точка раздела с кружением (медленная фигура Лиссажу)
    const H = innerHeight, m = P.s * 1.1;   // m — запас: бабочка с тенью целиком за краем блока
    const bands = Object.values(dark).map((el) => el.getBoundingClientRect());
    let tx, ty;
    const sp0 = narrow && !perched && !returning ? pick() : null;
    if (perched || returning) {
      tx = N.x;
      ty = N.y;
    } else if (sp0) {
      ({ x: tx, y: ty } = spotXY(sp0));
    } else if (dark[key]) {
      // тёмный блок посередине окна: летит за ближний его край и прячется; пока блок во весь экран — ждёт за краем окна
      const r = dark[key].getBoundingClientRect();
      tx = P.x;
      ty = Math.abs(P.y - r.top) < Math.abs(P.y - r.bottom) ? r.top + m : r.bottom - m;
      ty = Math.max(-m * 1.5, Math.min(H + m * 1.5, ty));
    } else if (narrow) {
      // свободного места на экране нет — улетает за край окна в сторону прокрутки
      tx = innerWidth * 0.8;
      ty = lastDir < 0 ? -m * 1.5 : H + m * 1.5;
    } else {
      const p = POINTS[key] || POINTS.top;
      const W = MOTION.wander * U * (p.w ?? 1);
      tx = p.x * innerWidth + Math.sin(t * 0.53) * W + Math.sin(t * 1.31) * W * 0.35;
      ty = p.y * H + Math.sin(t * 0.71 + 1.3) * W * 0.6 + Math.cos(t * 1.7) * W * 0.25;
      // точка ещё под уходящим тёмным блоком — бабочка вылетает из-за его края и держится у края со светлой стороны
      const r = bands.find((b) => ty > b.top - m && ty < b.bottom + m);
      if (r) {
        const sec = sections.find((o) => o.key === key).el.getBoundingClientRect();
        ty = sec.top >= r.bottom - 1 ? Math.max(ty, r.bottom + m) : Math.min(ty, r.top - m);
      }
    }

    const vmax = MOTION.speed * U;
    // узкий экран: долетела до свободного места — садится; место пропало (уехало, накрыла карточка) — вспархивает
    if (narrow && !perched) {
      if (sitting && sitting !== sp0) { sitting = null; P.vy = -MOTION.kickY * U * 0.5; }
      if (!sitting && sp0 && Math.hypot(tx - P.x, ty - P.y) < MOTION.perchSnap * U) sitting = sp0;
    }
    if (perched || sitting) {
      // сидит: стоит ровно в гнезде (или на месте) и едет вместе со страницей; курс доворачивается к курсу гнезда (места)
      P.x = tx; P.y = ty; P.vx = 0; P.vy = 0;
      let dh = (perched ? NEST.heading : sitting.h) - P.heading;
      dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      P.heading += dh * (1 - Math.exp(-dt * MOTION.perchHeadingRate));
      // на виду (проявилась и гнездо целиком в окне) — копит время до вылета
      if (perched && !narrow) {   // узкий экран: из гнезда — только прокруткой (на первом экране свободных мест нет)
        const inView = N.top >= 0 && N.bottom <= innerHeight;
        shownFor = ready && P.a > 0.85 && inView ? shownFor + dt : 0;
        if (shownFor >= MOTION.holdIn) release();
      }
    } else {
      // подруливание с торможением у цели
      const dx = tx - P.x, dy = ty - P.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = Math.min(vmax, d * steer);
      P.vx += ((dx / d) * want - P.vx) * steer * dt;
      P.vy += ((dy / d) * want - P.vy) * steer * dt;
      P.x += P.vx * dt;
      P.y += P.vy * dt;
      // вернулась к гнезду — садится
      if (returning && Math.hypot(tx - P.x, ty - P.y) < MOTION.perchSnap * U) {
        perched = true;
        returning = false;
        released = false;
        shownFor = 0;
      }
      // курс — по направлению полёта, крен — от скорости поворота
      const sp = Math.hypot(P.vx, P.vy);
      let turn = 0;
      if (sp > MOTION.headingMinSpeed * U) {
        let dh = Math.atan2(P.vy, P.vx) - P.heading;
        dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        const step = dh * (1 - Math.exp(-dt * MOTION.headingRate));
        P.heading += step;
        turn = dt ? step / dt : 0;
      }
      P.roll += (Math.max(-MOTION.rollMax, Math.min(MOTION.rollMax, -turn * MOTION.rollGain)) - P.roll) * (1 - Math.exp(-dt * MOTION.rollRate));
    }
    if (perched || sitting) P.roll += (0 - P.roll) * (1 - Math.exp(-dt * MOTION.rollRate));
    P.s = wing();
    if (ready) P.a += (1 - P.a) * (1 - Math.exp(-dt * MOTION.fadeRate));

    // взмах: в полёте чаще на скорости; сидя — покачивание и редкие взмахи
    const sp = Math.hypot(P.vx, P.vy);
    let rate = MOTION.flap * (1 + Math.min(1, sp / Math.max(1, vmax)) * MOTION.flapBoost);
    let ampT = 1;
    if (perched || sitting) {
      if (!P.flapEnd && t >= P.nextFlap) {
        const n = Math.random() < MOTION.perchTwoFlaps ? 2 : 1;
        bf.setPhase(0);
        P.flapEnd = t + n / (MOTION.flap * MOTION.perchFlapRate);
      }
      if (P.flapEnd && t < P.flapEnd) {
        rate = MOTION.flap * MOTION.perchFlapRate;
        ampT = MOTION.perchFlapAmp;
      } else {
        if (P.flapEnd) {
          bf.setPhase(0);
          P.flapEnd = 0;
          P.nextFlap = t + MOTION.perchGap * (0.5 + Math.random());
        }
        rate = MOTION.perchRest;
        ampT = MOTION.perchAmp;
      }
    } else {
      P.flapEnd = 0;
      P.nextFlap = t + MOTION.firstFlap[0] + Math.random() * MOTION.firstFlap[1];
    }
    P.amp += (ampT - P.amp) * (1 - Math.exp(-dt * MOTION.ampRate));
    const k = bf.update(dt, rate, P.amp);

    // в сцену (y вверх)
    st.place(P.x, P.y, P.s);
    const bob = (0.5 - k) * P.s * MOTION.bob;
    bf.group.position.set(P.x, -(P.y + bob), 10);
    bf.group.rotation.set(P.roll, 0, -P.heading);
    bf.group.scale.setScalar(P.s);
    bf.mats.forEach((m) => (m.opacity = P.a));
    const lift = P.s * (0.35 + 0.1 * k);
    st.shadow.position.set(P.x + lift * 0.4, -(P.y + lift * 0.55), 0);
    st.shadow.rotation.z = -P.heading;
    st.shadow.scale.set(P.s * 0.6, P.s * 0.45, 1);
    st.shadow.material.opacity = MOTION.shadow * P.a;
    // обрезка по краю тёмного блока: часть холста, которую блок накрывает, не видна (блоки во всю ширину и выше холста,
    // поэтому блок накрывает холст сверху, снизу или целиком)
    const v = st.view;
    let top = 0, bottom = 0, hidden = false;
    for (const b of bands) {
      if (b.top <= v.vy && b.bottom >= v.vy + v.S) hidden = true;
      else if (b.top <= v.vy && b.bottom > v.vy) top = Math.max(top, Math.ceil(b.bottom - v.vy));
      else if (b.top < v.vy + v.S && b.bottom >= v.vy + v.S) bottom = Math.max(bottom, Math.ceil(v.vy + v.S - b.top));
    }
    const c = hidden ? "inset(50%)" : top || bottom ? `inset(${top}px 0 ${bottom}px 0)` : "";
    if (c !== clip) st.canvas.style.clipPath = clip = c;
    if (!hidden) st.renderer.render(st.scene, st.camera);
    raf = requestAnimationFrame(tick);
  }

  // Вылет и возврат по прокрутке (как в черновике): вылет — прокрутка вниз, пока низ гнезда выше 35 % окна;
  // возврат — прокрутка вверх, когда гнездо снова хоть немного видно; отмена возврата — снова вниз выше 35 %.
  const onScroll = (first) => {
    const dir = Math.sign(scrollY - lastScroll);
    lastScroll = scrollY;
    if (dir) lastDir = dir;
    const N = nest(), H = innerHeight;
    if (!released) {
      if ((dir > 0 && N.bottom < H * MOTION.releaseAt) || (first === true && N.bottom < 0)) release();
      return;
    }
    if (!returning && dir < 0 && N.bottom > 0) { returning = true; sitting = null; }
    else if (returning && dir > 0 && N.bottom < H * MOTION.releaseAt) returning = false;
  };
  const onResize = () => { measure(); if (st) st.view.S = 0; };

  const me = {
    stop() {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      mark.remove();
      sticker.style.visibility = "";
      if (st) {
        st.canvas.remove();
        st.renderer.dispose();
        st.renderer.forceContextLoss();
      }
    },
  };
  live = me;
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  onScroll(true);
  P.nextFlap = MOTION.firstFlap[0] + Math.random() * MOTION.firstFlap[1];

  // three и картинка грузятся сразу; проявляется бабочка в тот момент интро, когда раньше выпрыгивала картинка
  // (mockup.js шлёт событие hero-bf на 1,3 с интро). Не запустилась (нет WebGL) — возвращаем картинку
  const reveal = window.__heroBf ? Promise.resolve() : Promise.race([
    new Promise((r) => addEventListener("hero-bf", r, { once: true })),
    new Promise((r) => setTimeout(r, 5000)),
  ]);
  loadThree()
    .then(() => new Promise((r) => {
      if (live !== me) return;
      st = makeStage();
      bf = buildButterfly(r);
      st.scene.add(bf.group);
    }))
    .then(async () => {
      if (live !== me) return;
      st.renderer.initTexture(bf.tex);
      if (st.renderer.compileAsync) await st.renderer.compileAsync(st.scene, st.camera).catch(() => {});
      signalReady();
      await reveal;
      if (live !== me) return;
      ready = true;
      raf = requestAnimationFrame(tick);
    })
    .catch(() => { signalReady(); if (live === me) sticker.style.visibility = ""; });
}

function destroy() {
  live?.stop();
  live = null;
}

mount();
wide.addEventListener("change", mount);
tablet.addEventListener("change", mount);   // раскладка сменилась (поворот планшета) — бабочка заново, со своими местами
})();
