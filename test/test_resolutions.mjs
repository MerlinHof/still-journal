import test from 'node:test';
import assert from 'node:assert/strict';
import { resolutionCue, resolutionArchive, resolutionNote, resolutionPoints, resolutionGoals } from '../public/resolutions.js';
import { defaults } from '../public/trackers.js';
import { plotOptions } from '../public/carpet-palette.js';
const records = {
  'resolution:2026': {data:{text:'Take walks\n\n Leave space for music '}},
  'resolution:2027': {data:{text:'<script>Stay curious</script>'}}
};
const clock = (month, day, y=2026) => new Date(y, month - 1, day, 12);
const get = id => records[id]?.data;
test('December invites writing for next year; any other month fills a missing current year', () => {
  const absent = () => undefined;
  assert.deepEqual(resolutionCue(absent, clock(12, 4)), {kind:'invitation',year:2027});
  assert.deepEqual(resolutionCue(absent, clock(6, 9)), {kind:'invitation',year:2026});
  assert.equal(resolutionCue(absent, clock(6, 9), '2026-06-30'), null);
});
test('reminders rotate through current-year notes on two days each week, never preview next year', () => {
  const first = resolutionCue(get, clock(11, 2)), second = resolutionCue(get, clock(11, 5));
  assert.equal(first.kind, 'reminder');
  assert.equal(first.year, 2026);
  assert.notEqual(first.text, second.text);
  assert.equal(resolutionCue(get, clock(11, 3)), null);
  assert.equal(resolutionCue(get, clock(1, 4, 2027)).text, records['resolution:2027'].data.text);
});
test('archive preserves prior years, ignores cleared notes and escapes user text', () => {
  const archive = resolutionArchive({...records,'resolution:2025':{data:{text:''}}}, clock(12, 5));
  assert.match(archive,/Resolutions for 2026/);
  assert.doesNotMatch(archive,/Resolutions for 2025|<script>/);
  assert.match(archive,/&lt;script&gt;/);
  assert.doesNotMatch(resolutionNote(resolutionCue(get,clock(1,4,2027))), /<script>/);
  assert.deepEqual(resolutionPoints('  write  \r\n\r\n read'), ['write','read']);
});
test('categorical defaults are recolored only for plots, preserving ordered and edited palettes', () => {
  const reason = defaults.find(t => t.id === 'cry-reason');
  const mood = defaults.find(t => t.id === 'mood');
  const home = defaults.find(t => t.id === 'home');
  assert.notDeepEqual(plotOptions(reason), reason.options);
  assert.deepEqual(plotOptions(reason).map(o => o.label), reason.options.map(o => o.label));
  assert.notDeepEqual(plotOptions(home),home.options);
  assert.equal(plotOptions(mood), mood.options);
  const custom = structuredClone(reason);
  custom.options[0].color = '#000000';
  assert.equal(plotOptions(custom), custom.options);
});

test('legacy notes open as individual goals; goals are searchable and escaped, old notes stay in the record', () => {
  assert.deepEqual(resolutionGoals(records['resolution:2026'].data), [
    {title:'Take walks',note:''},{title:'Leave space for music',note:''}
  ]);
  const structured = {'resolution:2026':{data:{goals:[{title:'<Morning> walk',note:'retained private note'}]}}};
  assert.match(resolutionArchive(structured,clock(4,1),{query:'morning'}), /&lt;Morning&gt; walk/);
  assert.equal(resolutionGoals(structured['resolution:2026'].data)[0].note, 'retained private note');
  assert.doesNotMatch(resolutionArchive(structured,clock(4,1)), /retained private note/);
  assert.match(resolutionArchive(structured,clock(4,1),{query:'sunset'}), /No matching resolutions/);
});

test('December banner remains after adding goals, and dismissal expires by local date', () => {
  const cue = {kind:'invitation',year:2027};
  assert.deepEqual(resolutionCue(get, clock(12, 10), '2026-12-30'), cue);
  assert.equal(resolutionCue(get, clock(12, 10), '', '2026-12-10'), null);
  assert.deepEqual(resolutionCue(get, clock(12, 11), '', '2026-12-10'), cue);
});
