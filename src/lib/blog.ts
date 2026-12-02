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
  const html = post.body_format === 'markdown' ? (marked.parse(post.body || '', { async: false }) as string) : post.body;
  return sanitizeArticleHtml(embedVideoLinks(html));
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
