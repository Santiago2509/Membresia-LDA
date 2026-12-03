'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { isUntrackedPath } from '@/lib/consent';
import { IGNORE_KEY } from '@/components/SiteAnalytics';

export type HeatDevice = 'desktop' | 'tablet' | 'mobile';

export function deviceForWidth(w: number): HeatDevice {
  return w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
}

/** Ruta corta y estable hasta el elemento, para volver a ubicarlo en el panel. */
export function cssPath(el: Element): string {
  const parts: string[] = [];
  let node: Element | null = el;
  while (node && node.nodeType === 1 && node !== document.body && parts.length < 14) {
    const id = node.id;
    if (id && /^[A-Za-z][\w-]{1,40}$/.test(id) && !/\d{3,}|:r/.test(id)) {
      parts.unshift(`#${CSS.escape(id)}`);
      break;
    }
    const tag = node.tagName.toLowerCase();
    let index = 1;
    let sib = node.previousElementSibling;
    while (sib) {
      if (sib.tagName === node.tagName) index++;
      sib = sib.previousElementSibling;
    }
    parts.unshift(`${tag}:nth-of-type(${index})`);
    node = node.parentElement;
  }
  if (parts.length && !parts[0].startsWith('#')) parts.unshift('body');
  return parts.join(' > ');
}

const pageHeight = () => Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0);

/**
 * Mapas de calor: guarda dónde hace clic la gente y hasta dónde baja en cada página.
 * Anónimo y sin cookies. Nunca en el perfil, los pagos, el inicio de sesión ni el panel.
 */
export function HeatmapTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (isUntrackedPath(pathname) || window.top !== window) return;
    try {
      if (localStorage.getItem(IGNORE_KEY) === '1') return;
    } catch {}

    const device = deviceForWidth(window.innerWidth);
    const clicks: Record<string, unknown>[] = [];
    let depth = window.scrollY + window.innerHeight;
    let depthSent = false;

    const onScroll = () => {
      depth = Math.max(depth, window.scrollY + window.innerHeight);
    };
    const onClick = (e: MouseEvent) => {
      if (clicks.length >= 60) flush();
      const target = e.target as Element | null;
      if (!target || !(target instanceof Element)) return;
      const el = target.closest('a,button,summary,label,[role="button"]') || target;
      const rect = el.getBoundingClientRect();
      const docW = document.documentElement.clientWidth || window.innerWidth;
      clicks.push({
        s: cssPath(el),
        rx: rect.width ? (e.clientX - rect.left) / rect.width : null,
        ry: rect.height ? (e.clientY - rect.top) / rect.height : null,
        x: e.pageX / docW,
        y: e.pageY,
        l: (el.getAttribute('aria-label') || (el as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) || el.tagName.toLowerCase(),
      });
    };
    // Envía los clics pendientes; la profundidad de scroll, una sola vez por página vista
    const flush = () => {
      if (depthSent && clicks.length === 0) return;
      const body = JSON.stringify({
        path: pathname,
        device,
        w: document.documentElement.clientWidth,
        h: pageHeight(),
        depth: depthSent ? undefined : depth,
        clicks: clicks.splice(0, clicks.length),
      });
      depthSent = true;
      try {
        if (navigator.sendBeacon?.('/api/h', new Blob([body], { type: 'application/json' }))) return;
      } catch {}
      fetch('/api/h', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    };
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      // Navegación dentro del sitio: se envía lo de la página que se deja
      flush();
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [pathname]);

  return null;
}
