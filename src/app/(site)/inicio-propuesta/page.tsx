import { AnimatedLogoIntro } from '@/components/AnimatedLogoIntro';
import { HeroPropuesta } from '@/components/inicio-propuesta/HeroPropuesta';
import { FAQSection } from '@/components/FAQSection';
import TherapyCTA from '@/components/TherapyCTA';
import Link from 'next/link';
import ContentCard from '@/components/ContentCard';
import { BreathingExercise } from '@/components/BreathingExercise';
import { SituationPicker } from '@/components/SituationPicker';
import { Reveal } from '@/components/ui/Reveal';
import { CountUp } from '@/components/ui/CountUp';
import { Icon, type IconName } from '@/components/ui/Icon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { CONTENT_CARD_COLUMNS, EPAYCO_PLAN_URL, MEMBERSHIP_PRICE_LABEL } from '@/lib/membership';
import { toContentCard } from '@/lib/contentCards';
import { getCoursesWithCounts, selectStandalone } from '@/lib/courses';
import CourseCard from '@/components/CourseCard';
import { CLINIC, CLINIC_STATS, CLINIC_TOPICS } from '@/lib/clinic';
import { TestimonialCarousel } from '@/components/TestimonialCarousel';
import { FEATURED_TESTIMONIALS, TESTIMONIALS } from '@/lib/testimonials';
import { TEAM } from '@/lib/team';

export const revalidate = 0;

// Propuesta de nuevo inicio para revisión interna: no se indexa ni reemplaza a la portada.
export const metadata = {
  title: 'Propuesta de inicio',
  alternates: { canonical: '/' },
  robots: { index: false, follow: false },
};

const formats: { name: string; icon: IconName; color: string; text: string }[] = [
  {
    name: 'Videos',
    icon: 'play',
    color: '#2b93d1',
    text: 'Clases en las que Nelson explica qué pasa en tu cuerpo y en tu mente con la ansiedad, y cómo intervenir.',
  },
  {
    name: 'Audios guiados',
    icon: 'headphones',
    color: '#12a04a',
    text: 'Ejercicios de respiración y de aterrizaje para usar en el momento en que la ansiedad sube.',
  },
  {
    name: 'Guías en PDF',
    icon: 'file',
    color: '#eeab52',
    text: 'Hojas de trabajo y registros para practicar entre una lección y otra. Puedes descargarlas e imprimirlas.',
  },
  {
    name: 'Artículos',
    icon: 'book',
    color: '#d6006f',
    text: 'Lecturas cortas para entender y repasar los conceptos clave cuando lo necesites.',
  },
];

const ways: { name: string; icon: IconName; color: string; text: string; cta: string; href: string }[] = [
  {
    name: 'Terapia con un psicólogo',
    icon: 'chat',
    color: '#12a04a',
    text: 'Valoración inicial, plan de tratamiento personalizado y sesiones online 1 a 1 o en grupo.',
    cta: 'Agendar valoración',
    href: '#terapia',
  },
  {
    name: 'Membresía',
    icon: 'play',
    color: '#2b93d1',
    text: `Videos, audios guiados, guías en PDF y artículos para trabajar tu ansiedad desde casa, por ${MEMBERSHIP_PRICE_LABEL} al mes.`,
    cta: 'Ver qué incluye',
    href: '#que-incluye',
  },
];

const steps = [
  {
    title: 'Te suscribes',
    text: 'Pagas con tarjeta de forma segura en ePayco. El cobro se renueva cada mes y puedes cancelarlo cuando quieras.',
  },
  {
    title: 'Recibes tu acceso',
    text: 'En pocos minutos te llega un correo con tu usuario y una contraseña temporal. Revisa también la carpeta de spam.',
  },
  {
    title: 'Entras y avanzas',
    text: 'Ingresas a tu Aula Virtual desde el celular o el computador y avanzas a tu ritmo, cuando quieras.',
  },
];

const priceIncludes = [
  'Acceso a todo el material del aula',
  'Contenido nuevo a medida que se publica',
  'Guías descargables en PDF',
  'Desde el celular o el computador',
  'Sin permanencia: cancelas cuando quieras',
];

const LOGO_COLORS = ['#12a04a', '#8dc42a', '#eeab52', '#ec6f31', '#e8363b', '#d6006f', '#b0106a', '#2b93d1', '#133a73'];

