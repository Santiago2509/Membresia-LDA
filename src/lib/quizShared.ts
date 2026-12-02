/**
 * Cuestionarios: tipos, validación y puntaje. Se usa en el navegador y en el servidor
 * (sin dependencias de servidor).
 */

export type QuestionType = 'single' | 'multiple' | 'scale' | 'text' | 'longtext';
export type FieldMode = 'required' | 'optional' | 'off';

export interface QuizOption {
  id: string;
  label: string;
  points: number;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  text: string;
  help: string;
  required: boolean;
  options: QuizOption[];
  /** Escala: valores mínimo y máximo, y textos de los extremos. */
  min: number;
  max: number;
  minLabel: string;
  maxLabel: string;
  /** Escala: si el valor elegido suma al puntaje. */
  scored: boolean;
}

export interface QuizResult {
  id: string;
  min: number;
  max: number;
  title: string;
  text: string;
}

export interface QuizConfig {
  intro: string;
  startLabel: string;
  questions: QuizQuestion[];
  results: QuizResult[];
  contact: { name: FieldMode; phone: FieldMode; email: FieldMode };
  contactTitle: string;
  showScore: boolean;
  ctaLabel: string;
  whatsappMessage: string;
  disclaimer: string;
}

export interface PublicQuiz {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  config: QuizConfig;
}

export type AnswerValue = string | string[] | number;
export type Answers = Record<string, AnswerValue>;

export const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: 'single', label: 'Una opción' },
  { value: 'multiple', label: 'Varias opciones' },
  { value: 'scale', label: 'Escala (ej. 1 a 10)' },
  { value: 'text', label: 'Respuesta corta' },
  { value: 'longtext', label: 'Respuesta larga' },
];

export const DEFAULT_WHATSAPP_MESSAGE =
  'Hola, soy {nombre}. Respondí el cuestionario "{cuestionario}" y mi resultado fue: {resultado}. Me gustaría recibir orientación.';

export const DEFAULT_DISCLAIMER =
  'Este cuestionario es orientativo y no reemplaza una valoración con un profesional de la salud mental.';

/** Países frecuentes para el teléfono (indicativo). */
export const DIAL_CODES = [
  { code: '57', label: '+57 Colombia' },
  { code: '1', label: '+1 Estados Unidos / Canadá' },
  { code: '52', label: '+52 México' },
  { code: '34', label: '+34 España' },
  { code: '54', label: '+54 Argentina' },
  { code: '56', label: '+56 Chile' },
  { code: '51', label: '+51 Perú' },
  { code: '593', label: '+593 Ecuador' },
  { code: '58', label: '+58 Venezuela' },
  { code: '507', label: '+507 Panamá' },
  { code: '506', label: '+506 Costa Rica' },
  { code: '502', label: '+502 Guatemala' },
  { code: '503', label: '+503 El Salvador' },
  { code: '504', label: '+504 Honduras' },
  { code: '505', label: '+505 Nicaragua' },
  { code: '591', label: '+591 Bolivia' },
  { code: '595', label: '+595 Paraguay' },
  { code: '598', label: '+598 Uruguay' },
  { code: '53', label: '+53 Cuba' },
  { code: '44', label: '+44 Reino Unido' },
  { code: '39', label: '+39 Italia' },
  { code: '49', label: '+49 Alemania' },
  { code: '33', label: '+33 Francia' },
];

export function newId(prefix = 'x'): string {
  return `${prefix}${Math.random().toString(36).slice(2, 9)}`;
}

const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.trim().slice(0, max) : fallback);
const num = (v: unknown, fallback: number, lo = -1000, hi = 1000) => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : fallback;
};
const mode = (v: unknown, fallback: FieldMode): FieldMode => (v === 'required' || v === 'optional' || v === 'off' ? v : fallback);
const safeId = (v: unknown, prefix: string) => (typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : newId(prefix));

export function emptyQuestion(type: QuestionType = 'single'): QuizQuestion {
  return {
    id: newId('q'),
    type,
    text: '',
    help: '',
    required: true,
    options:
      type === 'single' || type === 'multiple'
        ? [
            { id: newId('o'), label: '', points: 0 },
            { id: newId('o'), label: '', points: 1 },
          ]
        : [],
    min: 1,
    max: 10,
    minLabel: '',
    maxLabel: '',
    scored: false,
  };
}

