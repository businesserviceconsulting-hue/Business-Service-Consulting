import { useEffect, useId, useRef, useState } from "react";
import { LETTER_CENTRES, LOGO_COLORS, LOGO_PATHS, LOGO_VIEWBOX, RINGS } from "./bscLogoPaths";

/*
  Logótipo oficial da BSC para o cabeçalho e o rodapé.

  • intro         — os anéis desenham-se e as letras entram (como no ecrã de entrada)
  • scrollLinked  — os anéis rodam ligeiramente com o scroll da página
  • hover         — ao passar o rato, os anéis rodam e as letras sobem um pouco

  As partes brancas usam currentColor, para o logo funcionar no tema claro.
*/

export const SPLASH_EXIT_EVENT = "bsc:splash-exit";

/* ---------------------------------------------------------
   Quando deve começar a animação de entrada do cabeçalho:
   • logo após o ecrã de entrada começar a abrir, ou
   • de imediato, se o ecrã de entrada já foi visto nesta sessão.
--------------------------------------------------------- */
export function useHeaderIntro() {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let booted = false;
    try {
      booted = sessionStorage.getItem("bsc-booted") === "1";
    } catch {
      booted = true;
    }

    const start = () => setPlaying(true);
    if (booted) {
      const t = window.setTimeout(start, 120);
      return () => window.clearTimeout(t);
    }

    // A abertura circular parte do centro e só chega ao topo do ecrã perto
    // do fim, por isso o cabeçalho começa um pouco depois.
    let delayed = 0;
    const onExit = () => {
      delayed = window.setTimeout(start, 480);
    };
    window.addEventListener(SPLASH_EXIT_EVENT, onExit, { once: true });
    const fallback = window.setTimeout(start, 9000);
    return () => {
      window.removeEventListener(SPLASH_EXIT_EVENT, onExit);
      window.clearTimeout(fallback);
      window.clearTimeout(delayed);
    };
  }, []);

  return playing;
}

/* ---------------------------------------------------------
   Máscaras: um arco grosso ao longo do círculo de cada anel
--------------------------------------------------------- */
function ringMask(ring: (typeof RINGS)[keyof typeof RINGS]) {
  const r = (ring.rmin + ring.rmax) / 2;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const a0 = rad(ring.from);
  const a1 = rad(ring.from + ring.sweep);
  const large = Math.abs(ring.sweep) > 180 ? 1 : 0;
  const sweep = ring.sweep > 0 ? 1 : 0;
  return {
    d: `M${(ring.cx + r * Math.cos(a0)).toFixed(1)} ${(ring.cy + r * Math.sin(a0)).toFixed(1)} A${r} ${r} 0 ${large} ${sweep} ${(ring.cx + r * Math.cos(a1)).toFixed(1)} ${(ring.cy + r * Math.sin(a1)).toFixed(1)}`,
    width: ring.rmax - ring.rmin + 90,
  };
}

const MASKS = { A: ringMask(RINGS.A), B: ringMask(RINGS.B), C: ringMask(RINGS.C) };

/* Rotação de cada anel: com o scroll (k) e com o hover (hk), em graus */
const ROT = {
  A: { k: -0.6, hk: -14, delay: 0 },
  B: { k: 1.0, hk: 22, delay: 120 },
  C: { k: 0.35, hk: 9, delay: 240 },
};

interface BSCLogoMarkProps {
  className?: string;
  /** Mostra a animação de entrada quando `play` passa a true */
  intro?: boolean;
  play?: boolean;
  /** Os anéis rodam com o scroll da página */
  scrollLinked?: boolean;
  title?: string;
}

