// الوضع الليلي/النهاري: يتحفظ على الجهاز ويتطبّق قبل أول رسم (السكربت الصغير في index.html).
export type ThemeChoice = 'auto' | 'light' | 'dark';
const KEY = 'hp_theme';

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): 'light' | 'dark' {
  return choice === 'auto' ? (prefersDark ? 'dark' : 'light') : choice;
}

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyTheme(choice: ThemeChoice = getThemeChoice()): void {
  const t = resolveTheme(choice, prefersDark());
  document.documentElement.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t === 'dark' ? '#08262d' : '#0b4f5c');
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    if (choice === 'auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    /* التخزين مقفول: نطبّق للجلسة بس */
  }
  applyTheme(choice);
}

/** لو الاختيار «تلقائي» والجهاز غيّر وضعه، نغيّر معاه */
export function watchSystemTheme(): void {
  if (typeof matchMedia !== 'function') return;
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (getThemeChoice() === 'auto') applyTheme('auto');
  });
}
