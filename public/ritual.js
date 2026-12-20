// Stable tracker IDs allow a saved position to survive changes to the question list.
export function questions(trackers, answers = {}) {
  const enabled = trackers.filter(t => t.active);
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
  return Math.min(cursor, list.length);
}
