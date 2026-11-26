// Меню: вырез над пунктом под курсором (notch.js), смена текста при наведении,
// мобильное меню «Меню +». Механика и числа — reference/partizan-header/MECHANIC.md

// весь код в своей области видимости: на главной hero.js тоже объявляет nav
(() => {
gsap.registerPlugin(CustomEase);
CustomEase.create("navFade", ".25, .46, .45, .9");   // кривая прозрачности оригинала

const NAV = {
  pad: 10,               // вырез шире пункта с каждой стороны, px (1rem оригинала)
  moveDuration: 0.8,     // вырез переезжает к пункту, с, expo.out
  closeDuration: 0.5,    // вырез схлопывается к центру пункта, с, expo.out
  itemsFade: 0.3,        // мобильные пункты проявляются, с
  itemsRise: 0.8,        // ... и выезжают снизу, с, expo.out
  itemsStagger: 0.035,   // шаг между пунктами, с
  itemsFromScale: 1.03,
  pageOpacity: 0.1,      // страница под открытым меню
  pageScale: 0.95,
  pageFade: 0.3,
  pageScaleIn: 1.2,      // уменьшение страницы при открытии, с
  pageScaleOut: 0.8,     // возврат при закрытии, с
};
const reduceNav = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const nav = document.querySelector(".nav");
const navLinks = [...nav.querySelectorAll(".nav__links a")];
const wrap = nav.querySelector(".nav__links");

// ===== Смена текста: каждой ссылке — надпись и её копия =====
navLinks.forEach(a => {
  const t = a.textContent.trim();
  a.dataset.label = t;
  a.innerHTML = `<span class="roll"><span class="roll__in">${t}</span></span><span class="roll__copy" data-text="${t}" aria-hidden="true"></span>`;
});

// ===== Вырез =====
const notch = Notch(nav, navLinks, {
  axis: "x", pad: NAV.pad, move: NAV.moveDuration, close: NAV.closeDuration, wrap,
  active: navLinks.findIndex(a => a.hasAttribute("data-active")),   // активный раздел задаёт страница
});

document.fonts.ready.then(notch.rest);
addEventListener("resize", notch.rest);
// стиль переключили (служебный переключатель на главной) — пересчитать вырез
new MutationObserver(notch.rest).observe(document.documentElement, { attributes: true, attributeFilter: ["data-style"] });

// ===== Мобильное меню =====
const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "nav__toggle";
toggle.setAttribute("aria-expanded", "false");
toggle.setAttribute("aria-label", "Открыть меню");
toggle.innerHTML = "<i></i><i></i><i></i>";
nav.querySelector(".nav__logo").after(toggle);

const sheet = document.createElement("div");
sheet.className = "nav__sheet";
// под разделами — контакты и ссылки (Лиза, 26.11: «в моб меню хочется больше инфы»); резюме не повторяем, оно в шапке
const CONTACTS = [
  ["Telegram", "https://t.me/elizkalm"], ["LinkedIn", "https://www.linkedin.com/in/elizkalm"], ["hh.ru", "https://hh.ru/resume/a50ff88eff115c52e40039ed1f6d673369516e"],
];
sheet.innerHTML = navLinks.map(a => `<a href="${a.getAttribute("href")}">${a.dataset.label}</a>`).join("")
  + CONTACTS.map(([t, u]) => `<a class="nav__sheet-c" href="${u}" target="_blank" rel="noopener">${t}</a>`).join("")
  + '<a class="nav__sheet-c nav__sheet-mail" href="mailto:e.g.holodkova@yandex.ru">e.g.holodkova@yandex.ru</a>';
nav.append(sheet);
const items = [...sheet.children];

const overlay = document.createElement("div");
overlay.className = "nav__overlay";
document.body.append(overlay);

const pages = () => [...document.querySelectorAll("[data-page]")];
let isOpen = false;

function openMenu() {
  isOpen = true;
  toggle.classList.add("is-open"); toggle.setAttribute("aria-expanded", "true"); toggle.setAttribute("aria-label", "Закрыть меню");
  sheet.classList.add("is-on"); overlay.classList.add("is-on");
  document.documentElement.style.overflow = "hidden";
  const ps = pages();
  ps.forEach(p => { p.style.transformOrigin = `50% ${innerHeight / 2 - p.getBoundingClientRect().top}px`; });   // уменьшается от центра экрана
  gsap.killTweensOf([...ps, ...items]);
  if (reduceNav) { gsap.set(items, { autoAlpha: 1 }); gsap.set(ps, { opacity: NAV.pageOpacity }); return; }
  gsap.timeline()
    .to(items, { autoAlpha: 1, duration: NAV.itemsFade, stagger: NAV.itemsStagger, ease: "navFade" })
    .fromTo(items, { yPercent: 100, scale: NAV.itemsFromScale }, { yPercent: 0, scale: 1, duration: NAV.itemsRise, ease: "expo.out", stagger: NAV.itemsStagger }, 0)
    .to(ps, { opacity: NAV.pageOpacity, ease: "navFade", duration: NAV.pageFade }, 0)
    .to(ps, { scale: NAV.pageScale, ease: "expo.out", duration: NAV.pageScaleIn }, 0);
}
function closeMenu() {
  if (!isOpen) return;
  isOpen = false;
  toggle.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Открыть меню");
  sheet.classList.remove("is-on"); overlay.classList.remove("is-on");
  document.documentElement.style.overflow = "";
  const ps = pages();
  gsap.killTweensOf([...ps, ...items]);
  const done = () => gsap.set(ps, { clearProps: "opacity,transform,transformOrigin" });
  if (reduceNav) { gsap.set(items, { autoAlpha: 0 }); done(); return; }
  gsap.timeline()
    .to(items, { autoAlpha: 0, duration: NAV.itemsFade, ease: "navFade" })
    .to(ps, { opacity: 1, ease: "navFade", duration: NAV.pageFade }, 0.1)
    .to(ps, { scale: 1, ease: "expo.out", duration: NAV.pageScaleOut, onComplete: done }, "<");
}
toggle.addEventListener("click", () => (isOpen ? closeMenu() : openMenu()));
overlay.addEventListener("click", closeMenu);
// ===== Плавная прокрутка к разделу: меню, этапы кейса, любые ссылки на якорь этой же страницы =====
// место считаем по раскладке: пока открыто мобильное меню, страница уменьшена, и обычный переход промахивается
const layoutTop = el => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
const SCROLL = { min: 0.7, max: 1.3, pxPerSec: 2400 };   // наше: чем дальше раздел, тем дольше едем, с
let scrollTween;
const stopScroll = () => { scrollTween?.kill(); scrollTween = null; };
["wheel", "touchstart", "pointerdown"].forEach(t => addEventListener(t, stopScroll, { passive: true }));   // человек взял управление — не мешаем
function smoothTo(target, hash) {
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const goal = () => Math.max(0, Math.min(layoutTop(target) - margin, document.documentElement.scrollHeight - innerHeight));
  const done = () => { scrollTo(0, goal()); target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); };
  stopScroll();
  if (hash) history.pushState(null, "", hash);
  if (reduceNav) { done(); return; }
  const s = { y: scrollY };
  scrollTween = gsap.to(s, { y: goal(), duration: gsap.utils.clamp(SCROLL.min, SCROLL.max, SCROLL.min + Math.abs(goal() - scrollY) / SCROLL.pxPerSec * 0.4),
    ease: "power3.inOut", onUpdate: () => scrollTo(0, s.y), onComplete: done });
}
const anchorOf = a => {
  const url = new URL(a.href, location.href);
  const same = url.origin === location.origin && url.pathname === location.pathname && url.hash.length > 1;
  return same ? [document.getElementById(decodeURIComponent(url.hash.slice(1))), url.hash] : [null];
};
items.forEach(a => a.addEventListener("click", e => {
  const [target, hash] = anchorOf(a);
  closeMenu();
  if (target) { e.preventDefault(); smoothTo(target, hash); }
}));
document.addEventListener("click", e => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
  const [target, hash] = anchorOf(a);
  if (target) { e.preventDefault(); smoothTo(target, hash); }
});
addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
})();
