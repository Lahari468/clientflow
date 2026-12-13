import Task from '../models/Task.js';

const KEY = { Pending: 'pending', 'In Progress': 'inProgress', Completed: 'completed' };

export const emptyStats = () => ({ total: 0, pending: 0, inProgress: 0, completed: 0, completion: 0 });

function finalize(s) {
  s.completion = s.total ? Math.round((s.completed / s.total) * 100) : 0;
  return s;
}

// Stats from an in-memory list of tasks
export function statsFromTasks(tasks) {
  const s = emptyStats();
  for (const t of tasks) {
    s.total += 1;
    s[KEY[t.status]] += 1;
  }
  return finalize(s);
}

// Stats for many projects in ONE aggregation. Returns Map<projectIdString, stats>
export async function statsForProjects(projectIds) {
  const rows = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    { $group: { _id: { p: '$project', s: '$status' }, n: { $sum: 1 } } },
  ]);
  const map = new Map();
  for (const r of rows) {
    const k = String(r._id.p);
    const s = map.get(k) || emptyStats();
    s.total += r.n;
    s[KEY[r._id.s]] += r.n;
    map.set(k, s);
  }
  for (const s of map.values()) finalize(s);
  return map;
}
