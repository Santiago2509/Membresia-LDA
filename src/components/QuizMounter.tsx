'use client';

import { useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { PublicQuiz } from '@/lib/quizShared';
import QuizRunner from './QuizRunner';

/**
 * Muestra los cuestionarios insertados con [cuestionario:direccion] dentro de una landing
 * o un artículo (el código de la página ya trae los espacios data-lda-quiz).
 */
export default function QuizMounter({ quizzes }: { quizzes: PublicQuiz[] }) {
  useEffect(() => {
    const bySlug = new Map(quizzes.map((q) => [q.slug, q]));
    const roots: Root[] = [];
    document.querySelectorAll<HTMLElement>('[data-lda-quiz]').forEach((el) => {
      const quiz = bySlug.get(el.dataset.ldaQuiz || '');
      if (!quiz || el.dataset.ldaMounted) return;
      el.dataset.ldaMounted = '1';
      el.style.margin = el.style.margin || '2.5rem 0';
      const root = createRoot(el);
      root.render(<QuizRunner quiz={quiz} embedded />);
      roots.push(root);
    });
    return () => {
      setTimeout(() => roots.forEach((r) => r.unmount()));
      document.querySelectorAll<HTMLElement>('[data-lda-mounted]').forEach((el) => delete el.dataset.ldaMounted);
    };
  }, [quizzes]);
  return null;
}
