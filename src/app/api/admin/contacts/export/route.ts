import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';

export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v);
  // Evita que Excel ejecute fórmulas que vengan en los datos
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Descarga los contactos en un archivo que abre Excel (CSV con ; y tildes correctas). */
export async function GET(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await supabaseAdmin
      .from('contacts')
      .select('created_at, name, phone, phone_norm, email, status, origin, source, medium, campaign, ad_content, first_path, notes, last_activity_at')
      .order('created_at', { ascending: false })
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  const head = ['Fecha', 'Nombre', 'Teléfono (indicativo y número)', 'WhatsApp', 'Correo', 'Estado', 'Origen', 'Fuente', 'Medio', 'Campaña', 'Anuncio', 'Página de entrada', 'Notas', 'Última actividad'];
  const keys = ['created_at', 'name', 'phone', 'whatsapp', 'email', 'status', 'origin', 'source', 'medium', 'campaign', 'ad_content', 'first_path', 'notes', 'last_activity_at'];
  const fmt = (k: string, v: unknown, r: Record<string, unknown>) => {
    if (k.endsWith('_at') && v) return new Date(String(v)).toLocaleString('es-CO', { timeZone: 'America/Bogota' });
    // Sin el "+" inicial, para que Excel lo muestre como texto y no como número o fórmula
    if (k === 'phone' && typeof v === 'string') return v.replace(/^\+/, '');
    if (k === 'whatsapp') return r.phone_norm ? `https://wa.me/${r.phone_norm}` : '';
    return v;
  };
  const csv = '﻿' + [head.map(cell).join(';'), ...rows.map((r) => keys.map((k) => cell(fmt(k, r[k], r))).join(';'))].join('\r\n');
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="contactos-libre-de-ansiedad-${date}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
