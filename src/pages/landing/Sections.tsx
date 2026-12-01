import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, MapPin, Phone, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  ABOUT_BANNER,
  ABOUT_PHOTO,
  CASES,
  CONTACTS,
  FAQS,
  LEADER,
  MISSION,
  PARTNERS,
  PROBLEMAS,
  PROCESS_STEPS,
  RESPOSTAS,
  SERVICES,
  STATS,
  TEAM,
  VALUES,
  VISION,
  WHY_BSC,
  type Service,
} from "./data";
import { useCountUp } from "./hooks";

const rd = (ms: number) => ({ "--rd": `${ms}ms` }) as React.CSSProperties;

/* Cabeçalho de secção reutilizável */
function SectionHead({
  eyebrow,
  title,
  accent,
  lead,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  lead?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={`bsc-head ${align === "center" ? "is-center" : ""}`}>
      <p className="t-eyebrow is-accent" data-reveal>
        {eyebrow}
      </p>
      <h2 className="t-heading" data-reveal style={rd(80)}>
        {title} {accent && <span className="t-orange">{accent}</span>}
      </h2>
      {lead && (
        <p className="t-lead bsc-head-lead" data-reveal style={rd(160)}>
          {lead}
        </p>
      )}
    </div>
  );
}

/* =========================================================
   NÚMEROS + PARCEIROS
========================================================= */

function Stat({ value, prefix, suffix, label, i }: (typeof STATS)[number] & { i: number }) {
  const { ref, value: v } = useCountUp(value);
  return (
    <div className="bsc-stat" data-reveal style={rd(i * 90)}>
      <span ref={ref} className="bsc-stat-value t-display">
        {prefix}
        {v}
        {suffix}
      </span>
      <span className="bsc-stat-label">{label}</span>
    </div>
  );
}

