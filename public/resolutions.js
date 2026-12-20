import { attr, esc, button, icon } from './components.js';
import { t } from './i18n.js';
import { dateKey } from './trackers.js';

export const resolutionId = year => 'resolution:' + year;
export const resolutionPoints = text => String(text ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
const title = year => t('Resolutions for {year}', {year});

export function resolutionCue(get, now = new Date(), snoozeUntil = '') {
  const year = now.getFullYear(), december = now.getMonth() === 11;
  const target = year + Number(december), points = resolutionPoints(get(resolutionId(year))?.text);
  if (!resolutionPoints(get(resolutionId(target))?.text).length && dateKey(now) >= snoozeUntil) {
    return {kind: 'invitation', year: target};
  }
  // Two quiet appearances per week. Use the calendar date, not elapsed local
  // milliseconds (daylight saving should not move the reminder).
  const weekday = now.getDay();
  if (!points.length || ![1, 4].includes(weekday)) return null;
  const days = Math.floor(Date.UTC(year, now.getMonth(), now.getDate()) / 86400000);
  const slot = Math.floor((days + 3) / 7) * 2 + Number(weekday === 4);
  return {kind: 'reminder', year, text: points[slot % points.length]};
}

export function resolutionNote(cue) {
  if (!cue) return '';
  const writing = cue.kind === 'invitation';
  return `<section class="resolution-note" aria-labelledby="resolution-note-title">
    <span class="resolution-mark">${icon(writing ? 'sparkle' : 'compass')}</span>
    <div><h2 id="resolution-note-title">${esc(writing ? title(cue.year) : t('A note from your earlier self'))}</h2>
      <p>${esc(writing ? t('What would you like to make more room for?') : cue.text)}</p></div>
    <div class="resolution-actions">${writing ? button(t('Not now'), 'snooze-resolution', 'ghost') : ''}
      ${button(t(writing ? 'Write a note' : 'Read your resolutions'), writing ? 'edit-resolution' : 'view-resolutions', 'ghost', 'data-year="' + cue.year + '"')}</div>
  </section>`;
}

export function resolutionArchive(records, now = new Date()) {
  const year = now.getFullYear();
  const saved = new Map(Object.entries(records).flatMap(([id, row]) => {
    const match = /^resolution:(\d{4})$/.exec(id);
    return match && resolutionPoints(row.data?.text).length ? [[Number(match[1]), row.data.text]] : [];
  }));
  const years = [...new Set([year, ...(now.getMonth() === 11 ? [year + 1] : []), ...saved.keys()])].sort((a,b) => b-a);
  return `<div class="stack resolution-archive">${years.map(y => `<section class="panel">
    <div class="section-title"><h2>${esc(title(y))}</h2>${button(t(saved.has(y) ? 'Edit' : 'Write a note'), 'edit-resolution', 'ghost', 'data-year="' + y + '"')}</div>
    ${saved.has(y) ? `<ul class="resolution-points">${resolutionPoints(saved.get(y)).map(line => `<li>${esc(line)}</li>`).join('')}</ul>` :
      `<p class="muted">${t('What would you like to make more room for?')}</p>`}
  </section>`).join('')}</div>`;
}

export function resolutionForm(year, text) {
  return `<form id="resolution-form" class="stack">
    <label for="resolution-text">${t('What would you like to make more room for?')}</label>
    <textarea id="resolution-text" name="text" aria-describedby="resolution-hint" rows="6" maxlength="12000">${esc(text)}</textarea>
    <p class="muted small" id="resolution-hint">${t('One thought per line works well. Still will bring them back quietly during the year.')}</p>
    <div class="row spread">${text ? button(t('Remove resolutions'), 'remove-resolution', 'ghost', 'data-year="' + attr(year) + '"') : '<span></span>'}
      <button class="button primary" type="submit">${t('Save')}</button></div>
    <p class="error" role="alert"></p>
  </form>`;
}

export { title as resolutionTitle };
