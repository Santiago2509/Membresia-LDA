'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { isPrivatePath, parseConsent, readConsentRaw, subscribeConsent } from '@/lib/consent';

interface Tracking {
  metaPixelId: string;
  googleTagIds: string[];
}

type Win = Window & {
  fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
  _fbq?: unknown;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function addScript(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function loadMeta(id: string) {
  const w = window as Win;
  if (w.fbq) return;
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) (fbq.callMethod as (...a: unknown[]) => void)(...args);
    else fbq.queue!.push(args);
  } as NonNullable<Win['fbq']>;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  w.fbq = fbq;
  w._fbq = fbq;
  addScript('https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', id);
}

function loadGoogle(ids: string[]) {
  const w = window as Win;
  if (!ids.length || w.gtag) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = function (...args: unknown[]) {
    // gtag necesita el objeto "arguments" original
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
    void args;
  };
  w.gtag('js', new Date());
  for (const id of ids) w.gtag('config', id, { send_page_view: false });
  addScript(`https://www.googletagmanager.com/gtag/js?id=${ids[0]}`);
}

/**
 * Píxel de Meta y etiquetas de Google: solo se cargan si el visitante lo permitió en el
 * aviso de cookies, y nunca en el aula, los pagos ni el panel.
 * Además registra cada clic en un botón de WhatsApp como "contacto" (lo que importa en los anuncios).
 */
export function TrackingScripts() {
  const pathname = usePathname();
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => '');
  const consent = parseConsent(raw);
  const allowed = !!consent && (consent.analytics || consent.marketing) && !isPrivatePath(pathname);
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (!allowed || requested.current) return;
    requested.current = true;
    fetch('/api/tracking')
      .then((r) => (r.ok ? r.json() : null))
      .then((t: Tracking | null) => t && setTracking(t))
      .catch(() => {});
  }, [allowed]);

  // Carga los códigos y registra la página vista en cada cambio de página
  useEffect(() => {
    if (!allowed || !tracking || !consent) return;
    const w = window as Win;
    const googleIds = tracking.googleTagIds.filter((id) => (id.startsWith('AW-') ? consent.marketing : consent.analytics));
    if (consent.marketing && tracking.metaPixelId) {
      loadMeta(tracking.metaPixelId);
      w.fbq?.('track', 'PageView');
    }
    if (googleIds.length) {
      loadGoogle(googleIds);
      w.gtag?.('event', 'page_view', { page_path: pathname, page_location: location.href, page_title: document.title });
    }
  }, [allowed, tracking, consent?.analytics, consent?.marketing, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clics en WhatsApp = contacto
  useEffect(() => {
    if (!allowed) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a');
      if (!a || !/(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)/i.test(a.href)) return;
      const w = window as Win;
      w.fbq?.('track', 'Contact', { content_name: 'WhatsApp', content_category: location.pathname });
      w.gtag?.('event', 'whatsapp_click', { page_path: location.pathname });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [allowed]);

  return null;
}
