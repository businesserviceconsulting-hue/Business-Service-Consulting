import { useCallback, useState } from "react";
import "./landing/landing.css";
import { useHeaderIntro } from "../components/BSCLogo";
import { CHROME_CSS, Header, MenuOverlay, Rail } from "./landing/Chrome";
import { HERO_CSS, Hero } from "./landing/Hero";
import {
  About,
  CasesGallery,
  Articles,
  Faq,
  Process,
  Resolve,
  SECTIONS_CSS,
  ServicesIndex,
  StatsAndPartners,
  Team,
  WhyBSC,
} from "./landing/Sections";
import { CONTACT_CSS, Contact, Footer, ServiceModal, WhatsAppFab } from "./landing/Contact";
import { NAV_SECTIONS, type Service } from "./landing/data";
import { SIM_CSS, Simulator, type SimRequest } from "./landing/Simulator";
import { scrollToId, useActiveSection, useRevealOnScroll, useScrolled, useTheme } from "./landing/hooks";

/* =========================================================
   LANDING PAGE BSC — v2
   Visual moderno e sério: base petróleo escuro, laranja e azul da
   marca, títulos pesados e condensados, painéis com overlays
   suaves e animações discretas.
========================================================= */

const NAV_IDS = NAV_SECTIONS.map((s) => s.id);

export default function LandingPageBSC() {
  const { theme, toggle } = useTheme();
  const intro = useHeaderIntro();
  const scrolled = useScrolled();
  const active = useActiveSection(NAV_IDS);
  useRevealOnScroll();

  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<Service | null>(null);
  const [requested, setRequested] = useState<SimRequest | { service: string; message?: string } | null>(null);

  const request = useCallback((s: Service) => {
    setModal(null);
    setRequested({ service: s.title });
    scrollToId("contact");
  }, []);
  const requestFromSim = useCallback((r: SimRequest) => {
    setRequested(r);
    scrollToId("contact");
  }, []);
  const clearRequested = useCallback(() => setRequested(null), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeModal = useCallback(() => setModal(null), []);

  return (
    <div className="bsc">
      <style>{CHROME_CSS + HERO_CSS + SECTIONS_CSS + SIM_CSS + CONTACT_CSS}</style>

      <Rail onMenu={() => setMenuOpen(true)} theme={theme} onToggleTheme={toggle} visible={intro} />
      <Header
        active={active}
        scrolled={scrolled}
        intro={intro}
        onMenu={() => setMenuOpen(true)}
        theme={theme}
        onToggleTheme={toggle}
      />
      <MenuOverlay open={menuOpen} onClose={closeMenu} />

      <div className="bsc-shell">
        <main>
          <Hero ready={intro} onDetails={setModal} onRequest={request} />
          <StatsAndPartners />
          <About />
          <Resolve />
          <ServicesIndex onOpen={setModal} />
          <Simulator onRequest={requestFromSim} />
          <Process />
          <CasesGallery />
          <Articles />
          <WhyBSC />
          <Team />
          <Faq />
          <Contact request={requested} onServiceUsed={clearRequested} />
        </main>
        <Footer />
      </div>

      <WhatsAppFab visible={intro && scrolled} />
      <ServiceModal service={modal} onClose={closeModal} onRequest={request} />
    </div>
  );
}
