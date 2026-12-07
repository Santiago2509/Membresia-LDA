'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoPanel, { type SeoValues } from '@/components/admin/SeoPanel';
import { MediaPicker } from '@/components/admin/MediaLibrary';

export interface LandingFormValues {
  id?: string;
  title: string;
  slug: string;
  html: string;
  status: 'draft' | 'published';
  seo_image: string;
  seo: SeoValues;
}

type Heading = { level: number; text: string };

const CHATGPT_PROMPT = `Crea una landing page en HTML y CSS (un solo bloque de código, sin JavaScript) para "Libre de Ansiedad", centro de psicología online especializado en ansiedad del Psic. Nelson Arturo.

Objetivo de la landing: [ESCRIBE AQUÍ QUÉ PROMOCIONAS, por ejemplo "sesiones de psicoterapia online para ataques de pánico"]

Requisitos:
- Todo el CSS dentro de una etiqueta <style> al inicio. Nada de <script>.
- Un solo <h1> con la palabra clave principal: [PALABRA CLAVE]. Usa <h2> para cada sección y <h3> dentro de ellas.
- Diseño moderno, cálido y tranquilo, adaptable a celular. Colores: azul marino #0B1F3A, azul #133A73, verde #12A04A, fondo crema #F7F5F0.
- Botones que abran WhatsApp con un mensaje listo: https://wa.me/573117606107?text=Hola%2C%20quiero%20agendar%20una%20valoraci%C3%B3n
- Secciones: portada con beneficio claro, problemas que vive la persona, cómo ayudamos, profesionales, testimonios, preguntas frecuentes y llamado final.
- Textos en español, cercanos y sin promesas exageradas.`;

const LEVELS = [1, 2, 3, 4, 5, 6];

function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/** Cambia el texto o el nivel del título número `index` dentro del código. */
function editHeading(html: string, index: number, patch: Partial<Heading>): string {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  const el = tpl.content.querySelectorAll('h1,h2,h3,h4,h5,h6')[index];
  if (!el) return html;
  if (patch.text !== undefined) el.textContent = patch.text;
  if (patch.level !== undefined && `H${patch.level}` !== el.tagName) {
    const replacement = document.createElement(`h${patch.level}`);
    for (const attr of Array.from(el.attributes)) replacement.setAttribute(attr.name, attr.value);
    replacement.innerHTML = el.innerHTML;
    el.replaceWith(replacement);
  }
  return tpl.innerHTML;
}

