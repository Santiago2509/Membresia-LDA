import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCourseWithLessons } from '@/lib/courses';
import { SITE_URL, toMetaDescription } from '@/lib/seo';
import { getSeoFields } from '@/lib/seoFields';
import { EPAYCO_PLAN_URL, MEMBERSHIP_PRICE_LABEL } from '@/lib/membership';
import { Icon, type IconName } from '@/components/ui/Icon';
import { getViewerAccess } from '@/lib/contentAccess';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const TYPE_META: Record<string, { label: string; icon: IconName }> = {
  video: { label: 'Video', icon: 'play' },
  audio: { label: 'Audio guiado', icon: 'headphones' },
  pdf: { label: 'Guía PDF', icon: 'file' },
  tool: { label: 'Herramienta', icon: 'spark' },
  article: { label: 'Artículo', icon: 'book' },
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const result = await getCourseWithLessons(id);
  if (!result) return { title: 'Curso no encontrado', robots: { index: false } };
  const { course, lessons } = result;
  const seo = await getSeoFields('courses', id);
  const title = seo?.seo_title || course.title;
  const description =
    toMetaDescription(seo?.seo_description || course.description) ||
    `Curso de ${lessons.length} lecciones de Libre de Ansiedad con el Psic. Nelson Arturo.`;
  return {
    title,
    robots: seo?.seo_noindex ? { index: false, follow: true } : undefined,
    description,
    alternates: { canonical: `/cursos/${course.id}` },
    openGraph: {
      type: 'website',
      title,
      description,
      images: course.cover_url ? [course.cover_url] : undefined,
    },
  };
}

/**
 * Página pública del curso: cualquiera ve la portada, la descripción y la lista de
 * lecciones (miniatura y título). Al abrir una lección se pide iniciar sesión o la
 * membresía, igual que con cualquier contenido de pago.
 */
