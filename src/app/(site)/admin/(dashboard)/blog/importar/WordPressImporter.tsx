'use client';

import { useState } from 'react';
import Link from 'next/link';

interface Parsed {
  wp_id: number;
  slug: string;
  title: string;
  body: string;
  excerpt: string;
  status: 'publish' | 'draft';
  date: string;
  category: string;
  tags: string[];
  author: string;
  cover_image: string;
  old_slugs: string[];
  seo_keyphrase: string;
  seo_title: string;
  seo_description: string;
}

const BATCH = 15;

const txt = (el: Element, tag: string) => el.getElementsByTagName(tag)[0]?.textContent?.trim() || '';

/** Lee el archivo de exportación de WordPress (WXR) en el navegador. */
function parseExport(xml: string): Parsed[] {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('El archivo no es una exportación válida de WordPress.');
  const items = Array.from(doc.getElementsByTagName('item'));

  // Imágenes (adjuntos): ID → dirección
  const attachments = new Map<string, string>();
  for (const it of items) {
    if (txt(it, 'wp:post_type') === 'attachment') attachments.set(txt(it, 'wp:post_id'), txt(it, 'wp:attachment_url'));
  }
  const authors = new Map<string, string>();
  for (const a of Array.from(doc.getElementsByTagName('wp:author'))) {
    authors.set(txt(a, 'wp:author_login'), txt(a, 'wp:author_display_name'));
  }

  const posts: Parsed[] = [];
  for (const it of items) {
    if (txt(it, 'wp:post_type') !== 'post') continue;
    const status = txt(it, 'wp:status');
    if (status !== 'publish' && status !== 'draft') continue;

    const meta = new Map<string, string[]>();
    for (const m of Array.from(it.getElementsByTagName('wp:postmeta'))) {
      const key = txt(m, 'wp:meta_key');
      meta.set(key, [...(meta.get(key) || []), txt(m, 'wp:meta_value')]);
    }
    const first = (k: string) => meta.get(k)?.[0] || '';
    const cats = Array.from(it.getElementsByTagName('category'));
    const slug = txt(it, 'wp:post_name') || `articulo-${txt(it, 'wp:post_id')}`;

    posts.push({
      wp_id: Number(txt(it, 'wp:post_id')),
      slug: decodeURIComponent(slug),
      title: txt(it, 'title') || 'Sin título',
      body: it.getElementsByTagName('content:encoded')[0]?.textContent || '',
      excerpt: it.getElementsByTagName('excerpt:encoded')[0]?.textContent?.trim() || '',
      status: status as 'publish' | 'draft',
      date: txt(it, 'wp:post_date_gmt') !== '0000-00-00 00:00:00' ? txt(it, 'wp:post_date_gmt') : txt(it, 'wp:post_date'),
      category: cats.find((c) => c.getAttribute('domain') === 'category')?.textContent?.trim() || '',
      tags: cats.filter((c) => c.getAttribute('domain') === 'post_tag').map((c) => c.textContent?.trim() || ''),
      author: authors.get(txt(it, 'dc:creator')) || txt(it, 'dc:creator'),
      cover_image: attachments.get(first('_thumbnail_id')) || '',
      old_slugs: (meta.get('_wp_old_slug') || []).map((s) => decodeURIComponent(s)),
      seo_keyphrase: first('_yoast_wpseo_focuskw'),
      seo_title: first('_yoast_wpseo_title').replace(/%%[a-z_]+%%/gi, '').replace(/\s*[-|–—]\s*$/, '').trim(),
      seo_description: first('_yoast_wpseo_metadesc').replace(/%%[a-z_]+%%/gi, '').trim(),
    });
  }
  return posts;
}

export default function WordPressImporter() {
  const [posts, setPosts] = useState<Parsed[] | null>(null);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFile = async (file: File) => {
    setError(null);
    setPosts(null);
    setDone(false);
    setReading(true);
    try {
      setPosts(parseExport(await file.text()));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer el archivo.');
    } finally {
      setReading(false);
    }
  };

  const run = async () => {
    if (!posts) return;
    setRunning(true);
    setError(null);
    setProgress(0);
    for (let i = 0; i < posts.length; i += BATCH) {
      const res = await fetch('/api/admin/blog/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posts: posts.slice(i, i + BATCH) }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(`Error en los artículos ${i + 1}–${i + BATCH}: ${data.error || res.status}. Puedes volver a intentarlo: lo ya importado no se duplica.`);
        setRunning(false);
        return;
      }
      setProgress(Math.min(posts.length, i + BATCH));
    }
    setRunning(false);
    setDone(true);
  };

  const published = posts?.filter((p) => p.status === 'publish').length || 0;

  return (
    <div className="space-y-6 rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-neutral-700">
        <li>En WordPress: Herramientas → Exportar → Entradas (o Todo el contenido) → Descargar.</li>
        <li>Si lo bajaste comprimido (.zip), descomprímelo para tener el archivo .xml.</li>
        <li>Elige el archivo aquí. Se lee en tu computador; solo se envían los artículos.</li>
      </ol>

      <input
        type="file"
        accept=".xml,text/xml"
        disabled={reading || running}
        onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
        className="block text-sm"
      />

      {reading && <p className="text-sm text-neutral-600">Leyendo el archivo…</p>}
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {posts && (
        <div className="space-y-4">
          <p className="text-sm text-neutral-800">
            Encontrados <strong>{posts.length}</strong> artículos ({published} publicados y {posts.length - published} borradores),
            con su dirección, categoría, etiquetas, imagen destacada y SEO de Yoast.
          </p>
          <div className="max-h-56 overflow-auto rounded-xl border border-black/5 text-xs">
            {posts.slice(0, 50).map((p) => (
              <div key={p.wp_id} className="flex justify-between gap-3 border-b border-black/5 px-3 py-1.5">
                <span className="truncate">{p.title}</span>
                <span className="shrink-0 font-mono text-neutral-500">/{p.slug}</span>
              </div>
            ))}
            {posts.length > 50 && <p className="px-3 py-1.5 text-neutral-500">…y {posts.length - 50} más</p>}
          </div>

          {running || done ? (
            <div>
              <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
                <div className="h-full bg-[#133a73] transition-all" style={{ width: `${(progress / posts.length) * 100}%` }} />
              </div>
              <p className="mt-2 text-sm text-neutral-700">
                {done ? `¡Listo! Se importaron ${posts.length} artículos.` : `Importando… ${progress} de ${posts.length}`}
              </p>
              {done && (
                <Link href="/admin/blog" className="mt-3 inline-block font-semibold text-[#133a73] underline">
                  Ver los artículos
                </Link>
              )}
            </div>
          ) : (
            <button type="button" onClick={run} className="rounded-full bg-[#133a73] px-6 py-3 text-sm font-bold text-white">
              Importar {posts.length} artículos
            </button>
          )}
        </div>
      )}
    </div>
  );
}
