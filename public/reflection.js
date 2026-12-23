import { bucketMilestones } from './bucket-list.js';
import { esc, attr, safeColor, button, header, wordCount, entryList } from "./components.js";
import { renderInsightCharts } from "./insight-charts.js";
import { recurringWords, distribution, observedMood } from "./insights.js";
import { t, t as translate, locale, quantity } from "./i18n.js";
import { dateKey, dateObj } from "./trackers.js";
import { trackerName, trackerOption } from "./tracker-language.js";
export function insightsView({
  allEntries,
  trackers,
  insightMonth,
  association,
  vault,
  aiRunning,
  aiResult
}) {
  const arr = allEntries(),
    done = arr.filter(e => e.completed),
    m = arr.filter(e => e.date.startsWith(insightMonth)),
    past = arr.filter(e => e.date.slice(5) === dateKey().slice(5) && e.date !== dateKey()),
    mood = trackers().find(t => t.id === 'mood'),
    summary = trackers().filter(t => ['mood', 'home', 'cry', 'energy', 'food', 'freedom', 'sleep', 'nature'].includes(t.id)).map(t => {
      const d = distribution(m, t);
      return `<section class="panel distribution"><div class="section-title"><h3>${esc(trackerName(t))}</h3><span class="muted small">${quantity(d.total, '{count} answer', '{count} answers')}</span></div>${d.options.map(o => `<div class="distribution-row"><span>${esc(trackerOption(t, o.label))}</span><div class="bar-track"><i style="width:${d.total ? o.count / d.total * 100 : 0}%;background:${safeColor(o.color)}"></i></div><strong>${o.count}</strong></div>`).join('')}</section>`;
    }).join('');
  const associationOptions = ['home', 'sleep', 'nature', 'activity', 'stress', 'connection', 'freedom'].map(id => trackers().find(t => t.id === id)).filter(Boolean);
  const comparison = observedMood(m, associationOptions.find(t => t.id === association) || associationOptions[0], mood);
  const review = vault.get('month:' + insightMonth) || {},
    words = recurringWords(m),
    monthDate = dateObj(insightMonth + '-01'),
    monthLabel = monthDate.toLocaleDateString(locale(), {
      month: 'long',
      year: 'numeric'
    });
  return header(translate("Reflections"), '', `<div class="row period-control">${button('‹', 'insight-prev')}<strong>${esc(monthLabel)}</strong>${button('›', 'insight-next', '', insightMonth >= dateKey().slice(0, 7) ? 'disabled' : '')}</div>`) + `<div class="insight-metrics"><section class="panel"><div class="eyebrow">${translate("This month")}</div><div class="metric">${m.filter(e => e.completed).length}</div><p>${translate("Completed journal days")}</p></section><section class="panel"><div class="eyebrow">${translate("Words this month")}</div><div class="metric">${m.reduce((n, e) => n + wordCount(e.text) + wordCount(e.reflection), 0).toLocaleString(locale())}</div><p>${translate("Written at your own pace")}</p></section><section class="panel"><div class="eyebrow">${translate("Your archive")}</div><div class="metric">${done.length}</div><p>${translate("Days remembered")}</p></section></div>
 <section class="panel reflection-panel"><div class="section-title"><div><h2>${translate("Monthly reflection")}</h2><p class="muted">${esc(monthLabel)}</p></div>${button(review.changed || review.mattered ? translate("Revisit reflection") : translate("Reflect on the month"), 'month-review', 'primary')}</div>${review.mattered ? '<p class="journal-excerpt">' + esc(review.mattered) + '</p>' : "<p class=\"muted\">" + translate("What changed, what mattered, and how did you feel this month?") + "</p>"}</section>
 ${bucketMilestones(vault.records, insightMonth)}
 ${renderInsightCharts({
    entries: arr,
    trackers: trackers(),
    month: insightMonth,
    locale: locale(),
    translate: t,
    trackerName,
    optionLabel: trackerOption
  })}
 <div class="section-title insight-heading"><h2>${translate("Daily observations")}</h2></div><div class="cards">${summary}</div>
 <section class="panel reflection-panel"><div class="section-title"><div><h2>${translate("Mood and everyday life")}</h2><p class="muted small">${translate("Observed co-occurrences, not evidence of cause.")}</p></div><select id="association" aria-label="${esc(translate("Compare mood to"))}">${associationOptions.map(t => `<option value="${attr(t.id)}" ${association === t.id ? 'selected' : ''}>${esc(trackerName(t))}</option>`).join('')}</select></div>
 ${comparison.length ? comparison.map(r => `<div class="association-row"><div class="row spread"><strong>${esc(trackerOption(associationOptions.find(t => t.id === association) || associationOptions[0], r.label))}</strong><small>${quantity(r.count, '{count} paired day', '{count} paired days')}</small></div><div class="stacked-bar">${r.distribution.filter(x => x.count).map(x => `<i title="${attr(trackerOption(mood, x.label) + ': ' + x.count)}" style="width:${x.count / r.count * 100}%;background:${safeColor(x.color)}"></i>`).join('')}</div><div class="legend">${r.distribution.filter(x => x.count).map(x => `<span><i class="swatch" style="background:${safeColor(x.color)}"></i>${esc(trackerOption(mood, x.label))}: ${x.count}</span>`).join('')}</div></div>`).join('') : "<p class=\"muted\">" + translate("Record both observations on the same day to explore patterns.") + "</p>"}
 </section><div class="cards reflection-panel"><section class="panel"><h2>${translate("Recurring words")}</h2><p class="muted small">${translate("Words appearing in at least two different journal days, calculated here on your device.")}</p><div class="themes">${words.length ? words.map(w => `<span class="theme-word">${esc(w.word)} <small>${quantity(w.days, '{count} day', '{count} days')}</small></span>`).join('') : "<p class=\"muted\">" + translate("More writing will reveal recurring words.") + "</p>"}</div></section>
 <section class="panel"><h2>${translate("Private AI reflection")}</h2><p class="muted small">${translate("Optional: asks a supported browser's on-device model to find themes from this month. No journal text is sent to Still's server or an external AI service.")}</p><p id="ai-result" class="journal-excerpt" aria-live="polite">${esc(aiResult)}</p>${button(aiRunning ? translate("Reflecting…") : translate("Reflect privately"), 'local-ai', '', aiRunning ? 'disabled' : '')}</section></div>
 <section class="panel reflection-panel"><h2>${translate("On this day")}</h2><div class="entry-list" style="margin-top:12px">${entryList(past)}</div></section>`;
}
