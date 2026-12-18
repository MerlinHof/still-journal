// Stable tracker IDs allow a saved position to survive changes to the question list.
const addedLater = new Set(['music', 'conversation', 'argument', 'kind']);
export function questions(trackers, answers = {}) {
  const enabled = trackers.filter(t => t.active && !t.archived);
  const children = new Map();
  for (const item of enabled) {
    if (!item.condition) continue;
    const {
      tracker,
      values = []
    } = item.condition;
    const selected = answers[tracker];
    if (![selected].flat().some(value => values.includes(value))) continue;
    if (!children.has(tracker)) children.set(tracker, []);
    children.get(tracker).push(item);
  }
  const visit = item => [item, ...(children.get(item.id) || []).flatMap(visit)];
  return enabled.filter(item => !item.condition).flatMap(visit);
}
export function position(index, list) {
  const cursor = index < list.length ? index : index + 1;
  return {
    cursor,
    ritualPosition: list[index]?.id ?? (index === list.length ? '$write' : '$close')
  };
}
export function resumeIndex(entry, list) {
  const {
    ritualPosition: id,
    cursor = 0
  } = entry;
  if (id === '$write') return list.length;
  if (id === '$close') return list.length + 1;
  const index = list.findIndex(t => t.id === id);
  if (index >= 0) return index;
  if (id) return Math.min(cursor, list.length);
  const legacy = list.filter(t => !addedLater.has(t.id));
  if (cursor >= legacy.length) return list.length + Number(cursor > legacy.length + 1);
  return Math.max(0, list.findIndex(t => t.id === legacy[cursor]?.id));
}
