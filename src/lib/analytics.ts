import { createHash } from 'crypto';

/** Navegadores automáticos (Google, Facebook, monitores…): no cuentan como visitas. */
export const BOT_RE =
  /bot|crawl|spider|slurp|facebookexternalhit|facebookcatalog|whatsapp\/|telegrambot|preview|headless|lighthouse|pagespeed|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http|java\/|vercel|scrapy|ahrefs|semrush|bingpreview|petalbot|bytespider|gptbot|claudebot|perplexity/i;

export interface Attribution {
  source: string;
  medium: string | null;
  campaign: string | null;
  adContent: string | null;
  referrerHost: string | null;
}

const clip = (v: unknown, n = 120) => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s ? s.slice(0, n) : null;
};

const SOURCE_ALIASES: [RegExp, string][] = [
  [/^(fb|facebook|ig|instagram|meta|an|msg|messenger)$/i, 'Facebook / Instagram'],
  [/^(google|adwords|gads|youtube_ads)$/i, 'Google'],
  [/^(youtube|yt)$/i, 'YouTube'],
  [/^(whatsapp|wa)$/i, 'WhatsApp'],
  [/^tiktok$/i, 'TikTok'],
  [/^(email|correo|newsletter|mailchimp|mailpoet)$/i, 'Correo'],
];

const REFERRER_SOURCES: [RegExp, string, string][] = [
  [/(^|\.)google\./, 'Google', 'búsqueda'],
  [/(^|\.)bing\.com$/, 'Bing', 'búsqueda'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo', 'búsqueda'],
  [/(^|\.)yahoo\./, 'Yahoo', 'búsqueda'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|messenger\.com)$/, 'Facebook / Instagram', 'redes'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'redes'],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, 'WhatsApp', 'redes'],
  [/(^|\.)tiktok\.com$/, 'TikTok', 'redes'],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'X (Twitter)', 'redes'],
  [/(^|\.)linkedin\.com$/, 'LinkedIn', 'redes'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'ChatGPT', 'IA'],
  [/(^|\.)perplexity\.ai$/, 'Perplexity', 'IA'],
  [/(^|\.)(gemini\.google\.com|copilot\.microsoft\.com)$/, 'IA', 'IA'],
];

const PAID = /^(cpc|ppc|paid|paid_social|paidsocial|ads?|anuncio|display|cpm|sponsored)$/i;

/** De dónde llegó la persona: parámetros utm, identificadores de anuncios o la página anterior. */
export function classifySource(query: string, referrer: string, ownHost: string): Attribution {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
  } catch {
    params = new URLSearchParams();
  }
  let referrerHost: string | null = null;
  try {
    if (referrer) {
      const h = new URL(referrer).hostname.toLowerCase().replace(/^www\./, '');
      if (h && h !== ownHost.replace(/^www\./, '')) referrerHost = h;
    }
  } catch {}

  const utmSource = clip(params.get('utm_source'), 60);
  const utmMedium = clip(params.get('utm_medium'), 60);
  const campaign = clip(params.get('utm_campaign'));
  const adContent = clip(params.get('utm_content'));
  const fromMetaAd = params.has('fbclid');
  const fromGoogleAd = params.has('gclid') || params.has('gbraid') || params.has('wbraid');

  if (utmSource) {
    const alias = SOURCE_ALIASES.find(([re]) => re.test(utmSource));
    const source = alias ? alias[1] : utmSource.charAt(0).toUpperCase() + utmSource.slice(1);
    const medium = utmMedium ? (PAID.test(utmMedium) ? 'anuncio' : utmMedium.toLowerCase()) : fromMetaAd || fromGoogleAd ? 'anuncio' : null;
    return { source, medium, campaign, adContent, referrerHost };
  }
  if (fromGoogleAd) return { source: 'Google', medium: 'anuncio', campaign, adContent, referrerHost };
  if (fromMetaAd) return { source: 'Facebook / Instagram', medium: 'anuncio', campaign, adContent, referrerHost };
  if (referrerHost) {
    const match = REFERRER_SOURCES.find(([re]) => re.test(referrerHost!));
    if (match) return { source: match[1], medium: match[2], campaign, adContent, referrerHost };
    return { source: referrerHost, medium: 'referencia', campaign, adContent, referrerHost };
  }
  return { source: 'Directo', medium: null, campaign, adContent, referrerHost: null };
}

export function deviceFromUA(ua: string): string {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return 'Tableta';
  if (/mobi|iphone|ipod|android|windows phone/i.test(ua)) return 'Celular';
  return 'Computador';
}

/** Fecha de hoy en Colombia (AAAA-MM-DD). */
export function bogotaDate(d = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(d);
}

/** Inicio del día de hoy en Colombia (UTC-5, sin horario de verano). */
export function bogotaDayStart(d = new Date()): string {
  return new Date(`${bogotaDate(d)}T00:00:00-05:00`).toISOString();
}

/**
 * Código anónimo del visitante: resumen irreversible de IP + navegador + una clave secreta
 * que cambia cada día. No se guarda la IP ni se usan cookies.
 */
export function visitorHash(ip: string, ua: string): string {
  const secret = process.env.ANALYTICS_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'lda';
  const daily = createHash('sha256').update(`${secret}|${bogotaDate()}`).digest('hex');
  return createHash('sha256').update(`${daily}|${ip}|${ua}`).digest('hex').slice(0, 24);
}
