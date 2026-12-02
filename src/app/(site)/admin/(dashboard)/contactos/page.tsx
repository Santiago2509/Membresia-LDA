import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { AddContact, STATUS_LABELS, StatusSelect } from './ContactControls';

export const revalidate = 0;
const PAGE = 50;

interface Contact {
  id: string;
  created_at: string;
  name: string | null;
  phone: string | null;
  phone_norm: string | null;
  email: string | null;
  status: string;
  origin: string | null;
  source: string | null;
  campaign: string | null;
}

export default async function ContactosPage({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string; p?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || '').replace(/[,()*%\\]/g, ' ').trim().slice(0, 80);
  const estado = sp.estado && STATUS_LABELS[sp.estado] ? sp.estado : '';
  const page = Math.max(0, Number(sp.p) || 0);

  let query = supabaseAdmin
    .from('contacts')
    .select('id, created_at, name, phone, phone_norm, email, status, origin, source, campaign', { count: 'exact' })
    .order('last_activity_at', { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE - 1);
  if (estado) query = query.eq('status', estado);
  if (q) {
    const digits = q.replace(/\D/g, '');
    query = query.or([`name.ilike.*${q}*`, `email.ilike.*${q}*`, digits.length >= 3 ? `phone_norm.ilike.*${digits}*` : null].filter(Boolean).join(','));
  }
  const { data, error, count } = await query;
  const missingTable = Boolean(error && /contacts|schema cache/i.test(error.message));
  const contacts = (data || []) as Contact[];
  const total = count || 0;
  const link = (p: Record<string, string | number>) => {
    const params = new URLSearchParams();
    const merged = { q, estado, p: page, ...p };
    for (const [k, v] of Object.entries(merged)) if (v !== '' && v !== 0) params.set(k, String(v));
    const s = params.toString();
    return `/admin/contactos${s ? `?${s}` : ''}`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant/30 pb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Contactos</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Personas que dejaron sus datos en un cuestionario o que agregaste a mano. {total ? `${total} en total.` : ''}
          </p>
        </div>
        {!missingTable && (
          <a href="/api/admin/contacts/export" download className="px-5 py-2.5 bg-primary text-on-primary rounded-full font-bold text-sm flex items-center gap-2 shadow-sm">
            <span className="material-symbols-outlined text-[20px]">download</span>
            Descargar Excel
          </a>
        )}
      </div>

      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_cuestionarios.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <form className="flex min-w-[240px] flex-1 gap-2" action="/admin/contactos">
              <input name="q" defaultValue={q} placeholder="Buscar por nombre, teléfono o correo" className="w-full rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#133a73]/40" />
              {estado && <input type="hidden" name="estado" value={estado} />}
              <button className="rounded-full bg-[#133a73] px-5 text-sm font-bold text-white">Buscar</button>
            </form>
            <AddContact />
          </div>
          <nav className="flex flex-wrap gap-2 text-sm">
            {[['', 'Todos'], ...Object.entries(STATUS_LABELS)].map(([v, l]) => (
              <Link key={v} href={link({ estado: v, p: 0 })} className={`rounded-full px-4 py-1.5 font-semibold ${estado === v ? 'bg-[#133a73] text-white' : 'border border-black/10 bg-white text-neutral-700'}`}>
                {l}
              </Link>
            ))}
          </nav>

          {error ? (
            <div className="p-4 bg-error-container text-on-error-container rounded-xl">Error: {error.message}</div>
          ) : contacts.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-black/10 bg-white text-neutral-500">
              {q || estado ? 'No hay contactos con esa búsqueda.' : 'Todavía no hay contactos. Aparecerán cuando alguien responda un cuestionario.'}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-black/10 bg-white">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-black/5 text-xs uppercase tracking-wider text-neutral-500">
                    <th className="p-4 font-bold">Contacto</th>
                    <th className="p-4 font-bold">Origen</th>
                    <th className="p-4 font-bold">Estado</th>
                    <th className="p-4 font-bold hidden md:table-cell">Fecha</th>
                    <th className="p-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {contacts.map((c) => (
                    <tr key={c.id} className="hover:bg-neutral-50">
                      <td className="p-4">
                        <Link href={`/admin/contactos/${c.id}`} className="font-bold text-neutral-900 hover:text-[#133a73] hover:underline">
                          {c.name || 'Sin nombre'}
                        </Link>
                        <p className="text-xs text-neutral-500">{[c.phone, c.email].filter(Boolean).join(' · ')}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-neutral-800">{c.origin || '—'}</p>
                        <p className="text-xs text-neutral-500">{[c.source, c.campaign].filter(Boolean).join(' · ')}</p>
                      </td>
                      <td className="p-4"><StatusSelect id={c.id} value={c.status} /></td>
                      <td className="p-4 hidden md:table-cell whitespace-nowrap text-neutral-500">{format(new Date(c.created_at), 'd MMM yyyy', { locale: es })}</td>
                      <td className="p-4 text-right">
                        {c.phone_norm && (
                          <a href={`https://wa.me/${c.phone_norm}`} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap rounded-full bg-[#1f9d55] px-3 py-1.5 text-xs font-bold text-white">
                            WhatsApp
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {total > PAGE && (
            <div className="flex items-center justify-between text-sm">
              {page > 0 ? <Link href={link({ p: page - 1 })} className="font-semibold text-[#133a73]">← Anteriores</Link> : <span />}
              <span className="text-neutral-500">Página {page + 1} de {Math.ceil(total / PAGE)}</span>
              {(page + 1) * PAGE < total ? <Link href={link({ p: page + 1 })} className="font-semibold text-[#133a73]">Siguientes →</Link> : <span />}
            </div>
          )}
        </>
      )}
    </div>
  );
}
