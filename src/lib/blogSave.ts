import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { slugError } from '@/lib/landings';

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

/** Fila de blog_posts a partir del cuerpo de una petición del panel. */
export function blogRowFromBody(body: Record<string, unknown>) {
  const status = body.status === 'published' ? 'published' : 'draft';
  const publishedAt = text(body.published_at, 40);
  return {
    title: String(body.title || '').trim().slice(0, 400),
    slug: String(body.slug || '').trim().toLowerCase(),
    excerpt: text(body.excerpt, 1000),
    body: String(body.body || '').slice(0, 2_000_000),
    body_format: body.body_format === 'markdown' ? 'markdown' : 'html',
    cover_image: text(body.cover_image, 1000),
    category: text(body.category, 120),
    tags: Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 80) : [],
    author: text(body.author, 120),
    status,
    published_at: publishedAt || (status === 'published' ? new Date().toISOString() : null),
    seo_keyphrase: text(body.seo_keyphrase, 200),
    seo_title: text(body.seo_title, 300),
    seo_description: text(body.seo_description, 600),
    seo_noindex: Boolean(body.seo_noindex),
    updated_at: new Date().toISOString(),
  };
}

export async function saveBlogPost(body: Record<string, unknown>, id: string | null) {
  const row = blogRowFromBody(body);
  if (!row.title) return NextResponse.json({ error: 'Escribe el título del artículo.' }, { status: 400 });
  const invalid = slugError(row.slug);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const { data: landing } = await supabaseAdmin.from('landing_pages').select('id').eq('slug', row.slug).maybeSingle();
  if (landing) return NextResponse.json({ error: `Ya hay una landing con la dirección "/${row.slug}".` }, { status: 409 });

  const query = id
    ? supabaseAdmin.from('blog_posts').update(row).eq('id', id).select().single()
    : supabaseAdmin.from('blog_posts').insert(row).select().single();
  const { data, error } = await query;
  if (error) {
    const message = error.code === '23505' ? `Ya existe un artículo con la dirección "/${row.slug}".` : error.message;
    return NextResponse.json({ error: message }, { status: error.code === '23505' ? 409 : 500 });
  }
  return NextResponse.json({ success: true, post: data });
}
