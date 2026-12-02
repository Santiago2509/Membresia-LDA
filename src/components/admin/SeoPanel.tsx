'use client';

import { useEffect, useState } from 'react';

export interface SeoValues {
  keyphrase: string;
  title: string;
  description: string;
  noindex: boolean;
}

interface Check {
  id: string;
  label: string;
  status: 'good' | 'ok' | 'bad';
  message: string;
}

interface Analysis {
  seo: { score: number; status: Check['status']; checks: Check[] };
  readability: { score: number; status: Check['status']; checks: Check[] };
}

interface SeoPanelProps {
  value: SeoValues;
  onChange: (value: SeoValues) => void;
  /** Contenido a analizar (Markdown o HTML). */
  text: string;
  /** Título y descripción normales, usados si no se escribe uno para Google. */
  fallbackTitle: string;
  fallbackDescription: string;
  /** Ruta pública, para la vista previa (ej. /cursos/123). */
  path: string;
  image?: string | null;
}

const DOT: Record<Check['status'], string> = { good: 'bg-green-500', ok: 'bg-amber-400', bad: 'bg-red-500' };
const LABEL: Record<Check['status'], string> = { good: 'Bien', ok: 'Mejorable', bad: 'Necesita trabajo' };
const SITE_HOST = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nelsonarturopsicologo.com').replace(/^https?:\/\//, '').replace(/\/+$/, '');

function Counter({ length, min, max }: { length: number; min: number; max: number }) {
  const status = length === 0 ? 'bad' : length < min ? 'ok' : length > max ? 'bad' : 'good';
  const pct = Math.min(100, (length / max) * 100);
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
        <div className={`h-full ${DOT[status]}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[11px] text-neutral-500 tabular-nums">
        {length} / {max}
      </span>
    </div>
  );
}

/**
 * Recuadro "SEO / Google" tipo Yoast: palabra clave, título y descripción para Google,
 * vistas previas y el análisis con semáforo (SEO y legibilidad).
 */
export default function SeoPanel({ value, onChange, text, fallbackTitle, fallbackDescription, path, image }: SeoPanelProps) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [tab, setTab] = useState<'seo' | 'readability'>('seo');

  const title = value.title || fallbackTitle;
  const description = value.description || fallbackDescription;
  const set = (patch: Partial<SeoValues>) => onChange({ ...value, ...patch });

  // Analiza 700 ms después de dejar de escribir
  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin/seo/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, keyphrase: value.keyphrase, title, description }),
        });
        if (res.ok) {
          setAnalysis(await res.json());
          setFailure(null);
        } else {
          const data = await res.json().catch(() => ({}));
          setFailure(`${data.error || 'El servidor no pudo analizar el contenido'} (código ${res.status})`);
        }
      } catch {
        setFailure('No hubo respuesta del servidor.');
      } finally {
        setLoading(false);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [text, value.keyphrase, title, description, retry]);

  const current = analysis?.[tab];
  const input =
    'w-full px-4 py-2.5 bg-white rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm';

  return (
    <section className="space-y-5 p-4 sm:p-5 bg-neutral-50 rounded-2xl border border-black/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#133a73]">travel_explore</span>
          SEO / Google
        </h3>
        {analysis && (
          <div className="flex items-center gap-3 text-xs font-semibold text-neutral-700">
            <span className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${DOT[analysis.seo.status]}`} /> SEO
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${DOT[analysis.readability.status]}`} /> Legibilidad
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="text-xs font-bold text-neutral-700">Palabra clave principal</label>
          <input
            value={value.keyphrase}
            onChange={(e) => set({ keyphrase: e.target.value })}
            placeholder="Ej: tinnitus y ansiedad"
            className={input}
          />
          <p className="mt-1 text-[11px] text-neutral-500">Lo que buscaría en Google la persona que quieres que llegue aquí.</p>
        </div>
        <div>
          <label className="text-xs font-bold text-neutral-700">Título para Google</label>
          <input
            value={value.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder={fallbackTitle || 'Título que aparecerá en Google'}
            className={input}
          />
          <Counter length={title.length} min={35} max={60} />
        </div>
        <div>
          <label className="text-xs font-bold text-neutral-700">Descripción para Google</label>
          <textarea
            rows={2}
            value={value.description}
            onChange={(e) => set({ description: e.target.value })}
            placeholder={fallbackDescription || 'Resumen de 120 a 156 caracteres que invite a hacer clic'}
            className={`${input} resize-none`}
          />
          <Counter length={description.length} min={120} max={156} />
        </div>
        <label className="flex items-center gap-2 text-xs text-neutral-700">
          <input type="checkbox" checked={value.noindex} onChange={(e) => set({ noindex: e.target.checked })} />
          No mostrar en Google (por ejemplo, contenido solo para anuncios o pruebas)
        </label>
      </div>

      {/* Vistas previas */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-4 border border-black/5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">Así se verá en Google</p>
          <p className="truncate text-xs text-neutral-600">
            {SITE_HOST} › {path.replace(/^\//, '').split('/')[0]}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[18px] leading-snug text-[#1a0dab]">
            {(title || 'Título').slice(0, 62)}
            {title.length > 62 ? '…' : ''} | Libre de Ansiedad
          </p>
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-neutral-700">
            {description || 'Agrega una descripción para que Google muestre un buen resumen.'}
          </p>
        </div>
        <div className="rounded-xl bg-[#e7ffdb] p-3 border border-black/5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">Al compartir en WhatsApp</p>
          <div className="overflow-hidden rounded-lg bg-white/80">
            {image && <img src={image} alt="" className="aspect-[1.91/1] w-full object-cover" />}
            <div className="p-2.5">
              <p className="line-clamp-1 text-sm font-semibold text-neutral-900">{title || 'Título'}</p>
              <p className="line-clamp-2 text-xs text-neutral-600">{description}</p>
              <p className="mt-1 text-[11px] text-neutral-500">{SITE_HOST}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Análisis con semáforo */}
      <div className="rounded-xl bg-white border border-black/5">
        <div className="flex border-b border-black/5">
          {(['seo', 'readability'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 ${
                tab === t ? 'text-[#133a73] border-b-2 border-[#133a73]' : 'text-neutral-500'
              }`}
            >
              {analysis && <span className={`h-2.5 w-2.5 rounded-full ${DOT[analysis[t].status]}`} />}
              {t === 'seo' ? 'Análisis SEO' : 'Legibilidad'}
              {analysis && <span className="font-normal text-neutral-500">{LABEL[analysis[t].status]}</span>}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-black/5">
          {!current ? (
            <li className="p-4 text-xs text-neutral-500">
              {loading ? (
                'Analizando…'
              ) : failure ? (
                <span className="text-red-700">
                  No se pudo hacer el análisis: {failure}.{' '}
                  <button type="button" onClick={() => setRetry((r) => r + 1)} className="font-semibold underline">
                    Reintentar
                  </button>
                </span>
              ) : (
                'Escribe el contenido para analizarlo.'
              )}
            </li>
          ) : (
            current.checks.map((c) => (
              <li key={c.id} className="flex gap-3 p-3">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[c.status]}`} aria-label={LABEL[c.status]} />
                <p className="text-xs leading-relaxed text-neutral-700">
                  <strong className="font-semibold text-neutral-900">{c.label}:</strong> {c.message}
                </p>
              </li>
            ))
          )}
        </ul>
        {loading && current && <p className="px-3 pb-2 text-[11px] text-neutral-400">Actualizando…</p>}
      </div>
    </section>
  );
}
