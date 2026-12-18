import {t,t as tr,t as translate,locale,quantity} from './i18n.js';
/** Descriptive charts; inputs are decrypted in memory and never leave the browser. */
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color = c => /^#[0-9a-f]{6}$/i.test(c ?? '') ? c : '#748970';
const pct = n => new Intl.NumberFormat(locale(), {style:'percent', maximumFractionDigits:0}).format(n);
const dateLabel = iso => new Date(iso + 'T12:00:00').toLocaleDateString(locale(), {weekday:'short',month:'short',day:'numeric'});

function monthOffset(month, offset) {
  const d = new Date(month + '-01T12:00:00');
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}
function monthDays(month) {
  const [y,m] = month.split('-').map(Number);
  return new Date(y,m,0,12).getDate();
}
const dayOf = (month, day) => `${month}-${String(day).padStart(2,'0')}`;
function monthLabel(month, width = 'long') {
  return new Date(month + '-01T12:00:00').toLocaleDateString(locale(), {month:width});
}
function isObserved(record) {
  return record && (record.completed || Object.values(record.answers || {}).some(v => v !== null && v !== undefined && v !== '') || [record.text,record.reflection,record.memory].some(v => String(v ?? '').trim()));
}
function hasWriting(record) {
  return [record?.text,record?.reflection,record?.memory].some(v => String(v ?? '').trim());
}
function sameDayOrBefore(date, today) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= today;
}
function currentDay() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}
export function chartData({entries, trackers, month, today=currentDay()}) {
  const byDay = new Map(entries.filter(e => !e.deleted && sameDayOrBefore(e.date,today)).map(e => [e.date,e]));
  const mood = trackers.find(t => t.id === 'mood');
  const moodOptions = Array.isArray(mood?.options) ? mood.options : [];
  const previous = monthOffset(month,-1);
  const moodIndex = new Map(moodOptions.map((o,i) => [o.label,i]));
  function monthly(key) {
    return Array.from({length:monthDays(key)}, (_,i) => {
      const date=dayOf(key,i+1), record=byDay.get(date), value=record?.answers?.mood, mood=moodIndex.get(value);
      return {date,record,observed:!!isObserved(record),writing:hasWriting(record),value,mood,future:date>today};
    });
  }
  const days = monthly(month), prior = monthly(previous);
  const weekday = Array.from({length:7},(_,i) => ({day:i+1,recorded:0,available:0}));
  for (const day of days) {
    if (day.future) continue;
    const slot=(new Date(day.date+'T12:00:00').getDay()+6)%7;
    weekday[slot].available++;
    weekday[slot].recorded += Number(day.observed);
  }
  const moods = rows => {
    const counts=new Map();
    for(const row of rows) if(row.value !== null && row.value !== undefined && row.value !== '') counts.set(String(row.value),(counts.get(String(row.value))||0)+1);
    return counts;
  };
  return {
    days,prior,weekday,previous,month,moodOptions,currentCounts:moods(days),previousCounts:moods(prior),
    months:Array.from({length:6},(_,i) => {
      const key=monthOffset(month,i-5), rows=monthly(key);
      return {key,noted:rows.filter(r=>r.observed).length,written:rows.filter(r=>r.writing).length};
    })
  };
}
const figure = (title,eyebrow,detail,body,extra='') => `<section class="panel still-chart ${extra}">
 <header class="still-chart-header"><div><p class="eyebrow">${eyebrow}</p><h3>${title}</h3></div></header>
 ${body}<p class="still-chart-foot">${detail}</p>
</section>`;
function moodChart(data, labelOf) {
  const {days,moodOptions} = data;
  const seen = days.filter(d=>d.value!==undefined && d.value!==null && d.value!=='');
  if (!seen.length) return figure(translate("The shape of the month"),translate("Day by day"),translate("Blank days have no mood recorded."), "<p class=\"still-chart-empty\">"+translate("As you note how you feel, each day will find its place here.")+"</p>",'still-chart-wide');
  const known=seen.filter(d=>d.mood!==undefined);
  const max = Math.max(1,moodOptions.length-1);
  const top = m => 82 - 65*m/max;
  const x = i => (i+.5)*100/days.length;
  const bands = moodOptions.map((item,m) => `<i style="top:${top(m)}%"></i>`).join('');
  const points = days.map((d,i) => {
    if (d.mood===undefined) return '';
    const left=x(i), y=top(d.mood);
    const label=`${dateLabel(d.date)}: ${labelOf(d.value)}`;
    return `<button type="button" class="still-mood-dot ${i<4?"still-tip-start":i>=days.length-4?"still-tip-end":""}" style="--x:${left}%;--y:${y}%;--dot:${color(moodOptions[d.mood]?.color)}" data-action="open-date" data-date="${d.date}" aria-label="${esc(label)}"><span class="still-point-tip" aria-hidden="true">${esc(label)}</span></button>`;
  }).join('');
  const paths=days.map((d,i) => d.mood===undefined?'':`${i&&days[i-1].mood!==undefined?'L':'M'} ${(i+.5)*1000/days.length} ${top(d.mood)}`).join(' ');
  return figure(translate("The shape of the month"),translate("Day by day"),quantity(seen.length,'{count} mood entry','{count} mood entries')+' '+t('· Unanswered days break the line'), `
   ${known.length?`<div class="still-mood-wrap"><div class="still-mood-labels" aria-hidden="true">${moodOptions.map((m,i)=>`<span style="top:${top(i)}%">${esc(labelOf(m.label))}</span>`).join('')}</div>
    <div class="still-mood-board">${bands}<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="${paths}" vector-effect="non-scaling-stroke" /></svg>${points}
      <div class="still-mood-axis" aria-hidden="true">${[1,10,20,days.length].map(n=>`<span style="left:${x(n-1)}%">${n}</span>`).join('')}</div>
    </div></div>`:"<p class=\"still-chart-empty\">"+translate("These entries use former mood labels. They’re preserved in the monthly comparison below.")+"</p>"}
   `,'still-chart-wide');
}
function rhythmChart({weekday}) {
  const labels = new Intl.DateTimeFormat(locale(),{weekday:'short',timeZone:'UTC'});
  const largest = Math.max(1,...weekday.map(d => d.available));
  return figure(translate("A weekly rhythm"),translate("Days remembered"),translate("A day counts when you write or record an observation. Heights show counts, not a goal."),`
  <div class="still-rhythm" role="list">
    ${weekday.map(({day,recorded,available}) => {
      const label=labels.format(new Date(Date.UTC(2024,0,day)));
      return `<div role="listitem" class="still-rhythm-day" aria-label="${esc(t('{label}: {count} of {total} elapsed days logged',{label,count:recorded,total:available}))}">
        <b>${available?recorded:'–'}</b><div class="still-rhythm-slot" aria-hidden="true"><i style="--possible:${available/largest*100}%;--ratio:${available?recorded/available*100:0}%"></i></div><span>${esc(label)}</span>
      </div>`;
    }).join('')}
  </div>`);
}
function archiveChart({months}) {
  const max = Math.max(1,...months.map(m=>m.noted));
  return figure(translate("Six months of pages"),translate("Your archive"),translate("Written pages are part of your recorded days; a quiet month is not a missed target."),`
  <div class="still-archive" role="list">
    ${months.map(m => `<div class="still-archive-row" role="listitem" aria-label="${esc(t('{month}: {count} days recorded, {written} with writing',{month:monthLabel(m.key),count:m.noted,written:m.written}))}">
       <span>${esc(monthLabel(m.key,'short'))}</span><div class="still-archive-track" aria-hidden="true"><i style="--size:${m.noted/max*100}%;--written:${m.noted?m.written/m.noted*100:0}%"><b></b></i></div><strong>${m.noted}</strong>
    </div>`).join('')}
  </div>
  <div class="still-key"><span><i></i>${translate("With writing")}</span><span><i></i>${translate("Recorded without writing")}</span></div>`);
}
function comparisonChart({currentCounts,previousCounts,month,previous,moodOptions}, labelOf) {
  const total = a => [...a.values()].reduce((s,n)=>s+n,0);
  const currentTotal=total(currentCounts), priorTotal=total(previousCounts);
  const rows=[...new Set([...moodOptions.map(m=>m.label),...currentCounts.keys(),...previousCounts.keys()])].filter(label=>currentCounts.has(label)||previousCounts.has(label));
  return figure(translate("Month beside month"),translate("Mood distribution"),translate("Shares are calculated from answered days only. A single answer can make a large difference."), !rows.length ? "<p class=\"still-chart-empty\">"+translate("Record a mood to start seeing how answers vary from month to month.")+"</p>" : `
  <div class="still-compare-head"><span>${translate("Mood")}</span><span>${esc(monthLabel(month))} <small>· ${currentTotal}</small></span><span>${esc(monthLabel(previous))} <small>· ${priorTotal}</small></span></div>
  ${rows.map(label=>{
    const v=currentCounts.get(label)||0, p=previousCounts.get(label)||0;
    const swatch=color(moodOptions.find(m=>m.label===label)?.color);
    return `<div class="still-compare-row">
      <span><i style="--dot:${swatch}"></i>${esc(labelOf(label))}</span>
      ${[[v,currentTotal],[p,priorTotal]].map(([n,t])=>`<div class="still-compare-cell"><div aria-hidden="true"><i style="--size:${t?n/t*100:0}%;--dot:${swatch}"></i></div><strong aria-label="${t?tr('{count} of {total} answers',{count:n,total:t}):translate("No answers")}">${t?pct(n/t):'–'}</strong></div>`).join('')}
    </div>`;
  }).join('')}`,'still-chart-wide');
}

