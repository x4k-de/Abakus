// Welche Ansicht auf dem Handy: die mobile (Standard) oder die klassische. Breite Bildschirme zeigen immer die klassische.

import { useSyncExternalStore } from 'react';

export type PhoneView = 'mobil' | 'klassisch';

const KEY = 'abakus-ansicht';
const EVENT = 'abakus-ansicht';
/** Handy hochkant, dazu Handy quer (flach und mit Touch), damit Drehen die Ansicht nicht wechselt */
const PHONE = '(max-width: 799px), (max-height: 500px) and (pointer: coarse)';

let memory: PhoneView = 'mobil';

export function getPhoneView(): PhoneView {
  try {
    return localStorage.getItem(KEY) === 'klassisch' ? 'klassisch' : 'mobil';
  } catch {
    return memory;
  }
}

export function setPhoneView(v: PhoneView): void {
  memory = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* ohne Speicher gilt die Wahl bis zum Schließen */
  }
  // In den Einstellungen bleiben: beide Ansichten verstehen „#mehr“
  history.replaceState(null, '', '#mehr');
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener('change', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    mq.removeEventListener('change', cb);
    window.removeEventListener(EVENT, cb);
  };
}

export const useIsPhone = () => useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);
export const usePhoneView = () => useSyncExternalStore(subscribe, getPhoneView);
