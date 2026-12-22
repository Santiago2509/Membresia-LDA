import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Icon, type IconName } from '../ui/Icon';
import { EPAYCO_PLAN_URL, MEMBERSHIP_PRICE_LABEL } from '@/lib/membership';
import { TEAM } from '@/lib/team';
import { LOGO_SVG } from './logoSvg';

/** Retraso de la animación de cada elemento. */
const delay = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;

/** Lo más importante del centro, alrededor de Nelson (como en la página antigua). */
const FEATURES: { title: string; text: string; icon: IconName; color: string; pos: string }[] = [
  {
    title: 'Psicólogos especializados',
    text: 'En ansiedad, estrés y trastornos emocionales.',
    icon: 'users',
    color: '#12a04a',
    pos: 'lg:left-0 lg:top-[10%]',
  },
  {
    title: 'Sesiones online',
    text: 'Terapia por video, 1 a 1 o en grupo.',
    icon: 'home',
    color: '#2b93d1',
    pos: 'lg:right-[-8%] lg:top-[30%]',
  },
  {
    title: 'Terapia Cognitivo-Conductual',
    text: 'Validada por la ciencia, sin medicamentos.',
    icon: 'brain',
    color: '#d6006f',
    pos: 'lg:left-[-2%] lg:top-[50%]',
  },
  {
    title: 'A tu ritmo, desde casa',
    text: 'Membresía con videos, audios y guías.',
    icon: 'calendar',
    color: '#eeab52',
    pos: 'lg:right-[-6%] lg:top-[60%]',
  },
];

const CSS = `
@keyframes lp-up { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes lp-arrive {
  0% { opacity: 0; transform: translateX(70%); }
  60% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}
@keyframes lp-pop { 0% { opacity: 0; transform: translateY(14px) scale(.9); } 100% { opacity: 1; transform: none; } }
.lp-up { animation: lp-up .8s cubic-bezier(.2,.8,.2,1) var(--d, 0s) both; }
.lp-arrive { animation: lp-arrive 1.3s cubic-bezier(.16,.84,.3,1) var(--d, 0s) both; }
.lp-pop { animation: lp-pop .7s cubic-bezier(.34,1.5,.5,1) var(--d, 0s) both; }
@media (prefers-reduced-motion: reduce) {
  .lp-up, .lp-arrive, .lp-pop { animation: none; }
}
`;

/**
 * Portada de la propuesta: la intro y el primer pantallazo en uno solo.
 * El logo se dibuja a la izquierda con el mensaje clave debajo, y Nelson llega
 * desde la derecha con las ideas principales del centro a su alrededor.
 */
