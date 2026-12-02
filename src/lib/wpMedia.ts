import { supabaseAdmin } from '@/lib/supabaseAdmin';

/** Dominios desde donde vienen las imágenes viejas de WordPress. */
const WP_HOSTS = ['nelsonarturopsicologo.com', 'www.nelsonarturopsicologo.com'];

export const MEDIA_BUCKET = 'blog-media';

/** Direcciones de imágenes de WordPress dentro de un texto. */
export function findWpImageUrls(text: string): string[] {
  const re = /https?:\/\/(?:www\.)?nelsonarturopsicologo\.com\/wp-content\/uploads\/[^\s"'<>()]+?\.(?:jpe?g|png|gif|webp)/gi;
  return Array.from(new Set((text || '').match(re) || []));
}

/** Ruta de una imagen de WordPress sin dominio: /wp-content/uploads/2026/06/foto.jpg */
export function wpPath(url: string): string | null {
  try {
    const u = new URL(url);
    if (!WP_HOSTS.includes(u.hostname.toLowerCase()) || !u.pathname.startsWith('/wp-content/uploads/')) return null;
    return decodeURIComponent(u.pathname);
  } catch {
    return null;
  }
}

/** Crea el bucket público de imágenes si aún no existe. */
export async function ensureMediaBucket() {
  const { data } = await supabaseAdmin.storage.getBucket(MEDIA_BUCKET);
  if (!data) await supabaseAdmin.storage.createBucket(MEDIA_BUCKET, { public: true });
}

/** Todas las imágenes de WordPress usadas por los artículos (cuerpo e imagen destacada). */
export async function collectBlogWpImages(): Promise<string[]> {
  const urls = new Set<string>();
  const pageSize = 200;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabaseAdmin
      .from('blog_posts')
      .select('body, cover_image')
      .range(from, from + pageSize - 1);
    if (error) throw new Error(error.message);
    for (const row of data || []) {
      findWpImageUrls(row.body).forEach((u) => urls.add(u));
      if (row.cover_image && wpPath(row.cover_image)) urls.add(row.cover_image);
    }
    if (!data || data.length < pageSize) break;
  }
  return Array.from(urls);
}
