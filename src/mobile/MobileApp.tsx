// Mobile Ansicht: vier Reiter; Position, Import und Einstellungen schieben sich als eigene Seite darüber.
// Entwurf und Begründung: MOBILE-DESIGN.md

import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookingEditor } from '../components/BookingEditor';
import { IconCrypto, IconDepot, IconList, IconResult } from '../components/icons';
import { computeSummary } from '../lib/calc';
import type { AppData } from '../lib/hooks';
import { todayIso } from '../lib/num';
import type { AssetKind, Booking } from '../lib/types';
import { ImportPage } from '../pages/ImportPage';
import { SettingsPage } from '../pages/SettingsPage';
import { BookingsScreen } from './BookingsScreen';
import { DepotScreen } from './DepotScreen';
import './mobile.css';
import { formatRoute, parseRoute, type Route, type Tab } from './nav';
import { PushScreen } from './parts';
import { PositionScreen } from './PositionScreen';
import { ResultScreen } from './ResultScreen';

const TAB_ITEMS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'depot', label: 'Depot', icon: <IconDepot /> },
  { id: 'krypto', label: 'Krypto', icon: <IconCrypto /> },
  { id: 'buchungen', label: 'Buchungen', icon: <IconList /> },
  { id: 'auswertung', label: 'Auswertung', icon: <IconResult /> },
];

export function MobileApp({ data }: { data: AppData }) {
  const today = todayIso();
  const [route, setRoute] = useState<Route>(() => parseRoute(location.hash));
  const [edit, setEdit] = useState<{ booking?: Booking; assetId?: string } | null>(null);
  const [resultKind, setResultKind] = useState<AssetKind>('wertpapier');
  const scroll = useRef<Partial<Record<Tab, number>>>({});

  const { assets, bookings, settings } = data;
  const depot = useMemo(() => computeSummary(assets, bookings, settings, 'wertpapier', today), [data, today]); // eslint-disable-line react-hooks/exhaustive-deps
  const krypto = useMemo(() => computeSummary(assets, bookings, settings, 'krypto', today), [data, today]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onPop = () => {
      setEdit(null);
      setRoute(parseRoute(location.hash));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Jeder Reiter merkt sich seine Scrollposition
  useLayoutEffect(() => {
    window.scrollTo(0, scroll.current[route.tab] ?? 0);
  }, [route.tab]);

  const goTab = (tab: Tab) => {
    if (tab === route.tab && !route.screen) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    scroll.current[route.tab] = window.scrollY;
    history.replaceState(null, '', formatRoute({ tab }));
    setRoute({ tab });
  };
  const push = (screen: string) => {
    const next = { tab: route.tab, screen };
    history.pushState({ pushed: true }, '', formatRoute(next));
    setRoute(next);
  };
  const back = () => {
    // Direkt aufgerufene Seite (Lesezeichen): kein Verlauf vorhanden, deshalb zum Reiter wechseln
    if ((history.state as { pushed?: boolean } | null)?.pushed) history.back();
    else goTab(route.tab);
  };

  const { tab, screen } = route;
  const all = [...depot.positions, ...depot.closed, ...krypto.positions, ...krypto.closed];
  const position = screen ? all.find((p) => p.asset.id === screen) : undefined;
  const covered = !!position || screen === 'import' || screen === 'mehr';

  return (
    <div className="m-app">
      <div inert={covered || !!edit}>
        <main>
          {(tab === 'depot' || tab === 'krypto') && (
            <DepotScreen
              key={tab}
              kind={tab === 'krypto' ? 'krypto' : 'wertpapier'}
              summary={tab === 'krypto' ? krypto : depot}
              loaded={data.loaded}
              onOpen={push}
              onImport={() => push('import')}
              onSettings={() => push('mehr')}
              onResult={() => {
                setResultKind(tab === 'krypto' ? 'krypto' : 'wertpapier');
                goTab('auswertung');
              }}
            />
          )}
          {tab === 'buchungen' && <BookingsScreen data={data} onImport={() => push('import')} onEdit={(booking) => setEdit({ booking })} />}
          {tab === 'auswertung' && (
            <ResultScreen kind={resultKind} onKind={setResultKind} summary={resultKind === 'krypto' ? krypto : depot} loaded={data.loaded} feesInCost={settings.gebuehrenImEinstand} />
          )}
        </main>
        <nav className="tabbar m-tabbar" aria-label="Bereiche">
          {TAB_ITEMS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => goTab(t.id)}>
              <span className="ti">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div inert={!!edit}>
        {position && (
          <PositionScreen
            key={position.asset.id}
            position={position}
            bookings={bookings.filter((b) => b.assetId === position.asset.id)}
            assets={assets}
            onBack={back}
            onEditBooking={(booking) => setEdit({ booking })}
            onAddBooking={(assetId) => setEdit({ assetId })}
          />
        )}
        {screen === 'import' && (
          <PushScreen title="Import" onBack={back}>
            <ImportPage onDone={() => goTab('depot')} />
          </PushScreen>
        )}
        {screen === 'mehr' && (
          <PushScreen title="Einstellungen" onBack={back}>
            <SettingsPage data={data} />
          </PushScreen>
        )}
      </div>

      {edit && (
        <BookingEditor
          booking={edit.booking}
          defaultAssetId={edit.assetId}
          assets={assets}
          defaultKind={tab === 'krypto' ? 'krypto' : 'wertpapier'}
          onClose={() => setEdit(null)}
        />
      )}
    </div>
  );
}