export default async function InicioPropuesta() {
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

  // Solo las columnas que necesita la tarjeta (nunca el contenido completo)
  // Contenido suelto más reciente (las lecciones de un curso se ven dentro del curso)
  const rows = await selectStandalone((onlyStandalone) => {
    const query = supabase.from('content').select(CONTENT_CARD_COLUMNS);
    return (onlyStandalone ? query.is('course_id', null) : query).order('created_at', { ascending: false }).limit(3);
  });

  const contents = rows.map(toContentCard);

  // "Lo último en el aula": cursos y contenido suelto juntos, del más nuevo al más viejo
  const courses = await getCoursesWithCounts();
  const latest = [
    ...courses.map((course) => ({ kind: 'course' as const, date: course.created_at, course })),
    ...contents.map((item) => ({ kind: 'content' as const, date: item.created_at || '', item })),
  ]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 3);

  return (
    <>
      {/* 0. Animación de entrada del logo (se mantiene tal cual) */}
      <AnimatedLogoIntro />

      <div className="relative overflow-hidden bg-[linear-gradient(180deg,#f7f5f0_0%,#eef5f1_16%,#f7f5f0_30%,#edf3f8_46%,#f3eff7_62%,#eef5f1_80%,#f7f5f0_100%)]">

      {/* 1. Primer pantallazo: quiénes somos, qué hacemos y cómo ayudamos */}
      <HeroPropuesta />

      {/* 2. Nelson: quién está detrás */}
      <section id="quien-soy" className="relative scroll-mt-24 overflow-hidden px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        {/* Bloque del texto + foto. La foto solo ocupa la altura de este bloque (no la de las cifras). */}
        <div className="relative">
          {/* Foto a sangre a la derecha: desvanecida hacia el texto y arriba/abajo */}
          <div aria-hidden="true" className="absolute inset-y-0 right-[-2.5rem] hidden w-[42%] [mask-image:linear-gradient(180deg,transparent_0%,#000_14%,#000_84%,transparent_100%)] lg:block">
            <img
              src="/nelson-quien-soy.jpg"
              alt=""
              className="h-full w-full object-cover object-[58%_center] [mask-image:linear-gradient(90deg,transparent_0%,#000_16%)]"
            />
          </div>

          <div className="relative mx-auto flex max-w-[1240px] flex-col lg:block">
            <Reveal className="max-w-[640px] lg:py-6">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-calm">Quién está detrás</p>
              <h2 className="mt-4 font-display text-[2rem] leading-tight text-ink sm:text-[2.6rem]">
                Nelson Arturo, psicólogo especialista en ansiedad que también la vivió
              </h2>
              <blockquote className="mt-5 font-display text-[1.45rem] leading-snug text-ink sm:text-[1.75rem]">
                “Soy psicólogo, especialista en el tratamiento de la ansiedad, pero también fui uno de los afectados.
                Quiero ayudarte a que seas una persona mucho más fuerte, inteligente y calmada para que seas libre y
                reemprendas tus sueños.”
              </blockquote>
              <p className="mt-6 font-semibold text-ink">
                Nelson Arturo <span className="font-normal text-body">· Psicólogo especialista en ansiedad, fundador</span>
              </p>
              {/* Dato enviado por el cliente para la propuesta: confirmar con Nelson antes de publicar. */}
              <p className="mt-6 text-lg leading-relaxed text-body">
                Magíster y psicólogo clínico con más de 25 años de experiencia. Fundó {CLINIC.name} para ayudar a
                otras personas a entender su ansiedad y aprender a manejarla con herramientas de la Terapia
                Cognitivo-Conductual.
              </p>
            </Reveal>

            {/* En el celular: la foto arriba del texto */}
            <img
              src="/nelson-quien-soy.jpg"
              alt="Psic. Nelson Arturo"
              className="-order-1 mx-auto mb-8 aspect-[4/5] w-full max-w-md object-cover object-[70%_center] [mask-image:radial-gradient(ellipse_at_center,#000_45%,transparent_71%)] lg:hidden"
            />
          </div>
        </div>

      </section>

      {/* 3. Qué es Libre de Ansiedad: el centro y sus dos formas de acompañar */}
      <section id="que-es" className="scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1240px]">
          <Reveal>
            <SectionHeading
              eyebrow="Qué es Libre de Ansiedad"
              title="Un centro de psicología para la ansiedad, con dos formas de acompañarte"
              text={`${CLINIC.name} es un centro de psicología online con un equipo de psicólogos clínicos especializados en ansiedad, estrés y trastornos emocionales. Trabajamos con Terapia Cognitivo-Conductual (TCC) y otras metodologías validadas por la ciencia, sin medicamentos.`}
            />
          </Reveal>
          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 md:grid-cols-2">
            {ways.map((w, i) => (
              <Reveal key={w.name} delay={i * 90} className="h-full">
                <div className="flex h-full flex-col border-t-2 pt-6" style={{ borderColor: `${w.color}55` }}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: `${w.color}1f`, color: w.color }}>
                    <Icon name={w.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl text-ink">{w.name}</h3>
                  <p className="mt-2 max-w-lg flex-1 text-lg leading-relaxed text-body">{w.text}</p>
                  <a
                    href={w.href}
                    className="group mt-6 inline-flex h-12 w-fit items-center gap-2 rounded-full border-2 border-ink/15 px-6 text-lg font-semibold text-ink hover:border-ink"
                  >
                    {w.cta}
                    <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={150} className="mt-14">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-calm">Áreas que trabaja el centro</p>
            <ul className="mt-5 flex flex-wrap gap-2.5" aria-label="Áreas que trabaja el centro">
              {CLINIC_TOPICS.map((topic) => (
                <li key={topic} className="rounded-full border border-ink/15 bg-white/50 px-4 py-2 text-base text-ink backdrop-blur">
                  {topic}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* Cifras publicadas por el centro, animadas */}
        <dl className="mx-auto mt-14 grid max-w-[1240px] grid-cols-2 gap-y-10 border-y border-ink/10 py-10 lg:grid-cols-4">
          {CLINIC_STATS.map((stat, i) => (
            <Reveal key={stat.label} delay={i * 80} className="lg:border-l lg:border-ink/10 lg:first:border-l-0">
              <div className="h-full px-4 text-center">
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <CountUp value={stat.value} className="block font-display text-4xl text-ink sm:text-5xl" />
                  <span className="mt-2 block text-base leading-snug text-body">{stat.label}</span>
                </dd>
              </div>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* 4. Qué incluye */}
      <section id="que-incluye" className="scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div id="membresia-exclusiva" className="mx-auto max-w-[1240px]">
          <Reveal>
            <SectionHeading
              eyebrow="Qué incluye"
              title="Material para los momentos difíciles y para el trabajo de fondo"
            />
          </Reveal>
          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {formats.map((f, i) => (
              <Reveal key={f.name} delay={i * 90} className="h-full">
                <div className="h-full border-t-2 pt-6" style={{ borderColor: `${f.color}55` }}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: `${f.color}1f`, color: f.color }}>
                    <Icon name={f.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 font-display text-2xl text-ink">{f.name}</h3>
                  <p className="mt-2 text-lg leading-relaxed text-body">{f.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Cómo funciona */}
      <section className="px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1240px]">
          <Reveal>
            <SectionHeading
              eyebrow="Cómo funciona"
              title="Tres pasos y estás dentro"
              text="Todo es automático. No tienes que esperar a que alguien te habilite."
            />
          </Reveal>
          <div className="relative mt-14">
          <div aria-hidden="true" className="absolute left-7 right-7 top-7 hidden h-px bg-ink/15 md:block" />
          <ol className="relative grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 120} className="relative">
                <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-ink font-display text-2xl text-white shadow-[0_8px_24px_rgba(11,31,58,0.2)]">
                  {i + 1}
                </span>
                <h3 className="mt-6 font-display text-2xl">{step.title}</h3>
                <p className="mt-3 max-w-sm text-lg leading-relaxed text-body">{step.text}</p>
              </Reveal>
            ))}
          </ol>
          </div>
          <Reveal delay={200} className="mt-14">
            <Link
              href={EPAYCO_PLAN_URL}
              className="group inline-flex h-16 w-full items-center justify-center gap-3 rounded-full bg-ink px-8 text-lg font-semibold text-white transition-colors hover:bg-brand sm:w-auto"
            >
              Empezar ahora
              <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* 6. Nuestro equipo (vista previa) */}
      <section className="px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1240px]">
          <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              eyebrow="Nuestro equipo"
              title="Psicólogos especializados en ansiedad"
              text="Detrás de Libre de Ansiedad hay un equipo de psicólogas clínicas que acompaña a pacientes de distintos países."
            />
            <Link
              href="/equipo"
              className="inline-flex h-14 shrink-0 items-center gap-2 rounded-full border-2 border-ink/15 px-6 text-lg font-semibold text-ink hover:border-ink"
            >
              Conocer al equipo
              <Icon name="arrow-right" className="h-5 w-5" />
            </Link>
          </Reveal>
          <div className="mt-12 grid max-w-[960px] grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6">
            {TEAM.map((m, i) => (
              <Reveal key={m.id} delay={i * 80}>
                <Link href={`/equipo#${m.id}`} className="group block">
                  <div className="aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-[#dfe7ee]">
                    <img
                      src={m.photo}
                      alt={`Foto de ${m.name}`}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${m.founder ? 'object-[70%_center]' : 'object-top'}`}
                    />
                  </div>
                  <p className="mt-4 text-lg font-semibold leading-tight text-ink group-hover:text-brand">{m.name}</p>
                  <p className="mt-1 text-base leading-snug text-body">{m.role}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Contenido reciente (desde Supabase) */}
      {latest.length > 0 && (
        <section id="cursos-destacados" className="px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="mx-auto max-w-[1240px]">
            <Reveal className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
              <SectionHeading eyebrow="Recién publicado" title="Lo último en el aula" />
              <Link
                href="/catalogo"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full border-2 border-ink/15 px-6 text-lg font-semibold text-ink hover:border-ink"
              >
                Ver todo el catálogo
                <Icon name="arrow-right" className="h-5 w-5" />
              </Link>
            </Reveal>
            <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {latest.map((entry, i) => (
                <Reveal key={entry.kind === 'course' ? `curso-${entry.course.id}` : entry.item.id} delay={i * 90}>
                  {entry.kind === 'course' ? <CourseCard course={entry.course} /> : <ContentCard item={entry.item} />}
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Testimonios */}
      <section className="px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1240px]">
          <Reveal className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <SectionHeading
              eyebrow="Historias reales"
              title="Lo que dicen nuestros pacientes"
            />
            <Link
              href="/testimonios"
              className="inline-flex h-14 shrink-0 items-center gap-2 rounded-full border-2 border-ink/15 px-6 text-lg font-semibold text-ink hover:border-ink"
            >
              Ver los {TESTIMONIALS.length} testimonios
              <Icon name="arrow-right" className="h-5 w-5" />
            </Link>
          </Reveal>
          <Reveal delay={100} className="mt-12">
            <TestimonialCarousel items={FEATURED_TESTIMONIALS} />
          </Reveal>
        </div>
      </section>

      {/* 9. Muestra gratis: ejercicio de respiración + ¿Qué te está pasando? */}
      <section id="respira" className="scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <Reveal className="mx-auto max-w-[1240px]">
          <p className="mx-auto mb-10 max-w-2xl text-center font-display text-2xl leading-snug text-ink sm:text-3xl">
            La ansiedad se entiende y se aprende a manejar. Pruébalo gratis antes de suscribirte.
          </p>
          <BreathingExercise open />
        </Reveal>
      </section>

      {/* 9b. ¿Qué te está pasando? (interactivo) */}
      <section className="px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-[1240px]">
          <Reveal>
            <SectionHeading
              eyebrow="Encuentra tu punto de partida"
              title="¿Qué te está pasando?"
              text="Toca la opción que más se parece a lo que vives y mira cómo te ayuda la membresía."
            />
          </Reveal>
          <Reveal delay={100} className="mt-12">
            <SituationPicker />
          </Reveal>
        </div>
      </section>

      {/* 10. Membresía mensual */}
      <section id="precio-membresia" className="scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <Reveal className="mx-auto max-w-[1040px]">
          <div className="overflow-hidden rounded-[2.5rem] bg-white shadow-[0_30px_80px_rgba(11,31,58,0.12)]">
            <div className="flex h-2" aria-hidden="true">
              {LOGO_COLORS.map((c) => (
                <span key={c} className="flex-1" style={{ backgroundColor: c }} />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-10 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-calm">Membresía mensual</p>
                <h2 className="mt-4 font-display text-4xl leading-tight text-ink">Todo el contenido, una sola tarifa</h2>
                <div className="mt-8 flex items-baseline gap-3">
                  <span className="font-display text-8xl leading-none text-ink">$10</span>
                  <span className="text-xl text-body">USD al mes</span>
                </div>
                <p className="mt-6 max-w-sm text-lg leading-relaxed text-body">
                  Todo el material actual y el que se publique mientras tu membresía esté activa.
                </p>
              </div>
              <div className="flex flex-col justify-between gap-10">
                <ul className="space-y-4">
                  {priceIncludes.map((line) => (
                    <li key={line} className="flex items-start gap-3 text-lg text-ink">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-calm/15 text-calm">
                        <Icon name="check" className="h-4 w-4" />
                      </span>
                      {line}
                    </li>
                  ))}
                </ul>
                <div>
                  <Link
                    href={EPAYCO_PLAN_URL}
                    className="group flex h-16 w-full items-center justify-center gap-3 rounded-full bg-ink px-8 text-lg font-semibold text-white transition-colors hover:bg-brand"
                  >
                    Suscribirme por {MEMBERSHIP_PRICE_LABEL}/mes
                    <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <p className="mt-4 flex items-center justify-center gap-2 text-base text-body">
                    <Icon name="lock" className="h-4 w-4" />
                    Pago seguro procesado por ePayco
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 11. Terapia personalizada (servicios reales del centro) */}
      <section id="terapia" className="scroll-mt-24 px-4 py-16 sm:px-6 lg:px-10 lg:py-20">
        <Reveal>
          <TherapyCTA
            title="¿Prefieres un acompañamiento personalizado?"
            text="Además de la membresía, el centro ofrece psicoterapia online con psicólogos especializados en ansiedad, estrés y pánico."
          />
        </Reveal>
      </section>

      {/* 12. Preguntas frecuentes */}
      <FAQSection />
      </div>
    </>
  );
}
