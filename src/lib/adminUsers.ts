import { supabaseAdmin } from '@/lib/supabaseAdmin';
import type { AdminRole } from '@/lib/adminAccess';

export const MIN_PASSWORD = 6;

export function cleanRole(v: unknown): AdminRole | null {
  return v === 'super' || v === 'admin' || v === 'editor' ? v : null;
}

/** Busca una cuenta por correo (las cuentas de Supabase Auth no se pueden filtrar por correo directamente). */
export async function findUserIdByEmail(email: string): Promise<string | null> {
  const { data: profile } = await supabaseAdmin.from('profiles').select('id').ilike('email', email).maybeSingle();
  if (profile?.id) return profile.id;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return null;
    const found = data.users.find((u) => (u.email || '').toLowerCase() === email);
    if (found) return found.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}
