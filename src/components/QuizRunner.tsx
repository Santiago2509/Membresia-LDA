'use client';

import { useState } from 'react';
import {
  DIAL_CODES,
  collectsContact,
  computeScore,
  findResult,
  isAnswered,
  type AnswerValue,
  type Answers,
  type PublicQuiz,
  type QuizQuestion,
} from '@/lib/quizShared';

interface Reply {
  result: { title: string; text: string } | null;
  score: number | null;
  whatsappUrl: string;
}

type Win = Window & { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void };

const btn = 'inline-flex min-h-12 items-center justify-center rounded-full px-7 text-base font-semibold transition-colors';

/** Cuestionario paso a paso: una pregunta por pantalla, datos de contacto y resultado. */
export default function QuizRunner({ quiz, embedded = false, preview = false }: { quiz: PublicQuiz; embedded?: boolean; preview?: boolean }) {
  const { config } = quiz;
  const questions = config.questions;
  const withContact = collectsContact(config);
  const [step, setStep] = useState(-1); // -1 inicio · 0..n-1 preguntas · n contacto · n+1 resultado
  const [answers, setAnswers] = useState<Answers>({});
  const [name, setName] = useState('');
  const [dial, setDial] = useState('57');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);

  const total = questions.length;
  const contactStep = total;
  const resultStep = total + 1;
  const progress = step < 0 ? 0 : Math.min(100, Math.round((Math.min(step, total) / (total + (withContact ? 1 : 0))) * 100));

  const setAnswer = (q: QuizQuestion, v: AnswerValue) => setAnswers((a) => ({ ...a, [q.id]: v }));

  const submit = async (finalAnswers: Answers = answers) => {
    setError(null);
    if (preview) {
      // Vista previa del panel: calcula el resultado aquí, sin guardar nada
      const score = computeScore(config, finalAnswers);
      const result = findResult(config, score);
      setReply({ result: result ? { title: result.title, text: result.text } : null, score: config.showScore ? score : null, whatsappUrl: '#' });
      setStep(resultStep);
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/cuestionario/${quiz.slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: finalAnswers,
          name,
          dial,
          phone,
          email,
          consent,
          website,
          path: location.pathname,
          q: location.search,
          ref: document.referrer,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'No pudimos enviar tus respuestas. Intenta de nuevo.');
        return;
      }
      setReply(data as Reply);
      setStep(resultStep);
      const w = window as Win;
      w.fbq?.('track', 'Lead', { content_name: quiz.title });
      w.gtag?.('event', 'generate_lead', { form_name: quiz.title });
    } catch {
      setError('No hubo conexión. Revisa tu internet e intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  const next = (finalAnswers: Answers = answers) => {
    setError(null);
    if (step < total - 1) setStep(step + 1);
    else if (withContact) setStep(contactStep);
    else submit(finalAnswers);
  };

  /** Una opción: se marca y pasa sola a la siguiente pregunta. */
  const choose = (q: QuizQuestion, optionId: string) => {
    const updated = { ...answers, [q.id]: optionId };
    setAnswers(updated);
    setTimeout(() => next(updated), 220);
  };

  const restart = () => {
    setAnswers({});
    setReply(null);
    setError(null);
    setStep(-1);
  };

  const card = embedded
    ? 'mx-auto w-full max-w-[680px] rounded-[1.5rem] bg-white p-6 text-left text-[#0b1f3a] shadow-[0_18px_50px_rgb(11_31_58/0.12)] ring-1 ring-black/5 sm:p-9'
    : 'w-full rounded-[1.75rem] bg-white p-6 text-[#0b1f3a] shadow-[0_18px_50px_rgb(11_31_58/0.10)] ring-1 ring-black/5 sm:p-10';
  const input =
    'w-full rounded-xl border border-black/15 bg-white px-4 py-3 text-base text-[#0b1f3a] outline-none focus:border-[#133a73] focus:ring-2 focus:ring-[#133a73]/25';

  return (
    <div className={card} style={{ fontFamily: 'var(--font-plus-jakarta-sans), system-ui, sans-serif' }}>
      {step >= 0 && step < resultStep && (
        <div className="mb-7">
          <div className="flex items-center justify-between text-sm text-[#4a5a72]">
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="font-semibold hover:text-[#0b1f3a]"
              disabled={sending}
            >
              ← Atrás
            </button>
            <span>{step < total ? `Pregunta ${step + 1} de ${total}` : 'Último paso'}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e8edf4]" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-[#133a73] transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* Inicio */}
      {step === -1 && (
        <div>
          {embedded && <h2 className="font-display text-[1.9rem] leading-tight text-[#0b1f3a]">{quiz.title}</h2>}
          {embedded && quiz.description && <p className="mt-3 text-lg leading-relaxed text-[#4a5a72]">{quiz.description}</p>}
          {config.intro && <p className={`${embedded ? 'mt-4' : ''} whitespace-pre-line text-lg leading-relaxed text-[#4a5a72]`}>{config.intro}</p>}
          <button type="button" onClick={() => setStep(total ? 0 : withContact ? contactStep : -1)} className={`${btn} mt-7 w-full bg-[#133a73] text-white hover:bg-[#0b1f3a] sm:w-auto`}>
            {config.startLabel}
          </button>
          <p className="mt-4 text-sm text-[#4a5a72]">
            {total} {total === 1 ? 'pregunta' : 'preguntas'} · Menos de {Math.max(1, Math.ceil(total / 4))} min
          </p>
        </div>
      )}

      {/* Preguntas */}
      {step >= 0 && step < total && (() => {
        const q = questions[step];
        const value = answers[q.id];
        const done = isAnswered(q, value);
        return (
          <div key={q.id}>
            {q.help && <p className="text-sm font-semibold text-[#133a73]">{q.help}</p>}
            <h3 className="mt-2 font-display text-[1.6rem] leading-snug text-[#0b1f3a] sm:text-[1.8rem]">{q.text}</h3>

            {q.type === 'single' && (
              <div className="mt-6 grid gap-3">
                {q.options.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => choose(q, o.id)}
                    disabled={sending}
                    className={`min-h-14 rounded-2xl border-2 px-5 py-3 text-left text-base font-medium transition-colors ${
                      value === o.id ? 'border-[#133a73] bg-[#eef3fb] text-[#0b1f3a]' : 'border-black/10 bg-white text-[#0b1f3a] hover:border-[#133a73]/50'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )}

            {q.type === 'multiple' && (
              <div className="mt-6 grid gap-3">
                <p className="text-sm text-[#4a5a72]">Puedes elegir varias.</p>
                {q.options.map((o) => {
                  const list = Array.isArray(value) ? value : [];
                  const on = list.includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-5 py-3 text-base font-medium ${
                        on ? 'border-[#133a73] bg-[#eef3fb]' : 'border-black/10 hover:border-[#133a73]/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setAnswer(q, on ? list.filter((x) => x !== o.id) : [...list, o.id])}
                        className="h-5 w-5 accent-[#133a73]"
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            )}

            {q.type === 'scale' && (
              <div className="mt-6">
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setAnswer(q, n)}
                      className={`h-12 min-w-12 flex-1 rounded-xl border-2 text-base font-semibold ${
                        value === n ? 'border-[#133a73] bg-[#133a73] text-white' : 'border-black/10 hover:border-[#133a73]/50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {(q.minLabel || q.maxLabel) && (
                  <div className="mt-2 flex justify-between text-sm text-[#4a5a72]">
                    <span>{q.minLabel}</span>
                    <span>{q.maxLabel}</span>
                  </div>
                )}
              </div>
            )}

            {q.type === 'text' && (
              <input value={typeof value === 'string' ? value : ''} onChange={(e) => setAnswer(q, e.target.value)} className={`${input} mt-6`} maxLength={300} />
            )}
            {q.type === 'longtext' && (
              <textarea value={typeof value === 'string' ? value : ''} onChange={(e) => setAnswer(q, e.target.value)} rows={4} className={`${input} mt-6 resize-y`} maxLength={3000} />
            )}

            {q.type !== 'single' && (
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => next()} disabled={(q.required && !done) || sending} className={`${btn} bg-[#133a73] text-white hover:bg-[#0b1f3a] disabled:opacity-40`}>
                  Siguiente
                </button>
                {!q.required && !done && (
                  <button type="button" onClick={() => next()} className="text-sm font-semibold text-[#4a5a72] underline underline-offset-4">
                    Omitir
                  </button>
                )}
              </div>
            )}
            {error && <p className="mt-4 text-sm font-medium text-red-700">{error}</p>}
          </div>
        );
      })()}

      {/* Datos de contacto */}
      {step === contactStep && withContact && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <h3 className="font-display text-[1.6rem] leading-snug text-[#0b1f3a] sm:text-[1.8rem]">{config.contactTitle}</h3>
          <div className="mt-6 grid gap-4">
            {config.contact.name !== 'off' && (
              <label className="grid gap-1.5 text-sm font-semibold text-[#0b1f3a]">
                Nombre{config.contact.name === 'optional' && <span className="font-normal text-[#4a5a72]"> (opcional)</span>}
                <input value={name} onChange={(e) => setName(e.target.value)} required={config.contact.name === 'required'} autoComplete="name" className={input} maxLength={120} />
              </label>
            )}
            {config.contact.phone !== 'off' && (
              <div className="grid gap-1.5 text-sm font-semibold text-[#0b1f3a]">
                <span>
                  WhatsApp{config.contact.phone === 'optional' && <span className="font-normal text-[#4a5a72]"> (opcional)</span>}
                </span>
                <div className="grid grid-cols-[minmax(0,8.5rem)_1fr] gap-2">
                  <select value={dial} onChange={(e) => setDial(e.target.value)} aria-label="Indicativo del país" className={`${input} px-3`}>
                    {DIAL_CODES.map((d) => (
                      <option key={d.code + d.label} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required={config.contact.phone === 'required'}
                    inputMode="tel"
                    autoComplete="tel-national"
                    placeholder="311 000 0000"
                    aria-label="Número de WhatsApp"
                    className={input}
                    maxLength={20}
                  />
                </div>
              </div>
            )}
            {config.contact.email !== 'off' && (
              <label className="grid gap-1.5 text-sm font-semibold text-[#0b1f3a]">
                Correo{config.contact.email === 'optional' && <span className="font-normal text-[#4a5a72]"> (opcional)</span>}
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required={config.contact.email === 'required'} autoComplete="email" className={input} maxLength={200} />
              </label>
            )}
            {/* Campo trampa para robots (las personas no lo ven) */}
            <input value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
            <label className="flex items-start gap-3 text-sm leading-relaxed text-[#4a5a72]">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-1 h-5 w-5 shrink-0 accent-[#133a73]" />
              <span>
                Autorizo a Libre de Ansiedad a tratar mis datos y mis respuestas, que pueden incluir información sobre mi salud emocional,
                para contactarme y orientarme, según la{' '}
                <a href="/politica-de-privacidad" target="_blank" className="font-semibold text-[#133a73] underline">
                  política de privacidad
                </a>
                .
              </span>
            </label>
          </div>
          {error && <p className="mt-4 text-sm font-medium text-red-700">{error}</p>}
          <button type="submit" disabled={sending} className={`${btn} mt-6 w-full bg-[#133a73] text-white hover:bg-[#0b1f3a] disabled:opacity-50 sm:w-auto`}>
            {sending ? 'Enviando…' : 'Ver mi resultado'}
          </button>
        </form>
      )}

      {/* Resultado */}
      {step === resultStep && reply && (
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#133a73]">Tu resultado</p>
          <h3 className="mt-2 font-display text-[2rem] leading-tight text-[#0b1f3a]">{reply.result?.title || '¡Gracias por responder!'}</h3>
          {reply.score !== null && <p className="mt-2 text-base text-[#4a5a72]">Puntaje: {reply.score}</p>}
          {reply.result?.text && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-[#2b3b52]">{reply.result.text}</p>}
          <a href={reply.whatsappUrl} target="_blank" rel="noopener noreferrer" className={`${btn} mt-7 w-full bg-[#1f9d55] text-white hover:bg-[#188247] sm:w-auto`}>
            {config.ctaLabel}
          </a>
          {config.disclaimer && <p className="mt-6 text-sm leading-relaxed text-[#4a5a72]">{config.disclaimer}</p>}
          <button type="button" onClick={restart} className="mt-4 text-sm font-semibold text-[#4a5a72] underline underline-offset-4">
            Volver a empezar
          </button>
        </div>
      )}
    </div>
  );
}
