import { parseDocument } from 'htmlparser2';
import { Element, type ChildNode, type Document } from 'domhandler';
import render from 'dom-serializer';
import { findAll, findOne, textContent } from 'domutils';

/**
 * Limpia el código de una landing (por ejemplo, el HTML que genera ChatGPT) para
 * publicarlo bajo el dominio de la plataforma sin riesgo para las sesiones de los
 * miembros. Conserva estructura, textos, estilos (<style> y style=""), imágenes, SVG,
 * videos y enlaces (incluidos los botones de WhatsApp). Quita scripts, eventos (onclick…),
 * enlaces javascript:, iframes que no sean de video, formularios y etiquetas peligrosas.
 */

const REMOVE_TAGS = new Set([
  'script', 'noscript', 'object', 'embed', 'applet', 'base', 'meta', 'title',
  'frame', 'frameset', 'form', 'input', 'textarea', 'select', 'option', 'portal',
]);

/** Iframes permitidos: solo reproductores de video conocidos y Google Maps. */
const IFRAME_HOSTS = [
  'www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com',
  'drive.google.com', 'www.google.com',
];

/** Hojas de estilo externas permitidas (fuentes). */
const STYLESHEET_HOSTS = ['fonts.googleapis.com', 'fonts.bunny.net', 'use.typekit.net'];

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction', 'poster', 'srcset', 'background']);

function isSafeUrl(value: string, attr: string): boolean {
  const v = value.trim().replace(/[\u0000-\u001F\s]+/g, '').toLowerCase();
  if (v.startsWith('javascript:') || v.startsWith('vbscript:')) return false;
  if (v.startsWith('data:')) return attr !== 'href' && /^data:image\/(png|jpe?g|gif|webp|svg\+xml);/.test(v);
  return true;
}

function hostOf(url: string): string | null {
  try {
    return new URL(url, 'https://x.invalid').hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Quita construcciones peligrosas dentro de CSS. */
function cleanCss(css: string): string {
  return css
    .replace(/expression\s*\(/gi, '(')
    .replace(/javascript:/gi, '')
    .replace(/-moz-binding\s*:[^;}]*/gi, '')
    .replace(/behavior\s*:[^;}]*/gi, '');
}

/** Devuelve false si el nodo debe eliminarse; si se conserva, limpia sus atributos e hijos. */
function sanitizeNode(node: ChildNode): boolean {
  if (node.type === 'directive' || node.type === 'comment') return false;
  if (!(node instanceof Element)) return true;
  const tag = node.name.toLowerCase();

  if (REMOVE_TAGS.has(tag)) return false;
  if (tag === 'iframe') {
    const host = hostOf(node.attribs.src || '');
    if (!host || !IFRAME_HOSTS.includes(host)) return false;
  }
  if (tag === 'link') {
    const rel = (node.attribs.rel || '').toLowerCase();
    const host = hostOf(node.attribs.href || '');
    const okStylesheet = rel.includes('stylesheet') && host !== null && STYLESHEET_HOSTS.includes(host);
    const okPreconnect = rel.includes('preconnect') && host !== null && STYLESHEET_HOSTS.concat('fonts.gstatic.com').includes(host);
    if (!okStylesheet && !okPreconnect) return false;
  }

  for (const name of Object.keys(node.attribs)) {
    const lower = name.toLowerCase();
    const value = node.attribs[name];
    if (lower.startsWith('on') || lower === 'srcdoc' || lower === 'formaction') {
      delete node.attribs[name];
    } else if (URL_ATTRS.has(lower) && !isSafeUrl(value, lower)) {
      delete node.attribs[name];
    } else if (lower === 'style') {
      node.attribs[name] = cleanCss(value);
    }
  }

  // Los enlaces que abren otra pestaña no deben poder controlar esta página
  if (tag === 'a' && node.attribs.target === '_blank') {
    node.attribs.rel = 'noopener noreferrer';
  }

  if (tag === 'style') {
    for (const child of node.children) {
      if ('data' in child && typeof child.data === 'string') child.data = cleanCss(child.data);
    }
    return true;
  }

  node.children = sanitizeList(node.children, node);
  return true;
}

function sanitizeList(nodes: ChildNode[], parent: Element | null): ChildNode[] {
  const kept = nodes.filter((n) => sanitizeNode(n));
  kept.forEach((n, i) => {
    n.parent = parent;
    n.prev = kept[i - 1] ?? null;
    n.next = kept[i + 1] ?? null;
  });
  return kept;
}

/**
 * Si pegaron un documento completo (<html><head>…<body>), se queda con los estilos
 * del <head> y el contenido del <body>.
 */
function extractBody(doc: Document): ChildNode[] {
  const body = findOne((el) => el.name === 'body', doc.children, true);
  if (!body) {
    return doc.children.filter((c) => !(c instanceof Element && ['html', 'head'].includes(c.name))).length
      ? flattenHtml(doc.children)
      : doc.children;
  }
  const head = findOne((el) => el.name === 'head', doc.children, true);
  const headAssets = head ? findAll((el) => el.name === 'style' || el.name === 'link', head.children) : [];
  return [...headAssets, ...body.children];
}

function flattenHtml(nodes: ChildNode[]): ChildNode[] {
  const out: ChildNode[] = [];
  for (const n of nodes) {
    if (n instanceof Element && n.name === 'html') out.push(...flattenHtml(n.children));
    else if (n instanceof Element && n.name === 'head') out.push(...n.children);
    else if (n.type !== 'directive') out.push(n);
  }
  return out;
}

/** Igual que sanitizeLandingHtml, pero además quita los anuncios de AdSense (<ins>) del blog viejo. */
export function sanitizeArticleHtml(html: string): string {
  const withoutAds = (html || '').replace(/<ins\b[^>]*>[\s\S]*?<\/ins>/gi, '');
  return sanitizeLandingHtml(withoutAds);
}

export function sanitizeLandingHtml(html: string): string {
  const doc = parseDocument(html || '', { decodeEntities: true, lowerCaseAttributeNames: false });
  const nodes = sanitizeList(extractBody(doc), null);
  return render(nodes, { encodeEntities: 'utf8' });
}

/** Títulos H1–H6 de la landing, en orden, para mostrarlos en el panel. */
export function extractHeadings(html: string): { level: number; text: string }[] {
  const doc = parseDocument(html || '');
  return findAll((el) => /^h[1-6]$/.test(el.name), doc.children).map((el) => ({
    level: Number(el.name[1]),
    text: textContent(el).replace(/\s+/g, ' ').trim(),
  }));
}
