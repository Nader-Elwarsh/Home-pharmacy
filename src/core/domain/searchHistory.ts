import { searchKey } from './searchKey';

// سجل آخر عمليات البحث (آخر 5 لكل خانة بحث). دوال نقية: الحالة كائن { مفتاح_الخانة: [نصوص] }.
export const HISTORY_MAX = 5;
export type HistoryState = Record<string, string[]>;

const arr = (x: unknown): string[] => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);

export function historyList(all: HistoryState | null | undefined, key: string): string[] {
  return arr(all?.[key]).slice(0, HISTORY_MAX);
}

/** يضيف بحثًا في المقدمة. أقل من حرفين أو أكثر من 80 يُتجاهل، والتكرار يُدمج، وإكمال الكتابة يستبدل السابق. */
export function historyRemember(all: HistoryState | null | undefined, key: string, q: string): HistoryState {
  const text = String(q ?? '').trim();
  const base = all ?? {};
  if (text.length < 2 || text.length > 80) return base;
  const nq = searchKey(text);
  const kept = arr(base[key]).filter((x, i) => {
    const nx = searchKey(x);
    return nx !== nq && !(nq.startsWith(nx) && i === 0);
  });
  return { ...base, [key]: [text, ...kept].slice(0, HISTORY_MAX) };
}

export function historyForget(all: HistoryState | null | undefined, key: string, q: string): HistoryState {
  const next = { ...(all ?? {}) };
  const rest = arr(next[key]).filter((x) => x !== q);
  if (rest.length) next[key] = rest;
  else delete next[key];
  return next;
}

export function historyClear(all: HistoryState | null | undefined, key: string): HistoryState {
  const next = { ...(all ?? {}) };
  delete next[key];
  return next;
}
