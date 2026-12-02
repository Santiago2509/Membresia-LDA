import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BOT_RE, bogotaDayStart, classifySource, deviceFromUA, visitorHash } from '@/lib/analytics';

export const dynamic = 'force-dynamic';

const TYPES = new Set(['pageview', 'whatsapp', 'subscribe']);
const PRIVATE = /^\/(admin|aula|checkout|login|restablecer|api)(\/|$)/;
const done = () => new NextResponse(null, { status: 204 });

/** Recibe las visitas y clics de la página (estadísticas propias, sin cookies). */
export async function POST(req: NextRequest) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (!ua || BOT_RE.test(ua)) return done();
    const text = await req.text();
    if (text.length > 4000) return done();
    const body = JSON.parse(text || '{}');

    const type = String(body.type || '');
    let path = String(body.path || '').split(/[?#]/)[0].slice(0, 300);
    try {
      path = decodeURIComponent(path);
    } catch {}
    if (!TYPES.has(type) || !path.startsWith('/') || PRIVATE.test(path)) return done();

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
    const visitor = visitorHash(ip, ua);
    const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
    const own = classifySource(String(body.q || ''), String(body.ref || ''), host);

    // Primera actividad de hoy de esta persona: para saber por dónde entró y heredar la campaña
    const { data: first } = await supabaseAdmin
      .from('analytics_events')
      .select('source, medium, campaign, ad_content, referrer_host')
      .eq('visitor', visitor)
      .gte('created_at', bogotaDayStart())
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    const inherit = own.source === 'Directo' && !own.campaign && first;
    let city: string | null = null;
    try {
      city = req.headers.get('x-vercel-ip-city') ? decodeURIComponent(req.headers.get('x-vercel-ip-city')!) : null;
    } catch {}

    await supabaseAdmin.from('analytics_events').insert({
      type,
      path,
      visitor,
      is_entry: type === 'pageview' && !first,
      source: inherit ? first.source : own.source,
      medium: inherit ? first.medium : own.medium,
      campaign: inherit ? first.campaign : own.campaign,
      ad_content: inherit ? first.ad_content : own.adContent,
      referrer_host: inherit ? first.referrer_host : own.referrerHost,
      device: deviceFromUA(ua),
      country: req.headers.get('x-vercel-ip-country') || null,
      city: city ? city.slice(0, 80) : null,
      target: typeof body.target === 'string' ? body.target.slice(0, 200) : null,
    });
  } catch {
    // Las estadísticas nunca deben romper nada
  }
  return done();
}
