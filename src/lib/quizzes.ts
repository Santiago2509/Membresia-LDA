import { supabaseAdmin } from './supabaseAdmin';
import { normalizeConfig, type PublicQuiz } from './quizShared';

/** Cuestionario publicado por su dirección (null si no existe, es borrador o falta la tabla). */
export async function getPublishedQuiz(slug: string): Promise<(PublicQuiz & { seo_title: string | null; seo_description: string | null; seo_noindex: boolean }) | null> {
  const { data, error } = await supabaseAdmin
    .from('quizzes')
    .select('id, slug, title, description, config, seo_title, seo_description, seo_noindex')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error || !data) return null;
  return { ...data, config: normalizeConfig(data.config) };
}

const EMBED_RE = /\[cuestionario:\s*([a-z0-9]+(?:-[a-z0-9]+)*)\s*\]/gi;

/**
 * Cambia los códigos [cuestionario:direccion] de una landing o artículo por un espacio
 * donde se muestra el cuestionario, y trae los cuestionarios publicados que se usan.
 */
export async function prepareQuizEmbeds(html: string): Promise<{ html: string; quizzes: PublicQuiz[] }> {
  const slugs = [...new Set([...html.matchAll(EMBED_RE)].map((m) => m[1].toLowerCase()))].slice(0, 5);
  if (!slugs.length) return { html, quizzes: [] };
  const { data } = await supabaseAdmin
    .from('quizzes')
    .select('id, slug, title, description, config')
    .in('slug', slugs)
    .eq('status', 'published');
  const quizzes = (data || []).map((q) => ({ ...q, config: normalizeConfig(q.config) })) as PublicQuiz[];
  const found = new Set(quizzes.map((q) => q.slug));
  const slot = (slug: string) => (found.has(slug.toLowerCase()) ? `<div data-lda-quiz="${slug.toLowerCase()}"></div>` : '');
  const out = html
    .replace(/<p>\s*\[cuestionario:\s*([a-z0-9-]+)\s*\]\s*<\/p>/gi, (_, s: string) => slot(s))
    .replace(EMBED_RE, (_, s: string) => slot(s));
  return { html: out, quizzes };
}

/**
 * Teléfono con indicativo: "norm" solo números (ej. 573117606107, para buscar y para WhatsApp)
 * y "display" para leer (ej. +57 3117606107). null si no es válido.
 */
export function normalizePhone(dial: string, number: string): { norm: string; display: string } | null {
  const d = (dial || '').replace(/\D/g, '');
  let n = (number || '').replace(/\D/g, '');
  if (!n) return null;
  if (d && n.startsWith(d) && n.length > 10) n = n.slice(d.length);
  n = n.replace(/^0+/, '');
  const full = d + n;
  return full.length >= 8 && full.length <= 15 ? { norm: full, display: d ? `+${d} ${n}` : `+${n}` } : null;
}

export function normalizeEmail(email: string): string | null {
  const e = (email || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 200 ? e : null;
}

interface ContactInput {
  name: string | null;
  phone: { norm: string; display: string } | null;
  email: string | null;
  origin: string;
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  ad_content?: string | null;
  first_path?: string | null;
  consent: boolean;
}

/**
 * Guarda el contacto sin duplicarlo: si ya existe alguien con ese teléfono o correo, lo
 * actualiza (completa datos y conserva por dónde llegó la primera vez).
 */
export async function upsertContact(input: ContactInput): Promise<string | null> {
  if (!input.phone && !input.email) return null;
  const now = new Date().toISOString();
  const filters = [input.phone ? `phone_norm.eq.${input.phone.norm}` : null, input.email ? `email_norm.eq.${input.email}` : null].filter(Boolean).join(',');
  const { data: existing } = await supabaseAdmin.from('contacts').select('*').or(filters).limit(1).maybeSingle();

  if (existing) {
    const patch: Record<string, unknown> = { updated_at: now, last_activity_at: now };
    if (input.name) patch.name = input.name;
    if (input.phone && !existing.phone_norm) Object.assign(patch, { phone: input.phone.display, phone_norm: input.phone.norm });
    if (input.email && !existing.email_norm) Object.assign(patch, { email: input.email, email_norm: input.email });
    if (input.consent) patch.consent_at = now;
    if (existing.status === 'descartado') patch.status = 'nuevo';
    await supabaseAdmin.from('contacts').update(patch).eq('id', existing.id);
    return existing.id as string;
  }

  const { data, error } = await supabaseAdmin
    .from('contacts')
    .insert({
      name: input.name,
      phone: input.phone?.display || null,
      phone_norm: input.phone?.norm || null,
      email: input.email,
      email_norm: input.email,
      origin: input.origin.slice(0, 200),
      source: input.source || null,
      medium: input.medium || null,
      campaign: input.campaign || null,
      ad_content: input.ad_content || null,
      first_path: input.first_path || null,
      consent_at: input.consent ? now : null,
    })
    .select('id')
    .single();
  if (error) {
    // Dos envíos casi al mismo tiempo: el segundo encuentra el que ya se creó
    if (error.code === '23505') {
      const { data: again } = await supabaseAdmin.from('contacts').select('id').or(filters).limit(1).maybeSingle();
      return (again?.id as string) || null;
    }
    throw new Error(error.message);
  }
  return data.id as string;
}
