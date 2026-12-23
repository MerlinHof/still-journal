import { attr, esc, button, icon } from './components.js';
import { t, locale } from './i18n.js';

export const notePrefix = 'note:';
export const noteKinds = {text:'Text note', list:'List', checklist:'Checklist'};
const kindIcon = {text:'feather',list:'list',checklist:'checklist'};
export function notes(records = {}) {
  return Object.entries(records).flatMap(([id, row]) => {
    const n = row?.data;
    if (!id.startsWith(notePrefix) || !n || n.deleted || !Object.hasOwn(noteKinds,n.type)) return [];
    return [{...n,id}];
  }).sort((a,b)=>(b.updatedAt || b.createdAt || 0)-(a.updatedAt || a.createdAt || 0) || a.id.localeCompare(b.id));
}
export function newNote(title,type,now=Date.now()) {
  if (!Object.hasOwn(noteKinds,type) || !title.trim()) throw Error('Give your note a name.');
  return {title:title.trim(),type,text:'',items:[],createdAt:now,updatedAt:now};
}
export function noteForm() {
  return `<form id="new-note-form" class="stack">
    <label class="field">${t('Title')}<input name="title" required maxlength="200" placeholder="${attr(t('e.g. Places to visit'))}"></label>
    <label class="field">${t('Note type')}<select name="type">${Object.entries(noteKinds).map(([v,label])=>`<option value="${v}">${t(label)}</option>`).join('')}</select></label>
    <button class="button primary" type="submit">${t('Create note')}</button><p class="error" role="status"></p></form>`;
}
const noteTitle = n => n.title.trim() || t('Untitled note');
const items = n => (n.items || []).filter(item=>item.text.trim());
export function noteCards(records,query='') {
  const all=notes(records), needle=query.trim().toLocaleLowerCase(locale());
  const shown=all.filter(n=>[n.title,n.text,...items(n).map(i=>i.text)].join(' ').toLocaleLowerCase(locale()).includes(needle));
  return shown.length ? `<div class="cards note-cards">${shown.map(n=>{
    const preview=n.type==='text'?n.text:items(n).slice(0,3).map(i=>(n.type==='checklist'?(i.checked?'✓  ':'○  '):'•  ')+i.text).join('\n');
    return `<button class="panel note-card" data-action="open-note" data-id="${attr(n.id)}"><span class="note-card-mark">${icon(kindIcon[n.type])}</span><div class="note-card-copy"><small>${t(noteKinds[n.type])}</small><h3>${esc(noteTitle(n))}</h3><p>${esc(preview || t('An empty page.'))}</p></div>${icon('chevron')}</button>`;
  }).join('')}</div>` : `<section class="panel empty"><h2>${t(needle?'No matching notes.':'A place for your thoughts.')}</h2><p>${t(needle?'Try another search.':'Keep a little collection of anything you love.')}</p>${needle?'':button(icon('plus')+t('New note'),'new-note','ghost')}</section>`;
}
export function noteItemRow(item,index,checklist) {
  return `<div class="note-item">
    ${checklist?`<input type="checkbox" data-note-check="${attr(item.id)}" ${item.checked?'checked':''} aria-label="${attr(t('Complete item {number}',{number:index+1}))}">`:'<span class="note-dot" aria-hidden="true"></span>'}
    <input type="text" data-note-item="${attr(item.id)}" aria-label="${attr(t('Item {number}',{number:index+1}))}" value="${attr(item.text)}" placeholder="${attr(t('Add an item'))}">
    ${button('×','remove-note-item','ghost','data-id="'+attr(item.id)+'" aria-label="'+attr(t('Remove item {number}',{number:index+1}))+'"')}
  </div>`;
}
export function noteEditor(n) {
  return `<div class="row spread note-editor-toolbar">${button('‹ '+t('All notes'),'close-note','ghost')}<span class="muted small">${t(noteKinds[n.type])}</span></div>
    <section class="panel note-editor"><label class="field">${t('Title')}<input id="note-title" maxlength="200" value="${attr(n.title)}" placeholder="${attr(t('Untitled note'))}"></label>
    ${n.type==='text'?`<textarea id="note-text" aria-label="${attr(t('Your note'))}" placeholder="${attr(t('Write whatever is on your mind…'))}">${esc(n.text)}</textarea>`:
      `<div id="note-items">${n.items.map((item,i)=>noteItemRow(item,i,n.type==='checklist')).join('')}</div>${button(icon('plus')+t('Add an item'),'add-note-item','ghost')}`}
    <div class="row spread"><p class="error" id="note-error" role="status"></p>${button(t('Remove'),'delete-note','ghost danger')}${button(t('Done'),'close-note','primary')}</div></section>`;
}
export function notesMarkdown(records) {
  const all=notes(records);
  return all.length ? '# '+t('Notes')+'\n\n'+all.map(n=>'## '+noteTitle(n).replace(/[\r\n]+/g,' ')+'\n\n'+(n.type==='text'?n.text:items(n).map(i=>'- '+(n.type==='checklist'?(i.checked?'[x] ':'[ ] '):'')+i.text.replace(/[\r\n]+/g,' ')).join('\n'))).join('\n\n'):'';
}
