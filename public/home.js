import { todayNote } from './today-cues.js';
import { esc, dateLabel, button, icon, header, entryList } from "./components.js";
import { journalArt } from "./journal-art.js";
import { t as translate, locale } from "./i18n.js";
import { dateKey } from "./trackers.js";
import { trackerName, answerLabel } from "./tracker-language.js";
export function recentDays(now) {
  return Array.from({length:14}, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13 + i, 12);
    return day;
  });
}
function fortnight(entry, now) {
  const today = dateKey(now);
  return `<div class="week">${recentDays(now).map(d => {
    const k = dateKey(d), current = k === today, completed = entry(k).completed;
    return `<button class="day ${completed ? 'filled' : ''} ${current ? 'today' : ''}" data-action="open-date" aria-label="${esc(dateLabel(k))}" ${current ? 'aria-current="date"' : ''} data-date="${k}"><span>${d.toLocaleDateString(locale(), {
      weekday: 'short'
    })}</span><strong>${d.getDate()}</strong><span>${completed ? icon('check') : '·'}</span></button>`;
  }).join('')}</div>`;
}
export function todayView({
  settings,
  entry,
  allEntries,
  trackers,
  cue,
  now = new Date()
}) {
  const d = dateKey(now),
    e = entry(d),
    n = settings().name?.trim(),
    recent = allEntries().filter(x => x.date !== d).slice(0, 3);
  const begun = Object.keys(e.answers || {}).length || e.cursor || e.text || e.reflection || e.grateful || e.memory || e.intention || e.attachments?.length || Object.values(e.notes || {}).some(Boolean);
  const observed = ['mood', 'home', 'energy', 'freedom'].filter(id => e.answers?.[id] !== undefined);
  return header(n ? esc(translate('Hello, {name}.', {
    name: n
  })) : translate("Today")) + `
 <section class="today-cover" data-completed="${e.completed ? 'true' : 'false'}">
 <div class="today-copy">
  <div class="eyebrow">${icon(e.completed ? 'check' : 'moon')} ${translate(e.completed ? 'Completed' : 'Today’s ritual')}</div>
  <h2>${e.completed ? translate("A day to remember.") : begun ? translate("Pick up where you left off.") : translate("How was your day?")}</h2>
  ${e.completed && (e.memory || e.grateful) ? `<p class="today-memory">${esc(e.memory || e.grateful)}</p>` : ''}
  <div class="today-actions">${button((e.completed ? translate("Revisit today’s journal") : begun ? translate("Continue your ritual") : translate("Begin today’s ritual")) + icon('arrow'), 'begin', 'primary')}${!e.completed ? button(icon('feather') + translate("Just write"), 'quick-write', 'ghost') : ''}</div>
 </div>
 <div class="today-illumination" aria-hidden="true">${journalArt()}</div>
 </section>
 ${todayNote(cue)}
 <div class="dashboard-grid"><section class="week-panel"><div class="section-title"><h2>${translate("Last 14 days")}</h2>${button(translate("Open journal") + " " + icon('arrow'), 'nav', 'ghost', 'data-route="archive"')}</div>${fortnight(entry, now)}${observed.length ? '<div class="today-tags">' + observed.map(id => `<span class="tag">${esc(trackerName(trackers().find(t => t.id === id)) || id)} · ${esc(answerLabel(trackers().find(t => t.id === id), e.answers[id]))}</span>`).join('') + '</div>' : ''}</section><section class="recent-panel"><div class="section-title"><h2>${translate("Recent pages")}</h2></div>${recent.length ? entryList(recent) : `<div class="empty recent-empty">${icon('archive')}<p>${translate("No earlier entries yet.")}</p></div>`}</section></div>`;
}
