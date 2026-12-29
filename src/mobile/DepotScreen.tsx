import { useMemo, useState } from 'react';
import { IconChevron, IconMore, IconRefresh } from '../components/icons';
import { Empty, Money, Pct } from '../components/ui';
import type { Position, Summary } from '../lib/calc';
import { fmtEur, fmtPrice, fmtQty, isoToDe } from '../lib/num';
import type { AssetKind } from '../lib/types';
import { usePriceRefresh } from '../lib/usePriceRefresh';
import { HeroCard, Seg } from './parts';

type Metric = 'wert' | 'gewinn' | 'kurs' | 'ertrag';

const METRICS: readonly (readonly [Metric, string])[] = [
  ['wert', 'Wert'],
  ['gewinn', 'Gewinn'],
  ['kurs', 'Ø-Kurs'],
  ['ertrag', 'Erträge'],
];

const RANK: Record<Metric, (p: Position) => number> = {
  wert: (p) => p.marketValue ?? 0,
  gewinn: (p) => p.unrealized ?? 0,
  kurs: (p) => p.marketValue ?? 0,
  ertrag: (p) => p.incomeNet,
};

interface Props {
  kind: AssetKind;
  summary: Summary;
  loaded: boolean;
  onOpen: (assetId: string) => void;
  onImport: () => void;
  onSettings: () => void;
  onResult: () => void;
}

export function DepotScreen({ kind, summary: s, loaded, onOpen, onImport, onSettings, onResult }: Props) {
  const isCrypto = kind === 'krypto';
  const { busy, msg, refresh } = usePriceRefresh(kind, s.positions, loaded);
  const [metric, setMetric] = useState<Metric>('wert');
  const [showClosed, setShowClosed] = useState(false);
  const metrics = isCrypto ? METRICS.slice(0, 3) : METRICS;
  const sorted = useMemo(() => [...s.positions].sort((a, b) => RANK[metric](b) - RANK[metric](a)), [s.positions, metric]);
  const missing = s.positions.filter((p) => p.priceIsFallback).length;

  const header = (
    <header className="m-top">
      <img src="icon.svg" alt="" width={30} height={30} />
      <h1>{isCrypto ? 'Krypto' : 'Depot'}</h1>
      <button className="m-icon" onClick={onSettings} aria-label="Einstellungen">
        <IconMore />
      </button>
    </header>
  );

  if (!loaded) {
    return (
      <>
        {header}
        <div className="m-body" aria-busy="true" aria-label="Daten werden geladen">
          <div className="m-skel m-skel-hero" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="m-skel m-skel-row" />
          ))}
        </div>
      </>
    );
  }

  if (!s.positions.length && !s.closed.length) {
    return (
      <>
        {header}
        <Empty title={isCrypto ? 'Noch keine Krypto-Umsätze' : 'Noch keine Wertpapiere'}>
          <p>{isCrypto ? 'Lade deine CSV-Datei von BISON oder Trade Republic.' : 'Lade deine HVB-Abrechnungen als PDF, gern viele auf einmal.'}</p>
          <button className="btn primary" onClick={onImport}>
            Abrechnungen importieren
          </button>
        </Empty>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="m-body">
        <HeroCard
          label={isCrypto ? 'Krypto-Bestand' : 'Depotwert'}
          value={s.marketValue}
          left={{
            label: 'Kursgewinn',
            value: (
              <>
                <Money value={s.unrealized} signed /> <Pct value={s.costBasis ? s.unrealized / s.costBasis : undefined} />
              </>
            ),
          }}
          right={{ label: 'Gesamtergebnis', value: <Money value={s.total} signed /> }}
          onGlass={onResult}
          glassLabel="Gesamtergebnis aufschlüsseln"
          action={
            <button className={`round-btn m-round${busy ? ' spin' : ''}`} onClick={() => refresh()} disabled={busy} aria-label="Kurse aktualisieren">
              <IconRefresh />
            </button>
          }
        />
        {(busy || msg || missing > 0) && (
          <p className="status-line" role="status">
            {busy ? 'Kurse werden geladen …' : msg}
            {missing > 0 && !busy && (
              <span className="warn-text">
                {msg ? ' · ' : ''}
                {missing} ohne aktuellen Kurs
              </span>
            )}
          </p>
        )}

        <Seg label="Angezeigter Wert" options={metrics} value={metric} onChange={setMetric} />
        <div className="m-list m-pane">
          {sorted.map((p) => (
            <PositionRow key={p.asset.id} p={p} metric={metric} onClick={() => onOpen(p.asset.id)} />
          ))}
          {!sorted.length && <p className="muted m-pad">Keine offenen Positionen.</p>}
        </div>

        {s.closed.length > 0 && (
          <>
            <button className="section-title as-btn m-fold" aria-expanded={showClosed} onClick={() => setShowClosed(!showClosed)}>
              Geschlossen <span className="count">{s.closed.length}</span>
              <span className={`chev${showClosed ? ' open' : ''}`}>
                <IconChevron />
              </span>
            </button>
            {showClosed && (
              <div className="m-list m-pane">
                {s.closed.map((p) => (
                  <button key={p.asset.id} className="pos-row" onClick={() => onOpen(p.asset.id)}>
                    <span className="pc-main">
                      <span className="pc-name">{p.asset.name}</span>
                      <span className="pc-sub">geschlossen {isoToDe(p.asset.closedAt ?? p.lastDate ?? '')}</span>
                    </span>
                    <span className="pc-right">
                      <span className="pc-value">
                        {p.missingBuys && <Warn text="Käufe fehlen?" />}
                        <Money value={p.realized + p.incomeNet - p.extraCosts} signed />
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Warn({ text }: { text: string }) {
  return <span className="dot warn" role="img" aria-label={text} />;
}

function PositionRow({ p, metric, onClick }: { p: Position; metric: Metric; onClick: () => void }) {
  const unit = p.asset.typ === 'anleihe' ? ' %' : ' €';
  const flag = p.priceIsFallback ? 'Kein aktueller Kurs' : p.missingBuys ? 'Käufe fehlen?' : '';
  const hasIncome = p.incomeNet + p.carriedIncome > 0;
  return (
    <button className="pos-row" onClick={onClick}>
      <span className="pc-main">
        <span className="pc-name">{p.asset.name}</span>
        <span className="pc-sub">
          {fmtQty(p.quantity)} {p.asset.kind === 'krypto' ? p.asset.symbol : p.asset.typ === 'anleihe' ? 'nominal' : 'Stk.'}
        </span>
      </span>
      <span className="pc-right">
        <span className="pc-value num">
          {flag && <Warn text={flag} />}
          {metric === 'wert' && fmtEur(p.marketValue)}
          {metric === 'gewinn' && <Money value={p.unrealized} signed />}
          {metric === 'kurs' && fmtPrice(hasIncome ? p.effAvgPrice : p.avgPrice, unit)}
          {metric === 'ertrag' && fmtEur(p.incomeNet)}
        </span>
        <span className="pc-delta">
          {(metric === 'wert' || metric === 'gewinn') && <Pct value={p.unrealizedPct} />}
          {metric === 'kurs' && <span className="muted">Kurs {fmtPrice(p.price, unit)}</span>}
          {metric === 'ertrag' && <span className="muted">{p.costBasis > 0 ? `${((p.incomeNet / p.costBasis) * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} % vom Einstand` : ''}</span>}
        </span>
      </span>
    </button>
  );
}
