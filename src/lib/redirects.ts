import { supabaseAdmin } from '@/lib/supabaseAdmin';

/** Normaliza una dirección: con barra inicial, sin barra final, en minúsculas y decodificada. */
export function normalizePath(path: string): string {
  let p = path.trim();
  try {
    if (/^https?:\/\//i.test(p)) p = new URL(p).pathname;
    p = decodeURIComponent(p);
  } catch {
    /* se deja como venga */
  }
  p = '/' + p.replace(/^\/+/, '').replace(/\/+$/, '');
  return p.toLowerCase();
}

/** Destino de una redirección guardada en el panel (y suma la visita). */
export async function findRedirect(path: string): Promise<string | null> {
  const source = normalizePath(path);
  const { data, error } = await supabaseAdmin.from('redirects').select('destination').eq('source_path', source).maybeSingle();
  if (error || !data) return null;
  void supabaseAdmin.rpc('log_redirect_hit', { p_path: source });
  return (data as { destination: string }).destination;
}

/** Reglas fijas para direcciones típicas de WordPress. */
export function wordpressPatternRedirect(segments: string[]): string | null {
  const [first, second] = segments.map((s) => s.toLowerCase());
  if (first === 'category' && second) return `/blog?categoria=${encodeURIComponent(second.charAt(0).toUpperCase() + second.slice(1))}`;
  if (['tag', 'author', 'feed', 'page', 'comments'].includes(first)) return '/blog';
  if (['wp-admin', 'wp-login.php'].includes(first)) return '/admin/login';
  return null;
}

/** Registra una dirección que no existe, para mostrarla en el panel. */
export function logNotFound(path: string) {
  const p = normalizePath(path).slice(0, 300);
  // Se ignoran rutas de archivos que suelen pedir los robots
  if (/\.(php|env|xml|txt|js|css|map|ico|png|jpe?g|gif|svg|webp)$/i.test(p) || p.includes('/wp-includes')) return;
  void supabaseAdmin.rpc('log_not_found', { p_path: p });
}
