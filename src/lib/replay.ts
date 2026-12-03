import { supabaseAdmin } from '@/lib/supabaseAdmin';

/** Configuración compartida de mapas de calor y grabaciones de sesión. */
export const RECORDINGS_BUCKET = 'grabaciones';
export const RECORDING_RETENTION_DAYS = 30;
export const HEATMAP_RETENTION_DAYS = 90;
/** Máximo de pedazos por grabación (≈ 30 min de navegación activa). */
export const MAX_CHUNKS = 400;
/** Tamaño máximo de un pedazo recibido (bytes). */
export const MAX_CHUNK_BYTES = 3_000_000;

export const PRIVATE_PATH = /^\/(admin|checkout|login|restablecer|api)(\/|$)|^\/aula\/perfil(\/|$)/;
export const DEVICES = new Set(['desktop', 'tablet', 'mobile']);

export function cleanPath(raw: unknown): string | null {
  let path = String(raw || '').split(/[?#]/)[0].slice(0, 300);
  try {
    path = decodeURIComponent(path);
  } catch {}
  if (!path.startsWith('/') || PRIVATE_PATH.test(path)) return null;
  return path;
}

let bucketReady = false;
export async function ensureRecordingsBucket() {
  if (bucketReady) return;
  const { data } = await supabaseAdmin.storage.getBucket(RECORDINGS_BUCKET);
  if (!data) await supabaseAdmin.storage.createBucket(RECORDINGS_BUCKET, { public: false });
  bucketReady = true;
}

/** Borra los archivos de una grabación en Storage. */
export async function removeRecordingFiles(id: string) {
  for (let i = 0; i < 10; i++) {
    const { data } = await supabaseAdmin.storage.from(RECORDINGS_BUCKET).list(id, { limit: 1000 });
    if (!data || data.length === 0) return;
    await supabaseAdmin.storage.from(RECORDINGS_BUCKET).remove(data.map((f) => `${id}/${f.name}`));
    if (data.length < 1000) return;
  }
}

/** Limpieza automática: se llama de vez en cuando al recibir datos. */
export async function cleanupOldData() {
  const day = 86400000;
  const recCut = new Date(Date.now() - RECORDING_RETENTION_DAYS * day).toISOString();
  const mapCut = new Date(Date.now() - HEATMAP_RETENTION_DAYS * day).toISOString();
  await supabaseAdmin.from('heatmap_clicks').delete().lt('created_at', mapCut);
  await supabaseAdmin.from('heatmap_scrolls').delete().lt('created_at', mapCut);
  const { data: old } = await supabaseAdmin.from('session_recordings').select('id').lt('updated_at', recCut).limit(50);
  for (const r of old || []) {
    await removeRecordingFiles(r.id);
    await supabaseAdmin.from('session_recordings').delete().eq('id', r.id);
  }
}

export function formatDuration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m ? `${m} min ${String(s % 60).padStart(2, '0')} s` : `${s} s`;
}
