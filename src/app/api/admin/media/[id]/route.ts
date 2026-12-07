import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { MEDIA_COLUMNS, mediaUsage } from '@/lib/media';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Cambia el nombre de una imagen (para encontrarla con el buscador). */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name || '').trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: 'Escribe un nombre.' }, { status: 400 });
  const { data: before } = await supabaseAdmin.from('media').select('name').eq('id', id).maybeSingle();
  const { data, error } = await supabaseAdmin.from('media').update({ name }).eq('id', id).select(MEDIA_COLUMNS).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'editó', 'medios', { id, label: name }, before?.name && before.name !== name ? { antes: before.name } : undefined);
  return NextResponse.json({ item: data });
}

/** Lista dónde se usa la imagen (GET) para avisar antes de borrar. */
export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { data } = await supabaseAdmin.from('media').select('url').eq('id', id).maybeSingle();
  if (!data) return NextResponse.json({ error: 'No existe' }, { status: 404 });
  return NextResponse.json({ usage: await mediaUsage(data.url) });
}

/** Borra la imagen de la biblioteca y del almacenamiento, solo si no se usa en ningún lado. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { data: item } = await supabaseAdmin.from('media').select('name, url, bucket, path').eq('id', id).maybeSingle();
  if (!item) return NextResponse.json({ error: 'No existe' }, { status: 404 });
  const usage = await mediaUsage(item.url);
  if (usage.length) {
    return NextResponse.json({ error: `No se puede borrar: se usa en ${usage.join(', ')}. Cámbiala allí primero.`, usage }, { status: 409 });
  }
  if (item.bucket && item.path) await supabaseAdmin.storage.from(item.bucket).remove([item.path]);
  const { error } = await supabaseAdmin.from('media').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'borró', 'medios', { id, label: item.name });
  return NextResponse.json({ ok: true });
}
