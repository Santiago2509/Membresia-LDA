import { CLINIC } from '@/lib/clinic';
import { Icon } from './ui/Icon';

interface TherapyCTAProps {
  eyebrow?: string;
  title: string;
  text: string;
}

const INCLUDES = [
  'Valoración inicial con un psicólogo especializado en ansiedad',
  'Plan de tratamiento personalizado',
  'Sesiones online 1 a 1 o en grupo',
];

/**
 * Bloque abierto (sin caja) para agendar una valoración por WhatsApp. El botón abre
 * WhatsApp con el mensaje ya escrito; la persona solo tiene que enviarlo.
 */
export default function TherapyCTA({ eyebrow = 'Terapia con un psicólogo', title, text }: TherapyCTAProps) {
  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-calm">{eyebrow}</p>
        <h2 className="mt-4 hyphens-none font-display text-3xl leading-tight text-ink sm:text-[2.6rem]">{title}</h2>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-body">{text}</p>
        <ul className="mt-7 space-y-3">
          {INCLUDES.map((item) => (
            <li key={item} className="flex items-start gap-3 text-lg text-ink">
              <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-calm/15 text-calm">
                <Icon name="check" className="h-4 w-4" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* Conversación de WhatsApp: el mensaje ya está escrito */}
      <div className="relative">
        <div aria-hidden="true" className="absolute -inset-6 rounded-full bg-[#d6efe2] opacity-70 blur-3xl" />
        <div className="relative space-y-4">
          <p className="flex items-center gap-2 text-base font-semibold text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1f9d55] text-white">
              <Icon name="whatsapp" className="h-5 w-5" />
            </span>
            Agenda tu valoración por WhatsApp
          </p>
          <div className="ml-auto max-w-md rounded-3xl rounded-br-md bg-white/80 p-5 text-lg leading-relaxed text-ink shadow-[0_14px_40px_rgba(11,31,58,0.08)] backdrop-blur">
            {CLINIC.valoracionMessage}
          </div>
          <p className="text-right text-sm text-body">Ya dejamos el mensaje listo: solo tienes que enviarlo.</p>
          <a
            href={CLINIC.whatsappValoracion}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-16 items-center justify-center gap-2.5 rounded-full bg-[#1f9d55] px-6 text-lg font-semibold text-white shadow-[0_12px_30px_rgba(31,157,85,0.3)] transition-colors hover:bg-[#178a48]"
          >
            <Icon name="whatsapp" className="h-5 w-5" />
            Agendar valoración · {CLINIC.phoneDisplay}
          </a>
        </div>
      </div>
    </div>
  );
}
