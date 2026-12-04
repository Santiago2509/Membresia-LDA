import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { logAdminAction } from '@/lib/adminLog';
import { normalizeTracking } from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

/** Guarda los códigos de seguimiento (píxel de Meta, etiquetas de Google). */
export async function PUT(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { value, errors } = normalizeTracking(body.tracking);
  if (errors.length) return NextResponse.json({ error: errors.join(' ') }, { status: 400 });
  const { error } = await supabaseAdmin
    .from('site_settings')
    .upsert({ key: 'tracking', value, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'cambió', 'configuracion', { label: 'Píxeles y etiquetas de seguimiento' });
  return NextResponse.json({ ok: true, tracking: value });
}
