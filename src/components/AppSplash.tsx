import { useCallback, useEffect, useRef, useState } from "react";

/* =========================================================
   TIPOS
========================================================= */

export interface SplashTask {
  /** Texto mostrado enquanto esta tarefa está por concluir */
  label: string;
  /** Peso relativo na barra de progresso (por defeito 1) */
  weight?: number;
  /** Trabalho real a esperar (import de módulo, imagem, fontes…) */
  run: () => Promise<unknown>;
}

interface AppSplashProps {
  /**
   * "boot"    — ecrã de entrada completo, com progresso real e interacção.
   * "compact" — indicador simples (carregamento de rotas, validação de sessão).
   */
  variant?: "boot" | "compact";
  /** Texto por baixo do logo (modo compact) */
  label?: string;
  /** Tarefas reais que definem o progresso (modo boot) */
  tasks?: SplashTask[];
  /** Chamado quando a animação de saída termina (modo boot) */
  onFinish?: () => void;
  /** Tempo mínimo visível, para a animação se ler (ms) */
  minDuration?: number;
  /** Tempo máximo: nunca prende o visitante mais do que isto (ms) */
  maxDuration?: number;
}

/* =========================================================
   CONSTANTES
========================================================= */

const ORANGE = "#ea580c";
const BLUE = "#22b8e6";
const ARC_ORANGE_LEN = 240;
const ARC_BLUE_LEN = 160;
const TASK_TIMEOUT = 4000;
const EXIT_MS = 950;
const SKIP_AFTER_MS = 400;
const HINT_AFTER_MS = 1500;

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function withTimeout(p: Promise<unknown>, ms: number) {
  return Promise.race([
    p.catch(() => undefined),
    new Promise((resolve) => window.setTimeout(resolve, ms)),
  ]);
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

/* =========================================================
   LOGO
   Os arcos desenham-se de acordo com o progresso real.
========================================================= */

function BSCLogo({
  progress,
  looping = false,
  className = "",
}: {
  progress?: number;
  looping?: boolean;
  className?: string;
}) {
  const p = progress ?? 1;
  const blueP = clamp((p - 0.15) / 0.85);

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <path
        d="M 40 30 A 90 90 0 0 0 40 170"
        fill="none"
        stroke={ORANGE}
        strokeWidth="16"
        strokeDasharray={ARC_ORANGE_LEN}
        strokeDashoffset={looping ? undefined : ARC_ORANGE_LEN * (1 - p)}
        className={looping ? "bsc-arc-loop-o" : undefined}
      />
      <path
        d="M 65 45 A 75 75 0 0 1 145 55"
        fill="none"
        stroke={BLUE}
        strokeWidth="18"
        strokeDasharray={ARC_BLUE_LEN}
        strokeDashoffset={looping ? undefined : ARC_BLUE_LEN * (1 - blueP)}
        className={looping ? "bsc-arc-loop-b" : undefined}
      />
      <g className="bsc-letter bsc-letter-b">
        <path
          d="M 70 75 L 100 75 Q 116 75 116 91 Q 116 101 106 104 Q 118 107 118 120 Q 118 136 100 136 L 70 136 Z
             M 85 88 L 85 100 L 98 100 Q 103 100 103 94 Q 103 88 98 88 Z
             M 85 111 L 85 123 L 100 123 Q 105 123 105 117 Q 105 111 100 111 Z"
          fill={ORANGE}
          fillRule="evenodd"
        />
      </g>
      <g className="bsc-letter bsc-letter-s">
        <path
          d="M 132 82 Q 150 82 155 96 L 142 101 Q 139 92 130 92 Q 124 92 124 98 Q 124 104 134 107 Q 156 112 156 130 Q 156 146 138 146 Q 120 146 117 132 L 130 127 Q 133 135 141 135 Q 147 135 147 129 Q 147 123 137 120 Q 115 115 115 98 Q 115 82 132 82 Z"
          fill={BLUE}
        />
      </g>
      <g className="bsc-letter bsc-letter-c">
        <path
          d="M 150 158 Q 168 158 172 144 L 162 141 Q 160 148 152 148 Q 144 148 144 138 Q 144 128 152 128 Q 160 128 162 135 L 172 132 Q 168 118 150 118 Q 134 118 134 138 Q 134 158 150 158 Z"
          fill="#ffffff"
        />
      </g>
    </svg>
  );
}

