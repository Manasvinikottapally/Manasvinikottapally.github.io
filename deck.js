{
  const deck = document.querySelector('.deck');
  const pnext = document.querySelector('.pnav a.next'), pprev = document.querySelector('.pnav a.prev');
  const go = a => { if (a) location.href = a.getAttribute('href'); };

  if (deck) {
    const slides = [...deck.querySelectorAll('.slide')];
    const tabs = [...deck.querySelectorAll('.tabs button')];
    const prev = deck.querySelector('.pager .pv'), next = deck.querySelector('.pager .nx'), count = deck.querySelector('.pager .n');
    let i = Math.max(0, slides.findIndex(s => '#' + s.id === location.hash));

    function show(k, dir) {
      i = Math.max(0, Math.min(slides.length - 1, k));
      slides.forEach((s, j) => { s.classList.toggle('on', j === i); s.classList.toggle('back', dir < 0); s.hidden = j !== i; });
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
      count.textContent = (i + 1) + ' of ' + slides.length;
      prev.textContent = 'Previous';
      next.textContent = i === slides.length - 1 ? (pnext ? 'Next page: ' + pnext.dataset.name : 'Next') : 'Next';
      prev.disabled = i === 0;
      const t = tabs[i], bar = t?.parentNode; if (bar) bar.scrollLeft = Math.max(0, t.offsetLeft - bar.offsetLeft - 24);
      const panel = deck.closest('.panel') || deck; if (innerWidth > 900) { panel.scrollTop = 0; deck.querySelector('.slides').scrollTop = 0; }
      if (dir) try { history.replaceState(null, '', '#' + slides[i].id); } catch (e) {}
      if (innerWidth <= 900 && dir) deck.closest('.panel').scrollIntoView({ block: 'start' });
    }
    const step = (d, key) => { const k = i + d; if (k < 0) return key ? go(pprev) : null; if (k >= slides.length) return go(pnext); show(k, d); };
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    tabs.forEach((t, j) => t.addEventListener('click', () => show(j, j < i ? -1 : 1)));
    addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1, 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1, 1); }
    });
    addEventListener('hashchange', () => { const k = slides.findIndex(s => '#' + s.id === location.hash); if (k >= 0 && k !== i) show(k, k < i ? -1 : 1); });
    show(i, 0);
    requestAnimationFrame(() => { if (innerWidth > 900) deck.scrollTop = 0; });
    addEventListener('load', () => { if (innerWidth > 900) deck.scrollTop = 0; });
  } else {
    document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { const d = document.getElementById(b.dataset.open); d.showModal(); d.scrollTop = 0; try { history.replaceState(null, '', '#' + d.id); } catch (e) {} }));
    document.querySelectorAll('dialog').forEach(d => {
      d.querySelector('.x')?.addEventListener('click', () => d.close());
      d.addEventListener('click', e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close(); });
      d.addEventListener('close', () => { try { history.replaceState(null, '', location.pathname); } catch (e) {} document.querySelector(`[data-open="${d.id}"]`)?.focus(); });
    });
    addEventListener('load', () => { const d = location.hash && document.querySelector('dialog' + location.hash.replace(/[^#\w-]/g, '')); if (d) d.showModal(); });
    addEventListener('keydown', e => {
      if (document.querySelector('dialog[open]')) return;
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') go(pnext);
      if (e.key === 'ArrowLeft') go(pprev);
    });
  }
}
