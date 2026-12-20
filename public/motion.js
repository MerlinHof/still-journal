const ease = 'cubic-bezier(.2,.8,.24,1)';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const enteredAt = new WeakMap();

// Continue an in-flight entrance if a background update replaces the view.
// A same-tab refresh never restarts the entrance.
export function paint(root, markup, changed) {
  const prior = root.querySelector('.progress > div')?.style.width;
  root.innerHTML = markup;
  if (changed) {
    enteredAt.set(root, performance.now());
    window.scrollTo(0, 0);
  }
  const elapsed = performance.now() - (enteredAt.get(root) ?? -Infinity);
  if (elapsed >= 672) return;
  if (reduced.matches || !Element.prototype.animate) return;
  const progress = root.querySelector('.progress > div');
  if (changed && progress && prior) progress.animate([{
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
    const animation = item.animate([{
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
    animation.currentTime = elapsed;
    if (++i === 7) break;
  }
}
