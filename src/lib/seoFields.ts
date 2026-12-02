import type { PostgrestError } from '@supabase/supabase-js';

export interface SeoFields {
  seo_keyphrase: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_noindex: boolean;
}

/** Toma los campos SEO del cuerpo de una petición (si vienen). */
export function pickSeoFields(body: Record<string, unknown>): Partial<SeoFields> {
  if (!('seo_title' in body) && !('seo_keyphrase' in body) && !('seo_description' in body)) return {};
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  return {
    seo_keyphrase: text(body.seo_keyphrase, 200),
    seo_title: text(body.seo_title, 300),
    seo_description: text(body.seo_description, 600),
    seo_noindex: Boolean(body.seo_noindex),
  };
}

/** true si el error es porque aún no se ejecutó supabase_seo.sql (faltan las columnas seo_*). */
export function isMissingSeoColumns(error: PostgrestError | null): boolean {
  return Boolean(error && (error.code === '42703' || error.code === 'PGRST204') && /seo_/i.test(error.message || ''));
}

/**
 * Ejecuta una escritura con los campos SEO y, si las columnas aún no existen,
 * la repite sin ellos para que guardar nunca falle por esto.
 */
export async function withSeoFallback<T extends { error: PostgrestError | null }>(
  seo: Partial<SeoFields>,
  run: (extra: Partial<SeoFields>) => PromiseLike<T>
): Promise<T> {
  const result = await run(seo);
  if (Object.keys(seo).length > 0 && isMissingSeoColumns(result.error)) {
    return run({});
  }
  return result;
}

/**
 * Lee los campos SEO de una lección o curso. Devuelve null si aún no existen las
 * columnas (no se ejecutó supabase_seo.sql) o si no hay fila.
 */
export async function getSeoFields(table: 'content' | 'courses', id: string): Promise<SeoFields | null> {
  const { supabaseAdmin } = await import('@/lib/supabaseAdmin');
  const { data, error } = await supabaseAdmin
    .from(table)
    .select('seo_keyphrase, seo_title, seo_description, seo_noindex')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;
  return data as SeoFields;
}
