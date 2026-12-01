'use client';

import { useState, useMemo } from 'react';
import ContentCard, { ContentCardItem } from '@/components/ContentCard';
import CourseCard, { CourseCardItem } from '@/components/CourseCard';
import { Icon, type IconName } from '@/components/ui/Icon';

interface CatalogoClientProps {
  initialContents: ContentCardItem[];
  initialCourses?: CourseCardItem[];
  initialType?: string;
}

const VALID_TYPES = ['all', 'course', 'video', 'audio', 'article', 'pdf'];

export default function CatalogoClient({ initialContents, initialCourses = [], initialType }: CatalogoClientProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>(
    initialType && VALID_TYPES.includes(initialType) ? initialType : 'all'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Extract unique categories from content
  const categories = useMemo(() => {
    const set = new Set<string>();
    [...initialCourses, ...initialContents].forEach((c) => {
      if (c.category && c.category.trim() !== '') {
        set.add(c.category.trim());
      }
    });
    return Array.from(set);
  }, [initialContents, initialCourses]);

  // Types list with friendly labels and icons
  const typeOptions: { key: string; label: string; icon: IconName }[] = [
    { key: 'all', label: 'Todo', icon: 'grid' },
    ...(initialCourses.length > 0 ? [{ key: 'course', label: 'Cursos', icon: 'school' as IconName }] : []),
    { key: 'video', label: 'Videos', icon: 'play' },
    { key: 'audio', label: 'Audios', icon: 'headphones' },
    { key: 'pdf', label: 'Guías PDF', icon: 'file' },
    { key: 'article', label: 'Artículos', icon: 'book' },
  ];

  // Filter content
  const filteredContents = useMemo(() => {
    return initialContents.filter((item) => {
      if (selectedType === 'course') return false;

      // Type match
      if (selectedType !== 'all') {
        const itemType = (item.type || '').toLowerCase();
        if (selectedType === 'article') {
          if (itemType !== 'article' && itemType !== 'articulo') return false;
        } else if (itemType !== selectedType) {
          return false;
        }
      }

      // Category match
      if (selectedCategory !== 'all') {
        if ((item.category || '').toLowerCase() !== selectedCategory.toLowerCase()) {
          return false;
        }
      }

      // Search match (ignora mayúsculas y acentos)
      if (searchTerm.trim() !== '') {
        const normalize = (str: string) => 
          str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        
        const query = normalize(searchTerm);
        const matchTitle = normalize(item.title || '').includes(query);
        const matchDesc = normalize(item.description || '').includes(query);
        const matchCat = normalize(item.category || '').includes(query);
        if (!matchTitle && !matchDesc && !matchCat) return false;
      }

      return true;
    });
  }, [initialContents, selectedType, selectedCategory, searchTerm]);

  // Cursos: se muestran en "Todo" y en "Cursos", con los mismos filtros de tema y búsqueda
  const filteredCourses = useMemo(() => {
    if (selectedType !== 'all' && selectedType !== 'course') return [];
    const normalize = (str: string) => str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const query = normalize(searchTerm.trim());
    return initialCourses.filter((course) => {
      if (selectedCategory !== 'all' && (course.category || '').toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (!query) return true;
      return [course.title, course.description, course.category].some((v) => normalize(v || '').includes(query));
    });
  }, [initialCourses, selectedType, selectedCategory, searchTerm]);

  const totalResults = filteredCourses.length + filteredContents.length;

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedType('all');
    setSelectedCategory('all');
  };

  const hasFilters = searchTerm !== '' || selectedType !== 'all' || selectedCategory !== 'all';

  return (
    <div className="space-y-10">
      {/* Barra de búsqueda y filtros: compacta y sutil */}
      <div className="space-y-4 border-b border-ink/10 pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Formatos */}
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:pb-0" role="group" aria-label="Filtrar por formato">
            {typeOptions.map((opt) => {
              const isActive = selectedType === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedType(opt.key)}
                  className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[15px] font-medium transition-colors ${
                    isActive ? 'bg-ink text-white' : 'text-body hover:bg-ink/5 hover:text-ink'
                  }`}
                >
                  <Icon name={opt.icon} className="h-4 w-4" />
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Buscador */}
          <label className="relative block w-full lg:w-72">
            <span className="sr-only">Buscar en el catálogo</span>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-body" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar…"
              className="h-10 w-full rounded-full border border-ink/15 bg-white pl-10 pr-9 text-[15px] text-ink placeholder:text-body/60 focus:border-ink/40 focus:outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Borrar búsqueda"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-body hover:bg-ink/5"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2" aria-live="polite">
          {/* Temas */}
          {categories.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por tema">
              <span className="mr-1 text-sm text-body">Temas:</span>
              {['all', ...categories].map((cat) => {
                const isActive = cat === 'all' ? selectedCategory === 'all' : selectedCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedCategory(cat)}
                    className={`h-8 cursor-pointer rounded-full border px-3 text-sm transition-colors ${
                      isActive ? 'border-ink bg-ink/5 font-semibold text-ink' : 'border-transparent text-body hover:text-ink'
                    }`}
                  >
                    {cat === 'all' ? 'Todos' : cat}
                  </button>
                );
              })}
            </div>
          ) : (
            <span />
          )}

          <span className="flex items-center gap-3 text-sm text-body">
            {totalResults} {totalResults === 1 ? 'resultado' : 'resultados'}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="cursor-pointer font-semibold text-ink underline underline-offset-4"
              >
                Quitar filtros
              </button>
            )}
          </span>
        </div>
      </div>

      {totalResults > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard key={`curso-${course.id}`} course={course} />
          ))}
          {filteredContents.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="mx-auto max-w-lg space-y-5 rounded-[2rem] bg-white p-10 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-paper text-body">
            <Icon name="search" className="h-8 w-8" />
          </span>
          <h3 className="font-display text-2xl text-ink">
            {initialContents.length + initialCourses.length === 0 ? 'Muy pronto habrá contenido aquí' : 'No encontramos resultados'}
          </h3>
          <p className="text-lg text-body">
            {initialContents.length + initialCourses.length === 0
              ? 'Estamos preparando las primeras lecciones. Vuelve pronto.'
              : 'Prueba con otra palabra o quita los filtros.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-12 cursor-pointer items-center rounded-full bg-ink px-6 text-base font-semibold text-white hover:bg-brand"
            >
              Ver todo el catálogo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
