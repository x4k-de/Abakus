import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { IconBack } from '../components/icons';
import { Money, Pct } from '../components/ui';
import { fmtEur } from '../lib/num';

/** Großer Betrag, der immer in eine Zeile passt: Die Schrift richtet sich nach Kartenbreite und Stellenzahl. */
export function BigMoney({ value, max = 66 }: { value: number | undefined; max?: number }) {
  const text = fmtEur(value);
  const cut = text.lastIndexOf(',');
  const main = cut > 0 ? text.slice(0, cut) : text;
  const cents = cut > 0 ? text.slice(cut) : '';
  const digits = main.replace(/\D/g, '').length;
  // Breite in em: Ziffern, Punkte/Vorzeichen und der kleinere Cent-Teil
  const em = digits * 0.63 + (main.length - digits) * 0.36 + (cents ? 1.2 : 0);
  return (
    <div className="m-big" style={{ '--em': em, '--max': `${max}px` } as CSSProperties}>
      <span className="num">
        {main}
        {cents && <small>{cents}</small>}
      </span>
    </div>
  );
}

/** Glas-Karte mit Hauptwert; der leuchtende Teil führt bei Bedarf weiter (z. B. zur Auswertung). */
export function HeroCard({
  label,
  value,
  gain,
  gainPct,
  total,
  max,
  action,
  onGlass,
}: {
  label: ReactNode;
  value: number | undefined;
  gain: number | undefined;
  gainPct?: number;
  total: number | undefined;
  max?: number;
  action?: ReactNode;
  onGlass?: () => void;
}) {
  const glass = (
    <>
      <span>
        <span className="hero-k">Kursgewinn</span>
        <span className="hero-v">
          <Money value={gain} signed /> <Pct value={gainPct} />
        </span>
      </span>
      <span className="right">
        <span className="hero-k">Gesamtergebnis</span>
        <span className="hero-v">
          <Money value={total} signed />
        </span>
      </span>
    </>
  );
  return (
    <section className="hero m-hero">
      <div className="hero-top">
        <div className="hero-label">{label}</div>
        {action}
      </div>
      <BigMoney value={value} max={max} />
      {onGlass ? (
        <button className="hero-glass" onClick={onGlass} aria-label="Gesamtergebnis aufschlüsseln">
          {glass}
        </button>
      ) : (
        <div className="hero-glass">{glass}</div>
      )}
    </section>
  );
}

export function Seg<T extends string>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg m-seg" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} className={value === id ? 'on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Seite, die sich über den Reiter schiebt, mit eigenem Scrollbereich und Zurück-Knopf. */
export function PushScreen({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => head.current?.focus({ preventScroll: true }), []);
  return (
    <div className="m-screen">
      <header className="m-top m-top-push">
        <button className="m-icon" onClick={onBack} aria-label="Zurück">
          <IconBack />
        </button>
        <h1 ref={head} tabIndex={-1}>
          {title}
        </h1>
      </header>
      <div className="m-body">{children}</div>
    </div>
  );
}
