import { describe, expect, it } from 'vitest';
import { hereHref, locHref, parseLoc } from './location';

describe('اللوكيشن', () => {
  it('يقرأ الإحداثيات ولينكات جوجل', () => {
    expect(parseLoc('28.0871, 30.7618')).toEqual({ lat: 28.0871, lng: 30.7618 });
    expect(parseLoc('٢٨٫٠٨٧١، ٣٠٫٧٦١٨')).toBeNull(); // الفاصلة العشرية العربية غير مدعومة
    expect(parseLoc('٢٨.٠٨٧١، ٣٠.٧٦١٨')).toEqual({ lat: 28.0871, lng: 30.7618 });
    expect(parseLoc('https://www.google.com/maps/place/x/@28.1,30.7,17z')).toEqual({ lat: 28.1, lng: 30.7 });
    expect(parseLoc('شوف ده https://maps.app.goo.gl/AbCdE123.')).toEqual({ url: 'https://maps.app.goo.gl/AbCdE123' });
  });
  it('يرفض الروابط غير الخرائط والإحداثيات الصفرية', () => {
    expect(parseLoc('https://evil.example.com/maps')).toBeNull();
    expect(parseLoc('0,0')).toBeNull();
    expect(parseLoc('')).toBeNull();
  });
  it('يكوّن رابط الفتح', () => {
    expect(locHref({ lat: 1.5, lng: 2.5 })).toBe('https://www.google.com/maps/search/?api=1&query=1.5,2.5');
    expect(hereHref(28.123456789, 30.5)).toBe('https://www.google.com/maps/search/?api=1&query=28.123457,30.5');
  });
});