/** Limpia y completa la configuración (lo que llega del panel o de la base de datos). */
export function normalizeConfig(raw: unknown): QuizConfig {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const qs = Array.isArray(c.questions) ? c.questions.slice(0, 60) : [];
  const seen = new Set<string>();
  const questions: QuizQuestion[] = qs.map((rq) => {
    const q = (rq && typeof rq === 'object' ? rq : {}) as Record<string, unknown>;
    const type: QuestionType = QUESTION_TYPES.some((t) => t.value === q.type) ? (q.type as QuestionType) : 'single';
    let id = safeId(q.id, 'q');
    while (seen.has(id)) id = newId('q');
    seen.add(id);
    const optSeen = new Set<string>();
    const options = (Array.isArray(q.options) ? q.options.slice(0, 20) : []).map((ro) => {
      const o = (ro && typeof ro === 'object' ? ro : {}) as Record<string, unknown>;
      let oid = safeId(o.id, 'o');
      while (optSeen.has(oid)) oid = newId('o');
      optSeen.add(oid);
      return { id: oid, label: str(o.label, 300), points: num(o.points, 0) };
    });
    const min = num(q.min, 1, 0, 100);
    const max = Math.max(min + 1, num(q.max, 10, 1, 100));
    return {
      id,
      type,
      text: str(q.text, 500),
      help: str(q.help, 500),
      required: q.required !== false,
      options: type === 'single' || type === 'multiple' ? options : [],
      min,
      max,
      minLabel: str(q.minLabel, 80),
      maxLabel: str(q.maxLabel, 80),
      scored: Boolean(q.scored),
    };
  });
  const results: QuizResult[] = (Array.isArray(c.results) ? c.results.slice(0, 20) : []).map((rr) => {
    const r = (rr && typeof rr === 'object' ? rr : {}) as Record<string, unknown>;
    const min = num(r.min, 0, -10000, 10000);
    return { id: safeId(r.id, 'r'), min, max: Math.max(min, num(r.max, min, -10000, 10000)), title: str(r.title, 200), text: str(r.text, 3000) };
  });
  const contact = (c.contact && typeof c.contact === 'object' ? c.contact : {}) as Record<string, unknown>;
  return {
    intro: str(c.intro, 3000),
    startLabel: str(c.startLabel, 60) || 'Comenzar',
    questions,
    results,
    contact: { name: mode(contact.name, 'required'), phone: mode(contact.phone, 'required'), email: mode(contact.email, 'optional') },
    contactTitle: str(c.contactTitle, 200) || '¿A dónde te enviamos tu resultado?',
    showScore: Boolean(c.showScore),
    ctaLabel: str(c.ctaLabel, 80) || 'Hablar con un psicólogo por WhatsApp',
    whatsappMessage: str(c.whatsappMessage, 1000) || DEFAULT_WHATSAPP_MESSAGE,
    disclaimer: typeof c.disclaimer === 'string' ? c.disclaimer.trim().slice(0, 600) : DEFAULT_DISCLAIMER,
  };
}

export function collectsContact(config: QuizConfig): boolean {
  return config.contact.name !== 'off' || config.contact.phone !== 'off' || config.contact.email !== 'off';
}

/** ¿La respuesta a esta pregunta está completa? */
export function isAnswered(q: QuizQuestion, value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (q.type === 'multiple') return Array.isArray(value) && value.length > 0;
  if (q.type === 'scale') return typeof value === 'number' && value >= q.min && value <= q.max;
  if (q.type === 'single') return typeof value === 'string' && q.options.some((o) => o.id === value);
  return typeof value === 'string' && value.trim().length > 0;
}

export function computeScore(config: QuizConfig, answers: Answers): number {
  let score = 0;
  for (const q of config.questions) {
    const v = answers[q.id];
    if (q.type === 'single' && typeof v === 'string') score += q.options.find((o) => o.id === v)?.points || 0;
    else if (q.type === 'multiple' && Array.isArray(v)) score += q.options.filter((o) => v.includes(o.id)).reduce((s, o) => s + o.points, 0);
    else if (q.type === 'scale' && q.scored && typeof v === 'number') score += v;
  }
  return score;
}

export function findResult(config: QuizConfig, score: number): QuizResult | null {
  return config.results.find((r) => score >= r.min && score <= r.max) || null;
}

