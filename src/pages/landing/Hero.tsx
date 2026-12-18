import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { SERVICES, type Service } from "./data";
import { scrollToId } from "./hooks";

const AUTOPLAY_MS = 7000;

/* =========================================================
   HERO — carrossel das linhas de serviço
   (estrutura inspirada na referência: número gigante em
   marca-d'água, título pesado, botão contornado, setas finas,
   anterior/seguinte nos cantos e pontos ao centro)
========================================================= */

export function Hero({
  ready,
  onDetails,
  onRequest,
}: {
  ready: boolean;
  onDetails: (s: Service) => void;
  onRequest: (s: Service) => void;
}) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  const n = SERVICES.length;
  const s = SERVICES[index];
  const prev = SERVICES[(index - 1 + n) % n];
  const next = SERVICES[(index + 1) % n];

  const go = useCallback(
    (to: number, d: 1 | -1) => {
      setDir(d);
      setIndex(((to % n) + n) % n);
    },
    [n]
  );
  const goNext = useCallback(() => go(index + 1, 1), [go, index]);
  const goPrev = useCallback(() => go(index - 1, -1), [go, index]);

  /* Avanço automático (pausa com o rato por cima ou separador escondido) */
  useEffect(() => {
    if (!ready || paused) return;
    const t = window.setTimeout(goNext, AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [ready, paused, goNext, index]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  /* Paralaxe discreta do número em marca-d'água */
  useEffect(() => {
    const el = sectionRef.current;
    const mark = markRef.current;
    if (!el || !mark || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        mark.style.transform = `translate3d(${x * -26}px, ${y * -14}px, 0)`;
      });
    };
    el.addEventListener("pointermove", onMove);
    return () => {
      el.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") goNext();
    if (e.key === "ArrowLeft") goPrev();
  };

  return (
    <section
      id="top"
      ref={sectionRef}
      className={`bsc-hero ${ready ? "is-ready" : ""}`}
      aria-roledescription="carrossel"
      aria-label="Linhas de serviço"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={onKey}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) (dx < 0 ? goNext : goPrev)();
        touch.current = null;
      }}
    >
      <div className="bsc-hero-bleed">
        <div className="bsc-panel bsc-fire bsc-noise bsc-hero-panel">
          {/* Imagens (cruzam-se) */}
          <div className="bsc-hero-media" aria-hidden="true">
            {SERVICES.map((item, i) => (
              <div key={item.title} className={`bsc-hero-img ${i === index ? "is-active" : ""}`}>
                <img src={item.image} alt="" loading={i === 0 ? "eager" : "lazy"} />
              </div>
            ))}
            <div className="bsc-hero-shade" />
          </div>

          {/* Número gigante em marca-d'água */}
          <div ref={markRef} className="bsc-hero-mark-wrap" aria-hidden="true">
            <span key={`m${index}`} className="bsc-hero-mark t-display" data-dir={dir}>
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>

          {/* Setas laterais */}
          <button className="bsc-chevron bsc-chevron--prev bsc-hero-arrow is-left" onClick={goPrev} aria-label="Serviço anterior">
            <ChevronLeft size={34} strokeWidth={1} />
          </button>
          <button className="bsc-chevron bsc-chevron--next bsc-hero-arrow is-right" onClick={goNext} aria-label="Serviço seguinte">
            <ChevronRight size={34} strokeWidth={1} />
          </button>

          {/* Texto */}
          <div className="bsc-hero-content">
            <div key={`c${index}`} className="bsc-hero-copy" aria-live="polite">
              <p className="t-eyebrow is-accent bsc-hero-eyebrow">
                Linha de serviço · {String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </p>

              <h1 className="t-display bsc-hero-title">
                {s.display.map((line, li) => (
                  <span key={line} className="bsc-hero-line">
                    <span
                      className={li === s.display.length - 1 ? "t-orange" : undefined}
                      style={{ animationDelay: `${120 + li * 90}ms` }}
                    >
                      {line}
                    </span>
                  </span>
                ))}
              </h1>

              <p className="t-lead bsc-hero-desc">{s.desc}</p>

              <div className="bsc-hero-meta">
                <span className="t-eyebrow">{s.includesLabel}</span>
                <strong>{s.includes}</strong>
              </div>

              <div className="bsc-hero-actions">
                <button className="bsc-btn bsc-btn--outline" onClick={() => onRequest(s)}>
                  Solicitar análise
                  <ArrowRight size={16} />
                </button>
                <button className="bsc-link" onClick={() => onDetails(s)}>
                  <span className="plus">+</span> Ver detalhes
                </button>
              </div>
            </div>

            {/* Sub-navegação (como "+ TOP FEATURES") */}
            <nav className="bsc-hero-subnav" aria-label="Atalhos">
              {[
                ["simulador", "Simular crédito"],
                ["process", "Como trabalhamos"],
                ["cases", "Casos"],
                ["faq", "Perguntas"],
                ["contact", "Contacto"],
              ].map(([id, label]) => (
                <button key={id} className="bsc-link" onClick={() => scrollToId(id)}>
                  <span className="plus">+</span> {label}
                </button>
              ))}
            </nav>
          </div>

          {/* Barra inferior: anterior · pontos · seguinte */}
          <div className="bsc-hero-bar">
            <button className="bsc-hero-step is-prev" onClick={goPrev}>
              <ChevronLeft size={22} strokeWidth={1.2} />
              <span>{prev.title}</span>
            </button>

            <div className="bsc-hero-dots" role="tablist" aria-label="Escolher serviço">
              {SERVICES.map((item, i) => (
                <button
                  key={item.title}
                  role="tab"
                  aria-selected={i === index}
                  aria-label={item.title}
                  className={`bsc-hero-dot ${i === index ? "is-active" : ""}`}
                  onClick={() => go(i, i > index ? 1 : -1)}
                >
                  {i === index && (
                    <i key={`p${index}-${paused}`} className={paused || !ready ? "is-paused" : ""} style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
                  )}
                </button>
              ))}
            </div>

            <button className="bsc-hero-step is-next" onClick={goNext}>
              <span>{next.title}</span>
              <ChevronRight size={22} strokeWidth={1.2} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export const HERO_CSS = `
  .bsc-hero {
    /* Margem do texto = margem do contentor do resto da página */
    --hero-inset: max(var(--gutter), calc((100% - var(--container)) / 2));
    --hero-text-x: var(--hero-inset);
    padding-top: calc(var(--header-h) + 8px);
    padding-bottom: 28px;
  }
  /* Bloco a toda a largura: sem margens laterais, cantos nem moldura */
  .bsc-hero-bleed { width: 100%; }
  /* Com setas laterais (>= 900px) o texto guarda espaço para elas */
  @media (min-width: 900px) { .bsc-hero { --hero-text-x: max(var(--hero-inset), 76px); } }
  .bsc-hero-panel {
    min-height: clamp(600px, calc(100svh - var(--header-h) - 36px), 860px);
    display: flex;
    flex-direction: column;
  }
  /* Esquema azul-marinho #01203F (mesma estrutura do painel "Fale connosco") */
  .bsc-panel.bsc-fire.bsc-hero-panel {
    --hero-navy: #01203F;
    --hero-accent: #ff4a1c;
    --panel: #01203F;
    --panel-2: #0a3566;
    --bg: #000f20;
    border-radius: 0;
    border: 0;
    box-shadow: none;
    background:
      radial-gradient(70% 60% at 100% 0%, rgba(38, 110, 200, 0.55) 0%, rgba(38, 110, 200, 0) 70%),
      radial-gradient(85% 90% at 78% 40%, rgba(10, 60, 130, 0.9) 0%, rgba(10, 60, 130, 0) 65%),
      radial-gradient(70% 80% at 0% 100%, rgba(255, 74, 28, 0.18) 0%, rgba(255, 74, 28, 0) 55%),
      linear-gradient(118deg, #000c1a 0%, #01162d 30%, var(--hero-navy) 62%, #0a3566 100%);
  }
  .bsc-panel.bsc-fire.bsc-hero-panel::before {
    background:
      radial-gradient(circle at 72% 46%, transparent 0 34%, rgba(0, 0, 0, 0.25) 36%, transparent 44%),
      radial-gradient(circle at 72% 46%, transparent 0 52%, rgba(120, 180, 255, 0.12) 53%, transparent 58%),
      radial-gradient(circle at 72% 46%, transparent 0 64%, rgba(0, 0, 0, 0.28) 66%, transparent 74%);
  }
  .bsc-fire.bsc-hero-panel .bsc-hero-title .t-orange { color: var(--hero-accent); }
  .bsc-fire.bsc-hero-panel .t-eyebrow.is-accent { color: #ffb59f; }
  .bsc-fire.bsc-hero-panel .bsc-link .plus { color: var(--hero-accent); }
  .bsc-fire.bsc-hero-panel .bsc-btn--outline:hover { color: var(--hero-navy); }

  /* Imagens */
  .bsc-hero-media { position: absolute; inset: 0; z-index: -1; }
  .bsc-hero-img {
    position: absolute;
    inset: 0 0 0 auto;
    width: 100%;
    opacity: 0;
    transition: opacity 1200ms var(--ease);
  }
  .bsc-hero-img img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(1.06);
    transition: transform 7000ms linear;
    filter: grayscale(1) contrast(1.15) brightness(1.05);
    mix-blend-mode: luminosity;
    opacity: 0.32;
  }
  .bsc-hero-img.is-active { opacity: 1; }
  .bsc-hero-img.is-active img { transform: scale(1); }
  @media (min-width: 900px) {
    .bsc-hero-img {
      width: 62%;
      -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 42%);
      mask-image: linear-gradient(to right, transparent 0%, #000 42%);
    }
  }
  .bsc-hero-shade {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(to top, color-mix(in srgb, var(--panel) 96%, transparent) 0%, transparent 45%),
      linear-gradient(to right, color-mix(in srgb, var(--panel) 92%, transparent) 0%, color-mix(in srgb, var(--panel) 55%, transparent) 50%, transparent 100%);
  }
  @media (max-width: 899px) {
    .bsc-hero-shade {
      background:
        linear-gradient(to top, var(--panel) 18%, color-mix(in srgb, var(--panel) 75%, transparent) 55%, color-mix(in srgb, var(--panel) 35%, transparent) 100%);
    }
  }
  .bsc-hero-content, .bsc-hero-bar, .bsc-hero-arrow { z-index: 2; }
  .bsc-fire .bsc-hero-dot i { background: #fff; }
  .bsc-fire .bsc-hero-dot { background: rgba(255,255,255,0.25); }
  .bsc-fire .bsc-hero-dot.is-active { background: rgba(255,255,255,0.25); }
  .bsc-fire .bsc-hero-step svg { color: #fff; }
  .bsc-fire .bsc-hero-bar { background: rgba(0, 10, 24, 0.45); }
  /* Overlay azul-marinho #01203F sobre a imagem */
  .bsc-fire .bsc-hero-shade {
    background:
      linear-gradient(to right, rgba(1, 32, 63, 0.85) 0%, rgba(1, 32, 63, 0.45) 40%, rgba(1, 32, 63, 0.1) 75%),
      linear-gradient(to top, rgba(1, 32, 63, 0.6) 0%, rgba(1, 32, 63, 0) 40%);
  }
  @media (max-width: 899px) {
    .bsc-fire .bsc-hero-shade { background: linear-gradient(to top, rgba(1,32,63,0.92) 20%, rgba(1,32,63,0.6) 60%, rgba(1,32,63,0.3) 100%); }
  }

  /* Número gigante */
  .bsc-hero-mark-wrap {
    position: absolute;
    left: var(--hero-text-x);
    top: 50%;
    margin-top: -0.55em;
    font-size: clamp(220px, 34vw, 520px);
    line-height: 1;
    pointer-events: none;
    z-index: 0;
    transition: transform 600ms var(--ease);
  }
  .bsc-hero-mark {
    display: block;
    color: var(--watermark);
    font-stretch: 70%;
    letter-spacing: -0.04em;
    animation: bscWatermarkIn 1100ms var(--ease) both;
  }
  .bsc-hero-mark[data-dir="-1"] { animation-name: bscWatermarkInRev; }
  @keyframes bscWatermarkInRev {
    from { opacity: 0; transform: translate3d(40px, 0, 0); }
    to { opacity: 1; transform: none; }
  }

  /* Setas */
  .bsc-hero-arrow { position: absolute; top: 50%; translate: 0 -50%; z-index: 3; display: none; }
  .bsc-hero-arrow.is-left { left: max(12px, calc(var(--hero-text-x) - 64px)); }
  .bsc-hero-arrow.is-right { right: max(12px, calc(var(--hero-text-x) - 64px)); }
  @media (min-width: 900px) { .bsc-hero-arrow { display: grid; } }

  /* Conteúdo */
  .bsc-hero-content {
    position: relative;
    z-index: 2;
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: clamp(28px, 4vw, 56px) var(--hero-text-x) 24px;
  }
  @media (min-width: 900px) { .bsc-hero-content { justify-content: center; } }
  .bsc-hero-copy { max-width: 720px; }
  .bsc-hero-eyebrow { margin-bottom: 18px; opacity: 0; }
  .bsc-hero-title { font-size: clamp(34px, 4.8vw, 70px); margin: 0; }
  @media (max-width: 480px) { .bsc-hero-title { font-size: 8.4vw; } }
  .bsc-hero-line { display: block; overflow: hidden; padding: 0.16em 0 0.03em; margin-top: -0.16em; }
  .bsc-hero-line > span { display: block; transform: translateY(105%); }
  .bsc-hero-desc { max-width: 440px; margin-top: 22px; opacity: 0; }
  .bsc-hero-meta { margin-top: 20px; display: flex; flex-direction: column; gap: 4px; opacity: 0; }
  .bsc-hero-meta strong {
    font-family: var(--font-display);
    font-weight: 750;
    font-stretch: 90%;
    font-size: clamp(16px, 1.5vw, 20px);
    letter-spacing: 0.01em;
  }
  .bsc-hero-actions { margin-top: 26px; display: flex; flex-wrap: wrap; align-items: center; gap: 22px; opacity: 0; }

  .bsc-hero.is-ready .bsc-hero-eyebrow { animation: bscFadeUp 700ms var(--ease) 40ms both; }
  .bsc-hero.is-ready .bsc-hero-line > span { animation: bscLineUp 1000ms var(--ease) both; }
  .bsc-hero.is-ready .bsc-hero-desc { animation: bscFadeUp 800ms var(--ease) 360ms both; }
  .bsc-hero.is-ready .bsc-hero-meta { animation: bscFadeUp 800ms var(--ease) 440ms both; }
  .bsc-hero.is-ready .bsc-hero-actions { animation: bscFadeUp 800ms var(--ease) 520ms both; }

  .bsc-hero-subnav {
    margin-top: clamp(28px, 4vw, 48px);
    display: flex;
    flex-wrap: wrap;
    gap: 10px 30px;
    opacity: 0;
  }
  .bsc-hero.is-ready .bsc-hero-subnav { animation: bscFadeUp 900ms var(--ease) 700ms both; }

  /* Barra inferior */
  .bsc-hero-bar {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
    min-height: 64px;
    padding-inline: var(--hero-text-x);
    border-top: 1px solid var(--line);
    background: color-mix(in srgb, var(--panel-2) 70%, transparent);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
  .bsc-hero-step {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    color: var(--muted);
    font-family: var(--font-display);
    font-weight: 500;
    font-stretch: 95%;
    font-size: 15px;
    transition: color 300ms ease;
  }
  .bsc-hero-step span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bsc-hero-step svg { flex: none; color: var(--orange); transition: transform 400ms var(--ease); }
  .bsc-hero-step.is-next { justify-self: end; }
  .bsc-hero-step:hover { color: var(--text); }
  .bsc-hero-step.is-prev:hover svg { transform: translateX(-3px); }
  .bsc-hero-step.is-next:hover svg { transform: translateX(3px); }
  @media (max-width: 640px) { .bsc-hero-step span { display: none; } }

  .bsc-hero-dots { display: flex; align-items: center; gap: 8px; }
  .bsc-hero-dot {
    position: relative;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--line-strong);
    overflow: hidden;
    transition: width 500ms var(--ease), background-color 300ms ease;
  }
  .bsc-hero-dot:hover { background: var(--subtle); }
  .bsc-hero-dot.is-active { width: 34px; background: var(--line-strong); }
  .bsc-hero-dot i {
    position: absolute;
    inset: 0;
    background: var(--orange);
    transform-origin: left;
    animation: bscProgress linear both;
  }
  .bsc-hero-dot i.is-paused { animation-play-state: paused; }
`;
