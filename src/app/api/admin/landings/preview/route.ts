import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { extractHeadings, sanitizeLandingHtml } from '@/lib/landingHtml';

export const dynamic = 'force-dynamic';

/** Devuelve el código ya limpio y sus títulos H1–H6, para la vista previa del panel. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const { html } = await req.json();
  const clean = sanitizeLandingHtml(String(html || '').slice(0, 1_500_000));
  return NextResponse.json({ html: clean, headings: extractHeadings(clean) });
}
