// Image gallery: previous/next buttons and arrow keys for the horizontal scroller.
{
for (const wrap of document.querySelectorAll('.gal-wrap')) {
  const g = wrap.querySelector('.gallery');
  const step = dir => {
    const fig = g.querySelector('figure');
    if (!fig) return;
    g.scrollBy({ left: dir * (fig.offsetWidth + 16), behavior: 'smooth' });
  };
  wrap.querySelector('[data-dir="-1"]').addEventListener('click', () => step(-1));
  wrap.querySelector('[data-dir="1"]').addEventListener('click', () => step(1));
  g.tabIndex = 0;
  g.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
}
}
