import type { MetadataRoute } from 'next';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

/** Mapa del sitio para Google. Se actualiza solo con los cursos y lecciones publicados. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/catalogo`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/equipo`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/testimonios`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/contacto`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/politica-de-privacidad`, lastModified: now, changeFrequency: 'yearly', priority: 0.2 },
  ];

  try {
    const [{ data: courses }, { data: lessons }] = await Promise.all([
      supabaseAdmin.from('courses').select('id, created_at, updated_at'),
      supabaseAdmin.from('content').select('id, created_at, updated_at'),
    ]);
    for (const c of courses || []) {
      pages.push({
        url: `${SITE_URL}/cursos/${c.id}`,
        lastModified: new Date(c.updated_at || c.created_at),
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
    for (const l of lessons || []) {
      pages.push({
        url: `${SITE_URL}/aula/contenido/${l.id}`,
        lastModified: new Date(l.updated_at || l.created_at),
        changeFrequency: 'monthly',
        priority: 0.6,
      });
    }
  } catch (error) {
    console.error('No se pudo armar el mapa del sitio con el contenido:', error);
  }

  try {
  // Artículos del blog publicados
  pages.push({ url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: 'daily', priority: 0.8 });
  const { data: posts } = await supabaseAdmin
    .from('blog_posts')
    .select('slug, updated_at')
    .eq('status', 'published')
    .eq('seo_noindex', false);
  for (const p of posts || []) {
    pages.push({ url: `${SITE_URL}/${p.slug}`, lastModified: new Date(p.updated_at), changeFrequency: 'monthly', priority: 0.6 });
  }

  // Landings publicadas que sí deben aparecer en Google
  const { data: landings } = await supabaseAdmin
    .from('landing_pages')
    .select('slug, updated_at')
    .eq('status', 'published')
    .eq('seo_noindex', false);
  for (const l of landings || []) {
    pages.push({ url: `${SITE_URL}/${l.slug}`, lastModified: new Date(l.updated_at), changeFrequency: 'monthly', priority: 0.7 });
  }

  } catch (error) {
    console.error('No se pudieron agregar artículos o landings al mapa del sitio:', error);
  }

  try {
    // Cuestionarios publicados (ej. /test-de-ansiedad)
    const { data: quizzes } = await supabaseAdmin
      .from('quizzes')
      .select('slug, updated_at')
      .eq('status', 'published')
      .eq('seo_noindex', false);
    for (const q of quizzes || []) {
      pages.push({ url: `${SITE_URL}/${q.slug}`, lastModified: new Date(q.updated_at), changeFrequency: 'monthly', priority: 0.7 });
    }
  } catch (error) {
    console.error('No se pudieron agregar los cuestionarios al mapa del sitio:', error);
  }

  return pages;
}
