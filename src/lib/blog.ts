import { marked } from 'marked';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { sanitizeArticleHtml } from '@/lib/landingHtml';
import { extractYoutubeId, extractVimeoId } from '@/lib/videoUtils';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  body_format: 'html' | 'markdown';
  cover_image: string | null;
  category: string | null;
  tags: string[];
  author: string | null;
  status: 'draft' | 'published';
  published_at: string | null;
  old_slugs: string[];
  wp_id: number | null;
  seo_keyphrase: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_noindex: boolean;
  created_at: string;
  updated_at: string;
}

export const BLOG_CARD_COLUMNS = 'id, slug, title, excerpt, cover_image, category, published_at';

export type BlogCard = Pick<BlogPost, 'id' | 'slug' | 'title' | 'excerpt' | 'cover_image' | 'category' | 'published_at'>;

/** Artículo publicado por su dirección actual. */
export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  const { data, error } = await supabaseAdmin
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error || !data) return null;
  return data as BlogPost;
}

/** Si la dirección es una dirección vieja de un artículo, devuelve la nueva. */
export async function findPostByOldSlug(slug: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('blog_posts')
    .select('slug')
    .contains('old_slugs', [slug])
    .eq('status', 'published')
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return (data as { slug: string }).slug;
}

/** Cuerpo listo para mostrar (Markdown convertido y HTML limpio). */
export function renderPostBody(post: Pick<BlogPost, 'body' | 'body_format'>): string {
  return renderPostWithToc(post).html;
}

/** Aviso viejo de WordPress al inicio de muchos artículos ("Has clic aquí --> Guía Rápida…"). */
const GUIDE_NOTICE =
  /Has clic aqu[ií](?:\s|&nbsp;|<\/?(?:strong|b|em)>)*(?:-|&#8211;|–)*(?:&gt;|>)(?:\s|&nbsp;|<b>(?:\s|&nbsp;)*<\/b>|<\/?(?:strong|em|b)>)*<a[^>]*>[\s\S]*?Gu[ií]a r[aá]pida[\s\S]*?<\/a>(?:\s|&nbsp;|<\/?(?:strong|em|b)>)*(?:<br\s*\/?>)?/gi;

export interface TocItem {
  id: string;
  text: string;
}

/** Cuerpo listo para mostrar y el índice de subtítulos (H2) con sus anclas. */
export function renderPostWithToc(post: Pick<BlogPost, 'body' | 'body_format'>): { html: string; toc: TocItem[] } {
  const raw = post.body_format === 'markdown' ? (marked.parse(post.body || '', { async: false }) as string) : post.body;
  let html = sanitizeArticleHtml(embedVideoLinks((raw || '').replace(GUIDE_NOTICE, '')));
  // Párrafos que quedaron vacíos al quitar el aviso
  html = html
    .replace(/<(strong|b|em)>(?:\s|&nbsp;)*<\/\1>/gi, '')
    .replace(/<li>(?:\s|&nbsp;)*<\/li>/gi, '')
    .replace(/<(ol|ul)[^>]*>(?:\s|&nbsp;)*<\/\1>/gi, '')
    .replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '');

  const toc: TocItem[] = [];
  const used = new Set<string>();
  html = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (_m, attrs: string, inner: string) => {
    const text = plainText(inner, 120);
    let id = text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'seccion';
    while (used.has(id)) id += '-2';
    used.add(id);
    if (text) toc.push({ id, text });
    const cleanAttrs = attrs.replace(/\sid="[^"]*"/i, '');
    return `<h2 id="${id}"${cleanAttrs}>${inner}</h2>`;
  });
  return { html, toc };
}

/** Minutos de lectura aproximados (220 palabras por minuto). */
export function readingMinutes(html: string): number {
  const words = plainText(html, 1_000_000).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/**
 * Como WordPress: un enlace de YouTube o Vimeo solo en su línea se muestra como video.
 */
function embedVideoLinks(html: string): string {
  const url = /(https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?[^\s<"]+|shorts\/[\w-]+)|youtu\.be\/[\w-]+|vimeo\.com\/\d+)[^\s<"]*)/;
  const toEmbed = (link: string) => {
    const yt = extractYoutubeId(link);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="Video" loading="lazy" allowfullscreen></iframe>`;
    const vimeo = extractVimeoId(link);
    if (vimeo) return `<iframe src="https://player.vimeo.com/video/${vimeo}" title="Video" loading="lazy" allowfullscreen></iframe>`;
    return link;
  };
  return html
    .replace(new RegExp(`(^|\\n|<br\\s*/?>|<p>)\\s*${url.source}\\s*(?=$|\\n|<br|</p>)`, 'gi'), (_m, before, link) => `${before}${toEmbed(link)}`);
}

/** Texto plano de un HTML, para resúmenes. */
export function plainText(html: string, max = 220): string {
  const text = (html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : text;
}

export async function getRelatedPosts(post: BlogPost, limit = 3): Promise<BlogCard[]> {
  let query = supabaseAdmin.from('blog_posts').select(BLOG_CARD_COLUMNS).eq('status', 'published').neq('id', post.id);
  if (post.category) query = query.eq('category', post.category);
  const { data } = await query.order('published_at', { ascending: false }).limit(limit);
  return (data || []) as BlogCard[];
}