export function BSCLogoMark({
  className = "",
  intro = false,
  play = true,
  scrollLinked = false,
  title,
}: BSCLogoMarkProps) {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<SVGSVGElement>(null);
  const C = LOGO_COLORS;
  const P = LOGO_PATHS;

  useStylesOnce();

  useEffect(() => {
    if (!scrollLinked) return;
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      el.style.setProperty("--bscl-s", String(window.scrollY * 0.05));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scrollLinked]);

  const ring = (key: "A" | "B" | "C", children: React.ReactNode) => {
    const r = RINGS[key];
    const rot = ROT[key];
    return (
      <g
        className="bscl-rot"
        style={
          {
            transformOrigin: `${r.cx}px ${r.cy}px`,
            "--k": rot.k,
            "--hk": rot.hk,
          } as React.CSSProperties
        }
      >
        <g mask={`url(#${uid}-${key})`}>{children}</g>
      </g>
    );
  };

  return (
    <svg
      ref={rootRef}
      viewBox={LOGO_VIEWBOX}
      className={`bscl ${intro ? "is-intro" : ""} ${intro && play ? "is-playing" : ""} ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        {(["A", "B", "C"] as const).map((k) => (
          <mask
            key={k}
            id={`${uid}-${k}`}
            maskUnits="userSpaceOnUse"
            x={-200}
            y={-200}
            width={1807}
            height={1770}
          >
            <path
              className="bscl-draw"
              d={MASKS[k].d}
              fill="none"
              stroke="#fff"
              strokeWidth={MASKS[k].width}
              pathLength={1}
              style={{ animationDelay: `${ROT[k].delay}ms` }}
            />
          </mask>
        ))}
      </defs>

      {ring("C", <path d={P.whiteOuter} fill="currentColor" />)}
      {ring(
        "A",
        <>
          <path d={P.arcOrange} fill={C.arcOrange} />
          <path d={P.whiteBottom} fill="currentColor" />
        </>
      )}
      {ring(
        "B",
        <>
          <path d={P.arcBlue} fill={C.arcBlue} />
          <path d={P.whiteRight} fill="currentColor" />
        </>
      )}

      {(
        [
          ["B", P.B, C.letterB, 520],
          ["S", P.S, C.letterS, 620],
          ["C", P.C, "currentColor", 760],
        ] as const
      ).map(([key, d, fill, delay], i) => {
        const [cx, cy] = LETTER_CENTRES[key];
        return (
          <path
            key={key}
            className="bscl-letter"
            d={d}
            fill={fill}
            style={
              {
                animationDelay: `${delay}ms`,
                transformOrigin: `${cx}px ${cy}px`,
                "--lift": i,
              } as React.CSSProperties
            }
          />
        );
      })}
    </svg>
  );
}

/* ---------------------------------------------------------
   Nome escrito letra a letra (usado ao lado do logo)
--------------------------------------------------------- */
export function TypedText({
  text,
  play,
  delay = 0,
  step = 35,
  className = "",
}: {
  text: string;
  play: boolean;
  delay?: number;
  step?: number;
  className?: string;
}) {
  useStylesOnce();
  return (
    <span className={`bscl-typed ${play ? "is-playing" : ""} ${className}`} aria-label={text}>
      {text.split("").map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="bscl-ch"
          style={{ transitionDelay: `${delay + i * step}ms` }}
        >
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
}

/* ---------------------------------------------------------
   Estilos (injectados uma vez)
--------------------------------------------------------- */
let stylesInjected = false;
function useStylesOnce() {
  useEffect(() => {
    if (stylesInjected || typeof document === "undefined") return;
    stylesInjected = true;
    const el = document.createElement("style");
    el.setAttribute("data-bsc-logo", "");
    el.textContent = LOGO_CSS;
    document.head.appendChild(el);
  }, []);
}

const LOGO_CSS = `
  @property --bscl-h {
    syntax: "<number>";
    inherits: true;
    initial-value: 0;
  }

  .bscl {
    display: block;
    overflow: visible;
    --bscl-s: 0;
    --bscl-h: 0;
    transition: --bscl-h 700ms cubic-bezier(.2,.8,.2,1);
  }
  .group:hover .bscl,
  .bscl:hover {
    --bscl-h: 1;
  }

  /* Rotação dos anéis: scroll + hover */
  .bscl-rot {
    transform-box: view-box;
    transform: rotate(calc(var(--bscl-s) * var(--k) * 1deg + var(--bscl-h) * var(--hk) * 1deg));
    will-change: transform;
  }

  /* Letras sobem um pouco no hover */
  .bscl-letter {
    transform-box: view-box;
    transform: translateY(calc(var(--bscl-h) * (var(--lift) * -25px - 45px)));
  }

  /* Máscaras: por defeito os anéis estão completos */
  .bscl-draw {
    stroke-dasharray: 1 1;
    stroke-dashoffset: 0;
  }

  /* Animação de entrada */
  .bscl.is-intro .bscl-draw { stroke-dashoffset: 1; }
  .bscl.is-intro .bscl-letter { opacity: 0; }
  .bscl.is-intro.is-playing .bscl-draw {
    animation: bsclDraw 900ms cubic-bezier(.65,0,.35,1) forwards;
  }
  .bscl.is-intro.is-playing .bscl-letter {
    animation: bsclPop 560ms cubic-bezier(.2,.9,.25,1.3) forwards;
  }
  @keyframes bsclDraw {
    from { stroke-dashoffset: 1; }
    to   { stroke-dashoffset: 0; }
  }
  @keyframes bsclPop {
    from { opacity: 0; scale: 0.3; }
    to   { opacity: 1; scale: 1; }
  }

  /* Texto escrito letra a letra */
  .bscl-ch {
    display: inline-block;
    opacity: 0;
    transform: translateX(-6px);
    filter: blur(4px);
    transition:
      opacity 320ms cubic-bezier(.2,.8,.2,1),
      transform 380ms cubic-bezier(.2,.8,.2,1),
      filter 380ms cubic-bezier(.2,.8,.2,1);
  }
  .bscl-typed.is-playing .bscl-ch {
    opacity: 1;
    transform: none;
    filter: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .bscl, .bscl * { animation: none !important; transition: none !important; }
    .bscl .bscl-draw { stroke-dashoffset: 0 !important; }
    .bscl .bscl-letter { opacity: 1 !important; }
    .bscl-rot { transform: none !important; }
    .bscl-ch { opacity: 1 !important; transform: none !important; filter: none !important; transition: none !important; }
  }
`;
