import {journalArt} from './journal-art.js';
import {t,t as translate,locale,languagePreference,setLanguage,quantity} from './i18n.js';
import {enhanceSelects} from './select-ui.js';
import {createCarpet,carpetKeydown,installCarpetReorder} from './carpet.js';
import {trackerName,trackerQuestion,trackerGroup,trackerOption,answerLabel} from './tracker-language.js';
import {renderInsightCharts} from './insight-charts.js';
import {Vault} from './store.js';
import {recurringWords,distribution,observedMood,reflectOnDevice} from './insights.js';
import {defaults,dateKey,dateObj,emptyEntry} from './trackers.js';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=esc,safeColor=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#a8baa1';
const dateLabel=s=>dateObj(s).toLocaleDateString(locale(),{weekday:'long',month:'long',day:'numeric',year:'numeric'});
const button=(label,action,cls='',extra='')=>`<button type="button" class="button ${cls}" data-action="${action}" ${extra}>${label}</button>`;
let route='today',date=dateKey(),step=0,year=new Date().getFullYear(),month=new Date().getMonth(),archiveYear=year,query='',plotGroup='highlights',plotSort='order',archiveMode='timeline',focus=false,authMode='login',status='Opening…',vault,toastTimer,editingTracker=null,recording=null, insightMonth=dateKey().slice(0,7), association='home', aiResult='', aiRunning=false;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500)}
function settings(){return vault.get('settings')||{trackers:structuredClone(defaults),theme:'auto',language:languagePreference(),name:'',hidden:[]}}
function trackers(){const stored=settings().trackers||defaults;return [...stored,...defaults.filter(t=>!stored.some(x=>x.id===t.id))]}
function active(d=date,e=entry(d)){const all=trackers().filter(t=>t.active&&!t.archived),base=all.filter(t=>!t.condition);return base.flatMap(t=>[t,...all.filter(c=>c.condition?.tracker===t.id&&c.condition.values?.includes(e.answers?.[t.id]))])}
function cursorFor(n,list=active()){
 return {cursor:n>=list.length?n+1:n,ritualPosition:list[n]?.id??(n===list.length?'$write':'$close')};
}
function goStep(n,{jump=false}={}){step=Math.max(0,Math.min(n,active().length+1));updateEntry(cursorFor(step));render();if(jump)window.scrollTo(0,0)}
function entry(d=date){return vault.get('entry:'+d)||emptyEntry()}
function updateEntry(patch,d=date){return vault.set('entry:'+d,{...entry(d),...patch,updatedAt:Date.now()})}
function allEntries(){return Object.entries(vault.records).filter(([id,r])=>id.startsWith('entry:')&&!r.data.deleted).map(([id,r])=>({...r.data,date:id.slice(6)})).sort((a,b)=>b.date.localeCompare(a.date))}
function setSettings(patch){vault.set('settings',{...settings(),...patch});applyTheme()}
function applyTheme(){const theme=settings().theme||'auto';document.documentElement.dataset.theme=theme==='auto'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme}
function report(s){status=s;document.querySelectorAll('.sync').forEach(el=>el.textContent=t(s))}
function makeVault(){return new Vault(report,()=>{if(vault?.user&&['today','plots','archive','insights'].includes(route)&&(!document.activeElement?.matches('input,textarea,select'))&&!modal.open)render()})}
function auth(){if(location.hash==='#journal')history.replaceState(history.state,'',location.pathname+location.search);setLanguage(languagePreference(),{persist:false});document.documentElement.dataset.theme='light';document.body.classList.remove('focus-mode');root.innerHTML=`<div class="auth"><section class="auth-photo"><div class="auth-illumination">${journalArt('cover')}</div><div class="auth-cover-copy"><h1>${translate("A quiet place for your life.")}</h1></div></section><section class="auth-content"><div class="auth-inner"><div class="brand">still.</div><h2>${authMode==='register'?translate("Make a little space."):translate("Welcome back.")}</h2><form id="auth-form" method="post" autocomplete="on">${authMode==='register'?"<div class=\"field\"><label for=\"first-name\">"+translate("Your first name")+"</label><input id=\"first-name\" name=\"givenName\" autocomplete=\"given-name\" maxlength=\"60\" required></div>":''}<div class="field"><label for="email">${translate("Email address")}</label><input id="email" name="email" type="email" autocomplete="username" required placeholder="you@example.com"></div><div class="field"><label for="${authMode==='register'?'new-password':'current-password'}">${translate("Password")}</label><div class="password-field"><input id="${authMode==='register'?'new-password':'current-password'}" name="password" type="password" autocomplete="${authMode==='register'?'new-password':'current-password'}" minlength="12" maxlength="256" required placeholder="${esc(translate("At least 12 characters"))}"><button type="button" class="password-toggle" data-action="toggle-password" aria-label="${esc(t('Show password'))}" aria-controls="${authMode==='register'?'new-password':'current-password'}" aria-pressed="false">${icon('eye')}</button></div></div><p id="auth-error" class="error" role="alert"></p><button class="button primary" type="submit">${authMode==='register'?translate("Create account"):translate("Sign in")}</button></form><div class="switch-auth muted">${authMode==='register'?translate("Already have an account?"):translate("New to Still?")} ${button(authMode==='register'?translate("Sign in"):translate("Create account"),'toggle-auth','ghost')}</div><p class="privacy">${icon('lock')}<span>${translate("End-to-end encrypted. Keep your password safe: it’s needed to unlock your journal.")}</span></p></div></section></div>`;
 const form=$('#auth-form');
 form.onsubmit=async e=>{
  e.preventDefault();
  const f=e.currentTarget,submit=f.querySelector('[type=submit]'),kind=authMode,email=f.email.value,given=f.givenName?.value.trim();
  const password=f.elements.password;
  if(kind==='register'&&!given){$('#auth-error').textContent=t('Enter your first name.');f.givenName.focus();return}
  password.type='password';
  const reveal=f.querySelector('.password-toggle');reveal.setAttribute('aria-pressed','false');reveal.setAttribute('aria-label',t('Show password'));reveal.innerHTML=icon('eye');reveal.disabled=true;
  const modeButton=$('.switch-auth [data-action]');modeButton.disabled=true;
  submit.disabled=true;submit.textContent=t('Opening your journal…');
  try{
   vault=makeVault();await vault.open(email,password.value,kind);
   if(kind==='register')await vault.set('settings',{...settings(),name:given,language:languagePreference()});
   await vault.remember();route='today';date=dateKey();step=0;
   // Successful navigation + removal of the intact form lets native password managers recognize success.
   history.replaceState(history.state,'',location.pathname+location.search+'#journal');
   render();window.scrollTo(0,0);
  }catch(err){
   $('#auth-error').textContent=t(err.message);submit.disabled=false;reveal.disabled=false;modeButton.disabled=false;
   submit.textContent=kind==='register'?t('Create account'):t('Sign in');
  }
 };
}
const iconPaths={
 calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M7.5 3.5v3m9-3v3m-13 3.5h17M8 14h2m4 0h2m-8 3h2"/>',
 feather:'<path d="M4 20c4-5 8-9 13-13m-9 9c-2-4 .2-9 4.5-11.2A17 17 0 0 1 21 3c0 3-1 6-2.7 8.5C16 15 13 16 8 16Z"/>',
 moon:'<path d="M17.3 14.4A8 8 0 0 1 8.9 5a8.6 8.6 0 1 0 10.6 12.6c.8-1.1 1.4-2.3 1.6-3.6a8.1 8.1 0 0 1-3.8.4Z"/><path d="M17.5 4v5m-2.5-2.5h5"/>',
 chevron:'<path d="m9 6 6 6-6 6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2 5.2-2Z"/>',
 sparkle:'<path d="M12 2.5a9.5 9.5 0 0 0 9.5 9.5 9.5 9.5 0 0 0-9.5 9.5 9.5 9.5 0 0 0-9.5-9.5A9.5 9.5 0 0 0 12 2.5Z"/>',
 today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
 plots:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
 archive:'<path d="M4 5a2 2 0 0 1 2-2h14v18H6a2 2 0 0 1-2-2Zm0 13a2 2 0 0 1 2-2h14M8 7h8m-8 4h5"/>',
 insights:'<path d="M3 19h18M6 15v-4m6 4V5m6 10V8"/><circle cx="6" cy="8" r="1"/>',
 settings:'<path d="M5 4v5m0 4v7m7-16v9m0 4v3m7-16v3m0 4v9M2 9h6m1 8h6m1-10h6"/>',
 eye:'<path d="M2.5 12s3.7-6.2 9.5-6.2 9.5 6.2 9.5 6.2-3.7 6.2-9.5 6.2S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/>',
 'eye-off':'<path d="m3 3 18 18M10.6 6a9 9 0 0 1 1.4-.2c5.8 0 9.5 6.2 9.5 6.2a17 17 0 0 1-3.2 3.5m-2.8 2a8.6 8.6 0 0 1-3.5.7C6.2 18.2 2.5 12 2.5 12a17 17 0 0 1 4.1-4.2"/>',
 sync:'<path d="M20 7a8.5 8.5 0 0 0-14-2L3 8m0-5v5h5m-4 9a8.5 8.5 0 0 0 14 2l3-3m0 5v-5h-5"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 sprig:'<path d="M5 21c3-10 6-12 15-17-1 7-5 12-11 13m0 0C4 16 3 12 3 9c4 1 7 3 7 6"/>'
};
const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[id]||''}</svg>`;
// Small illustrated fields are decorative: no network requests or chart meaning.
const vignette=(kind='sprig')=>{
 const marks={
  sprig:'<path d="M119 131q25-52 52-78m-28 45c-18 2-26-10-25-24 13 6 23 10 25 24Zm12-14c3-17 16-25 34-24-9 15-20 23-34 24Zm10-17c-9-11-6-21 1-31 6 10 8 19-1 31Z"/>',
  plots:'<path d="M114 121h68m-62-14v-7m15 7V89m15 18V74m15 33V86m15 21V69"/><circle cx="179" cy="51" r="5"/>',
  archive:'<path d="M111 77q20-6 37 4 17-10 37-4v37q-19-4-37 6-18-10-37-6zm37 4v39m-27-33 16 3m-16 7 11 2m46-12-19 3"/>',
  insights:'<path d="M111 111q24 0 37-35 12 26 39 15m-38-44v16m-8-8h16m21 2v13m-6-6h12"/><circle cx="120" cy="109" r="3"/>',
  settings:'<path d="M120 111h60m-60-15h60m-60-15h60"/><circle cx="143" cy="81" r="5"/><circle cx="166" cy="96" r="5"/><circle cx="135" cy="111" r="5"/>',
  today:'<circle cx="158" cy="70" r="13"/><path d="M158 49v-7m0 56v-7m-28-21h7m43 0h7m-43-15-5-5m37 37-5-5m-27 4-5 5m37-41-5 5M112 123q14-18 31-9 11 5 30 3"/>'
 };
 return `<svg class="vignette" viewBox="0 0 210 156" aria-hidden="true" focusable="false"><path class="vignette-wash" d="M79 132c-17-10-20-25-9-49 10-19 22-38 44-50 26-15 58-12 75 4 15 14 13 31 8 49-7 29-34 49-64 56-23 5-44 1-54-10Z"/><g class="vignette-lines" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="vignette-contour" d="M10 133c27-12 35-32 58-40 20-7 26 2 41 13m-93 37c37-3 49-44 76-35 7 2 11 5 15 8m-60 26c19-20 34-29 56-19m44 19c-17 9-30 4-40 1"/>${marks[kind]||marks.sprig}</g></svg>`;
};
const nav=[['today','Today'],['plots','Your year'],['archive','Journal'],['insights','Insights'],['settings','Settings']];
function shell(content){
 const section=route==='ritual'?'today':route==='entry'?'archive':route;
 return `<div class="layout" data-view="${section}"><aside class="sidebar">
 <div class="brand-block"><div class="brand">still<span>.</span></div></div>
 <time class="sidebar-date" datetime="${dateKey()}">${esc(dateLabel(dateKey()))}</time>
 <nav class="nav" aria-label="${esc(translate("Main navigation"))}">${nav.map(([r,n])=>`<button data-action="nav" data-route="${r}" ${section===r?'aria-current="page" class="active"':''}><span class="symbol">${icon(r)}</span>${translate(n)}</button>`).join('')}</nav>
 <div class="sidebar-bottom">${vignette('sprig')}${button(icon('lock')+`<span><small>${t('Private journal')}</small><small class="sync" aria-live="polite">${esc(t(status))}</small></span>`+icon('sync'),'sync','ghost sidebar-sync','aria-label="'+esc(t('Sync now'))+'"')}</div></aside>
 <section class="main">${content}<footer class="journal-footer" aria-hidden="true">${icon('sprig')}</footer></section></div>`
}
function header(title,desc='',right=''){return `<header class="page-head" data-illustration="${route}"><div class="page-head-copy"><h1>${title}</h1>${desc?'<p>'+desc+'</p>':''}</div>${right}</header>`}
function week(){const now=new Date(),start=new Date(now);start.setDate(now.getDate()-(now.getDay()+6)%7);return `<div class="week">${Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);const k=dateKey(d);return `<button class="day ${entry(k).completed?'filled':''} ${k===dateKey()?'today':''}" data-action="open-date" data-date="${k}" ${k>dateKey()?'disabled':''}><span>${d.toLocaleDateString(locale(),{weekday:'short'})}</span><strong>${d.getDate()}</strong><span>${entry(k).completed?icon('check'):'·'}</span></button>`}).join('')}</div>`}
function today(){
 const d=dateKey(),e=entry(d),n=settings().name?.trim(),recent=allEntries().filter(x=>x.date!==d).slice(0,3);
 const begun=Object.keys(e.answers||{}).length||e.cursor||e.text||e.reflection;
 const observed=['mood','home','energy','freedom'].filter(id=>e.answers?.[id]!==undefined);
 return header(n?esc(translate('Hello, {name}.',{name:n})):translate("Today"))+`
 <section class="today-cover" data-completed="${e.completed?'true':'false'}">
 <div class="today-copy">
  <div class="eyebrow">${icon(e.completed?'check':'moon')} ${translate(e.completed?'Completed':'Today’s ritual')}</div>
  <h2>${e.completed?translate("A day to remember."):begun?translate("Pick up where you left off."):translate("How was your day?")}</h2>
  ${e.completed&&(e.memory||e.grateful)?`<p class="today-memory">${esc(e.memory||e.grateful)}</p>`:''}
  <div class="today-actions">${button((e.completed?translate("Revisit today’s journal"):begun?translate("Continue your ritual"):translate("Begin today’s ritual"))+icon('arrow'),'begin','primary')}${!e.completed?button(icon('feather')+translate("Just write"),'quick-write','ghost'):''}</div>
 </div>
 <div class="today-illumination" aria-hidden="true">${journalArt(e.completed?'closed':'page')}</div>
 </section>
 <div class="dashboard-grid"><section class="panel week-panel"><div class="section-title"><h2>${translate("This week")}</h2>${button(translate("Open journal")+" "+icon('arrow'),'nav','ghost','data-route="archive"')}</div>${week()}${observed.length?'<div class="today-tags">'+observed.map(id=>`<span class="tag">${esc(trackerName(trackers().find(t=>t.id===id))||id)} · ${esc(answerLabel(trackers().find(t=>t.id===id),e.answers[id]))}</span>`).join('')+'</div>':''}</section><section class="panel recent-panel"><div class="section-title"><h2>${translate("Recent pages")}</h2></div>${recent.length?entryList(recent):`<div class="empty recent-empty">${icon('archive')}<p>${translate("No earlier entries yet.")}</p></div>`}</section></div>`
}
function openDate(d,resume=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>dateKey())return;
 date=d;route='ritual';const e=entry(d),list=active(d);
 const named=e.ritualPosition==='$write'?list.length:e.ritualPosition==='$close'?list.length+1:list.findIndex(x=>x.id===e.ritualPosition);
 const previous=e.cursor??0,legacyTrackers=list.filter(x=>!['music','conversation','argument','kind'].includes(x.id));
 step=resume?(named>=0?named:previous>=legacyTrackers.length?Math.min(list.length+1,list.length+Math.max(0,previous-legacyTrackers.length-1)):Math.max(0,list.findIndex(x=>x.id===legacyTrackers[previous]?.id))):0;
 render();window.scrollTo(0,0);
}
function readDay(d){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||d>dateKey())return;
 if(!vault.get('entry:'+d)){openDate(d);return}if(entry(d).deleted){route='archive';archiveMode='trash';render();return}
 date=d;route='entry';render();window.scrollTo(0,0)
}
function entryView(){
 const e=entry();
 let html=header(esc(e.memory||translate("Daily journal")),esc(dateLabel(date))+' · '+(e.completed?translate("Completed"):translate("Draft")),'<div class="row">'+button(translate("Edit this day"),'edit-day','primary')+button(translate("Versions"),'version-history','ghost')+button(translate("Move to trash"),'trash-day','ghost')+'</div>');
 html+='<div class="row spread" style="margin-bottom:20px">'+button(translate("‹ Previous day"),'day-prev')+button(translate("Next day ›"),'day-next','',date>=dateKey()?'disabled':'')+"</div><div class=\"stack\"><section class=\"panel\"><h2>"+translate("Observations")+"</h2>";
 for(const [id,val] of Object.entries(e.answers||{}))html+='<div class="summary-row"><div><strong>'+esc(trackerName(trackers().find(t=>t.id===id))||id)+'</strong>'+(e.notes?.[id]?'<p class="muted small">'+esc(e.notes[id])+'</p>':'')+'</div><span class="tag">'+esc(answerLabel(trackers().find(t=>t.id===id),val))+'</span></div>';
 if(e.notes?.['cry-why'])html+='<p class="muted small">'+translate('Tears:')+' '+esc(trackerOption(trackers().find(t=>t.id==='cry-reason'),e.notes['cry-why']))+'</p>';
 html+='</section>';
 for(const [label,value] of [[translate("Reflection"),e.reflection],[translate("Journal"),e.text],[translate("One thing to remember"),e.memory],[translate("A thing you feel grateful for"),e.grateful],[translate("Intention for tomorrow"),e.intention]])if(value)html+='<section class="panel"><h2>'+label+'</h2><p class="serif" style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;font-size:20px;margin-top:14px">'+esc(value)+'</p></section>';
 if(e.attachments?.length)html+="<section class=\"panel\"><h2>"+translate("Memories")+"</h2>"+attachments(e,false)+'</section>';
 return html+'</div>'
}
function ritual(){const a=active(),e=entry(),total=a.length+2,t=a[step];let content='';
if(t){
 const current=e.answers[t.id],multi=t.type==='multi',choices=multi||t.type==='choice';
 content=`<div class="question"><div class="eyebrow">${esc(trackerGroup(t.group))}</div><h2>${esc(trackerQuestion(t))}</h2></div>${choices?`<div class="options ${multi?'multi-options':''}">${t.options.map(o=>{
  const selected=multi?Array.isArray(current)&&current.includes(o.label):current===o.label;
  return `<button class="option ${selected?'selected':''}" data-action="answer" data-value="${attr(o.label)}" aria-pressed="${selected}"><span class="dot" style="background:${safeColor(o.color)}"></span>${esc(trackerOption(t,o.label))}<span class="option-mark" aria-hidden="true">${selected?'✓':''}</span></button>`
 }).join('')}</div>`:`<label for="numeric-answer">${t.type==='duration'?translate("Minutes"):translate("Your value")}</label><input id="numeric-answer" type="number" step="any" min="0" value="${attr(current??'')}"><div class="row" style="margin-top:12px">${button(translate("Save and continue"),'numeric-answer','primary')}</div>`}
 ${multi?"<p class=\"muted small keyboard-hint\">"+translate("Choose any that fit, then continue.")+"</p>":choices?"<p class=\"muted small keyboard-hint\">"+translate("Use number keys to answer.")+"</p>":''}<details ${e.notes?.[t.id]?'open':''}><summary class="muted small" style="margin-top:14px;cursor:pointer">${translate("Add a private note")}</summary><textarea data-note="${attr(t.id)}" placeholder="${esc(translate("Anything you want to remember…"))}">${esc(e.notes?.[t.id]||'')}</textarea></details>`;

}else if(step===a.length){content=`<div class="question"><div class="eyebrow">${translate("Free writing")}</div><h2>${translate("Whatever is on your mind.")}</h2></div><textarea class="writing" data-field="text" aria-label="${esc(translate("Journal writing"))}" placeholder="${esc(translate("Begin anywhere…"))}">${esc(e.text)}</textarea><div class="row spread"><small id="word-count">${quantity(wordCount(e.text),'{count} word','{count} words')}</small>${button(focus?translate("Exit focus"):translate("Focus mode"),'focus','ghost')}</div><div class="line"></div><div class="row">${button(translate("Attach photo or audio"),'attach')}${button(translate("Record voice note"),'record')}${button(translate("Stop recording"),'stop-record','ghost','hidden id="stop-record"')}<input type="file" id="attachment-input" accept="image/*,audio/*" hidden></div>${attachments(e)}`;
}else{content=`<div class="question"><div class="eyebrow">${translate("Closing the day")}</div><h2>${translate("What will you carry with you?")}</h2></div><div class="stack"><div><label for="memory">${translate("One thing to remember")}</label><textarea id="memory" data-field="memory" placeholder="${esc(translate("A small moment, a feeling, a thought…"))}">${esc(e.memory)}</textarea></div><div><label for="grateful">${translate("A thing you feel grateful for")}</label><textarea id="grateful" data-field="grateful" placeholder="${esc(translate("Something, however small…"))}">${esc(e.grateful)}</textarea></div><div><label for="intention">${translate("An intention for tomorrow (optional)")}</label><textarea id="intention" data-field="intention" placeholder="${esc(translate("Something gentle to keep in mind…"))}">${esc(e.intention)}</textarea></div></div>`}
return `<div class="ritual"><div class="step-header">${button(translate("‹ Back to today"),'leave-ritual','ghost')}<small>${esc(dateLabel(date))}</small></div><section class="ritual-body"><div class="step-header"><span class="eyebrow">${translate("Daily ritual")}</span><small>${translate('{current} of {total}',{current:step+1,total})}</small></div><div class="progress"><div style="width:${(step+1)/total*100}%"></div></div><div class="ritual-stages">${[[translate("Check-in"),0],[translate("Write"),a.length],[translate("Close"),a.length+1]].map(([label,i],ix)=>{const selected=ix===0?step<a.length:step===i;return button(label,'jump-stage',selected?'active':'ghost','data-step="'+i+'"'+(selected?' aria-current="step"':''))}).join('')}</div>${content}<div class="ritual-bottom">${button(translate("‹ Previous"),'previous','ghost',step===0?'disabled':'')}<div class="row">${step<a.length&&!e.answers[t?.id]&&e.answers[t?.id]!==0?button(translate("Skip"),'next','ghost'):''}${button(step===total-1?translate("Close the day"):translate("Continue"),step===total-1?'finish':'next','primary')}</div></div></section></div>`}
function cryFollow(e){return `<div style="margin-top:15px"><label for="cry-why">${translate("What was behind the tears? (optional)")}</label><select id="cry-why" data-note="cry-why"><option value="">${translate("Prefer not to say")}</option>${['Sadness','Overwhelm','Happiness','Relief','Other'].map(v=>`<option ${e.notes?.['cry-why']===v?'selected':''} value="${attr(v)}">${translate(v)}</option>`).join('')}</select></div>`}
function wordCount(s){return String(s||'').trim().split(/\s+/).filter(Boolean).length}
function attachments(e,editable=true){return `<div class="attachment-list" style="margin-top:12px">${(e.attachments||[]).map((a,i)=>{let media=/^data:image\/(png|jpeg|webp|gif);base64,/.test(a.url)?`<img class="attachment" src="${attr(a.url)}" alt="${attr(a.name)}">`:/^data:audio\/[a-zA-Z0-9.+-]+(?:;codecs=[a-zA-Z0-9.+-]+)?;base64,/.test(a.url)?`<audio controls src="${attr(a.url)}"></audio>`:"<small>"+translate("Unsupported attachment")+"</small>";return `<div class="attachment-card">${media}${(editable?button(translate("Remove"),'remove-attachment','ghost','data-index="'+i+'"'):'')}</div>`}).join('')}</div>`}
function carpetModel(){
 return createCarpet({entries:allEntries(),trackers:trackers(),year,today:dateKey(),locale:locale(),t,manualOrder:settings().plotOrder,trackerName,optionLabel:trackerOption,groupLabel:trackerGroup,labels:{
 all:t('All questions'),order:t('Your order'),alphabetical:t('A to Z'),most:t('Most answered'),least:t('Least answered'),
 category:t('Question category'),sort:t('Sort charts'),expand:t('Expand'),none:t('No answer'),recorded:t('Recorded'),some:t('Multiple selections'),
 legacy:t('Earlier answers'),readout:t('Select a day'),writing:t('Writing'),reflection:t('Reflection'),text:t('Journal writing'),
 memory:t('One thing to remember'),intention:t('Intention for tomorrow'),grateful:t('Gratitude'),media:t('Photos and voice notes'),duration:t('min'),
 observationCount:(n,y,raw)=>t(raw===1?'{count} answer in {year}':'{count} answers in {year}',{count:n,year:y})
 }})
}
function plots(){
 const model=carpetModel(),items=model.list(plotGroup,plotSort);
 return header(translate("Your year"),'',`<div class="row period-control">${button('‹','year-prev')}<strong>${year}</strong>${button('›','year-next','',year>=new Date().getFullYear()?'disabled':'')}</div>`)+`<div class="year-tools"><div class="year-primary">${model.controls({group:plotGroup,sort:plotSort})}</div><div class="year-secondary">${button(translate("Compare previous year"),'compare')}${button(translate("Customize trackers"),'nav','ghost','data-route="settings"')}</div></div><div class="cards carpet-cards">${items.map((item,i)=>model.render(item,false,year,null,{reorder:plotSort==='order',up:items[i-1]?.id,down:items[i+1]?.id})).join('')}</div>`
}
function movePlot(id,target,direction){
 const order=carpetModel().reorder(id,target,plotGroup);
 if(!order)return;
 setSettings({plotOrder:order});render();
 if(direction){
  const btn=[...root.querySelectorAll('[data-action="move-plot"]')].filter(el=>el.dataset.id===id&&!el.disabled);
  (btn.find(el=>el.dataset.direction===direction)||btn[0])?.focus();
 }
 toast(t('Chart order saved.'));
}
installCarpetReorder(root,movePlot);
function calendar(){const first=new Date(archiveYear,month,1),offset=(first.getDay()+6)%7,num=new Date(archiveYear,month+1,0).getDate();return `<div class="panel"><div class="section-title">${button('‹','month-prev')}<h3>${first.toLocaleDateString(locale(),{month:'long',year:'numeric'})}</h3>${button('›','month-next')}</div><div class="calendar">${Array.from({length:7},(_,i)=>'<small style="text-align:center">'+new Intl.DateTimeFormat(locale(),{weekday:'short',timeZone:'UTC'}).format(Date.UTC(2024,0,i+1))+'</small>').join('')}${'<span></span>'.repeat(offset)}${Array.from({length:num},(_,i)=>{const k=dateKey(new Date(archiveYear,month,i+1)),e=entry(k);return `<button class="day ${vault.get('entry:'+k)?'filled':''} ${k===dateKey()?'today':''}" data-action="open-date" data-date="${k}" ${k>dateKey()?'disabled':''}>${i+1}<small>${e.completed?'✓':vault.get('entry:'+k)?'·':''}</small></button>`}).join('')}</div></div>`}
function archive(){let arr=allEntries().filter(e=>!query||[e.text,e.reflection,e.memory,e.grateful,e.intention,e.date,...Object.values(e.answers||{})].join(' ').toLowerCase().includes(query.toLowerCase()));return header(translate("Your journal"),'',button(icon('calendar')+translate("Choose a date"),'choose-date'))+`<div class="filters"><input id="search" type="search" placeholder="${esc(translate("Search your journal"))}" value="${attr(query)}"><select id="archive-mode" aria-label="${esc(translate("Journal view"))}"><option value="timeline" ${archiveMode==='timeline'?'selected':''}>${translate("Timeline")}</option><option value="calendar" ${archiveMode==='calendar'?'selected':''}>${translate("Calendar")}</option><option value="chapters" ${archiveMode==='chapters'?'selected':''}>${translate("Life chapters")}</option><option value="letters" ${archiveMode==='letters'?'selected':''}>${translate("Future letters")}</option><option value="trash" ${archiveMode==='trash'?'selected':''}>${translate("Trash")}</option></select></div>${archiveMode==='calendar'?calendar():archiveMode==='chapters'?chapters():archiveMode==='letters'?letters():archiveMode==='trash'?trashView():`<div class="entry-list" id="entries">${entryList(arr)}</div>`}`}
function trashView(){const items=Object.entries(vault.records).filter(([id,r])=>id.startsWith('entry:')&&r.data.deleted);return '<div class="stack">'+(items.length?items.map(([id,r])=>'<section class="panel row spread"><div><h3>'+esc(dateLabel(id.slice(6)))+'</h3><p class="muted">'+esc(r.data.memory||translate("Daily journal"))+'</p></div>'+button(translate("Restore"),'restore-day','','data-date="'+attr(id.slice(6))+'"')+'</section>').join(''):"<section class=\"panel empty\">"+translate("Your trash is empty.")+"</section>")+'</div>'}
function entryList(arr){return arr.length?arr.map(e=>`<button class="entry-card" data-action="open-date" data-date="${e.date}"><div><small>${esc(dateLabel(e.date))} · ${e.completed?translate("Completed"):translate("Draft")}</small><h3>${esc(e.memory||translate("Daily journal"))}</h3><p>${esc((e.text||e.reflection||Object.values(e.answers||{}).join(' · ')||translate("No writing yet.")).slice(0,180))}</p></div><span>›</span></button>`).join(''):"<section class=\"panel empty\"><h2>"+translate("No pages here yet.")+"</h2><p>"+translate("When you write or answer a question, your day will appear here.")+"</p></section>"}
function chapters(){const arr=Object.entries(vault.records).filter(([id,r])=>id.startsWith('chapter:')&&!r.data.deleted);return `<div class="row spread" style="margin-bottom:15px"><h2>${translate("Life chapters")}</h2>${button(translate("New chapter"),'new-chapter','primary')}</div><div class="stack">${arr.map(([id,r])=>`<section class="panel"><h3>${esc(r.data.title)}</h3><p class="muted">${esc(dateLabel(r.data.start))} — ${esc(r.data.end?dateLabel(r.data.end):translate('Present'))}</p><p style="white-space:pre-wrap">${esc(r.data.description)}</p><p class="muted">${allEntries().filter(e=>e.date>=r.data.start&&(!r.data.end||e.date<=r.data.end)).length} journal pages</p>${button(translate("View pages"),'chapter-pages','','data-id="'+id+'"')} ${button(translate("Edit"),'edit-chapter','ghost','data-id="'+id+'"')}</section>`).join('')||"<section class=\"panel empty\">"+translate("Give a chapter of your life a name.")+"</section>"}</div>`}
function letters(){const arr=Object.entries(vault.records).filter(([id,r])=>id.startsWith('letter:')&&!r.data.deleted);return `<div class="row spread" style="margin-bottom:15px"><h2>${translate("Letters to your future self")}</h2>${button(translate("Write a letter"),'new-letter','primary')}</div><div class="stack">${arr.map(([id,r])=>`<section class="panel"><h3>${esc(r.data.title)}</h3><p class="muted">${r.data.open<=dateKey()?translate("Ready to open"):translate("Sealed until")} ${esc(dateLabel(r.data.open))}</p>${r.data.open<=dateKey()?'<p style="white-space:pre-wrap">'+esc(r.data.text)+'</p>':''}</section>`).join('')||"<section class=\"panel empty\">"+translate("Write something today for the person you will become.")+"</section>"}</div>`}

function insights(){
 const arr=allEntries(),done=arr.filter(e=>e.completed),m=arr.filter(e=>e.date.startsWith(insightMonth)),past=arr.filter(e=>e.date.slice(5)===dateKey().slice(5)&&e.date!==dateKey()),mood=trackers().find(t=>t.id==='mood'),summary=trackers().filter(t=>['mood','home','cry','energy','food','freedom','sleep','nature'].includes(t.id)).map(t=>{
  const d=distribution(m,t);return `<section class="panel distribution"><div class="section-title"><h3>${esc(trackerName(t))}</h3><span class="muted small">${quantity(d.total,'{count} answer','{count} answers')}</span></div>${d.options.map(o=>`<div class="distribution-row"><span>${esc(trackerOption(t,o.label))}</span><div class="bar-track"><i style="width:${d.total?o.count/d.total*100:0}%;background:${safeColor(o.color)}"></i></div><strong>${o.count}</strong></div>`).join('')}</section>`
 }).join('');
 const associationOptions=['home','sleep','nature','activity','stress','connection','freedom'].map(id=>trackers().find(t=>t.id===id)).filter(Boolean);
 const comparison=observedMood(m,associationOptions.find(t=>t.id===association)||associationOptions[0],mood);
 const review=vault.get('month:'+insightMonth)||{},words=recurringWords(m),monthDate=dateObj(insightMonth+'-01'),monthLabel=monthDate.toLocaleDateString(locale(),{month:'long',year:'numeric'});
 return header(translate("Reflections"),'',`<div class="row period-control">${button('‹','insight-prev')}<strong>${esc(monthLabel)}</strong>${button('›','insight-next','',insightMonth>=dateKey().slice(0,7)?'disabled':'')}</div>`)+
 `<div class="insight-metrics"><section class="panel"><div class="eyebrow">${translate("This month")}</div><div class="metric">${m.filter(e=>e.completed).length}</div><p>${translate("Completed journal days")}</p></section><section class="panel"><div class="eyebrow">${translate("Words this month")}</div><div class="metric">${m.reduce((n,e)=>n+wordCount(e.text)+wordCount(e.reflection),0).toLocaleString(locale())}</div><p>${translate("Written at your own pace")}</p></section><section class="panel"><div class="eyebrow">${translate("Your archive")}</div><div class="metric">${done.length}</div><p>${translate("Days remembered")}</p></section></div>
 <section class="panel reflection-panel"><div class="section-title"><div><h2>${translate("Monthly reflection")}</h2><p class="muted">${esc(monthLabel)}</p></div>${button(review.changed||review.mattered?translate("Revisit reflection"):translate("Reflect on the month"),'month-review','primary')}</div>${review.mattered?'<p class="journal-excerpt">'+esc(review.mattered)+'</p>':"<p class=\"muted\">"+translate("What changed, what mattered, and how did you feel this month?")+"</p>"}</section>
 ${renderInsightCharts({entries:arr,trackers:trackers(),month:insightMonth,locale:locale(),translate:t,trackerName,optionLabel:trackerOption})}
 <div class="section-title insight-heading"><h2>${translate("Daily observations")}</h2></div><div class="cards">${summary}</div>
 <section class="panel reflection-panel"><div class="section-title"><div><h2>${translate("Mood and everyday life")}</h2><p class="muted small">${translate("Observed co-occurrences, not evidence of cause.")}</p></div><select id="association" aria-label="${esc(translate("Compare mood to"))}">${associationOptions.map(t=>`<option value="${attr(t.id)}" ${association===t.id?'selected':''}>${esc(trackerName(t))}</option>`).join('')}</select></div>
 ${comparison.length?comparison.map(r=>`<div class="association-row"><div class="row spread"><strong>${esc(trackerOption(associationOptions.find(t=>t.id===association)||associationOptions[0],r.label))}</strong><small>${quantity(r.count,'{count} paired day','{count} paired days')}</small></div><div class="stacked-bar">${r.distribution.filter(x=>x.count).map(x=>`<i title="${attr(trackerOption(mood,x.label)+': '+x.count)}" style="width:${x.count/r.count*100}%;background:${safeColor(x.color)}"></i>`).join('')}</div><div class="legend">${r.distribution.filter(x=>x.count).map(x=>`<span><i class="swatch" style="background:${safeColor(x.color)}"></i>${esc(trackerOption(mood,x.label))}: ${x.count}</span>`).join('')}</div></div>`).join(''):"<p class=\"muted\">"+translate("Record both observations on the same day to explore patterns.")+"</p>"}
 </section><div class="cards reflection-panel"><section class="panel"><h2>${translate("Recurring words")}</h2><p class="muted small">${translate("Words appearing in at least two different journal days, calculated here on your device.")}</p><div class="themes">${words.length?words.map(w=>`<span class="theme-word">${esc(w.word)} <small>${quantity(w.days,'{count} day','{count} days')}</small></span>`).join(''):"<p class=\"muted\">"+translate("More writing will reveal recurring words.")+"</p>"}</div></section>
 <section class="panel"><h2>${translate("Private AI reflection")}</h2><p class="muted small">${translate("Optional: asks a supported browser's on-device model to find themes from this month. No journal text is sent to Still's server or an external AI service.")}</p><p id="ai-result" class="journal-excerpt" aria-live="polite">${esc(aiResult)}</p>${button(aiRunning?translate("Reflecting…"):translate("Reflect privately"),'local-ai','',aiRunning?'disabled':'')}</section></div>
 <section class="panel reflection-panel"><h2>${translate("On this day")}</h2><div class="entry-list" style="margin-top:12px">${entryList(past)}</div></section>`
}
function settingsView(){const s=settings(),groups=[...new Set(trackers().map(t=>t.group))];return header(translate("Make it yours"))+`<section class="panel settings-group"><h2>${translate("Preferences")}</h2><div class="row spread" style="margin-top:15px"><label for="display-name">${translate("Your first name")}</label><input id="display-name" value="${attr(s.name||'')}" placeholder="${esc(translate("Optional"))}"></div><div class="row spread" style="margin-top:15px"><label for="theme">${translate("Appearance")}</label><select id="theme">${['auto','light','dark'].map(x=>`<option value="${x}" ${s.theme===x?'selected':''}>${translate(x[0].toUpperCase()+x.slice(1))}</option>`).join('')}</select></div><div class="row spread" style="margin-top:15px"><label for="language">${translate("Language")}</label><select id="language"><option value="auto" ${(s.language??languagePreference())==='auto'?'selected':''}>${translate("Browser default")}</option>${[['en','English'],['de','Deutsch'],['fr','Français']].map(([value,label])=>`<option value="${value}" ${(s.language??languagePreference())===value?'selected':''}>${label}</option>`).join('')}</select></div></section><section class="panel settings-group"><div class="section-title"><h2>${translate("Daily trackers")}</h2>${button(translate("New tracker"),'new-tracker','primary')}</div><p class="muted small">${translate("Only enabled trackers appear in the ritual. Turning one off preserves its history.")}</p>${groups.map(g=>`<div style="margin-top:25px"><h3>${esc(trackerGroup(g))}</h3>${trackers().filter(t=>t.group===g).map(t=>`<div class="tracker-row"><div><strong>${esc(trackerName(t))}</strong><p>${esc(trackerQuestion(t))}${t.condition?" "+translate("· Conditional"):''}${t.archived?" "+translate("· Archived"):''}${t.hidden?" "+translate("· Hidden plot"):''}</p></div><div class="row"><input class="switch" type="checkbox" data-tracker-toggle="${attr(t.id)}" aria-label="${attr(translate('Enable {tracker}',{tracker:trackerName(t)}))}" ${t.active&&!t.archived?'checked':''}>${button(translate("Edit"),'edit-tracker','ghost','data-id="'+attr(t.id)+'"')}</div></div>`).join('')}</div>`).join('')}</section><section class="panel settings-group"><h2>${translate("Daily ritual reminder")}</h2><p class="muted small">${translate("An optional quiet reminder in your own calendar. No streaks or missed-day notifications.")}</p><div class="row" style="margin-top:12px"><input type="time" id="reminder-time" value="21:00" aria-label="${esc(translate("Reminder time"))}">${button(translate("Add daily calendar reminder"),'reminder')}</div></section><section class="panel settings-group"><h2>${translate("Account & privacy")}</h2><p class="muted" style="margin:10px 0">${esc(vault.user.email)} · ${esc(t(status))}</p><div class="row">${button(translate("Sync now"),'sync')}${button(translate("Review conflicts"),'conflicts')}${vault.recoveredDrafts().length?button(translate("Recovered drafts"),'recovered-drafts'):''}${button(translate("Encrypted backup"),'export-encrypted')}${button(translate("Restore backup"),'import-backup')}${button(translate("Export JSON"),'export-json')}${button(translate("Export Markdown"),'export-md')}${button(translate("Print / PDF"),'print')}${button(translate("Lock / reauthenticate"),'lock')+button(translate("Sign out"),'logout','danger')}</div><input id="backup-input" type="file" accept="application/json,.json" hidden><p class="muted small" style="margin-top:12px">${translate("Your encrypted offline vault is saved on this browser. Signing out locks that encrypted copy. The encrypted backup is password-protected. JSON, Markdown and printed copies are not. Only your password unlocks journal contents. The server stores ciphertext, not journal keys.")}</p></section><section class="panel settings-group about-still"><div class="about-mark">${icon('sprig')}</div><div><h2>${translate("About Still")}</h2><p><strong>Still 2.2</strong> · <time datetime="2026-12">${translate("December 2026")}</time></p><p class="muted small">${translate("Created by GPT-6.2 Sol under the supervision of Merlin Hof.")}</p></div></section>`}
let renderedRoute = '';
setLanguage(languagePreference(),{persist:false});
const opening=root.querySelector('.loading p');if(opening)opening.textContent=t('Opening your journal…');
function render(){if(!vault?.user){renderedRoute='';return auth()}setLanguage(settings().language??languagePreference());applyTheme();document.body.classList.toggle('focus-mode',focus&&route==='ritual');const view={today,ritual,entry:entryView,plots,archive,insights,settings:settingsView}[route]||today;const changed=renderedRoute!==route;renderedRoute=route;root.innerHTML=shell(view());enhanceSelects(root);if(changed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){root.querySelectorAll('.page-head,.ritual').forEach(el=>el.animate?.([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:270,easing:'cubic-bezier(.2,.6,.35,1)'}))}}
function showModal(title,html){modal.classList.remove('wide-modal');modal.innerHTML=`<div class="section-title"><h2>${esc(title)}</h2>${button('×','close-modal','ghost',"aria-label=\""+esc(translate("Close dialog"))+"\"")}</div>${html}`;enhanceSelects(modal);if(!modal.open)modal.showModal()}
async function showVersions(id,before){
 const owner=vault;
 showModal(translate("Version history"),"<p class=\"muted\">"+translate("Opening the encrypted history…")+"</p>");
 try{
  const {versions,nextBefore}=await owner.listVersions(id,before);
  if(vault!==owner||!modal.open)return;
  showModal(translate("Version history"),`<p class="muted">${translate("Restore an earlier page without erasing its history.")}</p><div class="version-list">${versions.length?versions.map(v=>`<button class="entry-card" data-action="preview-version" data-id="${attr(id)}" data-revision="${attr(v.revision??v.version)}"><div><strong>${translate('Version')} ${esc(v.revision??v.version)}</strong>${v.archived_at?`<p>${esc(new Date(v.archived_at*1000).toLocaleString(locale()))}</p>`:''}</div>${icon('arrow')}</button>`).join(''):"<p class=\"muted\">"+translate("No earlier synced edits yet.")+"</p>"}</div>${nextBefore?button(translate("Older versions"),'older-versions','ghost','data-id="'+attr(id)+'" data-revision="'+nextBefore+'"'):''}`);
 }catch(e){if(vault===owner&&modal.open)showModal(translate("Version history"),`<p class="muted">${esc(t(e.message))}</p>`)}
}
async function previewVersion(id,rev){
 const owner=vault; const result=await owner.readVersion(id,rev), data=result?.data??result;
 if(vault!==owner||!modal.open)return;
 const observations=Object.entries(data?.answers||{}).map(([k,v])=>esc((trackers().find(t=>t.id===k)?.name||k)+': '+v)).join(' · ');
 const paragraphs=[data?.memory,data?.reflection,data?.text,data?.grateful,data?.intention].filter(Boolean).map(t=>`<p class="journal-excerpt">${esc(t)}</p>`).join('');
 showModal(translate("Version")+" "+rev,`${paragraphs}${observations?`<p class="muted">${observations}</p>`:''}${data?.attachments?.length?attachments(data,false):''}<div class="row version-actions">${button(translate("Back to versions"),'version-history','ghost')}${button(translate("Restore this version"),'restore-version','primary','data-id="'+attr(id)+'" data-revision="'+rev+'"')}</div>`);
}
function trackerForm(t){editingTracker=t?structuredClone(t):{id:crypto.randomUUID(),group:'Personal',name:'',question:'',type:'choice',active:true,hidden:false,options:[{label:'No',color:'#deded3'},{label:'Yes',color:'#83a491'}],condition:null};trackerDialog()}
function trackerDialog(){const t=editingTracker;showModal(t.name?translate("Edit tracker"):translate("New tracker"),`<form id="tracker-form"><div class="field"><label for="tracker-name">${translate("Name")}</label><input id="tracker-name" name="name" required value="${attr(t.name)}"></div><div class="field"><label for="tracker-question">${translate("Daily question")}</label><input id="tracker-question" name="question" required value="${attr(t.question)}"></div><div class="field"><label for="tracker-group">${translate("Category")}</label><input id="tracker-group" name="group" required value="${attr(t.group)}"></div><div class="field"><label for="tracker-type">${translate("Answer type")}</label><select id="tracker-type" name="type">${['choice','multi','number','duration'].map(x=>`<option value="${x}" ${t.type===x?'selected':''}>${x}</option>`).join('')}</select></div><div id="options-edit" ${!['choice','multi'].includes(t.type)?'hidden':''}><label>${translate("Answer options")}</label><div class="options-editor">${t.options.map((o,i)=>`<div class="option-editor"><input type="color" aria-label="Option ${i+1} colour" value="${safeColor(o.color)}" data-color-index="${i}"><input type="text" aria-label="Option ${i+1} label" data-label-index="${i}" value="${attr(o.label)}" ${['choice','multi'].includes(t.type)?'required':''}>${button('−','remove-option','ghost','data-index="'+i+'"')}</div>`).join('')}</div>${button(translate("+ Add option"),'add-option','ghost')}</div><div class="field"><label for="condition-parent">${translate("Ask only after another answer (optional)")}</label><select id="condition-parent" name="conditionParent"><option value="">${translate("Always ask")}</option>${trackers().filter(x=>x.id!==t.id&&x.type==='choice'&&!x.condition).map(x=>`<option value="${attr(x.id)}" ${t.condition?.tracker===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>${t.condition?.tracker?`<div class="condition-options">${(trackers().find(x=>x.id===t.condition.tracker)?.options||[]).map(o=>`<label><input type="checkbox" name="conditionValue" value="${attr(o.label)}" ${t.condition.values?.includes(o.label)?'checked':''}> ${esc(o.label)}</label>`).join('')}</div>`:''}</div><label><input type="checkbox" name="hidden" ${t.hidden?'checked':''}> ${translate("Hide carpet plot")}</label><label><input type="checkbox" name="archived" ${t.archived?'checked':''}> ${translate("Archive tracker")}</label><button class="button primary" type="submit">${translate("Save tracker")}</button></form>`);$('#tracker-form').onsubmit=e=>{e.preventDefault();captureTracker();const t=editingTracker;if(t.condition&&!t.condition.values.length){toast(translate("Choose at least one triggering answer."));return}if(t.condition&&trackers().some(x=>x.condition?.tracker===t.id)){toast(translate("A tracker with dependent questions must remain unconditional."));return}if(['choice','multi'].includes(t.type)&&(t.options.length<2||new Set(t.options.map(o=>o.label.trim())).size!==t.options.length)){toast(translate("Use at least two unique options."));return}if(t.archived)t.active=false;const old=trackers(),i=old.findIndex(x=>x.id===t.id),next=structuredClone(old);if(i<0)next.push(t);else{const used=allEntries().some(e=>e.answers?.[t.id]!==undefined);if(used&&old[i].type!==t.type){toast(translate("Create a new tracker to change the type of recorded answers."));return}if(used&&old[i].options.some(o=>!t.options.some(n=>n.label===o.label))){toast(translate("Historical option labels must be preserved. Create a new tracker for changed wording."));return}next[i]=t}setSettings({trackers:next});modal.close();render();toast(translate("Tracker saved"))}}
function captureTracker(){const f=$('#tracker-form');if(!f)return;for(const k of ['name','question','group','type'])editingTracker[k]=f.elements[k].value;const parent=f.elements.conditionParent.value;editingTracker.condition=parent?{tracker:parent,values:[...f.querySelectorAll('[name=conditionValue]:checked')].map(x=>x.value)}:null;editingTracker.hidden=f.elements.hidden.checked;editingTracker.archived=f.elements.archived.checked;f.querySelectorAll('[data-label-index]').forEach(x=>editingTracker.options[Number(x.dataset.labelIndex)].label=x.value);f.querySelectorAll('[data-color-index]').forEach(x=>editingTracker.options[Number(x.dataset.colorIndex)].color=x.value)}
async function restoreBackup(file){
 if(!file)return;
 try{
  if(file.size>100*1024*1024)throw Error(translate("Backup exceeds the 100 MB browser import limit."));
  const parsed=JSON.parse(await file.text()),records=await vault.importEncrypted(parsed);
  if(!records||typeof records!=='object'||Array.isArray(records))throw Error(translate("Invalid backup."));
  const entries=Object.entries(records).filter(([id,r])=>/^(entry:\d{4}-\d{2}-\d{2}|month:\d{4}-\d{2}|settings|chapter:[a-z0-9-]+|letter:[a-z0-9-]+)$/i.test(id)&&r?.data&&typeof r.data==='object'&&!vault.get(id));
  showModal(translate("Restore encrypted backup"),'<p>'+translate(entries.length===1?'Restore one missing record. Existing records will not be overwritten.':'Restore {count} missing records. Existing records will not be overwritten.',{count:entries.length})+'</p><div class="row">'+button(translate("Restore missing records"),'confirm-restore','primary')+'</div>');
  const owner=vault;modal.querySelector('[data-action=confirm-restore]').onclick=()=>{if(vault!==owner)return;for(const [id,r] of entries)vault.set(id,r.data);modal.close();render();toast(translate("Backup restored locally; syncing encrypted records."))};
 }catch(e){toast(translate(e.message)||translate("Could not decrypt backup."))}
}
function download(name,type,content){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportMarkdown(){return allEntries().reverse().map(e=>'# '+e.date+'\n\n'+Object.entries(e.answers||{}).map(([id,v])=>'- '+(trackers().find(t=>t.id===id)?.name||id)+': '+v).join('\n')+'\n\n## Reflection\n'+e.reflection+'\n\n## Journal\n'+e.text+'\n\n## Memory\n'+e.memory+'\n\n## Intention\n'+e.intention).join('\n\n---\n\n')}
async function addAttachment(file){if(!file)return;const initialOwner=vault,initialDate=date;if(file.size>700000&&file.type.startsWith('image/')){try{const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.72));if(blob)file=new File([blob],file.name.replace(/\.[^.]+$/,'.jpg'),{type:'image/jpeg'})}catch{}}if(file.size>700000){toast(translate("Choose an attachment smaller than 700 KB."));return}if(!/^(image\/(png|jpeg|webp|gif)|audio\/[a-zA-Z0-9.+-]+(?:;codecs=[a-zA-Z0-9.+-]+)?)$/.test(file.type)){toast(translate("Choose a PNG, JPEG, WebP, GIF or audio file."));return}if((entry().attachments||[]).length>=5){toast(translate("Maximum five attachments per day."));return}if(vault!==initialOwner||initialOwner.closed)return;const target=initialDate,owner=initialOwner;const reader=new FileReader();reader.onload=()=>{if(vault!==owner||owner.closed)return;updateEntry({attachments:[...(entry(target).attachments||[]),{name:file.name||translate("Voice note"),url:reader.result}]},target);if(date===target&&route==='ritual')render()};reader.readAsDataURL(file)}
function recordForm(kind,id){const old=id?vault.get(id):null;showModal(kind==='chapter'?translate("Life chapter"):translate("Letter to your future self"),`<form id="record-form"><div class="field"><label>${translate("Title")}</label><input name="title" required value="${attr(old?.title||'')}"></div>${kind==='chapter'?`<div class="field"><label>${translate("Start date")}</label><input name="start" type="date" required value="${attr(old?.start||dateKey())}"></div><div class="field"><label>${translate("End date (optional)")}</label><input name="end" type="date" value="${attr(old?.end||'')}"></div><label>${translate("Description")}</label><textarea name="description">${esc(old?.description||'')}</textarea>`:`<div class="field"><label>${translate("Open on")}</label><input type="date" name="open" min="${dateKey()}" required></div><label>${translate("Your letter")}</label><textarea name="text" required></textarea><p class="muted small">${translate("The date is a gentle seal in the interface, not a cryptographic time lock.")}</p>`}<button type="submit" class="button primary">${translate("Save")}</button></form>`);$('#record-form').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));if(kind==='chapter'&&data.end&&data.end<data.start){toast(translate("End date must be after start date."));return}vault.set(id||kind+':'+crypto.randomUUID(),data);modal.close();render()}}
function showRecovered(){
 const drafts=vault.recoveredDrafts();
 showModal(translate("Recovered drafts"),"<p class=\"muted\">"+translate("Device edits preserved when a sync conflict was resolved. Restoring a draft creates a new edit.")+"</p><div class=\"version-list\">"+drafts.map(d=>{
  const label=d.recordId.startsWith('entry:')?dateLabel(d.recordId.slice(6)):d.recordId.split(':')[0];
  const preview=d.record?.text||d.record?.reflection||d.record?.memory||d.record?.title||translate("Encrypted journal data");
  return `<section class="panel"><h3>${esc(label)}</h3><p class="muted small">${esc(new Date(d.recoveredAt).toLocaleString(locale()))}</p><p class="journal-excerpt">${esc(preview.slice(0,240))}</p>${button(translate("Restore draft"),'restore-draft','','data-id="'+attr(d.id)+'"')}</section>`
 }).join('')+'</div>');
}
function showConflicts(){const c=Object.entries(vault.conflicts);showModal(translate("Sync conflicts"),c.length?c.map(([id,x])=>`<section class="stack" style="margin-bottom:20px"><h3>${esc(id)}</h3><details><summary>${translate("Device version")}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(x.local,null,2))}</pre></details><details><summary>${translate("Server version")}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(JSON.stringify(x.remote,null,2))}</pre></details><div class="row">${button(translate("Keep device"),'resolve','','data-id="'+attr(id)+'" data-choice="local"')}${button(translate("Keep server"),'resolve','','data-id="'+attr(id)+'" data-choice="remote"')}</div></section>`).join(''):"<p>"+translate("No conflicts to resolve.")+"</p>")}
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;if(a==='toggle-password'){
 const field=document.getElementById(b.getAttribute('aria-controls')),show=field.type==='password';
 field.type=show?'text':'password';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',t(show?'Hide password':'Show password'));b.innerHTML=icon(show?'eye-off':'eye');return;
}if(a==='toggle-auth'){authMode=authMode==='login'?'register':'login';auth();return}if(!vault?.user)return;
try{switch(a){
case 'nav':route=b.dataset.route;focus=false;render();window.scrollTo(0,0);break;
case 'begin':entry(dateKey()).completed?readDay(dateKey()):openDate(dateKey(),true);break;
case 'quick-write':openDate(dateKey(),true);goStep(active().length);$('#root .writing')?.focus();break;
case 'open-date':readDay(b.dataset.date);break;
case 'edit-day':openDate(date);break;
case 'version-history':await showVersions('entry:'+date);break;
case 'older-versions':await showVersions(b.dataset.id,Number(b.dataset.revision));break;
case 'preview-version':await previewVersion(b.dataset.id,Number(b.dataset.revision));break;
case 'restore-version':await vault.restoreVersion(b.dataset.id,Number(b.dataset.revision));modal.close();render();toast(translate("Earlier version restored as a new edit."));break;
case 'trash-day':updateEntry({deleted:true});route='archive';archiveMode='trash';render();toast(translate("Day moved to trash. You can restore it."));break;
case 'restore-day':updateEntry({deleted:false},b.dataset.date);render();toast(translate("Day restored."));break;
case 'day-prev':{const d=dateObj(date);d.setDate(d.getDate()-1);readDay(dateKey(d));break}
case 'day-next':{const d=dateObj(date);d.setDate(d.getDate()+1);readDay(dateKey(d));break}
case 'choose-date':showModal(translate("Open a day"),`<form id="date-form"><input name="day" type="date" max="${dateKey()}" value="${dateKey()}" required><button class="button primary">${translate("Open journal")}</button></form>`);$('#date-form').onsubmit=e=>{e.preventDefault();modal.close();readDay(e.target.day.value)};break;
case 'leave-ritual':route='today';focus=false;render();break;
case 'answer':{
 const t=active()[step],answers={...entry().answers},value=b.dataset.value;
 if(t.type==='multi'){
  const picked=new Set(Array.isArray(answers[t.id])?answers[t.id]:[]);
  if(picked.has(value))picked.delete(value);else picked.add(value);
  if(picked.size)answers[t.id]=[...picked];else delete answers[t.id];
  updateEntry({answers});const detail=$('.ritual details')?.open;render();
  if(detail)$('.ritual details').open=true;
  const next=[...document.querySelectorAll('.option')].find(o=>o.dataset.value===value);next?.focus({preventScroll:true});
 }else{answers[t.id]=value;const next=active(date,{...entry(),answers});step=Math.min(step+1,next.length+1);updateEntry({answers,...cursorFor(step,next)});render()}
 break}
case 'numeric-answer':{const n=$('#numeric-answer');if(n.value===''||!n.checkValidity()){toast(translate("Enter a valid value."));return}const list=active(),t=list[step];step++;updateEntry({answers:{...entry().answers,[t.id]:Number(n.value)},...cursorFor(step,list)});render();break}
case 'next':goStep(step+1);break;
case 'jump-stage':goStep(Number(b.dataset.step),{jump:true});break;
case 'previous':goStep(step-1);break;
case 'finish':await updateEntry({completed:true,cursor:0,ritualPosition:null});focus=false;route='today';render();toast(translate("Your day is saved. Rest well."));break;
case 'focus':focus=!focus;render();break;
case 'year-prev':year=Math.max(1900,year-1);render();break;
case 'year-next':year=Math.min(new Date().getFullYear(),year+1);render();break;
case 'move-plot':movePlot(b.dataset.id,b.dataset.target,b.dataset.direction);break;
case 'expand-plot':{const model=carpetModel(),item=model.get(b.dataset.id);if(!item)break;showModal(item.name+' · '+year,model.render(item,true));modal.classList.add('wide-modal');break}
case 'compare':{const model=carpetModel();showModal(t('Compare {previous} and {current}',{previous:year-1,current:year}),model.list(plotGroup,plotSort).map(item=>`<div class="carpet-compare">${model.render(item,true,year-1,year)}${model.render(item,true,year,year-1)}</div>`).join(''));modal.classList.add('wide-modal');break}
case 'month-prev':{const d=new Date(archiveYear,month-1);month=d.getMonth();archiveYear=d.getFullYear();render();break}
case 'month-next':{const d=new Date(archiveYear,month+1);month=d.getMonth();archiveYear=d.getFullYear();render();break}
case 'new-tracker':trackerForm();break;
case 'edit-tracker':trackerForm(trackers().find(t=>t.id===b.dataset.id));break;
case 'add-option':captureTracker();editingTracker.options.push({label:'',color:'#a8baa1'});trackerDialog();break;
case 'remove-option':captureTracker();editingTracker.options.splice(Number(b.dataset.index),1);trackerDialog();break;
case 'close-modal':modal.close();break;
case 'new-chapter':recordForm('chapter');break;
case 'edit-chapter':recordForm('chapter',b.dataset.id);break;
case 'chapter-pages':{const c=vault.get(b.dataset.id);showModal(c.title,entryList(allEntries().filter(e=>e.date>=c.start&&(!c.end||e.date<=c.end))));break}
case 'new-letter':recordForm('letter');break;
case 'insight-prev':{const d=dateObj(insightMonth+'-01');d.setMonth(d.getMonth()-1);insightMonth=dateKey(d).slice(0,7);aiResult='';render();break}
case 'insight-next':{const d=dateObj(insightMonth+'-01');d.setMonth(d.getMonth()+1);insightMonth=dateKey(d).slice(0,7);aiResult='';render();break}
case 'local-ai':{if(aiRunning)break;const m=allEntries().filter(e=>e.date.startsWith(insightMonth));if(!m.some(e=>e.text||e.reflection)){toast(translate("Write a few pages first."));break}aiRunning=true;const owner=vault,targetMonth=insightMonth;aiResult=translate("Preparing on-device reflection…");render();try{const result=await reflectOnDevice(m,t=>{if(vault===owner&&insightMonth===targetMonth){aiResult=t;if($('#ai-result'))$('#ai-result').textContent=t}});if(vault===owner&&insightMonth===targetMonth)aiResult=result}catch(e){if(vault===owner&&insightMonth===targetMonth)aiResult=e.message}finally{if(vault===owner){aiRunning=false;if(route==='insights')render()}}break}
case 'month-review':{const key='month:'+insightMonth,r=vault.get(key)||{};showModal(translate("Monthly reflection"),"<form id=\"month-review-form\"><label>"+translate("What changed this month?")+"</label><textarea name=\"changed\">"+esc(r.changed||'')+"</textarea><label>"+translate("What mattered most?")+"</label><textarea name=\"mattered\">"+esc(r.mattered||'')+"</textarea><label>"+translate("How did you feel overall?")+"</label><textarea name=\"feeling\">"+esc(r.feeling||'')+"</textarea><button class=\"button primary\">"+translate("Save reflection")+"</button></form>");$('#month-review-form').onsubmit=e=>{e.preventDefault();vault.set(key,Object.fromEntries(new FormData(e.target)));modal.close();render();toast(translate("Monthly reflection saved"))};break}
case 'attach':$('#attachment-input')?.click();break;
case 'remove-attachment':updateEntry({attachments:entry().attachments.filter((_,i)=>i!==Number(b.dataset.index))});render();break;
case 'record':{if(recording)return;const stream=await navigator.mediaDevices.getUserMedia({audio:true});const rec=new MediaRecorder(stream),chunks=[],target=date,owner=vault;recording=rec;rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());recording=null;if(vault===owner&&!owner.closed&&date===target&&route==='ritual')addAttachment(new File(chunks,translate("Voice note"),{type:rec.mimeType}));else if(vault===owner)toast(translate("Recording ended after leaving the writing page."));};rec.start();$('#stop-record').hidden=false;toast(translate("Recording… maximum 20 seconds."));setTimeout(()=>{if(rec.state==='recording')rec.stop()},20000);break}
case 'stop-record':if(recording?.state==='recording')recording.stop();break;
case 'sync':await vault.sync();toast(t(status));break;
case 'conflicts':showConflicts();break;
case 'recovered-drafts':showRecovered();break;
case 'restore-draft':await vault.restoreDraft(b.dataset.id);modal.close();render();toast(translate("Draft restored as a new edit."));break;
case 'resolve':vault.resolve(b.dataset.id,b.dataset.choice);showConflicts();render();break;
case 'reminder':{const time=($('#reminder-time')?.value||'21:00').replace(':','')+'00',day=dateKey().replaceAll('-',''),stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');download('still-daily-ritual.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Still//Daily Ritual//EN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@still','DTSTAMP:'+stamp,'DTSTART:'+day+'T'+time,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:A quiet moment with Still','BEGIN:VALARM','TRIGGER:-PT0M','ACTION:DISPLAY','DESCRIPTION:Take a moment for yourself','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'));break}
case 'export-encrypted':download('still-encrypted-backup.json','application/json',JSON.stringify(await vault.exportEncrypted()));break;
case 'import-backup':$('#backup-input')?.click();break;
case 'export-json':download('still-journal.json','application/json',JSON.stringify({version:1,records:vault.records},null,2));break;
case 'export-md':download('still-journal.md','text/markdown',exportMarkdown());break;
case 'print':showModal(translate("Printable journal"),allEntries().reverse().map(e=>`<article><h2>${esc(e.date)}</h2><p style="white-space:pre-wrap">${esc([e.reflection,e.text,e.memory,e.grateful,e.intention].filter(Boolean).join('\n\n'))}</p></article><hr>`).join('')+`<div class="row">${button(translate("Print / save PDF"),'print-now','primary')}</div>`);break;
case 'print-now':window.print();break;
case 'lock':if(recording?.state==='recording')recording.stop();await vault.lock();vault=null;aiResult='';aiRunning=false;auth();break;
case 'logout':if(recording?.state==='recording')recording.stop();await vault.close();vault=null;aiResult='';aiRunning=false;auth();break;
}}catch(e){toast(translate(e.message)||translate("Something went wrong"))}if(a==='open-date'&&modal.open)modal.close()});
document.addEventListener('input',ev=>{const x=ev.target;if(!vault?.user)return;if(x.dataset.field){updateEntry({[x.dataset.field]:x.value});if(x.dataset.field==='text'&&$('#word-count'))$('#word-count').textContent=quantity(wordCount(x.value),'{count} word','{count} words')}else if(x.dataset.note)updateEntry({notes:{...entry().notes,[x.dataset.note]:x.value}});else if(x.id==='search'){query=x.value;const arr=allEntries().filter(e=>[e.text,e.reflection,e.memory,e.grateful,e.intention,e.date,...Object.values(e.answers||{})].join(' ').toLowerCase().includes(query.toLowerCase()));if($('#entries'))$('#entries').innerHTML=entryList(arr)}else if(x.id==='display-name')setSettings({name:x.value})});
document.addEventListener('change',ev=>{const x=ev.target;if(!vault?.user)return;if(x.id==='theme'){setSettings({theme:x.value});render()}else if(x.id==='language'){setLanguage(x.value);setSettings({language:x.value});render();$('#language')?.focus()}else if(x.id==='plot-group'){plotGroup=x.value;render();$('#plot-group')?.focus()}else if(x.id==='plot-sort'){plotSort=x.value;render();$('#plot-sort')?.focus()}else if(x.id==='archive-mode'){archiveMode=x.value;render()}else if(x.id==='association'){association=x.value;render()}else if(x.dataset.trackerToggle){const ts=trackers().map(t=>t.id===x.dataset.trackerToggle?{...t,active:x.checked,archived:x.checked?false:t.archived}:t);setSettings({trackers:ts});render()}else if(x.id==='tracker-type'||x.id==='condition-parent'){captureTracker();trackerDialog()}else if(x.id==='attachment-input')addAttachment(x.files[0]);else if(x.id==='backup-input')restoreBackup(x.files[0]);else if(x.dataset.note)updateEntry({notes:{...entry().notes,[x.dataset.note]:x.value}})});
function readPlotCell(ev){
 const el=ev.target.closest?.('[data-plot-detail]'), output=el?.closest('.plot')?.querySelector('.plot-readout');
 if(output)output.textContent=el.dataset.plotDetail;
}
document.addEventListener('pointerover',readPlotCell);
document.addEventListener('focusin',readPlotCell);
document.addEventListener('keydown',carpetKeydown);
document.addEventListener('keydown',e=>{if(route!=='ritual'||modal.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,textarea,select,button'))return;if(/^[1-9]$/.test(e.key)){const b=document.querySelectorAll('.option')[Number(e.key)-1];if(b){e.preventDefault();b.click()}}});
window.addEventListener('online',()=>vault?.sync());window.addEventListener('offline',()=>{if(vault){vault.online=false;report('Saved on device · offline')}});setInterval(()=>vault?.sync(),30000);matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>vault?.user&&applyTheme());
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
vault=makeVault();try{if(await vault.resume()){applyTheme();render()}else auth()}catch{auth()}
