import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const revalidate = 0;

const PAGE_SIZE = 50;

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ q?: string; pagina?: string }> }) {
  const { q, pagina } = await searchParams;
  const page = Math.max(1, Number(pagina) || 1);
  let query = supabaseAdmin
    .from('blog_posts')
    .select('id, slug, title, status, category, published_at, seo_keyphrase', { count: 'exact' });
  if (q) query = query.ilike('title', `%${q}%`);
  const { data, error, count } = await query
    .order('published_at', { ascending: false, nullsFirst: true })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const missingTable = Boolean(error && /blog_posts/i.test(error.message));
  const posts = data || [];
  const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant/30 pb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Blog</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Artículos públicos y gratuitos, en la raíz del dominio y con su SEO. {count ? `${count} artículos.` : ''}
          </p>
        </div>
        {!missingTable && (
          <div className="flex gap-2">
            <Link href="/admin/blog/imagenes" className="px-5 py-2.5 rounded-full border border-outline-variant font-label-md font-bold text-primary">
              Imágenes
            </Link>
            <Link href="/admin/blog/importar" className="px-5 py-2.5 rounded-full border border-outline-variant font-label-md font-bold text-primary">
              Importar de WordPress
            </Link>
            <Link href="/admin/blog/nuevo" className="px-6 py-2.5 bg-primary text-on-primary rounded-full font-label-md font-bold flex items-center gap-2 shadow-sm">
              <span className="material-symbols-outlined text-[20px]">add</span>
              Nuevo artículo
            </Link>
          </div>
        )}
      </div>

      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos para el blog.</p>
          <p>Ejecuta <code className="font-mono">supabase_blog.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <>
          <form className="flex gap-2">
            <input name="q" defaultValue={q} placeholder="Buscar por título…" className="h-11 w-full max-w-sm rounded-full border border-outline-variant bg-white px-4 text-sm" />
            <button className="h-11 rounded-full bg-surface-container px-5 text-sm font-bold">Buscar</button>
          </form>
          {posts.length === 0 ? (
            <div className="p-10 text-center bg-surface-container-lowest/90 rounded-3xl border border-outline-variant/30 text-on-surface-variant">
              No hay artículos. Impórtalos de WordPress o crea uno nuevo.
            </div>
          ) : (
            <div className="bg-surface-container-lowest/90 rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-outline-variant/30">
                  {posts.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-container/30">
                      <td className="p-4">
                        <Link href={`/admin/blog/${p.id}`} className="font-label-md text-on-surface font-bold hover:underline">
                          {p.title}
                        </Link>
                        <p className="font-mono text-xs text-on-surface-variant truncate max-w-[520px]">/{p.slug}</p>
                      </td>
                      <td className="p-4 text-sm text-on-surface-variant hidden md:table-cell">{p.category || '—'}</td>
                      <td className="p-4 text-sm hidden lg:table-cell">
                        {p.seo_keyphrase ? <span className="text-green-700">✓ SEO</span> : <span className="text-amber-700">Sin palabra clave</span>}
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${p.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-neutral-200 text-neutral-700'}`}>
                          {p.status === 'published' ? 'Publicado' : 'Borrador'}
                        </span>
                        {p.published_at && (
                          <span className="ml-2 text-xs text-on-surface-variant">{format(new Date(p.published_at), 'dd MMM yyyy', { locale: es })}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 text-sm">
              {page > 1 && <Link href={`/admin/blog?${new URLSearchParams({ ...(q ? { q } : {}), pagina: String(page - 1) })}`}>← Anterior</Link>}
              <span>Página {page} de {totalPages}</span>
              {page < totalPages && <Link href={`/admin/blog?${new URLSearchParams({ ...(q ? { q } : {}), pagina: String(page + 1) })}`}>Siguiente →</Link>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
