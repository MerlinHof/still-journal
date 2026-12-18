/** Browser-local annual plots. Never renders free-form answers into the plot grid. */
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#8ca294';
const defaultLabels = t => ({
 all:t('All questions'), order:t('Journal order'), alphabetical:t('A to Z'), most:t('Most answered'), least:t('Least answered'),
 category:t('Question category'), sort:t('Sort charts'), expand:t('Expand'), none:t('No answer'), recorded:t('Recorded'),
 some:t('Multiple selections'), legacy:t('Earlier answers'), readout:t('Select a day'), writing:t('Writing'),
 reflection:t('Reflection'), text:t('Journal writing'), memory:t('One thing to remember'), intention:t('Intention for tomorrow'),
 grateful:t('Gratitude'), media:t('Photos and voice notes'), duration:t('min'),
 observationCount:(count,year,raw)=>t(raw===1?'{count} answer in {year}':'{count} answers in {year}',{count,year})
});
const plain = (text,params={})=>text.replace(/\{(\w+)\}/g,(token,key)=>params[key]??token);
const companions = [
 ['reflection','reflection','#8d9f9e'],['text','text','#7f987f'],['memory','memory','#b1957d'],
 ['intention','intention','#9d93ac'],['grateful','grateful','#b39b74'],['media','attachments','#9a9fae']
];
const exists = x => x!=null && (typeof x==='string'?Boolean(x.trim()):Array.isArray(x)?x.some(exists):typeof x!=='object');
const numericScale=['#d6dfcd','#b2c7af','#96b195','#6f947b','#456a57'];
const pad = n => String(n).padStart(2,'0');
export function makePlotData({entries,trackers,year,today,locale,labels={},t=plain,trackerName=t=>t.name,optionLabel=(t,label)=>label,groupLabel=g=>g}) {
 const L={...defaultLabels(t),...labels};
 const validRows=entries.filter(e=>!e.deleted && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.date<=today);
 const variants=[...trackers.map(t=>({...t,name:trackerName(t),displayOptions:Object.fromEntries((t.options||[]).map(o=>[o.label,optionLabel(t,o.label)]))})),...companions.map(([name,field,c])=>({id:'journal:'+field,field,name:L[name],group:'journal:writing',type:'text',color:c}))].filter(t=>!t.hidden);
 const data=new Map(variants.map(t=>[t.id,{tracker:t,years:new Map()}]));
 for(const e of validRows){
  const y=Number(e.date.slice(0,4));
  for (const t of variants) {
   const raw=t.field?e[t.field]:e.answers?.[t.id];
   let value;
   if(t.field==='attachments') {
    if(Array.isArray(raw)&&raw.length) value=true;
   } else if(t.type==='number'||t.type==='duration') {
    if(exists(raw)&&(typeof raw==='number'||typeof raw==='string')&&Number.isFinite(Number(raw))) value=Number(raw);
   } else if(t.type==='choice'||['multichoice','multiple','multi','multi-choice','multi-select'].includes(t.type)) {
    if(exists(raw)) value=Array.isArray(raw)?[...new Set(raw.filter(exists).map(String))]:String(raw);
   } else if(exists(raw)) value=true;
   if(value===undefined) continue;
   const byYear=data.get(t.id).years;
   if(!byYear.has(y)) byYear.set(y,new Map());
   byYear.get(y).set(e.date,value);
  }
 }
 const groups=[{id:'all',name:L.all},...[...new Set(variants.map(t=>t.group||''))].map(group=>({id:group,name:group==='journal:writing'?L.writing:groupLabel(group)}))];
 const collator=new Intl.Collator(locale,{sensitivity:'base',numeric:true});
 function list(group='all',sort='order',atYear=year) {
  const rows=variants.filter(t=>group==='all'||(t.group||'')===group);
  const n=t=>data.get(t.id).years.get(atYear)?.size||0;
  if(sort==='alphabetical') rows.sort((a,b)=>collator.compare(a.name,b.name));
  if(sort==='most') rows.sort((a,b)=>n(b)-n(a));
  if(sort==='least') rows.sort((a,b)=>n(a)-n(b));
  return rows;
 }
 return {data,groups,list,labels:L};
}
export function createCarpet(options) {
 const {year,today,locale}=options;
 const model=makePlotData(options), L=model.labels;
 const formatter=new Intl.DateTimeFormat(locale,{weekday:'short',year:'numeric',month:'short',day:'numeric'});
 const monthFormat=new Intl.DateTimeFormat(locale,{month:'short'});
 const nf=new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const months=Array.from({length:12},(_,i)=>monthFormat.format(new Date(2024,i,1,12)));
 // Most release builds show dozens of calendars. Share Intl date work across them.
 const yearCalendar=new Map();
 function calendarFor(y){
  if(!yearCalendar.has(y))yearCalendar.set(y,Array.from({length:12},(_,m)=>{
   const monthLen=new Date(y,m+1,0,12).getDate();
   return Array.from({length:monthLen},(_,i)=>{
    const d=i+1,key=`${y}-${pad(m+1)}-${pad(d)}`;
    return {key,label:formatter.format(new Date(y,m,d,12)),future:key>today};
   });
  }));
  return yearCalendar.get(y);
 }
 const comparators=['order','alphabetical','most','least'];
 const select=(id,label,rows,selected)=>`<label class="carpet-filter"><span>${esc(label)}</span><select id="${id}" aria-label="${esc(label)}">${rows.map(([key,text])=>`<option value="${esc(key)}" ${key===selected?'selected':''}>${esc(text)}</option>`).join('')}</select></label>`;
 function controls({group,sort}){
  return select('plot-group',L.category,model.groups.map(g=>[g.id,g.name]),group)+select('plot-sort',L.sort,comparators.map(k=>[k,L[k]]),sort);
 }
 const get=id=>model.data.get(id)?.tracker;
 function render(t,expanded=false,y=year,comparedYear=null) {
  const years=model.data.get(t.id)?.years||new Map(), rows=years.get(y)||new Map();
  const nq=t.type==='number'||t.type==='duration';
  const categories=t.type==='choice'||['multichoice','multiple','multi','multi-choice','multi-select'].includes(t.type);
  const opts=new Map((t.options||[]).map(o=>[o.label,color(o.color)]));
  const comparison=comparedYear==null?[]:[...(years.get(comparedYear)?.values()||[])];
  const values=nq?[...rows.values(),...comparison]:[];
  const min=values.length?Math.min(...values):0,max=values.length?Math.max(...values):0;
  const unit=t.type==='duration'?' '+L.duration:'';
  const formatted=v=>nf.format(v)+unit;
  const neutral=color(t.color);
  const marks={multi:false,legacy:false};
  const yearMonths=calendarFor(y);
  let cells='<span></span>'+Array.from({length:31},(_,i)=>`<span class="plot-day">${[1,5,10,15,20,25,31].includes(i+1)?i+1:''}</span>`).join('');
  for(let m=0;m<12;m++){
   cells+=`<span class="plot-month">${esc(months[m])}</span>`;
   const monthLen=yearMonths[m].length;
   for(let d=1;d<=31;d++){
    if(d>monthLen){cells+='<span class="cell invalid" aria-hidden="true"></span>';continue}
    const {key:k,label:day,future}=yearMonths[m][d-1],v=rows.get(k),filled=v!==undefined;
    let value=L.none, background='';
    if(filled&&nq){value=formatted(v);background=numericScale[min===max?2:Math.min(4,Math.floor((v-min)/(max-min)*4))]}
    else if(filled&&categories){
     const vs=Array.isArray(v)?v:[v];value=vs.map(x=>t.displayOptions?.[x]??x).join(', ');const colors=vs.map(x=>opts.get(x)||neutral);
     if(vs.some(x=>!opts.has(x)))marks.legacy=true;
     if(vs.length>1){
      marks.multi=true;
      const stripes=colors.length>4?colors.slice(0,4):colors;
      background=`linear-gradient(135deg,${stripes.map((c,i)=>`${c} ${i*100/stripes.length}% ${(i+1)*100/stripes.length}%`).join(',')})`;
     }else background=colors[0];
    }else if(filled){value=L.recorded;background=neutral}
    // Offscreen blank days remain pointer-operable. Roving navigation below avoids hundreds of Tab stops.
    cells+=`<button type="button" class="cell ${filled?'filled':''}" ${filled?` style="background:${background}"`:''} data-plot-detail="${esc(day+' · '+value)}" aria-label="${esc(t.name+' · '+day+' · '+value)}" data-action="open-date" data-date="${k}" ${future?'disabled':(m===0&&d===1?'tabindex="0"':'tabindex="-1"')}></button>`;
   }
  }
  const swatch=(text,background)=>`<span><i class="swatch" style="background:${background}"></i>${esc(text)}</span>`;
  let legend='';
  if(nq && values.length) legend=`<span class="carpet-key-ramp"><i class="carpet-ramp"></i>${esc(formatted(min))}${max>min?' – '+esc(formatted(max)):''}</span>`;
  else if(categories){
   legend=[...opts].map(([label,c])=>swatch(t.displayOptions?.[label]??label,c)).join('');
   if(marks.multi)legend+=swatch(L.some,'linear-gradient(135deg,#9cae91 50%,#b49eae 50%)');
   if(marks.legacy)legend+=swatch(L.legacy,neutral);
  } else if(!nq) legend=swatch(L.recorded,neutral);
  return `<section class="panel plot ${expanded?'plot-expanded':''}"><div class="section-title"><div><h3>${esc(t.name)}</h3><small>${esc(L.observationCount(nf.format(rows.size),y,rows.size))}</small></div>${expanded?'':`<button class="button ghost" type="button" data-action="expand-plot" data-id="${esc(t.id)}" aria-label="${esc(L.expand+' '+t.name)}">${esc(L.expand)}</button>`}</div><div class="plot-scroll"><div class="plot-grid" data-carpet-grid>${cells}</div></div><div class="plot-foot"><div class="legend">${legend}<span><i class="swatch empty-swatch"></i>${esc(L.none)}</span></div><output class="plot-readout">${esc(L.readout)}</output></div></section>`;
 }
 return {...model,get,render,controls};
}
export function carpetKeydown(event) {
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
 const cell=event.target.closest?.('[data-carpet-grid] .cell[data-date]');if(!cell)return;
 const [y,m,d]=cell.dataset.date.split('-').map(Number);
 let date;
 if(event.key==='ArrowLeft'||event.key==='ArrowRight')date=new Date(y,m-1,d+(event.key==='ArrowLeft'?-1:1),12);
 if(event.key==='ArrowUp'||event.key==='ArrowDown'){
  const month=m-1+(event.key==='ArrowUp'?-1:1);
  date=new Date(y,month,Math.min(d,new Date(y,month+1,0,12).getDate()),12);
 }
 if(event.key==='Home'||event.key==='End')date=new Date(y,m-1,event.key==='Home'?1:new Date(y,m,0,12).getDate(),12);
 if(!date||date.getFullYear()!==y)return;
 const key=`${y}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
 const target=cell.closest('[data-carpet-grid]').querySelector(`[data-date="${key}"]:enabled`);
 if(target){event.preventDefault();const grid=cell.closest('[data-carpet-grid]');grid.querySelector('[tabindex="0"]')?.setAttribute('tabindex','-1');target.tabIndex=0;target.focus();}
}
