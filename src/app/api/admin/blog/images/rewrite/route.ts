import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { findWpImageUrls, wpPath } from '@/lib/wpMedia';
import { plainText } from '@/lib/blog';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Reemplaza en los artículos las direcciones viejas de imágenes por las de Supabase.
 * Opcional: quita el aviso "Has clic aquí --> Guía Rápida para la Ansiedad".
 * Se ejecuta por páginas (offset) para no exceder el tiempo.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { offset = 0, removeGuideLink = false, removeMissing = false } = await req.json();
  const pageSize = 40;

  const { data: map, error: mapErr } = await supabaseAdmin.from('media_migrations').select('old_path, new_url');
  if (mapErr) return NextResponse.json({ error: mapErr.message }, { status: 500 });
  const byPath = new Map((map || []).map((m) => [m.old_path, m.new_url as string]));

  const { data: posts, error } = await supabaseAdmin
    .from('blog_posts')
    .select('id, body, cover_image, excerpt')
    .order('id')
    .range(offset, offset + pageSize - 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let changed = 0;
  for (const post of posts || []) {
    let body: string = post.body || '';
    for (const url of findWpImageUrls(body)) {
      const next = byPath.get(wpPath(url) || '');
      if (next) body = body.split(url).join(next);
    }
    // Imágenes de WordPress que no se pudieron copiar porque ya no existen: se quitan
    if (removeMissing) {
      for (const url of findWpImageUrls(body)) {
        if (byPath.has(wpPath(url) || '')) continue;
        const esc = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        body = body
          .replace(new RegExp(`<a[^>]*href="${esc}"[^>]*>\\s*(<img[^>]*>)\\s*</a>`, 'gi'), '$1')
          .replace(new RegExp(`<img[^>]*src="${esc}"[^>]*>`, 'gi'), '');
      }
    }
    // srcset con varios tamaños de WordPress: se quita (la imagen nueva ya está optimizada)
    body = body.replace(/\s(?:srcset|sizes)="[^"]*nelsonarturopsicologo\.com\/wp-content[^"]*"/gi, '');
    if (removeGuideLink) {
      body = body.replace(/Has clic aqu[ií]\s*(?:-|&#8211;|–)*(?:&gt;|>)\s*(?:<b>\s*<\/b>)?\s*<a[^>]*>[\s\S]*?Gu[ií]a R[aá]pida[\s\S]*?<\/a>\s*(?:<br\s*\/?>)?/gi, '');
    }
    const cover = post.cover_image ? byPath.get(wpPath(post.cover_image) || '') || post.cover_image : post.cover_image;
    let excerpt: string | null = post.excerpt;
    if (removeGuideLink && excerpt && /^Has clic aqu/i.test(excerpt)) excerpt = plainText(body, 200) || null;
    if (body !== post.body || cover !== post.cover_image || excerpt !== post.excerpt) {
      const { error: upErr } = await supabaseAdmin
        .from('blog_posts')
        .update({ body, cover_image: cover, excerpt })
        .eq('id', post.id);
      if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
      changed++;
    }
  }
  return NextResponse.json({ processed: (posts || []).length, changed, done: (posts || []).length < pageSize });
}
