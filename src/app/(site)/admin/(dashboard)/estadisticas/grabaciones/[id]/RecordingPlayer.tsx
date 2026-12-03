'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import 'rrweb-player/dist/style.css';

/** Reproduce una grabación con controles (play, pausa, velocidad, saltar pausas). */
export function RecordingPlayer({ id, width, height }: { id: string; width: number; height: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [deleting, setDeleting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let player: { $destroy?: () => void } | null = null;
    (async () => {
      try {
        const res = await fetch(`/api/admin/recordings/${id}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const { events } = (await res.json()) as { events: { type: number; timestamp: number }[] };
        if (cancelled) return;
        // Se necesita al menos una foto completa de la página (tipo 2) para reproducir
        if (!events?.length || !events.some((e) => e.type === 2)) {
          setState('empty');
          return;
        }
        const { default: Player } = await import('rrweb-player');
        const box = boxRef.current;
        if (!box || cancelled) return;
        box.innerHTML = '';
        const w = Math.min(box.clientWidth, 1100);
        const h = Math.min(Math.round(w * (height / Math.max(width, 1))), Math.round(window.innerHeight * 0.72));
        player = new Player({
          target: box,
          props: {
            events: events as never,
            width: w,
            height: h,
            autoPlay: true,
            skipInactive: true,
            showController: true,
            speedOption: [1, 2, 4, 8],
            mouseTail: { strokeStyle: '#ff2a2a', lineWidth: 2, duration: 600 },
          },
        }) as unknown as { $destroy?: () => void };
        setState('ready');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => {
      cancelled = true;
      player?.$destroy?.();
    };
  }, [id, width, height]);

  const remove = async () => {
    if (!confirm('¿Borrar esta grabación? No se puede deshacer.')) return;
    setDeleting(true);
    await fetch(`/api/admin/recordings/${id}`, { method: 'DELETE' });
    router.push('/admin/estadisticas/grabaciones');
    router.refresh();
  };

  return (
    <div className="min-w-0 space-y-3">
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white p-2">
        <div ref={boxRef} className="w-full" />
        {state === 'loading' && <p className="p-10 text-center text-sm text-neutral-500">Cargando la grabación…</p>}
        {state === 'empty' && <p className="p-10 text-center text-sm text-neutral-500">Esta grabación quedó vacía (la persona salió antes de que cargara la página).</p>}
        {state === 'error' && <p className="p-10 text-center text-sm text-red-700">No se pudo cargar la grabación.</p>}
      </div>
      <button type="button" onClick={remove} disabled={deleting} className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50">
        {deleting ? 'Borrando…' : 'Borrar grabación'}
      </button>
    </div>
  );
}
