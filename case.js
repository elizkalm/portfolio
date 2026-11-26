// Страница кейса: содержание сбоку (на узком экране — лента под меню). Пункты собираются из глав (data-tab).
// Текущая глава отмечается вырезом в краю плашки — тот же приём, что в меню (notch.js).

gsap.registerPlugin(ScrollTrigger);

const chapters = [...document.querySelectorAll("[data-tab]")];
const toc = document.querySelector("[data-toc]");
const strip = document.querySelector("[data-strip]");
const narrow = window.matchMedia("(max-width: 1023px)");

const label = (i, ch) => `<span>${String(i + 1).padStart(2, "0")}</span>${ch.dataset.tab}`;
const links = chapters.map((ch, i) => {
  const li = document.createElement("li");
  li.innerHTML = `<a href="#${ch.id}">${label(i, ch)}</a>`;
  toc.append(li);
  const s = document.createElement("a");
  s.href = "#" + ch.id; s.innerHTML = label(i, ch);
  strip.append(s);
  return [li.firstChild, s];
});

// вырез слева у содержания (едет и за курсором, как в меню) и вырез сверху у ленты на телефоне
const sideNotch = Notch(document.querySelector("[data-side]"), links.map(l => l[0]), { axis: "y", pad: 4, wrap: toc });
const stripNotch = Notch(strip.parentElement, links.map(l => l[1]), { axis: "x", pad: 0, follow: false });
document.fonts.ready.then(() => { sideNotch.rest(); stripNotch.rest(); });
addEventListener("resize", () => { sideNotch.rest(); stripNotch.rest(); });
strip.addEventListener("scroll", () => stripNotch.rest(), { passive: true });   // лента прокручивается вбок — вырез следом

function setActive(i) {
  links.forEach((pair, k) => pair.forEach(a => a.classList.toggle("is-active", k === i)));
  strip.parentElement.classList.toggle("is-on", i >= 0);   // лента под меню появляется с первой главой, над ней её нет (Лиза, 26.11)
  sideNotch.setActive(i);
  if (i >= 0 && narrow.matches) {
    const s = links[i][1];
    strip.scrollTo({ left: s.offsetLeft - strip.clientWidth / 2 + s.clientWidth / 2, behavior: "smooth" });
  }
  stripNotch.setActive(i);
}

// глава активна, пока её верх выше 40% экрана, а следующей — ещё нет
chapters.forEach((ch, i) => {
  ScrollTrigger.create({
    trigger: ch, start: "top 40%", end: "bottom 40%",
    onToggle: self => { if (self.isActive) setActive(i); else if (i === 0 && self.direction < 0) setActive(-1); },
  });
});

// вернулись выше первой главы (даже прыжком) — ничего не отмечено, лента спрятана
ScrollTrigger.create({ trigger: chapters[0], start: "top 40%", onLeaveBack: () => setActive(-1) });

// переход к главе: scroll-margin-top у глав учитывает меню и ленту
[toc, strip].forEach(list => list.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (!a) return;
  e.preventDefault();
  document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" });
}));
