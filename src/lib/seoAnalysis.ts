import { marked } from 'marked';
import * as yoastNs from 'yoastseo';
import SpanishResearcherModule from 'yoastseo/build/languageProcessing/languages/es/Researcher';

/**
 * Análisis SEO y de legibilidad con el motor oficial de Yoast (yoastseo), en español.
 * Corre solo en el servidor; el panel de admin muestra el resultado con su semáforo.
 */

type Bucket = 'good' | 'ok' | 'bad';

export interface SeoCheck {
  id: string;
  label: string;
  status: Bucket;
  message: string;
}

export interface SeoAnalysisResult {
  seo: { score: number; status: Bucket; checks: SeoCheck[] };
  readability: { score: number; status: Bucket; checks: SeoCheck[] };
}

export interface SeoAnalysisInput {
  /** Contenido en Markdown o HTML. */
  text: string;
  keyphrase?: string;
  title?: string;
  description?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const SpanishResearcher: any = (SpanishResearcherModule as any).default || SpanishResearcherModule;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yoast: any = (yoastNs as any).SeoAssessor ? yoastNs : (yoastNs as any).default;
const { Paper, SeoAssessor, ContentAssessor } = yoast;

/** Identificadores que no aplican a esta plataforma (las direcciones usan un código, no un "slug"). */
const SKIP = new Set(['slugKeyword']);

const LABELS: Record<string, string> = {
  introductionKeyword: 'Palabra clave en la introducción',
  keyphraseLength: 'Largo de la palabra clave',
  keyphraseDensity: 'Densidad de la palabra clave',
  metaDescriptionKeyword: 'Palabra clave en la descripción',
  metaDescriptionLength: 'Largo de la descripción',
  subheadingsKeyword: 'Palabra clave en subtítulos',
  textCompetingLinks: 'Enlaces que compiten',
  imageKeyphrase: 'Palabra clave en las imágenes',
  images: 'Imágenes',
  textLength: 'Largo del texto',
  externalLinks: 'Enlaces externos',
  keyphraseInSEOTitle: 'Palabra clave en el título SEO',
  internalLinks: 'Enlaces internos',
  titleWidth: 'Largo del título SEO',
  functionWordsInKeyphrase: 'Palabras vacías en la palabra clave',
  singleH1: 'Un solo título H1',
  subheadingsTooLong: 'Reparto de subtítulos',
  textParagraphTooLong: 'Largo de los párrafos',
  textSentenceLength: 'Largo de las frases',
  textTransitionWords: 'Palabras de transición',
  passiveVoice: 'Voz pasiva',
  textPresence: 'Hay texto',
  sentenceBeginnings: 'Frases seguidas que empiezan igual',
};

const MESSAGES: Record<string, Partial<Record<Bucket, string>>> = {
  introductionKeyword: {
    good: '¡Bien! La palabra clave aparece en el primer párrafo.',
    ok: 'La palabra clave está en el primer párrafo, pero no completa en una misma frase.',
    bad: 'Pon la palabra clave en el primer párrafo para que se entienda de qué trata.',
  },
  keyphraseLength: {
    good: 'La palabra clave tiene un buen largo.',
    ok: 'La palabra clave es un poco larga. Intenta acortarla.',
    bad: 'Escribe una palabra clave (2 a 4 palabras) para poder analizar el contenido.',
  },
  keyphraseDensity: {
    good: 'La palabra clave aparece una cantidad adecuada de veces.',
    ok: 'La palabra clave aparece pocas o demasiadas veces. Ajusta para que suene natural.',
    bad: 'La palabra clave casi no aparece o se repite demasiado en el texto.',
  },
  metaDescriptionKeyword: {
    good: 'La palabra clave aparece en la descripción.',
    ok: 'La palabra clave aparece demasiadas veces en la descripción.',
    bad: 'Incluye la palabra clave en la descripción para Google.',
  },
  metaDescriptionLength: {
    good: 'La descripción tiene un buen largo.',
    ok: 'La descripción es muy corta o muy larga. Lo ideal es entre 120 y 156 caracteres.',
    bad: 'Escribe una descripción para Google (entre 120 y 156 caracteres).',
  },
  subheadingsKeyword: {
    good: 'La palabra clave aparece en tus subtítulos H2/H3.',
    ok: 'Usa la palabra clave en más subtítulos H2 o H3.',
    bad: 'Usa la palabra clave (o sinónimos) en algún subtítulo H2 o H3.',
  },
  textCompetingLinks: {
    good: 'Ningún enlace usa tu palabra clave como texto. ¡Bien!',
    bad: 'Hay enlaces que usan tu palabra clave como texto: compiten con esta página.',
  },
  imageKeyphrase: {
    good: 'Las imágenes tienen la palabra clave en su texto alternativo.',
    ok: 'Pocas o demasiadas imágenes tienen la palabra clave en su texto alternativo.',
    bad: 'Agrega imágenes con la palabra clave en su texto alternativo (alt).',
  },
  images: { good: 'El contenido tiene imágenes.', bad: 'Agrega al menos una imagen.' },
  textLength: {
    good: 'El texto tiene un buen largo.',
    ok: 'El texto es algo corto. Lo recomendado es al menos 300 palabras.',
    bad: 'El texto es muy corto. Lo recomendado es al menos 300 palabras.',
  },
  externalLinks: {
    good: 'Tiene enlaces a otras páginas de confianza.',
    ok: 'Todos los enlaces externos son "nofollow". Agrega alguno normal.',
    bad: 'Agrega algún enlace a una fuente externa de confianza.',
  },
  keyphraseInSEOTitle: {
    good: 'La palabra clave está al inicio del título SEO. ¡Muy bien!',
    ok: 'La palabra clave está en el título SEO, pero no al inicio. Muévela al principio.',
    bad: 'Pon la palabra clave en el título SEO.',
  },
  internalLinks: {
    good: 'Tiene enlaces a otras páginas de Libre de Ansiedad.',
    ok: 'Los enlaces internos son "nofollow". Agrega alguno normal.',
    bad: 'Agrega enlaces a otras páginas de la web (cursos, catálogo, contacto).',
  },
  titleWidth: {
    good: 'El título SEO tiene un buen largo.',
    ok: 'El título SEO es muy corto. Aprovecha mejor el espacio (hasta unos 60 caracteres).',
    bad: 'El título SEO es muy largo: Google lo va a cortar. Déjalo en unos 60 caracteres.',
  },
  functionWordsInKeyphrase: {
    bad: 'La palabra clave tiene solo palabras vacías ("de", "la", "para"...). Usa palabras con significado.',
  },
  singleH1: {
    good: 'Tiene un solo título H1. ¡Bien!',
    bad: 'Hay más de un título H1. Deja solo uno (el título principal) y usa H2 para los demás.',
  },
  subheadingsTooLong: {
    good: 'Los subtítulos están bien repartidos.',
    ok: 'Algunas partes del texto son largas sin subtítulos. Agrega un H2 o H3.',
    bad: 'Hay partes muy largas sin subtítulos. Divide el texto con H2 o H3.',
  },
  textParagraphTooLong: {
    good: 'Los párrafos tienen un buen largo.',
    ok: 'Algún párrafo es largo. Divídelo para que se lea mejor.',
    bad: 'Hay párrafos muy largos. Divídelos en párrafos más cortos.',
  },
  textSentenceLength: {
    good: 'Las frases tienen un buen largo.',
    ok: 'Varias frases son largas (más de 25 palabras). Acórtalas.',
    bad: 'Demasiadas frases largas (más de 25 palabras). Acórtalas para que se lea fácil.',
  },
  textTransitionWords: {
    good: 'Usa suficientes palabras de transición ("además", "por eso", "sin embargo").',
    ok: 'Usa más palabras de transición ("además", "por eso", "sin embargo").',
    bad: 'Casi no hay palabras de transición. Agrega "además", "por eso", "sin embargo"...',
  },
  passiveVoice: {
    good: 'Poca voz pasiva. ¡Bien!',
    ok: 'Hay bastante voz pasiva. Prefiere frases activas ("hacemos" en vez de "es hecho").',
    bad: 'Demasiada voz pasiva. Usa frases activas.',
  },
  textPresence: { good: 'Hay texto para analizar.', bad: 'Falta texto: agrega contenido para analizarlo.' },
  sentenceBeginnings: {
    good: 'Las frases seguidas no empiezan igual.',
    ok: 'Varias frases seguidas empiezan con la misma palabra. Varía el inicio.',
    bad: 'Muchas frases seguidas empiezan con la misma palabra. Varía el inicio.',
  },
};

function bucket(score: number): Bucket {
  if (score >= 7) return 'good';
  if (score >= 5) return 'ok';
  return 'bad';
}

function overallBucket(score: number): Bucket {
  if (score >= 70) return 'good';
  if (score >= 40) return 'ok';
  return 'bad';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toChecks(results: any[]): SeoCheck[] {
  return results
    .filter((r) => !SKIP.has(r.getIdentifier()) && r.getScore() !== 0)
    .map((r) => {
      const id: string = r.getIdentifier();
      const status = bucket(r.getScore());
      const message =
        MESSAGES[id]?.[status] || MESSAGES[id]?.bad || String(r.getText() || '').replace(/<[^>]+>/g, '');
      return { id, label: LABELS[id] || id, status, message };
    })
    .sort((a, b) => ['bad', 'ok', 'good'].indexOf(a.status) - ['bad', 'ok', 'good'].indexOf(b.status));
}

export function analyzeSeo(input: SeoAnalysisInput): SeoAnalysisResult {
  const raw = input.text || '';
  const asHtml = /<\/?[a-z][\s\S]*>/i.test(raw) ? raw : (marked.parse(raw, { async: false }) as string);
  // Los estilos, scripts y dibujos SVG no son texto para el lector
  const html = asHtml
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '');
  const title = input.title || '';

  const paper = new Paper(html, {
    keyword: (input.keyphrase || '').trim(),
    title,
    description: input.description || '',
    locale: 'es_ES',
    // Ancho aproximado en píxeles (Google muestra unos 600 px, ~60 caracteres)
    titleWidth: Math.round(title.length * 9.5),
  });
  const researcher = new SpanishResearcher(paper);

  const seo = new SeoAssessor(researcher);
  seo.assess(paper);
  const readability = new ContentAssessor(researcher);
  readability.assess(paper);

  const seoScore = Math.round(seo.calculateOverallScore() || 0);
  const readScore = Math.round(readability.calculateOverallScore() || 0);

  return {
    seo: { score: seoScore, status: overallBucket(seoScore), checks: toChecks(seo.getValidResults()) },
    readability: {
      score: readScore,
      status: overallBucket(readScore),
      checks: toChecks(readability.getValidResults()),
    },
  };
}
