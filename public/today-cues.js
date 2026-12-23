import { bucketCue } from './bucket-list.js';
import { button, esc, icon } from './components.js';
import { t } from './i18n.js';
import { resolutionCue, resolutionNote } from './resolutions.js';
import { dateKey } from './trackers.js';

const prompts = [
  {mode:'letters', icon:'feather', title:'A letter to your future self',
    body:'What would you like to tell yourself a few months from now?', action:'Future letters'},
  {mode:'chapters', icon:'sprig', title:'Give this chapter a name',
    body:'Is there a part of your life you’d like to remember as a chapter?', action:'Life chapters'},
  {mode:'calendar', icon:'calendar', title:'Look back through your journal',
    body:'Pick a page you haven’t visited in a while.', action:'Open journal'}
];

export function todayCue(get, prefs = {}, now = new Date(), records = {}) {
  const resolution = resolutionCue(get, now, prefs.resolutionSnoozeUntil, prefs.resolutionDecemberDismissed);
  if (now.getMonth() === 11) return resolution;
  // Stable across refreshes and time zones: one prompt per week, with no tracking.
  if (now.getDay() !== 6) return resolution;
  if (prefs.todayCueDismissed === dateKey(now)) return null;
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  const slot = Math.floor(day / 7) % (prompts.length + 1);
  return slot === prompts.length ? bucketCue(records) : prompts[slot];
}

export function todayNote(cue) {
  if (!cue?.mode) return resolutionNote(cue);
  return `<section class="resolution-note" aria-labelledby="today-note-title">
    <span class="resolution-mark" aria-hidden="true">${icon(cue.icon)}</span>
    <div><h2 id="today-note-title">${esc(t(cue.title))}</h2><p>${esc(t(cue.body))}</p></div>
    <div class="resolution-actions">${button(t('Not now'), 'dismiss-today-cue', 'ghost')}
      ${button(t(cue.action), 'today-journal', 'ghost', 'data-mode="' + cue.mode + '"')}</div>
  </section>`;
}
