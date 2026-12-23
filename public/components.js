import { locale, t as translate } from "./i18n.js";
import { dateObj } from "./trackers.js";
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})[c]);
const attr = esc,
  safeColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#a8baa1';
const dateLabel = s => dateObj(s).toLocaleDateString(locale(), {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric'
});
const button = (label, action, cls = '', extra = '') => `<button type="button" class="button ${cls}" data-action="${action}" ${extra}>${label}</button>`;
const iconPaths = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M7.5 3.5v3m9-3v3m-13 3.5h17M8 14h2m4 0h2m-8 3h2"/>',
  feather: '<path d="M4 20c4-5 8-9 13-13m-9 9c-2-4 .2-9 4.5-11.2A17 17 0 0 1 21 3c0 3-1 6-2.7 8.5C16 15 13 16 8 16Z"/>',
  moon: '<path d="M17.3 14.4A8 8 0 0 1 8.9 5a8.6 8.6 0 1 0 10.6 12.6c.8-1.1 1.4-2.3 1.6-3.6a8.1 8.1 0 0 1-3.8.4Z"/><path d="M17.5 4v5m-2.5-2.5h5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  bucket: '<path d="M5 20V4m0 1c5-4 9 4 14 0v9c-5 4-9-4-14 0"/><path d="M3 20h4"/>',
  life: '<path d="M12 21V10m0 5C5 15 3 10 3 5c5 0 9 2 9 7m0 1c0-6 4-9 9-10 0 6-2 10-9 12"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>',
  checklist: '<path d="M10 6h10M10 12h10M10 18h10M3 6l1.5 1.5L7 4m-4 8 1.5 1.5L7 10m-4 8 1.5 1.5L7 16"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2 5.2-2Z"/>',
  sparkle: '<path d="M12 2.5a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0-9.5 9.5 9.5 9.5 0 0 0-9.5-9.5A9.5 9.5 0 0 0 12 2.5Z"/>',
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
  plots: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  archive: '<path d="M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2Zm0 13a2 2 0 0 1 2-2h14M8 7h8m-8 4h5"/>',
  insights: '<path d="M3 19h18M6 15v-4m6 4V5m6 10V8"/><circle cx="6" cy="8" r="1"/>',
  settings: '<path d="M5 4v5m0 4v7m7-16v9m0 4v3m7-16v3m0 4v9M2 9h6m1 8h6m1-10h6"/>',
  eye: '<path d="M2.5 12s3.7-6.2 9.5-6.2 9.5 6.2 9.5 6.2-3.7 6.2-9.5 6.2S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/>',
  'eye-off': '<path d="m3 3 18 18M10.6 6a9 9 0 0 1 1.4-.2c5.8 0 9.5 6.2 9.5 6.2a17 17 0 0 1-3.2 3.5m-2.8 2a8.6 8.6 0 0 1-3.5.7C6.2 18.2 2.5 12 2.5 12a17 17 0 0 1 4.1-4.2"/>',
  sync: '<path d="M20 7a8.5 8.5 0 0 0-14-2L3 8m0-5v5h5m-4 9a8.5 8.5 0 0 0 14 2l3-3m0 5v-5h-5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  sprig: '<path d="M5 21c3-10 6-12 15-17-1 7-5 12-11 13m0 0C4 16 3 12 3 9c4 1 7 3 7 6"/>'
};
const icon = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[id] || ''}</svg>`;
// A single navigation component for both the daily ritual and Life.
function sectionTabs({label,action,items,kind='page',className=''}) {
  return `<nav class="section-tabs ${attr(className)}" aria-label="${attr(label)}" style="--tab-count:${items.length}">${items.map(item=>
    `<button type="button" class="section-tab${item.selected?' active':''}" data-action="${attr(action)}" data-${kind==='step'?'step':'mode'}="${attr(item.value)}" ${item.selected?'aria-current="'+kind+'"':''}>${icon(item.icon)}<span>${esc(item.label)}</span></button>`).join('')}</nav>`;
}
function header(title, desc = '', right = '') {
  return `<header class="page-head"><div class="page-head-copy"><h1>${title}</h1>${desc ? '<p>' + desc + '</p>' : ''}</div>${right}</header>`;
}
function wordCount(s) {
  return String(s || '').trim().split(/\s+/).filter(Boolean).length;
}
function attachments(e, editable = true) {
  return `<div class="attachment-list" style="margin-top:12px">${(e.attachments || []).map((a, i) => {
    let media = /^data:image\/(png|jpeg|webp|gif);base64,/.test(a.url) ? `<img class="attachment" src="${attr(a.url)}" alt="${attr(a.name)}">` : /^data:audio\/[a-zA-Z0-9.+-]+(?:;codecs=[a-zA-Z0-9.+-]+)?;base64,/.test(a.url) ? `<audio controls src="${attr(a.url)}"></audio>` : "<small>" + translate("Unsupported attachment") + "</small>";
    return `<div class="attachment-card">${media}${editable ? button(translate("Remove"), 'remove-attachment', 'ghost', 'data-index="' + i + '"') : ''}</div>`;
  }).join('')}</div>`;
}
function entryList(arr) {
  return arr.length ? arr.map(e => `<button class="entry-card" data-action="open-date" data-date="${e.date}"><div><small>${esc(dateLabel(e.date))} · ${e.completed ? translate("Completed") : translate("Draft")}</small><h3>${esc(e.memory || translate("Daily journal"))}</h3><p>${esc((e.text || e.reflection || Object.values(e.answers || {}).join(' · ') || translate("No writing yet.")).slice(0, 180))}</p></div>${icon("chevron")}</button>`).join('') : "<section class=\"panel empty\"><h2>" + translate("No pages here yet.") + "</h2><p>" + translate("When you write or answer a question, your day will appear here.") + "</p></section>";
}
export { esc, attr, safeColor, dateLabel, button, icon, header, sectionTabs, wordCount, attachments, entryList };