export default async function CursoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getCourseWithLessons(id);
  if (!result) notFound();
  const { course, lessons } = result;
  const viewer = await getViewerAccess();
  const hasPremium = lessons.some((l) => l.is_premium);

  const courseJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.description || undefined,
    url: `${SITE_URL}/cursos/${course.id}`,
    image: course.cover_url || undefined,
    inLanguage: 'es',
    provider: { '@type': 'Organization', name: 'Libre de Ansiedad', url: SITE_URL },
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
    numberOfLessons: lessons.length,
  };

  return (
    <div className="min-h-screen pt-28 pb-24 sm:pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }} />
      <div className="mx-auto max-w-[880px] px-4 sm:px-6 lg:px-10">
        <Link href="/catalogo" className="inline-flex items-center gap-1.5 text-[15px] font-medium text-body hover:text-ink">
          <Icon name="arrow-right" className="h-4 w-4 rotate-180" />
          Catálogo
        </Link>

        {/* Encabezado: solo el nombre del curso, sin imagen */}
        <header className="mt-8 space-y-4 border-b border-ink/10 pb-10">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold uppercase tracking-[0.12em] text-brand">
            <span>Curso</span>
            <span aria-hidden="true">·</span>
            <span>
              {lessons.length} {lessons.length === 1 ? 'lección' : 'lecciones'}
            </span>
            {course.category && (
              <>
                <span aria-hidden="true">·</span>
                <span>{course.category}</span>
              </>
            )}
          </p>
          <h1 className="font-display text-4xl leading-[1.1] tracking-[-0.01em] text-ink sm:text-5xl">{course.title}</h1>
          {course.description && (
            <p className="max-w-[60ch] whitespace-pre-line text-xl leading-relaxed text-body">{course.description}</p>
          )}
          {lessons[0] && (
            <div className="pt-2">
              <Link
                href={`/aula/contenido/${lessons[0].id}`}
                prefetch={false}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-base font-semibold text-white transition-colors hover:bg-brand"
              >
                Empezar por la lección 1
                <Icon name="arrow-right" className="h-5 w-5" />
              </Link>
            </div>
          )}
        </header>

        {/* Recomendación de seguir el orden */}
        {lessons.length > 1 && (
          <div className="mt-10 flex gap-3 rounded-2xl bg-brand/[0.06] p-5 text-body">
            <Icon name="spark" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <p className="text-base leading-relaxed">
              <strong className="font-semibold text-ink">Te recomendamos seguir las lecciones en orden.</strong> Cada una se
              apoya en la anterior, así que avanza paso a paso y a tu ritmo. Dentro de cada lección encontrarás el botón para
              pasar a la siguiente.
            </p>
          </div>
        )}

        {/* Lecciones como una ruta numerada */}
        <section className="mt-10" aria-labelledby="contenido-curso">
          <h2 id="contenido-curso" className="mb-6 font-display text-2xl text-ink sm:text-3xl">
            Ruta del curso
          </h2>
          {lessons.length === 0 ? (
            <p className="rounded-2xl bg-white p-8 text-center text-lg text-body">Muy pronto estarán aquí las lecciones de este curso.</p>
          ) : (
            <ol className="relative">
              {lessons.map((lesson, index) => {
                const meta = TYPE_META[(lesson.type || '').toLowerCase()] || TYPE_META.article;
                const isLast = index === lessons.length - 1;
                return (
                  <li key={lesson.id} className="relative flex gap-4 sm:gap-6">
                    {/* Número y línea que une los pasos */}
                    <div className="flex flex-col items-center">
                      <span className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-paper font-semibold text-ink sm:h-12 sm:w-12 sm:text-lg">
                        {index + 1}
                      </span>
                      {!isLast && <span className="w-0.5 flex-1 bg-ink/15" aria-hidden="true" />}
                    </div>

                    <Link
                      href={`/aula/contenido/${lesson.id}`}
                      prefetch={false}
                      className="group mb-6 flex min-w-0 flex-1 items-center gap-4 rounded-2xl border border-ink/10 bg-white p-4 transition-all hover:border-ink/30 hover:shadow-[0_10px_30px_rgba(11,31,58,0.08)] sm:p-5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-body">
                          <span>Lección {index + 1}</span>
                          <span aria-hidden="true">·</span>
                          <Icon name={meta.icon} className="h-4 w-4" />
                          <span>{meta.label}</span>
                        </p>
                        <h3 className="mt-1 text-lg font-semibold leading-snug text-ink group-hover:text-brand sm:text-xl">{lesson.title}</h3>
                        {lesson.description && <p className="mt-1 line-clamp-2 text-base text-body">{lesson.description}</p>}
                      </div>
                      {lesson.thumbnail_url && (
                        <img
                          src={lesson.thumbnail_url}
                          alt=""
                          className="hidden aspect-video w-32 shrink-0 rounded-xl object-cover sm:block"
                        />
                      )}
                      {lesson.is_premium && !viewer.isMember && (
                        <Icon name="lock" className="h-4 w-4 shrink-0 text-body/70" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {/* Llamado a la membresía: solo para quien todavía no es miembro */}
        {viewer.isMember ? (
          <section className="mt-8 flex items-center gap-3 rounded-2xl border border-calm/30 bg-calm/[0.08] p-6">
            <Icon name="check" className="h-6 w-6 shrink-0 text-calm" />
            <div>
              <h2 className="text-lg font-semibold text-ink">Este curso está incluido en tu membresía</h2>
              <p className="mt-0.5 text-base text-body">Tienes acceso a todas las lecciones. Avanza a tu ritmo.</p>
            </div>
          </section>
        ) : hasPremium ? (
        <section className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-ink/10 bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-ink">Este curso es para miembros</h2>
            <p className="mt-0.5 text-base text-body">Con la membresía accedes a este curso y a toda la biblioteca.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!viewer.loggedIn && (
            <Link href="/login" className="inline-flex h-11 items-center rounded-full border border-ink/20 px-5 text-[15px] font-semibold text-ink hover:border-ink/50">
              Iniciar sesión
            </Link>
            )}
            <Link href={EPAYCO_PLAN_URL} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[15px] font-semibold text-white hover:bg-brand">
              Suscribirme · {MEMBERSHIP_PRICE_LABEL}/mes
            </Link>
          </div>
        </section>
        ) : null}
      </div>
    </div>
  );
}
