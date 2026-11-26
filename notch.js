// Вырез в краю белой плашки у текущего пункта — приём меню Partizan (reference/partizan-header/MECHANIC.md).
// Один модуль на все места: меню (вырез сверху), содержание кейса (вырез слева), лента разделов на телефоне.
//
//   const n = Notch(плашка, [пункты], { axis: "x" | "y", pad, active, follow, wrap });
//   n.rest() — пересчитать после смены размеров;  n.setActive(i) — перевести вырез к пункту i (−1 — убрать).
//
// Фон плашки собирается из частей: у края — две половинки, между ними и есть вырез; плавные края — S-кривая оригинала.

(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PATH = {
    x: "M10 0C7.23858 0 5 2.23858 5 5C5 7.76142 2.76142 10 0 10H10V0Z",   // кривая оригинала, вырез сверху
    y: "M0 10C0 7.23858 2.23858 5 5 5C7.76142 5 10 2.76142 10 0V10H0Z",   // та же кривая, повёрнутая для выреза слева
  };

  window.Notch = function (host, items, opts) {
    const o = Object.assign({
      axis: "x",
      pad: 10,          // вырез шире пункта на столько с каждой стороны, px (1rem оригинала)
      move: 0.8,        // переезд к пункту, с, expo.out
      close: 0.5,       // схлопывание при уходе курсора, с, expo.out
      active: -1,
      follow: true,     // ехать за курсором
      wrap: host,       // где отслеживать уход курсора
      halo: 6,          // наше: полупрозрачное белое кольцо вокруг плашки, как у остальных плашек сайта, px
    }, opts);
    const X = o.axis === "x";
    const prop = X ? "width" : "height";

    const bg = document.createElement("span");
    bg.className = "notch notch--" + o.axis;
    bg.setAttribute("aria-hidden", "true");
    const svg = `<svg viewBox="0 0 10 10" preserveAspectRatio="none"><path d="${PATH[o.axis]}"/></svg>`;
    bg.innerHTML = `<span class="notch__edge"><span class="notch__a">${svg}</span><span class="notch__b">${svg}</span></span><span class="notch__body"></span>`;
    host.prepend(bg);
    const A = bg.querySelector(".notch__a"), B = bg.querySelector(".notch__b");

    // кольцо — та же фигура, больше на halo со всех сторон; его вырез уже на halo с каждой стороны,
    // поэтому половинки кольца длиннее на 2 × halo (в его собственных координатах)
    const ring = bg.cloneNode(true);
    ring.classList.add("notch--halo");
    ring.style.inset = -o.halo + "px";
    if (o.halo) host.prepend(ring);
    const A2 = ring.querySelector(".notch__a"), B2 = ring.querySelector(".notch__b");
    const grow = o.halo * 2;

    let bounds = [], hover = -1, active = o.active;

    function measure() {
      const hb = host.getBoundingClientRect();
      const size = X ? hb.width : hb.height;
      bounds = items.map(el => {
        const r = el.getBoundingClientRect();
        const s = X ? r.left - hb.left : r.top - hb.top;
        const e = X ? r.right - hb.left : r.bottom - hb.top;
        return { a: s - o.pad, b: size - e - o.pad, len: e - s + o.pad * 2, visible: r.width > 0 };
      });
    }
    function set(a, b, dur) {
      gsap.killTweensOf([A, B, A2, B2]);
      const v = [[A, Math.max(0, a)], [B, Math.max(0, b)], [A2, Math.max(0, a) + grow], [B2, Math.max(0, b) + grow]];
      v.forEach(([el, val]) => (!dur || reduce)
        ? gsap.set(el, { [prop]: val })
        : gsap.to(el, { [prop]: val, ease: "expo.out", duration: dur }));
    }
    const open = (i, dur) => set(bounds[i].a, bounds[i].b, dur);
    const shut = (i, dur) => set(bounds[i].a + bounds[i].len / 2, bounds[i].b + bounds[i].len / 2, dur);   // половинки сходятся в центре пункта

    function rest() {
      measure();
      if (hover > -1) return;
      if (active > -1 && bounds[active] && bounds[active].visible) open(active);
      else { gsap.killTweensOf([A, B, A2, B2]); gsap.set([A, B, A2, B2], { [prop]: "50%" }); }
    }

    if (o.follow) {
      items.forEach((el, i) => el.addEventListener("mouseenter", () => {
        measure();
        if (hover < 0 && active < 0) shut(i);   // первое наведение: вырез раскрывается из центра пункта
        hover = i;
        open(i, o.move);
      }));
      o.wrap.addEventListener("mouseleave", () => {
        if (hover < 0) return;
        const h = hover;
        hover = -1;
        if (active > -1) open(active, o.move); else shut(h, o.close);
      });
    }

    return {
      rest,
      setActive(i) {
        if (i === active) return;
        const prev = active;
        active = i;
        if (hover > -1) return;                    // под курсором — вырез у курсора, вернётся при уходе
        measure();
        if (i > -1) {
          if (prev < 0) shut(i);                   // появился впервые — раскрывается из центра пункта
          open(i, o.move);
        } else if (prev > -1) shut(prev, o.close);
      },
    };
  };
})();
