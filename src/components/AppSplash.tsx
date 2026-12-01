import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { LETTER_CENTRES, LOGO_COLORS, LOGO_PATHS, LOGO_VIEWBOX, RINGS } from "./bscLogoPaths";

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
   * "boot"    — ecrã de entrada completo: animação do logo + progresso real.
   * "compact" — indicador simples (carregamento de rotas, validação de sessão).
   */
  variant?: "boot" | "compact";
  /** Texto por baixo do logo (modo compact) */
  label?: string;
  /** Tarefas reais que definem o progresso (modo boot) */
  tasks?: SplashTask[];
  /** Chamado quando a animação de saída termina (modo boot) */
  onFinish?: () => void;
  /** Chamado quando a saída começa (o site começa a aparecer) */
  onExitStart?: () => void;
  /** Tempo mínimo visível (ms). Por defeito, a duração da animação do logo. */
  minDuration?: number;
  /** Tempo máximo: nunca prende o visitante mais do que isto (ms) */
  maxDuration?: number;
}

/* =========================================================
   CONSTANTES
========================================================= */

/* Paleta do site: vermelho da campanha + azul-marinho */
const ORANGE = "#ff4a1c";
const BLUE = "#fe5b27";
const TASK_TIMEOUT = 4000;
const EXIT_MS = 950;
const SKIP_AFTER_MS = 300;

/*
  Linha temporal da animação do logo (ms), inspirada no exemplo de referência:
  blocos → pilares → os anéis desenham-se → letras → o símbolo encolhe e
  desliza → nome escrito letra a letra → etiqueta.
*/
const T = {
  blocksIn: [0, 280],
  grow: [240, 640],
  morph: [620, 1250],
  letters: [900, 1450],
  shrink: [1400, 1770],
  slide: [1670, 2150],
  type: 1790,
  tag: 2400,
  end: 2800,
} as const;

const WORD = "Business Services";

/* =========================================================
   UTILITÁRIOS
========================================================= */

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const span = (t: number, [a, b]: readonly [number, number]) => clamp((t - a) / (b - a));
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => {
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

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
   LOGÓTIPO OFICIAL — peças animadas
========================================================= */

const C = LOGO_COLORS;
const P = LOGO_PATHS;

/* Pilares iniciais (no sistema de coordenadas do logótipo, 1407×1370) */
const PILLAR_O = { x: 450, y: 210, w: 200, h: 900 };
const PILLAR_B = { x: 710, y: 210, w: 200, h: 900 };
const BLOCK = 90;

/* Caixas das letras: o pilar laranja torna-se o B e o azul torna-se o S */
const BOX_B = { x: 221, y: 415, w: 286, h: 430 };
const BOX_S = { x: 404, y: 538, w: 271, h: 377 };

function lerpBox(a: typeof BOX_B, b: typeof BOX_B, k: number) {
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) };
}

/* Arco usado como máscara para "desenhar" cada anel ao longo do seu círculo */
function ringMaskPath(ring: (typeof RINGS)[keyof typeof RINGS]) {
  const r = (ring.rmin + ring.rmax) / 2;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const a0 = rad(ring.from);
  const a1 = rad(ring.from + ring.sweep);
  const x0 = ring.cx + r * Math.cos(a0);
  const y0 = ring.cy + r * Math.sin(a0);
  const x1 = ring.cx + r * Math.cos(a1);
  const y1 = ring.cy + r * Math.sin(a1);
  const large = Math.abs(ring.sweep) > 180 ? 1 : 0;
  const sweepFlag = ring.sweep > 0 ? 1 : 0;
  return {
    d: `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} ${sweepFlag} ${x1.toFixed(1)} ${y1.toFixed(1)}`,
    width: ring.rmax - ring.rmin + 90,
  };
}

const MASK_A = ringMaskPath(RINGS.A);
const MASK_B = ringMaskPath(RINGS.B);
const MASK_C = ringMaskPath(RINGS.C);

const LETTERS = [
  { key: "B", d: P.B, fill: C.letterB, c: LETTER_CENTRES.B, delay: 0, from: 0.92 },
  { key: "S", d: P.S, fill: C.letterS, c: LETTER_CENTRES.S, delay: 60, from: 0.92 },
  { key: "C", d: P.C, fill: C.white, c: LETTER_CENTRES.C, delay: 260, from: 0.3 },
];

