import sharp from 'sharp';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { MEDIA_BUCKET, ensureMediaBucket } from '@/lib/wpMedia';

export const MEDIA_MAX_WIDTH = 1600;
export const MEDIA_MAX_BYTES = 15 * 1024 * 1024;

export interface MediaRow {
  id: string;
  name: string;
  url: string;
  bucket: string | null;
  path: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  created_at: string;
  created_by: string | null;
}

export const MEDIA_COLUMNS = 'id, name, url, bucket, path, width, height, size_bytes, created_at, created_by';

/** Texto seguro para nombres de archivo: sin tildes, espacios ni signos. */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'imagen'
  );
}

/** Nombre legible a partir del nombre del archivo ("foto_curso-1.jpg" → "foto curso 1"). */
export function nameFromFile(fileName: string): string {
  return fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Imagen';
}

export function missingMediaTable(message?: string | null): boolean {
  return !!message && /media|schema cache|relation/i.test(message) && !/bucket/i.test(message);
}

/**
 * Comprime la imagen (WebP, máximo 1600 px de ancho), la guarda en Storage y la registra
 * en la biblioteca de Medios con su nombre.
 */
export async function saveMedia(file: File, name: string, createdBy: string | null): Promise<MediaRow> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo no es una imagen.');
  if (file.size > MEDIA_MAX_BYTES) throw new Error('La imagen pesa más de 15 MB.');
  const original = Buffer.from(await file.arrayBuffer());
  // GIF (puede ser animado) y SVG se guardan tal cual
  const keep = /image\/(gif|svg\+xml)/.test(file.type);
  let out = original;
  let width: number | null = null;
  let height: number | null = null;
  let contentType = file.type;
  let ext = file.type === 'image/gif' ? 'gif' : 'svg';
  if (!keep) {
    const { data, info } = await sharp(original, { failOn: 'none' })
      .rotate()
      .resize({ width: MEDIA_MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer({ resolveWithObject: true });
    out = data;
    width = info.width;
    height = info.height;
    contentType = 'image/webp';
    ext = 'webp';
  }
  const cleanName = name.trim().slice(0, 120) || nameFromFile(file.name);
  const path = `medios/${slugify(cleanName)}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.${ext}`;
  await ensureMediaBucket();
  const { error: upErr } = await supabaseAdmin.storage
    .from(MEDIA_BUCKET)
    .upload(path, out, { contentType, upsert: false, cacheControl: '31536000' });
  if (upErr) throw new Error(upErr.message);
  const url = supabaseAdmin.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
  const { data: row, error } = await supabaseAdmin
    .from('media')
    .insert({ name: cleanName, url, bucket: MEDIA_BUCKET, path, width, height, size_bytes: out.length, created_by: createdBy })
    .select(MEDIA_COLUMNS)
    .single();
  if (error) {
    await supabaseAdmin.storage.from(MEDIA_BUCKET).remove([path]);
    throw new Error(error.message);
  }
  return row as MediaRow;
}

/** Dónde se usa una imagen (cursos, contenido, artículos, landings), para no borrar algo en uso. */
export async function mediaUsage(url: string): Promise<string[]> {
  const like = `%${url}%`;
  const [courses, content, covers, bodies, landings, landingSeo] = await Promise.all([
    supabaseAdmin.from('courses').select('title').eq('cover_url', url).limit(5),
    supabaseAdmin.from('content').select('title').eq('thumbnail_url', url).limit(5),
    supabaseAdmin.from('blog_posts').select('title').eq('cover_image', url).limit(5),
    supabaseAdmin.from('blog_posts').select('title').ilike('body', like).limit(5),
    supabaseAdmin.from('landing_pages').select('title').ilike('html', like).limit(5),
    supabaseAdmin.from('landing_pages').select('title').eq('seo_image', url).limit(5),
  ]);
  const out = new Set<string>();
  for (const r of courses.data || []) out.add(`Curso: ${r.title}`);
  for (const r of content.data || []) out.add(`Contenido: ${r.title}`);
  for (const r of [...(covers.data || []), ...(bodies.data || [])]) out.add(`Artículo: ${r.title}`);
  for (const r of [...(landings.data || []), ...(landingSeo.data || [])]) out.add(`Landing: ${r.title}`);
  return [...out];
}
