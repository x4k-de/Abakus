// Navigation der mobilen Ansicht über die Adresse (#reiter/seite), damit Zurück-Wischen und Lesezeichen funktionieren.

export const TABS = ['depot', 'krypto', 'buchungen', 'auswertung'] as const;
export type Tab = (typeof TABS)[number];

export interface Route {
  tab: Tab;
  /** Seite über dem Reiter: 'import', 'mehr' oder die Kennung einer Position */
  screen?: string;
}

/** Alte Adressen der klassischen Ansicht (#import, #mehr) bleiben gültig. */
export function parseRoute(hash: string): Route {
  const [head, ...rest] = hash.replace(/^#/, '').split('/');
  if (head === 'import') return { tab: 'buchungen', screen: 'import' };
  if (head === 'mehr') return { tab: 'depot', screen: 'mehr' };
  const tab = TABS.find((t) => t === head);
  if (!tab) return { tab: 'depot' };
  let screen = rest.join('/');
  try {
    screen = decodeURIComponent(screen);
  } catch {
    screen = '';
  }
  return screen ? { tab, screen } : { tab };
}

export function formatRoute(r: Route): string {
  return `#${r.tab}${r.screen ? `/${encodeURIComponent(r.screen)}` : ''}`;
}