export function HeroPropuesta() {
  return (
    <section id="hero-principal" className="relative overflow-hidden">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      {/* Cielo: claro arriba, azul en el centro, y se disuelve en el fondo de la página */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#f7f5f0_0%,#e3eef6_35%,#cfe3f2_62%,rgba(247,245,240,0)_100%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/3 h-[28rem] w-[28rem] rounded-full bg-[#e4dcf3] opacity-60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-1/4 h-[30rem] w-[30rem] rounded-full bg-[#d6efe2] opacity-70 blur-3xl" />

      <div className="relative mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-10 px-4 pb-10 pt-28 sm:px-6 lg:min-h-screen lg:grid-cols-12 lg:gap-6 lg:px-10 lg:pb-12">
        {/* Izquierda: logo animado + mensaje */}
        <div className="lg:col-span-6">
          <div className="w-full max-w-[500px]" dangerouslySetInnerHTML={{ __html: LOGO_SVG }} />

          <p className="lp-up mt-6 text-sm font-semibold uppercase tracking-[0.2em] text-brand/80" style={delay(0.3)}>
            Centro de Psicología Especializado en Ansiedad
          </p>
          {/*
            Opciones de título:
            A) Psicólogos especialistas en ansiedad. Para que vuelvas a vivir con calma.  ← en uso
            B) Te ayudamos a manejar la ansiedad, sin medicamentos.
            C) Somos un centro de psicología especializado en ansiedad.
          */}
          <h1
            className="lp-up mt-4 font-display text-[2.2rem] leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-[3.1rem]"
            style={delay(0.45)}
          >
            Psicólogos especialistas en ansiedad.{' '}
            <em className="font-normal italic text-brand">Para que vuelvas a vivir con calma.</em>
          </h1>

          {/* Prueba social, como en la página antigua */}
          <div
            className="lp-up mt-6 inline-flex items-center gap-3 rounded-full border border-ink/10 bg-white/60 py-1.5 pl-1.5 pr-5 backdrop-blur"
            style={delay(0.6)}
          >
            <span className="flex -space-x-2.5">
              {TEAM.map((m) => (
                <img key={m.id} src={m.photo} alt="" className="h-9 w-9 rounded-full border-2 border-white object-cover object-top" />
              ))}
            </span>
            <span className="whitespace-nowrap text-sm text-ink sm:text-base">
              <strong className="font-semibold">1000+</strong> pacientes atendidos
              <span className="mx-1.5 text-ink/30 sm:mx-2">·</span>
              <Icon name="spark" className="mr-1 inline h-4 w-4 align-[-2px] text-sun" />
              <strong className="font-semibold">4.6/5</strong>
            </span>
          </div>

          <p className="lp-up mt-6 max-w-xl text-lg leading-relaxed text-body" style={delay(0.75)}>
            Somos <strong className="font-semibold text-ink">Libre de Ansiedad</strong>, el centro de psicología online
            fundado por el Psic. Nelson Arturo. Te acompañamos con terapia con un psicólogo y con una membresía de
            videos, audios y guías para avanzar desde casa.
          </p>

          <div className="lp-up mt-7 flex flex-col gap-3 sm:flex-row" style={delay(0.9)}>
            <Link
              href={EPAYCO_PLAN_URL}
              className="group inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ink px-7 text-base font-semibold text-white shadow-[0_12px_30px_rgba(11,31,58,0.22)] transition-colors hover:bg-brand"
            >
              Suscribirme
              <Icon name="arrow-right" className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Link>
            <a
              href="#terapia"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white/80 px-7 text-base font-semibold text-ink shadow-[0_8px_24px_rgba(11,31,58,0.08)] backdrop-blur transition-colors hover:bg-white"
            >
              <Icon name="chat" className="h-5 w-5 text-calm" />
              Hablar con un psicólogo
            </a>
          </div>
          <p className="lp-up mt-4 text-sm text-body" style={delay(1)}>
            Membresía de {MEMBERSHIP_PRICE_LABEL} al mes · Cancela cuando quieras
          </p>
        </div>

        {/* Derecha: Nelson llega desde la derecha, con las ideas clave alrededor */}
        <div className="relative lg:col-span-6 lg:self-end">
          <div className="relative mx-auto w-full max-w-[280px] sm:max-w-[340px] lg:max-w-[400px]">
            <div aria-hidden="true" className="absolute inset-x-[10%] bottom-0 top-[16%] rounded-t-full bg-white/50 blur-2xl" />
            <img
              alt="Psic. Nelson Arturo, fundador de Libre de Ansiedad"
              src="/inicio-propuesta/nelson-arturo.webp"
              width={655}
              height={864}
              className="lp-arrive relative mx-auto w-full [mask-image:linear-gradient(180deg,#000_82%,transparent)]"
              style={delay(0.35)}
            />
          </div>

          <ul className="mt-6 grid grid-cols-2 gap-3 lg:mt-0">
            {FEATURES.map((f, i) => (
              <li
                key={f.title}
                className={`lp-pop rounded-2xl bg-white/75 p-4 shadow-[0_18px_44px_rgba(11,31,58,0.12)] backdrop-blur-md lg:absolute lg:w-[215px] ${f.pos}`}
                style={delay(1.3 + i * 0.18)}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: `${f.color}1f`, color: f.color }}>
                  <Icon name={f.icon} className="h-5 w-5" />
                </span>
                <p className="mt-2.5 font-display text-lg leading-tight text-ink">{f.title}</p>
                <p className="mt-1 text-sm leading-snug text-body">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
