import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabaseAdmin';
import { slugError } from './landings';
import { normalizeConfig } from './quizShared';

/** Crea o actualiza un cuestionario. */
export async function saveQuiz(body: Record<string, unknown>, id: string | null) {
  const title = String(body.title || '').trim();
  const slug = String(body.slug || '').trim().toLowerCase();
  if (!title) return NextResponse.json({ error: 'Escribe el nombre del cuestionario.' }, { status: 400 });
  const invalid = slugError(slug);
  if (invalid) return NextResponse.json({ error: invalid.replace('de la landing', 'del cuestionario') }, { status: 400 });

  // La dirección no puede chocar con una landing o un artículo
  const [{ data: landing }, { data: post }] = await Promise.all([
    supabaseAdmin.from('landing_pages').select('id').eq('slug', slug).maybeSingle(),
    supabaseAdmin.from('blog_posts').select('id').eq('slug', slug).maybeSingle(),
  ]);
  if (landing) return NextResponse.json({ error: `Ya hay una landing en "/${slug}". Elige otra dirección.` }, { status: 409 });
  if (post) return NextResponse.json({ error: `Ya hay un artículo del blog en "/${slug}". Elige otra dirección.` }, { status: 409 });

  const config = normalizeConfig(body.config);
  const status = body.status === 'published' ? 'published' : 'draft';
  if (status === 'published') {
    if (!config.questions.length) return NextResponse.json({ error: 'Agrega al menos una pregunta antes de publicar.' }, { status: 400 });
    const empty = config.questions.findIndex((q) => !q.text || ((q.type === 'single' || q.type === 'multiple') && (q.options.length < 2 || q.options.some((o) => !o.label))));
    if (empty >= 0) return NextResponse.json({ error: `La pregunta ${empty + 1} está incompleta (texto u opciones vacías).` }, { status: 400 });
  }

  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const row = {
    title: title.slice(0, 200),
    slug,
    description: text(body.description, 600),
    status,
    config,
    seo_title: text(body.seo_title, 300),
    seo_description: text(body.seo_description, 600),
    seo_noindex: Boolean(body.seo_noindex),
    updated_at: new Date().toISOString(),
  };
  const query = id
    ? supabaseAdmin.from('quizzes').update(row).eq('id', id).select().single()
    : supabaseAdmin.from('quizzes').insert(row).select().single();
  const { data, error } = await query;
  if (error) {
    const message = error.code === '23505' ? `Ya existe un cuestionario con la dirección "/${slug}".` : error.message;
    return NextResponse.json({ error: message }, { status: error.code === '23505' ? 409 : 500 });
  }
  return NextResponse.json({ success: true, quiz: data });
}