/** Puntaje mínimo y máximo posibles (para ayudar a armar los rangos de resultados). */
export function scoreRange(config: QuizConfig): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const q of config.questions) {
    if (q.type === 'single' && q.options.length) {
      const pts = q.options.map((o) => o.points);
      min += q.required ? Math.min(...pts) : Math.min(0, ...pts);
      max += Math.max(...pts);
    } else if (q.type === 'multiple') {
      min += q.options.filter((o) => o.points < 0).reduce((s, o) => s + o.points, 0);
      max += q.options.filter((o) => o.points > 0).reduce((s, o) => s + o.points, 0);
    } else if (q.type === 'scale' && q.scored) {
      min += q.required ? q.min : 0;
      max += q.max;
    }
  }
  return { min, max };
}

/** Rellena el mensaje de WhatsApp con los datos de la persona. */
export function fillMessage(template: string, vars: { nombre: string; resultado: string; cuestionario: string; puntaje: string }): string {
  return template
    .replace(/\{nombre\}/g, vars.nombre || '')
    .replace(/\{resultado\}/g, vars.resultado || '')
    .replace(/\{cuestionario\}/g, vars.cuestionario || '')
    .replace(/\{puntaje\}/g, vars.puntaje || '')
    .replace(/Hola, soy \.\s*/, 'Hola. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** Plantilla: escala GAD-7 de ansiedad (uso libre), adaptada al trato de "tú". */
export function gad7Template(): { title: string; slug: string; description: string; config: QuizConfig } {
  const freq = () => [
    { id: newId('o'), label: 'Nunca', points: 0 },
    { id: newId('o'), label: 'Varios días', points: 1 },
    { id: newId('o'), label: 'Más de la mitad de los días', points: 2 },
    { id: newId('o'), label: 'Casi todos los días', points: 3 },
  ];
  const items = [
    'Sentirte nervioso/a, intranquilo/a o con los nervios de punta',
    'No poder dejar de preocuparte o no poder controlar la preocupación',
    'Preocuparte demasiado por diferentes cosas',
    'Tener dificultad para relajarte',
    'Estar tan inquieto/a que te cuesta quedarte quieto/a',
    'Molestarte o ponerte irritable con facilidad',
    'Sentir miedo, como si algo terrible fuera a pasar',
  ];
  return {
    title: 'Test de ansiedad',
    slug: 'test-de-ansiedad',
    description: 'Descubre en 2 minutos qué tan intensa es tu ansiedad, con la escala GAD-7 que usan los psicólogos.',
    config: normalizeConfig({
      intro:
        'Responde pensando en las últimas 2 semanas. Son 7 preguntas y toma menos de 2 minutos. Al final verás tu resultado y qué puedes hacer.',
      startLabel: 'Comenzar el test',
      questions: items.map((text) => ({
        id: newId('q'),
        type: 'single',
        text,
        help: 'En las últimas 2 semanas, ¿con qué frecuencia te ha pasado?',
        required: true,
        options: freq(),
      })),
      results: [
        { id: newId('r'), min: 0, max: 4, title: 'Ansiedad mínima', text: 'Tus respuestas muestran pocos síntomas de ansiedad. Aun así, si algo te preocupa, conversar con un profesional puede ayudarte a prevenir.' },
        { id: newId('r'), min: 5, max: 9, title: 'Ansiedad leve', text: 'Tienes algunos síntomas de ansiedad. Es un buen momento para aprender herramientas que te ayuden a manejarla antes de que crezca.' },
        { id: newId('r'), min: 10, max: 14, title: 'Ansiedad moderada', text: 'La ansiedad está afectando tu día a día. Te recomendamos una valoración con un psicólogo para recibir un acompañamiento adecuado.' },
        { id: newId('r'), min: 15, max: 21, title: 'Ansiedad severa', text: 'Tus respuestas muestran síntomas intensos de ansiedad. Es importante que busques apoyo profesional pronto: no tienes que enfrentarlo solo/a.' },
      ],
      contact: { name: 'required', phone: 'required', email: 'optional' },
      contactTitle: '¿A dónde te enviamos tu resultado?',
      showScore: true,
      ctaLabel: 'Hablar con un psicólogo por WhatsApp',
      whatsappMessage: DEFAULT_WHATSAPP_MESSAGE,
      disclaimer: 'Basado en la escala GAD-7. ' + DEFAULT_DISCLAIMER,
    }),
  };
}

/** Código para insertar un cuestionario dentro de una landing o un artículo. */
export const embedCode = (slug: string) => `[cuestionario:${slug}]`;

/** Convierte un texto en una dirección válida: minúsculas, sin tildes, con guiones. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}
