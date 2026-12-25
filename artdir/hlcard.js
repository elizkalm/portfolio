// Начинаем загрузку заранее. До показа декодируем только ближайшие картинки.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const article = document.querySelector('.hl');
  const prepared = new WeakMap();
  function prepare(img) {
    if (!prepared.has(img)) {
      img.loading = 'eager';
      prepared.set(img, img.decode().catch(() => {}));
    }
    return prepared.get(img);
  }

  function onceNear(margin, callback) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        callback(entry.target);
      }
    }, { root: document, rootMargin: margin + 'px 0px' });
    return observer;
  }

  const preload = onceNear(innerHeight * 3, img => { img.loading = 'eager'; });
  const decode = onceNear(innerHeight * 1.5, prepare);
  const reveal = onceNear(0, async block => {
    const images = block.matches('img') ? [block] : [...block.querySelectorAll('img')];
    const pieces = block.hasAttribute('data-sequence') ? images : [block];
    // У маленькой публикации фон может загружаться дольше неё самой.
    const photo = block.classList.contains('hl__post') && block.parentElement.firstElementChild;
    await Promise.all((photo ? [photo, block] : images).map(prepare));
    const rect = block.getBoundingClientRect();
    const visible = rect.bottom > 0 && rect.top >= innerHeight * .55 && rect.top <= innerHeight;
    pieces.forEach((piece, i) => {
      piece.classList.remove('hl__waiting');
      if (!visible) return;
      if (i || photo) piece.style.setProperty('--delay', photo ? '.08s' : i * .08 + 's');
      piece.classList.add('hl__enter');
    });
  });

  const textEntry = onceNear(0, block => {
    if (block.getBoundingClientRect().top > innerHeight * .4) block.classList.add('hl-text-in');
  });
  article.querySelectorAll('.hl-brief, .hl-section, .hl-copy').forEach(block => textEntry.observe(block));

  article.querySelectorAll('img').forEach(img => {
    preload.observe(img);
    decode.observe(img);
    const piece = img.closest('[data-hl-reveal]') || img;
    piece.classList.add('hl__waiting');
    reveal.observe(piece.closest('[data-sequence]') || piece);
  });

  // Освобождаем слои после завершения самой длинной анимации.
  article.addEventListener('animationend', e => {
    if (e.animationName === 'hl-rise' || e.animationName === 'hl-wipe') {
      e.target.closest('.hl__enter')?.classList.remove('hl__enter');
    }
  });
}
