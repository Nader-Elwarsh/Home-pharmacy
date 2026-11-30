import { normalizeDigits } from './numbers';

// اللوكيشن (نسخة من location.js في «الورشة الفنية»): لينك خرائط جوجل أو إحداثيات.
// بيتخزن في السجل كرابط نصي (mapUrl)، فالقراءة دي بتحوّل أي إدخال لرابط سليم.

export type Loc = { lat: number; lng: number; acc?: number } | { url: string };

const okLL = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);
const MAPS_RE =
  /^https:\/\/((www\.|maps\.)?google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]+|www\.google\.[a-z.]+\/maps)[^\s"'<>\\]*$/i;

export function isMapsUrl(url: string): boolean {
  return url.length <= 300 && MAPS_RE.test(url);
}

/** قراءة لينك خرائط جوجل أو «28.0871, 30.7618» أو geo: ⇒ موقع أو null. */
export function parseLoc(text: string): Loc | null {
  const t = normalizeDigits(String(text ?? '')).trim().replace(/،/g, ',');
  if (!t) return null;
  const m =
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(t) ||
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(t) ||
    /[?&](?:q|query|ll|destination|daddr|center)=(?:loc:)?(-?\d+(?:\.\d+)?)(?:,|%2C)\s*(-?\d+(?:\.\d+)?)/i.exec(t) ||
    /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/.exec(t) ||
    /geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(t);
  if (m) {
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    return okLL(lat, lng) ? { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 } : null;
  }
  const u = /https:\/\/\S+/.exec(t);
  if (u) {
    const url = u[0].replace(/[),.]+$/, '');
    return isMapsUrl(url) ? { url } : null;
  }
  return null;
}

/** رابط يفتح المكان على الخريطة. */
export function locHref(l: Loc): string {
  return 'url' in l ? l.url : `https://www.google.com/maps/search/?api=1&query=${l.lat},${l.lng}`;
}

/** من إحداثيات الجهاز (موقعي الحالي) ⇒ رابط. */
export function hereHref(lat: number, lng: number): string | null {
  return okLL(lat, lng) ? locHref({ lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 }) : null;
}
