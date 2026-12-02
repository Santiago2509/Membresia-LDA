import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { WhatsAppButton } from '@/components/WhatsAppButton';
import { HideOnAdmin } from '@/components/HideOnAdmin';

/** Menú, pie de página y botón de WhatsApp del sitio (todo menos las landings). */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="w-full flex-grow flex flex-col">{children}</main>
      <HideOnAdmin>
        <Footer />
      </HideOnAdmin>
      <WhatsAppButton />
    </>
  );
}
