import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { normalizeEmail, normalizePhone, upsertContact } from '@/lib/quizzes';

export const dynamic = 'force-dynamic';

/** Agrega un contacto a mano (por ejemplo, alguien que escribió por WhatsApp). */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 120) || null;
  const phone = normalizePhone(String(body.dial || ''), String(body.phone || ''));
  const email = normalizeEmail(String(body.email || ''));
  if (!phone && !email) return NextResponse.json({ error: 'Escribe al menos un teléfono o un correo válido.' }, { status: 400 });
  try {
    const id = await upsertContact({ name, phone, email, origin: 'Agregado a mano', source: String(body.source || '').slice(0, 60) || null, consent: false });
    await logAdminAction(auth, 'creó', 'contactos', { id, label: name || 'Contacto agregado a mano' });
    return NextResponse.json({ success: true, id });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
