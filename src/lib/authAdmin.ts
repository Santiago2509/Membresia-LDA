import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { supabaseAdmin } from './supabaseAdmin';

import { redirect } from 'next/navigation';
import { toSessionCookieOptions } from './supabase';
import { isAdminEmail } from './membership';
import { canAccess, homeFor, sectionsFor, sectionsForApi, type AdminAccess, type AdminRole, type AdminSection } from './adminAccess';

export { ADMIN_EMAILS } from './membership';

/**
 * Administrador de la petición, con su tipo y secciones. Si se pasa la petición de una API
 * del panel, además comprueba que tenga permiso para esa API (si no, devuelve null).
 */
export async function verifyAdmin(req?: NextRequest) {
  const auth = await resolveAdmin(req);
  if (!auth) return null;
  if (req) {
    const allowed = sectionsForApi(req.nextUrl.pathname);
    if (!allowed.some((s) => canAccess(auth.access, s))) return null;
  }
  return auth;
}

/** Para las páginas del panel: sin sesión va al inicio de sesión; sin permiso, a su primera sección. */
export async function requireSection(section: AdminSection) {
  const auth = await resolveAdmin();
  if (!auth) redirect('/admin/login');
  if (!canAccess(auth.access, section)) redirect(homeFor(auth.access));
  return auth;
}

async function resolveAdmin(req?: NextRequest) {
  let user: any = null;

  // 1. Probar primero si viene token Bearer en el header Authorization
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      const token = authHeader.substring(7).trim();
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data?.user) {
        user = data.user;
      }
    }
  }

  // 2. Si no hay token en header o no fue válido, leer de cookies de sesión
  if (!user) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet) => {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                // Igual que en el resto del sitio: la sesión se borra al cerrar el navegador
                cookieStore.set(name, value, toSessionCookieOptions(options));
              });
            } catch {
              // Puede fallar silenciosamente en Server Components de solo lectura
            }
          },
        },
      }
    );
    const { data } = await supabase.auth.getUser();
    user = data?.user;
  }

  if (!user) return null;

  const email = (user.email || '').toLowerCase().trim();

  const access = (role: AdminRole, sections?: string[] | null): AdminAccess => ({ role, sections: sectionsFor(role, sections) });

  // 1. Correos fijos (variable ADMIN_EMAILS): siempre super administradores, para no quedar
  //    nunca sin acceso al panel.
  if (isAdminEmail(email)) {
    return { user, profile: { role: 'admin', email }, access: access('super') };
  }

  // 2. Tabla de administradores, con su tipo y secciones (columnas de supabase_administradores.sql)
  let adminRecord: { id: string; email: string | null; full_name: string | null; role?: string | null; sections?: string[] | null } | null = null;
  const withRole = await supabaseAdmin
    .from('admins')
    .select('id, email, full_name, role, sections')
    .eq('id', user.id)
    .maybeSingle();
  if (withRole.error) {
    // Antes de ejecutar el SQL nuevo la tabla no tiene tipo: todos quedan como administradores
    const { data } = await supabaseAdmin.from('admins').select('id, email, full_name').eq('id', user.id).maybeSingle();
    adminRecord = data;
  } else {
    adminRecord = withRole.data;
  }

  if (adminRecord) {
    const role: AdminRole = adminRecord.role === 'super' || adminRecord.role === 'editor' ? adminRecord.role : 'admin';
    return { user, profile: { ...adminRecord, role: 'admin' }, access: access(role, adminRecord.sections) };
  }

  // 3. Respaldo: verificar en 'profiles' con role = 'admin'
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, role, email')
    .eq('id', user.id)
    .single();

  if (profile && profile.role === 'admin') {
    return { user, profile, access: access('admin') };
  }

  return null;
}

