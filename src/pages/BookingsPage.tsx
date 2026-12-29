import { useState } from 'react';
import { BookingEditor } from '../components/BookingEditor';
import { Empty, Money } from '../components/ui';
import { bookingValue, monthLabel, useBookingFilter } from '../lib/bookings';
import type { AppData } from '../lib/hooks';
import { fmtPrice, fmtQty, isoToDe } from '../lib/num';
import { BOOKING_TYPE_LABEL, type Booking, type BookingType, bookingLabel } from '../lib/types';

export function BookingsPage({ data }: { data: AppData }) {
  const { kind, setKind, type, setType, q, setQ, onlyHints, setOnlyHints, assetById, filtered, groups, hintCount } = useBookingFilter(data);
  const [edit, setEdit] = useState<{ booking?: Booking } | null>(null);

  return (
    <div className="page">
      <div className="row between">
        <h1>Buchungen</h1>
        <button className="btn small" onClick={() => setEdit({})}>
          + Nachtragen
        </button>
      </div>
      <div className="filters">
        <input type="search" placeholder="Suchen (Name, WKN, ISIN, Konto …)" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row filter-row">
          <div className="seg">
            {(['alle', 'wertpapier', 'krypto'] as const).map((k) => (
              <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
                {k === 'alle' ? 'Alle' : k === 'wertpapier' ? 'Wertpapiere' : 'Krypto'}
              </button>
            ))}
          </div>
          <select value={type} onChange={(e) => setType(e.target.value as BookingType | 'alle')}>
            <option value="alle">Alle Arten</option>
            {Object.entries(BOOKING_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          {hintCount > 0 && (
            <label className="check">
              <input type="checkbox" checked={onlyHints} onChange={(e) => setOnlyHints(e.target.checked)} /> nur zu prüfen ({hintCount})
            </label>
          )}
        </div>
      </div>

      {!filtered.length && <Empty title="Keine Buchungen">{data.bookings.length ? 'Kein Treffer für diesen Filter.' : 'Importiere Abrechnungen oder trage Buchungen von Hand nach.'}</Empty>}

      {groups.map(([month, list]) => (
        <section key={month}>
          <h2 className="section-title">
            {monthLabel(month)}
          </h2>
          <ul className="blist card">
            {list.map((b) => {
              const a = b.assetId ? assetById.get(b.assetId) : undefined;
              const unit = a?.typ === 'anleihe' ? ' %' : ' €';
              const value = bookingValue(b);
              return (
                <li key={b.id} onClick={() => setEdit({ booking: b })}>
                  <div className={`type-dot t-${b.type}`} />
                  <div className="grow">
                    <div className="bt">
                      {a?.name ?? (b.type === 'gebuehr' || b.type === 'steuer' ? `${BOOKING_TYPE_LABEL[b.type]} ${b.konto}` : 'ohne Zuordnung')}
                    </div>
                    <div className="muted small">
                      {isoToDe(b.date)} · {bookingLabel(b)}
                      {b.type === 'transfer' ? ` ${b.konto} → ${b.zielKonto}` : ''}
                      {b.quantity ? ` · ${fmtQty(b.quantity)}` : ''}
                      {b.price && b.type !== 'transfer' ? ` à ${fmtPrice(b.price, unit)}` : ''}
                    </div>
                  </div>
                  <div className="b-right">
                    {b.hint && <span className="dot warn" title="bitte prüfen" />}
                    {value != null && <Money value={value} signed />}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {edit && <BookingEditor booking={edit.booking} assets={data.assets} defaultKind={kind === 'krypto' ? 'krypto' : 'wertpapier'} onClose={() => setEdit(null)} />}
    </div>
  );
}