/* =========================================================
   FUNDO INTERACTIVO — grelha de pontos que reage ao cursor
========================================================= */

function useDotField(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  pointerRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>,
  progressRef: React.MutableRefObject<number>,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const SPACING = 28;
    const RADIUS = 170;
    let w = 0;
    let h = 0;
    let raf = 0;
    const start = performance.now();
    const spot = { x: 0, y: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spot.x = w / 2;
      spot.y = h / 2;
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const ptr = pointerRef.current;

      // Sem cursor (ex.: telemóvel parado), o foco orbita devagar o centro
      const tx = ptr.active ? ptr.x : w / 2 + Math.cos(t * 0.6) * Math.min(w, 520) * 0.28;
      const ty = ptr.active ? ptr.y : h / 2 + Math.sin(t * 0.8) * Math.min(h, 420) * 0.22;
      spot.x += (tx - spot.x) * 0.12;
      spot.y += (ty - spot.y) * 0.12;

      ctx.clearRect(0, 0, w, h);
      const prog = progressRef.current;
      const ox = (w % SPACING) / 2;
      const oy = (h % SPACING) / 2;

      for (let x = ox; x <= w; x += SPACING) {
        for (let y = oy; y <= h; y += SPACING) {
          const dx = x - spot.x;
          const dy = y - spot.y;
          const d = Math.hypot(dx, dy);
          const near = d < RADIUS ? 1 - d / RADIUS : 0;
          const wave = 0.5 + 0.5 * Math.sin(t * 1.4 - (x + y) * 0.012);

          const push = near * near * 7;
          const px = d > 0 ? x + (dx / d) * push : x;
          const py = d > 0 ? y + (dy / d) * push : y;

          const base = 0.05 + wave * 0.05 + prog * 0.04;
          const alpha = clamp(base + near * 0.75);
          const r = 0.9 + near * 1.3;

          ctx.fillStyle =
            near > 0.02
              ? `rgba(234, ${88 + Math.round((1 - near) * 120)}, ${12 + Math.round((1 - near) * 200)}, ${alpha})`
              : `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [canvasRef, pointerRef, progressRef, enabled]);
}

/* =========================================================
   MODO BOOT
========================================================= */

function BootSplash({
  tasks = [],
  onFinish,
  minDuration = 1100,
  maxDuration = 7000,
}: Omit<AppSplashProps, "variant" | "label">) {
  const reduced = useRef(prefersReducedMotion()).current;

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const progressRef = useRef(0);
  const doneWeightRef = useRef(0);
  const finishedRef = useRef(false);
  const skipRef = useRef(false);
  const startRef = useRef(performance.now());

  const [progress, setProgress] = useState(0);
  const [doneFlags, setDoneFlags] = useState<boolean[]>(() => tasks.map(() => false));
  const [phase, setPhase] = useState<"loading" | "exiting">("loading");
  const [showHint, setShowHint] = useState(false);

  const totalWeight = tasks.reduce((s, t) => s + (t.weight ?? 1), 0) || 1;

  useDotField(canvasRef, pointerRef, progressRef, !reduced);

  /* ---------- Trabalho real ---------- */
  useEffect(() => {
    tasks.forEach((task, i) => {
      withTimeout(task.run(), TASK_TIMEOUT).then(() => {
        doneWeightRef.current += task.weight ?? 1;
        setDoneFlags((prev) => {
          const next = [...prev];
          next[i] = true;
          return next;
        });
      });
    });
    const hint = window.setTimeout(() => setShowHint(true), HINT_AFTER_MS);
    return () => window.clearTimeout(hint);
    // As tarefas correm uma única vez, no arranque.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Bloqueia o scroll da página por baixo ---------- */
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  /* ---------- Saída: abertura circular a partir do logo ---------- */
  const runExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase("exiting");

    const root = rootRef.current;
    if (!root || reduced) {
      window.setTimeout(() => onFinish?.(), reduced ? 250 : 0);
      return;
    }

    const maxR = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 40;
    const t0 = performance.now();
    const duration = skipRef.current ? EXIT_MS * 0.7 : EXIT_MS;

    const step = (now: number) => {
      const t = clamp((now - t0) / duration);
      const e = easeInOutCubic(t);
      const r = e * maxR;
      const mask = `radial-gradient(circle at 50% 50%, transparent ${r}px, #000 ${r + 1.5}px)`;
      root.style.maskImage = mask;
      root.style.webkitMaskImage = mask;

      if (ringRef.current) {
        ringRef.current.style.width = `${r * 2}px`;
        ringRef.current.style.height = `${r * 2}px`;
        ringRef.current.style.opacity = String(1 - t);
      }

      if (t < 1) requestAnimationFrame(step);
      else onFinish?.();
    };
    requestAnimationFrame(step);
  }, [onFinish, reduced]);

  /* ---------- Ciclo de animação: progresso e inclinação 3D ---------- */
  useEffect(() => {
    let raf = 0;
    const tilt = { x: 0, y: 0 };

    const loop = (now: number) => {
      const elapsed = now - startRef.current;
      const real = doneWeightRef.current / totalWeight;
      const allDone = real >= 0.999;
      const timedOut = elapsed >= maxDuration;

      let goal: number;
      if (skipRef.current || timedOut || (allDone && elapsed >= minDuration)) {
        goal = 1;
      } else {
        // Avança devagar dentro da parte ainda pendente, sem nunca a completar
        const creep = clamp(elapsed / 6000, 0, 0.55);
        goal = Math.min(real + (1 - real) * creep, 0.96);
      }

      const speed = skipRef.current ? 0.25 : goal === 1 ? 0.14 : 0.06;
      const cur = progressRef.current;
      const next = cur + (goal - cur) * speed;
      progressRef.current = goal === 1 && 1 - next < 0.004 ? 1 : next;
      setProgress(progressRef.current);

      if (progressRef.current === 1) runExit();

      if (!reduced && tiltRef.current) {
        const ptr = pointerRef.current;
        const tx = ptr.active ? ((ptr.y / window.innerHeight) - 0.5) * -14 : 0;
        const ty = ptr.active ? ((ptr.x / window.innerWidth) - 0.5) * 18 : 0;
        tilt.x += (tx - tilt.x) * 0.08;
        tilt.y += (ty - tilt.y) * 0.08;
        tiltRef.current.style.transform = `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`;
      }

      if (!finishedRef.current || progressRef.current < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [maxDuration, minDuration, totalWeight, runExit, reduced]);

  /* ---------- Interacção: cursor, toque e saltar ---------- */
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      pointerRef.current.active = false;
    };
    const skip = () => {
      if (performance.now() - startRef.current < SKIP_AFTER_MS) return;
      skipRef.current = true;
    };
    const onKey = (e: KeyboardEvent) => {
      if (["Enter", " ", "Escape"].includes(e.key)) {
        e.preventDefault();
        skip();
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("keydown", onKey);
    const root = rootRef.current;
    root?.addEventListener("click", skip);

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("keydown", onKey);
      root?.removeEventListener("click", skip);
    };
  }, []);

  const pct = Math.round(progress * 100);
  const currentTask = tasks.find((_, i) => !doneFlags[i]);
  const statusText =
    progress >= 1 ? "Bem-vindo" : currentTask?.label ?? "A finalizar";
  const glow = 0.18 + progress * 0.5;

  return (
    <div
      ref={rootRef}
      className={`bsc-boot ${phase === "exiting" ? "is-exiting" : ""} ${reduced ? "is-reduced" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="A carregar Business Services & Consulting"
    >
      <canvas ref={canvasRef} className="bsc-boot-field" aria-hidden="true" />
      <div className="bsc-boot-vignette" aria-hidden="true" />
      <div ref={ringRef} className="bsc-boot-ring" aria-hidden="true" />

      <div className="bsc-boot-center">
        <div ref={tiltRef} className="bsc-boot-tilt">
          <div
            className="bsc-boot-logo-wrap"
            style={{ filter: `drop-shadow(0 0 ${18 + progress * 30}px rgba(234,88,12,${glow}))` }}
          >
            <BSCLogo progress={progress} className="bsc-boot-logo" />
          </div>
        </div>

        <p className="bsc-boot-wordmark" aria-hidden="true">
          Business Services <span>&amp;</span> Consulting
        </p>

        <div className="bsc-boot-meter">
          <div
            className="bsc-boot-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-valuetext={`${pct}% — ${statusText}`}
          >
            <div className="bsc-boot-bar-fill" style={{ transform: `scaleX(${progress})` }} />
          </div>
          <div className="bsc-boot-meta">
            <span key={statusText} className="bsc-boot-status">
              {statusText}
            </span>
            <span className="bsc-boot-pct">{String(pct).padStart(2, "0")}%</span>
          </div>
        </div>
      </div>

      <p className={`bsc-boot-hint ${showHint && phase === "loading" ? "is-visible" : ""}`}>
        Toque ou prima Enter para entrar
      </p>
    </div>
  );
}

/* =========================================================
   MODO COMPACT
========================================================= */

function CompactSplash({ label }: { label?: string }) {
  return (
    <div className="bsc-compact" role="status" aria-live="polite">
      <BSCLogo looping className="bsc-compact-logo" />
      {label && <p className="bsc-compact-label">{label}</p>}
      <div className="bsc-compact-bar" aria-hidden="true" />
    </div>
  );
}

/* =========================================================
   COMPONENTE PÚBLICO
========================================================= */

export default function AppSplash({ variant = "compact", label, ...rest }: AppSplashProps) {
  return (
    <>
      <style>{SPLASH_CSS}</style>
      {variant === "boot" ? <BootSplash {...rest} /> : <CompactSplash label={label} />}
    </>
  );
}

/* =========================================================
   ESTILOS
========================================================= */

const SPLASH_CSS = `
  /* ---------- BOOT ---------- */
  .bsc-boot {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    background: radial-gradient(ellipse at 50% 45%, #0d0b0a 0%, #050505 60%, #000 100%);
    color: #fff;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    overflow: hidden;
  }
  .bsc-boot.is-reduced.is-exiting {
    opacity: 0;
    transition: opacity 250ms ease;
  }
  .bsc-boot-field {
    position: absolute;
    inset: 0;
  }
  .bsc-boot-vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.75) 100%);
  }
  .bsc-boot-ring {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 0;
    height: 0;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    border: 2px solid ${ORANGE};
    box-shadow: 0 0 40px rgba(234,88,12,0.6), inset 0 0 40px rgba(234,88,12,0.35);
    opacity: 0;
    pointer-events: none;
  }

  .bsc-boot-center {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.6rem;
    transition: transform 500ms cubic-bezier(.2,.8,.2,1), opacity 400ms ease;
  }
  .bsc-boot.is-exiting .bsc-boot-center {
    transform: scale(1.08);
    opacity: 0;
  }

  .bsc-boot-tilt {
    transform-style: preserve-3d;
    will-change: transform;
    animation: bscBootRise 900ms cubic-bezier(.2,.8,.2,1) both;
  }
  .bsc-boot-logo-wrap {
    transition: filter 300ms linear;
  }
  .bsc-boot-logo {
    width: clamp(120px, 26vw, 176px);
    height: auto;
    display: block;
  }

  .bsc-letter {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: bscLetterIn 700ms cubic-bezier(.2,.9,.25,1.25) both;
  }
  .bsc-letter-b { animation-delay: 150ms; }
  .bsc-letter-s { animation-delay: 300ms; }
  .bsc-letter-c { animation-delay: 450ms; }

  .bsc-boot-wordmark {
    margin: 0;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.32em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.55);
    text-align: center;
    animation: bscFadeUp 700ms ease-out 350ms both;
  }
  .bsc-boot-wordmark span { color: ${ORANGE}; }

  .bsc-boot-meter {
    width: min(240px, 70vw);
    animation: bscFadeUp 700ms ease-out 450ms both;
  }
  .bsc-boot-bar {
    position: relative;
    height: 2px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    overflow: hidden;
  }
  .bsc-boot-bar-fill {
    position: absolute;
    inset: 0;
    transform-origin: left center;
    background: linear-gradient(90deg, ${ORANGE}, #fb923c 70%, ${BLUE});
    box-shadow: 0 0 12px rgba(234,88,12,0.8);
  }
  .bsc-boot-meta {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-top: 0.7rem;
    font-size: 10px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
  }
  .bsc-boot-status {
    color: rgba(255,255,255,0.45);
    animation: bscFadeUp 350ms ease-out both;
  }
  .bsc-boot-pct {
    color: rgba(255,255,255,0.85);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }

  .bsc-boot-hint {
    position: absolute;
    bottom: max(2rem, env(safe-area-inset-bottom));
    margin: 0;
    font-size: 10px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    opacity: 0;
    transform: translateY(6px);
    transition: opacity 500ms ease, transform 500ms ease;
  }
  .bsc-boot-hint.is-visible {
    opacity: 1;
    transform: translateY(0);
  }

  /* ---------- COMPACT ---------- */
  .bsc-compact {
    position: fixed;
    inset: 0;
    z-index: 9990;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    background: #050505;
    animation: bscFade 250ms ease-out both;
  }
  .bsc-compact-logo {
    width: 96px;
    height: 96px;
    filter: drop-shadow(0 0 24px rgba(234,88,12,0.35));
  }
  .bsc-compact .bsc-letter { animation: none; }
  .bsc-compact-label {
    margin: 0;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.28em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.4);
  }
  .bsc-compact-bar {
    position: relative;
    width: 140px;
    height: 2px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    overflow: hidden;
  }
  .bsc-compact-bar::after {
    content: "";
    position: absolute;
    inset: 0;
    width: 40%;
    background: linear-gradient(90deg, transparent, ${ORANGE}, transparent);
    animation: bscIndeterminate 1.1s ease-in-out infinite;
  }
  .bsc-arc-loop-o { animation: bscArcO 2.2s ease-in-out infinite; }
  .bsc-arc-loop-b { animation: bscArcB 2.2s ease-in-out 0.3s infinite; }

  /* ---------- KEYFRAMES ---------- */
  @keyframes bscBootRise {
    from { opacity: 0; transform: perspective(900px) translateY(18px) scale(0.92); }
    to   { opacity: 1; }
  }
  @keyframes bscLetterIn {
    from { opacity: 0; transform: translateY(14px) scale(0.85); }
    to   { opacity: 1; transform: none; }
  }
  @keyframes bscFadeUp {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: none; }
  }
  @keyframes bscFade {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes bscIndeterminate {
    from { transform: translateX(-120%); }
    to   { transform: translateX(320%); }
  }
  @keyframes bscArcO {
    0%   { stroke-dashoffset: ${ARC_ORANGE_LEN}; }
    55%, 75% { stroke-dashoffset: 0; }
    100% { stroke-dashoffset: -${ARC_ORANGE_LEN}; }
  }
  @keyframes bscArcB {
    0%   { stroke-dashoffset: ${ARC_BLUE_LEN}; }
    55%, 75% { stroke-dashoffset: 0; }
    100% { stroke-dashoffset: -${ARC_BLUE_LEN}; }
  }

  @media (prefers-reduced-motion: reduce) {
    .bsc-boot *, .bsc-compact * {
      animation: none !important;
      transition: none !important;
    }
    .bsc-arc-loop-o, .bsc-arc-loop-b { stroke-dashoffset: 0; }
  }
`;
