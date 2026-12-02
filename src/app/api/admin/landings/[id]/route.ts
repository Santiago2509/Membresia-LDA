import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { saveLanding } from '@/lib/landingSave';

export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { data, error } = await supabaseAdmin.from('landing_pages').select('*').eq('id', id).maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Landing no encontrada' }, { status: 404 });
  return NextResponse.json({ landing: data });
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  return saveLanding(await req.json(), id);
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { id } = await params;
  const { error } = await supabaseAdmin.from('landing_pages').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
