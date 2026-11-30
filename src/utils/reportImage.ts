// صورة تقرير الأدوية (PNG) للمشاركة على واتساب — نفس فكرة «صورة الإيصال» في «الورشة الفنية»:
// الارتفاع بيتحسب بتمريرة قياس أولى حسب طول المحتوى الحقيقي، فمفيش أي قص لأي نص.

const FONT = 'system-ui,-apple-system,"Segoe UI",Tahoma,Arial';

export interface ReportImageRow {
  title: string;
  lines: string[];
  /** لون الحالة (صالحة/قريبة/منتهية) */
  tone: 'ok' | 'warn' | 'danger';
}

export interface ReportImageInfo {
  heading: string;
  who: string;
  date: string;
  rows: ReportImageRow[];
  footer: string;
}

const TONE: Record<ReportImageRow['tone'], string> = { ok: '#18794e', warn: '#b7791f', danger: '#c81e1e' };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width <= max) { cur = t; continue; }
    if (cur) out.push(cur);
    if (ctx.measureText(w).width > max) {
      let sub = '';
      for (const ch of w) {
        if (ctx.measureText(sub + ch).width <= max) sub += ch;
        else { out.push(sub); sub = ch; }
      }
      cur = sub;
    } else cur = w;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

export async function renderReportImage(info: ReportImageInfo): Promise<Blob> {
  const W = 760;
  const PAD = 34;
  const CW = W - PAD * 2;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');
  const fHead = `bold 34px ${FONT}`;
  const fSub = `22px ${FONT}`;
  const fTitle = `bold 24px ${FONT}`;
  const fLine = `21px ${FONT}`;
  const fFoot = `17px ${FONT}`;

  // قياس
  ctx.font = fHead;
  const headL = wrap(ctx, info.heading, CW);
  ctx.font = fSub;
  const whoL = wrap(ctx, `${info.who} — ${info.date}`, CW);
  const blocks = info.rows.map((r, i) => {
    ctx.font = fTitle;
    const t = wrap(ctx, `${i + 1}. ${r.title}`, CW - 18);
    ctx.font = fLine;
    const l = r.lines.flatMap((x) => wrap(ctx, x, CW - 30));
    return { r, t, l, h: t.length * 32 + l.length * 28 + 22 };
  });
  ctx.font = fFoot;
  const footL = wrap(ctx, info.footer, CW);
  const headerH = 22 + headL.length * 44 + whoL.length * 30 + 22;
  const H = headerH + 16 + blocks.reduce((a, b) => a + b.h + 10, 0) + (info.rows.length ? 0 : 40) + 16 + footL.length * 24 + PAD;

  const scale = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  ctx.scale(scale, scale);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  // خلفية وهيدر بتدرّج الألوان الطبية
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, W, headerH);
  g.addColorStop(0, '#0b4f5c');
  g.addColorStop(1, '#0f8a7e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, headerH);
  let y = 22;
  ctx.fillStyle = '#ffffff';
  ctx.font = fHead;
  for (const l of headL) { ctx.fillText(l, W - PAD, y); y += 44; }
  ctx.font = fSub;
  ctx.globalAlpha = 0.9;
  for (const l of whoL) { ctx.fillText(l, W - PAD, y); y += 30; }
  ctx.globalAlpha = 1;
  y = headerH + 16;

  if (!info.rows.length) {
    ctx.fillStyle = '#55666d';
    ctx.font = fLine;
    ctx.fillText('لا توجد أدوية مطابقة.', W - PAD, y);
    y += 40;
  }
  for (const b of blocks) {
    ctx.fillStyle = '#f3f7f8';
    ctx.fillRect(PAD, y, CW, b.h);
    ctx.fillStyle = TONE[b.r.tone];
    ctx.fillRect(W - PAD - 6, y, 6, b.h);
    let yy = y + 11;
    ctx.fillStyle = '#16262c';
    ctx.font = fTitle;
    for (const l of b.t) { ctx.fillText(l, W - PAD - 18, yy); yy += 32; }
    ctx.font = fLine;
    ctx.fillStyle = '#334155';
    for (const l of b.l) { ctx.fillText(l, W - PAD - 30, yy); yy += 28; }
    y += b.h + 10;
  }
  y += 6;
  ctx.fillStyle = '#55666d';
  ctx.font = fFoot;
  for (const l of footL) { ctx.fillText(l, W - PAD, y); y += 24; }

  return new Promise((resolve, reject) => canvas.toBlob((bl) => (bl ? resolve(bl) : reject(new Error('blob'))), 'image/png'));
}
