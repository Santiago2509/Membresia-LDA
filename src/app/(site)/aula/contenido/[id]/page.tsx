import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { toMetaDescription } from '@/lib/seo';
import { getSeoFields } from '@/lib/seoFields';
import { getVideoThumbnail } from '@/lib/videoUtils';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import LessonView from '@/components/LessonView';
import { isAdminEmail, isMembershipActive } from '@/lib/membership';
import { getLessonNavigation } from '@/lib/courses';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const { data } = await supabaseAdmin
    .from('content')
    .select('id, title, description, thumbnail_url, url')
    .eq('id', id)
    .maybeSingle();
  if (!data) return { title: 'Contenido no encontrado', robots: { index: false } };
  const seo = await getSeoFields('content', id);
  const title = seo?.seo_title || data.title;
  const description =
    toMetaDescription(seo?.seo_description || data.description) || `${data.title}. Contenido de la membresía Libre de Ansiedad.`;
  const image = data.thumbnail_url || getVideoThumbnail(data.url);
  return {
    title,
    description,
    robots: seo?.seo_noindex ? { index: false, follow: true } : undefined,
    alternates: { canonical: `/aula/contenido/${data.id}` },
    openGraph: { type: 'article', title, description, images: image ? [image] : undefined },
  };
}

export default async function ContenidoPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll() {},
      },
    }
  );

  // 1. Fetch content by ID usando supabaseAdmin
  const { data: content, error } = await supabaseAdmin
    .from('content')
    .select('*')
    .eq('id', resolvedParams.id)
    .single();

  if (error || !content) {
    notFound();
  }

  // 2. Verificar acceso en el Servidor (Optimización SSR instantánea)
  let hasAccess = !content.is_premium;
  let requireLogin = false;

  if (content.is_premium) {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      requireLogin = true;
    } else {
      // A. Verificar Administrador
      const [adminRecordRes, profileRes] = await Promise.all([
        supabaseAdmin.from('admins').select('id').eq('id', user.id).maybeSingle(),
        supabaseAdmin.from('profiles').select('role').eq('id', user.id).maybeSingle(),
      ]);

      const isAdmin = 
        adminRecordRes.data !== null || 
        profileRes.data?.role === 'admin' ||
        isAdminEmail(user.email);

      if (isAdmin) {
        hasAccess = true;
      } else {
        // B. Verificar suscripción activa en tabla memberships
        const { data: membership } = await supabaseAdmin
          .from('memberships')
          .select('status, current_period_end')
          .eq('user_id', user.id)
          .maybeSingle();

        if (isMembershipActive(membership)) {
          hasAccess = true;
        }
      }
    }
  }

  // Si tiene acceso confirmado desde el servidor, pasamos el contenido completo
  // Si no, pasamos la metadata básica para que LessonView verifique la sesión en el cliente
  const initialContent = hasAccess ? content : {
    id: content.id,
    title: content.title,
    category: content.category,
    is_premium: content.is_premium,
  };

  // Lección de un curso: curso, posición y lecciones vecinas (solo títulos)
  const courseNav = content.course_id ? await getLessonNavigation(content.course_id, content.id) : null;

  return (
    <LessonView 
      key={content.id}
      courseNav={courseNav}
      contentId={content.id}
      initialContent={initialContent}
      initialHasAccess={hasAccess}
      initialRequireLogin={requireLogin}
    />
  );
}
