import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { normalizePath } from '@/lib/redirects';

export const dynamic = 'force-dynamic';

function validDestination(d: string) {
  return d.startsWith('/') || /^https?:\/\//i.test(d);
}

/**
 * Guarda una o varias redirecciones: { items: [{ source, destination, note? }] }.
 * Para cargar el documento de la empresa se pueden pegar muchas a la vez.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { items } = (await req.json()) as { items: { source: string; destination: string; note?: string }[] };
  if (!Array.isArray(items) || items.length === 0 || items.length > 500) {
    return NextResponse.json({ error: 'Lista inválida' }, { status: 400 });
  }
  const rows = [];
  const errors: string[] = [];
  for (const it of items) {
    const source = normalizePath(String(it.source || ''));
    const destination = String(it.destination || '').trim();
    if (source === '/' || !destination || !validDestination(destination)) {
      errors.push(`${it.source} → ${it.destination}`);
      continue;
    }
    if (normalizePath(destination) === source) {
      errors.push(`${it.source} apunta a sí misma`);
      continue;
    }
    rows.push({ source_path: source, destination, note: it.note?.slice(0, 300) || null });
  }
  if (rows.length) {
    const { error } = await supabaseAdmin.from('redirects').upsert(rows, { onConflict: 'source_path' });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await supabaseAdmin.from('not_found_log').delete().in('path', rows.map((r) => r.source_path));
  }
  if (rows.length) {
    await logAdminAction(auth, 'creó', 'redirecciones', { label: rows.length === 1 ? `${rows[0].source_path} → ${rows[0].destination}` : `${rows.length} redirecciones` }, rows.length > 1 ? { redirecciones: rows.slice(0, 50).map((r) => `${r.source_path} → ${r.destination}`) } : undefined);
  }
  return NextResponse.json({ saved: rows.length, errors });
}

export async function DELETE(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { source, notFound } = await req.json();
  const table = notFound ? 'not_found_log' : 'redirects';
  const column = notFound ? 'path' : 'source_path';
  const { error } = await supabaseAdmin.from(table).delete().eq(column, String(source));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'borró', 'redirecciones', { label: notFound ? `${source} (de la lista de direcciones que no existen)` : String(source) });
  return NextResponse.json({ success: true });
}
