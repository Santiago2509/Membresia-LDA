'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { isPrivatePath } from '@/lib/consent';

export const IGNORE_KEY = 'lda_ignore_stats';

function send(payload: Record<string, string>) {
  try {
    if (localStorage.getItem(IGNORE_KEY) === '1') return;
  } catch {}
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon && navigator.sendBeacon('/api/e', new Blob([body], { type: 'application/json' }))) return;
  } catch {}
  fetch('/api/e', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
}

/**
 * Estadísticas propias: páginas vistas y clics en WhatsApp o en la suscripción.
 * No usa cookies ni guarda datos personales; nunca en el aula, los pagos ni el panel.
 */
export function SiteAnalytics() {
  const pathname = usePathname();
  const firstLoad = useRef(true);

  useEffect(() => {
    if (isPrivatePath(pathname)) return;
    const first = firstLoad.current;
    firstLoad.current = false;
    send({ type: 'pageview', path: pathname, q: location.search, ref: first ? document.referrer : '' });
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (isPrivatePath(location.pathname)) return;
      const a = (e.target as HTMLElement | null)?.closest?.('a');
      if (!a?.href) return;
      const type = /(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)/i.test(a.href)
        ? 'whatsapp'
        : /epayco\.co|\/checkout(\/|$|\?)/i.test(a.href)
          ? 'subscribe'
          : null;
      if (type) send({ type, path: location.pathname, q: location.search, target: (a.textContent || '').trim().slice(0, 80) || a.href.slice(0, 120) });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
}

/** Marca este navegador para que sus visitas no cuenten (se usa en el panel de administración). */
export function IgnoreThisBrowser() {
  useEffect(() => {
    try {
      localStorage.setItem(IGNORE_KEY, '1');
    } catch {}
  }, []);
  return null;
}
