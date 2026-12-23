import { bucketStats } from './bucket-list.js';
import { button, esc, attr, icon } from './components.js';
import { t } from './i18n.js';
import { resolutionCue, resolutionNote } from './resolutions.js';
import { dateKey } from './trackers.js';
import { notes } from './notes.js';

const prompts = [
  {mode:'letters', icon:'feather', title:'A letter to your future self',
    body:'What would you like to tell yourself a few months from now?', action:'Future letters',extra:'new-letter',extraLabel:'Write a letter'},
  {mode:'chapters', icon:'sprig', title:'Give this chapter a name',
    body:'Is there a part of your life you’d like to remember as a chapter?', action:'Life chapters'},
  {mode:'calendar', icon:'calendar', title:'Look back through your journal',
    body:'Pick a page you haven’t visited in a while.', action:'Open journal'}
];
function wishCue(records,slot) {
  const {open,completed}=bucketStats(records);
  const wish=open.length?open[slot%open.length]:completed.length?completed[slot%completed.length]:null;
  return {mode:'bucket',icon:'compass',title:wish?(wish.completed?'A dream you made real':'A little room for adventure'):'What would you love to do someday?',
    body:wish?.title || 'Save a few dreams for the years ahead.',privateBody:!!wish,action:'Bucket list',extra:'new-bucket',extraLabel:'Add a wish'};
}
function notesCue(records,slot) {
  const all=notes(records),note=all.length?all[slot%all.length]:null;
  return {mode:'notes',icon:'archive',title:'A thought worth keeping',body:note?.title||'Keep a little collection of anything you love.',privateBody:!!note, action:'Notes',extra:'new-note',extraLabel:'New note'};
}
function readyLetter(records,now) {
  const day=dateKey(now);
  return Object.entries(records).filter(([id,r])=>id.startsWith('letter:')&&r.data&&!r.data.deleted&&!r.data.openedAt&&/^\d{4}-\d{2}-\d{2}$/.test(r.data.open)&&r.data.open<=day)
    .sort((a,b)=>a[1].data.open.localeCompare(b[1].data.open)||a[0].localeCompare(b[0]))[0];
}
function letterCue(letter) {
  return {mode:'letters',icon:'feather',title:'A letter is ready for you',body:letter[1].data.title,privateBody:true,letterId:letter[0],action:'Open letter'};
}
export function todayCue(get,prefs={},now=new Date(),records={}) {
  const day=dateKey(now),letter=readyLetter(records,now);
  const resolution=resolutionCue(get,now,prefs.resolutionSnoozeUntil,prefs.resolutionDecemberDismissed);
  if(now.getMonth()===11) {
    // The seasonal banner remains the December default, but a due letter is
    // never hidden behind it. The letter itself is not previewed here.
    return resolution ? {...resolution,ready:letter?letterCue(letter):null} : letter?letterCue(letter):null;
  }
  if(letter) return letterCue(letter);
  if(prefs.todayCueDismissed===day) return null;
  const weekday=now.getDay();
  if (![3,6].includes(weekday)) return resolution;
  // Stable per date across refreshes/devices; rotates content as well as topic.
  const days=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
  const week=Math.floor(days/7);
  const slot=(week*2+Number(weekday===6));
  const options=[...prompts,wishCue(records,Math.floor(slot/5)),notesCue(records,Math.floor(slot/5))];
  return options[((slot%options.length)+options.length)%options.length];
}
function cueButtons(cue) {
  if(cue.letterId) return button(t(cue.action),'read-letter','primary','data-id="'+attr(cue.letterId)+'"');
  return button(t('Not now'),'dismiss-today-cue','ghost')+
    button(t(cue.action),'today-journal','ghost','data-mode="'+attr(cue.mode)+'"')+
    (cue.extra?button(icon('plus')+t(cue.extraLabel),cue.extra,'','data-cue-mode="'+attr(cue.mode)+'"'):'');
}
function cueCard(cue) {
  return `<section class="resolution-note" aria-labelledby="today-note-title">
    <span class="resolution-mark" aria-hidden="true">${icon(cue.icon)}</span>
    <div><h2 id="today-note-title">${esc(t(cue.title))}</h2><p>${esc(cue.privateBody?cue.body:t(cue.body))}</p></div>
    <div class="resolution-actions">${cueButtons(cue)}</div>
  </section>`;
}
export function todayNote(cue) {
  if(!cue?.mode) {
    const seasonal=resolutionNote(cue);
    if(!cue?.ready) return seasonal;
    // Render a separate compact row in the same seasonal surface.
    const ready=cue.ready;
    return seasonal.replace('class="resolution-note"','class="resolution-note has-ready-letter"').replace('</section>',`<div class="ready-letter-cue"><span class="resolution-mark">${icon('feather')}</span><div><h3>${t(ready.title)}</h3><p>${esc(ready.body)}</p></div>${cueButtons(ready)}</div></section>`);
  }
  return cueCard(cue);
}
