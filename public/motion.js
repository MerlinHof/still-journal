const ease = 'cubic-bezier(.2,.8,.24,1)';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Animate only the changed surface. Reordering, sync and multi-select never replay page entrances.
export function paint(root, markup, changed) {
  const prior = root.querySelector('.progress > div')?.style.width;
  root.innerHTML = markup;
  if (!changed) return;
  window.scrollTo(0, 0);
  if (reduced.matches || !Element.prototype.animate) return;
  const progress = root.querySelector('.progress > div');
  if (progress && prior) progress.animate([{
    width: prior
  }, {
    width: progress.style.width
  }], {
    duration: 380,
    easing: ease
  });
  const items = root.querySelectorAll('.ritual-body > :is(.question,.options,.writing,.stack), .main > :not(.ritual), .carpet-panel');
  let i = 0;
  for (const item of items) {
    if (item.matches('.carpet-cards')) continue;
    item.animate([{
      opacity: 0,
      translate: '0 9px'
    }, {
      opacity: 1,
      translate: '0 0'
    }], {
      duration: 420,
      delay: i * 42,
      easing: ease,
      fill: 'backwards'
    });
    if (++i === 7) break;
  }
}