function blockToPillar(cx: number, cy: number, size: number, pillar: typeof PILLAR_O, k: number) {
  return {
    x: lerp(cx - size / 2, pillar.x, k),
    y: lerp(cy - size / 2, pillar.y, k),
    w: lerp(size, pillar.w, k),
    h: lerp(size, pillar.h, k),
  };
}

/* =========================================================
   LOGO ANIMADO (função do tempo t, em ms)
========================================================= */

function AnimatedMark({ t }: { t: number }) {
  const uid = useId().replace(/:/g, "");

  // 1. Dois blocos aparecem (o azul ligeiramente depois e mais acima)
  const inO = easeOutBack(span(t, [T.blocksIn[0], T.blocksIn[1] - 60]));
  const inB = easeOutBack(span(t, [T.blocksIn[0] + 80, T.blocksIn[1]]));

  // 2. Crescem até serem pilares
  const growO = easeOutCubic(span(t, [T.grow[0] + 60, T.grow[1]]));
  const growB = easeOutCubic(span(t, [T.grow[0], T.grow[1] - 60]));

  // 3. Os pilares encolhem até às letras B e S enquanto os anéis se desenham
  const toLetter = easeInOutCubic(span(t, [T.morph[0], T.morph[0] + 420]));
  const pillarFade = span(t, [T.letters[0] + 40, T.letters[0] + 260]);
  const ringA = easeInOutCubic(span(t, [T.morph[0], T.morph[1] - 80]));
  const ringB = easeInOutCubic(span(t, [T.morph[0] + 80, T.morph[1]]));
  const ringC = easeInOutCubic(span(t, [T.morph[0] + 180, T.morph[1] + 120]));

  const rO = lerpBox(blockToPillar(550, 780, BLOCK * inO, PILLAR_O, growO), BOX_B, toLetter);
  const rB = lerpBox(blockToPillar(810, 520, BLOCK * inB, PILLAR_B, growB), BOX_S, toLetter);

  return (
    <svg viewBox={LOGO_VIEWBOX} className="bsc-mark" aria-hidden="true" style={{ overflow: "visible" }}>
      <defs>
        {[
          ["a", MASK_A, ringA],
          ["b", MASK_B, ringB],
          ["c", MASK_C, ringC],
        ].map(([id, m, k]) => {
          const mask = m as typeof MASK_A;
          return (
            <mask
              key={id as string}
              id={`${uid}-${id}`}
              maskUnits="userSpaceOnUse"
              x={-200}
              y={-200}
              width={1807}
              height={1770}
            >
              <path
                d={mask.d}
                fill="none"
                stroke="#fff"
                strokeWidth={mask.width}
                pathLength={1}
                strokeDasharray="1 1"
                strokeDashoffset={1 - (k as number)}
              />
            </mask>
          );
        })}
      </defs>

      {/* Pilares → caixas das letras B e S */}
      {pillarFade < 1 && (
        <>
          <rect x={rO.x} y={rO.y} width={rO.w} height={rO.h} rx={toLetter * 40} fill={C.letterB} opacity={inO > 0 ? 1 - pillarFade : 0} />
          <rect x={rB.x} y={rB.y} width={rB.w} height={rB.h} rx={toLetter * 60} fill={C.letterS} opacity={inB > 0 ? 1 - pillarFade : 0} />
        </>
      )}

      {/* Anéis do logótipo, desenhados ao longo do próprio círculo */}
      <g mask={`url(#${uid}-c)`}>
        <path d={P.whiteOuter} fill={C.white} />
      </g>
      <g mask={`url(#${uid}-a)`}>
        <path d={P.arcOrange} fill={C.arcOrange} />
        <path d={P.whiteBottom} fill={C.white} />
      </g>
      <g mask={`url(#${uid}-b)`}>
        <path d={P.arcBlue} fill={C.arcBlue} />
        <path d={P.whiteRight} fill={C.white} />
      </g>

      {/* Letras B, S e C */}
      {LETTERS.map((l) => {
        const k = span(t, [T.letters[0] + l.delay, T.letters[0] + l.delay + 340]);
        const sc = lerp(l.from, 1, easeOutBack(k));
        const [cx, cy] = l.c;
        return (
          <path
            key={l.key}
            d={l.d}
            fill={l.fill}
            opacity={clamp(k * 1.8)}
            transform={`translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})`}
          />
        );
      })}
    </svg>
  );
}

