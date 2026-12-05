import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { ROLE_LABEL } from '@/lib/adminAccess';
import { MIN_PASSWORD, cleanRole } from '@/lib/adminUsers';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

/** Cambia el tipo, las secciones, el nombre o la contraseña de un administrador. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { data: current } = await supabaseAdmin.from('admins').select('id, email, role').eq('id', id).maybeSingle();
  if (!current) return NextResponse.json({ error: 'No encontrado' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const update: Record<string, unknown> = {};
  const changes: string[] = [];

  if (body.role !== undefined) {
    const role = cleanRole(body.role);
    if (!role) return NextResponse.json({ error: 'Tipo no válido.' }, { status: 400 });
    if (id === auth.user?.id && role !== 'super') {
      return NextResponse.json({ error: 'No puedes quitarte a ti mismo el permiso de super administrador.' }, { status: 400 });
    }
    update.role = role;
    update.sections = role === 'editor' && Array.isArray(body.sections) ? body.sections.map(String).slice(0, 30) : null;
    changes.push(`tipo: ${ROLE_LABEL[role]}`);
  }
  if (typeof body.name === 'string') {
    update.full_name = body.name.trim().slice(0, 120) || null;
  }
  if (Object.keys(update).length) {
    const { error } = await supabaseAdmin.from('admins').update(update).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (typeof body.password === 'string' && body.password) {
    if (body.password.length < MIN_PASSWORD) {
      return NextResponse.json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` }, { status: 400 });
    }
    const { error } = await supabaseAdmin.auth.admin.updateUserById(id, { password: body.password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    changes.push('contraseña');
  }

  await logAdminAction(auth, 'editó', 'administradores', { id, label: current.email }, changes.length ? { cambios: changes } : undefined);
  return NextResponse.json({ ok: true });
}

/** Quita el acceso al panel (la cuenta sigue existiendo, por si también es miembro). */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  if (id === auth.user?.id) return NextResponse.json({ error: 'No puedes quitarte a ti mismo.' }, { status: 400 });
  const { data: current } = await supabaseAdmin.from('admins').select('email').eq('id', id).maybeSingle();
  const { error } = await supabaseAdmin.from('admins').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // Cuentas antiguas también tenían acceso por profiles.role = 'admin': se retira para que quitar sea quitar
  await supabaseAdmin.from('profiles').update({ role: 'user' }).eq('id', id).eq('role', 'admin');
  await logAdminAction(auth, 'borró', 'administradores', { id, label: current?.email || id });
  return NextResponse.json({ ok: true });
}
