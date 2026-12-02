import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getPublishedQuiz, normalizeEmail, normalizePhone, upsertContact } from '@/lib/quizzes';
import { collectsContact, computeScore, fillMessage, findResult, isAnswered, type Answers } from '@/lib/quizShared';
import { BOT_RE, bogotaDayStart, classifySource, visitorHash } from '@/lib/analytics';
import { CLINIC } from '@/lib/clinic';

export const dynamic = 'force-dynamic';

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Recibe las respuestas de un cuestionario, guarda el contacto y devuelve el resultado. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const quiz = await getPublishedQuiz(slug.toLowerCase());
  if (!quiz) return bad('Este cuestionario no está disponible.', 404);
  const { config } = quiz;

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 50_000) return bad('Las respuestas son demasiado largas.');
    body = JSON.parse(text);
  } catch {
    return bad('No se pudieron leer las respuestas.');
  }

  const ua = req.headers.get('user-agent') || '';
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  const visitor = visitorHash(ip, ua);

  // Campo trampa para robots: si viene lleno, se responde como si todo saliera bien
  const isBot = (typeof body.website === 'string' && body.website.length > 0) || BOT_RE.test(ua);

  // Respuestas: solo las preguntas que existen, con valores válidos
  const raw = (body.answers && typeof body.answers === 'object' ? body.answers : {}) as Record<string, unknown>;
  const answers: Answers = {};
  for (const q of config.questions) {
    const v = raw[q.id];
    if (q.type === 'multiple' && Array.isArray(v)) answers[q.id] = v.filter((x) => typeof x === 'string' && q.options.some((o) => o.id === x));
    else if (q.type === 'scale' && typeof v === 'number') answers[q.id] = Math.round(v);
    else if (q.type === 'single' && typeof v === 'string') answers[q.id] = v;
    else if ((q.type === 'text' || q.type === 'longtext') && typeof v === 'string') answers[q.id] = v.trim().slice(0, q.type === 'text' ? 300 : 3000);
    if (q.required && !isAnswered(q, answers[q.id])) return bad(`Falta responder: "${q.text}".`);
  }

  // Datos de contacto
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ').slice(0, 120) : '';
  const phone = normalizePhone(String(body.dial || ''), String(body.phone || ''));
  const email = normalizeEmail(String(body.email || ''));
  if (config.contact.name === 'required' && name.length < 2) return bad('Escribe tu nombre.');
  if (config.contact.phone === 'required' && !phone) return bad('Escribe un número de WhatsApp válido, con el indicativo de tu país.');
  if (config.contact.phone === 'optional' && body.phone && !phone) return bad('El número de WhatsApp no parece válido.');
  if (config.contact.email === 'required' && !email) return bad('Escribe un correo válido.');
  if (config.contact.email === 'optional' && body.email && !email) return bad('El correo no parece válido.');
  const wantsContact = collectsContact(config) && (phone || email);
  if (collectsContact(config) && body.consent !== true) return bad('Para continuar, acepta la política de tratamiento de datos.');

  const score = computeScore(config, answers);
  const result = findResult(config, score);
  const resultTitle = result?.title || '';
  const message = fillMessage(config.whatsappMessage, {
    nombre: name.split(' ')[0] || '',
    resultado: resultTitle || 'sin resultado',
    cuestionario: quiz.title,
    puntaje: String(score),
  });
  const reply = {
    result: result ? { title: result.title, text: result.text } : null,
    score: config.showScore ? score : null,
    whatsappUrl: `https://wa.me/${CLINIC.whatsapp.match(/wa\.me\/(\d+)/)?.[1] || '573117606107'}?text=${encodeURIComponent(message)}`,
  };
  if (isBot) return NextResponse.json(reply);

  // Límite: máximo 8 envíos por hora desde el mismo navegador
  const { count } = await supabaseAdmin
    .from('quiz_responses')
    .select('id', { count: 'exact', head: true })
    .eq('visitor', visitor)
    .gte('created_at', new Date(Date.now() - 3600_000).toISOString());
  if ((count || 0) >= 8) return bad('Recibimos varias respuestas seguidas. Intenta de nuevo en un rato.', 429);

  // De dónde llegó: parámetros de la página o, si no hay, su primera visita de hoy
  const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
  let attr: { source: string | null; medium: string | null; campaign: string | null; ad_content: string | null } = (() => {
    const a = classifySource(String(body.q || ''), String(body.ref || ''), host);
    return { source: a.source, medium: a.medium, campaign: a.campaign, ad_content: a.adContent };
  })();
  if (attr.source === 'Directo' && !attr.campaign) {
    const { data: first } = await supabaseAdmin
      .from('analytics_events')
      .select('source, medium, campaign, ad_content')
      .eq('visitor', visitor)
      .gte('created_at', bogotaDayStart())
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (first) attr = first;
  }
  const path = typeof body.path === 'string' && body.path.startsWith('/') ? body.path.split(/[?#]/)[0].slice(0, 300) : `/${quiz.slug}`;

  try {
    const contactId = wantsContact
      ? await upsertContact({
          name: name || null,
          phone,
          email,
          origin: `Cuestionario: ${quiz.title}`,
          ...attr,
          first_path: path,
          consent: body.consent === true,
        })
      : null;

    // Se guardan pregunta y respuesta en texto, para que se lean bien aunque luego se edite el cuestionario
    const readable = config.questions
      .filter((q) => isAnswered(q, answers[q.id]))
      .map((q) => {
        const v = answers[q.id];
        let a = '';
        if (q.type === 'single') a = q.options.find((o) => o.id === v)?.label || '';
        else if (q.type === 'multiple') a = q.options.filter((o) => (v as string[]).includes(o.id)).map((o) => o.label).join(', ');
        else a = String(v);
        return { q: q.text, a };
      });

    const { error } = await supabaseAdmin.from('quiz_responses').insert({
      quiz_id: quiz.id,
      contact_id: contactId,
      answers: readable,
      score,
      result_title: resultTitle || null,
      path,
      visitor,
      ...attr,
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    console.error('Cuestionario: no se pudo guardar la respuesta', e);
    return bad('No pudimos guardar tus respuestas. Intenta de nuevo en un momento.', 500);
  }

  return NextResponse.json(reply);
}
