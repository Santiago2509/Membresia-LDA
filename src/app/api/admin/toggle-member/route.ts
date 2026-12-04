import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { labelOf, logAdminAction } from '@/lib/adminLog';

export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { membershipId, newStatus } = await req.json();
  if (!membershipId || !['active', 'canceled'].includes(newStatus)) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('memberships')
    .update({ 
      status: newStatus,
      updated_at: new Date().toISOString()
    })
    .eq('id', membershipId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAdminAction(auth, newStatus === 'active' ? 'activó' : 'desactivó', 'suscriptores', {
    id: membershipId,
    label: `Membresía de ${data?.user_id ? await labelOf('profiles', data.user_id, 'email') : membershipId}`,
  });
  return NextResponse.json({ success: true, membership: data });
}
