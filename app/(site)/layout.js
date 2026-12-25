import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import LocalBusinessJsonLd from "@/components/LocalBusinessJsonLd";

/** ISR for all public marketing pages in this route group. */
// Daily rebuild of every public page (lib/cms/isr.js). Next.js needs a plain number here, not an import.
export const revalidate = 86400;

export default function SiteLayout({ children }) {
  return (
    <>
      <LocalBusinessJsonLd />
      <a href="#main" className="skip-link">Sari la conținut</a>
      <Navbar />
      <main id="main">{children}</main>
      <Footer />
      <Reveal />
    </>
  );
}
