import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { labelOf, logAdminAction } from '@/lib/adminLog';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };
const STATUSES = ['nuevo', 'contactado', 'agendado', 'paciente', 'descartado'];

/** Cambia el estado, las notas o el nombre de un contacto. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.status === 'string' && STATUSES.includes(body.status)) patch.status = body.status;
  if (typeof body.notes === 'string') patch.notes = body.notes.slice(0, 5000) || null;
  if (typeof body.name === 'string') patch.name = body.name.trim().slice(0, 120) || null;
  const id = (await params).id;
  const { error } = await supabaseAdmin.from('contacts').update(patch).eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'editó', 'contactos', { id, label: await labelOf('contacts', id, 'name') }, { campos: Object.keys(patch).filter((k) => k !== 'updated_at') });
  return NextResponse.json({ success: true });
}

/** Borra el contacto y todas sus respuestas (derecho de supresión, Ley 1581). */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const id = (await params).id;
  const label = await labelOf('contacts', id, 'name');
  const { error } = await supabaseAdmin.from('contacts').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'borró', 'contactos', { id, label });
  return NextResponse.json({ success: true });
}
