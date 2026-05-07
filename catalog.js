(async () => {
  const bookEl    = document.getElementById('book');
  const bookArea  = document.getElementById('book-area');
  const overlay   = document.getElementById('loading-overlay');
  const labelEl   = document.getElementById('page-label');
  const counterEl = document.getElementById('page-counter');
  const prevBtn   = document.getElementById('prev-btn');
  const nextBtn   = document.getElementById('next-btn');

  // ── Responsive dimensions ────────────────────────────────────────
  const PAGE_W = Math.min(480, window.innerWidth - 32);
  const PAGE_H = Math.round(PAGE_W * 1.414);
  bookArea.style.width  = PAGE_W + 'px';
  bookArea.style.height = PAGE_H + 'px';

  // ── Leer datos del JSON embebido ─────────────────────────────────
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

  // ── Preload primera imagen ───────────────────────────────────────
  await new Promise(resolve => {
    const img = new Image();
    img.onload = img.onerror = resolve;
    img.src = items[0].content.url;
  });

  // ── Construir elementos HTML por página ──────────────────────────
  items.forEach(item => {
    const page = document.createElement('div');
    page.className = 'page';

    const img = document.createElement('img');
    img.src = item.content.url;
    img.alt = item.content.label;
    img.draggable = false;
    page.appendChild(img);

    // Botón modal: solo si la página define el nodo "modal"
    if (item.modal) {
      const btn = document.createElement('button');
      btn.className = 'page-modal-btn';
      btn.textContent = 'Ver detalles';

      // ── Click vs drag: tracking local por botón ──────────────────
      // Usar pointerdown/pointerup en lugar de click evita que:
      //   1. El flag global _hasDragged genere falsos negativos.
      //   2. StPageFlip consuma el evento antes de que llegue al botón.
      let _ptrDown = null;

      btn.addEventListener('pointerdown', e => {
        _ptrDown = { x: e.clientX, y: e.clientY, t: Date.now() };
        // Impide que StPageFlip registre este press como inicio de drag de página
        e.stopPropagation();
      });

      btn.addEventListener('pointerup', e => {
        if (!_ptrDown) return;
        const moved   = Math.hypot(e.clientX - _ptrDown.x, e.clientY - _ptrDown.y);
        const elapsed = Date.now() - _ptrDown.t;
        _ptrDown = null;

        // Solo abrir modal si fue un tap/click (sin arrastre significativo)
        if (moved <= 10 && elapsed <= 600) {
          e.stopPropagation();
          Swal.fire({
            title:    item.modal.title,
            html: `
              <p style="color:#555;line-height:1.7;margin-bottom:18px">
                ${item.modal.description}
              </p>
              <p style="font-size:1.5rem;font-weight:700;color:#2c7bb6;letter-spacing:1px">
                ${item.modal.price}
              </p>
            `,
            imageUrl:   item.content.url,
            imageWidth: Math.min(300, window.innerWidth - 80),
            imageAlt:   item.content.label,
            confirmButtonText:  'Cerrar',
            confirmButtonColor: '#2c7bb6',
          });
        }
      });

      // Resetear si el gesto es cancelado (ej: scroll en móvil)
      btn.addEventListener('pointercancel', () => { _ptrDown = null; });

      page.appendChild(btn);
    }

    bookEl.appendChild(page);
  });

  // ── Init StPageFlip con loadFromHTML ─────────────────────────────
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

  // ── UI helpers ───────────────────────────────────────────────────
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

  pageFlip.on('flip', e => {
    const idx = typeof e.data === 'number'
      ? e.data
      : pageFlip.getCurrentPageIndex();
    updateUI(idx);
  });

  // ── Controles de navegación ──────────────────────────────────────
  prevBtn.addEventListener('click', () => pageFlip.flipPrev('bottom'));
  nextBtn.addEventListener('click', () => pageFlip.flipNext('bottom'));

  document.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft')  pageFlip.flipPrev('bottom');
    if (e.key === 'ArrowRight') pageFlip.flipNext('bottom');
  });
})();
