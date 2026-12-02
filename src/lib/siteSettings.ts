import { supabaseAdmin } from './supabaseAdmin';

export interface TrackingSettings {
  /** Píxel de Meta (Facebook/Instagram): solo números. */
  metaPixelId: string;
  /** Etiquetas de Google: G-XXXX (Analytics) y/o AW-XXXX (Ads). */
  googleTagIds: string[];
}

export const EMPTY_TRACKING: TrackingSettings = { metaPixelId: '', googleTagIds: [] };

const META_RE = /^\d{8,20}$/;
const GOOGLE_RE = /^(G|AW)-[A-Z0-9]{4,20}$/;

/** Limpia y valida lo que llega del panel o de la base de datos. */
export function normalizeTracking(raw: unknown): { value: TrackingSettings; errors: string[] } {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const errors: string[] = [];
  const meta = String(obj.metaPixelId ?? '').trim();
  if (meta && !META_RE.test(meta)) errors.push('El ID del píxel de Meta debe tener solo números (por ejemplo 2240183352845347).');
  const list = Array.isArray(obj.googleTagIds) ? obj.googleTagIds : String(obj.googleTagIds ?? '').split(/[\s,]+/);
  const google: string[] = [];
  for (const item of list) {
    const id = String(item).trim().toUpperCase();
    if (!id) continue;
    if (!GOOGLE_RE.test(id)) errors.push(`"${id}" no parece un ID de Google válido (debe empezar por G- o AW-).`);
    else if (!google.includes(id)) google.push(id);
  }
  return { value: { metaPixelId: META_RE.test(meta) ? meta : '', googleTagIds: google.slice(0, 5) }, errors };
}

export async function getTrackingSettings(): Promise<TrackingSettings> {
  try {
    const { data } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'tracking').maybeSingle();
    return normalizeTracking(data?.value).value;
  } catch {
    return EMPTY_TRACKING;
  }
}
