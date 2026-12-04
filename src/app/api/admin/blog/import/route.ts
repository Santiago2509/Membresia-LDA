import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { sanitizeArticleHtml } from '@/lib/landingHtml';
import { plainText } from '@/lib/blog';

export const dynamic = 'force-dynamic';

interface ImportedPost {
  wp_id: number;
  slug: string;
  title: string;
  body: string;
  excerpt?: string;
  status: 'publish' | 'draft';
  date?: string;
  category?: string;
  tags?: string[];
  author?: string;
  cover_image?: string;
  old_slugs?: string[];
  seo_keyphrase?: string;
  seo_title?: string;
  seo_description?: string;
}

/**
 * Recibe un lote de artículos leídos del archivo de exportación de WordPress (el
 * navegador lo lee y los envía de a poco) y los guarda. Si un artículo ya se había
 * importado (mismo ID de WordPress), se actualiza.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { posts } = (await req.json()) as { posts: ImportedPost[] };
  if (!Array.isArray(posts) || posts.length === 0 || posts.length > 40) {
    return NextResponse.json({ error: 'Lote inválido' }, { status: 400 });
  }

  const s = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const rows = posts
    .filter((p) => p && Number.isFinite(p.wp_id) && p.slug && p.title)
    .map((p) => {
      const body = sanitizeArticleHtml(String(p.body || ''));
      const date = p.date ? new Date(p.date.replace(' ', 'T') + 'Z') : null;
      return {
        wp_id: Math.trunc(p.wp_id),
        slug: String(p.slug).toLowerCase().slice(0, 200),
        title: String(p.title).slice(0, 400),
        body,
        body_format: 'html',
        excerpt: s(p.excerpt, 1000) || plainText(body, 200) || null,
        status: p.status === 'publish' ? 'published' : 'draft',
        published_at: date && !isNaN(date.getTime()) ? date.toISOString() : null,
        category: s(p.category, 120),
        tags: Array.isArray(p.tags) ? p.tags.slice(0, 80).map((t) => String(t).slice(0, 120)) : [],
        author: s(p.author, 120),
        cover_image: s(p.cover_image, 1000),
        old_slugs: Array.isArray(p.old_slugs) ? p.old_slugs.filter((o) => o && o !== p.slug).slice(0, 20) : [],
        seo_keyphrase: s(p.seo_keyphrase, 200),
        seo_title: s(p.seo_title, 300),
        seo_description: s(p.seo_description, 600),
        updated_at: new Date().toISOString(),
      };
    });

  const { error } = await supabaseAdmin.from('blog_posts').upsert(rows, { onConflict: 'wp_id' });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'importó', 'blog', { label: `${rows.length} artículos desde WordPress` });
  return NextResponse.json({ success: true, saved: rows.length });
}
