import { useEffect } from "react";
import { ArrowRight, Mail, Menu, MessageCircle, Moon, Phone, Sun, X } from "lucide-react";
import { BSCLogoMark, TypedText } from "../../components/BSCLogo";
import { CONTACTS, NAV_SECTIONS, whatsappLink } from "./data";
import { scrollToId, type Theme } from "./hooks";

/* =========================================================
   BARRA LATERAL (desktop) — menu, contactos rápidos, tema
========================================================= */

export function Rail({
  onMenu,
  theme,
  onToggleTheme,
  visible,
}: {
  onMenu: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  visible: boolean;
}) {
  return (
    <aside className={`bsc-rail ${visible ? "is-in" : ""}`} aria-label="Atalhos">
      <button className="bsc-rail-menu" onClick={onMenu} aria-label="Abrir menu">
        <span />
        <span />
        <span />
      </button>

      <div className="bsc-rail-icons">
        <a href={whatsappLink()} target="_blank" rel="noreferrer" className="bsc-icon-btn" aria-label="WhatsApp">
          <MessageCircle size={17} strokeWidth={1.8} />
        </a>
        <a href={`tel:${CONTACTS.phones[0].replace(/\s/g, "")}`} className="bsc-icon-btn" aria-label="Telefonar">
          <Phone size={17} strokeWidth={1.8} />
        </a>
        <a href={`mailto:${CONTACTS.email}`} className="bsc-icon-btn" aria-label="Enviar email">
          <Mail size={17} strokeWidth={1.8} />
        </a>
      </div>

      <div className="bsc-rail-bottom">
        <span className="bsc-rail-vertical">{CONTACTS.city}</span>
        <button
          onClick={onToggleTheme}
          className="bsc-icon-btn"
          aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo escuro"}
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </aside>
  );
}

/* =========================================================
   CABEÇALHO
========================================================= */

export function Header({
  active,
  scrolled,
  intro,
  onMenu,
  theme,
  onToggleTheme,
}: {
  active: string;
  scrolled: boolean;
  intro: boolean;
  onMenu: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}) {
  return (
    <header className={`bsc-header ${intro ? "is-in" : ""} ${scrolled ? "is-scrolled" : ""}`}>
      <div className="bsc-header-inner">
        <button className="bsc-brand group" onClick={() => scrollToId("top")} aria-label="Início">
          <span className="bsc-brand-mark">
            <BSCLogoMark intro play={intro} scrollLinked title="BSC — Business Services & Consulting" className="w-full h-full" />
          </span>
          <span className="bsc-brand-word">
            <TypedText text="BSC" play={intro} delay={650} step={70} className="bsc-brand-name" />
            <TypedText text="Business Services" play={intro} delay={820} step={22} className="bsc-brand-sub" />
          </span>
        </button>

        <nav className="bsc-nav" aria-label="Principal">
          {NAV_SECTIONS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => scrollToId(s.id)}
              className={`bsc-nav-link ${active === s.id ? "is-active" : ""}`}
              style={{ "--d": `${900 + i * 70}ms` } as React.CSSProperties}
            >
              {s.label}
            </button>
          ))}
          <button
            onClick={() => scrollToId("contact")}
            className="bsc-btn bsc-btn--outline bsc-btn--sm bsc-nav-cta"
            style={{ "--d": "1300ms" } as React.CSSProperties}
          >
            Fale connosco
          </button>
        </nav>

        <div className="bsc-header-mobile">
          <button
            onClick={onToggleTheme}
            className="bsc-icon-btn"
            aria-label={theme === "dark" ? "Activar modo claro" : "Activar modo escuro"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="bsc-icon-btn" onClick={onMenu} aria-label="Abrir menu">
            <Menu size={22} />
          </button>
        </div>
      </div>
    </header>
  );
}

/* =========================================================
   MENU EM ECRÃ INTEIRO
========================================================= */

