import { esc, attr, safeColor, dateLabel, button, icon, wordCount, attachments } from "./components.js";
import { t as translate, quantity } from "./i18n.js";
import { trackerQuestion, trackerGroup, trackerOption } from "./tracker-language.js";
export function ritualView({
  active,
  entry,
  step,
  focus,
  date
}) {
  const a = active(),
    e = entry(),
    total = a.length + 2,
    t = a[step];
  let content = '';
  if (t) {
    const current = e.answers[t.id],
      multi = t.type === 'multi',
      choices = multi || t.type === 'choice';
    content = `<div class="question"><div class="eyebrow">${esc(trackerGroup(t.group))}</div><h2 tabindex="-1">${esc(trackerQuestion(t))}</h2></div>${choices ? `<div class="options ${multi ? 'multi-options' : ''}">${t.options.map(o => {
      const selected = multi ? Array.isArray(current) && current.includes(o.label) : current === o.label;
      return `<button class="option ${selected ? 'selected' : ''}" data-action="answer" data-value="${attr(o.label)}" aria-pressed="${selected}"><span class="dot" style="background:${safeColor(o.color)}"></span>${esc(trackerOption(t, o.label))}<span class="option-mark" aria-hidden="true">${selected ? icon('check') : multi ? '' : t.options.indexOf(o) < 9 ? t.options.indexOf(o) + 1 : ''}</span></button>`;
    }).join('')}</div>` : `<label for="numeric-answer">${t.type === 'duration' ? translate("Minutes") : translate("Your value")}</label><input id="numeric-answer" type="number" step="any" min="0" value="${attr(current ?? '')}"><div class="row" style="margin-top:12px">${button(translate("Save and continue"), 'numeric-answer', 'primary')}</div>`}
 ${multi ? "<p class=\"muted small keyboard-hint\">" + translate("Choose any that fit, then continue.") + "</p>" : choices ? "<p class=\"muted small keyboard-hint\">" + translate("Use number keys to answer.") + "</p>" : ''}<details ${e.notes?.[t.id] ? 'open' : ''}><summary class="muted small" style="margin-top:14px;cursor:pointer">${translate("Add a private note")}</summary><textarea data-note="${attr(t.id)}" placeholder="${esc(translate("Anything you want to remember…"))}">${esc(e.notes?.[t.id] || '')}</textarea></details>`;
  } else if (step === a.length) {
    content = `<div class="question"><div class="eyebrow">${translate("Free writing")}</div><h2 tabindex="-1">${translate("Whatever is on your mind.")}</h2></div><textarea class="writing" data-field="text" aria-label="${esc(translate("Journal writing"))}" placeholder="${esc(translate("Begin anywhere…"))}">${esc(e.text)}</textarea><div class="row spread"><small id="word-count">${quantity(wordCount(e.text), '{count} word', '{count} words')}</small>${button(focus ? translate("Exit focus") : translate("Focus mode"), 'focus', 'ghost')}</div><div class="line"></div><div class="row">${button(translate("Attach photo or audio"), 'attach')}${button(translate("Record voice note"), 'record')}${button(translate("Stop recording"), 'stop-record', 'ghost', 'hidden id="stop-record"')}<input type="file" id="attachment-input" accept="image/*,audio/*" hidden></div>${attachments(e)}`;
  } else {
    content = `<div class="question"><div class="eyebrow">${translate("Closing the day")}</div><h2 tabindex="-1">${translate("What will you carry with you?")}</h2></div><div class="stack"><div><label for="memory">${translate("One thing to remember")}</label><textarea id="memory" data-field="memory" placeholder="${esc(translate("A small moment, a feeling, a thought…"))}">${esc(e.memory)}</textarea></div><div><label for="grateful">${translate("A thing you feel grateful for")}</label><textarea id="grateful" data-field="grateful" placeholder="${esc(translate("Something, however small…"))}">${esc(e.grateful)}</textarea></div><div><label for="intention">${translate("An intention for tomorrow (optional)")}</label><textarea id="intention" data-field="intention" placeholder="${esc(translate("Something gentle to keep in mind…"))}">${esc(e.intention)}</textarea></div></div>`;
  }
  return `<div class="ritual"><div class="step-header">${button(translate("‹ Back to today"), 'leave-ritual', 'ghost')}<small>${esc(dateLabel(date))}</small></div><section class="ritual-body"><div class="step-header"><span class="eyebrow">${translate("Daily ritual")}</span><small>${translate('{current} of {total}', {
    current: step + 1,
    total
  })}</small></div><div class="progress" role="progressbar" aria-label="${esc(translate('Daily ritual'))}" aria-valuenow="${step + 1}" aria-valuemin="1" aria-valuemax="${total}"><div style="width:${(step + 1) / total * 100}%"></div></div><div class="ritual-stages">${[[translate("Check-in"), 0], [translate("Write"), a.length], [translate("Close"), a.length + 1]].filter((_, i) => i || a.length).map(([label, i], ix) => {
    const selected = ix === 0 && a.length ? step < a.length : step === i;
    return button(label, 'jump-stage', selected ? 'active' : 'ghost', 'data-step="' + i + '"' + (selected ? ' aria-current="step"' : ''));
  }).join('')}</div>${content}<div class="ritual-bottom">${button(translate("‹ Previous"), 'previous', 'ghost', step === 0 ? 'disabled' : '')}<div class="row">${step === total - 1
    ? button(translate("Close the day"), 'finish', 'primary')
    : !t || t.type === 'multi' || (t.type === 'choice' && e.answers[t.id] != null)
      ? button(translate("Continue"), 'next', 'primary')
      : button(translate("Skip"), 'next', 'ghost')}</div></div></section></div>`;
}
