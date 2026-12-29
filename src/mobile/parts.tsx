import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { IconBack } from '../components/icons';
import { fmtEur } from '../lib/num';

/** Großer Betrag, der immer in eine Zeile passt: Die Schrift richtet sich nach Kartenbreite und Stellenzahl. */
export function BigMoney({ value, max = 46 }: { value: number | undefined; max?: number }) {
  const text = fmtEur(value);
  const cut = text.lastIndexOf(',');
  const main = cut > 0 ? text.slice(0, cut) : text;
  const cents = cut > 0 ? text.slice(cut) : '';
  const digits = main.replace(/\D/g, '').length;
  // Breite in em: Ziffern, Punkte/Vorzeichen und der kleinere Cent-Teil
  const em = digits * 0.62 + (main.length - digits) * 0.36 + (cents ? 1.6 : 0);
  return (
    <div className="m-big" style={{ '--em': em, '--max': `${max}px` } as CSSProperties}>
      <span className="num">
        {main}
        {cents && <small>{cents}</small>}
      </span>
    </div>
  );
}

/** Feine, fließende Höhenlinien im matten Kartenteil (Vorlage: Glas-Karte) */
function Contours() {
  return (
    <svg className="m-contours" viewBox="0 0 360 130" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} d={`M${96 + i * 19} -4 C${70 + i * 17} ${34 + i} ${168 + i * 9} ${52 + i * 2} ${104 + i * 15} ${84 + i} S${30 + i * 22} 118 ${20 + i * 23} 134`} />
      ))}
    </svg>
  );
}

/** Große, matte Formen im Glas wie auf der Vorlage, hier als Perlen eines Abakus */
function Beads() {
  return (
    <svg className="m-beads" viewBox="0 0 200 64" aria-hidden="true">
      <rect y="30" width="200" height="4" rx="2" />
      <circle cx="42" cy="32" r="25" />
      <circle cx="100" cy="32" r="25" />
      <circle cx="172" cy="32" r="25" />
    </svg>
  );
}

export interface GlassValue {
  label: string;
  value: ReactNode;
}

/** Karte aus zwei Teilen: oben matt mit Hauptwert, darunter von der Leuchtnaht erhelltes Milchglas. */
export function HeroCard({ label, value, left, right, action, onGlass, glassLabel }: { label: ReactNode; value: number | undefined; left: GlassValue; right: GlassValue; action?: ReactNode; onGlass?: () => void; glassLabel?: string }) {
  const glass = (
    <>
      <Beads />
      <span>
        <span className="hero-k">{left.label}</span>
        <span className="hero-v">{left.value}</span>
      </span>
      <span className="right">
        <span className="hero-k">{right.label}</span>
        <span className="hero-v">{right.value}</span>
      </span>
    </>
  );
  return (
    <section className="m-card">
      <div className="m-matte">
        <Contours />
        <div className="hero-top">
          <div className="hero-label">{label}</div>
          {action}
        </div>
        <BigMoney value={value} />
      </div>
      <i className="m-seam" aria-hidden="true" />
      {onGlass ? (
        <button className="m-glass" onClick={onGlass} aria-label={glassLabel}>
          {glass}
        </button>
      ) : (
        <div className="m-glass">{glass}</div>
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
