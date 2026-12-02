import type { PublicQuiz } from '@/lib/quizShared';
import QuizRunner from './QuizRunner';

/** Página propia del cuestionario (ej. /test-de-ansiedad), con el menú del sitio. */
export default function QuizPage({ quiz }: { quiz: PublicQuiz }) {
  return (
    <section className="w-full bg-gradient-to-b from-[#eef3fb] to-paper px-4 pb-24 pt-28 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-[720px]">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand">Cuestionario gratuito</p>
        <h1 className="mt-3 font-display text-[2.3rem] leading-[1.1] tracking-[-0.015em] text-ink sm:text-[3rem]">{quiz.title}</h1>
        {quiz.description && <p className="mt-4 text-xl leading-relaxed text-body">{quiz.description}</p>}
        <div className="mt-8">
          <QuizRunner quiz={quiz} />
        </div>
        <div className="mt-8 flex items-center gap-3 text-sm text-body">
          <img src="/nelson-quien-soy.jpg" alt="" className="h-11 w-11 rounded-full object-cover object-[70%_20%]" />
          <p>
            Creado por el equipo de <strong className="text-ink">Libre de Ansiedad</strong>, centro de psicología especializado en ansiedad.
            Tus respuestas son confidenciales.
          </p>
        </div>
      </div>
    </section>
  );
}
