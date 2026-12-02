import { supabaseAdmin } from '@/lib/supabaseAdmin';

export interface LandingPage {
  id: string;
  slug: string;
  title: string;
  html: string;
  status: 'draft' | 'published';
  seo_keyphrase: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_image: string | null;
  seo_noindex: boolean;
  created_at: string;
  updated_at: string;
}

/** Direcciones que ya usa la plataforma y no pueden ser una landing. */
const RESERVED = new Set([
  'admin', 'api', 'aula', 'catalogo', 'checkout', 'contacto', 'cursos', 'equipo', 'login',
  'restablecer', 'testimonios', 'blog', 'robots.txt', 'sitemap.xml', 'favicon.ico', '_next',
  'politica-de-privacidad', 'wp-content', 'wp-admin', 'feed',
]);

/** Convierte un texto en una dirección válida: minúsculas, sin tildes, con guiones. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function slugError(slug: string): string | null {
  if (!slug) return 'Escribe la dirección de la landing.';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return 'Usa solo letras minúsculas, números y guiones (sin tildes ni espacios).';
  if (RESERVED.has(slug)) return `"/${slug}" ya la usa la plataforma. Elige otra dirección.`;
  return null;
}

/** Landing publicada por su dirección (null si no existe, es borrador o falta la tabla). */
export async function getPublishedLanding(slug: string): Promise<LandingPage | null> {
  const { data, error } = await supabaseAdmin
    .from('landing_pages')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error || !data) return null;
  return data as LandingPage;
}
