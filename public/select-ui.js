/* Native selects remain the value store and form control. */
const initialized = new WeakSet();
let opened = null;
function close(restore = false) {
  if (!opened) return;
  const {
    menu,
    trigger
  } = opened;
  opened = null;
  menu.hidden = true;
  trigger.setAttribute('aria-expanded', 'false');
  if (restore) trigger.focus();
}
document.addEventListener('pointerdown', e => {
  if (opened && !opened.wrapper.contains(e.target)) close();
}, true);
document.addEventListener('focusin', e => {
  if (opened && !opened.wrapper.contains(e.target)) close();
});
let count = 0;
function enhance(select) {
  if (initialized.has(select) || select.multiple || select.size > 1 || select.disabled) return;
  initialized.add(select);
  const wrapper = document.createElement('span'),
    trigger = document.createElement('button'),
    menu = document.createElement('div'),
    label = document.createElement('span');
  const triggerId = 'still-select-trigger-' + ++count;
  wrapper.className = 'select-ui';
  trigger.type = 'button';
  trigger.id = triggerId;
  trigger.className = 'select-ui-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  const fieldLabel = select.getAttribute('aria-label') || select.labels?.[0]?.textContent?.trim() || '';
  const originalLabels = [...(select.labels ?? [])];
  label.className = 'select-ui-value';
  trigger.append(label);
  menu.id = triggerId + '-menu';
  menu.className = 'select-ui-menu';
  menu.setAttribute('role', 'listbox');
  menu.hidden = true;
  menu.setAttribute('aria-labelledby', triggerId);
  trigger.setAttribute('aria-controls', menu.id);
  select.before(wrapper);
  wrapper.append(select, trigger, menu);
  originalLabels.forEach(x => x.addEventListener('click', e => {
    if (!wrapper.contains(e.target) && !e.defaultPrevented && select.isConnected) {
      e.preventDefault();
      trigger.focus();
    }
  }));
  // Keep existing app code that restores focus by ID after replacing the view.
  select.focus = options => trigger.focus(options);
  select.tabIndex = -1;
  select.classList.add('select-ui-native');
  select.setAttribute('aria-hidden', 'true');
  let options = [];
  const optionLabel = o => o.label || o.textContent.trim();
  function sync() {
    const value = select.options[select.selectedIndex];
    label.textContent = value ? optionLabel(value) : '';
    if (fieldLabel) trigger.setAttribute('aria-label', fieldLabel + ': ' + label.textContent);
    options.forEach((b, i) => b.setAttribute('aria-selected', String(i === select.selectedIndex)));
  }
  function choose(i) {
    if (options[i]?.disabled || i < 0) return;
    const changed = select.selectedIndex !== i;
    select.selectedIndex = i;
    sync();
    close(true);
    if (changed) {
      select.dispatchEvent(new Event('input', {
        bubbles: true
      }));
      select.dispatchEvent(new Event('change', {
        bubbles: true
      }));
    }
  }
  function show(edge = 0) {
    if (opened?.trigger === trigger) {
      close(true);
      return;
    }
    close();
    options = [...select.options].map((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.tabIndex = -1;
      b.textContent = optionLabel(o);
      b.disabled = o.disabled || o.parentElement?.disabled === true;
      b.addEventListener('click', () => choose(i));
      return b;
    });
    menu.replaceChildren(...options);
    sync();
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    opened = {
      menu,
      trigger,
      wrapper
    };
    const rect = trigger.getBoundingClientRect(),
      needed = Math.min(menu.scrollHeight, 280);
    wrapper.classList.toggle('select-ui-above', innerHeight - rect.bottom < needed + 10 && rect.top > innerHeight - rect.bottom);
    wrapper.classList.remove('select-ui-end');
    wrapper.classList.toggle('select-ui-end', menu.getBoundingClientRect().right > innerWidth - 8);
    const enabled = options.filter(b => !b.disabled);
    (edge > 0 ? enabled.at(-1) : edge < 0 ? enabled[0] : options[select.selectedIndex]?.disabled ? enabled[0] : options[select.selectedIndex] || enabled[0])?.focus();
  }
  trigger.addEventListener('click', () => show());
  trigger.addEventListener('keydown', e => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      show(e.key === 'Home' ? -1 : e.key === 'End' ? 1 : 0);
    }
  });
  let typed = '',
    typingAt = 0;
  menu.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key === 'Tab') {
      close(true);
      return;
    }
    const enabled = options.filter(b => !b.disabled),
      idx = enabled.indexOf(document.activeElement);
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const step = e.key === 'Home' ? 0 : e.key === 'End' ? enabled.length - 1 : Math.max(0, Math.min(enabled.length - 1, idx + (e.key === 'ArrowDown' ? 1 : -1)));
      enabled[step]?.focus();
    } else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      typed = Date.now() - typingAt > 650 ? e.key : typed + e.key;
      typingAt = Date.now();
      enabled.find(b => b.textContent.toLocaleLowerCase().startsWith(typed.toLocaleLowerCase()))?.focus();
    }
  });
  select.addEventListener('change', sync);
  sync();
}
export function enhanceSelects(root = document) {
  if (opened && !opened.trigger.isConnected) close();
  root.querySelectorAll('select').forEach(enhance);
}
