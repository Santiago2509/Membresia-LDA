import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BOT_RE } from '@/lib/analytics';
import { DEVICES, cleanPath } from '@/lib/replay';

export const dynamic = 'force-dynamic';

const done = () => new NextResponse(null, { status: 204 });
const num = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const str = (v: unknown, n: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);

/**
 * Mapas de calor: recibe, al salir de cada página, los clics y hasta dónde bajó la persona.
 * Anónimo: no guarda quién es, solo posiciones.
 */
export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (!ua || BOT_RE.test(ua)) return done();
    const text = await req.text();
    if (text.length > 30000) return done();
    const body = JSON.parse(text || '{}');

    const path = cleanPath(body.path);
    const device = String(body.device || '');
    if (!path || !DEVICES.has(device)) return done();
    const pageW = num(body.w, 0, 10000);
    const pageH = num(body.h, 0, 200000);

    const clicks = (Array.isArray(body.clicks) ? body.clicks : []).slice(0, 60).flatMap((c: Record<string, unknown>) => {
      const x = num(c.x, 0, 1);
      const y = num(c.y, 0, 200000);
      if (x === null || y === null) return [];
      return [{
        path,
        device,
        selector: str(c.s, 600),
        rx: num(c.rx, 0, 1),
        ry: num(c.ry, 0, 1),
        x,
        y: Math.round(y),
        page_w: pageW === null ? null : Math.round(pageW),
        page_h: pageH === null ? null : Math.round(pageH),
        label: str(c.l, 80),
      }];
    });
    if (clicks.length) await supabaseAdmin.from('heatmap_clicks').insert(clicks);

    const depth = num(body.depth, 0, 200000);
    if (depth !== null && pageH) {
      await supabaseAdmin.from('heatmap_scrolls').insert({ path, device, depth: Math.round(Math.min(depth, pageH)), page_h: Math.round(pageH) });
    }
  } catch {
    // Las estadísticas nunca deben romper nada
  }
  return done();
}
