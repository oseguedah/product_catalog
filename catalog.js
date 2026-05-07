(async () => {
  const bookEl    = document.getElementById('book');
  const bookArea  = document.getElementById('book-area');
  const overlay   = document.getElementById('loading-overlay');
  const labelEl   = document.getElementById('page-label');
  const counterEl = document.getElementById('page-counter');
  const prevBtn   = document.getElementById('prev-btn');
  const nextBtn   = document.getElementById('next-btn');

  // ── Responsive dimensions ──────────────────────────────────────
  const PAGE_W = Math.min(480, window.innerWidth - 32);
  const PAGE_H = Math.round(PAGE_W * 1.414); // proporción A4
  bookArea.style.width  = PAGE_W + 'px';
  bookArea.style.height = PAGE_H + 'px';

  // ── Read catalog from embedded JSON (no fetch = works con file://) ──
  const catalog = JSON.parse(document.getElementById('catalog-data').textContent);
  const items = catalog.items ?? [];
  const total = items.length;

  if (!total) {
    overlay.innerHTML = '<span style="color:#e5c07b">El catálogo está vacío.</span>';
    return;
  }

  if (catalog.metadata?.title) {
    document.getElementById('catalog-title').textContent = catalog.metadata.title;
  }

  // ── Preload primera imagen para evitar flash en blanco ────────
  await new Promise(resolve => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = items[0].content.url;
  });

  // ── Construir elementos HTML por página ────────────────────────
  items.forEach(item => {
    const page = document.createElement('div');
    page.className = 'page';

    const img = document.createElement('img');
    img.src = item.content.url;
    img.alt = item.content.label;
    img.draggable = false;

    page.appendChild(img);
    bookEl.appendChild(page);
  });

  // ── Init StPageFlip con loadFromHTML ───────────────────────────
  // object-fit:contain en CSS evita el estiramiento de imágenes
  const pageFlip = new St.PageFlip(bookEl, {
    width:               PAGE_W,
    height:              PAGE_H,
    size:                'fixed',
    startPage:           0,
    drawShadow:          true,
    maxShadowOpacity:    0.7,
    flippingTime:        900,
    usePortrait:         true,
    showCover:           false,
    mobileScrollSupport: false,
    useMouseEvents:      true,
  });

  pageFlip.loadFromHTML(bookEl.querySelectorAll('.page'));

  // ── UI helpers ─────────────────────────────────────────────────
  function updateUI(idx) {
    const item = items[idx];
    labelEl.textContent   = item?.content?.label ?? '';
    counterEl.textContent = `${idx + 1} / ${total}`;
    prevBtn.disabled      = idx === 0;
    nextBtn.disabled      = idx === total - 1;
  }

  pageFlip.on('init', () => {
    overlay.style.display = 'none';
    updateUI(0);
  });

  pageFlip.on('flip', (e) => {
    const idx = typeof e.data === 'number'
      ? e.data
      : pageFlip.getCurrentPageIndex();
    updateUI(idx);
  });

  // ── Controls ───────────────────────────────────────────────────
  prevBtn.addEventListener('click', () => pageFlip.flipPrev('bottom'));
  nextBtn.addEventListener('click', () => pageFlip.flipNext('bottom'));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft')  pageFlip.flipPrev('bottom');
    if (e.key === 'ArrowRight') pageFlip.flipNext('bottom');
  });
})();
