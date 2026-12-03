'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { OPEN_EVENT, isPrivatePath, parseConsent, readConsentRaw, saveConsent, subscribeConsent } from '@/lib/consent';

/** Aviso de cookies: el visitante decide si permite estadísticas y publicidad. */
export function CookieBanner() {
  const pathname = usePathname();
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => 'ssr');
  const consent = parseConsent(raw === 'ssr' ? '' : raw);
  const [forced, setForced] = useState(false);
  const [custom, setCustom] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(true);

  useEffect(() => {
    const open = () => {
      const current = parseConsent(readConsentRaw());
      setAnalytics(current ? current.analytics : true);
      setMarketing(current ? current.marketing : true);
      setCustom(true);
      setForced(true);
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (raw === 'ssr' || isPrivatePath(pathname)) return null;
  if (consent && !forced) return null;

  const decide = (a: boolean, m: boolean) => {
    saveConsent(a, m);
    setForced(false);
    setCustom(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-[70] p-3 sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-[440px] sm:p-0"
    >
      <div className="rounded-2xl bg-white p-5 text-[15px] leading-relaxed text-body shadow-[0_18px_50px_rgb(11_31_58/0.22)] ring-1 ring-ink/10">
        <p className="font-semibold text-ink">Tu privacidad nos importa</p>
        <p className="mt-1.5">
          Usamos cookies necesarias para que la página funcione y, si nos lo permites, cookies para medir las visitas y saber
          qué anuncios funcionan.{' '}
          <Link href="/politica-de-privacidad" className="font-semibold text-brand underline underline-offset-2">
            Más información
          </Link>
        </p>

        {custom && (
          <div className="mt-4 space-y-3 rounded-xl bg-paper p-4 text-sm">
            <label className="flex items-start gap-3 opacity-70">
              <input type="checkbox" checked disabled className="mt-1" />
              <span><strong className="text-ink">Necesarias.</strong> Inicio de sesión, seguridad y tus preferencias. Siempre activas.</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="mt-1" />
              <span><strong className="text-ink">Estadísticas.</strong> Cuántas personas visitan cada página y cómo la usan (incluye grabaciones anónimas de la navegación, sin lo que escribes).</span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-1" />
              <span><strong className="text-ink">Publicidad.</strong> Meta (Facebook, Instagram) y Google, para medir y mejorar los anuncios.</span>
            </label>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {custom ? (
            <button type="button" onClick={() => decide(analytics, marketing)} className="h-11 flex-1 rounded-full bg-ink px-5 font-semibold text-white">
              Guardar preferencias
            </button>
          ) : (
            <>
              <button type="button" onClick={() => decide(true, true)} className="h-11 flex-1 rounded-full bg-ink px-5 font-semibold text-white">
                Aceptar
              </button>
              <button type="button" onClick={() => decide(false, false)} className="h-11 flex-1 rounded-full border border-ink/20 px-5 font-semibold text-ink">
                Solo necesarias
              </button>
              <button type="button" onClick={() => setCustom(true)} className="h-11 w-full text-sm font-semibold text-body underline underline-offset-2">
                Configurar
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
