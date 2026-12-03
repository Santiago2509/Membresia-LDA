import type { Metadata } from 'next';
import { CLINIC } from '@/lib/clinic';
import { CookieSettingsLink } from '@/components/CookieSettingsLink';

export const metadata: Metadata = {
  title: 'Política de privacidad y tratamiento de datos',
  description: `Cómo ${CLINIC.name} recoge, usa y protege tus datos personales, tus derechos según la Ley 1581 de 2012 y el uso de cookies.`,
  alternates: { canonical: '/politica-de-privacidad' },
};

const UPDATED = '2 de diciembre de 2026';

export default function PoliticaPrivacidadPage() {
  const responsible = CLINIC.legalId ? `${CLINIC.legalName}, NIT ${CLINIC.legalId}` : CLINIC.legalName;
  return (
    <article className="mx-auto w-full max-w-[760px] px-4 pb-24 pt-28 sm:px-6 sm:pt-32">
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand">Legal</p>
      <h1 className="mt-3 font-display text-[2.2rem] leading-[1.12] text-ink sm:text-[2.8rem]">
        Política de privacidad y tratamiento de datos personales
      </h1>
      <p className="mt-4 text-body">Última actualización: {UPDATED}</p>

      <div className="lda-article mt-10">
        <p>
          En {CLINIC.name} cuidamos la información que nos confías. Esta política explica qué datos recogemos, para qué los usamos,
          con quién los compartimos y cómo puedes ejercer tus derechos, de acuerdo con la Ley 1581 de 2012, el Decreto 1377 de 2013
          (incorporado en el Decreto 1074 de 2015) y demás normas de protección de datos de Colombia.
        </p>

        <h2>1. Responsable del tratamiento</h2>
        <ul>
          <li><strong>Responsable:</strong> {responsible} ({CLINIC.tagline}).</li>
          <li><strong>Correo:</strong> <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a></li>
          <li><strong>WhatsApp:</strong> {CLINIC.phoneDisplay}</li>
          <li><strong>Sitio web:</strong> nelsonarturopsicologo.com</li>
        </ul>

        <h2>2. Datos que recogemos</h2>
        <ul>
          <li><strong>Datos de contacto:</strong> nombre, correo electrónico, teléfono o WhatsApp y país, cuando te registras, te suscribes, llenas un formulario o cuestionario, o nos escribes.</li>
          <li><strong>Datos de la membresía:</strong> tu cuenta, plan, estado de la suscripción y avance en los cursos.</li>
          <li><strong>Datos de pago:</strong> los pagos los procesa ePayco. Nosotros no vemos ni guardamos los números de tu tarjeta; solo recibimos la confirmación del pago (referencia, valor, fecha y estado).</li>
          <li><strong>Respuestas a cuestionarios:</strong> pueden incluir información sobre tu bienestar emocional (ver punto 4).</li>
          <li><strong>Datos de navegación:</strong> páginas visitadas, tipo de dispositivo, de qué sitio o anuncio llegaste y clics en botones, mediante cookies y tecnologías similares (ver punto 9).</li>
        </ul>

        <h2>3. Para qué usamos tus datos</h2>
        <ul>
          <li>Darte acceso a la membresía, a los cursos y al soporte.</li>
          <li>Procesar y confirmar tus pagos y renovaciones.</li>
          <li>Responder tus mensajes y agendar valoraciones o citas cuando lo solicites.</li>
          <li>Enviarte información sobre tu cuenta y, si lo autorizas, contenidos, novedades y ofertas del centro. Puedes dejar de recibirlos cuando quieras.</li>
          <li>Medir el uso de la página y el resultado de nuestras campañas para mejorarlas, solo si lo aceptas en el aviso de cookies.</li>
          <li>Cumplir obligaciones legales, contables y tributarias.</li>
        </ul>

        <h2>4. Datos sensibles</h2>
        <p>
          La información relacionada con tu salud emocional es un dato sensible. Responder preguntas sobre ella es siempre
          <strong> opcional</strong>: no estás obligado a hacerlo y no condiciona ningún servicio. Si decides compartirla, la usamos
          únicamente para orientarte y ofrecerte el acompañamiento adecuado, con acceso restringido al equipo que lo necesita.
          Los contenidos de la página y de la membresía son educativos y no reemplazan la atención psicológica individual.
        </p>

        <h2>5. Tus derechos</h2>
        <p>Como titular de tus datos puedes, de forma gratuita:</p>
        <ul>
          <li>Conocer, actualizar y rectificar tus datos.</li>
          <li>Pedir prueba de la autorización que nos diste.</li>
          <li>Saber qué uso le hemos dado a tus datos.</li>
          <li>Revocar la autorización y pedir que borremos tus datos, cuando no exista un deber legal o contractual de conservarlos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio (SIC), después de haber hecho tu consulta o reclamo con nosotros.</li>
        </ul>

        <h2>6. Cómo ejercer tus derechos</h2>
        <p>
          Escríbenos a <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a> indicando tu nombre, el correo o teléfono con el que te
          registraste y lo que solicitas.
        </p>
        <ul>
          <li><strong>Consultas:</strong> respondemos en máximo 10 días hábiles (prorrogables 5 días hábiles más, avisándote el motivo).</li>
          <li><strong>Reclamos</strong> (corrección, actualización o supresión): respondemos en máximo 15 días hábiles (prorrogables 8 días hábiles más, avisándote el motivo).</li>
        </ul>

        <h2>7. Con quién compartimos tus datos</h2>
        <p>No vendemos tus datos. Solo los compartimos con proveedores que nos ayudan a prestar el servicio, que actúan por nuestra cuenta y con obligaciones de confidencialidad:</p>
        <ul>
          <li><strong>Supabase</strong> (base de datos y cuentas de usuario) y <strong>Vercel</strong> (alojamiento de la página).</li>
          <li><strong>ePayco</strong> (procesamiento de pagos).</li>
          <li><strong>Meta</strong> y <strong>Google</strong> (medición de anuncios), solo si lo aceptas en el aviso de cookies.</li>
        </ul>
        <p>
          Algunos de estos proveedores guardan la información en servidores fuera de Colombia (por ejemplo, en Estados Unidos). Al
          aceptar esta política autorizas esa transferencia, que se hace con medidas de seguridad adecuadas.
        </p>

        <h2>8. Seguridad y conservación</h2>
        <p>
          Protegemos tus datos con conexiones cifradas, control de acceso y permisos restringidos. Los conservamos mientras tengas
          una relación con nosotros y durante el tiempo que exijan las normas contables y tributarias; después los eliminamos o
          anonimizamos.
        </p>

        <h2>9. Cookies</h2>
        <p>Las cookies son pequeños archivos que la página guarda en tu navegador. Usamos tres tipos:</p>
        <ul>
          <li><strong>Necesarias:</strong> mantener tu sesión iniciada, la seguridad y tus preferencias (por ejemplo, el tamaño de letra o tu decisión sobre cookies). Siempre están activas.</li>
          <li><strong>Estadísticas:</strong> saber cuántas personas visitan cada página y cómo la usan, para mejorarla. Incluye mapas de calor (dónde se hace clic y hasta dónde se baja, de forma anónima) y grabaciones de la navegación (movimientos, clics y desplazamiento en la página) que solo ve el equipo de la clínica. Funcionan también dentro del aula virtual para mejorar los cursos. En las grabaciones se oculta todo lo que escribes en los campos y tu nombre, no se graba tu perfil, los pagos ni el inicio de sesión, y se borran automáticamente a los 30 días.</li>
          <li><strong>Publicidad:</strong> el píxel de Meta y las etiquetas de Google, para medir qué anuncios funcionan, por ejemplo cuántas personas nos escriben por WhatsApp después de ver uno.</li>
        </ul>
        <p>
          Las de estadísticas y publicidad solo se activan si las aceptas. La publicidad nunca se carga dentro del aula virtual ni en los pagos. Puedes
          cambiar tu decisión cuando quieras: <CookieSettingsLink className="font-semibold text-brand underline underline-offset-4" />.
        </p>

        <h2>10. Menores de edad</h2>
        <p>
          Nuestros servicios en línea están dirigidos a mayores de edad. Los datos de menores solo se tratan con autorización de su
          representante legal y respetando su interés superior.
        </p>

        <h2>11. Cambios a esta política</h2>
        <p>
          Si cambiamos esta política de forma importante, lo publicaremos en esta página con la nueva fecha de actualización. Esta
          política rige desde su publicación.
        </p>
      </div>
    </article>
  );
}