function numericChart(days, trackers, trackerName) {
  const values = tracker => days.flatMap(day => {
    const raw = day.record?.answers?.[tracker.id];
    const v = Number(raw);
    return (typeof raw === 'number' || typeof raw === 'string' && raw.trim()) && Number.isFinite(v) ? [v] : [];
  });
  const unitsOf = t => t.type === 'duration' ? ' min' : t.id === 'sleep-hours' ? ' h' : '';
  const meters = trackers.filter(t=>t.type==='duration' || t.type==='number')
    .map(t=>({t, values:values(t)})).filter(item=>item.values.length).slice(0,20);
  if (!meters.length) return '';
  const format = new Intl.NumberFormat(locale(),{maximumFractionDigits:1});
  return figure(translate("Measured in your own terms"),translate("Numeric observations"),translate("Only days with a value count. The dot shows the average, not a goal."),`
    <div class="still-numeric">
      ${meters.map(({t,values:v})=>{
        const u=unitsOf(t), lo=Math.min(...v), hi=Math.max(...v), mean=v.reduce((sum,n)=>sum+n/v.length,0);
        const point=hi!==lo ? (mean-lo)/(hi-lo)*100 : 50, paint=n=>format.format(n)+u;
        return `<div class="still-numeric-row">
         <div><h4>${esc(trackerName(t))}</h4><small>${quantity(v.length,'{count} answer','{count} answers')}</small></div>
         <div class="still-numeric-range" aria-label="${esc(tr('Minimum {low}, maximum {high}',{low:paint(lo),high:paint(hi)}))}">
          <div class="still-numeric-scale" aria-hidden="true"><i style="--at:${point}%"></i></div>
          <div class="still-numeric-labels" aria-hidden="true"><span>${esc(paint(lo))}</span><span>${esc(paint(hi))}</span></div>
         </div><div class="still-numeric-average"><strong>${esc(paint(mean))}</strong><small>${translate("Average")}</small></div>
        </div>`;
      }).join('')}
    </div>`,'still-chart-wide');
}
export function renderInsightCharts(options) {
  const data = chartData(options);
  const mood=options.trackers.find(t=>t.id==='mood'), labelOf=x=>options.optionLabel&&mood?options.optionLabel(mood,x):x, trackerName=options.trackerName||(t=>t.name);
  return `<section class="still-charts" aria-label="${esc(translate("Visual reflections"))}">${moodChart(data,labelOf)}${rhythmChart(data)}${archiveChart(data)}${comparisonChart(data,labelOf)}${numericChart(data.days,options.trackers,trackerName)}</section>`;
}
