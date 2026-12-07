import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { MEDIA_COLUMNS, missingMediaTable, nameFromFile, saveMedia } from '@/lib/media';
import { MEDIA_BUCKET } from '@/lib/wpMedia';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MISSING = 'Falta preparar la biblioteca: ejecuta supabase_medios.sql en Supabase → SQL Editor.';

/** Lista la biblioteca de Medios, con buscador por nombre. */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const q = (req.nextUrl.searchParams.get('q') || '').trim().slice(0, 80);
  let query = supabaseAdmin.from('media').select(MEDIA_COLUMNS).order('created_at', { ascending: false }).limit(300);
  if (q) {
    for (const word of q.split(/\s+/).filter(Boolean)) query = query.ilike('name', `%${word.replace(/[%_]/g, '')}%`);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: missingMediaTable(error.message) ? MISSING : error.message, missing: missingMediaTable(error.message) }, { status: 500 });
  return NextResponse.json({ items: data || [] });
}

/**
 * Sube imágenes a la biblioteca (multipart: file + name, se pueden mandar varias).
 * Con JSON { action: 'import' } registra las imágenes que ya estaban subidas antes de Medios.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  if ((req.headers.get('content-type') || '').includes('application/json')) {
    const body = await req.json().catch(() => ({}));
    if (body?.action !== 'import') return NextResponse.json({ error: 'Acción no válida' }, { status: 400 });
    return importExisting(auth);
  }

  const form = await req.formData();
  const files = form.getAll('file').filter((f): f is File => f instanceof File);
  const names = form.getAll('name').map(String);
  if (files.length === 0) return NextResponse.json({ error: 'No se envió ninguna imagen.' }, { status: 400 });
  if (files.length > 20) return NextResponse.json({ error: 'Máximo 20 imágenes a la vez.' }, { status: 400 });

  const items = [];
  const errors: string[] = [];
  for (let i = 0; i < files.length; i++) {
    try {
      items.push(await saveMedia(files[i], names[i] || nameFromFile(files[i].name), auth.user?.email || null));
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error';
      if (missingMediaTable(msg)) return NextResponse.json({ error: MISSING }, { status: 500 });
      errors.push(`${files[i].name}: ${msg}`);
    }
  }
  if (items.length) {
    await logAdminAction(auth, 'creó', 'medios', { label: items.map((m) => m.name).join(', ') }, items.length > 1 ? { imágenes: items.length } : undefined);
  }
  if (!items.length) return NextResponse.json({ error: errors.join(' · ') || 'No se pudo subir.' }, { status: 400 });
  return NextResponse.json({ items, errors });
}

/** Registra en la biblioteca las imágenes subidas antes de que existiera Medios. */
async function importExisting(auth: NonNullable<Awaited<ReturnType<typeof verifyAdmin>>>) {
  const rows: { name: string; url: string; bucket: string; path: string; size_bytes: number | null; created_by: string | null }[] = [];

  // 1. Miniaturas y portadas subidas desde los formularios (bucket thumbnails)
  for (let offset = 0; offset < 5000; offset += 1000) {
    const { data, error } = await supabaseAdmin.storage.from('thumbnails').list('', { limit: 1000, offset, sortBy: { column: 'created_at', order: 'asc' } });
    if (error || !data?.length) break;
    for (const f of data) {
      if (!f.id || !/\.(jpe?g|png|webp|gif|svg|avif)$/i.test(f.name)) continue;
      rows.push({
        name: 'Imagen subida ' + (f.created_at ? new Date(f.created_at).toLocaleDateString('es-CO', { timeZone: 'America/Bogota' }) : ''),
        url: supabaseAdmin.storage.from('thumbnails').getPublicUrl(f.name).data.publicUrl,
        bucket: 'thumbnails',
        path: f.name,
        size_bytes: typeof f.metadata?.size === 'number' ? f.metadata.size : null,
        created_by: null,
      });
    }
    if (data.length < 1000) break;
  }

  // 2. Imágenes traídas de WordPress para el blog
  const { data: migrated } = await supabaseAdmin.from('media_migrations').select('old_path, new_url, new_bytes').limit(5000);
  for (const m of migrated || []) {
    if (!m.new_url) continue;
    const file = String(m.old_path || '').split('/').pop() || 'imagen';
    rows.push({
      name: nameFromFile(file),
      url: m.new_url,
      bucket: MEDIA_BUCKET,
      path: String(m.new_url).split(`/${MEDIA_BUCKET}/`)[1] || '',
      size_bytes: m.new_bytes ? Number(m.new_bytes) : null,
      created_by: null,
    });
  }

  let added = 0;
  for (let i = 0; i < rows.length; i += 500) {
    const { data, error } = await supabaseAdmin
      .from('media')
      .upsert(rows.slice(i, i + 500), { onConflict: 'url', ignoreDuplicates: true })
      .select('id');
    if (error) return NextResponse.json({ error: missingMediaTable(error.message) ? MISSING : error.message }, { status: 500 });
    added += data?.length || 0;
  }
  if (added) await logAdminAction(auth, 'importó', 'medios', { label: `${added} imágenes ya subidas` });
  return NextResponse.json({ added, found: rows.length });
}
