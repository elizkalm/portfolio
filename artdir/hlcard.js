// Показываем каждый ряд по очереди. Наложенные макеты на длинном фото
// появляются отдельно, когда до них долистали.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const pieces = el.matches('[data-piece]') ? [el] : el.querySelectorAll('[data-piece]');
      pieces.forEach((piece, i) => {
        piece.style.setProperty('--delay', i * .14 + 's');
        piece.classList.remove('hl__waiting');
      });
      observer.unobserve(el);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.hl [data-piece]').forEach(piece => {
    piece.classList.add('hl__waiting');
    observer.observe(piece.closest('[data-sequence]') || piece);
  });
}