export function StatsAndPartners() {
  return (
    <section className="bsc-stats-wrap" aria-label="Números">
      <div className="bsc-container">
        <div className="bsc-stats">
          {STATS.map((s, i) => (
            <Stat key={s.label} {...s} i={i} />
          ))}
        </div>

        <div className="bsc-partners" data-reveal>
          <span className="t-eyebrow">Financiamento via bancos parceiros</span>
          <div className="bsc-marquee" aria-label={PARTNERS.join(", ")}>
            <div className="bsc-marquee-track" aria-hidden="true">
              {[...PARTNERS, ...PARTNERS, ...PARTNERS, ...PARTNERS].map((p, i) => (
                <span key={i}>{p}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   SOBRE NÓS (inspirado no 2.º ecrã da referência)
========================================================= */

export function About() {
  return (
    <section id="about" className="bsc-section">
      <div className="bsc-container">
        <div className="bsc-panel bsc-about-banner" data-reveal>
          <img src={ABOUT_BANNER} alt="" loading="lazy" />
          <div className="bsc-about-banner-shade" />
          <div className="bsc-about-banner-copy">
            <span className="t-display bsc-about-word">BSC</span>
            <span className="t-eyebrow">Business Services &amp; Consulting · {CONTACTS.city}</span>
          </div>
        </div>

        <div className="bsc-about-grid">
          <div className="bsc-about-text">
            <div className="bsc-about-intro">
              <h2 className="t-thin bsc-about-title" data-reveal>
                Sobre
                <br />
                nós<span className="t-orange">.</span>
              </h2>
              <p className="t-lead" data-reveal style={rd(100)}>
                Consultoria orientada à execução: intermediação de crédito bancário, estruturação
                empresarial e legalização de empresas em Moçambique, com acompanhamento próximo.
              </p>
            </div>

            <div className="bsc-about-pillars">
              <div data-reveal style={rd(80)}>
                <p className="t-eyebrow is-accent">Missão</p>
                <p className="t-small">{MISSION}</p>
              </div>
              <div data-reveal style={rd(160)}>
                <p className="t-eyebrow is-accent">Visão</p>
                <p className="t-small">{VISION}</p>
              </div>
            </div>

            <div className="bsc-values" data-reveal style={rd(200)}>
              <p className="t-eyebrow">Valores</p>
              <ul>
                {VALUES.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="bsc-about-card" data-reveal style={rd(120)}>
            <div className="bsc-about-photo">
              <img src={ABOUT_PHOTO} alt="Ambiente de trabalho BSC" loading="lazy" />
            </div>
            <p className="t-eyebrow bsc-about-caption">Sede · Matola-Fomento</p>
            <ul className="bsc-about-contacts">
              <li>
                <Phone size={14} />
                <span>{CONTACTS.phones.join(" · ")}</span>
              </li>
              <li>
                <MapPin size={14} />
                <span>{CONTACTS.address}</span>
              </li>
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   O QUE RESOLVEMOS
========================================================= */

export function Resolve() {
  return (
    <section id="resolve" className="bsc-section">
      <div className="bsc-container">
        <SectionHead
          eyebrow="Diagnóstico"
          title="O que a BSC"
          accent="resolve"
          lead="Não começamos pela solução. Começamos por compreender o problema, organizar a informação e definir o próximo passo."
        />

        <div className="bsc-resolve">
          <div className="bsc-resolve-col" data-reveal>
            <p className="t-eyebrow">Cenário típico do cliente</p>
            <ol>
              {PROBLEMAS.map((p, i) => (
                <li key={p}>
                  <span className="bsc-resolve-n">{String(i + 1).padStart(2, "0")}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="bsc-resolve-col is-answer" data-reveal style={rd(140)}>
            <p className="t-eyebrow is-accent">Resposta da BSC</p>
            <ol>
              {RESPOSTAS.map((p, i) => (
                <li key={p}>
                  <span className="bsc-resolve-n">{String(i + 1).padStart(2, "0")}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   LINHAS DE SERVIÇO — lista com pré-visualização da imagem
========================================================= */

export function ServicesIndex({ onOpen }: { onOpen: (s: Service) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const prev = previewRef.current;
    if (!list || !prev) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = list.getBoundingClientRect();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        prev.style.transform = `translate3d(${e.clientX - r.left}px, ${e.clientY - r.top}px, 0)`;
      });
    };
    list.addEventListener("pointermove", onMove);
    return () => {
      list.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="services" className="bsc-section">
      <div className="bsc-container">
        <SectionHead eyebrow="Competências" title="Linhas de" accent="serviço" />

        <div ref={listRef} className="bsc-services" onMouseLeave={() => setHover(null)}>
          {SERVICES.map((s, i) => (
            <button
              key={s.title}
              className={`bsc-service-row ${hover !== null && hover !== i ? "is-dim" : ""}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onClick={() => onOpen(s)}
              data-reveal
              style={rd(i * 60)}
            >
              <span className="bsc-service-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="bsc-service-title t-display">{s.title}</span>
              <span className="bsc-service-desc">{s.desc}</span>
              <ArrowUpRight className="bsc-service-arrow" size={22} strokeWidth={1.5} />
            </button>
          ))}

          <div ref={previewRef} className={`bsc-service-preview ${hover !== null ? "is-on" : ""}`} aria-hidden="true">
            {SERVICES.map((s, i) => (
              <img key={s.title} src={s.image} alt="" loading="lazy" className={hover === i ? "is-active" : ""} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   PROCESSO
========================================================= */

export function Process() {
  return (
    <section id="process" className="bsc-section">
      <div className="bsc-container">
        <SectionHead eyebrow="Método" title="Modelo de" accent="trabalho" />
        <ol className="bsc-process" data-reveal>
          {PROCESS_STEPS.map((step, i) => (
            <li key={step.title} style={{ "--i": i } as React.CSSProperties}>
              <span className="bsc-process-n t-display">{String(i + 1).padStart(2, "0")}</span>
              <span className="bsc-process-dot" />
              <h3>{step.title}</h3>
              <p className="t-small">{step.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* =========================================================
   CASOS — galeria com cartão central ampliado
   (inspirado no 3.º ecrã da referência)
========================================================= */

type CaseItem = { tag: string; title: string; desc: string; image: string };

/* Casos publicados no painel; sem nenhum, ficam os exemplos do código */
function usePublishedCases() {
  const [items, setItems] = useState<CaseItem[]>(CASES);
  useEffect(() => {
    let alive = true;
    supabase
      .from("cases")
      .select("title, description, tag, image_url")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (!alive || !data || data.length === 0) return;
        setItems(
          data.map((c, k) => ({
            tag: c.tag || "Caso",
            title: c.title,
            desc: c.description,
            image: c.image_url || CASES[k % CASES.length].image,
          }))
        );
      });
    return () => {
      alive = false;
    };
  }, []);
  return items;
}

export function CasesGallery() {
  const CASES = usePublishedCases();
  const [i, setI] = useState(0);
  const n = CASES.length;
  const at = (k: number) => CASES[((k % n) + n) % n];
  const touch = useRef<number | null>(null);

  return (
    <section id="cases" className="bsc-section">
      <div className="bsc-container">
        <SectionHead
          eyebrow="Experiência"
          title="Casos de"
          accent="intervenção"
          lead="Exemplos de contextos em que a estruturação fez diferença."
        />

        <div
          className="bsc-panel bsc-cases"
          data-reveal
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current == null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) setI((v) => v + (dx < 0 ? 1 : -1));
            touch.current = null;
          }}
        >
          <span className="bsc-cases-mark t-display" aria-hidden="true">
            {String((((i % n) + n) % n) + 1).padStart(2, "0")}
          </span>

          <button className="bsc-chevron bsc-chevron--prev bsc-cases-arrow is-left" onClick={() => setI((v) => v - 1)} aria-label="Caso anterior">
            <ChevronLeft size={34} strokeWidth={1} />
          </button>
          <button className="bsc-chevron bsc-chevron--next bsc-cases-arrow is-right" onClick={() => setI((v) => v + 1)} aria-label="Caso seguinte">
            <ChevronRight size={34} strokeWidth={1} />
          </button>

          <div className="bsc-cases-stage">
            {[-1, 0, 1].map((off) => {
              const c = at(i + off);
              return (
                <article
                  key={`${off}-${c.title}`}
                  className={`bsc-case ${off === 0 ? "is-center" : off < 0 ? "is-left" : "is-right"}`}
                  onClick={() => off !== 0 && setI((v) => v + off)}
                >
                  <img src={c.image} alt="" loading="lazy" />
                  <div className="bsc-case-shade" />
                  <div className="bsc-case-body">
                    <span className="bsc-case-tag">{c.tag}</span>
                    <h3 className="t-display">{c.title}</h3>
                    {off === 0 && <p>{c.desc}</p>}
                  </div>
                </article>
              );
            })}
          </div>

          <div className="bsc-cases-tabs" role="tablist">
            {CASES.map((c, k) => (
              <button
                key={k}
                role="tab"
                aria-selected={((i % n) + n) % n === k}
                className={`bsc-pill ${((i % n) + n) % n === k ? "is-active" : ""}`}
                onClick={() => setI(k)}
              >
                <span className="t-orange">+</span> {c.tag}
              </button>
            ))}
          </div>

          <div className="bsc-hero-bar bsc-cases-bar">
            <button className="bsc-hero-step is-prev" onClick={() => setI((v) => v - 1)}>
              <ChevronLeft size={22} strokeWidth={1.2} />
              <span>{at(i - 1).tag}</span>
            </button>
            <div className="bsc-hero-dots">
              {CASES.map((_c, k) => (
                <span key={k} className={`bsc-hero-dot ${((i % n) + n) % n === k ? "is-active is-static" : ""}`} />
              ))}
            </div>
            <button className="bsc-hero-step is-next" onClick={() => setI((v) => v + 1)}>
              <span>{at(i + 1).tag}</span>
              <ChevronRight size={22} strokeWidth={1.2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   PORQUÊ A BSC
========================================================= */

export function WhyBSC() {
  return (
    <section id="why" className="bsc-section">
      <div className="bsc-container">
        <div className="bsc-why">
          <div className="bsc-why-head">
            <SectionHead eyebrow="Diferencial" title="Porquê a" accent="BSC" />
          </div>
          <ul className="bsc-why-list">
            {WHY_BSC.map((w, i) => (
              <li key={w.title} data-reveal style={rd(i * 70)}>
                <span className="bsc-why-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{w.title}</h3>
                  <p className="t-small">{w.desc}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   EQUIPA
========================================================= */

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

export function Team() {
  return (
    <section id="team" className="bsc-section">
      <div className="bsc-container">
        <SectionHead
          eyebrow="Pessoas"
          title="Comité"
          accent="executivo"
          lead="Uma equipa multidisciplinar orientada à execução e ao resultado do cliente."
        />

        <div className="bsc-team">
          <article className="bsc-panel bsc-leader" data-reveal>
            <span className="bsc-leader-mono t-display" aria-hidden="true">
              {initials(LEADER.name)}
            </span>
            <div>
              <p className="t-eyebrow is-accent">{LEADER.role}</p>
              <h3 className="t-display">{LEADER.name}</h3>
              <p className="t-small">{LEADER.desc}</p>
            </div>
          </article>

          {TEAM.map((m, i) => (
            <article key={m.name} className="bsc-card bsc-member" data-reveal style={rd(80 + i * 70)}>
              <span className="bsc-member-mono">{initials(m.name)}</span>
              <h3>{m.name}</h3>
              <p className="bsc-member-role">{m.role}</p>
              <p className="t-small">{m.desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   PERGUNTAS FREQUENTES
========================================================= */

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="bsc-section">
      <div className="bsc-container bsc-faq-wrap">
        <SectionHead eyebrow="Esclarecimentos" title="Perguntas" accent="frequentes" />
        <div className="bsc-faq">
          {FAQS.map((f, i) => (
            <div key={f.q} className={`bsc-faq-item ${open === i ? "is-open" : ""}`} data-reveal style={rd(i * 60)}>
              <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span>{f.q}</span>
                <ChevronDown size={18} />
              </button>
              <div className="bsc-faq-a">
                <div>
                  <p className="t-small">{f.a}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export const SECTIONS_CSS = `
  /* Cabeçalhos */
  .bsc-head { max-width: 760px; margin-bottom: clamp(40px, 5vw, 64px); }
  .bsc-head.is-center { margin-inline: auto; text-align: center; }
  .bsc-head .t-eyebrow { margin-bottom: 16px; }
  .bsc-head-lead { margin-top: 20px; max-width: 560px; }
  .bsc-head.is-center .bsc-head-lead { margin-inline: auto; }

  /* Números */
  .bsc-stats-wrap { padding-block: 8px 0; }
  .bsc-stats {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  @media (min-width: 900px) { .bsc-stats { grid-template-columns: repeat(4, 1fr); } }
  .bsc-stat {
    padding: clamp(24px, 3vw, 36px) clamp(16px, 2vw, 28px);
    display: flex;
    flex-direction: column;
    gap: 10px;
    border-right: 1px solid var(--line);
  }
  .bsc-stat:nth-child(2n) { border-right: 0; }
  @media (min-width: 900px) {
    .bsc-stat:nth-child(2n) { border-right: 1px solid var(--line); }
    .bsc-stat:last-child { border-right: 0; }
  }
  @media (max-width: 899px) { .bsc-stat:nth-child(-n+2) { border-bottom: 1px solid var(--line); } }
  .bsc-stat-value { font-size: clamp(34px, 4vw, 52px); background: var(--fire); -webkit-background-clip: text; background-clip: text; color: transparent; font-variant-numeric: tabular-nums; }
  .bsc-stat-label { font-size: 12px; color: var(--muted); max-width: 190px; line-height: 1.5; }

  .bsc-partners {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-block: 32px 8px;
  }
  @media (min-width: 900px) { .bsc-partners { flex-direction: row; align-items: center; gap: 40px; } .bsc-partners > .t-eyebrow { flex: none; } }
  .bsc-marquee {
    position: relative;
    overflow: hidden;
    flex: 1;
    -webkit-mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent);
    mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent);
  }
  .bsc-marquee-track { display: flex; gap: 56px; width: max-content; animation: bscMarquee 38s linear infinite; }
  .bsc-marquee:hover .bsc-marquee-track { animation-play-state: paused; }
  .bsc-marquee-track span {
    font-family: var(--font-display);
    font-weight: 700;
    font-stretch: 88%;
    font-size: 22px;
    text-transform: uppercase;
    color: var(--subtle);
    white-space: nowrap;
    transition: color 300ms ease;
  }
  .bsc-marquee-track span:hover { color: var(--text); }

  /* Sobre */
  .bsc-about-banner { height: clamp(220px, 28vw, 340px); }
  .bsc-about-banner img {
    position: absolute;
    inset: 0 0 0 auto;
    width: 72%;
    height: 100%;
    object-fit: cover;
    z-index: -1;
    -webkit-mask-image: linear-gradient(to right, transparent, #000 45%);
    mask-image: linear-gradient(to right, transparent, #000 45%);
    filter: saturate(0.8);
  }
  .bsc-about-banner-shade {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(to right, var(--panel) 25%, transparent 75%), linear-gradient(to top, color-mix(in srgb, var(--panel) 70%, transparent), transparent 60%);
  }
  .bsc-about-banner-copy {
    position: absolute;
    left: clamp(24px, 5vw, 64px);
    bottom: clamp(22px, 3vw, 36px);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .bsc-about-word { font-size: clamp(80px, 12vw, 160px); line-height: 0.8; color: var(--text); }

  .bsc-about-grid {
    margin-top: clamp(40px, 5vw, 64px);
    display: grid;
    gap: clamp(40px, 5vw, 72px);
  }
  @media (min-width: 1000px) { .bsc-about-grid { grid-template-columns: 1.4fr 1fr; } }
  .bsc-about-intro { display: grid; gap: 22px; }
  @media (min-width: 700px) { .bsc-about-intro { grid-template-columns: 200px 1fr; align-items: start; } }
  .bsc-about-title { font-size: clamp(32px, 3.5vw, 44px); margin: 0; }
  .bsc-about-pillars {
    margin-top: 40px;
    display: grid;
    gap: 28px;
    padding-top: 32px;
    border-top: 1px solid var(--line);
  }
  @media (min-width: 700px) { .bsc-about-pillars { grid-template-columns: 1fr 1fr; } }
  .bsc-about-pillars .t-eyebrow, .bsc-values .t-eyebrow { margin-bottom: 10px; }
  .bsc-values { margin-top: 32px; }
  .bsc-values ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
  .bsc-values li {
    padding: 7px 14px;
    border-radius: 999px;
    border: 1px solid var(--line);
    font-size: 12px;
    color: var(--muted);
    transition: border-color 300ms ease, color 300ms ease;
  }
  .bsc-values li:hover { border-color: var(--orange); color: var(--text); }

  .bsc-about-photo { border-radius: var(--radius-md); overflow: hidden; aspect-ratio: 4 / 3; background: var(--panel); }
  .bsc-about-photo img { width: 100%; height: 100%; object-fit: cover; transition: transform 1200ms var(--ease); filter: saturate(0.85); }
  .bsc-about-card:hover .bsc-about-photo img { transform: scale(1.04); }
  .bsc-about-caption { margin-top: 18px; }
  .bsc-about-contacts { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 10px; }
  .bsc-about-contacts li { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; color: var(--muted); }
  .bsc-about-contacts svg { margin-top: 4px; color: var(--orange); flex: none; }

  /* Resolve */
  .bsc-resolve { display: grid; gap: 20px; }
  @media (min-width: 900px) { .bsc-resolve { grid-template-columns: 1fr 1fr; } }
  .bsc-resolve-col {
    padding: clamp(28px, 3.5vw, 44px);
    border-radius: var(--radius-lg);
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--panel) 60%, transparent);
  }
  .bsc-resolve-col.is-answer {
    background:
      radial-gradient(90% 80% at 100% 0%, var(--glow-orange), transparent 60%),
      color-mix(in srgb, var(--panel) 85%, transparent);
    border-color: color-mix(in srgb, var(--orange) 28%, var(--line));
  }
  .bsc-resolve-col ol { list-style: none; margin: 22px 0 0; padding: 0; }
  .bsc-resolve-col li {
    display: grid;
    grid-template-columns: 36px 1fr;
    gap: 12px;
    padding: 14px 0;
    border-top: 1px solid var(--line);
    font-size: 14px;
    color: var(--muted);
    transition: color 300ms ease, padding-left 400ms var(--ease);
  }
  .bsc-resolve-col li:hover { color: var(--text); padding-left: 6px; }
  .bsc-resolve-n { font-size: 11px; font-weight: 700; letter-spacing: 0.16em; color: var(--subtle); padding-top: 3px; }
  .is-answer .bsc-resolve-n { color: var(--orange); }

  /* Serviços — lista */
  .bsc-services { position: relative; border-bottom: 1px solid var(--line); }
  .bsc-service-row {
    width: 100%;
    display: grid;
    grid-template-columns: 48px 1fr 28px;
    align-items: center;
    gap: 8px 20px;
    padding: clamp(20px, 2.4vw, 30px) 4px;
    border-top: 1px solid var(--line);
    text-align: left;
    color: var(--text);
    transition: opacity 400ms ease, padding 500ms var(--ease);
  }
  @media (min-width: 900px) { .bsc-service-row { grid-template-columns: 64px 1.1fr 1fr 40px; } }
  .bsc-service-row.is-dim { opacity: 0.38; }
  .bsc-service-row:hover { padding-left: 14px; }
  .bsc-service-n { font-size: 11px; font-weight: 700; letter-spacing: 0.2em; color: var(--orange); }
  .bsc-service-title { font-size: clamp(22px, 2.7vw, 35px); transition: color 300ms ease; }
  .bsc-service-desc { grid-column: 2 / 3; font-size: 13px; color: var(--muted); max-width: 440px; }
  @media (min-width: 900px) { .bsc-service-desc { grid-column: auto; } }
  .bsc-service-arrow { grid-column: 3; grid-row: 1; justify-self: end; color: var(--subtle); transition: transform 400ms var(--ease), color 300ms ease; }
  @media (min-width: 900px) { .bsc-service-arrow { grid-column: 4; } }
  .bsc-service-row:hover .bsc-service-arrow { color: var(--orange); transform: translate(3px, -3px); }

  .bsc-service-preview {
    position: absolute;
    left: 0;
    top: 0;
    width: 240px;
    aspect-ratio: 4 / 3;
    /* Acima e à direita do cursor, para não tapar a linha activa */
    margin: -206px 0 0 28px;
    border-radius: 16px;
    overflow: hidden;
    pointer-events: none;
    opacity: 0;
    scale: 0.85;
    transition: opacity 350ms ease, scale 450ms var(--ease);
    box-shadow: var(--shadow);
    z-index: 5;
    display: none;
  }
  @media (hover: hover) and (min-width: 900px) { .bsc-service-preview { display: block; } }
  .bsc-service-preview.is-on { opacity: 1; scale: 1; }
  .bsc-service-preview img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 400ms ease; }
  .bsc-service-preview img.is-active { opacity: 1; }

  /* Processo */
  .bsc-process {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 36px;
    position: relative;
  }
  @media (min-width: 900px) {
    .bsc-process { grid-template-columns: repeat(5, 1fr); gap: 28px; }
    .bsc-process::before {
      content: "";
      position: absolute;
      left: 0;
      right: 0;
      top: 86px;
      height: 1px;
      background: linear-gradient(to right, var(--red-deep), var(--red) 35%, var(--flame) 65%, var(--line));
      transform: scaleX(0);
      transform-origin: left;
      transition: transform 1600ms var(--ease) 200ms;
    }
    .bsc-process[data-revealed]::before { transform: scaleX(1); }
  }
  .bsc-process li { position: relative; }
  .bsc-process-n { font-size: clamp(52px, 5vw, 72px); color: var(--watermark); display: block; line-height: 1; -webkit-text-stroke: 1px var(--line-strong); }
  .bsc-process-dot {
    display: block;
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: var(--bg);
    border: 2px solid var(--orange);
    margin: 10px 0 18px;
    position: relative;
    z-index: 1;
    transition: background-color 400ms ease;
  }
  .bsc-process li:hover .bsc-process-dot { background: var(--orange); }
  .bsc-process h3 { font-family: var(--font-display); font-weight: 750; font-stretch: 88%; font-size: 17px; text-transform: uppercase; margin: 0 0 8px; }
  .bsc-process li { opacity: 0; transform: translateY(16px); transition: opacity 700ms ease, transform 800ms var(--ease); transition-delay: calc(var(--i) * 120ms + 200ms); }
  .bsc-process[data-revealed] li { opacity: 1; transform: none; }
  .bsc-process[data-reveal] { opacity: 1; transform: none; filter: none; }

  /* Casos — galeria */
  .bsc-cases { padding: clamp(28px, 4vw, 48px) 0 0; }
  .bsc-cases-mark {
    position: absolute;
    left: 50%;
    top: 46%;
    translate: -50% -50%;
    font-size: clamp(220px, 30vw, 420px);
    color: var(--watermark);
    font-stretch: 70%;
    z-index: -1;
    pointer-events: none;
  }
  .bsc-cases-arrow { position: absolute; top: 42%; z-index: 3; display: none; }
  .bsc-cases-arrow.is-left { left: 8px; }
  .bsc-cases-arrow.is-right { right: 8px; }
  @media (min-width: 900px) { .bsc-cases-arrow { display: grid; } }

  .bsc-cases-stage {
    position: relative;
    height: clamp(340px, 38vw, 440px);
    display: flex;
    align-items: center;
    justify-content: center;
    perspective: 1200px;
  }
  .bsc-case {
    position: absolute;
    border-radius: 22px;
    overflow: hidden;
    background: var(--panel);
    box-shadow: var(--shadow);
    transition: all 700ms var(--ease);
    animation: bscFade 600ms ease both;
  }
  .bsc-case img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: saturate(0.85); }
  .bsc-case-shade { position: absolute; inset: 0; background: linear-gradient(to top, rgba(6,13,31,0.94) 15%, rgba(6,13,31,0.3) 65%, rgba(6,13,31,0.1)); }
  .bsc-case.is-center { width: min(560px, 84%); height: 100%; z-index: 2; }
  .bsc-case.is-left, .bsc-case.is-right {
    width: min(300px, 40%);
    height: 62%;
    z-index: 1;
    cursor: pointer;
    filter: brightness(0.55) saturate(0.7);
  }
  .bsc-case.is-left { left: 4%; }
  .bsc-case.is-right { right: 4%; }
  .bsc-case.is-left:hover, .bsc-case.is-right:hover { filter: brightness(0.75); }
  @media (max-width: 700px) { .bsc-case.is-left, .bsc-case.is-right { display: none; } .bsc-case.is-center { width: 88%; } }
  .bsc-case-body { position: absolute; left: 0; right: 0; bottom: 0; padding: clamp(18px, 2.5vw, 30px); color: #fff; }
  .bsc-case-tag {
    display: inline-block;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: var(--orange);
    margin-bottom: 10px;
  }
  .bsc-case h3 { font-size: clamp(20px, 2.1vw, 28px); margin: 0; }
  .bsc-case.is-left h3, .bsc-case.is-right h3 { font-size: 18px; }
  .bsc-case p { margin: 12px 0 0; font-size: 13px; line-height: 1.55; color: rgba(255,255,255,0.75); max-width: 460px; animation: bscFadeUp 600ms var(--ease) 150ms both; }

  .bsc-cases-tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 28px 16px 24px; }
  .bsc-cases-bar { margin-top: 0; }
  .bsc-hero-dot.is-static.is-active { background: var(--orange); }

  /* Porquê */
  .bsc-why { display: grid; gap: 32px; }
  @media (min-width: 1000px) { .bsc-why { grid-template-columns: 0.9fr 1.1fr; gap: 72px; } .bsc-why-head { position: sticky; top: calc(var(--header-h) + 40px); align-self: start; } }
  .bsc-why-list { list-style: none; margin: 0; padding: 0; }
  .bsc-why-list li {
    display: grid;
    grid-template-columns: 52px 1fr;
    gap: 16px;
    padding: 26px 0;
    border-top: 1px solid var(--line);
  }
  .bsc-why-list li:last-child { border-bottom: 1px solid var(--line); }
  .bsc-why-n { font-family: var(--font-display); font-weight: 300; font-size: 28px; color: var(--orange); line-height: 1; }
  .bsc-why-list h3 { margin: 0 0 6px; font-family: var(--font-display); font-weight: 750; font-stretch: 88%; font-size: 18px; text-transform: uppercase; }

  /* Equipa */
  .bsc-team { display: grid; gap: 16px; grid-template-columns: repeat(2, 1fr); }
  @media (min-width: 1000px) { .bsc-team { grid-template-columns: 1.6fr repeat(4, 1fr); } }
  .bsc-leader {
    grid-column: 1 / -1;
    padding: clamp(26px, 3vw, 36px);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 20px;
    min-height: 260px;
  }
  @media (min-width: 1000px) { .bsc-leader { grid-column: auto; grid-row: span 1; } }
  .bsc-leader-mono { position: absolute; right: 18px; top: 4px; font-size: 140px; color: var(--watermark); line-height: 1; }
  .bsc-leader h3 { font-size: clamp(22px, 2.1vw, 28px); margin: 8px 0 10px; }
  .bsc-member { padding: 24px; display: flex; flex-direction: column; gap: 6px; }
  .bsc-member:hover { transform: translateY(-4px); }
  .bsc-member-mono {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    font-family: var(--font-display);
    font-weight: 800;
    font-size: 15px;
    color: var(--orange);
    border: 1px solid var(--line);
    margin-bottom: 14px;
  }
  .bsc-member h3 { margin: 0; font-family: var(--font-display); font-weight: 700; font-stretch: 92%; font-size: 17px; line-height: 1.2; }
  .bsc-member-role { margin: 0 0 6px; font-size: 10px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: var(--orange); }

  /* FAQ */
  @media (min-width: 1000px) { .bsc-faq-wrap { display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 72px; } }
  .bsc-faq-item { border-top: 1px solid var(--line); }
  .bsc-faq-item:last-child { border-bottom: 1px solid var(--line); }
  .bsc-faq-item button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    padding: 24px 0;
    text-align: left;
    font-family: var(--font-display);
    font-weight: 650;
    font-stretch: 95%;
    font-size: 17px;
    color: var(--text);
  }
  .bsc-faq-item button svg { flex: none; color: var(--orange); transition: transform 450ms var(--ease); }
  .bsc-faq-item.is-open button svg { transform: rotate(180deg); }
  .bsc-faq-a { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 500ms var(--ease); }
  .bsc-faq-a > div { overflow: hidden; }
  .bsc-faq-a p { margin: 0; padding-bottom: 24px; max-width: 560px; }
  .bsc-faq-item.is-open .bsc-faq-a { grid-template-rows: 1fr; }
`;

/* =========================================================
   ARTIGOS — só aparece quando há artigos publicados no painel
========================================================= */

type Article = { id: string; title: string; excerpt: string | null; content: string; created_at: string };

export function Articles() {
  const [items, setItems] = useState<Article[]>([]);
  const [open, setOpen] = useState<Article | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from("studies")
      .select("id, title, excerpt, content, created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => alive && data && setItems(data as Article[]));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <section id="artigos" className="bsc-section">
      <div className="bsc-container">
        <div className="bsc-head">
          <p className="t-eyebrow is-accent">Conhecimento</p>
          <h2 className="t-heading">
            Guias e <span className="t-orange">estudos</span>
          </h2>
        </div>
        <div className="bsc-articles">
          {items.map((a, k) => (
            <button key={a.id} className="bsc-card bsc-article" onClick={() => setOpen(a)}>
              <span className="bsc-article-n t-display">{String(k + 1).padStart(2, "0")}</span>
              <h3>{a.title}</h3>
              <p>{a.excerpt || a.content.slice(0, 160) + (a.content.length > 160 ? "…" : "")}</p>
              <span className="bsc-link">
                <span className="plus">+</span> Ler
              </span>
            </button>
          ))}
        </div>
      </div>

      {open && (
        <div className="bsc-article-modal" onMouseDown={(e) => e.target === e.currentTarget && setOpen(null)}>
          <article className="bsc-article-sheet" role="dialog" aria-modal="true" aria-label={open.title}>
            <button className="bsc-article-close" onClick={() => setOpen(null)} aria-label="Fechar">
              <X size={20} />
            </button>
            <p className="t-eyebrow is-accent">
              {new Date(open.created_at).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" })}
            </p>
            <h2 className="t-heading">{open.title}</h2>
            {open.content.split(/\n\s*\n/).map((para, k) => (
              <p key={k}>{para}</p>
            ))}
          </article>
        </div>
      )}
    </section>
  );
}
