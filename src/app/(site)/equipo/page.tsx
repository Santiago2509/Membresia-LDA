import Link from 'next/link';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TeamGrid } from '@/components/TeamGrid';
import TherapyCTA from '@/components/TherapyCTA';
import { TEAM } from '@/lib/team';

export const metadata = {
  title: 'Nuestro equipo de psicólogos',
  alternates: { canonical: '/equipo' },
  description: 'Conoce a los psicólogos de Libre de Ansiedad, especializados en ansiedad y Terapia Cognitivo-Conductual.',
};

export default function EquipoPage() {
  return (
    <div className="min-h-screen pb-24 pt-28 sm:pt-32">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Nuestro equipo"
          title="Psicólogos especializados en ansiedad"
          text="Un equipo que trabaja con Terapia Cognitivo-Conductual y métodos validados por la ciencia. Varios de nosotros también vivimos la ansiedad y sabemos lo que se siente."
        />

        <div className="mt-14">
          <TeamGrid members={TEAM} />
        </div>

        <div className="mt-16">
          <TherapyCTA
            eyebrow="Trabaja con nuestro equipo"
            title="¿Quieres iniciar un proceso con nosotros?"
            text="Escríbenos y te ayudamos a elegir el psicólogo y el acompañamiento que necesitas."
          />
        </div>

        <p className="mt-10 text-center text-lg text-body">
          ¿Quieres leer sus experiencias?{' '}
          <Link href="/testimonios" className="font-semibold text-ink underline underline-offset-4">
            Ver testimonios de pacientes
          </Link>
        </p>
      </div>
    </div>
  );
}
