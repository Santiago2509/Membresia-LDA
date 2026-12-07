'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import QuizRunner from '@/components/QuizRunner';
import {
  QUESTION_TYPES,
  embedCode,
  emptyQuestion,
  gad7Template,
  newId,
  normalizeConfig,
  scoreRange,
  slugify,
  type FieldMode,
  type QuestionType,
  type QuizConfig,
  type QuizQuestion,
  type QuizResult,
} from '@/lib/quizShared';

export interface QuizEditorInitial {
  id: string;
  title: string;
  slug: string;
  description: string;
  status: 'draft' | 'published';
  config: QuizConfig;
  seo_title: string;
  seo_description: string;
  seo_noindex: boolean;
}

const input = 'w-full px-4 py-2.5 bg-white rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm';
const label = 'text-xs font-bold text-neutral-700';
const smallBtn = 'rounded-lg border border-black/10 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-30';

const FIELD_MODES: { value: FieldMode; label: string }[] = [
  { value: 'required', label: 'Obligatorio' },
  { value: 'optional', label: 'Opcional' },
  { value: 'off', label: 'No pedir' },
];

export default function QuizEditor({ initial }: { initial?: QuizEditorInitial }) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title || '');
  const [slug, setSlug] = useState(initial?.slug || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [description, setDescription] = useState(initial?.description || '');
  const [status, setStatus] = useState<'draft' | 'published'>(initial?.status || 'draft');
  const [config, setConfig] = useState<QuizConfig>(initial?.config || normalizeConfig({ questions: [emptyQuestion()] }));
  const [seoTitle, setSeoTitle] = useState(initial?.seo_title || '');
  const [seoDescription, setSeoDescription] = useState(initial?.seo_description || '');
  const [seoNoindex, setSeoNoindex] = useState(initial?.seo_noindex || false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const set = (patch: Partial<QuizConfig>) => setConfig((c) => ({ ...c, ...patch }));
  const setQ = (id: string, patch: Partial<QuizQuestion>) => set({ questions: config.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)) });
  const setR = (id: string, patch: Partial<QuizResult>) => set({ results: config.results.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const moveQ = (i: number, d: number) => {
    const list = [...config.questions];
    [list[i], list[i + d]] = [list[i + d], list[i]];
    set({ questions: list });
  };
  const range = scoreRange(config);

  const useTemplate = () => {
    if (config.questions.some((q) => q.text) && !confirm('Esto reemplaza las preguntas que ya escribiste. ¿Continuar?')) return;
    const t = gad7Template();
    setTitle(t.title);
    if (!slugTouched) setSlug(t.slug);
    setDescription(t.description);
    setConfig(t.config);
  };

  const save = async (nextStatus = status) => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(initial ? `/api/admin/quizzes/${initial.id}` : '/api/admin/quizzes', {
        method: initial ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          description,
          status: nextStatus,
          config,
          seo_title: seoTitle,
          seo_description: seoDescription,
          seo_noindex: seoNoindex,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ ok: false, text: data.error || 'No se pudo guardar.' });
        return;
      }
      setStatus(nextStatus);
      setMessage({ ok: true, text: nextStatus === 'published' ? 'Guardado y publicado.' : 'Guardado como borrador.' });
      if (!initial) router.replace(`/admin/cuestionarios/${data.quiz.id}`);
      else router.refresh();
    } catch {
      setMessage({ ok: false, text: 'No hubo respuesta del servidor.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!initial || !confirm('¿Borrar este cuestionario y todas sus respuestas? Los contactos se conservan.')) return;
    const res = await fetch(`/api/admin/quizzes/${initial.id}`, { method: 'DELETE' });
    if (res.ok) router.push('/admin/cuestionarios');
    else setMessage({ ok: false, text: 'No se pudo borrar.' });
  };

  const copyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(embedCode(slug));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-6">
        {!initial && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#133a73]/20 bg-[#eef3fb] p-4">
            <p className="text-sm text-neutral-800">
              <strong>¿Empezar con una plantilla?</strong> Test de ansiedad con la escala GAD-7 (7 preguntas, resultados ya armados).
            </p>
            <button type="button" onClick={useTemplate} className="rounded-full bg-[#133a73] px-4 py-2 text-sm font-bold text-white">
              Usar plantilla
            </button>
          </div>
        )}

        {/* Datos generales */}
        <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Nombre del cuestionario</label>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Ej: Test de ansiedad"
                className={input}
              />
            </div>
            <div>
              <label className={label}>Dirección</label>
              <div className="flex items-center rounded-xl border border-black/10 bg-white pl-3 text-sm focus-within:ring-2 focus-within:ring-[#133a73]/40">
                <span className="text-neutral-400">/</span>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="test-de-ansiedad"
                  className="w-full rounded-xl px-1 py-2.5 font-mono focus:outline-none"
                />
              </div>
            </div>
          </div>
          <div>
            <label className={label}>Descripción corta (se ve debajo del título)</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className={`${input} resize-none`} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
            <div>
              <label className={label}>Texto de bienvenida</label>
              <textarea value={config.intro} onChange={(e) => set({ intro: e.target.value })} rows={2} className={`${input} resize-y`} placeholder="Ej: Responde pensando en las últimas 2 semanas…" />
            </div>
            <div>
              <label className={label}>Botón para empezar</label>
              <input value={config.startLabel} onChange={(e) => set({ startLabel: e.target.value })} className={input} />
            </div>
          </div>
        </section>

        {/* Preguntas */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800">Preguntas</h2>
          {config.questions.map((q, i) => (
            <div key={q.id} className="space-y-3 rounded-2xl border border-black/10 bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#133a73] text-xs font-bold text-white">{i + 1}</span>
                <select
                  value={q.type}
                  onChange={(e) => {
                    const type = e.target.value as QuestionType;
                    const needsOptions = (type === 'single' || type === 'multiple') && q.options.length < 2;
                    setQ(q.id, { type, options: needsOptions ? emptyQuestion(type).options : q.options });
                  }}
                  className="rounded-lg border border-black/10 bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
                <label className="ml-1 flex items-center gap-1.5 text-xs text-neutral-700">
                  <input type="checkbox" checked={q.required} onChange={(e) => setQ(q.id, { required: e.target.checked })} /> Obligatoria
                </label>
                <div className="ml-auto flex gap-1.5">
                  <button type="button" className={smallBtn} onClick={() => moveQ(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
                  <button type="button" className={smallBtn} onClick={() => moveQ(i, 1)} disabled={i === config.questions.length - 1} aria-label="Bajar">↓</button>
                  <button
                    type="button"
                    className={smallBtn}
                    onClick={() => {
                      const copy = { ...q, id: newId('q'), options: q.options.map((o) => ({ ...o, id: newId('o') })) };
                      const list = [...config.questions];
                      list.splice(i + 1, 0, copy);
                      set({ questions: list });
                    }}
                  >
                    Duplicar
                  </button>
                  <button type="button" className={`${smallBtn} text-red-700`} onClick={() => set({ questions: config.questions.filter((x) => x.id !== q.id) })}>
                    Borrar
                  </button>
                </div>
              </div>
              <input value={q.text} onChange={(e) => setQ(q.id, { text: e.target.value })} placeholder="Escribe la pregunta" className={`${input} text-base font-semibold`} />
              <input value={q.help} onChange={(e) => setQ(q.id, { help: e.target.value })} placeholder="Texto de ayuda encima de la pregunta (opcional)" className={input} />

              {(q.type === 'single' || q.type === 'multiple') && (
                <div className="space-y-2">
                  <div className="grid grid-cols-[1fr_88px_32px] gap-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    <span>Opción</span>
                    <span>Puntos</span>
                    <span />
                  </div>
                  {q.options.map((o) => (
                    <div key={o.id} className="grid grid-cols-[1fr_88px_32px] gap-2">
                      <input
                        value={o.label}
                        onChange={(e) => setQ(q.id, { options: q.options.map((x) => (x.id === o.id ? { ...x, label: e.target.value } : x)) })}
                        placeholder="Texto de la opción"
                        className={input}
                      />
                      <input
                        type="number"
                        value={o.points}
                        onChange={(e) => setQ(q.id, { options: q.options.map((x) => (x.id === o.id ? { ...x, points: Number(e.target.value) || 0 } : x)) })}
                        className={`${input} px-2 text-center`}
                      />
                      <button type="button" onClick={() => setQ(q.id, { options: q.options.filter((x) => x.id !== o.id) })} className="text-neutral-400 hover:text-red-700" aria-label="Quitar opción">
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" className={smallBtn} onClick={() => setQ(q.id, { options: [...q.options, { id: newId('o'), label: '', points: 0 }] })}>
                      + Opción
                    </button>
                    <button
                      type="button"
                      className={smallBtn}
                      onClick={() => setQ(q.id, { type: 'single', options: [{ id: newId('o'), label: 'Sí', points: 1 }, { id: newId('o'), label: 'No', points: 0 }] })}
                    >
                      Usar Sí / No
                    </button>
                  </div>
                </div>
              )}

              {q.type === 'scale' && (
                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className={label}>Desde</label>
                    <input type="number" value={q.min} onChange={(e) => setQ(q.id, { min: Number(e.target.value) || 0 })} className={input} />
                  </div>
                  <div>
                    <label className={label}>Hasta</label>
                    <input type="number" value={q.max} onChange={(e) => setQ(q.id, { max: Number(e.target.value) || 1 })} className={input} />
                  </div>
                  <div>
                    <label className={label}>Texto del inicio</label>
                    <input value={q.minLabel} onChange={(e) => setQ(q.id, { minLabel: e.target.value })} placeholder="Nada" className={input} />
                  </div>
                  <div>
                    <label className={label}>Texto del final</label>
                    <input value={q.maxLabel} onChange={(e) => setQ(q.id, { maxLabel: e.target.value })} placeholder="Muchísimo" className={input} />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-neutral-700 sm:col-span-4">
                    <input type="checkbox" checked={q.scored} onChange={(e) => setQ(q.id, { scored: e.target.checked })} /> El número elegido suma al puntaje
                  </label>
                </div>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {QUESTION_TYPES.map((t) => (
              <button key={t.value} type="button" onClick={() => set({ questions: [...config.questions, emptyQuestion(t.value)] })} className="rounded-full border border-dashed border-[#133a73]/40 bg-white px-4 py-2 text-xs font-bold text-[#133a73] hover:bg-[#eef3fb]">
                + {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* Resultados */}
        <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800">Resultados según el puntaje</h2>
            <p className="mt-1 text-xs text-neutral-500">
              Con las preguntas actuales, el puntaje va de <strong>{range.min}</strong> a <strong>{range.max}</strong>. Si no defines resultados, la persona solo verá un agradecimiento.
            </p>
          </div>
          {config.results.map((r) => (
            <div key={r.id} className="space-y-2 rounded-xl bg-neutral-50 p-4">
              <div className="flex flex-wrap items-end gap-2">
                <div className="w-24">
                  <label className={label}>Desde</label>
                  <input type="number" value={r.min} onChange={(e) => setR(r.id, { min: Number(e.target.value) || 0 })} className={input} />
                </div>
                <div className="w-24">
                  <label className={label}>Hasta</label>
                  <input type="number" value={r.max} onChange={(e) => setR(r.id, { max: Number(e.target.value) || 0 })} className={input} />
                </div>
                <div className="min-w-[180px] flex-1">
                  <label className={label}>Título del resultado</label>
                  <input value={r.title} onChange={(e) => setR(r.id, { title: e.target.value })} placeholder="Ej: Ansiedad moderada" className={input} />
                </div>
                <button type="button" className={`${smallBtn} mb-1 text-red-700`} onClick={() => set({ results: config.results.filter((x) => x.id !== r.id) })}>
                  Borrar
                </button>
              </div>
              <textarea value={r.text} onChange={(e) => setR(r.id, { text: e.target.value })} rows={2} placeholder="Qué significa y qué le recomiendas" className={`${input} resize-y`} />
            </div>
          ))}
          <button
            type="button"
            className={smallBtn}
            onClick={() => {
              const last = config.results[config.results.length - 1];
              const start = last ? last.max + 1 : range.min;
              set({ results: [...config.results, { id: newId('r'), min: start, max: Math.max(start, range.max), title: '', text: '' }] });
            }}
          >
            + Resultado
          </button>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" checked={config.showScore} onChange={(e) => set({ showScore: e.target.checked })} /> Mostrar el puntaje a la persona
          </label>
        </section>

        {/* Contacto y final */}
        <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800">Datos de contacto y final</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {(['name', 'phone', 'email'] as const).map((f) => (
              <div key={f}>
                <label className={label}>{f === 'name' ? 'Nombre' : f === 'phone' ? 'WhatsApp' : 'Correo'}</label>
                <select value={config.contact[f]} onChange={(e) => set({ contact: { ...config.contact, [f]: e.target.value as FieldMode } })} className={input}>
                  {FIELD_MODES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div>
            <label className={label}>Título del paso de contacto</label>
            <input value={config.contactTitle} onChange={(e) => set({ contactTitle: e.target.value })} className={input} />
          </div>
          <div className="grid gap-4 sm:grid-cols-[260px_1fr]">
            <div>
              <label className={label}>Botón final</label>
              <input value={config.ctaLabel} onChange={(e) => set({ ctaLabel: e.target.value })} className={input} />
            </div>
            <div>
              <label className={label}>Mensaje que llega por WhatsApp</label>
              <textarea value={config.whatsappMessage} onChange={(e) => set({ whatsappMessage: e.target.value })} rows={2} className={`${input} resize-y`} />
              <p className="mt-1 text-[11px] text-neutral-500">
                Puedes usar <code>{'{nombre}'}</code>, <code>{'{resultado}'}</code>, <code>{'{puntaje}'}</code> y <code>{'{cuestionario}'}</code>.
              </p>
            </div>
          </div>
          <div>
            <label className={label}>Aviso al final (pequeño)</label>
            <input value={config.disclaimer} onChange={(e) => set({ disclaimer: e.target.value })} className={input} />
          </div>
        </section>

        {/* SEO */}
        <section className="space-y-4 rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider text-neutral-800">Google</h2>
          <div>
            <label className={label}>Título para Google</label>
            <input value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder={title || 'Ej: Test de ansiedad gratis en 2 minutos'} className={input} />
          </div>
          <div>
            <label className={label}>Descripción para Google</label>
            <textarea value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} rows={2} placeholder={description} className={`${input} resize-none`} />
          </div>
          <label className="flex items-center gap-2 text-xs text-neutral-700">
            <input type="checkbox" checked={seoNoindex} onChange={(e) => setSeoNoindex(e.target.checked)} /> No mostrar en Google (solo para anuncios)
          </label>
        </section>

        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-lg backdrop-blur">
          <button type="button" onClick={() => save('published')} disabled={saving} className="rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-40">
            {saving ? 'Guardando…' : status === 'published' ? 'Guardar cambios' : 'Publicar'}
          </button>
          <button type="button" onClick={() => save('draft')} disabled={saving} className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-bold text-neutral-800 disabled:opacity-40">
            {status === 'published' ? 'Pasar a borrador' : 'Guardar borrador'}
          </button>
          {initial && status === 'published' && (
            <a href={`/${slug}`} target="_blank" className="text-sm font-semibold text-[#133a73] hover:underline">Ver publicado ↗</a>
          )}
          {initial && (
            <button type="button" onClick={remove} className="adm-btn adm-btn-danger ml-auto"><span className="material-symbols-outlined">delete</span>Borrar</button>
          )}
          {message && <p className={`w-full text-sm ${message.ok ? 'text-green-700' : 'text-red-700'}`}>{message.text}</p>}
        </div>
      </div>

      {/* Vista previa y cómo usarlo */}
      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <div className="rounded-2xl border border-black/10 bg-white p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">Dónde ponerlo</p>
          <p className="mt-2 text-sm text-neutral-700">
            <strong>Página propia:</strong> <span className="font-mono">/{slug || 'direccion'}</span>
          </p>
          <p className="mt-2 text-sm text-neutral-700"><strong>Dentro de una landing o artículo:</strong> pega este código donde quieras que aparezca:</p>
          <div className="mt-2 flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg bg-neutral-50 px-3 py-2 font-mono text-xs ring-1 ring-black/5">{embedCode(slug || 'direccion')}</code>
            <button type="button" onClick={copyEmbed} className={smallBtn}>{copied ? '¡Copiado!' : 'Copiar'}</button>
          </div>
        </div>
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-neutral-500">Vista previa (no guarda respuestas)</p>
          <div className="rounded-2xl bg-[#eef3fb] p-3">
            <QuizRunner key={config.questions.map((q) => q.id).join()} quiz={{ id: 'preview', slug: slug || 'preview', title: title || 'Cuestionario', description, config }} embedded preview />
          </div>
        </div>
      </aside>
    </div>
  );
}
