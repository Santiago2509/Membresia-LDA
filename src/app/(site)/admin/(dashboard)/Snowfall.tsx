'use client';

import { useEffect, useState } from 'react';

const KEY = 'lda_admin_snow_off';

/** Temporada navideña: del 1 de diciembre al 6 de enero (Reyes). */
function isSeason(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

const ARMS = [0, 60, 120, 180, 240, 300];

/** Tres copos dibujados en vectores (6 brazos), sobre un lienzo de -50 a 50. */
function FlakeShapes() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <defs>
        {/* Copo con ramitas en V */}
        <symbol id="adm-flake-a" viewBox="-50 -50 100 100">
          <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            {ARMS.map((r) => (
              <g key={r} transform={`rotate(${r})`}>
                <path d="M0 0V-44" />
                <path d="M0 -18L-11 -29M0 -18L11 -29" />
                <path d="M0 -31L-8 -39M0 -31L8 -39" />
              </g>
            ))}
          </g>
        </symbol>
        {/* Copo con centro hexagonal y puntas de diamante */}
        <symbol id="adm-flake-b" viewBox="-50 -50 100 100">
          <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M0 -12L10.4 -6L10.4 6L0 12L-10.4 6L-10.4 -6Z" />
            {ARMS.map((r) => (
              <g key={r} transform={`rotate(${r})`}>
                <path d="M0 -12V-36" />
                <path d="M0 -24L-9 -31M0 -24L9 -31" />
                <path d="M0 -36L-6 -42L0 -48L6 -42Z" fill="currentColor" />
              </g>
            ))}
          </g>
        </symbol>
        {/* Copo con brazos gruesos y bolitas en las puntas */}
        <symbol id="adm-flake-c" viewBox="-50 -50 100 100">
          <g stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="currentColor">
            <circle r="8" stroke="none" />
            {ARMS.map((r) => (
              <g key={r} transform={`rotate(${r})`}>
                <path d="M0 0V-34" fill="none" />
                <path d="M0 -16L-10 -24M0 -16L10 -24" fill="none" />
                <circle cy="-43" r="5" stroke="none" />
              </g>
            ))}
          </g>
        </symbol>
      </defs>
    </svg>
  );
}

type Flake = { left: number; size: number; delay: number; duration: number; drift: number; spin: number; opacity: number; shape: 'a' | 'b' | 'c'; light: boolean };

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
    const count = window.innerWidth < 768 ? 18 : 36;
    const shapes = ['a', 'b', 'c'] as const;
    const list = Array.from({ length: count }, () => ({
      shape: shapes[Math.floor(Math.random() * 3)],
      left: Math.random() * 100,
      size: 12 + Math.random() * 22,
      delay: -Math.random() * 24,
      duration: 14 + Math.random() * 16,
      drift: (Math.random() - 0.5) * 140,
      spin: (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 240),
      opacity: 0.4 + Math.random() * 0.45,
      light: Math.random() < 0.35,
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
          <FlakeShapes />
          {flakes.map((f, i) => (
            <svg
              key={i}
              className={`adm-flake ${f.light ? 'adm-flake-light' : ''}`}
              width={f.size}
              height={f.size}
              style={{
                left: `${f.left}%`,
                opacity: f.opacity,
                animationDuration: `${f.duration}s`,
                animationDelay: `${f.delay}s`,
                ['--drift' as string]: `${f.drift}px`,
                ['--spin' as string]: `${f.spin}deg`,
              }}
            >
              <use href={`#adm-flake-${f.shape}`} />
            </svg>
          ))}
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        title={on ? 'Apagar la nieve' : 'Encender la nieve'}
        aria-label={on ? 'Apagar la nieve' : 'Encender la nieve'}
        className={`fixed bottom-4 right-4 z-30 flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_6px_18px_rgba(11,31,58,0.15)] backdrop-blur transition-all hover:scale-110 ${
          on ? 'border-white/60 bg-[#133a73] text-white' : 'border-outline-variant bg-white/90 text-[#133a73]/50'
        }`}
      >
        <svg width="20" height="20" aria-hidden>
          <use href="#adm-flake-a" />
        </svg>
        {!on && <FlakeShapes />}
      </button>
    </>
  );
}
