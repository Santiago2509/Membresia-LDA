'use client';

import { useEffect, useState } from 'react';

const KEY = 'lda_admin_snow_off';

/** Temporada navideña: del 1 de diciembre al 6 de enero (Reyes). */
function isSeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

type Flake = { left: number; size: number; delay: number; duration: number; drift: number; opacity: number; blur: boolean; star: boolean };

/**
 * Copos de nieve de fondo en el panel durante la temporada navideña.
 * No bloquean clics, quedan detrás del contenido, se pueden apagar con el botón ❄
 * (se recuerda en este navegador) y no aparecen si el equipo pide reducir el movimiento.
 */
export function Snowfall() {
  const [flakes, setFlakes] = useState<Flake[]>([]);
  const [on, setOn] = useState(false);
  const [season, setSeason] = useState(false);

  useEffect(() => {
    if (!isSeason() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let off = false;
    try { off = localStorage.getItem(KEY) === '1'; } catch {}
    const count = window.innerWidth < 768 ? 24 : 50;
    const list = Array.from({ length: count }, () => ({
      star: Math.random() < 0.4,
      left: Math.random() * 100,
      size: 5 + Math.random() * 9,
      delay: -Math.random() * 20,
      duration: 12 + Math.random() * 14,
      drift: (Math.random() - 0.5) * 120,
      opacity: 0.45 + Math.random() * 0.45,
      blur: Math.random() < 0.3,
    }));
    // Se arma después de cargar la página para que cada visita tenga su propia nevada
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFlakes(list);
    setSeason(true);
    setOn(!off);
  }, []);

  if (!season) return null;

  const toggle = () => {
    setOn((v) => {
      try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {}
      return !v;
    });
  };

  return (
    <>
      {on && (
        <div aria-hidden className="adm-snow pointer-events-none fixed inset-0 z-[5] overflow-hidden">
          {flakes.map((f, i) => (
            <span
              key={i}
              className={f.star ? 'adm-flake adm-flake-star' : 'adm-flake'}
              style={{
                left: `${f.left}%`,
                width: f.star ? undefined : f.size,
                height: f.star ? undefined : f.size,
                fontSize: f.star ? f.size * 1.9 : undefined,
                opacity: f.opacity,
                filter: f.blur ? 'blur(1.5px)' : undefined,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ['--drift' as string]: `${f.drift}px`,
              }}
            >
              {f.star ? '❄' : null}
            </span>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        title={on ? 'Apagar la nieve' : 'Encender la nieve'}
        aria-label={on ? 'Apagar la nieve' : 'Encender la nieve'}
        className={`fixed bottom-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border text-[18px] shadow-[0_6px_18px_rgba(11,31,58,0.15)] backdrop-blur transition-all hover:scale-110 ${
          on ? 'border-white/60 bg-[#133a73] text-white' : 'border-outline-variant bg-white/90 text-[#133a73]/60'
        }`}
      >
        ❄
      </button>
    </>
  );
}
