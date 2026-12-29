import { describe, expect, it } from 'vitest';
import { bookingValue, filterBookings, groupByMonth, monthLabel } from '../src/lib/bookings';
import type { Asset, Booking } from '../src/lib/types';
import { formatRoute, parseRoute } from '../src/mobile/nav';

const b = (p: Partial<Booking>): Booking => ({ id: 'x', type: 'kauf', date: '2026-01-01', konto: 'HVB', quantity: 1, price: 100, amount: 100, fee: 2, tax: 0, source: 'manuell', createdAt: '', updatedAt: '', ...p });

describe('Mobile Navigation', () => {
  it('versteht die alten Adressen der klassischen Ansicht', () => {
    expect(parseRoute('#depot')).toEqual({ tab: 'depot' });
    expect(parseRoute('#import')).toEqual({ tab: 'buchungen', screen: 'import' });
    expect(parseRoute('#mehr')).toEqual({ tab: 'depot', screen: 'mehr' });
  });
  it('fällt bei unbekannter oder kaputter Adresse auf den Reiter zurück', () => {
    expect(parseRoute('')).toEqual({ tab: 'depot' });
    expect(parseRoute('#quatsch/1')).toEqual({ tab: 'depot' });
    expect(parseRoute('#krypto/%E0%A4%A')).toEqual({ tab: 'krypto' });
  });
  it('Position hin und zurück', () => {
    const r = { tab: 'krypto', screen: 'coin/ä 1' } as const;
    expect(parseRoute(formatRoute(r))).toEqual(r);
  });
});

describe('Buchungsliste', () => {
  const assets = new Map<string, Asset>([
    ['e', { id: 'e', kind: 'wertpapier', typ: 'etf', name: 'Muster ETF', wkn: 'MU0001' }],
    ['c', { id: 'c', kind: 'krypto', typ: 'krypto', name: 'Bitcoin', symbol: 'BTC' }],
  ]);
  const list = [
    b({ id: '1', assetId: 'e', date: '2026-01-05' }),
    b({ id: '2', assetId: 'c', date: '2026-02-05', konto: 'BISON', hint: 'prüfen' }),
    b({ id: '3', type: 'gebuehr', date: '2026-02-20' }),
  ];
  const all = { kind: 'alle', type: 'alle', q: '', onlyHints: false } as const;
  const ids = (f: Parameters<typeof filterBookings>[2]) => filterBookings(list, assets, f).map((x) => x.id);

  it('neueste zuerst, Filter nach Bereich, Suche und Hinweis', () => {
    expect(ids(all)).toEqual(['3', '2', '1']);
    expect(ids({ ...all, kind: 'wertpapier' })).toEqual(['3', '1']);
    expect(ids({ ...all, q: 'mu0001' })).toEqual(['1']);
    expect(ids({ ...all, onlyHints: true })).toEqual(['2']);
  });
  it('gruppiert nach Monat', () => {
    expect(groupByMonth(filterBookings(list, assets, all)).map(([m, l]) => [monthLabel(m), l.length])).toEqual([
      ['Februar 2026', 2],
      ['Januar 2026', 1],
    ]);
  });
  it('Wirkung aufs Konto', () => {
    expect(bookingValue(b({}))).toBe(-102);
    expect(bookingValue(b({ type: 'verkauf' }))).toBe(98);
    expect(bookingValue(b({ type: 'dividende', fee: 0, tax: 10 }))).toBe(90);
    expect(bookingValue(b({ type: 'transfer' }))).toBeUndefined();
  });
});
