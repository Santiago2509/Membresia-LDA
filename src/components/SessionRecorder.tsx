'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { isUntrackedPath, parseConsent, readConsentRaw, subscribeConsent } from '@/lib/consent';
import { IGNORE_KEY } from '@/components/SiteAnalytics';
import { deviceForWidth } from '@/components/HeatmapTracker';

const STORE = 'lda_rec';
/** Si la persona vuelve a la pestaña después de esto, empieza una grabación nueva. */
const IDLE_MS = 30 * 60 * 1000;
const MAX_MS = 30 * 60 * 1000;
const MAX_CHUNKS = 400;
const FLUSH_MS = 5000;
const BEACON_LIMIT = 60000;

interface RecState { id: string; seq: number; start: number; last: number }

function loadState(): RecState {
  const now = Date.now();
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE) || 'null') as RecState | null;
    if (s && s.id && now - s.last < IDLE_MS && now - s.start < MAX_MS) return s;
  } catch {}
  return { id: crypto.randomUUID(), seq: 0, start: now, last: now };
}

function saveState(s: RecState) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(s));
  } catch {}
}

type StopFn = () => void;

/**
 * Grabación de sesión (como un video de cómo navegó la persona) para mejorar la página.
 * Solo con permiso de cookies de estadísticas; lo que se escribe en los campos se oculta.
 * Nunca graba el perfil del miembro, los pagos, el inicio de sesión ni el panel; en el aula
 * se oculta el nombre del miembro.
 */
export function SessionRecorder() {
  const pathname = usePathname();
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => '');
  const allowedByConsent = parseConsent(raw)?.analytics === true;
  const pathRef = useRef(pathname);
  const firstVisit = useRef(true);

  const active = allowedByConsent && !isUntrackedPath(pathname);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (!active || typeof window === 'undefined' || window.top !== window) return;
    try {
      if (localStorage.getItem(IGNORE_KEY) === '1') return;
    } catch {}
    if (!('randomUUID' in crypto)) return;

    let state = loadState();
    if (state.seq >= MAX_CHUNKS) return;
    let buffer: unknown[] = [];
    let clicks = 0;
    let whatsapp = false;
    let stopped = false;
    let stopRecord: StopFn | undefined;
    const includeSource = state.seq === 0 && firstVisit.current;
    firstVisit.current = false;

    const send = (useBeacon: boolean) => {
      if (buffer.length === 0) return;
      const now = Date.now();
      if (state.seq >= MAX_CHUNKS || now - state.start > MAX_MS) {
        buffer = [];
        finish();
        return;
      }
      const payload: Record<string, unknown> = {
        id: state.id,
        seq: state.seq,
        path: pathRef.current,
        device: deviceForWidth(window.innerWidth),
        w: window.innerWidth,
        h: window.innerHeight,
        clicks,
        wa: whatsapp,
        events: buffer,
      };
      if (state.seq === 0 && includeSource) {
        payload.q = location.search;
        payload.ref = document.referrer;
      }
      buffer = [];
      clicks = 0;
      whatsapp = false;
      state = { ...state, seq: state.seq + 1, last: now };
      saveState(state);
      const body = JSON.stringify(payload);
      const small = body.length < BEACON_LIMIT;
      if (useBeacon && small) {
        try {
          if (navigator.sendBeacon('/api/r', new Blob([body], { type: 'application/json' }))) return;
        } catch {}
      }
      fetch('/api/r', { method: 'POST', body, keepalive: useBeacon && small, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    };

    const onClick = (e: MouseEvent) => {
      clicks++;
      const a = (e.target as Element | null)?.closest?.('a');
      if (a && /(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)/i.test(a.href)) whatsapp = true;
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') send(true);
    };

    const timer = window.setInterval(() => send(false), FLUSH_MS);
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);

    function finish() {
      if (stopped) return;
      stopped = true;
      stopRecord?.();
      window.clearInterval(timer);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
    }

    // La librería de grabación solo se descarga para quien dio permiso
    import('rrweb')
      .then(({ record }) => {
        if (stopped) return;
        stopRecord = record({
          emit(event) {
            buffer.push(event);
            if (buffer.length >= 400) send(false);
          },
          maskAllInputs: true,
          blockClass: 'lda-no-rec',
          maskTextClass: 'lda-mask',
          slimDOMOptions: 'all',
          recordCanvas: false,
          collectFonts: false,
          sampling: { mousemove: 100, scroll: 150, input: 'last', media: 800 },
        }) as StopFn | undefined;
      })
      .catch(() => finish());

    return () => {
      // Al pasar a una página privada (perfil, pagos…) o retirar el permiso: se envía lo pendiente y se detiene
      send(false);
      finish();
    };
  }, [active]);

  return null;
}
