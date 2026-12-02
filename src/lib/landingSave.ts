import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { sanitizeLandingHtml } from '@/lib/landingHtml';
import { slugError } from '@/lib/landings';

/** Crea o actualiza una landing (el código se guarda ya limpio). */
export async function saveLanding(body: Record<string, unknown>, id: string | null) {
  const title = String(body.title || '').trim();
  const slug = String(body.slug || '').trim().toLowerCase();
  if (!title) return NextResponse.json({ error: 'Escribe el nombre de la landing.' }, { status: 400 });
  const invalid = slugError(slug);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });

  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const row = {
    title: title.slice(0, 300),
    slug,
    html: sanitizeLandingHtml(String(body.html || '').slice(0, 1_500_000)),
    status: body.status === 'published' ? 'published' : 'draft',
    seo_keyphrase: text(body.seo_keyphrase, 200),
    seo_title: text(body.seo_title, 300),
    seo_description: text(body.seo_description, 600),
    seo_image: text(body.seo_image, 1000),
    seo_noindex: Boolean(body.seo_noindex),
    updated_at: new Date().toISOString(),
  };

  const query = id
    ? supabaseAdmin.from('landing_pages').update(row).eq('id', id).select().single()
    : supabaseAdmin.from('landing_pages').insert(row).select().single();
  const { data, error } = await query;
  if (error) {
    const message = error.code === '23505' ? `Ya existe una landing con la dirección "/${slug}".` : error.message;
    return NextResponse.json({ error: message }, { status: error.code === '23505' ? 409 : 500 });
  }
  return NextResponse.json({ success: true, landing: data });
}
