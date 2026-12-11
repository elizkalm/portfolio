# Проект: портфолио продуктового дизайнера

- **Репозиторий:** https://github.com/elizkalm/portfolio · ветка `main`
- **Живой сайт (GitHub Pages):** https://elizkalm.github.io/portfolio/
- **Страница кейса:** https://elizkalm.github.io/portfolio/case.html
- **Сайт арт-директора:** https://elizkalm.github.io/portfolio/artdir/ — папка `artdir`, только компьютер, закрыт от поиска

## Как обновить сайт

Правки вносятся в эту папку, затем один коммит и один пуш в `main`. GitHub Pages пересобирает сайт сам, обычно за 1–2 минуты.
Незаконченные эксперименты — в отдельную ветку, чтобы не попасть на живой сайт.

## Как обновить сайт арт-директора

Правки вносятся в соседнюю папку `site artdir` (страница `mockup.html`). Затем `node execution/publish-artdir.cjs` из папки `product-portfolio`: скрипт пересоберёт `artdir` — только файлы, нужные странице, `mockup.html` станет `index.html`. Дальше коммит и пуш, как обычно. Папку `artdir` руками не править — перезапишется.

## Что не публикуется

Старые варианты главной (`index-grid`, `index-mosaic`, `index-soko`), примеры `lite` и неиспользуемые картинки лежат рядом в папке, но в репозиторий не попадают — см. `.gitignore`.
