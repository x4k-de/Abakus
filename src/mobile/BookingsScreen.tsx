import { useState } from 'react';
import { IconImport, IconPlus } from '../components/icons';
import { Empty, Money } from '../components/ui';
import { bookingValue, monthLabel, useBookingFilter } from '../lib/bookings';
import type { AppData } from '../lib/hooks';
import { fmtQty, isoToDe } from '../lib/num';
import { BOOKING_TYPE_LABEL, type Booking, type BookingType, bookingLabel } from '../lib/types';
import { Seg } from './parts';

/** So viele Buchungen auf einmal zeichnen; bei Sparplänen kommen schnell viele Hundert zusammen. */
const PAGE = 80;

export function BookingsScreen({ data, onImport, onEdit }: { data: AppData; onImport: () => void; onEdit: (b?: Booking) => void }) {
  const f = useBookingFilter(data);
  const [limit, setLimit] = useState(PAGE);
  let left = limit;
  const groups = f.groups.flatMap(([month, list]) => {
    if (left <= 0) return [];
    const part = list.slice(0, left);
    left -= part.length;
    return [[month, part] as const];
  });

  return (
    <>
      <header className="m-top">
        <h1>Buchungen</h1>
        <button className="m-icon" onClick={() => onEdit()} aria-label="Buchung nachtragen">
          <IconPlus />
        </button>
        <button className="btn primary m-import" onClick={onImport}>
          <IconImport /> Import
        </button>
      </header>
      <div className="m-body">
        <input type="search" aria-label="Buchungen durchsuchen" placeholder="Name, WKN, ISIN, Konto" value={f.q} onChange={(e) => f.setQ(e.target.value)} />
        <Seg
          label="Bereich"
          options={[
            ['alle', 'Alle'],
            ['wertpapier', 'Wertpapiere'],
            ['krypto', 'Krypto'],
          ]}
          value={f.kind}
          onChange={f.setKind}
        />
        <div className="m-filter">
          <select aria-label="Art der Buchung" value={f.type} onChange={(e) => f.setType(e.target.value as BookingType | 'alle')}>
            <option value="alle">Alle Arten</option>
            {Object.entries(BOOKING_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {(f.hintCount > 0 || f.onlyHints) && (
            <button className={`btn m-hint${f.onlyHints ? ' on' : ''}`} aria-pressed={f.onlyHints} onClick={() => f.setOnlyHints(!f.onlyHints)}>
              <span className="dot warn" /> {f.hintCount} prüfen
            </button>
          )}
        </div>

        {data.loaded && !f.filtered.length && (
          <Empty title="Keine Buchungen">{data.bookings.length ? 'Kein Treffer für diesen Filter.' : 'Importiere Abrechnungen oder trage Buchungen von Hand nach.'}</Empty>
        )}

        {groups.map(([month, list]) => (
          <section key={month}>
            <h2 className="m-month">{monthLabel(month)}</h2>
            <div className="m-rows m-pane">
              {list.map((b) => {
                const a = b.assetId ? f.assetById.get(b.assetId) : undefined;
                const value = bookingValue(b);
                return (
                  <button key={b.id} className="m-row" onClick={() => onEdit(b)}>
                    <span className="grow">
                      <span className="bt">{a?.name ?? (b.type === 'gebuehr' || b.type === 'steuer' ? `${BOOKING_TYPE_LABEL[b.type]} ${b.konto}` : 'ohne Zuordnung')}</span>
                      <span className="muted small">
                        {isoToDe(b.date).slice(0, 6)} · {bookingLabel(b)}
                        {b.type === 'transfer' ? ` ${b.konto} nach ${b.zielKonto}` : b.quantity ? ` · ${fmtQty(b.quantity)}` : ''}
                      </span>
                    </span>
                    {b.hint && <span className="dot warn" role="img" aria-label="bitte prüfen" />}
                    {value != null && <Money value={value} signed={b.type !== 'kauf'} />}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
        {f.filtered.length > limit && (
          <button className="btn m-wide" onClick={() => setLimit(limit + PAGE)}>
            Ältere Buchungen zeigen
          </button>
        )}
      </div>
    </>
  );
}
