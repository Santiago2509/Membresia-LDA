import { supabaseAdmin } from '@/lib/supabaseAdmin';
import type { AdminSection } from '@/lib/adminAccess';

type Actor = { user: { id?: string; email?: string | null } } | null | undefined;

export type AdminAction = 'creó' | 'editó' | 'borró' | 'publicó' | 'despublicó' | 'importó' | 'activó' | 'desactivó' | 'cambió';

/**
 * Deja una línea en el historial del panel: quién hizo qué y sobre qué.
 * Nunca rompe la acción principal si el historial falla (por ejemplo, antes de ejecutar el SQL).
 */
export async function logAdminAction(
  actor: Actor,
  action: AdminAction,
  section: AdminSection,
  target?: { id?: string | number | null; label?: string | null },
  details?: Record<string, unknown>
) {
  try {
    await supabaseAdmin.from('admin_activity').insert({
      actor_id: actor?.user?.id || null,
      actor_email: actor?.user?.email || null,
      action,
      section,
      target_id: target?.id != null ? String(target.id).slice(0, 200) : null,
      target_label: target?.label ? String(target.label).slice(0, 300) : null,
      details: details || null,
    });
  } catch {
    // El historial es informativo
  }
}

type Saved = { id?: string | number; title?: string; name?: string; slug?: string; status?: string; published?: boolean; is_premium?: boolean };

/**
 * Registra en el historial el resultado de un guardado (solo si salió bien) y devuelve la
 * misma respuesta. Toma el título y el estado de lo que se guardó.
 */
export async function logResult(res: Response, actor: Actor, action: AdminAction, section: AdminSection) {
  if (!res.ok) return res;
  let obj: Saved | null = null;
  try {
    const json = (await res.clone().json()) as Record<string, Saved | undefined>;
    obj = json.post || json.landing || json.quiz || json.item || json.course || null;
  } catch {}
  const status = obj?.status || (typeof obj?.published === 'boolean' ? (obj.published ? 'published' : 'draft') : undefined);
  await logAdminAction(
    actor,
    action,
    section,
    { id: obj?.id, label: obj?.title || obj?.name || obj?.slug },
    status ? { estado: status === 'published' ? 'publicado' : status === 'draft' ? 'borrador' : status } : undefined
  );
  return res;
}

/** Título de algo antes de borrarlo, para que el historial diga qué se borró. */
export async function labelOf(table: string, id: string, column = 'title'): Promise<string> {
  try {
    const { data } = await supabaseAdmin.from(table).select(column).eq('id', id).maybeSingle();
    const value = (data as Record<string, unknown> | null)?.[column];
    return typeof value === 'string' && value ? value : id;
  } catch {
    return id;
  }
}
