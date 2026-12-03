'use client';

/** Preferencias de cookies del visitante (Ley 1581 de 2012). */
export interface Consent {
  /** Estadísticas (Google Analytics y, más adelante, las estadísticas propias). */
  analytics: boolean;
  /** Publicidad (píxel de Meta, Google Ads). */
  marketing: boolean;
  at: string;
  v: 1;
}

const COOKIE = 'lda_consent';
const EVENT = 'lda-consent';
export const OPEN_EVENT = 'lda-open-cookies';

export function readConsentRaw(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.split('; ').find((c) => c.startsWith(COOKIE + '='));
  return match ? match.slice(COOKIE.length + 1) : '';
}

export function parseConsent(raw: string): Consent | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(decodeURIComponent(raw));
    if (c && c.v === 1) return { analytics: !!c.analytics, marketing: !!c.marketing, at: String(c.at || ''), v: 1 };
  } catch {}
  return null;
}

export function saveConsent(analytics: boolean, marketing: boolean) {
  const previous = parseConsent(readConsentRaw());
  const value: Consent = { analytics, marketing, at: new Date().toISOString(), v: 1 };
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${60 * 60 * 24 * 180}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
  // Si retiró un permiso que había dado, se recarga para descargar los códigos ya cargados.
  if (previous && ((previous.analytics && !analytics) || (previous.marketing && !marketing))) {
    for (const name of ['_fbp', '_fbc', '_ga', '_gid', '_gcl_au']) {
      document.cookie = `${name}=; Max-Age=0; Path=/`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=.${location.hostname.replace(/^www\./, '')}`;
    }
    location.reload();
  }
}

export function subscribeConsent(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Páginas donde nunca hay mapas de calor ni grabaciones: panel, pagos, inicio de sesión,
 * contraseña y el perfil del miembro (correo y datos de la cuenta). El resto del aula sí,
 * con el nombre del miembro oculto en las grabaciones.
 */
export function isUntrackedPath(pathname: string): boolean {
  return /^\/(admin|checkout|login|restablecer|api)(\/|$)|^\/aula\/perfil(\/|$)/.test(pathname);
}

/** Páginas donde nunca se carga publicidad ni estadísticas, ni se muestra el aviso. */
export function isPrivatePath(pathname: string): boolean {
  return /^\/(admin|aula|checkout|login|restablecer|api)(\/|$)/.test(pathname);
}
