import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { MEDIA_BUCKET, collectBlogWpImages, ensureMediaBucket, wpPath } from '@/lib/wpMedia';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_WIDTH = 1600;

/** Lista las imágenes de WordPress que usan los artículos y cuáles ya se copiaron. */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  try {
    const urls = await collectBlogWpImages();
    const { data: done, error } = await supabaseAdmin.from('media_migrations').select('old_path, original_bytes, new_bytes');
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const migrated = new Map((done || []).map((d) => [d.old_path, d]));
    return NextResponse.json({
      images: urls.map((url) => ({ url, migrated: migrated.has(wpPath(url) || '') })),
      migratedOriginalBytes: (done || []).reduce((s, d) => s + Number(d.original_bytes || 0), 0),
      migratedNewBytes: (done || []).reduce((s, d) => s + Number(d.new_bytes || 0), 0),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Error' }, { status: 500 });
  }
}

/**
 * action "measure": pesa las imágenes (sin copiarlas).
 * action "copy": las descarga de WordPress, las comprime a WebP (máx. 1600 px) y las sube a Supabase.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { action, urls } = (await req.json()) as { action: 'measure' | 'copy'; urls: string[] };
  if (!Array.isArray(urls) || urls.length === 0 || urls.length > 10) {
    return NextResponse.json({ error: 'Lote inválido' }, { status: 400 });
  }
  const valid = urls.filter((u) => wpPath(u));

  if (action === 'measure') {
    const results = await Promise.all(
      valid.map(async (url) => {
        try {
          const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
          return { url, bytes: Number(res.headers.get('content-length') || 0), ok: res.ok };
        } catch {
          return { url, bytes: 0, ok: false };
        }
      })
    );
    return NextResponse.json({ results });
  }

  await ensureMediaBucket();
  const results = [];
  for (const url of valid) {
    const path = wpPath(url)!;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`WordPress respondió ${res.status}`);
      const original = Buffer.from(await res.arrayBuffer());
      const isGif = /\.gif$/i.test(path);
      const out = isGif
        ? original
        : await sharp(original, { failOn: 'none' })
            .rotate()
            .resize({ width: MAX_WIDTH, withoutEnlargement: true })
            .webp({ quality: 80 })
            .toBuffer();
      const storagePath = path.replace(/^\/wp-content\/uploads\//, '').replace(/\.(jpe?g|png|webp)$/i, isGif ? '$&' : '.webp');
      const { error: upErr } = await supabaseAdmin.storage
        .from(MEDIA_BUCKET)
        .upload(storagePath, out, { contentType: isGif ? 'image/gif' : 'image/webp', upsert: true, cacheControl: '31536000' });
      if (upErr) throw new Error(upErr.message);
      const newUrl = supabaseAdmin.storage.from(MEDIA_BUCKET).getPublicUrl(storagePath).data.publicUrl;
      const { error: dbErr } = await supabaseAdmin
        .from('media_migrations')
        .upsert({ old_path: path, new_url: newUrl, original_bytes: original.length, new_bytes: out.length });
      if (dbErr) throw new Error(dbErr.message);
      results.push({ url, ok: true, originalBytes: original.length, newBytes: out.length });
    } catch (e) {
      results.push({ url, ok: false, error: e instanceof Error ? e.message : 'Error' });
    }
  }
  return NextResponse.json({ results });
}
