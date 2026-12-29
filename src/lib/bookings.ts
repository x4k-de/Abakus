// Buchungsliste: Suche, Filter und Monatsgruppen (gemeinsam für klassische und mobile Ansicht).

import { useMemo, useState } from 'react';
import { sortBookings } from './calc';
import type { AppData } from './hooks';
import type { Asset, AssetKind, Booking, BookingType } from './types';

const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

/** "2026-03" -> "März 2026" */
export function monthLabel(ym: string): string {
  return `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
}

/** Wirkung einer Buchung auf das Konto (Kauf negativ, Verkauf und Erträge positiv); Umbuchungen ohne Wert */
export function bookingValue(b: Booking): number | undefined {
  switch (b.type) {
    case 'kauf':
      return -(b.amount + b.fee);
    case 'verkauf':
      return b.amount - b.fee;
    case 'dividende':
    case 'zinsen':
      return b.amount - b.tax;
    case 'gebuehr':
    case 'steuer':
      return -(b.amount + b.fee + b.tax);
    default:
      return undefined;
  }
}

export interface BookingFilter {
  kind: AssetKind | 'alle';
  type: BookingType | 'alle';
  q: string;
  onlyHints: boolean;
}

/** Neueste zuerst, gefiltert */
export function filterBookings(bookings: Booking[], assetById: Map<string, Asset>, f: BookingFilter): Booking[] {
  const needle = f.q.trim().toLowerCase();
  return sortBookings(bookings)
    .reverse()
    .filter((b) => {
      const a = b.assetId ? assetById.get(b.assetId) : undefined;
      if (f.kind !== 'alle' && (a?.kind ?? 'wertpapier') !== f.kind) return false;
      if (f.type !== 'alle' && b.type !== f.type) return false;
      if (f.onlyHints && !b.hint) return false;
      if (needle) {
        const hay = `${a?.name ?? ''} ${a?.isin ?? ''} ${a?.wkn ?? ''} ${a?.symbol ?? ''} ${b.konto} ${b.note ?? ''}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
}

export function groupByMonth(bookings: Booking[]): [string, Booking[]][] {
  const m = new Map<string, Booking[]>();
  for (const b of bookings) {
    const k = b.date.slice(0, 7);
    const list = m.get(k);
    if (list) list.push(b);
    else m.set(k, [b]);
  }
  return [...m.entries()];
}

export function useBookingFilter(data: AppData) {
  const [kind, setKind] = useState<BookingFilter['kind']>('alle');
  const [type, setType] = useState<BookingFilter['type']>('alle');
  const [q, setQ] = useState('');
  const [onlyHints, setOnlyHints] = useState(false);
  const assetById = useMemo(() => new Map(data.assets.map((a) => [a.id, a])), [data.assets]);
  const filtered = useMemo(
    () => filterBookings(data.bookings, assetById, { kind, type, q, onlyHints }),
    [data.bookings, assetById, kind, type, q, onlyHints],
  );
  const groups = useMemo(() => groupByMonth(filtered), [filtered]);
  const hintCount = data.bookings.filter((b) => b.hint).length;
  return { kind, setKind, type, setType, q, setQ, onlyHints, setOnlyHints, assetById, filtered, groups, hintCount };
}
