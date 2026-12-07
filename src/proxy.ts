import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { isIndexableHost } from '@/lib/seo';
import { sessionSafeFetch } from '@/lib/supabase';

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: sessionSafeFetch },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            // Cookie de sesión: se borra al cerrar el navegador (se respetan los borrados maxAge 0)
            const { maxAge, expires, ...rest } = options || {};
            const finalOptions = maxAge === 0 ? options : rest;
            supabaseResponse.cookies.set(name, value, finalOptions);
          });
        },
      },
    }
  );

  // Refrescar sesión para que las cookies viajen siempre actualizadas a los Server Components
  await supabase.auth.getUser();

  // Nota: /admin/login ya no redirige al panel solo por tener sesión. Un miembro con sesión
  // quedaba rebotando entre /admin y /admin/login sin fin; el panel decide en el servidor.

  // Dirección de prueba (*.vercel.app): que Google no la indexe, para no duplicar el
  // contenido del dominio real. En el dominio real no se agrega nada.
  if (!isIndexableHost(request.headers.get('host'))) {
    supabaseResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // La protección de rutas y permisos la gestiona de forma segura y autoritativa
  // el AdminLayout y AulaLayout en el servidor, evitando desincronizaciones de sesión
  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Excluir archivos estáticos, imágenes y favicons para evitar ejecuciones innecesarias.
     * También los envíos de estadísticas, mapas de calor y grabaciones (/api/e, /api/h, /api/r): llegan cada pocos
     * segundos y al salir de cada página, y si pasaran por aquí renovarían la sesión en
     * paralelo con la navegación; una renovación perdida invalida la sesión y saca al miembro.
     */
    '/((?!_next/static|_next/image|favicon.ico|api/e$|api/h$|api/r$|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};

export { proxy as middleware };
