import { type CSSProperties, useMemo, useState } from 'react';
import { PositionManage, PositionPrice } from '../components/PositionDetail';
import { Money, Pct, Sheet } from '../components/ui';
import { bookingValue } from '../lib/bookings';
import { type Position, sortBookings } from '../lib/calc';
import { fmtEur, fmtPrice, fmtQty, isoToDe } from '../lib/num';
import { type Asset, ASSET_TYP_LABEL, type Booking, bookingLabel } from '../lib/types';
import { HeroCard, PushScreen } from './parts';

const FIRST = 6;

interface Props {
  position: Position;
  bookings: Booking[];
  assets: Asset[];
  onBack: () => void;
  onEditBooking: (b: Booking) => void;
  onAddBooking: (assetId: string) => void;
}

export function PositionScreen({ position: p, bookings, assets, onBack, onEditBooking, onAddBooking }: Props) {
  const a = p.asset;
  const unit = a.typ === 'anleihe' ? ' %' : ' €';
  const [sheet, setSheet] = useState<'kurs' | 'verwalten' | null>(null);
  const [showAll, setShowAll] = useState(false);
  const list = useMemo(() => sortBookings(bookings).reverse(), [bookings]);
  const nameOf = (id: string) => assets.find((x) => x.id === id)?.name ?? 'anderer Fonds';
  const open = p.quantity > 1e-9;
  const result = p.realized + p.incomeNet - p.extraCosts;

  return (
    <PushScreen title={a.name} onBack={onBack}>
      <HeroCard
        label={
          <>
            {open ? ASSET_TYP_LABEL[a.typ] : `Ergebnis${a.closedAt ? `, geschlossen ${isoToDe(a.closedAt)}` : ''}`}
            {(a.wkn || a.symbol) && ` · ${a.wkn ?? a.symbol}`}
          </>
        }
        value={open ? p.marketValue : result}
        left={{
          label: 'Kursgewinn',
          value: (
            <>
              <Money value={p.unrealized} signed /> <Pct value={p.unrealizedPct} />
            </>
          ),
        }}
        right={{ label: 'Gesamtergebnis', value: <Money value={p.totalReturn ?? result} signed /> }}
      />

      {p.missingBuys && (
        <p className="note warn">
          Es wurde mehr verkauft als gekauft, vermutlich fehlen ältere Kaufabrechnungen. Der Erlös dieser Stücke ({fmtEur(p.uncoveredProceeds)}) zählt deshalb nicht als Gewinn.
        </p>
      )}
      {p.mergedOut && (
        <p className="note">
          Verschmolzen in <strong>{nameOf(p.mergedOut.toAssetId)}</strong>. Einstand und Erträge sind dort übernommen.
        </p>
      )}
      {p.mergedFrom.length > 0 && <p className="note">Hervorgegangen aus {p.mergedFrom.map(nameOf).join(', ')}. Einstand und Erträge wurden übernommen.</p>}

      {open && <PriceScale p={p} unit={unit} />}

      <div className="m-actions">
        <button className="btn" onClick={() => onAddBooking(a.id)}>
          Nachtragen
        </button>
        {open && (
          <button className="btn" onClick={() => setSheet('kurs')}>
            Kurs
          </button>
        )}
        <button className="btn" onClick={() => setSheet('verwalten')}>
          Verwalten
        </button>
      </div>

      <ul className="m-kv m-pane">
        {open && (
          <li>
            <span>Bestand</span>
            <span className="num">
              {fmtQty(p.quantity)} {a.kind === 'krypto' ? a.symbol : a.typ === 'anleihe' ? 'nominal' : 'Stk.'}
            </span>
          </li>
        )}
        {open && (
          <li>
            <span>Einstand</span>
            <Money value={p.costBasis} />
          </li>
        )}
        {a.kind !== 'krypto' && (
          <li>
            <span>Erträge netto</span>
            <Money value={p.incomeNet} />
          </li>
        )}
        <li>
          <span>Realisiert</span>
          <Money value={p.realized} signed />
        </li>
        <li>
          <span>Gebühren</span>
          <Money value={p.fees} />
        </li>
        {a.isin && (
          <li>
            <span>ISIN</span>
            <span className="num muted">{a.isin}</span>
          </li>
        )}
      </ul>

      {a.kind === 'krypto' && open && (
        <>
          <h2 className="m-h2">Verteilung und Haltefrist</h2>
          <ul className="m-kv m-pane">
            {Object.entries(p.perKonto).map(([k, q]) => (
              <li key={k}>
                <span>{k}</span>
                <span className="num">{fmtQty(q)}</span>
              </li>
            ))}
            <li>
              <span>Älter als 1 Jahr, steuerfrei</span>
              <span className="num pos">{fmtQty(p.taxFreeQty)}</span>
            </li>
            {p.nextTaxFreeDate && (
              <li>
                <span>Nächster Teil steuerfrei ab</span>
                <span className="num">{isoToDe(p.nextTaxFreeDate)}</span>
              </li>
            )}
          </ul>
          <p className="muted small">Haltefrist nach FIFO: Zuerst gekaufte Coins gelten als zuerst verkauft. Keine Steuerberatung.</p>
        </>
      )}

      <h2 className="m-h2">
        Buchungen <span className="count">{list.length}</span>
      </h2>
      <div className="m-rows m-pane">
        {(showAll ? list : list.slice(0, FIRST)).map((b) => (
          <button key={b.id} className="m-row" onClick={() => onEditBooking(b)}>
            <span className="grow">
              <span className="bt">
                {bookingLabel(b)}
                {b.hint && <span className="dot warn m-inline" role="img" aria-label="bitte prüfen" />}
              </span>
              <span className="muted small">
                {isoToDe(b.date)}
                {b.type === 'transfer' ? ` · ${b.konto} nach ${b.zielKonto}` : ''}
                {b.quantity ? ` · ${fmtQty(b.quantity)}` : ''}
                {b.price && b.type !== 'transfer' ? ` à ${fmtPrice(b.price, unit)}` : ''}
              </span>
            </span>
            {bookingValue(b) != null && <Money value={bookingValue(b)} signed={b.type !== 'kauf'} />}
          </button>
        ))}
      </div>
      {!showAll && list.length > FIRST && (
        <button className="btn m-wide" onClick={() => setShowAll(true)}>
          Alle {list.length} Buchungen zeigen
        </button>
      )}

      {sheet === 'kurs' && (
        <Sheet title="Kurs eintragen" onClose={() => setSheet(null)}>
          <PositionPrice position={p} onSaved={() => setSheet(null)} />
        </Sheet>
      )}
      {sheet === 'verwalten' && (
        <Sheet title="Position verwalten" onClose={() => setSheet(null)}>
          <PositionManage
            position={p}
            bookings={bookings}
            assets={assets}
            onDone={() => {
              setSheet(null);
              onBack();
            }}
          />
        </Sheet>
      )}
    </PushScreen>
  );
}

