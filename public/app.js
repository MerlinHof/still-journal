import { notePrefix, newNote, noteForm, noteCards, noteEditor, noteItemRow, notesMarkdown } from './notes.js';
import { bucketPrefix, bucketItems, bucketView, bucketForm, bucketMilestones, bucketMarkdown, validBucketDate } from './bucket-list.js';
import { todayCue } from './today-cues.js';
import { resolutionId, resolutionArchive, resolutionGoals, resolutionGoalRow, resolutionTitle } from "./resolutions.js";
import { insightsView } from "./reflection.js";
import { ritualView } from "./check-in.js";
import { todayView } from "./home.js";
import { journalArt } from "./journal-art.js";
import { t, t as translate, locale, languagePreference, setLanguage, quantity } from "./i18n.js";
import { enhanceSelects } from "./select-ui.js";
import { createCarpet, carpetKeydown, installCarpetReorder } from "./carpet.js";
import { trackerName, trackerQuestion, trackerGroup, trackerOption, answerLabel } from "./tracker-language.js";
import { Vault } from "./store.js";
import { reflectOnDevice } from "./insights.js";
import { defaults, dateKey, dateObj, emptyEntry, trackerCatalog, trackerDeletionPrefix } from "./trackers.js";
import { esc, attr, safeColor, dateLabel, button, icon, header, wordCount, attachments, entryList, sectionTabs } from "./components.js";
import { questions, position, resumeIndex } from "./ritual.js";
import { paint } from "./motion.js";
const $ = s => document.querySelector(s),
  root = $('#root'),
  modal = $('#modal');
let route = 'today',
  date = dateKey(),
  step = 0,
  year = new Date().getFullYear(),
  month = new Date().getMonth(),
  archiveYear = year,
  query = '',
  plotGroup = 'highlights',
  plotSort = 'order',
  archiveMode = 'timeline',
  lifeMode = 'bucket',
  lifeQuery = '',
  noteEditing = null,
  resolutionEditor = null,
  focus = false,
  authMode = 'login',
  status = 'Opening…',
  vault,
  vaultReady = false,
  toastTimer,
  editingTracker = null,
  recording = null,
  insightMonth = dateKey().slice(0, 7),
  association = 'home',
  aiResult = '',
  aiRunning = false;
