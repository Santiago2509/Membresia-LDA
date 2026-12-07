/**
 * Permisos del panel de administración por sección. Este archivo no importa nada del
 * servidor: lo usan tanto las páginas y APIs como el menú del panel.
 */

export type AdminRole = 'super' | 'admin' | 'editor';

export const ADMIN_SECTIONS = [
  { key: 'dashboard', label: 'Dashboard', group: 'General' },
  { key: 'suscriptores', label: 'Suscriptores', group: 'General' },
  { key: 'pagos', label: 'Pagos ePayco', group: 'General' },
  { key: 'estadisticas', label: 'Estadísticas', group: 'General' },
  { key: 'cursos', label: 'Cursos', group: 'Contenido' },
  { key: 'contenido', label: 'Catálogo y crear contenido', group: 'Contenido' },
  { key: 'blog', label: 'Blog', group: 'Contenido' },
  { key: 'landings', label: 'Landing pages', group: 'Contenido' },
  { key: 'medios', label: 'Medios (imágenes)', group: 'Contenido' },
  { key: 'redirecciones', label: 'Redirecciones', group: 'Contenido' },
  { key: 'contactos', label: 'Contactos', group: 'Contactos' },
  { key: 'cuestionarios', label: 'Cuestionarios', group: 'Contactos' },
  { key: 'configuracion', label: 'Configuración', group: 'Sitio' },
] as const;

export type AdminSection = (typeof ADMIN_SECTIONS)[number]['key'] | 'administradores' | 'historial';

const ALL: AdminSection[] = ADMIN_SECTIONS.map((s) => s.key);
/** Lo que ve un editor de contenido si no se le marcan secciones a mano. */
export const EDITOR_DEFAULT: AdminSection[] = ['cursos', 'contenido', 'blog', 'landings', 'medios'];

export const ROLE_LABEL: Record<AdminRole, string> = {
  super: 'Super administrador',
  admin: 'Administrador',
  editor: 'Editor de contenido',
};

export interface AdminAccess {
  role: AdminRole;
  sections: AdminSection[];
}

/** Secciones que puede usar alguien según su tipo (y las casillas marcadas, si es editor). */
export function sectionsFor(role: AdminRole, custom?: string[] | null): AdminSection[] {
  if (role === 'super') return [...ALL, 'administradores', 'historial'];
  if (role === 'admin') return [...ALL];
  const picked = (custom || []).filter((s): s is AdminSection => (ALL as string[]).includes(s));
  return picked.length ? picked : [...EDITOR_DEFAULT];
}

export function canAccess(access: AdminAccess | null | undefined, section: AdminSection): boolean {
  return !!access && access.sections.includes(section);
}

/** Primera página del panel que puede abrir (para enviarlo ahí si entra donde no debe). */
export function homeFor(access: AdminAccess): string {
  const first = access.sections.find((s) => s !== 'administradores' && s !== 'historial');
  return first ? SECTION_HOME[first] : '/admin/sin-permiso';
}

export const SECTION_HOME: Record<AdminSection, string> = {
  dashboard: '/admin',
  suscriptores: '/admin/suscriptores',
  pagos: '/admin/pagos',
  estadisticas: '/admin/estadisticas',
  cursos: '/admin/cursos',
  contenido: '/admin/contenido',
  blog: '/admin/blog',
  landings: '/admin/landings',
  medios: '/admin/medios',
  redirecciones: '/admin/redirecciones',
  contactos: '/admin/contactos',
  cuestionarios: '/admin/cuestionarios',
  configuracion: '/admin/configuracion',
  administradores: '/admin/administradores',
  historial: '/admin/historial',
};

const CONTENT_SECTIONS: AdminSection[] = ['cursos', 'contenido', 'blog', 'landings', 'cuestionarios', 'medios'];

/**
 * Qué secciones permiten usar cada API del panel. Basta con tener una de ellas.
 * Una API que no esté aquí queda solo para super administradores (por seguridad).
 */
const API_RULES: [RegExp, AdminSection[]][] = [
  [/^\/api\/admin\/blog(\/|$)/, ['blog']],
  [/^\/api\/admin\/contacts(\/|$)/, ['contactos']],
  [/^\/api\/admin\/content(\/|$)/, ['contenido', 'cursos']],
  [/^\/api\/admin\/courses(\/|$)/, ['cursos', 'contenido']],
  [/^\/api\/admin\/drive-pdf(\/|$)/, ['contenido', 'cursos']],
  [/^\/api\/admin\/landings(\/|$)/, ['landings']],
  // Medios: también quien edita contenido, para elegir imágenes desde sus formularios
  [/^\/api\/admin\/media(\/|$)/, CONTENT_SECTIONS],
  [/^\/api\/admin\/quizzes(\/|$)/, ['cuestionarios']],
  [/^\/api\/admin\/recordings(\/|$)/, ['estadisticas']],
  [/^\/api\/admin\/redirects(\/|$)/, ['redirecciones']],
  [/^\/api\/admin\/seo(\/|$)/, CONTENT_SECTIONS],
  [/^\/api\/admin\/upload(\/|$)/, CONTENT_SECTIONS],
  [/^\/api\/admin\/settings(\/|$)/, ['configuracion']],
  [/^\/api\/admin\/toggle-member(\/|$)/, ['suscriptores']],
  [/^\/api\/admin\/admins(\/|$)/, ['administradores']],
];

export function sectionsForApi(pathname: string): AdminSection[] {
  const rule = API_RULES.find(([re]) => re.test(pathname));
  return rule ? rule[1] : ['administradores'];
}
