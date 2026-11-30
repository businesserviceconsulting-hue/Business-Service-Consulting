import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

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
  /** Tempo mínimo visível (ms). Por defeito, a duração da animação do logo. */
  minDuration?: number;
  /** Tempo máximo: nunca prende o visitante mais do que isto (ms) */
  maxDuration?: number;
}

/* =========================================================
   CONSTANTES
========================================================= */

const ORANGE = "#ea580c";
const BLUE = "#22b8e6";
const TASK_TIMEOUT = 4000;
const EXIT_MS = 950;
const SKIP_AFTER_MS = 300;

/*
  Linha temporal da animação do logo (ms), inspirada no exemplo de referência:
  blocos → pilares → transformação nos arcos → letras → o símbolo encolhe e
  desliza → nome escrito letra a letra → etiqueta.
*/
const T = {
  blocksIn: [0, 280],
  grow: [240, 640],
  morph: [620, 1060],
  letters: [880, 1320],
  shrink: [1250, 1620],
  slide: [1520, 2000],
  type: 1640,
  tag: 2250,
  end: 2650,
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
   GEOMETRIA — formas com a mesma estrutura (6 curvas cúbicas)
   para poderem transformar-se umas nas outras sem "saltos".
========================================================= */

type Pt = [number, number];
interface Shape {
  start: Pt;
  /** Cada segmento: [c1x, c1y, c2x, c2y, x, y] */
  segs: number[][];
}

const line = (p: Pt, q: Pt): number[] => [
  p[0] + (q[0] - p[0]) / 3,
  p[1] + (q[1] - p[1]) / 3,
  p[0] + (2 * (q[0] - p[0])) / 3,
  p[1] + (2 * (q[1] - p[1])) / 3,
  q[0],
  q[1],
];

/* Contornos exactos dos arcos do logo (calculados a partir dos arcos SVG
   originais: raio 90 / traço 16 e raio 75 / traço 18). */
const ARC_ORANGE: Shape = {
  start: [34.97, 23.78],
  segs: [
    [11.95, 42.38, -1.43, 70.4, -1.43, 100.0],
    [-1.43, 129.6, 11.95, 157.62, 34.97, 176.22],
    [38.32, 172.07, 41.68, 167.93, 45.03, 163.78],
    [25.76, 148.21, 14.57, 124.77, 14.57, 100.0],
    [14.57, 75.23, 25.76, 51.79, 45.03, 36.22],
    [41.68, 32.07, 38.32, 27.93, 34.97, 23.78],
  ],
};

const ARC_BLUE: Shape = {
  start: [61.14, 36.87],
  segs: [
    [75.59, 30.01, 91.7, 27.42, 107.57, 29.41],
    [123.45, 31.39, 138.42, 37.86, 150.74, 48.07],
    [146.91, 52.69, 143.09, 57.31, 139.26, 61.93],
    [129.58, 53.91, 117.81, 48.83, 105.34, 47.27],
    [92.87, 45.71, 80.21, 47.74, 68.86, 53.13],
    [66.29, 47.71, 63.71, 42.29, 61.14, 36.87],
  ],
};

/* Pilar laranja: lado esquerdo ↔ face exterior do arco */
function rectOrange(x: number, y: number, w: number, h: number): Shape {
  const TL: Pt = [x, y];
  const ML: Pt = [x, y + h / 2];
  const BL: Pt = [x, y + h];
  const BR: Pt = [x + w, y + h];
  const MR: Pt = [x + w, y + h / 2];
  const TR: Pt = [x + w, y];
  return {
    start: TL,
    segs: [line(TL, ML), line(ML, BL), line(BL, BR), line(BR, MR), line(MR, TR), line(TR, TL)],
  };
}

/* Pilar azul: esquerda + topo ↔ face exterior do arco */
function rectBlue(x: number, y: number, w: number, h: number): Shape {
  const BL: Pt = [x, y + h];
  const TL: Pt = [x, y];
  const TR: Pt = [x + w, y];
  const R1: Pt = [x + w, y + h * 0.35];
  const R2: Pt = [x + w, y + h * 0.68];
  const BR: Pt = [x + w, y + h];
  return {
    start: BL,
    segs: [line(BL, TL), line(TL, TR), line(TR, R1), line(R1, R2), line(R2, BR), line(BR, BL)],
  };
}

function lerpShape(a: Shape, b: Shape, k: number): Shape {
  return {
    start: [lerp(a.start[0], b.start[0], k), lerp(a.start[1], b.start[1], k)],
    segs: a.segs.map((s, i) => s.map((v, j) => lerp(v, b.segs[i][j], k))),
  };
}

function toD(s: Shape) {
  const f = (n: number) => n.toFixed(2);
  return (
    `M${f(s.start[0])} ${f(s.start[1])}` +
    s.segs.map((c) => `C${c.map(f).join(" ")}`).join("") +
    "Z"
  );
}

/* Bloco (quadrado pequeno) → pilar, centrado no próprio bloco */
function blockRect(
  cx: number,
  cy: number,
  size: number,
  pillar: { x: number; y: number; w: number; h: number },
  growK: number
) {
  const bx = cx - size / 2;
  const by = cy - size / 2;
  return {
    x: lerp(bx, pillar.x, growK),
    y: lerp(by, pillar.y, growK),
    w: lerp(size, pillar.w, growK),
    h: lerp(size, pillar.h, growK),
  };
}

const PILLAR_O = { x: 58, y: 34, w: 34, h: 132 };
const PILLAR_B = { x: 108, y: 34, w: 34, h: 132 };

/* Letras do logo (inalteradas) */
const LETTER_B =
  "M 70 75 L 100 75 Q 116 75 116 91 Q 116 101 106 104 Q 118 107 118 120 Q 118 136 100 136 L 70 136 Z M 85 88 L 85 100 L 98 100 Q 103 100 103 94 Q 103 88 98 88 Z M 85 111 L 85 123 L 100 123 Q 105 123 105 117 Q 105 111 100 111 Z";
const LETTER_S =
  "M 132 82 Q 150 82 155 96 L 142 101 Q 139 92 130 92 Q 124 92 124 98 Q 124 104 134 107 Q 156 112 156 130 Q 156 146 138 146 Q 120 146 117 132 L 130 127 Q 133 135 141 135 Q 147 135 147 129 Q 147 123 137 120 Q 115 115 115 98 Q 115 82 132 82 Z";
const LETTER_C =
  "M 150 158 Q 168 158 172 144 L 162 141 Q 160 148 152 148 Q 144 148 144 138 Q 144 128 152 128 Q 160 128 162 135 L 172 132 Q 168 118 150 118 Q 134 118 134 138 Q 134 158 150 158 Z";

const LETTERS = [
  { d: LETTER_B, fill: ORANGE, cx: 94, cy: 105, delay: 0 },
  { d: LETTER_S, fill: BLUE, cx: 135, cy: 114, delay: 90 },
  { d: LETTER_C, fill: "#ffffff", cx: 153, cy: 138, delay: 180 },
];

/* =========================================================
   LOGO ANIMADO (função do tempo t, em ms)
========================================================= */

function AnimatedMark({ t }: { t: number }) {
  // 1. Blocos aparecem (o azul ligeiramente depois e mais acima)
  const inO = easeOutBack(span(t, [T.blocksIn[0], T.blocksIn[1] - 60]));
  const inB = easeOutBack(span(t, [T.blocksIn[0] + 80, T.blocksIn[1]]));

  // 2. Crescem até serem pilares
  const growO = easeOutCubic(span(t, [T.grow[0] + 60, T.grow[1]]));
  const growB = easeOutCubic(span(t, [T.grow[0], T.grow[1] - 60]));

  // 3. Pilares transformam-se nos arcos
  const morph = easeInOutCubic(span(t, T.morph));

  const rO = blockRect(75, 118, 16 * inO, PILLAR_O, growO);
  const rB = blockRect(125, 74, 16 * inB, PILLAR_B, growB);

  const shapeO = lerpShape(rectOrange(rO.x, rO.y, rO.w, rO.h), ARC_ORANGE, morph);
  const shapeB = lerpShape(rectBlue(rB.x, rB.y, rB.w, rB.h), ARC_BLUE, morph);

  return (
    <svg viewBox="-4 0 208 200" className="bsc-mark" aria-hidden="true" style={{ overflow: "visible" }}>
      <path d={toD(shapeO)} fill={ORANGE} opacity={inO > 0 ? 1 : 0} />
      <path d={toD(shapeB)} fill={BLUE} opacity={inB > 0 ? 1 : 0} />
      {LETTERS.map((l) => {
        const k = span(t, [T.letters[0] + l.delay, T.letters[0] + l.delay + 320]);
        const s = lerp(0.35, 1, easeOutBack(k));
        return (
          <path
            key={l.fill}
            d={l.d}
            fill={l.fill}
            fillRule="evenodd"
            opacity={clamp(k * 1.8)}
            transform={`translate(${l.cx} ${l.cy}) scale(${s}) translate(${-l.cx} ${-l.cy})`}
          />
        );
      })}
    </svg>
  );
}

/* Logo estático (modo compact) */
function BSCLogo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-4 0 208 200" className={className} aria-hidden="true" style={{ overflow: "visible" }}>
      <path d={toD(ARC_ORANGE)} fill={ORANGE} />
      <path d={toD(ARC_BLUE)} fill={BLUE} />
      {LETTERS.map((l) => (
        <path key={l.fill} d={l.d} fill={l.fill} fillRule="evenodd" />
      ))}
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
            near > 0.02 ? `rgba(234, 120, 60, ${alpha})` : `rgba(255,255,255,${alpha})`;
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
  }, [onFinish, reduced]);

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
    background: radial-gradient(ellipse at 50% 45%, #0c0b0a 0%, #050505 60%, #000 100%);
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
    box-shadow: 0 0 40px rgba(234,88,12,0.55), inset 0 0 40px rgba(234,88,12,0.3);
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
    width: clamp(60px, 15vw, 104px);
    aspect-ratio: 1;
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
    background: #050505;
    animation: bscFade 250ms ease-out both;
  }
  .bsc-compact-logo {
    width: 84px;
    height: 84px;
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