function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3500);
}
function settings() {
  return vault.get('settings') || {
    trackers: structuredClone(defaults),
    theme: 'auto',
    language: languagePreference(),
    name: '',
    hidden: []
  };
}
function trackers() {
  return trackerCatalog(settings(), vault.deletedTrackers());
}
function active(d = date, e = entry(d)) {
  return questions(trackers(), e.answers);
}
function cursorFor(n, list = active()) {
  return position(n, list);
}
function goStep(n, {
  jump = false
} = {}) {
  step = Math.max(0, Math.min(n, active().length + 1));
  updateEntry(cursorFor(step));
  render();
  if (jump) window.scrollTo(0, 0);
}
// Move the viewport to the top of the new question, without focusing a text
// field (which would bring up the keyboard). Keep keyboard users oriented too.
function showAnsweredStep() {
  render();
  window.scrollTo({top: 0, behavior: 'instant'});
  $('.ritual .question h2')?.focus({preventScroll: true});
}
function entry(d = date) {
  return vault.get('entry:' + d) || emptyEntry();
}
function updateEntry(patch, d = date) {
  return vault.set('entry:' + d, {
    ...entry(d),
    ...patch,
    updatedAt: Date.now()
  });
}
function allEntries() {
  return Object.entries(vault.records).filter(([id, r]) => id.startsWith('entry:') && !r.data.deleted).map(([id, r]) => ({
    ...r.data,
    date: id.slice(6)
  })).sort((a, b) => b.date.localeCompare(a.date));
}
function setSettings(patch) {
  const saved = vault.set('settings', {
    ...settings(),
    ...patch
  });
  applyTheme();
  return saved;
}
function applyTheme() {
  const theme = settings().theme || 'auto';
  document.documentElement.dataset.theme = theme === 'auto' ? matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' : theme;
}
// Keep local autosave immediate. Only smooth short-lived labels in the sidebar.
const syncWorking = 'Saved on device · syncing';
let sidebarStatus = status, sidebarStatusTimer;
function paintSyncStatus(next) {
  if (sidebarStatus === next) return;
  sidebarStatus = next;
  document.querySelectorAll('.sidebar-sync .sync').forEach(el => { el.textContent = t(next); });
}
function report(s) {
  status = s;
  if (s === 'Saving on device…' || s === syncWorking) {
    // Don't alternate between writing locally and uploading on every keystroke.
    if (!sidebarStatusTimer && ['Opening…', 'Synced privately'].includes(sidebarStatus)) {
      sidebarStatusTimer = setTimeout(() => {
        sidebarStatusTimer = null;
        if (status === syncWorking) paintSyncStatus(syncWorking);
      }, 900);
    }
    return;
  }
  clearTimeout(sidebarStatusTimer);
  sidebarStatusTimer = null;
  // Warnings, conflicts, and offline state are always visible immediately.
  paintSyncStatus(s);
}
// A background sync must not replace a button between pointerdown and click.
let pressedPointer = null, pointerReleaseTimer, refreshPending = false;
function flushBackgroundRefresh() {
  if (!refreshPending || pressedPointer !== null) return;
  refreshPending = false;
  if (vaultReady && vault?.user && !(route === 'life' && (resolutionEditor || noteEditing)) && ['today', 'plots', 'archive', 'life', 'insights'].includes(route) && !document.activeElement?.matches('input,textarea,select,[aria-expanded=true],[role=option]') && !modal.open) render();
}
function requestBackgroundRefresh() {
  refreshPending = true;
  flushBackgroundRefresh();
}
function releasePress() {
  clearTimeout(pointerReleaseTimer);
  pressedPointer = null;
  positionDock();
  flushBackgroundRefresh();
}
document.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || !event.target.closest('button,a,summary,label')) return;
  clearTimeout(pointerReleaseTimer);
  pressedPointer = event.pointerId;
}, true);
document.addEventListener('pointerup', event => {
  // A scroll or a release outside the control might not dispatch a click.
  if (pressedPointer === event.pointerId) pointerReleaseTimer = setTimeout(releasePress, 360);
}, true);
document.addEventListener('pointercancel', event => {
  if (pressedPointer === event.pointerId) releasePress();
}, true);
document.addEventListener('click', () => {
  if (pressedPointer === null) return;
  clearTimeout(pointerReleaseTimer);
  pointerReleaseTimer = setTimeout(releasePress, 0);
}, true);
window.addEventListener('blur', releasePress);
function makeVault() {
  report('Opening…');
  return new Vault(report, requestBackgroundRefresh);
}
function auth() {
  if (location.hash === '#journal') history.replaceState(history.state, '', location.pathname + location.search);
  setLanguage(languagePreference(), {
    persist: false
  });
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.body.classList.remove('focus-mode');
  root.innerHTML = `<div class="auth"><section class="auth-photo"><div class="auth-illumination">${journalArt()}</div><div class="auth-cover-copy">${icon("moon")}<h1>${translate("A quiet place for your life.")}</h1></div></section><section class="auth-content"><div class="auth-inner"><div class="brand">still<span>.</span></div><h2>${authMode === 'register' ? translate("Make a little space.") : translate("Welcome back.")}</h2><form id="auth-form" method="post" autocomplete="on">${authMode === 'register' ? "<div class=\"field\"><label for=\"first-name\">" + translate("Your first name") + "</label><input id=\"first-name\" name=\"givenName\" autocomplete=\"given-name\" maxlength=\"60\" required></div>" : ''}<div class="field"><label for="email">${translate("Email address")}</label><input id="email" name="email" type="email" autocomplete="username" required placeholder="you@example.com"></div><div class="field"><label for="${authMode === 'register' ? 'new-password' : 'current-password'}">${translate("Password")}</label><div class="password-field"><input id="${authMode === 'register' ? 'new-password' : 'current-password'}" name="password" type="password" autocomplete="${authMode === 'register' ? 'new-password' : 'current-password'}" minlength="12" maxlength="256" required placeholder="${esc(translate("At least 12 characters"))}"><button type="button" class="password-toggle" data-action="toggle-password" aria-label="${esc(t('Show password'))}" aria-controls="${authMode === 'register' ? 'new-password' : 'current-password'}" aria-pressed="false">${icon('eye')}</button></div></div><p id="auth-error" class="error" role="alert"></p><button class="button primary" type="submit">${authMode === 'register' ? translate("Create account") : translate("Sign in")}</button></form><div class="switch-auth muted">${authMode === 'register' ? translate("Already have an account?") : translate("New to Still?")} ${button(authMode === 'register' ? translate("Sign in") : translate("Create account"), 'toggle-auth', 'ghost')}</div><p class="privacy">${icon('lock')}<span>${translate("End-to-end encrypted. Keep your password safe: it’s needed to unlock your journal.")}</span></p></div></section></div>`;
  const form = $('#auth-form');
  form.onsubmit = async e => {
    e.preventDefault();
    const f = e.currentTarget,
      submit = f.querySelector('[type=submit]'),
      kind = authMode,
      email = f.email.value,
      given = f.givenName?.value.trim();
    const password = f.elements.password;
    if (kind === 'register' && !given) {
      $('#auth-error').textContent = t('Enter your first name.');
      f.givenName.focus();
      return;
    }
    password.type = 'password';
    const reveal = f.querySelector('.password-toggle');
    reveal.setAttribute('aria-pressed', 'false');
    reveal.setAttribute('aria-label', t('Show password'));
    reveal.innerHTML = icon('eye');
    reveal.disabled = true;
    const modeButton = $('.switch-auth [data-action]');
    modeButton.disabled = true;
    submit.disabled = true;
    submit.textContent = t('Opening your journal…');
    try {
      vault = makeVault();
      await vault.open(email, password.value, kind);
      if (kind === 'register') await vault.set('settings', {
        ...settings(),
        name: given,
        language: languagePreference()
      });
      await vault.remember();
      vaultReady = true;
      route = 'today';
      date = dateKey();
      step = 0;
      // Successful navigation + removal of the intact form lets native password managers recognize success.
      history.replaceState(history.state, '', location.pathname + location.search + '#journal');
      render();
      window.scrollTo(0, 0);
    } catch (err) {
      $('#auth-error').textContent = t(err.message);
      submit.disabled = false;
      reveal.disabled = false;
      modeButton.disabled = false;
      submit.textContent = kind === 'register' ? t('Create account') : t('Sign in');
    }
  };
}
const nav = [['today', 'Today'], ['archive', 'Journal'], ['life', 'Life'], ['plots', 'Your year'], ['insights', 'Insights'], ['settings', 'Settings']];
function shell(content) {
  const section = route === 'ritual' ? 'today' : route === 'entry' ? 'archive' : route;
  return `<div class="layout" data-view="${section}"><aside class="sidebar">
 <div class="brand-block"><div class="brand">still<span>.</span></div></div>
 <time class="sidebar-date" datetime="${dateKey()}">${esc(dateLabel(dateKey()))}</time>
 <nav class="nav" aria-label="${esc(translate("Main navigation"))}">${nav.map(([r, n]) => `<button data-action="nav" data-route="${r}" ${section === r ? 'aria-current="page" class="active"' : ''}><span class="symbol" aria-hidden="true">${icon(r)}</span><span class="nav-label">${translate(n)}</span></button>`).join('')}</nav>
 <div class="sidebar-bottom">${button(icon('lock') + `<span><small>${t('Private journal')}</small><small class="sync" aria-live="polite">${esc(t(sidebarStatus))}</small></span>` + icon('sync'), 'sync', 'ghost sidebar-sync', 'aria-label="' + esc(t('Sync now')) + '"')}</div></aside>
 <section class="main">${content}</section></div>`;
}
function today() {
  return todayView({
    now: new Date(),
    settings,
    entry,
    allEntries,
    trackers,
    cue: todayCue(id => vault.get(id), settings(), new Date(), vault.records)
  });
}
function openDate(d, resume = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > dateKey()) return;
  date = d;
  route = 'ritual';
  const e = entry(d),
    list = active(d);
  step = resume ? resumeIndex(e, list) : 0;
  render();
  window.scrollTo(0, 0);
}
function readDay(d) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d > dateKey()) return;
  if (!vault.get('entry:' + d) && !bucketItems(vault.records).some(item=>item.completedOn===d)) {
    openDate(d);
    return;
  }
  if (entry(d).deleted) {
    route = 'archive';
    archiveMode = 'trash';
    render();
    return;
  }
  date = d;
  route = 'entry';
  render();
  window.scrollTo(0, 0);
}
function entryView() {
  const e = entry();
  if (!vault.get('entry:' + date)) return header(esc(dateLabel(date)), '', button(t('Edit this day'), 'edit-day', 'primary')) + bucketMilestones(vault.records, date);
  let html = header(esc(e.memory || translate("Daily journal")), esc(dateLabel(date)) + ' · ' + (e.completed ? translate("Completed") : translate("Draft")), '<div class="row">' + button(translate("Edit this day"), 'edit-day', 'primary') + button(translate("Move to trash"), 'trash-day', 'ghost') + '</div>');
  html += '<div class="row spread" style="margin-bottom:20px">' + button(translate("‹ Previous day"), 'day-prev') + button(translate("Next day ›"), 'day-next', '', date >= dateKey() ? 'disabled' : '') + "</div><div class=\"stack\"><section class=\"panel\"><h2>" + translate("Observations") + "</h2>";
  for (const [id, val] of Object.entries(e.answers || {})) html += '<div class="summary-row"><div><strong>' + esc(trackerName(trackers().find(t => t.id === id)) || id) + '</strong>' + (e.notes?.[id] ? '<p class="muted small">' + esc(e.notes[id]) + '</p>' : '') + '</div><span class="tag">' + esc(answerLabel(trackers().find(t => t.id === id), val)) + '</span></div>';
  if (e.notes?.['cry-why']) html += '<p class="muted small">' + translate('Tears:') + ' ' + esc(trackerOption(trackers().find(t => t.id === 'cry-reason'), e.notes['cry-why'])) + '</p>';
  html += '</section>';
  for (const [label, value] of [[translate("Reflection"), e.reflection], [translate("Journal"), e.text], [translate("One thing to remember"), e.memory], [translate("A thing you feel grateful for"), e.grateful], [translate("Intention for tomorrow"), e.intention]]) if (value) html += '<section class="panel"><h2>' + label + '</h2><p class="serif" style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;font-size:20px;margin-top:14px">' + esc(value) + '</p></section>';
  if (e.attachments?.length) html += "<section class=\"panel\"><h2>" + translate("Memories") + "</h2>" + attachments(e, false) + '</section>';
  return html + bucketMilestones(vault.records, date) + '</div>';
}
function ritual() {
  return ritualView({
    active,
    entry,
    step,
    focus,
    date
  });
}
function carpetModel() {
  return createCarpet({
    entries: allEntries(),
    trackers: trackers(),
    year,
    today: dateKey(),
    locale: locale(),
    t,
    manualOrder: settings().plotOrder,
    trackerName,
    optionLabel: trackerOption,
    groupLabel: trackerGroup,
    labels: {
      all: t('All questions'),
      order: t('Your order'),
      alphabetical: t('A to Z'),
      most: t('Most answered'),
      least: t('Least answered'),
      category: t('Question category'),
      sort: t('Sort charts'),
      expand: t('Expand'),
      none: t('No answer'),
      recorded: t('Recorded'),
      some: t('Multiple selections'),
      legacy: t('Earlier answers'),
      readout: t('Select a day'),
      writing: t('Writing'),
      reflection: t('Reflection'),
      text: t('Journal writing'),
      memory: t('One thing to remember'),
      intention: t('Intention for tomorrow'),
      grateful: t('Gratitude'),
      media: t('Photos and voice notes'),
      duration: t('min'),
      observationCount: (n, y, raw) => t(raw === 1 ? '{count} answer in {year}' : '{count} answers in {year}', {
        count: n,
        year: y
      })
    }
  });
}
function plots() {
  const model = carpetModel(),
    items = model.list(plotGroup, plotSort);
  return header(translate("Your year"), '', `<div class="row period-control">${button('‹', 'year-prev')}<strong>${year}</strong>${button('›', 'year-next', '', year >= new Date().getFullYear() ? 'disabled' : '')}</div>`) + `<div class="year-tools"><div class="year-primary">${model.controls({
    group: plotGroup,
    sort: plotSort
  })}</div><div class="year-secondary">${button(translate("Compare previous year"), 'compare')}${button(translate("Customize trackers"), 'nav', 'ghost', 'data-route="settings"')}</div></div>${bucketMilestones(vault.records, String(year))}<div class="cards carpet-cards">${items.map((item, i) => model.render(item, false, year, null, {
    reorder: plotSort === 'order',
    up: items[i - 1]?.id,
    down: items[i + 1]?.id
  })).join('')}</div>`;
}
function movePlot(id, target, direction) {
  const order = carpetModel().reorder(id, target, plotGroup);
  if (!order) return;
  setSettings({
    plotOrder: order
  });
  render();
  if (direction) {
    const btn = [...root.querySelectorAll('[data-action="move-plot"]')].filter(el => el.dataset.id === id && !el.disabled);
    (btn.find(el => el.dataset.direction === direction) || btn[0])?.focus();
  }
  toast(t('Chart order saved.'));
}
installCarpetReorder(root, movePlot);
function calendar() {
  const milestones = new Set(bucketItems(vault.records).filter(item=>item.completedOn).map(item=>item.completedOn));
  const first = new Date(archiveYear, month, 1),
    offset = (first.getDay() + 6) % 7,
    num = new Date(archiveYear, month + 1, 0).getDate();
  return `<div class="panel"><div class="section-title">${button('‹', 'month-prev')}<h3>${first.toLocaleDateString(locale(), {
    month: 'long',
    year: 'numeric'
  })}</h3>${button('›', 'month-next')}</div><div class="calendar">${Array.from({
    length: 7
  }, (_, i) => '<small style="text-align:center">' + new Intl.DateTimeFormat(locale(), {
    weekday: 'short',
    timeZone: 'UTC'
  }).format(Date.UTC(2024, 0, i + 1)) + '</small>').join('')}${'<span></span>'.repeat(offset)}${Array.from({
    length: num
  }, (_, i) => {
    const k = dateKey(new Date(archiveYear, month, i + 1)),
      e = entry(k), milestone = milestones.has(k);
    return `<button class="day ${vault.get('entry:' + k) ? 'filled' : ''} ${k === dateKey() ? 'today' : ''}" data-action="open-date" aria-label="${esc(dateLabel(k) + (milestone ? ' · ' + t('Bucket list moments') : ''))}" data-date="${k}" ${k > dateKey() ? 'disabled' : ''}>${i + 1}<small>${e.completed ? '✓' : vault.get('entry:' + k) ? '·' : ''}${milestone ? ' ✦' : ''}</small></button>`;
  }).join('')}</div></div>`;
}
function searchEntries() {
  const needle = query.trim().toLocaleLowerCase(locale());
  if (!needle) return allEntries();
  const catalog = new Map(trackers().map(t => [t.id, t]));
  return allEntries().filter(e => [e.text, e.reflection, e.memory, e.grateful, e.intention, e.date, ...Object.values(e.notes || {}), ...Object.entries(e.answers || {}).flatMap(([id, value]) => [value, answerLabel(catalog.get(id), value)])].join(' ').toLocaleLowerCase(locale()).includes(needle));
}
function archive() {
  const arr = archiveMode === 'timeline' ? searchEntries() : [];
  return header(translate("Your journal"), '', button(icon('calendar') + translate("Choose a date"), 'choose-date')) + `<div class="filters archive-filters"><input id="search" type="search" aria-label="${esc(translate('Search your journal'))}" placeholder="${esc(translate('Search your journal'))}" value="${attr(query)}"><select id="archive-mode" aria-label="${esc(translate("Journal view"))}"><option value="timeline" ${archiveMode === 'timeline' ? 'selected' : ''}>${translate("Timeline")}</option><option value="calendar" ${archiveMode === 'calendar' ? 'selected' : ''}>${translate("Calendar")}</option><option value="chapters" ${archiveMode === 'chapters' ? 'selected' : ''}>${translate("Life chapters")}</option><option value="trash" ${archiveMode === 'trash' ? 'selected' : ''}>${translate("Trash")}</option></select></div>${archiveMode === 'calendar' ? calendar() : archiveMode === 'chapters' ? chapters() : archiveMode === 'trash' ? trashView() : `<div class="entry-list" id="entries">${entryList(arr)}</div>`}`;
}
function trashView() {
  const items = Object.entries(vault.records).filter(([id, r]) => id.startsWith('entry:') && r.data.deleted);
  return '<div class="stack">' + (items.length ? items.map(([id, r]) => '<section class="panel row spread"><div><h3>' + esc(dateLabel(id.slice(6))) + '</h3><p class="muted">' + esc(r.data.memory || translate("Daily journal")) + '</p></div>' + button(translate("Restore"), 'restore-day', '', 'data-date="' + attr(id.slice(6)) + '"') + '</section>').join('') : "<section class=\"panel empty\">" + translate("Your trash is empty.") + "</section>") + '</div>';
}
function chapters() {
  const arr = Object.entries(vault.records).filter(([id, r]) => id.startsWith('chapter:') && !r.data.deleted);
  return `<div class="row spread" style="margin-bottom:15px"><h2>${translate("Life chapters")}</h2>${button(translate("New chapter"), 'new-chapter', 'primary')}</div><div class="stack">${arr.map(([id, r]) => `<section class="panel"><h3>${esc(r.data.title)}</h3><p class="muted">${esc(dateLabel(r.data.start))} — ${esc(r.data.end ? dateLabel(r.data.end) : translate('Present'))}</p><p style="white-space:pre-wrap">${esc(r.data.description)}</p><p class="muted">${allEntries().filter(e => e.date >= r.data.start && (!r.data.end || e.date <= r.data.end)).length} journal pages</p>${button(translate("View pages"), 'chapter-pages', '', 'data-id="' + id + '"')} ${button(translate("Edit"), 'edit-chapter', 'ghost', 'data-id="' + id + '"')}</section>`).join('') || "<section class=\"panel empty\">" + translate("Give a chapter of your life a name.") + "</section>"}</div>`;
}
function letters() {
  const arr = Object.entries(vault.records).filter(([id,r])=>id.startsWith('letter:')&&!r.data.deleted);
  return `<div class="stack">${arr.map(([id,r])=>{
    const ready=r.data.open<=dateKey(),unread=ready&&!r.data.openedAt;
    return `<section class="panel letter-card" id="letter-${attr(id)}"><div class="section-title"><div><h3>${esc(r.data.title)}</h3><p class="muted small">${t(ready?unread?'Ready to open':'Opened letter':'Sealed until')} · ${esc(dateLabel(r.data.open))}</p></div>${unread?button(t('Open letter'),'read-letter','', 'data-id="'+attr(id)+'"'):''}</div>${ready&&!unread?'<p style="white-space:pre-wrap">'+esc(r.data.text)+'</p>':''}</section>`;
  }).join('') || '<section class="panel empty">'+t('Write something today for the person you will become.')+'</section>'}</div>`;
}
const lifeViews = [
  ['bucket','Bucket list','compass','Bucket list'],
  ['resolutions','New Year’s resolutions','sparkle','Resolutions'],
  ['letters','Future letters','feather','Future letters'],
  ['notes','Notes','archive','Notes']
];
function life() {
  const current=lifeViews.find(([mode])=>mode===lifeMode);
  const tabs=sectionTabs({label:t('Life view'),action:'life-view',className:'life-tabs',items:lifeViews.map(([value,,symbol,label])=>({value,label:t(label),icon:symbol,selected:lifeMode===value}))});
  let content = '', action='';
  if (lifeMode==='bucket') {content=bucketView(vault.records,{embedded:true});action=button(icon('plus')+t('Add a wish'),'new-bucket','primary');}
  if (lifeMode==='letters') {content=letters();action=button(icon('plus')+t('Write a letter'),'new-letter','primary');}
  if (lifeMode==='resolutions') content=`<div class="filters"><input id="life-search" type="search" aria-label="${attr(t('Search resolutions'))}" placeholder="${attr(t('Search resolutions'))}" value="${attr(lifeQuery)}"></div><div class="stack" id="resolution-entries">${resolutionArchive(vault.records,new Date(),{query:lifeQuery,editor:resolutionEditor,locale:locale()})}</div>`;
  if (lifeMode==='notes') {
    content=noteEditing ? noteEditor(noteEditing.data) :
      `<div class="filters"><input id="life-search" type="search" aria-label="${attr(t('Search notes'))}" placeholder="${attr(t('Search notes'))}" value="${attr(lifeQuery)}"></div><div id="note-cards">${noteCards(vault.records,lifeQuery)}</div>`;
    if(!noteEditing) action=button(icon('plus')+t('New note'),'new-note','primary');
  }
  return header(t(current[1]),'',action)+tabs+content;
}
function openLife(mode) {
  if (!lifeViews.some(([key])=>key===mode)) return;
  if (route!=='life'||lifeMode!==mode) {
    resolutionEditor=null;
    noteEditing=null;
    lifeQuery='';
  }
  route='life';lifeMode=mode;focus=false;render();window.scrollTo(0,0);
}
function openNote(id) {
  const original=vault.get(id);
  if (!id?.startsWith(notePrefix)||!original||original.deleted) return;
  noteEditing={id,original,data:structuredClone(original)};
  lifeMode='notes';route='life';render();window.scrollTo(0,0);
}
// Like the resolution editor, notes persist every edit through the encrypted
// vault, keeping stale device edits as recovery drafts instead of overwriting.
function saveNote(editor) {
  const owner=vault;
  editor.data.updatedAt=Date.now();
  const data=structuredClone(editor.data);
  let write;
  try {
    if (owner.get(editor.id)!==editor.original) {
      editor.recovery??='recovery:'+crypto.randomUUID();
      write=owner.set(editor.recovery,{recordId:editor.id,recoveredAt:Date.now(),record:data});
    } else {
      write=owner.set(editor.id,data);
      editor.original=owner.get(editor.id);
    }
  } catch(e) {write=Promise.reject(e);}
  const pending=write.then(()=>{
    if(editor.pending===pending) {
      editor.pending=null;editor.failed=false;
      if(noteEditing===editor) $('#note-error')?.replaceChildren(editor.recovery?t('Another device edited this note. Your changes are in Recovered drafts.'):'');
    }
    return true;
  },()=>{
    if(editor.pending===pending) {
      editor.pending=null;editor.failed=true;
      if(noteEditing===editor) $('#note-error')?.replaceChildren(t('Device storage failed — keep this tab open'));
    }
    return false;
  });
  return editor.pending=pending;
}
async function finishNote() {
  const editor=noteEditing;
  if (!editor) return true;
  let ok=editor.failed?await saveNote(editor):true;
  while(editor.pending) ok=await editor.pending;
  if(!ok||editor.failed) {toast(t('Device storage failed — keep this tab open'));return false;}
  if(editor.recovery) toast(t('Another device edited this note. Your changes are in Recovered drafts.'));
  if(noteEditing===editor) noteEditing=null;
  return true;
}
function createNote() {
  const owner=vault;
  showModal(t('New note'),noteForm());
  const form=$('#new-note-form');
  form.onsubmit=async e=>{
    e.preventDefault();
    if(vault!==owner||!vaultReady) return;
    const submit=form.querySelector('[type=submit]');
    submit.disabled=true;
    try {
      const id=notePrefix+crypto.randomUUID();
      await owner.set(id,newNote(form.elements.title.value,form.elements.type.value));
      if(vault===owner&&form.isConnected){modal.close();openNote(id);}
    }catch(error){form.querySelector('.error').textContent=t(error.message);}
    finally{submit.disabled=false;}
  };
  form.elements.title.focus();
}
function insights() {
  return insightsView({
    allEntries,
    trackers,
    insightMonth,
    association,
    vault,
    aiRunning,
    aiResult
  });
}
function settingsView() {
  const s = settings(),
    catalog = trackers(),
    groups = [...new Set(catalog.map(t => t.group))];
  return header(translate("Make it yours")) + `<section class="panel settings-group"><h2>${translate("Preferences")}</h2><div class="row spread" style="margin-top:15px"><label for="display-name">${translate("Your first name")}</label><input id="display-name" value="${attr(s.name || '')}" placeholder="${esc(translate("Optional"))}"></div><div class="row spread" style="margin-top:15px"><label for="theme">${translate("Appearance")}</label><select id="theme">${['auto', 'light', 'dark'].map(x => `<option value="${x}" ${s.theme === x ? 'selected' : ''}>${translate(x[0].toUpperCase() + x.slice(1))}</option>`).join('')}</select></div><div class="row spread" style="margin-top:15px"><label for="language">${translate("Language")}</label><select id="language"><option value="auto" ${(s.language ?? languagePreference()) === 'auto' ? 'selected' : ''}>${translate("Browser default")}</option>${[['en', 'English'], ['de', 'Deutsch'], ['fr', 'Français']].map(([value, label]) => `<option value="${value}" ${(s.language ?? languagePreference()) === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div></section><section class="panel settings-group"><div class="section-title"><h2>${translate("Daily trackers")}</h2>${button(translate("New tracker"), 'new-tracker', 'primary')}</div><p class="muted small">${translate("Only enabled trackers appear in the ritual. Turning one off preserves its history.")}</p>${groups.map(g => `<details class="tracker-group" data-group="${attr(g)}"><summary>${esc(trackerGroup(g))}</summary>${catalog.filter(t => t.group === g).map(t => `<div class="tracker-row"><div><strong>${esc(trackerName(t))}</strong><p>${esc(trackerQuestion(t))}${t.condition ? " " + translate("· Conditional") : ''}${t.hidden ? " " + translate("· Hidden plot") : ''}</p></div><div class="row"><input class="switch" type="checkbox" data-tracker-toggle="${attr(t.id)}" aria-label="${attr(translate('Enable {tracker}', {
    tracker: trackerName(t)
  }))}" ${t.active ? 'checked' : ''}>${button(translate("Edit"), 'edit-tracker', 'ghost', 'data-id="' + attr(t.id) + '"')}</div></div>`).join('')}</details>`).join('')}</section><section class="panel settings-group"><h2>${translate("Daily ritual reminder")}</h2><p class="muted small">${translate("An optional quiet reminder in your own calendar. No streaks or missed-day notifications.")}</p><div class="row" style="margin-top:12px"><input type="time" id="reminder-time" value="21:00" aria-label="${esc(translate("Reminder time"))}">${button(translate("Add daily calendar reminder"), 'reminder')}</div></section><section class="panel settings-group"><h2>${translate("Account & privacy")}</h2><p class="muted" style="margin:10px 0">${esc(vault.user.email)} · ${esc(t(status))}</p><label class="row spread privacy-setting"><span><strong>${t("Lock on every reload")}</strong><small>${t("Require your password each time Still opens or reloads, on every device.")}</small></span><input id="lock-on-reload" class="switch" type="checkbox" ${s.lockOnReload === true ? 'checked' : ''}></label><div class="row">${button(translate("Sync now"), 'sync')}${button(translate("Review conflicts"), 'conflicts')}${vault.recoveredDrafts().length ? button(translate("Recovered drafts"), 'recovered-drafts') : ''}${button(translate("Encrypted backup"), 'export-encrypted')}${button(translate("Restore backup"), 'import-backup')}${button(translate("Export JSON"), 'export-json')}${button(translate("Export Markdown"), 'export-md')}${button(translate("Print / PDF"), 'print')}${button(translate("Lock / reauthenticate"), 'lock') + button(translate("Sign out"), 'logout', 'danger')}</div><input id="backup-input" type="file" accept="application/json,.json" hidden><p class="muted small" style="margin-top:12px">${translate("Your encrypted offline vault is saved on this browser. Signing out locks that encrypted copy. The encrypted backup is password-protected. JSON, Markdown and printed copies are not. Only your password unlocks journal contents. The server stores ciphertext, not journal keys.")}</p></section><section class="panel settings-group about-still"><div class="about-mark">${icon('sprig')}</div><div><h2>${translate("About Still")}</h2><p><strong>Still 2.5.1</strong> · <time datetime="2026-12">${translate("December 2026")}</time></p><p class="muted small">${translate("Created by GPT-6.2 Sol under the supervision of Merlin Hof.")}</p><a class="about-link" href="https://github.com/MerlinHof/still-journal" target="_blank" rel="noopener noreferrer">${t("Still on GitHub")}</a></div></section>`;
}
let renderedRoute = '';
setLanguage(languagePreference(), {
  persist: false
});
const opening = root.querySelector('.loading p');
if (opening) opening.textContent = t('Opening your journal…');
function render() {
  if (!vault?.user) {
    renderedRoute = '';
    return auth();
  }
  refreshPending = false;
  setLanguage(settings().language ?? languagePreference());
  applyTheme();
  document.body.classList.toggle('focus-mode', focus && route === 'ritual');
  const view = {
    today,
    ritual,
    entry: entryView,
    plots,
    archive,
    life,
    insights,
    settings: settingsView
  }[route] || today;
  const openGroups = route === 'settings' && renderedRoute === 'settings'
    ? new Set(Array.from(root.querySelectorAll('.tracker-group[open]'), el => el.dataset.group))
    : null;
  const screen = route === 'ritual' ? route + ':' + step : route === 'life' ? route + ':' + lifeMode + (noteEditing ? ':'+noteEditing.id : '') : route;
  paint(root, shell(view()), screen !== renderedRoute);
  if (openGroups?.size) {
    for (const group of root.querySelectorAll('.tracker-group')) {
      group.open = openGroups.has(group.dataset.group);
    }
  }
  renderedRoute = screen;
  enhanceSelects(root);
}
function showModal(title, html) {
  modal.classList.remove('wide-modal');
  modal.setAttribute('aria-labelledby', 'dialog-title');
  modal.innerHTML = `<div class="section-title"><h2 id="dialog-title">${esc(title)}</h2>${button('×', 'close-modal', 'ghost', "aria-label=\"" + esc(translate("Close dialog")) + "\"")}</div>${html}`;
  enhanceSelects(modal);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function editBucket(id) {
  const owner = vault, original = id ? owner.get(id) : null;
  if (id && (!id.startsWith(bucketPrefix) || !original || original.deleted)) return;
  const item = id ? bucketItems(owner.records).find(x => x.id === id) : null;
  showModal(t(id ? 'Edit wish' : 'Add a wish'), bucketForm(item));
  const form = $('#bucket-form'), completed = form.elements.completed, when = form.elements.completedOn;
  completed.onchange = () => {
    $('#bucket-date-field').hidden = !completed.checked;
    when.disabled = !completed.checked;
  };
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (vault !== owner || !vaultReady) return;
    const title = form.elements.title.value.trim(), completedOn = completed.checked ? when.value : '';
    if (!title || title.length > 500) return;
    if (completedOn && !validBucketDate(completedOn)) {
      form.querySelector('.error').textContent = t('Choose a valid date, not in the future.');
      return;
    }
    const data = {title, completed:completed.checked, completedOn, createdAt:original?.createdAt || Date.now()};
    const key = id || bucketPrefix + crypto.randomUUID();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      // Each wish is a separate encrypted record. Never silently overwrite
      // an edit which arrived from another device while this dialog was open.
      if (id && owner.get(id) !== original) {
        owner.keepDraft(key, data);
        await owner.persistEdit();
        form.querySelector('.error').textContent = t('This wish changed on another device. Your edit is in Recovered drafts.');
        return;
      }
      await owner.set(key, data);
      if (vault === owner && form.isConnected) {modal.close();render();}
    } catch (error) {form.querySelector('.error').textContent = t(error.message);}
    finally {submit.disabled = false;}
  };
  form.elements.title.focus();
}
function trackerForm(t) {
  editingTracker = t ? structuredClone(t) : {
    id: crypto.randomUUID(),
    group: 'Personal',
    name: '',
    question: '',
    type: 'choice',
    active: true,
    hidden: false,
    options: [{
      label: 'No',
      color: '#deded3'
    }, {
      label: 'Yes',
      color: '#83a491'
    }],
    condition: null
  };
  trackerDialog();
}
function confirmDeleteTracker(id) {
  const tracker = trackers().find(t => t.id === id);
  if (!tracker) return;
  const owner = vault;
  const dependent = trackers().some(t => t.condition?.tracker === id);
  showModal(t('Delete {tracker}?', {tracker:trackerName(tracker)}), `<form id="delete-tracker-form" class="stack">
    <p>${esc(t('This permanently deletes this tracker, its past answers and notes, and its carpet plot. To keep the history, turn off the tracker instead.'))}</p>
    ${dependent ? '<p>' + esc(t('Questions that depend on this tracker will be turned off. Their history will stay.')) + '</p>' : ''}
    <p class="muted small">${esc(t('Backups you already saved are not changed.'))}</p>
    <div class="row"><button type="button" class="button" data-action="close-modal" autofocus>${t('Cancel')}</button><button type="submit" class="button danger">${t('Delete permanently')}</button></div>
    <p class="error" role="alert"></p></form>`);
  const form = $('#delete-tracker-form');
  form.querySelector('[autofocus]').focus();
  form.onsubmit = async event => {
    event.preventDefault();
    if (vault !== owner) return;
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      await owner.deleteTracker(id, settings());
      if (vault !== owner) return;
      modal.close();
      render();
      toast(t('Tracker deleted'));
    } catch (error) {
      submit.disabled = false;
      form.querySelector('.error').textContent = t('Device storage failed — keep this tab open');
    }
  };
}
function trackerDialog() {
  const t = editingTracker;
  showModal(t.name ? translate("Edit tracker") : translate("New tracker"), `<form id="tracker-form"><div class="field"><label for="tracker-name">${translate("Name")}</label><input id="tracker-name" name="name" required value="${attr(t.name)}"></div><div class="field"><label for="tracker-question">${translate("Daily question")}</label><input id="tracker-question" name="question" required value="${attr(t.question)}"></div><div class="field"><label for="tracker-group">${translate("Category")}</label><input id="tracker-group" name="group" required value="${attr(t.group)}"></div><div class="field"><label for="tracker-type">${translate("Answer type")}</label><select id="tracker-type" name="type">${['choice', 'multi', 'number', 'duration'].map(x => `<option value="${x}" ${t.type === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div><div id="options-edit" ${!['choice', 'multi'].includes(t.type) ? 'hidden' : ''}><label>${translate("Answer options")}</label><div class="options-editor">${t.options.map((o, i) => `<div class="option-editor"><input type="color" aria-label="Option ${i + 1} colour" value="${safeColor(o.color)}" data-color-index="${i}"><input type="text" aria-label="Option ${i + 1} label" data-label-index="${i}" value="${attr(o.label)}" ${['choice', 'multi'].includes(t.type) ? 'required' : ''}>${button('−', 'remove-option', 'ghost', 'data-index="' + i + '"')}</div>`).join('')}</div>${button(translate("+ Add option"), 'add-option', 'ghost')}</div><div class="field"><label for="condition-parent">${translate("Ask only after another answer (optional)")}</label><select id="condition-parent" name="conditionParent"><option value="">${translate("Always ask")}</option>${trackers().filter(x => x.id !== t.id && x.type === 'choice' && !x.condition).map(x => `<option value="${attr(x.id)}" ${t.condition?.tracker === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>${t.condition?.tracker ? `<div class="condition-options">${(trackers().find(x => x.id === t.condition.tracker)?.options || []).map(o => `<label><input type="checkbox" name="conditionValue" value="${attr(o.label)}" ${t.condition.values?.includes(o.label) ? 'checked' : ''}> ${esc(o.label)}</label>`).join('')}</div>` : ''}</div><label><input type="checkbox" name="hidden" ${t.hidden ? 'checked' : ''}> ${translate("Hide carpet plot")}</label><div class="row spread">${trackers().some(x => x.id === t.id) ? button(translate("Delete tracker"), 'delete-tracker', 'ghost danger', 'data-id="' + attr(t.id) + '"') : ''}<button class="button primary" type="submit">${translate("Save tracker")}</button></div></form>`);
  $('#tracker-form').onsubmit = e => {
    e.preventDefault();
    captureTracker();
    const t = editingTracker;
    if (t.condition && !t.condition.values.length) {
      toast(translate("Choose at least one triggering answer."));
      return;
    }
    if (t.condition && trackers().some(x => x.condition?.tracker === t.id)) {
      toast(translate("A tracker with dependent questions must remain unconditional."));
      return;
    }
    if (['choice', 'multi'].includes(t.type) && (t.options.length < 2 || new Set(t.options.map(o => o.label.trim())).size !== t.options.length)) {
      toast(translate("Use at least two unique options."));
      return;
    }
    const old = trackers(),
      i = old.findIndex(x => x.id === t.id),
      next = structuredClone(old);
    if (i < 0) next.push(t);else {
      const used = allEntries().some(e => e.answers?.[t.id] !== undefined);
      if (used && old[i].type !== t.type) {
        toast(translate("Create a new tracker to change the type of recorded answers."));
        return;
      }
      if (used && old[i].options.some(o => !t.options.some(n => n.label === o.label))) {
        toast(translate("Historical option labels must be preserved. Create a new tracker for changed wording."));
        return;
      }
      next[i] = t;
    }
    setSettings({
      trackers: next
    });
    modal.close();
    render();
    toast(translate("Tracker saved"));
  };
}
function captureTracker() {
  const f = $('#tracker-form');
  if (!f) return;
  for (const k of ['name', 'question', 'group', 'type']) editingTracker[k] = f.elements[k].value;
  const parent = f.elements.conditionParent.value;
  editingTracker.condition = parent ? {
    tracker: parent,
    values: [...f.querySelectorAll('[name=conditionValue]:checked')].map(x => x.value)
  } : null;
  editingTracker.hidden = f.elements.hidden.checked;
  f.querySelectorAll('[data-label-index]').forEach(x => editingTracker.options[Number(x.dataset.labelIndex)].label = x.value);
  f.querySelectorAll('[data-color-index]').forEach(x => editingTracker.options[Number(x.dataset.colorIndex)].color = x.value);
}
async function restoreBackup(file) {
  if (!file) return;
  try {
    if (file.size > 100 * 1024 * 1024) throw Error(translate("Backup exceeds the 100 MB browser import limit."));
    const parsed = JSON.parse(await file.text()),
      records = await vault.importEncrypted(parsed);
    if (!records || typeof records !== 'object' || Array.isArray(records)) throw Error(translate("Invalid backup."));
    const entries = Object.entries(records).filter(([id, r]) => /^(entry:\d{4}-\d{2}-\d{2}|month:\d{4}-\d{2}|settings|resolution:\d{4}|tracker-deletion:[a-z0-9-]+|chapter:[a-z0-9-]+|letter:[a-z0-9-]+|bucket:[a-z0-9-]+|note:[a-z0-9-]+)$/i.test(id) && r?.data && typeof r.data === 'object' && !vault.get(id));
    showModal(translate("Restore encrypted backup"), '<p>' + translate(entries.length === 1 ? 'Restore one missing record. Existing records will not be overwritten.' : 'Restore {count} missing records. Existing records will not be overwritten.', {
      count: entries.length
    }) + '</p><div class="row">' + button(translate("Restore missing records"), 'confirm-restore', 'primary') + '</div>');
    const owner = vault;
    modal.querySelector('[data-action=confirm-restore]').onclick = () => {
      if (vault !== owner) return;
      for (const [id, r] of entries.filter(([id]) => id.startsWith(trackerDeletionPrefix))) vault.set(id, r.data);
      vault.purgeDeletedTrackers();
      for (const [id, r] of entries.filter(([id]) => !id.startsWith(trackerDeletionPrefix))) vault.set(id, r.data);
      modal.close();
      render();
      toast(translate("Backup restored locally; syncing encrypted records."));
    };
  } catch (e) {
    toast(translate(e.message) || translate("Could not decrypt backup."));
  }
}
function download(name, type, content) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], {
    type
  }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportMarkdown() {
  const pages = allEntries().reverse().map(e => '# ' + e.date + '\n\n' + Object.entries(e.answers || {}).map(([id, v]) => '- ' + (trackers().find(t => t.id === id)?.name || id) + ': ' + v).join('\n') + '\n\n## Reflection\n' + e.reflection + '\n\n## Journal\n' + e.text + '\n\n## Memory\n' + e.memory + '\n\n## Intention\n' + e.intention).join('\n\n---\n\n');
  const resolutions = Object.entries(vault.records).filter(([id, row]) => /^resolution:\d{4}$/.test(id) && resolutionGoals(row.data).length)
    .sort(([a],[b]) => a.localeCompare(b)).map(([id,row]) => '# ' + resolutionTitle(Number(id.slice(11))) + '\n\n' + resolutionGoals(row.data).map(g => '## ' + g.title + (g.note ? '\n\n' + g.note : '')).join('\n\n'));
  return [pages, ...resolutions, bucketMarkdown(vault.records), notesMarkdown(vault.records)].filter(Boolean).join('\n\n---\n\n');
}
async function addAttachment(file) {
  if (!file) return;
  const initialOwner = vault,
    initialDate = date;
  if (file.size > 700000 && file.type.startsWith('image/')) {
    try {
      const bitmap = await createImageBitmap(file),
        canvas = document.createElement('canvas'),
        scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .72));
      if (blob) file = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
        type: 'image/jpeg'
      });
    } catch {}
  }
  if (file.size > 700000) {
    toast(translate("Choose an attachment smaller than 700 KB."));
    return;
  }
  if (!/^(image\/(png|jpeg|webp|gif)|audio\/[a-zA-Z0-9.+-]+(?:;codecs=[a-zA-Z0-9.+-]+)?)$/.test(file.type)) {
    toast(translate("Choose a PNG, JPEG, WebP, GIF or audio file."));
    return;
  }
  if (vault !== initialOwner || initialOwner.closed) return;
  if ((entry(initialDate).attachments || []).length >= 5) {
    toast(translate("Maximum five attachments per day."));
    return;
  }
  const target = initialDate,
    owner = initialOwner;
  const reader = new FileReader();
  reader.onload = () => {
    if (vault !== owner || owner.closed || owner.closing) return;
    if ((entry(target).attachments || []).length >= 5) {
      toast(translate("Maximum five attachments per day."));
      return;
    }
    updateEntry({
      attachments: [...(entry(target).attachments || []), {
        name: file.name || translate("Voice note"),
        url: reader.result
      }]
    }, target);
    if (date === target && route === 'ritual') render();
  };
  reader.readAsDataURL(file);
}
const blankGoal = () => ({title:'',note:''});
function editResolution(year) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return;
  const original = vault.get(resolutionId(year));
  resolutionEditor = {year, original, goals: [...structuredClone(resolutionGoals(original)), blankGoal()]};
  route = 'life';
  lifeMode = 'resolutions';
  lifeQuery = '';
  render();
  $('#goal-title-' + (resolutionEditor.goals.length - 1))?.focus();
}
function updateGoalFields(focusIndex) {
  const {goals} = resolutionEditor;
  $('#resolution-goal-fields').innerHTML = goals.map((g, i) => resolutionGoalRow(g, i, i === goals.length - 1)).join('');
  $('#goal-title-' + focusIndex)?.focus();
}
function autosaveGoals(editor) {
  const owner = vault, id = resolutionId(editor.year);
  const goals = editor.goals.filter(g => g.title.trim());
  const saved = {goals};
  if (editor.pending && JSON.stringify(saved) === editor.last) return editor.pending;
  if (!editor.pending && !editor.error && JSON.stringify(goals) === JSON.stringify(resolutionGoals(editor.original))) return Promise.resolve(true);
  editor.last = JSON.stringify(saved);
  editor.error = '';
  let write;
  try {
    if (owner.get(id) !== editor.original) {
      // Keep stale edits as an encrypted recovery draft rather than replacing
      // the newer copy from another device.
      editor.recovery ??= 'recovery:' + crypto.randomUUID();
      write = owner.set(editor.recovery, {recordId:id,recoveredAt:Date.now(),record:saved});
    } else {
      write = owner.set(id, saved);
      editor.original = owner.get(id);
    }
  } catch (error) {
    write = Promise.reject(error);
  }
  const done = write.then(() => {
    if (editor.pending === done) {
      editor.pending = null;
      editor.error = editor.recovery ? t('Another device edited these goals. Your changes are in Recovered drafts.') : '';
      if (resolutionEditor === editor) $('#resolution-form .error')?.replaceChildren(editor.error);
    }
    return true;
  }, () => {
    if (editor.pending === done) {
      editor.pending = null;
      editor.error = t('Device storage failed — keep this tab open');
      if (resolutionEditor === editor) $('#resolution-form .error')?.replaceChildren(editor.error);
    }
    return false;
  });
  return editor.pending = done;
}
async function finishResolution() {
  const editor=resolutionEditor;
  if (!editor) return true;
  let ok=await autosaveGoals(editor);
  while(editor.pending) ok=await editor.pending;
  if (!ok) {toast(t('Device storage failed — keep this tab open'));return false;}
  if (editor.recovery) toast(editor.error);
  if(resolutionEditor===editor) resolutionEditor=null;
  return true;
}
document.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id !== 'resolution-form' || !resolutionEditor || !vaultReady) return;
  event.preventDefault();
  const editor = resolutionEditor;
  let saved = await autosaveGoals(editor);
  while (editor.pending) saved = await editor.pending;
  if (!saved || resolutionEditor !== editor || !form.isConnected) return;
  resolutionEditor = null;
  if (editor.recovery) toast(editor.error);
  render();
  $(`[data-action="edit-resolution"][data-year="${editor.year}"]`)?.focus({preventScroll:true});
});
function recordForm(kind, id) {
  const old = id ? vault.get(id) : null;
  showModal(kind === 'chapter' ? translate("Life chapter") : translate("Letter to your future self"), `<form id="record-form"><div class="field"><label>${translate("Title")}</label><input name="title" required value="${attr(old?.title || '')}"></div>${kind === 'chapter' ? `<div class="field"><label>${translate("Start date")}</label><input name="start" type="date" required value="${attr(old?.start || dateKey())}"></div><div class="field"><label>${translate("End date (optional)")}</label><input name="end" type="date" value="${attr(old?.end || '')}"></div><label>${translate("Description")}</label><textarea name="description">${esc(old?.description || '')}</textarea>` : `<div class="field"><label>${translate("Open on")}</label><input type="date" name="open" min="${dateKey()}" required></div><label>${translate("Your letter")}</label><textarea name="text" required></textarea><p class="muted small">${translate("The date is a gentle seal in the interface, not a cryptographic time lock.")}</p>`}<button type="submit" class="button primary">${translate("Save")}</button></form>`);
  $('#record-form').onsubmit = e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (kind === 'chapter' && data.end && data.end < data.start) {
      toast(translate("End date must be after start date."));
      return;
    }
    vault.set(id || kind + ':' + crypto.randomUUID(), data);
    modal.close();
    render();
  };
}
function showRecovered() {
  const drafts = vault.recoveredDrafts();
  showModal(translate("Recovered drafts"), "<p class=\"muted\">" + translate("Device edits preserved when a sync conflict was resolved. Restoring a draft creates a new edit.") + "</p><div class=\"stack\">" + drafts.map(d => {
    const label = d.recordId.startsWith('entry:') ? dateLabel(d.recordId.slice(6)) : d.recordId.split(':')[0];
    const preview = d.record?.text || d.record?.reflection || d.record?.memory || d.record?.title || translate("Encrypted journal data");
    return `<section class="panel"><h3>${esc(label)}</h3><p class="muted small">${esc(new Date(d.recoveredAt).toLocaleString(locale()))}</p><p class="journal-excerpt">${esc(preview.slice(0, 240))}</p>${button(translate("Restore draft"), 'restore-draft', '', 'data-id="' + attr(d.id) + '"')}</section>`;
  }).join('') + '</div>');
}
function showConflicts() {
  const c = Object.entries(vault.conflicts);
  showModal(translate("Sync conflicts"), c.length ? c.map(([id, x]) => `<section class="stack" style="margin-bottom:20px"><h3>${esc(id)}</h3><details><summary>${translate("Device version")}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(x.local, null, 2))}</pre></details><details><summary>${translate("Server version")}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(x.remote, null, 2))}</pre></details><div class="row">${button(translate("Keep device"), 'resolve', '', 'data-id="' + attr(id) + '" data-choice="local"')}${button(translate("Keep server"), 'resolve', '', 'data-id="' + attr(id) + '" data-choice="remote"')}</div></section>`).join('') : "<p>" + translate("No conflicts to resolve.") + "</p>");
}
document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action;
  if (a === 'toggle-password') {
    const field = document.getElementById(b.getAttribute('aria-controls')),
      show = field.type === 'password';
    field.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
    b.setAttribute('aria-label', t(show ? 'Hide password' : 'Show password'));
    b.innerHTML = icon(show ? 'eye-off' : 'eye');
    return;
  }
  if (a === 'toggle-auth') {
    authMode = authMode === 'login' ? 'register' : 'login';
    auth();
    return;
  }
  if (!vaultReady || !vault?.user) return;
  try {
    switch (a) {
      case 'nav':
        if (!await finishNote() || !await finishResolution()) break;
        resolutionEditor = null;
        route = b.dataset.route;
        focus = false;
        render();
        window.scrollTo(0, 0);
        break;
      case 'life-view':
        if (await finishNote() && await finishResolution()) openLife(b.dataset.mode);
        break;
      case 'new-note':
        if(b.dataset.cueMode) openLife('notes');
        createNote();
        break;
      case 'open-note':
        openNote(b.dataset.id);
        break;
      case 'close-note':
        if(await finishNote()) render();
        break;
      case 'add-note-item': {
        if(!noteEditing) break;
        const item={id:crypto.randomUUID(),text:'',checked:false};
        noteEditing.data.items.push(item);
        $('#note-items').insertAdjacentHTML('beforeend',noteItemRow(item,noteEditing.data.items.length-1,noteEditing.data.type==='checklist'));
        root.querySelector('[data-note-item="'+CSS.escape(item.id)+'"]').focus();
        void saveNote(noteEditing);
        break;
      }
      case 'remove-note-item':
        if(!noteEditing) break;
        noteEditing.data.items=noteEditing.data.items.filter(i=>i.id!==b.dataset.id);
        void saveNote(noteEditing);
        $('#note-items').innerHTML=noteEditing.data.items.map((i,index)=>noteItemRow(i,index,noteEditing.data.type==='checklist')).join('');
        break;
      case 'delete-note':
        if(!noteEditing) break;
        showModal(t('Remove this note?'),'<p class="muted">'+esc(noteEditing.data.title)+'</p><div class="row">'+button(t('Cancel'),'close-modal')+button(t('Remove'),'confirm-delete-note','danger')+'</div>');
        break;
      case 'confirm-delete-note': {
        const editor=noteEditing;
        if(!editor||vault.get(editor.id)!==editor.original) {modal.close();toast(t('This note changed on another device. Reopen it before editing.'));break;}
        await vault.set(editor.id,{...editor.data,deleted:true});
        noteEditing=null;modal.close();render();break;
      }
      case 'new-bucket':
      case 'edit-bucket':
        if(b.dataset.cueMode) openLife('bucket');
        editBucket(a === 'edit-bucket' ? b.dataset.id : null);
        break;
      case 'delete-bucket': {
        const id = b.dataset.id;
        const item = vault.get(id);
        if (!id?.startsWith(bucketPrefix) || !item || item.deleted) break;
        showModal(t('Remove this wish?'), '<p class="muted">' + esc(item.title) + '</p><div class="row">' +
          button(t('Cancel'), 'close-modal') + button(t('Remove'), 'confirm-delete-bucket', 'danger', 'data-id="' + attr(id) + '"') + '</div>');
        break;
      }
      case 'confirm-delete-bucket': {
        const id = b.dataset.id, item = vault.get(id);
        if (!id?.startsWith(bucketPrefix) || !item || item.deleted) break;
        await vault.set(id, {...item, deleted:true});
        modal.close(); render();
        break;
      }
      case 'today-journal': {
        const mode = b.dataset.mode;
        if (['bucket','letters','notes'].includes(mode)) {openLife(mode); break;}
        if (!['chapters', 'calendar'].includes(mode)) break;
        resolutionEditor = null;
        archiveMode = mode;
        query = '';
        route = 'archive';
        render();
        break;
      }
      case 'dismiss-today-cue':
        await setSettings({todayCueDismissed:dateKey()});
        render();
        break;
      case 'view-resolutions':
        resolutionEditor = null;
        query = '';
        route = 'life';
        lifeMode = 'resolutions';
        lifeQuery = '';
        render();
        window.scrollTo(0, 0);
        break;
      case 'edit-resolution':
        editResolution(Number(b.dataset.year));
        break;
      case 'remove-goal': {
        const index = Number(b.dataset.index);
        resolutionEditor.goals.splice(index, 1);
        updateGoalFields(Math.min(index, resolutionEditor.goals.length - 1));
        void autosaveGoals(resolutionEditor);
        break;
      }
      case 'snooze-resolution': {
        const now = new Date();
        if (now.getMonth() === 11) await setSettings({resolutionDecemberDismissed:dateKey(now)});
        else {
          now.setDate(now.getDate() + 21);
          await setSettings({resolutionSnoozeUntil:dateKey(now)});
        }
        render();
        break;
      }
      case 'begin':
        entry(dateKey()).completed ? readDay(dateKey()) : openDate(dateKey(), true);
        break;
      case 'quick-write':
        openDate(dateKey(), true);
        goStep(active().length);
        $('#root .writing')?.focus();
        break;
      case 'open-date':
        readDay(b.dataset.date);
        break;
      case 'edit-day':
        openDate(date);
        break;
      case 'trash-day':
        updateEntry({
          deleted: true
        });
        route = 'archive';
        archiveMode = 'trash';
        render();
        toast(translate("Day moved to trash. You can restore it."));
        break;
      case 'restore-day':
        updateEntry({
          deleted: false
        }, b.dataset.date);
        render();
        toast(translate("Day restored."));
        break;
      case 'day-prev':
        {
          const d = dateObj(date);
          d.setDate(d.getDate() - 1);
          readDay(dateKey(d));
          break;
        }
      case 'day-next':
        {
          const d = dateObj(date);
          d.setDate(d.getDate() + 1);
          readDay(dateKey(d));
          break;
        }
      case 'choose-date':
        showModal(translate("Open a day"), `<form id="date-form"><input name="day" type="date" max="${dateKey()}" value="${dateKey()}" required><button class="button primary">${translate("Open journal")}</button></form>`);
        $('#date-form').onsubmit = e => {
          e.preventDefault();
          modal.close();
          readDay(e.target.day.value);
        };
        break;
      case 'leave-ritual':
        route = 'today';
        focus = false;
        render();
        break;
      case 'answer':
        {
          const t = active()[step],
            answers = {
              ...entry().answers
            },
            value = b.dataset.value;
          if (t.type === 'multi') {
            const picked = new Set(Array.isArray(answers[t.id]) ? answers[t.id] : []);
            if (picked.has(value)) picked.delete(value);else picked.add(value);
            if (picked.size) answers[t.id] = [...picked];else delete answers[t.id];
            updateEntry({
              answers
            });
            const detail = $('.ritual details')?.open;
            render();
            if (detail) $('.ritual details').open = true;
            const next = [...document.querySelectorAll('.option')].find(o => o.dataset.value === value);
            next?.focus({
              preventScroll: true
            });
          } else {
            answers[t.id] = value;
            const next = active(date, {
              ...entry(),
              answers
            });
            step = Math.min(step + 1, next.length + 1);
            updateEntry({
              answers,
              ...cursorFor(step, next)
            });
            showAnsweredStep();
          }
          break;
        }
      case 'numeric-answer':
        {
          const n = $('#numeric-answer');
          if (n.value === '' || !n.checkValidity()) {
            toast(translate("Enter a valid value."));
            return;
          }
          const list = active(),
            t = list[step];
          step++;
          updateEntry({
            answers: {
              ...entry().answers,
              [t.id]: Number(n.value)
            },
            ...cursorFor(step, list)
          });
          showAnsweredStep();
          break;
        }
      case 'next':
        goStep(step + 1);
        break;
      case 'jump-stage':
        goStep(Number(b.dataset.step), {
          jump: true
        });
        break;
      case 'previous':
        goStep(step - 1);
        break;
      case 'finish':
        await updateEntry({
          completed: true,
          cursor: 0,
          ritualPosition: null
        });
        focus = false;
        route = 'today';
        render();
        toast(translate("Your day is saved. Rest well."));
        break;
      case 'focus': {
        const field = $('.writing');
        const {selectionStart, selectionEnd, scrollTop} = field;
        focus = !focus;
        document.body.classList.toggle('focus-mode', focus);
        b.textContent = translate(focus ? 'Exit focus' : 'Focus mode');
        field.focus({preventScroll:true});
        field.setSelectionRange(selectionStart,selectionEnd);
        field.scrollTop = scrollTop;
      }
        break;
      case 'year-prev':
        year = Math.max(1900, year - 1);
        render();
        break;
      case 'year-next':
        year = Math.min(new Date().getFullYear(), year + 1);
        render();
        break;
      case 'move-plot':
        movePlot(b.dataset.id, b.dataset.target, b.dataset.direction);
        break;
      case 'expand-plot':
        {
          const model = carpetModel(),
            item = model.get(b.dataset.id);
          if (!item) break;
          showModal(item.name + ' · ' + year, model.render(item, true));
          modal.classList.add('wide-modal');
          break;
        }
      case 'compare':
        {
          const model = carpetModel();
          showModal(t('Compare {previous} and {current}', {
            previous: year - 1,
            current: year
          }), model.list(plotGroup, plotSort).map(item => `<div class="carpet-compare">${model.render(item, true, year - 1, year)}${model.render(item, true, year, year - 1)}</div>`).join(''));
          modal.classList.add('wide-modal');
          break;
        }
      case 'month-prev':
        {
          const d = new Date(archiveYear, month - 1);
          month = d.getMonth();
          archiveYear = d.getFullYear();
          render();
          break;
        }
      case 'month-next':
        {
          const d = new Date(archiveYear, month + 1);
          month = d.getMonth();
          archiveYear = d.getFullYear();
          render();
          break;
        }
      case 'new-tracker':
        trackerForm();
        break;
      case 'edit-tracker':
        trackerForm(trackers().find(t => t.id === b.dataset.id));
        break;
      case 'delete-tracker':
        confirmDeleteTracker(b.dataset.id);
        break;
      case 'add-option':
        captureTracker();
        editingTracker.options.push({
          label: '',
          color: '#a8baa1'
        });
        trackerDialog();
        break;
      case 'remove-option':
        captureTracker();
        editingTracker.options.splice(Number(b.dataset.index), 1);
        trackerDialog();
        break;
      case 'close-modal':
        modal.close();
        break;
      case 'new-chapter':
        recordForm('chapter');
        break;
      case 'edit-chapter':
        recordForm('chapter', b.dataset.id);
        break;
      case 'chapter-pages':
        {
          const c = vault.get(b.dataset.id);
          showModal(c.title, entryList(allEntries().filter(e => e.date >= c.start && (!c.end || e.date <= c.end))));
          break;
        }
      case 'read-letter': {
        const id=b.dataset.id, letter=vault.get(id);
        if(!id?.startsWith('letter:')||!letter||letter.deleted||letter.open>dateKey()) break;
        if(!letter.openedAt) await vault.set(id,{...letter,openedAt:Date.now()});
        openLife('letters');
        document.getElementById('letter-'+id)?.scrollIntoView({block:'center',behavior:'smooth'});
        break;
      }
      case 'new-letter':
        if(b.dataset.cueMode) openLife('letters');
        recordForm('letter');
        break;
      case 'insight-prev':
        {
          const d = dateObj(insightMonth + '-01');
          d.setMonth(d.getMonth() - 1);
          insightMonth = dateKey(d).slice(0, 7);
          aiResult = '';
          render();
          break;
        }
      case 'insight-next':
        {
          const d = dateObj(insightMonth + '-01');
          d.setMonth(d.getMonth() + 1);
          insightMonth = dateKey(d).slice(0, 7);
          aiResult = '';
          render();
          break;
        }
      case 'local-ai':
        {
          if (aiRunning) break;
          const m = allEntries().filter(e => e.date.startsWith(insightMonth));
          if (!m.some(e => e.text || e.reflection)) {
            toast(translate("Write a few pages first."));
            break;
          }
          aiRunning = true;
          const owner = vault,
            targetMonth = insightMonth;
          aiResult = translate("Preparing on-device reflection…");
          render();
          try {
            const result = await reflectOnDevice(m, t => {
              if (vault === owner && insightMonth === targetMonth) {
                aiResult = t;
                if ($('#ai-result')) $('#ai-result').textContent = t;
              }
            });
            if (vault === owner && insightMonth === targetMonth) aiResult = result;
          } catch (e) {
            if (vault === owner && insightMonth === targetMonth) aiResult = e.message;
          } finally {
            if (vault === owner) {
              aiRunning = false;
              if (route === 'insights') render();
            }
          }
          break;
        }
      case 'month-review':
        {
          const key = 'month:' + insightMonth,
            r = vault.get(key) || {};
          showModal(translate("Monthly reflection"), "<form id=\"month-review-form\"><label>" + translate("What changed this month?") + "</label><textarea name=\"changed\">" + esc(r.changed || '') + "</textarea><label>" + translate("What mattered most?") + "</label><textarea name=\"mattered\">" + esc(r.mattered || '') + "</textarea><label>" + translate("How did you feel overall?") + "</label><textarea name=\"feeling\">" + esc(r.feeling || '') + "</textarea><button class=\"button primary\">" + translate("Save reflection") + "</button></form>");
          $('#month-review-form').onsubmit = e => {
            e.preventDefault();
            vault.set(key, Object.fromEntries(new FormData(e.target)));
            modal.close();
            render();
            toast(translate("Monthly reflection saved"));
          };
          break;
        }
      case 'attach':
        $('#attachment-input')?.click();
        break;
      case 'remove-attachment':
        updateEntry({
          attachments: entry().attachments.filter((_, i) => i !== Number(b.dataset.index))
        });
        render();
        break;
      case 'record':
        {
          if (recording) return;
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true
          });
          const rec = new MediaRecorder(stream),
            chunks = [],
            target = date,
            owner = vault;
          recording = rec;
          rec.ondataavailable = e => {
            if (e.data.size) chunks.push(e.data);
          };
          rec.onstop = () => {
            stream.getTracks().forEach(t => t.stop());
            recording = null;
            if (vault === owner && !owner.closed && date === target && route === 'ritual') addAttachment(new File(chunks, translate("Voice note"), {
              type: rec.mimeType
            }));else if (vault === owner) toast(translate("Recording ended after leaving the writing page."));
          };
          rec.start();
          $('#stop-record').hidden = false;
          toast(translate("Recording… maximum 20 seconds."));
          setTimeout(() => {
            if (rec.state === 'recording') rec.stop();
          }, 20000);
          break;
        }
      case 'stop-record':
        if (recording?.state === 'recording') recording.stop();
        break;
      case 'sync':
        await vault.sync();
        toast(t(status));
        break;
      case 'conflicts':
        showConflicts();
        break;
      case 'recovered-drafts':
        showRecovered();
        break;
      case 'restore-draft':
        await vault.restoreDraft(b.dataset.id);
        modal.close();
        render();
        toast(translate("Draft restored as a new edit."));
        break;
      case 'resolve':
        vault.resolve(b.dataset.id, b.dataset.choice);
        showConflicts();
        render();
        break;
      case 'reminder':
        {
          const time = ($('#reminder-time')?.value || '21:00').replace(':', '') + '00',
            day = dateKey().replaceAll('-', ''),
            stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
          download('still-daily-ritual.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Still//Daily Ritual//EN', 'BEGIN:VEVENT', 'UID:' + crypto.randomUUID() + '@still', 'DTSTAMP:' + stamp, 'DTSTART:' + day + 'T' + time, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:A quiet moment with Still', 'BEGIN:VALARM', 'TRIGGER:-PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Take a moment for yourself', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'));
          break;
        }
      case 'export-encrypted':
        download('still-encrypted-backup.json', 'application/json', JSON.stringify(await vault.exportEncrypted()));
        break;
      case 'import-backup':
        $('#backup-input')?.click();
        break;
      case 'export-json':
        download('still-journal.json', 'application/json', JSON.stringify({
          version: 1,
          records: vault.records
        }, null, 2));
        break;
      case 'export-md':
        download('still-journal.md', 'text/markdown', exportMarkdown());
        break;
      case 'print':
        showModal(translate("Printable journal"), allEntries().reverse().map(e => `<article><h2>${esc(e.date)}</h2><p style="white-space:pre-wrap">${esc([e.reflection, e.text, e.memory, e.grateful, e.intention].filter(Boolean).join('\n\n'))}</p></article><hr>`).join('') + ([bucketMarkdown(vault.records),notesMarkdown(vault.records)].filter(Boolean).map(text=>'<article><pre style="white-space:pre-wrap">'+esc(text)+'</pre></article>').join('')) + `<div class="row">${button(translate("Print / save PDF"), 'print-now', 'primary')}</div>`);
        break;
      case 'print-now':
        window.print();
        break;
      case 'lock':
      case 'logout':
        if (!await finishNote() || !await finishResolution()) break;
        if (recording?.state === 'recording') recording.stop();
        if (a === 'lock') await vault.lock();
        else await vault.close();
        // Clear all per-account presentation state, including hidden modal contents.
        vaultReady = false;
        vault = null;
        modal.close();
        modal.replaceChildren();
        query = aiResult = renderedRoute = '';
        aiRunning = focus = false;
        editingTracker = null;
        authMode = 'login';
        route = 'today';
        date = dateKey();
        year = archiveYear = new Date().getFullYear();
        month = new Date().getMonth();
        insightMonth = date.slice(0,7);
        association = 'home';
        plotGroup = 'highlights';
        plotSort = 'order';
        archiveMode = 'timeline';
        lifeMode = 'bucket';
        lifeQuery = '';
        noteEditing = null;
        resolutionEditor = null;
        auth();
        break;
    }
  } catch (e) {
    toast(translate(e.message) || translate("Something went wrong"));
  }
  if (a === 'open-date' && modal.open) modal.close();
});
document.addEventListener('input', ev => {
  const x = ev.target;
  if (!vaultReady || !vault?.user) return;
  if (noteEditing && (x.id==='note-title'||x.id==='note-text'||x.dataset.noteItem)) {
    if(x.id==='note-title') noteEditing.data.title=x.value;
    else if(x.id==='note-text') noteEditing.data.text=x.value;
    else {const item=noteEditing.data.items.find(i=>i.id===x.dataset.noteItem);if(item)item.text=x.value;}
    void saveNote(noteEditing);
  } else if (x.id === 'life-search') {
    lifeQuery=x.value;
    if($('#note-cards')) $('#note-cards').innerHTML=noteCards(vault.records,lifeQuery);
    if($('#resolution-entries')&&!resolutionEditor) $('#resolution-entries').innerHTML=resolutionArchive(vault.records,new Date(),{query:lifeQuery,locale:locale()});
  } else if (x.name === 'goal-title' && x.closest('#resolution-form') && resolutionEditor) {
    const {goals} = resolutionEditor, index = Number(x.id.slice('goal-title-'.length));
    goals[index].title = x.value;
    if (index === goals.length - 1 && x.value.trim()) {
      // Append without rebuilding the active input, preserving caret and IME.
      const row = x.closest('.resolution-goal');
      row.classList.remove('is-spare');
      row.querySelector('[data-action="remove-goal"]').disabled = false;
      goals.push(blankGoal());
      $('#resolution-goal-fields').insertAdjacentHTML('beforeend', resolutionGoalRow(goals.at(-1), goals.length - 1, true));
    }
    void autosaveGoals(resolutionEditor);
  } else if (x.dataset.field) {
    updateEntry({
      [x.dataset.field]: x.value
    });
    if (x.dataset.field === 'text' && $('#word-count')) $('#word-count').textContent = quantity(wordCount(x.value), '{count} word', '{count} words');
  } else if (x.dataset.note) updateEntry({
    notes: {
      ...entry().notes,
      [x.dataset.note]: x.value
    }
  });else if (x.id === 'search') {
    query = x.value;
    const arr = searchEntries();
    if ($('#entries')) $('#entries').innerHTML = entryList(arr);
  } else if (x.id === 'display-name') setSettings({
    name: x.value
  });
});
document.addEventListener('change', async ev => {
  const x = ev.target;
  if (!vaultReady || !vault?.user) return;
  if (noteEditing && x.dataset.noteCheck) {
    const item=noteEditing.data.items.find(i=>i.id===x.dataset.noteCheck);
    if(item){item.checked=x.checked;void saveNote(noteEditing);}
  } else if (x.dataset.bucketToggle) {
    const id = x.dataset.bucketToggle, item = vault.get(id);
    if (!id.startsWith(bucketPrefix) || !item || item.deleted) return;
    try {
      // Quick check-off uses today; editing can replace or remove the date.
      await vault.set(id, {...item, completed:x.checked, completedOn:x.checked ? dateKey() : ''});
      if (route === 'life' && lifeMode === 'bucket') {
        render();
        root.querySelector('[data-bucket-toggle="' + CSS.escape(id) + '"]')?.focus({preventScroll:true});
      }
    } catch (error) {toast(t(error.message));render();}
  } else if (x.id === 'lock-on-reload') {
    x.disabled = true;
    const owner = vault;
    try {
      await setSettings({lockOnReload: x.checked});
      await owner.remember();
      await owner.sync();
    } catch (error) {
      toast(t(error.message));
    } finally {
      x.disabled = false;
    }
  } else if (x.id === 'theme') {
    setSettings({
      theme: x.value
    });
    render();
  } else if (x.id === 'language') {
    setLanguage(x.value);
    setSettings({
      language: x.value
    });
    render();
    $('#language')?.focus();
  } else if (x.id === 'plot-group') {
    plotGroup = x.value;
    render();
    $('#plot-group')?.focus();
  } else if (x.id === 'plot-sort') {
    plotSort = x.value;
    render();
    $('#plot-sort')?.focus();
  } else if (x.id === 'archive-mode') {
    resolutionEditor = null;
    archiveMode = x.value;
    render();
  } else if (x.id === 'association') {
    association = x.value;
    render();
  } else if (x.dataset.trackerToggle) {
    const ts = trackers().map(t => t.id === x.dataset.trackerToggle ? {
      ...t,
      active: x.checked
    } : t);
    setSettings({
      trackers: ts
    });

  } else if (x.id === 'tracker-type' || x.id === 'condition-parent') {
    captureTracker();
    trackerDialog();
  } else if (x.id === 'attachment-input') addAttachment(x.files[0]);else if (x.id === 'backup-input') restoreBackup(x.files[0]);else if (x.dataset.note) updateEntry({
    notes: {
      ...entry().notes,
      [x.dataset.note]: x.value
    }
  });
});
function readPlotCell(ev) {
  const el = ev.target.closest?.('[data-plot-detail]'),
    output = el?.closest('.plot')?.querySelector('.plot-readout');
  if (!output || el.disabled) return;
  output.textContent = el.dataset.plotDetail;
  highlightAxes(el.closest('[data-carpet-grid]'), el.dataset.date);
}
function highlightAxes(grid, date) {
  grid.querySelectorAll('.axis-current').forEach(label => label.classList.remove('axis-current'));
  if (!date) return;
  const [,month,day] = date.split('-').map(Number);
  grid.querySelectorAll('.plot-month')[month-1]?.classList.add('axis-current');
  grid.querySelectorAll('.plot-day')[day-1]?.classList.add('axis-current');
}