/** Kursleiste: Wo steht der Kurs im Verhältnis zum Ø-Kaufkurs und zum Ø nach Ausschüttungen? */
function PriceScale({ p, unit }: { p: Position; unit: string }) {
  const hasIncome = p.incomeNet + p.carriedIncome > 0;
  const own = hasIncome ? p.effAvgPrice : p.avgPrice;
  const values = [p.avgPrice, own, ...(p.price != null ? [p.price] : [])];
  const lo = Math.min(...values);
  const span = Math.max(...values) - lo || Math.abs(lo) || 1;
  const x = (v: number) => 6 + ((v - lo) / span) * 88;
  const up = (p.price ?? own) >= own;
  return (
    <section className="m-scale m-pane">
      {p.price != null && (
        <div className="m-track" aria-hidden="true">
          <i className={up ? 'fill up' : 'fill down'} style={{ left: `${x(Math.min(own, p.price))}%`, width: `${Math.abs(x(p.price) - x(own))}%` } as CSSProperties} />
          <i className="mark avg" style={{ left: `${x(p.avgPrice)}%` }} />
          {hasIncome && <i className="mark eff" style={{ left: `${x(p.effAvgPrice)}%` }} />}
          <i className={`mark now ${up ? 'up' : 'down'}`} style={{ left: `${x(p.price)}%` }} />
        </div>
      )}
      <dl>
        <div>
          <dt>
            <i className="mark avg" />
            Ø-Kaufkurs
          </dt>
          <dd className="num">{fmtPrice(p.avgPrice, unit)}</dd>
        </div>
        {hasIncome && (
          <div>
            <dt>
              <i className="mark eff" />Ø nach Ausschüttungen
            </dt>
            <dd className="num">{fmtPrice(p.effAvgPrice, unit)}</dd>
          </div>
        )}
        <div>
          <dt>
            <i className={`mark now ${up ? 'up' : 'down'}`} />
            {p.priceIsFallback ? 'Letzter Kaufkurs' : 'Aktueller Kurs'}
          </dt>
          <dd className="num">{fmtPrice(p.price, unit)}</dd>
        </div>
      </dl>
    </section>
  );
}
