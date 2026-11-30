// سجل البحث في كل خانات البحث (type=search): عند الضغط على خانة فاضية تظهر آخر 5 عمليات بحث فيها.
// المنطق في core/domain/searchHistory.ts، وهنا الربط بالصفحة بس (زي الورشة).
import { historyClear, historyForget, historyList, historyRemember, type HistoryState } from '@/core/domain/searchHistory';
import { iconSvg } from '../Icon';

const KEY = 'hp_search_history';
const load = (): HistoryState => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown;
    return v && typeof v === 'object' ? (v as HistoryState) : {};
  } catch {
    return {};
  }
};
const save = (v: HistoryState) => {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* التخزين غير متاح */ }
};
const keyOf = (el: HTMLInputElement) =>
  `${(location.hash.split('/')[1] || 'home').split('?')[0]}:${el.id || el.name || el.getAttribute('aria-label') || 'search'}`;
const isSearch = (el: EventTarget | null): el is HTMLInputElement =>
  el instanceof HTMLInputElement && el.type === 'search' && !el.disabled && !el.readOnly;

function setValue(el: HTMLInputElement, v: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, v);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

let installed = false;
export function installSearchHistory(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  let box: HTMLDivElement | null = null;
  let cur: HTMLInputElement | null = null;
  const hide = () => {
    box?.remove();
    box = null;
    cur = null;
  };
  function show(el: HTMLInputElement) {
    hide();
    if (el.value) return;
    const k = keyOf(el);
    if (!historyList(load(), k).length) return;
    cur = el;
    const r = el.getBoundingClientRect();
    const node = document.createElement('div');
    node.className = 'search-history';
    node.setAttribute('data-nomic', '');
    node.style.cssText = `position:fixed;top:${r.bottom + 2}px;left:${r.left}px;width:${r.width}px;z-index:9500`;
    box = node;
    const draw = () => {
      const list = historyList(load(), k);
      if (!list.length) { hide(); return; }
      node.textContent = '';
      const head = document.createElement('div');
      head.className = 'sh-head';
      const t = document.createElement('span');
      t.append(iconSvg('clock', 14), ' آخر عمليات البحث');
      const clr = document.createElement('button');
      clr.type = 'button';
      clr.textContent = 'مسح الكل';
      clr.className = 'sh-clear';
      clr.onmousedown = (e) => { e.preventDefault(); save(historyClear(load(), k)); hide(); };
      head.append(t, clr);
      node.append(head);
      for (const q of list) {
        const row = document.createElement('div');
        row.className = 'sh-row';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sh-item';
        b.textContent = q;
        b.onmousedown = (e) => {
          e.preventDefault();
          const target = cur;
          hide();
          if (target) { setValue(target, q); target.focus(); }
        };
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'sh-x';
        x.append(iconSvg('x', 14));
        x.setAttribute('aria-label', 'حذف من السجل');
        x.onmousedown = (e) => { e.preventDefault(); save(historyForget(load(), k, q)); draw(); };
        row.append(b, x);
        node.append(row);
      }
    };
    document.body.append(node);
    draw();
  }
  const remember = (el: EventTarget | null) => { if (isSearch(el)) save(historyRemember(load(), keyOf(el), el.value)); };
  document.addEventListener('focusin', (e) => { if (isSearch(e.target)) show(e.target); });
  document.addEventListener('click', (e) => { if (isSearch(e.target) && !box) show(e.target); });
  document.addEventListener('input', (e) => { if (isSearch(e.target) && e.target.value) hide(); });
  document.addEventListener('focusout', (e) => { if (isSearch(e.target)) { remember(e.target); hide(); } });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') remember(e.target);
    if (e.key === 'Escape') hide();
  });
  window.addEventListener('hashchange', hide);
}

/** الضغط في أي مكان في خانة التاريخ يفتح المنتقي (مش الأيقونة بس). */
let dateInstalled = false;
export function installDatePicker(): void {
  if (dateInstalled || typeof document === 'undefined') return;
  dateInstalled = true;
  document.addEventListener('click', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || el.type !== 'date' || el.disabled || el.readOnly) return;
    try { el.showPicker?.(); } catch { /* المتصفح مش سامح */ }
  });
}
