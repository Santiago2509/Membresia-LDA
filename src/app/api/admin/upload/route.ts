import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { missingMediaTable, nameFromFile, saveMedia } from '@/lib/media';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Subida rápida desde un formulario: también queda en la biblioteca de Medios, comprimida. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No se envió ningún archivo' }, { status: 400 });
  try {
    const item = await saveMedia(file, String(form.get('name') || '') || nameFromFile(file.name), auth.user?.email || null);
    return NextResponse.json({ success: true, publicUrl: item.url, item });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Error';
    return NextResponse.json(
      { error: missingMediaTable(msg) ? 'Falta preparar la biblioteca: ejecuta supabase_medios.sql en Supabase → SQL Editor.' : msg },
      { status: 500 }
    );
  }
}