export default function LandingEditor({ initial }: { initial?: LandingFormValues }) {
  const router = useRouter();
  const [values, setValues] = useState<LandingFormValues>(
    initial || {
      title: '',
      slug: '',
      html: '',
      status: 'draft',
      seo_image: '',
      seo: { keyphrase: '', title: '', description: '', noindex: false },
    }
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [preview, setPreview] = useState('');
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const set = useCallback((patch: Partial<LandingFormValues>) => setValues((v) => ({ ...v, ...patch })), []);

  // Vista previa limpia y lista de títulos, 800 ms después de dejar de escribir
  useEffect(() => {
    const timer = setTimeout(async () => {
      const res = await fetch('/api/admin/landings/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: values.html }),
      });
      if (res.ok) {
        const data = await res.json();
        setPreview(data.html);
        setHeadings(data.headings);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [values.html]);

  const save = async (status?: 'draft' | 'published') => {
    setSaving(true);
    setMessage(null);
    const payload = {
      title: values.title,
      slug: values.slug,
      html: values.html,
      status: status || values.status,
      seo_image: values.seo_image,
      seo_keyphrase: values.seo.keyphrase,
      seo_title: values.seo.title,
      seo_description: values.seo.description,
      seo_noindex: values.seo.noindex,
    };
    const res = await fetch(values.id ? `/api/admin/landings/${values.id}` : '/api/admin/landings', {
      method: values.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: 'error', text: data.error || 'No se pudo guardar.' });
      return;
    }
    set({ status: data.landing.status, html: data.landing.html });
    setMessage({ type: 'ok', text: data.landing.status === 'published' ? 'Guardada y publicada.' : 'Guardada como borrador.' });
    if (!values.id) router.push(`/admin/landings/${data.landing.id}`);
    else router.refresh();
  };

  const remove = async () => {
    if (!values.id || !window.confirm('¿Borrar esta landing? Dejará de verse en su dirección.')) return;
    const res = await fetch(`/api/admin/landings/${values.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/admin/landings');
      router.refresh();
    }
  };

  const input =
    'w-full px-4 py-3 bg-neutral-50 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm';
  const h1Count = headings.filter((h) => h.level === 1).length;

  return (
    <div className="space-y-6">
      {/* Datos básicos */}
      <section className="grid grid-cols-1 gap-5 rounded-3xl border border-black/10 bg-white p-6 shadow-sm md:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-800">Nombre de la landing *</label>
          <input
            value={values.title}
            onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
            placeholder="Ej: Psicoterapia para la ansiedad"
            className={input}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-800">Dirección *</label>
          <div className="flex items-center rounded-xl border border-black/10 bg-neutral-50 pl-4 text-sm focus-within:ring-2 focus-within:ring-[#133a73]/40">
            <span className="text-neutral-500">/</span>
            <input
              value={values.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') });
              }}
              placeholder="psicoterapia-ansiedad-nelson"
              className="w-full bg-transparent px-1 py-3 focus:outline-none"
            />
          </div>
          <p className="text-[11px] text-neutral-500">
            Si migras una landing del WordPress, usa exactamente la misma dirección para no cortar los anuncios.
          </p>
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-800">Imagen al compartir (opcional)</label>
          <div><MediaPicker onPick={(url) => set({ seo_image: url })} /></div>
          <input
            type="url"
            value={values.seo_image}
            onChange={(e) => set({ seo_image: e.target.value })}
            placeholder="Enlace a la imagen que aparece al compartir en WhatsApp o Facebook"
            className={input}
          />
        </div>
      </section>

      {/* Prompt para ChatGPT */}
      <details className="rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <summary className="cursor-pointer text-sm font-bold text-neutral-900">
          ¿Cómo hago la landing con ChatGPT? (prompt listo para copiar)
        </summary>
        <p className="mt-3 text-sm text-neutral-600">
          Copia este texto, completa lo que está entre corchetes y pégalo en ChatGPT. Luego pega aquí abajo el código que te dé.
        </p>
        <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-neutral-50 p-4 text-xs text-neutral-800">{CHATGPT_PROMPT}</pre>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(CHATGPT_PROMPT);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="mt-3 rounded-full bg-[#133a73] px-5 py-2 text-sm font-bold text-white"
        >
          {copied ? '¡Copiado!' : 'Copiar prompt'}
        </button>
      </details>

      {/* Código + vista previa */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-800">Código de la landing (HTML + CSS)</label>
          <textarea
            value={values.html}
            onChange={(e) => set({ html: e.target.value })}
            spellCheck={false}
            placeholder="Pega aquí el código que te dio ChatGPT…"
            className="h-[640px] w-full resize-y rounded-2xl border border-black/10 bg-[#0f172a] p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40"
          />
          <p className="text-[11px] text-neutral-500">
            Al guardar, la plataforma quita los scripts y elementos peligrosos. El diseño, los textos, las imágenes y los
            botones de WhatsApp se mantienen.
          </p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-800">Vista previa</label>
            <div className="flex gap-1 rounded-full border border-black/10 bg-white p-1 text-xs font-semibold">
              {(['desktop', 'mobile'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDevice(d)}
                  className={`rounded-full px-3 py-1 ${device === d ? 'bg-[#133a73] text-white' : 'text-neutral-600'}`}
                >
                  {d === 'desktop' ? 'Computador' : 'Celular'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex h-[640px] justify-center overflow-hidden rounded-2xl border border-black/10 bg-neutral-100">
            {preview ? (
              <iframe
                title="Vista previa de la landing"
                sandbox=""
                srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0">${preview}</body></html>`}
                className={`h-full border-0 bg-white ${device === 'mobile' ? 'w-[390px]' : 'w-full'}`}
              />
            ) : (
              <p className="self-center text-sm text-neutral-500">Pega el código para ver la vista previa.</p>
            )}
          </div>
        </div>
      </section>

      {/* Estructura de títulos */}
      <section className="space-y-3 rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-neutral-900">Estructura de títulos (H1, H2, H3…)</h3>
          {headings.length > 0 && (
            <span className={`text-xs font-semibold ${h1Count === 1 ? 'text-green-700' : 'text-red-700'}`}>
              {h1Count === 1 ? '✓ Un solo H1' : h1Count === 0 ? '✗ Falta el H1' : `✗ Hay ${h1Count} H1: deja solo uno`}
            </span>
          )}
        </div>
        {headings.length === 0 ? (
          <p className="text-sm text-neutral-500">Aún no hay títulos en el código.</p>
        ) : (
          <ol className="space-y-2">
            {headings.map((h, i) => (
              <li key={i} className="flex items-center gap-2" style={{ paddingLeft: `${(h.level - 1) * 18}px` }}>
                <select
                  value={h.level}
                  onChange={(e) => set({ html: editHeading(values.html, i, { level: Number(e.target.value) }) })}
                  className="rounded-lg border border-black/10 bg-neutral-50 px-2 py-1.5 text-xs font-bold"
                  aria-label="Nivel del título"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      H{l}
                    </option>
                  ))}
                </select>
                <input
                  defaultValue={h.text}
                  key={`${i}-${h.text}`}
                  onBlur={(e) => e.target.value !== h.text && set({ html: editHeading(values.html, i, { text: e.target.value }) })}
                  className="flex-1 rounded-lg border border-black/10 bg-neutral-50 px-3 py-1.5 text-sm"
                  aria-label="Texto del título"
                />
              </li>
            ))}
          </ol>
        )}
        <p className="text-[11px] text-neutral-500">
          Cambia el nivel o el texto aquí y se actualiza el código. Para cambios grandes, pídeselos a ChatGPT y vuelve a pegar el código.
        </p>
      </section>

      {/* SEO tipo Yoast */}
      <SeoPanel
        value={values.seo}
        onChange={(seo) => set({ seo })}
        text={values.html}
        fallbackTitle={values.title}
        fallbackDescription=""
        path={`/${values.slug || 'mi-landing'}`}
        image={values.seo_image || null}
      />

      {/* Acciones */}
      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-lg backdrop-blur">
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              values.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-neutral-200 text-neutral-700'
            }`}
          >
            {values.status === 'published' ? 'Publicada' : 'Borrador'}
          </span>
          {values.id && values.status === 'published' && (
            <Link href={`/${values.slug}`} target="_blank" className="font-semibold text-[#133a73] underline">
              Ver landing
            </Link>
          )}
          {message && (
            <span className={message.type === 'ok' ? 'text-green-700' : 'text-red-700'}>{message.text}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {values.id && (
            <button type="button" onClick={remove} className="rounded-full border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700">
              Borrar
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => save('draft')}
            className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-bold text-neutral-800 disabled:opacity-50"
          >
            {values.status === 'published' ? 'Pasar a borrador' : 'Guardar borrador'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => save('published')}
            className="rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {saving ? 'Guardando…' : values.status === 'published' ? 'Guardar cambios' : 'Publicar'}
          </button>
        </div>
      </div>
    </div>
  );
}