/* Logótipo estático (modo compact) */
function BSCLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} aria-hidden="true">
      <path d={P.whiteOuter} fill={C.white} />
      <path d={P.arcOrange} fill={C.arcOrange} />
      <path d={P.whiteBottom} fill={C.white} />
      <path d={P.arcBlue} fill={C.arcBlue} />
      <path d={P.whiteRight} fill={C.white} />
      <path d={P.B} fill={C.letterB} />
      <path d={P.S} fill={C.letterS} />
      <path d={P.C} fill={C.white} />
    </svg>
  );
}

/* =========================================================
   FUNDO INTERACTIVO — grelha de pontos discreta que reage ao cursor
========================================================= */

function useDotField(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  pointerRef: React.MutableRefObject<{ x: number; y: number; active: boolean }>,
  enabled: boolean
) {
  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const SPACING = 30;
    const RADIUS = 160;
    let w = 0;
    let h = 0;
    let raf = 0;
    const start = performance.now();
    const spot = { x: -999, y: -999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const ptr = pointerRef.current;
      const tx = ptr.active ? ptr.x : -999;
      const ty = ptr.active ? ptr.y : -999;
      spot.x = spot.x < -900 ? tx : spot.x + (tx - spot.x) * 0.14;
      spot.y = spot.y < -900 ? ty : spot.y + (ty - spot.y) * 0.14;

      ctx.clearRect(0, 0, w, h);
      const ox = (w % SPACING) / 2;
      const oy = (h % SPACING) / 2;
      const fadeIn = clamp(t / 0.8);

      for (let x = ox; x <= w; x += SPACING) {
        for (let y = oy; y <= h; y += SPACING) {
          const dx = x - spot.x;
          const dy = y - spot.y;
          const d = Math.hypot(dx, dy);
          const near = d < RADIUS ? 1 - d / RADIUS : 0;
          const wave = 0.5 + 0.5 * Math.sin(t * 1.2 - (x + y) * 0.01);
          const push = near * near * 6;
          const px = d > 0 ? x + (dx / d) * push : x;
          const py = d > 0 ? y + (dy / d) * push : y;
          const alpha = clamp((0.035 + wave * 0.035 + near * 0.6) * fadeIn);

          ctx.fillStyle =
            near > 0.02 ? `rgba(255, 74, 28, ${alpha})` : `rgba(255,255,255,${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, 0.9 + near * 1.1, 0, Math.PI * 2);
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
  }, [canvasRef, pointerRef, enabled]);
}

/* =========================================================
   MODO BOOT
========================================================= */

function BootSplash({
  tasks = [],
  onFinish,
  onExitStart,
  minDuration = T.end + 150,
  maxDuration = 7000,
}: Omit<AppSplashProps, "variant" | "label">) {
  const reduced = useRef(prefersReducedMotion()).current;

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);

  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const progressRef = useRef(0);
  const doneWeightRef = useRef(0);
  const finishedRef = useRef(false);
  const skipRef = useRef(false);
  const startRef = useRef(performance.now());
  const wordWidthRef = useRef(0);

  const [t, setT] = useState<number>(reduced ? T.end : 0);
  const [progress, setProgress] = useState(0);
  const [doneFlags, setDoneFlags] = useState<boolean[]>(() => tasks.map(() => false));
  const [phase, setPhase] = useState<"loading" | "exiting">("loading");

  const totalWeight = tasks.reduce((s, x) => s + (x.weight ?? 1), 0) || 1;

  useDotField(canvasRef, pointerRef, !reduced);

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

  /* ---------- Mede o nome para centrar o símbolo no início ---------- */
  useLayoutEffect(() => {
    const measure = () => {
      wordWidthRef.current = wordRef.current?.offsetWidth ?? 0;
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => undefined);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* ---------- Saída: abertura circular a partir do centro ---------- */
  const runExit = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase("exiting");
    onExitStart?.();

    const root = rootRef.current;
    if (!root || reduced) {
      window.setTimeout(() => onFinish?.(), reduced ? 250 : 0);
      return;
    }

    const maxR = Math.hypot(window.innerWidth, window.innerHeight) / 2 + 40;
    const t0 = performance.now();
    const duration = skipRef.current ? EXIT_MS * 0.7 : EXIT_MS;

    const step = (now: number) => {
      const k = clamp((now - t0) / duration);
      const r = easeInOutCubic(k) * maxR;
      const mask = `radial-gradient(circle at 50% 50%, transparent ${r}px, #000 ${r + 1.5}px)`;
      root.style.maskImage = mask;
      root.style.webkitMaskImage = mask;
      if (ringRef.current) {
        ringRef.current.style.width = `${r * 2}px`;
        ringRef.current.style.height = `${r * 2}px`;
        ringRef.current.style.opacity = String(1 - k);
      }
      if (k < 1) requestAnimationFrame(step);
      else onFinish?.();
    };
    requestAnimationFrame(step);
  }, [onFinish, onExitStart, reduced]);

  /* ---------- Ciclo: linha temporal + progresso real ---------- */
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let tl = reduced ? T.end : 0;

    const loop = (now: number) => {
      const elapsed = now - startRef.current;

      // A animação avança no máximo ~2 fotogramas de cada vez: se o browser
      // estiver ocupado (ex.: a montar a página por baixo), pausa em vez de
      // saltar etapas como a transformação dos pilares nos arcos.
      const dt = Math.min(now - last, 34);
      last = now;
      tl = reduced || skipRef.current ? T.end : Math.min(tl + dt, T.end);
      setT(tl);

      // Posição do símbolo: começa centrado e grande; termina à esquerda do nome
      if (markRef.current) {
        const shrink = easeOutExpo(span(tl, T.shrink));
        const slide = easeInOutCubic(span(tl, T.slide));
        const scale = lerp(1.7, 1, shrink);
        const gap = 16;
        const dx = lerp((wordWidthRef.current + gap) / 2, 0, slide);
        markRef.current.style.transform = `translateX(${dx}px) scale(${scale})`;
      }

      // Progresso real
      const real = doneWeightRef.current / totalWeight;
      const allDone = real >= 0.999;
      const timedOut = elapsed >= maxDuration;
      let goal: number;
      if (skipRef.current || timedOut || (allDone && elapsed >= minDuration && tl >= T.end)) {
        goal = 1;
      } else {
        const creep = clamp(elapsed / 6000, 0, 0.55);
        goal = Math.min(real + (1 - real) * creep, 0.96);
      }
      const speed = skipRef.current ? 0.3 : goal === 1 ? 0.16 : 0.06;
      const cur = progressRef.current;
      const next = cur + (goal - cur) * speed;
      progressRef.current = goal === 1 && 1 - next < 0.004 ? 1 : next;
      setProgress(progressRef.current);

      if (progressRef.current === 1) runExit();
      if (!finishedRef.current) raf = requestAnimationFrame(loop);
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

  const typing = t >= T.type;
  const tagOn = t >= T.tag;
  const waiting = t >= T.end && progress < 1 && phase === "loading";
  const pct = Math.round(progress * 100);
  const currentTask = tasks.find((_, i) => !doneFlags[i]);
  const statusText = progress >= 1 ? "Bem-vindo" : currentTask?.label ?? "A finalizar";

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

      <div className="bsc-lockup">
        <div ref={markRef} className="bsc-lockup-mark">
          <AnimatedMark t={t} />
        </div>

        <div ref={wordRef} className={`bsc-lockup-word ${typing ? "is-typing" : ""}`} aria-hidden="true">
          <span className="bsc-lockup-name">
            {WORD.split("").map((ch, i) => (
              <span key={i} className="bsc-ch" style={{ transitionDelay: `${i * 28}ms` }}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </span>
          <span className={`bsc-lockup-tag ${tagOn ? "is-on" : ""}`}>
            <b>&amp;</b> Consulting
          </span>
        </div>
      </div>

      <div className={`bsc-boot-loader ${t >= T.slide[0] ? "is-on" : ""}`}>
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
        <p className={`bsc-boot-status ${waiting ? "is-on" : ""}`}>
          {statusText} · {pct}%
        </p>
      </div>

      <p className={`bsc-boot-hint ${t >= T.end && phase === "loading" ? "is-visible" : ""}`}>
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
      <BSCLogo className="bsc-compact-logo" />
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
    background: radial-gradient(ellipse at 50% 45%, #10224a 0%, #07112a 55%, #030816 100%);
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
  .bsc-boot-field { position: absolute; inset: 0; }
  .bsc-boot-vignette {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%);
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
    box-shadow: 0 0 40px rgba(231,8,0,0.55), inset 0 0 40px rgba(254,91,39,0.3);
    opacity: 0;
    pointer-events: none;
  }

  /* Logótipo + nome (lockup) */
  .bsc-lockup {
    position: relative;
    display: flex;
    align-items: center;
    gap: 16px;
    transition: transform 450ms cubic-bezier(.2,.8,.2,1), opacity 350ms ease;
  }
  .bsc-boot.is-exiting .bsc-lockup {
    transform: scale(1.06);
    opacity: 0;
  }
  .bsc-lockup-mark {
    flex: none;
    width: clamp(62px, 16vw, 112px);
    aspect-ratio: 1407 / 1370;
    transform-origin: 50% 50%;
    will-change: transform;
  }
  .bsc-mark { width: 100%; height: 100%; display: block; }

  .bsc-lockup-word {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    column-gap: 10px;
    row-gap: 2px;
    max-width: min(62vw, 520px);
  }
  .bsc-lockup-name {
    font-size: clamp(19px, 5.2vw, 36px);
    font-weight: 600;
    letter-spacing: -0.015em;
    line-height: 1.05;
    white-space: nowrap;
  }
  .bsc-ch {
    display: inline-block;
    opacity: 0;
    color: #7c818a;
    transform: translateX(-10px);
    filter: blur(5px);
    transition:
      opacity 360ms cubic-bezier(.2,.8,.2,1),
      transform 420ms cubic-bezier(.2,.8,.2,1),
      filter 420ms cubic-bezier(.2,.8,.2,1),
      color 700ms ease 120ms;
  }
  .bsc-lockup-word.is-typing .bsc-ch {
    opacity: 1;
    color: #ffffff;
    transform: none;
    filter: none;
  }
  .bsc-lockup-tag {
    font-size: clamp(9px, 2.3vw, 11px);
    font-weight: 600;
    letter-spacing: 0.2em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.55);
    white-space: nowrap;
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 450ms ease, transform 450ms cubic-bezier(.2,.8,.2,1);
  }
  .bsc-lockup-tag b { color: ${ORANGE}; font-weight: 700; }
  @media (max-width: 560px) {
    .bsc-lockup-word {
      flex-direction: column;
      align-items: flex-start;
      max-width: none;
    }
  }
  .bsc-lockup-tag.is-on { opacity: 1; transform: none; }

  /* Progresso real — discreto, por baixo */
  .bsc-boot-loader {
    position: absolute;
    left: 50%;
    bottom: max(4.5rem, calc(env(safe-area-inset-bottom) + 3.5rem));
    transform: translateX(-50%);
    width: 140px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
    opacity: 0;
    transition: opacity 500ms ease;
  }
  .bsc-boot-loader.is-on { opacity: 1; }
  .bsc-boot.is-exiting .bsc-boot-loader { opacity: 0; }
  .bsc-boot-bar {
    position: relative;
    width: 100%;
    height: 2px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    overflow: hidden;
  }
  .bsc-boot-bar-fill {
    position: absolute;
    inset: 0;
    transform-origin: left center;
    background: linear-gradient(90deg, ${ORANGE}, ${BLUE});
  }
  .bsc-boot-status {
    margin: 0;
    font-size: 10px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    color: rgba(255,255,255,0.4);
    opacity: 0;
    transition: opacity 400ms ease;
  }
  .bsc-boot-status.is-on { opacity: 1; }

  .bsc-boot-hint {
    position: absolute;
    bottom: max(1.8rem, env(safe-area-inset-bottom));
    margin: 0;
    font-size: 10px;
    letter-spacing: 0.22em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.28);
    opacity: 0;
    transition: opacity 500ms ease;
  }
  .bsc-boot-hint.is-visible { opacity: 1; }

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
    background: #07112a;
    animation: bscFade 250ms ease-out both;
  }
  .bsc-compact-logo {
    width: 88px;
    height: auto;
    animation: bscBreathe 2s ease-in-out infinite;
  }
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

  @keyframes bscFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes bscBreathe {
    0%, 100% { transform: scale(1); opacity: 1; }
    50% { transform: scale(0.94); opacity: 0.8; }
  }
  @keyframes bscIndeterminate {
    from { transform: translateX(-120%); }
    to   { transform: translateX(320%); }
  }

  @media (prefers-reduced-motion: reduce) {
    .bsc-boot *, .bsc-compact * {
      animation: none !important;
      transition: none !important;
    }
  }
`;
