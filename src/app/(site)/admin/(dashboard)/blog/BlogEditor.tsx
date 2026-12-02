'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { marked } from 'marked';
import SeoPanel, { type SeoValues } from '@/components/admin/SeoPanel';

export interface BlogFormValues {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  body_format: 'html' | 'markdown';
  cover_image: string;
  category: string;
  tags: string;
  status: 'draft' | 'published';
  published_at: string;
  seo: SeoValues;
}

function slugify(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
}

export default function BlogEditor({ initial, categories }: { initial?: BlogFormValues; categories: string[] }) {
  const router = useRouter();
  const [v, setV] = useState<BlogFormValues>(
    initial || {
      title: '',
      slug: '',
      excerpt: '',
      body: '',
      body_format: 'markdown',
      cover_image: '',
      category: '',
      tags: '',
      status: 'draft',
      published_at: '',
      seo: { keyphrase: '', title: '', description: '', noindex: false },
    }
  );
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const set = (patch: Partial<BlogFormValues>) => setV((x) => ({ ...x, ...patch }));

  const upload = async (file: File) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (res.ok) set({ cover_image: data.publicUrl });
    else setMessage({ type: 'error', text: data.error || 'No se pudo subir la imagen.' });
  };

  const save = async (status: 'draft' | 'published') => {
    setSaving(true);
    setMessage(null);
    const res = await fetch(v.id ? `/api/admin/blog/${v.id}` : '/api/admin/blog', {
      method: v.id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: v.title,
        slug: v.slug,
        excerpt: v.excerpt,
        body: v.body,
        body_format: v.body_format,
        cover_image: v.cover_image,
        category: v.category,
        tags: v.tags.split(',').map((t) => t.trim()).filter(Boolean),
        status,
        published_at: v.published_at || null,
        seo_keyphrase: v.seo.keyphrase,
        seo_title: v.seo.title,
        seo_description: v.seo.description,
        seo_noindex: v.seo.noindex,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setMessage({ type: 'error', text: data.error || 'No se pudo guardar.' });
    set({ status: data.post.status, published_at: data.post.published_at || '' });
    setMessage({ type: 'ok', text: status === 'published' ? 'Publicado.' : 'Guardado como borrador.' });
    if (!v.id) router.push(`/admin/blog/${data.post.id}`);
    else router.refresh();
  };

  const remove = async () => {
    if (!v.id || !window.confirm('¿Borrar este artículo? Dejará de verse en su dirección.')) return;
    const res = await fetch(`/api/admin/blog/${v.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/admin/blog');
      router.refresh();
    }
  };

  const input = 'w-full px-4 py-3 bg-neutral-50 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm';
  const label = 'text-xs font-bold uppercase tracking-wider text-neutral-800';

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-5 rounded-3xl border border-black/10 bg-white p-6 shadow-sm md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2">
          <label className={label}>Título (H1) *</label>
          <input
            value={v.title}
            onChange={(e) => set({ title: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })}
            placeholder="Ej: Cómo hablarte cuando tienes ansiedad"
            className={input}
          />
        </div>
        <div className="space-y-1.5">
          <label className={label}>Dirección *</label>
          <div className="flex items-center rounded-xl border border-black/10 bg-neutral-50 pl-4 text-sm">
            <span className="text-neutral-500">/</span>
            <input
              value={v.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') });
              }}
              className="w-full bg-transparent px-1 py-3 focus:outline-none"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className={label}>Categoría</label>
          <input list="blog-categorias" value={v.category} onChange={(e) => set({ category: e.target.value })} placeholder="Ansiedad, Tinnitus…" className={input} />
          <datalist id="blog-categorias">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className={label}>Resumen (aparece en el listado del blog)</label>
          <textarea rows={2} value={v.excerpt} onChange={(e) => set({ excerpt: e.target.value })} className={`${input} resize-none`} />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className={label}>Etiquetas (separadas por comas)</label>
          <input value={v.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="ansiedad, ataques de pánico, respiración" className={input} />
        </div>
        <div className="space-y-1.5 md:col-span-2">
          <label className={label}>Imagen destacada</label>
          <div className="flex flex-wrap items-center gap-3">
            <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} className="text-sm" />
            {uploading && <span className="text-sm text-neutral-500">Subiendo…</span>}
          </div>
          <input type="url" value={v.cover_image} onChange={(e) => set({ cover_image: e.target.value })} placeholder="O pega el enlace de la imagen" className={input} />
          {v.cover_image && <img src={v.cover_image} alt="" className="mt-2 max-h-48 rounded-xl object-cover" />}
        </div>
      </section>

      <section className="space-y-3 rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className={label}>Contenido</label>
          <div className="flex gap-1 rounded-full border border-black/10 p-1 text-xs font-semibold">
            {(['markdown', 'html'] as const).map((f) => (
              <button key={f} type="button" onClick={() => set({ body_format: f })} className={`rounded-full px-3 py-1 ${v.body_format === f ? 'bg-[#133a73] text-white' : 'text-neutral-600'}`}>
                {f === 'markdown' ? 'Texto (Markdown)' : 'HTML'}
              </button>
            ))}
          </div>
        </div>
        <textarea
          value={v.body}
          onChange={(e) => set({ body: e.target.value })}
          spellCheck={v.body_format === 'markdown'}
          className={`h-[520px] w-full resize-y rounded-2xl border border-black/10 p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 ${v.body_format === 'html' ? 'bg-[#0f172a] font-mono text-xs text-slate-100' : 'bg-neutral-50'}`}
          placeholder={v.body_format === 'markdown' ? '## Subtítulo (H2)\n\nTexto del párrafo…\n\n### Subtítulo (H3)\n\n- Punto 1\n- Punto 2' : '<h2>Subtítulo</h2>\n<p>Texto…</p>'}
        />
        <p className="text-[11px] text-neutral-500">
          {v.body_format === 'markdown'
            ? 'Usa ## para un subtítulo H2, ### para H3, **negrita**, - para listas y [texto](enlace) para enlaces. El título del artículo ya es el H1.'
            : 'Los artículos importados de WordPress vienen en HTML. Al publicar se quitan los scripts y anuncios.'}
        </p>
      </section>

      <SeoPanel
        value={v.seo}
        onChange={(seo) => set({ seo })}
        text={[
          `<h1>${v.title}</h1>`,
          // La imagen destacada cuenta como imagen del artículo (como en Yoast/WordPress)
          v.cover_image ? `<img src="${v.cover_image}" alt="${v.seo.keyphrase || v.title}">` : '',
          v.body_format === 'html' ? v.body : (marked.parse(v.body || '', { async: false }) as string),
        ].join('\n')}
        fallbackTitle={v.title}
        fallbackDescription={v.excerpt}
        path={`/${v.slug || 'articulo'}`}
        image={v.cover_image || null}
      />

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/95 p-4 shadow-lg backdrop-blur">
        <div className="flex items-center gap-3 text-sm">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${v.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-neutral-200 text-neutral-700'}`}>
            {v.status === 'published' ? 'Publicado' : 'Borrador'}
          </span>
          {v.id && v.status === 'published' && (
            <Link href={`/${v.slug}`} target="_blank" className="font-semibold text-[#133a73] underline">
              Ver artículo
            </Link>
          )}
          {message && <span className={message.type === 'ok' ? 'text-green-700' : 'text-red-700'}>{message.text}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {v.id && (
            <button type="button" onClick={remove} className="rounded-full border border-red-300 px-4 py-2.5 text-sm font-bold text-red-700">
              Borrar
            </button>
          )}
          <button type="button" disabled={saving} onClick={() => save('draft')} className="rounded-full border border-black/15 px-5 py-2.5 text-sm font-bold text-neutral-800 disabled:opacity-50">
            {v.status === 'published' ? 'Pasar a borrador' : 'Guardar borrador'}
          </button>
          <button type="button" disabled={saving} onClick={() => save('published')} className="rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-50">
            {saving ? 'Guardando…' : v.status === 'published' ? 'Guardar cambios' : 'Publicar'}
          </button>
        </div>
      </div>
    </div>
  );
}
