// ميكروفون جوه أي خانة نص/بحث/وصف في التطبيق كله (نسخة من micPass.js في «الورشة الفنية»):
// لما تدوس على الخانة يظهر رمز الميكروفون جوه طرفها. خانة البحث: الكلام بيحل محل المكتوب. خانة النص/الوصف: بيتضاف بعده.
// خانة مش عايزاه: data-nomic عليها أو على أي أب. مابيلمسش شجرة Preact: زرار واحد على body ومكانه بيتحسب كل فريم.
import { iconSvg } from '../Icon';
import { listen, speechOk, toastMsg } from './voiceCore';

const TYPES = new Set(['text', 'search', '']);

export function micEligible(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (!el || !(el as HTMLElement).tagName) return false;
  const tag = el.tagName.toLowerCase();
  if (tag !== 'textarea' && !(tag === 'input' && TYPES.has(String(el.getAttribute('type') ?? '').toLowerCase()))) return false;
  const f = el as HTMLInputElement;
  if (f.disabled || f.readOnly) return false;
  if (el.getAttribute('dir') === 'ltr') return false;
  const im = String(el.getAttribute('inputmode') ?? '').toLowerCase();
  if (['numeric', 'decimal', 'tel', 'email', 'url'].includes(im)) return false;
  if (el.closest('[data-nomic]')) return false;
  return true;
}

/** خانة بحث: type=search أو خانة اختيار بالبحث (.ls-input). */
export function isSearchInput(el: Element | null): boolean {
  if (!el?.getAttribute) return false;
  if (String(el.getAttribute('type') ?? '').toLowerCase() === 'search') return true;
  return el.classList.contains('ls-input');
}

const SZ = 30;
let installed = false;

export function installMicPass(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  if (!speechOk()) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'mic-bubble';
  b.append(iconSvg('mic', 18));
  b.setAttribute('aria-label', 'إدخال بالصوت');
  b.title = 'إدخال بالصوت';
  b.setAttribute('data-nomic', '');
  let target: HTMLInputElement | HTMLTextAreaElement | null = null;
  let rec = false;
  let stop: (() => void) | null = null;
  let raf = 0;
  let last = '';
  const tools = (el: Element) => {
    const w = el.parentElement;
    const t = w?.classList.contains('inwrap') ? w.querySelector(':scope > .in-tools') : null;
    return t ? t.getBoundingClientRect().width + 4 : 0;
  };
  const pad = (el: Element | null, on: boolean) => el?.classList.toggle('has-mic', on);
  const off = () => { b.classList.remove('on'); last = ''; };
  const hide = () => {
    if (rec) return;
    cancelAnimationFrame(raf);
    raf = 0;
    pad(target, false);
    off();
    target = null;
  };
  const tick = () => {
    raf = 0;
    if (!target) return;
    if (!target.isConnected || (!rec && document.activeElement !== target)) { hide(); return; }
    if (!target.classList.contains('has-mic')) pad(target, true);
    const r = target.getBoundingClientRect();
    if (r.width < 70 || r.height < 20 || r.bottom < 0 || r.top > innerHeight + 40) off();
    else {
      const multi = target.tagName.toLowerCase() === 'textarea';
      const rtl = getComputedStyle(target).direction !== 'ltr';
      const inset = 5 + tools(target);
      const x = rtl ? r.left + inset : r.right - inset - SZ;
      const y = multi ? r.bottom - SZ - 5 : r.top + (r.height - SZ) / 2;
      const k = `${Math.round(x)},${Math.round(y)}`;
      if (k !== last) {
        b.style.left = `${Math.round(x)}px`;
        b.style.top = `${Math.round(y)}px`;
        last = k;
      }
      b.classList.add('on');
    }
    raf = requestAnimationFrame(tick);
  };
  const start = (el: HTMLInputElement | HTMLTextAreaElement) => {
    if (target && target !== el) pad(target, false);
    target = el;
    pad(el, true);
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const put = (el: HTMLInputElement | HTMLTextAreaElement, text0: string) => {
    if (!el.isConnected) return;
    const srch = isSearchInput(el);
    const text = srch ? text0.replace(/[.،,؛;!?؟]+/g, ' ').replace(/\s+/g, ' ').trim() : text0;
    const replace = srch || !el.value.trim();
    const v = replace ? text : `${el.value.replace(/\s*$/, ' ')}${text}`;
    const ml = Number(el.getAttribute('maxlength'));
    // نكتب بنفس طريقة الكتابة العادية عشان Preact يشوف التغيير
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, ml > 0 ? v.slice(0, ml) : v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    try {
      el.focus();
      const n = el.value.length;
      el.setSelectionRange(n, n);
    } catch { /* بعض الأنواع */ }
  };
  b.addEventListener('pointerdown', (e) => e.preventDefault());
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', () => {
    if (rec) { stop?.(); return; }
    const el = target;
    if (!el) return;
    rec = true;
    b.classList.add('rec');
    b.setAttribute('aria-pressed', 'true');
    stop = listen({
      onText: (t) => put(el, t),
      onError: toastMsg,
      onEnd: () => {
        rec = false;
        stop = null;
        b.classList.remove('rec');
        b.setAttribute('aria-pressed', 'false');
        if (!raf) raf = requestAnimationFrame(tick);
      },
    });
  });
  document.addEventListener('focusin', (e) => {
    const el = e.target as Element;
    if (el === b) return;
    if (micEligible(el)) start(el);
    else if (!rec) hide();
  });
  const mount = () => document.body.append(b);
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
}
