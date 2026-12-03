import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { LEGACY_WP_URL } from '@/lib/redirects';

/**
 * Direcciones viejas de imágenes de WordPress (/wp-content/uploads/...) → la imagen
 * copiada en Supabase, con redirección permanente. Conserva el tráfico de Google Imágenes
 * y los enlaces externos a esas imágenes.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const oldPath = `/wp-content/uploads/${path.map((p) => decodeURIComponent(p)).join('/')}`;
  const { data } = await supabaseAdmin.from('media_migrations').select('new_url').eq('old_path', oldPath).maybeSingle();
  if (data?.new_url) return NextResponse.redirect(data.new_url, 308);
  // Lo que no se copió a Supabase (imágenes de las landings de Elementor, PDFs, etc.) sigue en el
  // WordPress de respaldo. Redirección temporal: si algún día se copia, pasará a la de arriba.
  if (oldPath.includes('..')) return new NextResponse('Imagen no encontrada', { status: 404 });
  return NextResponse.redirect(`${LEGACY_WP_URL}${oldPath.split('/').map(encodeURIComponent).join('/')}`, 302);
}
