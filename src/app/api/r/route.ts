import { NextRequest, NextResponse } from 'next/server';
import { gzipSync } from 'zlib';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BOT_RE, classifySource, visitorHash } from '@/lib/analytics';
import { DEVICES, MAX_CHUNKS, MAX_CHUNK_BYTES, RECORDINGS_BUCKET, cleanPath, cleanupOldData, ensureRecordingsBucket } from '@/lib/replay';

export const dynamic = 'force-dynamic';

const done = () => new NextResponse(null, { status: 204 });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Grabaciones de sesión: recibe los pedazos que manda el navegador (solo de quien aceptó
 * las cookies de estadísticas) y los guarda comprimidos en Storage.
 */
export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (!ua || BOT_RE.test(ua)) return done();
    const text = await req.text();
    if (!text || text.length > MAX_CHUNK_BYTES) return done();
    const body = JSON.parse(text);

    const id = String(body.id || '');
    const seq = Number(body.seq);
    const path = cleanPath(body.path);
    const device = DEVICES.has(String(body.device)) ? String(body.device) : null;
    const events = Array.isArray(body.events) ? body.events : [];
    if (!UUID.test(id) || !Number.isInteger(seq) || seq < 0 || seq > MAX_CHUNKS || !path || events.length === 0) return done();

    const timestamps = events.map((e: { timestamp?: unknown }) => Number(e?.timestamp)).filter(Number.isFinite);
    if (timestamps.length !== events.length) return done();

    const { data: existing } = await supabaseAdmin.from('session_recordings').select('chunks').eq('id', id).maybeSingle();
    if (existing && existing.chunks >= MAX_CHUNKS) return done();

    await ensureRecordingsBucket();
    const file = gzipSync(Buffer.from(JSON.stringify(events)));
    const { error } = await supabaseAdmin.storage
      .from(RECORDINGS_BUCKET)
      .upload(`${id}/${String(seq).padStart(5, '0')}.json.gz`, file, { contentType: 'application/gzip', upsert: true });
    if (error) return done();

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
    const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
    const source = existing ? null : classifySource(String(body.q || ''), String(body.ref || ''), host).source;

    await supabaseAdmin.rpc('recording_add_chunk', {
      p_id: id,
      p_visitor: visitorHash(ip, ua),
      p_device: device,
      p_country: req.headers.get('x-vercel-ip-country') || null,
      p_source: source,
      p_path: path,
      p_first_ts: Math.min(...timestamps),
      p_last_ts: Math.max(...timestamps),
      p_bytes: file.length,
      p_clicks: Math.max(0, Math.min(1000, Number(body.clicks) || 0)),
      p_whatsapp: body.wa === true,
      p_width: Number.isFinite(Number(body.w)) ? Math.round(Number(body.w)) : null,
      p_height: Number.isFinite(Number(body.h)) ? Math.round(Number(body.h)) : null,
    });

    if (!existing && Math.random() < 0.05) await cleanupOldData();
  } catch {
    // Las estadísticas nunca deben romper nada
  }
  return done();
}
