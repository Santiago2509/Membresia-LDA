import { NextRequest, NextResponse } from 'next/server';
import { gunzipSync } from 'zlib';
import { verifyAdmin } from '@/lib/authAdmin';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { RECORDINGS_BUCKET, removeRecordingFiles } from '@/lib/replay';
import { logAdminAction } from '@/lib/adminLog';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Devuelve todos los eventos de una grabación, en orden, para reproducirla en el panel. */
export async function GET(req: NextRequest, { params }: Ctx) {
  if (!(await verifyAdmin(req))) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { data: files, error } = await supabaseAdmin.storage.from(RECORDINGS_BUCKET).list(id, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const names = (files || []).map((f) => f.name).filter((n) => n.endsWith('.json.gz')).sort();
  const parts = await Promise.all(
    names.map(async (name) => {
      const { data } = await supabaseAdmin.storage.from(RECORDINGS_BUCKET).download(`${id}/${name}`);
      if (!data) return [];
      try {
        return JSON.parse(gunzipSync(Buffer.from(await data.arrayBuffer())).toString('utf8')) as { timestamp: number }[];
      } catch {
        return [];
      }
    })
  );
  const events = parts.flat().sort((a, b) => a.timestamp - b.timestamp);
  return NextResponse.json({ events });
}

/** Borra una grabación. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  await removeRecordingFiles(id);
  await supabaseAdmin.from('session_recordings').delete().eq('id', id);
  await logAdminAction(auth, 'borró', 'estadisticas', { id, label: 'Grabación de sesión' });
  return NextResponse.json({ ok: true });
}
