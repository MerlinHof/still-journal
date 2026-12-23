import { attr, esc, button, icon, header, dateLabel } from './components.js';
import { t, locale, quantity } from './i18n.js';
import { dateKey } from './trackers.js';

export const bucketPrefix = 'bucket:';
export function validBucketDate(value, today = dateKey()) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return false;
  const d = new Date(value + 'T12:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
}
export function bucketItems(records = {}) {
  return Object.entries(records).flatMap(([id, row]) => {
    const item = row?.data;
    if (!id.startsWith(bucketPrefix) || !item || item.deleted || typeof item.title !== 'string' || !item.title.trim()) return [];
    return [{...item, id, completed: item.completed === true,
      completedOn: item.completed === true && validBucketDate(item.completedOn) ? item.completedOn : ''}];
  }).sort((a,b) => (a.createdAt || 0) - (b.createdAt || 0) || a.id.localeCompare(b.id));
}
export function bucketStats(records, period = '') {
  const items = bucketItems(records), completed = items.filter(x => x.completed);
  const dated = completed.filter(x => x.completedOn && x.completedOn.startsWith(period))
    .sort((a,b) => b.completedOn.localeCompare(a.completedOn) || a.title.localeCompare(b.title));
  return {items, completed, dated, undated: completed.filter(x => !x.completedOn), open: items.filter(x => !x.completed)};
}
const count = n => quantity(n, '{count} wish fulfilled', '{count} wishes fulfilled');
const row = item => {
  const extra = 'data-id="' + attr(item.id) + '"';
  return `<div class="bucket-row">
    <label class="bucket-check"><input type="checkbox" data-bucket-toggle="${attr(item.id)}" ${item.completed ? 'checked' : ''} aria-label="${attr(t(item.completed ? 'Mark {wish} as unfinished' : 'Mark {wish} as fulfilled', {wish:item.title}))}"><span class="bucket-title">${esc(item.title)}</span></label>
    ${item.completed ? `<button class="button ghost bucket-date" data-action="edit-bucket" ${extra} aria-label="${attr(t('Edit completion date'))}">${icon('calendar')}${esc(item.completedOn ? dateLabel(item.completedOn) : t('Add a date'))}</button>` : ''}
    ${button(t('Edit'), 'edit-bucket', 'ghost', extra)}
  </div>`;
};
export function bucketView(records, {embedded=false} = {}) {
  const {items, completed, open} = bucketStats(records);
  const progress = items.length ? completed.length / items.length * 100 : 0;
  const add = button(icon('plus') + t('Add a wish'), 'new-bucket', 'primary');
  return (embedded ? '<div class="section-title"><h2>'+t('Bucket list')+'</h2>'+add+'</div>' : header(t('Bucket list'), t('Things you would love to experience.'), add)) +
    `<section class="panel bucket-summary"><div class="section-title"><div><div class="eyebrow">${t('Wishes fulfilled')}</div><div class="metric">${completed.length}<span class="bucket-total"> / ${items.length}</span></div></div><span class="bucket-emblem">${icon('compass')}</span></div><div class="bar-track" role="progressbar" aria-label="${attr(t('Wishes fulfilled'))}" aria-valuenow="${completed.length}" aria-valuemin="0" aria-valuemax="${Math.max(1,items.length)}"><i style="width:${progress}%"></i></div></section>
    <div class="stack"><section class="panel"><div class="section-title"><h2>${t('Someday')}</h2><span class="muted small">${quantity(open.length, '{count} wish', '{count} wishes')}</span></div>
    ${open.length ? open.map(row).join('') : `<div class="empty"><p>${t(items.length ? 'Room for new dreams.' : 'What’s something you’ve always wanted to do?')}</p>${button(icon('plus') + t('Add a wish'), 'new-bucket', 'ghost')}</div>`}</section>
    ${completed.length ? `<section class="panel"><div class="section-title"><h2>${t('Fulfilled')}</h2><span class="muted small">${completed.length}</span></div>${[...completed].sort((a,b) => b.completedOn.localeCompare(a.completedOn) || b.createdAt-a.createdAt).map(row).join('')}</section>` : ''}</div>`;
}
export function bucketForm(item, today = dateKey()) {
  return `<section><form id="bucket-form" class="stack">
    <label class="field">${t('Your wish')}<input name="title" required maxlength="500" placeholder="${attr(t('Something you dream of doing'))}" value="${attr(item?.title || '')}"></label>
    <label class="row"><input type="checkbox" name="completed" ${item?.completed ? 'checked' : ''}> ${t('Fulfilled')}</label>
    <label class="field" id="bucket-date-field" ${item?.completed ? '' : 'hidden'}>${t('Completion date (optional)')}<input type="date" name="completedOn" max="${today}" value="${attr(item?.completedOn || '')}" ${item?.completed ? '' : 'disabled'}></label>
    <div class="row spread">${item ? button(t('Remove'), 'delete-bucket', 'ghost danger', 'data-id="' + attr(item.id) + '"') : '<span></span>'}<button type="submit" class="button primary">${t('Done')}</button></div><p class="error" role="status"></p></form></section>`;
}
export function bucketMilestones(records, period, {showEmpty = false} = {}) {
  const {items, dated, undated} = bucketStats(records, period);
  if ((!items.length && !showEmpty) || (period.length === 10 && !dated.length)) return '';
  const periodCount = count(dated.length);
  const months = period.length === 4 ? Array.from({length:12},(_,i) => ({
    label: new Intl.DateTimeFormat(locale(), {month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(Number(period),i,1))),
    count: dated.filter(item => Number(item.completedOn.slice(5,7)) === i+1).length
  })) : [];
  const peak = Math.max(1,...months.map(m=>m.count));
  const chart = months.length && dated.length ? `<div class="bucket-months" role="list" aria-label="${attr(t('Wishes by month'))}">${months.map(m=>`<div role="listitem" aria-label="${attr(m.label+': '+m.count)}"><span>${m.count || ''}</span><div class="bucket-month-track"><i style="height:${m.count/peak*100}%"></i></div><small>${esc(m.label)}</small></div>`).join('')}</div>` : '';
  return `<section class="panel reflection-panel bucket-milestones"><div class="section-title"><div><h2>${t('Bucket list moments')}</h2><p class="muted small">${esc(periodCount)}</p></div>${button(t('Bucket list') + icon('arrow'), 'life-view', 'ghost', 'data-mode="bucket"')}</div>
    ${chart}
    ${dated.length ? `<ul class="bucket-moment-list">${dated.map(item => `<li><span class="bucket-moment-icon">${icon('check')}</span><div><strong>${esc(item.title)}</strong><button type="button" class="bucket-moment-date" data-action="open-date" data-date="${attr(item.completedOn)}">${esc(dateLabel(item.completedOn))}</button></div></li>`).join('')}</ul>` : `<p class="muted">${t('No dated wishes fulfilled in this period.')}</p>`}
    ${period.length !== 10 && undated.length ? `<small class="bucket-undated">${quantity(undated.length, '{count} fulfilled wish has no date.', '{count} fulfilled wishes have no date.')}</small>` : ''}</section>`;
}
export function bucketMarkdown(records) {
  const items = bucketItems(records);
  return items.length ? '# ' + t('Bucket list') + '\n\n' + items.map(item => '- [' + (item.completed ? 'x' : ' ') + '] ' + item.title.replace(/[\r\n]+/g,' ') + (item.completedOn ? ' (' + item.completedOn + ')' : '')).join('\n') : '';
}
export function bucketCue(records) {
  const {items, open} = bucketStats(records);
  return {mode:'bucket', icon:'compass', title:items.length && open.length ? 'A little room for adventure' : 'What would you love to do someday?',
    body:open.length ? 'Is there a wish you could make room for soon?' : 'Save a few dreams for the years ahead.', action:'Bucket list'};
}