export function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const go = (id: string) => {
    onClose();
    window.setTimeout(() => scrollToId(id), 350);
  };

  const items = [{ id: "top", label: "Início" }, ...NAV_SECTIONS, { id: "contact", label: "Contacto" }];

  return (
    <div className={`bsc-menu ${open ? "is-open" : ""}`} aria-hidden={!open} role="dialog" aria-label="Menu">
      <div className="bsc-menu-bg" onClick={onClose} />
      <div className="bsc-menu-panel">
        <div className="bsc-menu-top">
          <span className="t-eyebrow">Menu</span>
          <button className="bsc-icon-btn" onClick={onClose} aria-label="Fechar menu" tabIndex={open ? 0 : -1}>
            <X size={22} />
          </button>
        </div>

        <ol className="bsc-menu-list">
          {items.map((item, i) => (
            <li key={item.id} style={{ "--i": i } as React.CSSProperties}>
              <button onClick={() => go(item.id)} tabIndex={open ? 0 : -1}>
                <span className="bsc-menu-n">{String(i + 1).padStart(2, "0")}</span>
                <span className="bsc-menu-label t-display">{item.label}</span>
                <ArrowRight size={20} className="bsc-menu-arrow" />
              </button>
            </li>
          ))}
        </ol>

        <div className="bsc-menu-foot">
          <div>
            <p className="t-eyebrow">Telefone</p>
            {CONTACTS.phones.map((p) => (
              <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="bsc-menu-contact" tabIndex={open ? 0 : -1}>
                {p}
              </a>
            ))}
          </div>
          <div>
            <p className="t-eyebrow">Email</p>
            <a href={`mailto:${CONTACTS.email}`} className="bsc-menu-contact" tabIndex={open ? 0 : -1}>
              {CONTACTS.email}
            </a>
          </div>
          <div>
            <p className="t-eyebrow">Morada</p>
            <p className="bsc-menu-contact">{CONTACTS.address}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export const CHROME_CSS = `
  /* ---------- Rail ---------- */
  .bsc-rail {
    position: fixed;
    inset: 0 auto 0 0;
    width: var(--rail);
    z-index: 60;
    display: none;
    flex-direction: column;
    align-items: center;
    border-right: 1px solid var(--line);
    background: color-mix(in srgb, var(--bg) 82%, transparent);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    opacity: 0;
    transform: translateX(-100%);
    transition: transform 800ms var(--ease), opacity 600ms ease, background-color 400ms ease;
  }
  .bsc-rail.is-in { opacity: 1; transform: none; }
  @media (min-width: 1024px) { .bsc-rail { display: flex; } }

  .bsc-rail-menu {
    height: var(--header-h);
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-bottom: 1px solid var(--line);
  }
  .bsc-rail-menu span {
    display: block;
    width: 20px;
    height: 2px;
    border-radius: 2px;
    background: var(--text);
    transition: width 400ms var(--ease), background-color 300ms ease;
  }
  .bsc-rail-menu span:nth-child(2) { width: 14px; margin-right: 6px; }
  .bsc-rail-menu:hover span { background: var(--orange); }
  .bsc-rail-menu:hover span:nth-child(2) { width: 20px; margin-right: 0; }

  .bsc-rail-icons {
    margin-top: 48px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bsc-rail-bottom {
    margin-top: auto;
    padding-bottom: 22px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 22px;
  }
  .bsc-rail-vertical {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    color: var(--subtle);
  }

  /* ---------- Header ---------- */
  .bsc-header {
    position: fixed;
    top: 0;
    left: var(--rail);
    right: 0;
    z-index: 55;
    height: var(--header-h);
    transform: translateY(-100%);
    opacity: 0;
    transition:
      transform 800ms var(--ease),
      opacity 600ms ease,
      background-color 450ms ease,
      border-color 450ms ease,
      backdrop-filter 450ms ease;
    border-bottom: 1px solid transparent;
  }
  .bsc-header.is-in { transform: none; opacity: 1; }
  .bsc-header.is-scrolled {
    background: color-mix(in srgb, var(--bg) 78%, transparent);
    backdrop-filter: blur(18px) saturate(1.2);
    -webkit-backdrop-filter: blur(18px) saturate(1.2);
    border-bottom-color: var(--line);
  }
  .bsc-header-inner {
    height: 100%;
    max-width: calc(var(--container) + var(--gutter) * 2);
    margin-inline: auto;
    padding-inline: var(--gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
  .bsc-brand { display: flex; align-items: center; gap: 12px; color: var(--text); }
  .bsc-brand-mark { width: 42px; height: 42px; display: block; transition: transform 500ms var(--ease); }
  .bsc-brand:hover .bsc-brand-mark { transform: scale(1.05); }
  .bsc-brand-word { display: none; flex-direction: column; align-items: flex-start; line-height: 1; }
  @media (min-width: 640px) { .bsc-brand-word { display: flex; } }
  .bsc-brand-name {
    font-family: var(--font-display);
    font-weight: 800;
    font-stretch: 85%;
    font-size: 22px;
    letter-spacing: 0.01em;
  }
  .bsc-brand-sub {
    margin-top: 4px;
    font-size: 8.5px;
    font-weight: 700;
    letter-spacing: 0.24em;
    text-transform: uppercase;
    color: var(--subtle);
  }

  .bsc-nav { display: none; align-items: center; gap: 34px; }
  @media (min-width: 900px) { .bsc-nav { display: flex; } }
  .bsc-nav-link {
    position: relative;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--muted);
    transition: color 300ms ease;
    padding-block: 8px;
  }
  .bsc-nav-link:hover { color: var(--text); }
  .bsc-nav-link.is-active { color: var(--text); font-weight: 800; }
  .bsc-nav-link::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: var(--orange);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 450ms var(--ease);
  }
  .bsc-nav-link.is-active::after { transform: scaleX(1); }

  .bsc-header .bsc-nav-link,
  .bsc-header .bsc-nav-cta { opacity: 0; }
  .bsc-header.is-in .bsc-nav-link,
  .bsc-header.is-in .bsc-nav-cta {
    animation: bscFadeUp 600ms var(--ease) both;
    animation-delay: var(--d, 0ms);
  }

  .bsc-header-mobile { display: flex; align-items: center; gap: 4px; color: var(--text); }
  @media (min-width: 900px) { .bsc-header-mobile { display: none; } }

  /* ---------- Menu overlay ---------- */
  .bsc-menu { position: fixed; inset: 0; z-index: 90; pointer-events: none; }
  .bsc-menu.is-open { pointer-events: auto; }
  .bsc-menu-bg {
    position: absolute;
    inset: 0;
    background: rgba(3, 8, 10, 0.55);
    backdrop-filter: blur(6px);
    opacity: 0;
    transition: opacity 500ms ease;
  }
  .bsc-menu.is-open .bsc-menu-bg { opacity: 1; }
  .bsc-menu-panel {
    position: absolute;
    inset: 0 auto 0 0;
    width: min(620px, 100%);
    background:
      radial-gradient(110% 70% at 0% 0%, var(--glow-blue), transparent 60%),
      linear-gradient(160deg, var(--panel-2), var(--bg));
    border-right: 1px solid var(--line);
    padding: 0 clamp(24px, 5vw, 56px) 40px;
    display: flex;
    flex-direction: column;
    transform: translateX(-102%);
    transition: transform 700ms var(--ease);
    overflow-y: auto;
  }
  .bsc-menu.is-open .bsc-menu-panel { transform: none; }
  .bsc-menu-top {
    height: var(--header-h);
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--text);
  }
  .bsc-menu-list { list-style: none; margin: 28px 0 0; padding: 0; }
  .bsc-menu-list li {
    border-top: 1px solid var(--line);
    opacity: 0;
    transform: translateX(-24px);
    transition: opacity 500ms ease, transform 700ms var(--ease);
    transition-delay: calc(var(--i) * 55ms + 120ms);
  }
  .bsc-menu.is-open .bsc-menu-list li { opacity: 1; transform: none; }
  .bsc-menu-list button {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 22px;
    padding: 16px 0;
    color: var(--text);
    text-align: left;
  }
  .bsc-menu-n { font-size: 11px; font-weight: 700; letter-spacing: 0.2em; color: var(--subtle); width: 26px; }
  .bsc-menu-label { font-size: clamp(28px, 4.8vw, 44px); transition: color 300ms ease, transform 500ms var(--ease); }
  .bsc-menu-arrow { margin-left: auto; color: var(--orange); opacity: 0; transform: translateX(-10px); transition: all 400ms var(--ease); }
  .bsc-menu-list button:hover .bsc-menu-label { color: var(--orange); transform: translateX(6px); }
  .bsc-menu-list button:hover .bsc-menu-arrow { opacity: 1; transform: none; }
  .bsc-menu-foot {
    margin-top: auto;
    padding-top: 40px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 24px;
  }
  .bsc-menu-contact { display: block; margin-top: 8px; font-size: 13px; color: var(--muted); word-break: break-word; }
  a.bsc-menu-contact:hover { color: var(--orange); }
`;
