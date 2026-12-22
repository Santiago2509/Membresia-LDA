import Link from 'next/link';
import { Icon } from '../ui/Icon';
import { EPAYCO_PLAN_URL, MEMBERSHIP_PRICE_LABEL } from '@/lib/membership';
import { TEAM } from '@/lib/team';

/** Ideas clave, en una franja debajo de la portada (iguales a la portada actual). */
const AROUND = [
  { text: 'Terapia Cognitivo-Conductual' },
  { text: 'Sin medicamentos' },
  { text: 'A tu ritmo, desde casa' },
  { text: 'Psicólogos especializados' },
];

/**
 * Portada de la propuesta de inicio: mismo diseño que <Hero />, con un texto
 * que presenta primero al centro (quiénes somos, qué hacemos y cómo ayudamos).
 */
export function HeroPropuesta() {
  return (
    <section id="hero-principal" className="relative overflow-hidden">
      {/* Cielo: azul claro arriba que se disuelve en el fondo de la página */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#b9d7ee_0%,#d3e6f4_30%,#e9f1f6_62%,rgba(247,245,240,0)_100%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#e4dcf3] opacity-60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/4 h-[26rem] w-[26rem] rounded-full bg-[#d6efe2] opacity-70 blur-3xl" />

      <div className="relative mx-auto max-w-[1240px] px-4 pt-32 sm:px-6 lg:px-10 lg:pt-40">
        {/* Título */}
        <div className="mx-auto max-w-6xl text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand/80">
            Centro de Psicología Especializado en Ansiedad
          </p>
          {/*
            Opciones de título:
            A) Psicólogos especialistas en ansiedad. Para que vuelvas a vivir con calma.  ← en uso
            B) Te ayudamos a manejar la ansiedad, sin medicamentos.
            C) Somos un centro de psicología especializado en ansiedad.
          */}
          <h1 className="mt-5 font-display text-[2.3rem] leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-[3.6rem]">
            Psicólogos especialistas en ansiedad.
            <br />
            <em className="font-normal italic text-brand">Para que vuelvas a vivir con calma.</em>
          </h1>
        </div>

        {/* Texto · Nelson · tarjeta de confianza */}
        <div className="relative mt-10 grid grid-cols-1 items-end gap-8 lg:mt-6 lg:grid-cols-12">
          <div className="order-2 max-w-sm pb-6 lg:order-1 lg:col-span-4 lg:pb-24">
            <p className="text-lg leading-relaxed text-body">
              Somos <strong className="font-semibold text-ink">Libre de Ansiedad</strong>, el centro de psicología online
              fundado por el Psic. Nelson Arturo. Te acompañamos con terapia con un psicólogo y con una membresía de
              videos, audios y guías para avanzar desde casa.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href={EPAYCO_PLAN_URL}
                className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ink px-6 text-base font-semibold text-white shadow-[0_12px_30px_rgba(11,31,58,0.22)] transition-colors hover:bg-brand"
              >
                Suscribirme
                <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="#terapia"
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white/70 px-6 text-base font-semibold text-ink backdrop-blur transition-colors hover:bg-white"
              >
                <Icon name="chat" className="h-5 w-5 text-calm" />
                Hablar con un psicólogo
              </a>
            </div>
            <p className="mt-4 text-sm text-body">
              Membresía de {MEMBERSHIP_PRICE_LABEL} al mes · Cancela cuando quieras
            </p>
          </div>

          {/* Nelson al centro */}
          <div className="relative order-1 mx-auto w-full max-w-[250px] sm:max-w-[320px] lg:order-2 lg:col-span-4 lg:max-w-[380px]">
            <div aria-hidden="true" className="absolute inset-x-[12%] bottom-0 top-[18%] rounded-t-full bg-white/45 blur-2xl" />
            <img
              alt="Psic. Nelson Arturo, fundador de Libre de Ansiedad"
              src="/inicio-propuesta/nelson-arturo.webp"
              width={655}
              height={864}
              className="relative mx-auto w-full [mask-image:linear-gradient(180deg,#000_80%,transparent)]"
            />
          </div>

          {/* Tarjeta flotante de confianza (igual a la portada actual) */}
          <div className="order-3 w-full max-w-xs justify-self-center pb-6 lg:col-span-4 lg:justify-self-end lg:pb-32">
            <div className="animate-float rounded-3xl bg-white/60 p-5 shadow-[0_20px_50px_rgba(11,31,58,0.10)] backdrop-blur-md">
              <div className="flex -space-x-3">
                {TEAM.map((m) => (
                  <img
                    key={m.id}
                    src={m.photo}
                    alt=""
                    className="h-11 w-11 rounded-full border-2 border-white object-cover object-top"
                  />
                ))}
              </div>
              <p className="mt-4 font-display text-3xl leading-none text-ink">1000+</p>
              <p className="mt-1 text-base text-body">pacientes atendidos por el centro</p>
              <div className="mt-4 h-px bg-ink/10" />
              <p className="mt-4 flex items-center gap-2 text-base text-ink">
                <Icon name="spark" className="h-4 w-4 text-sun" />
                <strong className="font-semibold">4.6/5</strong> calificación promedio
              </p>
            </div>
          </div>
        </div>

        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-2 border-t border-ink/10 py-6">
          {AROUND.map((item) => (
            <li key={item.text} className="inline-flex items-center gap-2 text-base text-ink">
              <span className="h-2 w-2 rounded-full bg-calm" />
              {item.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
