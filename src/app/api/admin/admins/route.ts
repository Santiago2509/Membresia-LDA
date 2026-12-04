import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { isAdminEmail } from '@/lib/membership';
import { logAdminAction } from '@/lib/adminLog';
import { ROLE_LABEL } from '@/lib/adminAccess';
import { MIN_PASSWORD, cleanRole, findUserIdByEmail } from '@/lib/adminUsers';

export const dynamic = 'force-dynamic';

/**
 * Agrega un administrador (solo super administradores). Si la cuenta no existe, se crea con
 * la contraseña indicada y ya confirmada: no se envía ningún correo.
 */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').trim().slice(0, 120) || null;
  const password = typeof body.password === 'string' ? body.password : '';
  const role = cleanRole(body.role);
  const sections = Array.isArray(body.sections) ? body.sections.map(String).slice(0, 30) : null;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Escribe un correo válido (con @).' }, { status: 400 });
  if (!role) return NextResponse.json({ error: 'Elige el tipo de administrador.' }, { status: 400 });
  if (isAdminEmail(email)) return NextResponse.json({ error: 'Ese correo ya es super administrador fijo.' }, { status: 400 });
  if (password && password.length < MIN_PASSWORD) {
    return NextResponse.json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` }, { status: 400 });
  }

  let userId = await findUserIdByEmail(email);
  if (!userId) {
    if (!password) return NextResponse.json({ error: 'Esa persona no tiene cuenta todavía: escribe una contraseña para crearla.' }, { status: 400 });
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: name ? { full_name: name } : undefined,
    });
    if (error || !data.user) return NextResponse.json({ error: error?.message || 'No se pudo crear la cuenta.' }, { status: 400 });
    userId = data.user.id;
  } else if (password) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from('admins').upsert({
    id: userId,
    email,
    full_name: name,
    role,
    sections: role === 'editor' ? sections : null,
    created_by: auth.user?.email || null,
  });
  if (error) {
    const missing = /role|sections|created_by|column/i.test(error.message);
    return NextResponse.json(
      { error: missing ? 'Falta ejecutar supabase_administradores.sql en Supabase.' : error.message },
      { status: 500 }
    );
  }

  await logAdminAction(auth, 'creó', 'administradores', { id: userId, label: `${email} (${ROLE_LABEL[role]})` });
  return NextResponse.json({ ok: true, id: userId });
}
