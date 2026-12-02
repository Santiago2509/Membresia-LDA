'use client';

import { useEffect, useState } from 'react';

type Img = { url: string; migrated: boolean };

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;

export default function ImageMigrator() {
  const [images, setImages] = useState<Img[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [measure, setMeasure] = useState<{ done: number; bytes: number; failed: number } | null>(null);
  const [copy, setCopy] = useState<{ done: number; original: number; compressed: number; failed: string[] } | null>(null);
  const [rewrite, setRewrite] = useState<{ processed: number; changed: number; done: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [removeGuide, setRemoveGuide] = useState(true);
  const [removeMissing, setRemoveMissing] = useState(true);

  const [reloadKey, setReloadKey] = useState(0);
  const load = () => setReloadKey((k) => k + 1);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/blog/images')
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) setError(data.error || 'No se pudo leer la lista de imágenes.');
        else setImages(data.images);
      })
      .catch(() => !cancelled && setError('No se pudo leer la lista de imágenes.'));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const pending = images?.filter((i) => !i.migrated) || [];

  const runMeasure = async () => {
    if (!images) return;
    setBusy(true);
    const state = { done: 0, bytes: 0, failed: 0 };
    for (let i = 0; i < images.length; i += 10) {
      const res = await fetch('/api/admin/blog/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'measure', urls: images.slice(i, i + 10).map((x) => x.url) }),
      });
      const data = await res.json().catch(() => ({ results: [] }));
      for (const r of data.results || []) {
        state.done++;
        state.bytes += r.bytes || 0;
        if (!r.ok) state.failed++;
      }
      setMeasure({ ...state });
    }
    setBusy(false);
  };

  const runCopy = async () => {
    setBusy(true);
    const state = { done: 0, original: 0, compressed: 0, failed: [] as string[] };
    for (let i = 0; i < pending.length; i += 4) {
      const res = await fetch('/api/admin/blog/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'copy', urls: pending.slice(i, i + 4).map((x) => x.url) }),
      });
      const data = await res.json().catch(() => ({ results: [] }));
      for (const r of data.results || []) {
        state.done++;
        if (r.ok) {
          state.original += r.originalBytes;
          state.compressed += r.newBytes;
        } else state.failed.push(`${r.url} (${r.error})`);
      }
      setCopy({ ...state, failed: [...state.failed] });
    }
    setBusy(false);
    load();
  };

  const runRewrite = async () => {
    setBusy(true);
    let offset = 0;
    let total = { processed: 0, changed: 0, done: false };
    for (;;) {
      const res = await fetch('/api/admin/blog/images/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offset, removeGuideLink: removeGuide, removeMissing }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Error al actualizar los artículos.');
        break;
      }
      total = { processed: total.processed + data.processed, changed: total.changed + data.changed, done: data.done };
      setRewrite({ ...total });
      if (data.done) break;
      offset += data.processed;
    }
    setBusy(false);
  };

  const box = 'space-y-3 rounded-3xl border border-black/10 bg-white p-6 shadow-sm';
  const btn = 'rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-40';

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>;
  if (!images) return <p className="text-sm text-neutral-600">Buscando las imágenes de los artículos…</p>;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Haz esto <strong>antes de cambiar el dominio</strong>: las imágenes se descargan del WordPress, que debe seguir
        funcionando en nelsonarturopsicologo.com.
      </div>

      <section className={box}>
        <h2 className="font-bold text-neutral-900">1. Medir (no copia nada)</h2>
        <p className="text-sm text-neutral-700">
          Los artículos usan <strong>{images.length}</strong> imágenes de WordPress ({images.length - pending.length} ya copiadas).
        </p>
        <button type="button" disabled={busy || images.length === 0} onClick={runMeasure} className={btn}>
          Medir peso total
        </button>
        {measure && (
          <p className="text-sm text-neutral-800">
            {measure.done} de {images.length} medidas · <strong>{mb(measure.bytes)}</strong> en WordPress · comprimidas quedarían
            en unos <strong>{mb(measure.bytes * 0.3)}</strong>
            {measure.failed > 0 && <span className="text-red-700"> · {measure.failed} no respondieron</span>}
          </p>
        )}
      </section>

      <section className={box}>
        <h2 className="font-bold text-neutral-900">2. Copiar a Supabase (comprimidas)</h2>
        <p className="text-sm text-neutral-700">
          Se guardan en formato WebP, con un ancho máximo de 1600 px. Faltan <strong>{pending.length}</strong>. Se puede repetir sin duplicar.
        </p>
        <button type="button" disabled={busy || pending.length === 0} onClick={runCopy} className={btn}>
          Copiar {pending.length} imágenes
        </button>
        {copy && (
          <div className="text-sm text-neutral-800">
            <p>
              {copy.done} procesadas · {mb(copy.original)} → <strong>{mb(copy.compressed)}</strong>
              {copy.original > 0 && ` (${Math.round((1 - copy.compressed / copy.original) * 100)} % menos)`}
            </p>
            {copy.failed.length > 0 && (
              <details className="mt-2 text-red-700">
                <summary>{copy.failed.length} con error (puedes volver a intentarlo)</summary>
                <ul className="mt-1 list-disc pl-5 text-xs">{copy.failed.map((f) => <li key={f}>{f}</li>)}</ul>
              </details>
            )}
          </div>
        )}
      </section>

      <section className={box}>
        <h2 className="font-bold text-neutral-900">3. Actualizar los artículos</h2>
        <p className="text-sm text-neutral-700">Cambia en cada artículo las direcciones viejas de las imágenes por las nuevas.</p>
        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input type="checkbox" checked={removeGuide} onChange={(e) => setRemoveGuide(e.target.checked)} />
          Quitar también el aviso &quot;Has clic aquí → Guía Rápida para la Ansiedad&quot; del inicio de los artículos
        </label>
        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input type="checkbox" checked={removeMissing} onChange={(e) => setRemoveMissing(e.target.checked)} />
          Quitar las imágenes que ya no existen en WordPress (para que no se vean rotas)
        </label>
        <button type="button" disabled={busy} onClick={runRewrite} className={btn}>
          Actualizar artículos
        </button>
        {rewrite && (
          <p className="text-sm text-neutral-800">
            {rewrite.processed} revisados · {rewrite.changed} actualizados {rewrite.done && '· ¡Listo!'}
          </p>
        )}
      </section>
    </div>
  );
}
