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
 * Bloque para agendar una valoración por WhatsApp. El botón abre WhatsApp con el
 * mensaje ya escrito; la persona solo tiene que enviarlo.
 */
export default function TherapyCTA({ eyebrow = 'Terapia con un psicólogo', title, text }: TherapyCTAProps) {
  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 overflow-hidden rounded-[2rem] border border-ink/10 bg-white lg:grid-cols-2">
      <div className="p-8 sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-calm">{eyebrow}</p>
        <h2 className="mt-4 hyphens-none font-display text-3xl leading-tight text-ink sm:text-4xl">{title}</h2>
        <p className="mt-4 text-lg leading-relaxed text-body">{text}</p>
        <ul className="mt-6 space-y-3">
          {INCLUDES.map((item) => (
            <li key={item} className="flex items-start gap-3 text-base text-ink">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-calm/15 text-calm">
                <Icon name="check" className="h-4 w-4" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col justify-center gap-5 bg-ink p-8 text-white sm:p-12">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/60">Agenda tu valoración</p>
          <p className="mt-2 text-lg leading-relaxed text-white/85">
            Escríbenos por WhatsApp. Ya dejamos el mensaje listo: solo tienes que enviarlo.
          </p>
        </div>

        {/* Vista previa del mensaje que se enviará */}
        <div className="rounded-2xl rounded-tl-sm bg-white/10 p-4 text-base leading-relaxed text-white/90">
          “{CLINIC.valoracionMessage}”
        </div>

        <a
          href={CLINIC.whatsappValoracion}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-[#1f9d55] px-6 text-lg font-semibold text-white transition-colors hover:bg-[#178a48]"
        >
          <Icon name="whatsapp" className="h-5 w-5" />
          Agendar valoración por WhatsApp
        </a>
        <p className="text-center text-sm text-white/60">{CLINIC.phoneDisplay}</p>
      </div>
    </div>
  );
}
