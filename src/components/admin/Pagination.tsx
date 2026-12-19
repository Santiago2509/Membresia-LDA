import Link from 'next/link';

/** Lee el número de página de la URL (?pagina=2). Siempre devuelve 1 o más. */
export function readPage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Corta una lista ya cargada en la página pedida. */
export function pageSlice<T>(items: T[], page: number, size: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(page, totalPages);
  return { items: items.slice((current - 1) * size, current * size), page: current, totalPages, total: items.length };
}

/** Números visibles: 1 … 4 5 6 … 12 */
function pageNumbers(page: number, totalPages: number): (number | '…')[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const set = new Set([1, totalPages, page - 1, page, page + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  list.forEach((n, i) => {
    if (i > 0 && n - (list[i - 1] as number) > 1) out.push('…');
    out.push(n);
  });
  return out;
}

/**
 * Paginación del panel. Conserva los filtros de la URL y cambia solo la página.
 * `params` son los filtros actuales; `param` es el nombre del parámetro de página.
 */
export function Pagination({
  basePath,
  page,
  totalPages,
  total,
  pageSize,
  params = {},
  param = 'pagina',
  firstPage = 1,
  label = 'resultados',
}: {
  basePath: string;
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  params?: Record<string, string | undefined>;
  param?: string;
  /** Algunas páginas cuentan desde 0 en la URL. */
  firstPage?: 0 | 1;
  label?: string;
}) {
  if (total === 0) return null;
  const href = (n: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    const urlValue = n - 1 + firstPage;
    if (urlValue !== firstPage) sp.set(param, String(urlValue));
    else sp.delete(param);
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const arrow = 'flex h-9 w-9 items-center justify-center rounded-xl border border-outline-variant bg-white text-on-surface-variant transition-colors hover:border-secondary hover:text-secondary';
  const off = 'flex h-9 w-9 items-center justify-center rounded-xl border border-outline-variant/60 bg-white/60 text-on-surface-variant/35';

  return (
    <nav aria-label="Paginación" className="flex flex-col items-center justify-between gap-3 px-1 py-2 sm:flex-row">
      <p className="text-[13px] text-on-surface-variant">
        Mostrando <strong className="text-on-surface">{from}–{to}</strong> de <strong className="text-on-surface">{total}</strong> {label}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1.5">
          {page > 1 ? (
            <Link href={href(page - 1)} className={arrow} aria-label="Página anterior">
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </Link>
          ) : (
            <span className={off} aria-hidden><span className="material-symbols-outlined text-[18px]">chevron_left</span></span>
          )}
          {pageNumbers(page, totalPages).map((n, i) =>
            n === '…' ? (
              <span key={`e${i}`} className="w-6 text-center text-on-surface-variant/60">…</span>
            ) : n === page ? (
              <span key={n} aria-current="page" className="flex h-9 min-w-9 items-center justify-center rounded-xl bg-primary-container px-2 text-[13px] font-bold text-white shadow-[0_6px_14px_rgba(19,58,115,0.25)]">
                {n}
              </span>
            ) : (
              <Link key={n} href={href(n)} className="flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-[13px] font-semibold text-on-surface-variant transition-colors hover:bg-white hover:text-secondary">
                {n}
              </Link>
            ),
          )}
          {page < totalPages ? (
            <Link href={href(page + 1)} className={arrow} aria-label="Página siguiente">
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </Link>
          ) : (
            <span className={off} aria-hidden><span className="material-symbols-outlined text-[18px]">chevron_right</span></span>
          )}
        </div>
      )}
    </nav>
  );
}
