import { useState } from 'react';
import { Empty, Money } from '../components/ui';
import type { Summary, YearRow } from '../lib/calc';
import { fmtEur } from '../lib/num';
import type { AssetKind } from '../lib/types';
import { BigMoney, Seg } from './parts';

type YearMetric = 'incomeNet' | 'invested' | 'fees';

interface Props {
  kind: AssetKind;
  onKind: (k: AssetKind) => void;
  summary: Summary;
  loaded: boolean;
  feesInCost: boolean;
}

/** Auswertung: Woraus setzt sich das Gesamtergebnis zusammen, und wie lief jedes Jahr? */
export function ResultScreen({ kind, onKind, summary: s, loaded, feesInCost }: Props) {
  const isCrypto = kind === 'krypto';
  const has = s.positions.length > 0 || s.closed.length > 0;
  return (
    <>
      <header className="m-top">
        <h1>Auswertung</h1>
      </header>
      <div className="m-body">
        <Seg
          label="Bereich"
          options={[
            ['wertpapier', 'Wertpapiere'],
            ['krypto', 'Krypto'],
          ]}
          value={kind}
          onChange={onKind}
        />
        {loaded && !has && <Empty title="Noch keine Auswertung">Sobald Buchungen da sind, steht hier dein Ergebnis.</Empty>}
        {has && (
          <>
            <section className="m-result">
              <h2>Gesamtergebnis</h2>
              <BigMoney value={s.total} max={52} />
            </section>
            <ul className="m-kv m-sum">
              <li>
                <span>Kursgewinn</span>
                <Money value={s.unrealized} signed />
              </li>
              <li>
                <span>Realisiert</span>
                <Money value={s.realized} signed />
              </li>
              {!isCrypto && (
                <li>
                  <span>Dividenden und Zinsen</span>
                  <Money value={s.incomeNet} signed />
                </li>
              )}
              <li>
                <span>{feesInCost ? 'Kosten außerhalb des Einstands' : 'Gebühren und Steuern'}</span>
                <Money value={-s.extraCosts} signed />
              </li>
              {!isCrypto && (
                <li>
                  <span>Gebührenerstattung</span>
                  <Money value={s.refund} signed />
                </li>
              )}
            </ul>
            <ul className="m-kv">
              <li>
                <span>Einstand</span>
                <Money value={s.costBasis} />
              </li>
              <li>
                <span>{isCrypto ? 'Gebühren' : 'Gebühren netto'}</span>
                <Money value={s.fees - s.refund} />
              </li>
            </ul>
            {!isCrypto && s.years.length > 0 && <Years years={s.years} />}
          </>
        )}
      </div>
    </>
  );
}

function Years({ years }: { years: YearRow[] }) {
  const [metric, setMetric] = useState<YearMetric>('incomeNet');
  const [selected, setSelected] = useState<string>();
  const y = years.find((r) => r.year === selected) ?? years[0];
  const max = Math.max(...years.map((r) => r[metric]), 0.01);
  const old = [...years].reverse();
  return (
    <section>
      <h2 className="m-h2">Nach Jahren</h2>
      <Seg
        label="Kennzahl je Jahr"
        options={[
          ['incomeNet', 'Erträge'],
          ['invested', 'Investiert'],
          ['fees', 'Gebühren'],
        ]}
        value={metric}
        onChange={setMetric}
      />
      <div className="m-bars" role="group" aria-label="Jahr wählen">
        {old.map((r) => (
          <button key={r.year} className={r.year === y.year ? 'on' : ''} aria-pressed={r.year === y.year} aria-label={`${r.year}: ${fmtEur(r[metric])}`} onClick={() => setSelected(r.year)}>
            <span className="m-col">
              <i style={{ height: `${(Math.max(0, r[metric]) / max) * 100}%` }} />
            </span>
            <span>{old.length > 7 ? `’${r.year.slice(2)}` : r.year}</span>
          </button>
        ))}
      </div>
      <ul className="m-kv" aria-live="polite">
        <li className="m-year">
          <span>{y.year}</span>
        </li>
        <li>
          <span>Investiert</span>
          <Money value={y.invested} />
        </li>
        <li>
          <span>Erträge</span>
          <Money value={y.incomeNet} />
        </li>
        <li>
          <span>Realisiert</span>
          <Money value={y.realized} signed />
        </li>
        <li>
          <span>Gebühren</span>
          <Money value={y.fees} />
        </li>
        <li>
          <span>Erstattung{y.refundIsOverride ? ' (angepasst)' : ''}</span>
          <Money value={y.refund} />
        </li>
        <li>
          <span>Gebühren netto</span>
          <Money value={y.fees - y.refund} />
        </li>
      </ul>
    </section>
  );
}