function leavePlot(event) {
  const grid = event.target.closest?.('[data-carpet-grid]');
  if (!grid || grid.contains(event.relatedTarget)) return;
  const focused = event.type === 'pointerout' && grid.querySelector('.cell:focus-visible');
  if (focused) return readPlotCell({target:focused});
  highlightAxes(grid);
  grid.closest('.plot').querySelector('.plot-readout').textContent = t('Select a day');
}
document.addEventListener('pointerout', leavePlot);
document.addEventListener('focusout', leavePlot);
document.addEventListener('pointerover', readPlotCell);
document.addEventListener('focusin', readPlotCell);
document.addEventListener('keydown', carpetKeydown);
document.addEventListener('keydown', e => {
  if (!e.repeat && e.key === 'Enter' && e.target.id === 'numeric-answer' && !modal.open) {
    e.preventDefault();
    $('.ritual [data-action="numeric-answer"]')?.click();
    return;
  }
  if (e.repeat || route !== 'ritual' || modal.open || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea,select,[contenteditable]')) return;
  if (/^[1-9]$/.test(e.key)) {
    const b = document.querySelectorAll('.option')[Number(e.key) - 1];
    if (b) {
      e.preventDefault();
      b.click();
    }
  }
});
window.addEventListener('beforeunload', event => {
  if(noteEditing?.pending || noteEditing?.failed) {event.preventDefault();event.returnValue='';}
});
window.addEventListener('pagehide', event => {
  if (event.persisted && vaultReady) {
    root.replaceChildren();
    modal.close();
    modal.replaceChildren();
  }
});
window.addEventListener('pageshow', event => {
  if (event.persisted && vaultReady) location.reload();
});
// Keep the floating bar above a software keyboard without chasing browser
// chrome or an accessibility zoom. Desktop styling ignores this inset.
const viewport = window.visualViewport;
function positionDock() {
  if (!viewport || pressedPointer !== null) return;
  const inset = document.documentElement.clientHeight - viewport.height - viewport.offsetTop;
  document.documentElement.style.setProperty('--keyboard-inset', Math.abs(viewport.scale - 1) < .02 && inset > 90 ? Math.round(inset) + 'px' : '0px');
}
viewport?.addEventListener('resize', positionDock);
viewport?.addEventListener('scroll', positionDock);
positionDock();
window.addEventListener('online', () => vault?.sync());
window.addEventListener('offline', () => {
  if (vault) {
    vault.online = false;
    report('Saved on device · offline');
  }
});
setInterval(() => {
  vault?.sync();
  if (vaultReady && route === 'today' && !modal.open && $('.sidebar-date')?.dateTime !== dateKey()) requestBackgroundRefresh();
}, 30000);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => vault?.user && applyTheme());
if ('serviceWorker' in navigator) {
  const worker = navigator.serviceWorker.register('/sw.js', {updateViaCache:'none'}).catch(() => null);
  const checkForUpdate = () => {
    if (navigator.onLine) void worker.then(reg => reg?.update()).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
  window.addEventListener('pageshow', checkForUpdate);
  window.addEventListener('online', checkForUpdate);
}
vault = makeVault();
try {
  if (await vault.resume()) {
    vaultReady = true;
    applyTheme();
    render();
  } else {
    vault = null;
    auth();
  }
} catch {
  vault = null;
  auth();
}
