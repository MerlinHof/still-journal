import { attr, esc, button, icon } from './components.js';
import { t } from './i18n.js';
import { dateKey } from './trackers.js';

export const resolutionId = year => 'resolution:' + year;
export const resolutionPoints = text => String(text ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
const title = year => t('Resolutions for {year}', {year});

export function resolutionGoals(record) {
  if (Array.isArray(record?.goals)) return record.goals.filter(g => typeof g?.title === 'string' && g.title.trim());
  // Open existing notes without writing a migration. Keep the compatibility
  // text on save for older clients and exports.
  return resolutionPoints(record?.text).map(title => ({title, note:''}));
}

export function resolutionCue(get, now = new Date(), snoozeUntil = '') {
  const year = now.getFullYear(), target = year + Number(now.getMonth() === 11);
  const points = resolutionGoals(get(resolutionId(year)));
  if (!resolutionGoals(get(resolutionId(target))).length && dateKey(now) >= snoozeUntil) {
    return {kind: 'invitation', year: target};
  }
  const weekday = now.getDay();
  if (!points.length || ![1, 4].includes(weekday)) return null;
  const days = Math.floor(Date.UTC(year, now.getMonth(), now.getDate()) / 86400000);
  const slot = Math.floor((days + 3) / 7) * 2 + Number(weekday === 4);
  return {kind: 'reminder', year, text: points[slot % points.length].title};
}

export function resolutionNote(cue) {
  if (!cue) return '';
  const writing = cue.kind === 'invitation';
  return `<section class="resolution-note" aria-labelledby="resolution-note-title">
    <span class="resolution-mark">${icon(writing ? 'sparkle' : 'compass')}</span>
    <div><h2 id="resolution-note-title">${esc(writing ? title(cue.year) : t('A note from your earlier self'))}</h2>
      <p>${esc(writing ? t('What would you like to make more room for?') : cue.text)}</p></div>
    <div class="resolution-actions">${writing ? button(t('Not now'), 'snooze-resolution', 'ghost') : ''}
      ${button(t(writing ? 'Add a goal' : 'Read your resolutions'), writing ? 'edit-resolution' : 'view-resolutions', 'ghost', 'data-year="' + cue.year + '"')}</div>
  </section>`;
}

export function resolutionArchive(records, now = new Date(), {query = '', editor = null, locale} = {}) {
  const year = now.getFullYear();
  const saved = new Map(Object.entries(records).flatMap(([id, row]) => {
    const match = /^resolution:(\d{4})$/.exec(id), goals = match ? resolutionGoals(row.data) : [];
    return goals.length ? [[Number(match[1]), goals]] : [];
  }));
  const years = [...new Set([year, ...(now.getMonth() === 11 ? [year + 1] : []), ...saved.keys(), ...(editor ? [editor.year] : [])])].sort((a,b) => b-a);
  const needle = query.trim().toLocaleLowerCase(locale);
  const rows = years.map(y => {
    const goals = saved.get(y) || [];
    if (editor?.year === y) return resolutionForm(y, editor.goals);
    if (needle && ![String(y), ...goals.flatMap(g => [g.title,g.note])].join(' ').toLocaleLowerCase(locale).includes(needle)) return '';
    return `<section class="panel">
      <div class="section-title"><h2>${esc(title(y))}</h2>${button(goals.length ? t('Edit') : icon('plus') + t('Add a goal'), 'edit-resolution', goals.length ? 'ghost' : '', 'data-year="' + y + '"')}</div>
      ${goals.length ? `<ul class="resolution-goals">${goals.map(goal => `<li><strong>${esc(goal.title)}</strong>${goal.note ? `<p class="muted">${esc(goal.note)}</p>` : ''}</li>`).join('')}</ul>` :
        `<p class="muted">${t('What would you like to make more room for?')}</p>`}
    </section>`;
  }).join('');
  return rows || `<section class="panel empty"><p>${t('No matching resolutions.')}</p></section>`;
}

export function resolutionGoalRow(goal, index) {
  return `<fieldset class="resolution-goal"><legend>${t('Goal {number}', {number:index+1})}</legend>
    <div class="field"><label for="goal-title-${index}">${t('Goal title')}</label><input id="goal-title-${index}" name="goal-title" value="${attr(goal.title)}"></div>
    <div class="field"><label for="goal-note-${index}">${t('What makes this matter to you? (optional)')}</label><textarea id="goal-note-${index}" name="goal-note" rows="3">${esc(goal.note)}</textarea></div>
    ${button(t('Remove goal'), 'remove-goal', 'ghost danger', 'data-index="' + index + '"')}</fieldset>`;
}

function resolutionForm(year, goals) {
  return `<section class="panel resolution-editor">
    <div class="section-title"><h2>${esc(title(year))}</h2></div>
    <form id="resolution-form" class="stack">
      <div class="stack" id="resolution-goal-fields">${goals.map(resolutionGoalRow).join('')}</div>
      <div class="row spread">${button(icon('plus') + t('Add a goal'), 'add-goal')}
        <div class="row">${button(t('Cancel'), 'cancel-resolutions', 'ghost')}<button class="button primary" type="submit">${t('Save')}</button></div></div>
      <p class="error" role="alert"></p>
    </form>
  </section>`;
}

export { title as resolutionTitle };
