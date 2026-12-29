import { useEffect, useRef, useState } from 'react';
import type { Position } from './calc';
import { todayIso } from './num';
import { updatePrices } from './prices';
import type { AssetKind } from './types';

/** Kurse laden: per Knopf und einmal automatisch beim Öffnen, wenn ein Kurs nicht von heute ist. */
export function usePriceRefresh(kind: AssetKind, positions: Position[], loaded: boolean) {
  const today = todayIso();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const refresh = async (auto = false) => {
    setBusy(true);
    if (!auto) setMsg('');
    try {
      const open = positions.map((p) => p.asset).filter((a) => !auto || a.priceSource !== 'manuell');
      const r = await updatePrices(kind, open);
      setMsg(auto && !r.updated ? '' : `${r.updated} Kurse aktualisiert`);
    } catch (e) {
      setMsg(auto ? 'Kurse konnten nicht automatisch geladen werden (offline?)' : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Beim Öffnen automatisch aktualisieren, wenn ein Kurs nicht von heute ist (einmal je Sitzung und Reiter)
  const autoDone = useRef(false);
  useEffect(() => {
    if (!loaded || autoDone.current || !positions.length) return;
    autoDone.current = true;
    if (positions.some((p) => p.asset.priceSource !== 'manuell' && p.asset.priceDate !== today)) void refresh(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, positions.length]);

  return { busy, msg, refresh };
}
