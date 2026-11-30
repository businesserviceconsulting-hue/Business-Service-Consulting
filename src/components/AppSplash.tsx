import { useEffect, useState } from "react";

/* =========================================================
   LOGO SVG INLINE — variante TRACE (splash)
========================================================= */

function BSCLogoTrace({
  animated = true,
  className = "",
}: {
  animated?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      aria-hidden="true"
      role="img"
      style={{ overflow: "visible" }}
    >
      <path
        d="M 40 30 A 90 90 0 0 0 40 170"
        fill="none"
        stroke="#ea580c"
        strokeWidth="16"
        strokeLinecap="butt"
        style={
          animated
            ? {
                strokeDasharray: "240",
                animation: "arcTraceOrange 2.4s ease-in-out infinite",
              }
            : undefined
        }
      />
      <path
        d="M 65 45 A 75 75 0 0 1 145 55"
        fill="none"
        stroke="#22b8e6"
        strokeWidth="18"
        strokeLinecap="butt"
        style={
          animated
            ? {
                strokeDasharray: "160",
                animation: "arcTraceBlue 2.4s ease-in-out infinite",
                animationDelay: "0.35s",
              }
            : undefined
        }
      />
      <path
        d="M 70 75 L 100 75 Q 116 75 116 91 Q 116 101 106 104 Q 118 107 118 120 Q 118 136 100 136 L 70 136 Z
           M 85 88 L 85 100 L 98 100 Q 103 100 103 94 Q 103 88 98 88 Z
           M 85 111 L 85 123 L 100 123 Q 105 123 105 117 Q 105 111 100 111 Z"
        fill="#ea580c"
        style={
          animated
            ? {
                animation: "logoBreathe 2.4s ease-in-out infinite",
                transformOrigin: "94px 105px",
              }
            : undefined
        }
      />
      <path
        d="M 132 82 Q 150 82 155 96 L 142 101 Q 139 92 130 92 Q 124 92 124 98 Q 124 104 134 107 Q 156 112 156 130 Q 156 146 138 146 Q 120 146 117 132 L 130 127 Q 133 135 141 135 Q 147 135 147 129 Q 147 123 137 120 Q 115 115 115 98 Q 115 82 132 82 Z"
        fill="#22b8e6"
        style={
          animated
            ? {
                animation: "logoSBreathe 2.4s ease-in-out infinite",
                transformOrigin: "135px 114px",
              }
            : undefined
        }
      />
      <path
        d="M 150 158 Q 168 158 172 144 L 162 141 Q 160 148 152 148 Q 144 148 144 138 Q 144 128 152 128 Q 160 128 162 135 L 172 132 Q 168 118 150 118 Q 134 118 134 138 Q 134 158 150 158 Z"
        fill="#ffffff"
        style={
          animated
            ? {
                animation: "logoCBreathe 2.4s ease-in-out infinite",
                transformOrigin: "154px 138px",
              }
            : undefined
        }
      />
    </svg>
  );
}

/* =========================================================
   APP SPLASH — carregamento global
========================================================= */

interface AppSplashProps {
  /** Texto opcional por baixo da barra (ex.: "A preparar o portal…") */
  label?: string;
  /** Se true, o splash desaparece em fade após N ms */
  autoHide?: boolean;
  /** Callback quando termina (usado se autoHide) */
  onFinish?: () => void;
  /** Duração em ms do autoHide */
  duration?: number;
}

export default function AppSplash({
  label,
  autoHide = false,
  onFinish,
  duration = 1400,
}: AppSplashProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!autoHide) return;
    const t = window.setTimeout(() => {
      setHidden(true);
      onFinish?.();
    }, duration);
    return () => window.clearTimeout(t);
  }, [autoHide, duration, onFinish]);

  return (
    <>
      <style>{`
        .bsc-app-splash {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: #000;
          transition: opacity 600ms ease, visibility 600ms ease;
          gap: 2rem;
        }
        .bsc-app-splash.is-hidden {
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
        }

        .bsc-app-splash-logo {
          width: 160px;
          height: 160px;
          color: #ffffff;
          animation: appSplashPulse 2.4s ease-in-out infinite;
        }

        .bsc-app-splash-label {
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.28em;
          color: rgba(255, 255, 255, 0.35);
          font-weight: 600;
          animation: appSplashFadeIn 0.8s ease-out 0.3s both;
        }

        .bsc-app-splash-bar {
          position: relative;
          width: 180px;
          height: 2px;
          background: rgba(255, 255, 255, 0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .bsc-app-splash-bar::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 40%;
          background: linear-gradient(90deg, transparent, #ea580c, transparent);
          animation: appSplashBar 1.1s ease-in-out infinite;
        }

        @keyframes appSplashPulse {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 20px rgba(234, 88, 12, 0.25));
          }
          50% {
            transform: scale(1.05);
            filter: drop-shadow(0 0 40px rgba(234, 88, 12, 0.55));
          }
        }
        @keyframes appSplashBar {
          0%   { transform: translateX(-120%); }
          100% { transform: translateX(320%); }
        }
        @keyframes appSplashFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* Keyframes partilhadas do logo */
        @keyframes arcTraceOrange {
          0%   { stroke-dashoffset: 240; opacity: 0; }
          15%  { opacity: 1; }
          60%  { stroke-dashoffset: 0;   opacity: 1; }
          85%  { stroke-dashoffset: 0;   opacity: 1; }
          100% { stroke-dashoffset: 240; opacity: 0; }
        }
        @keyframes arcTraceBlue {
          0%   { stroke-dashoffset: 160; opacity: 0; }
          15%  { opacity: 1; }
          60%  { stroke-dashoffset: 0;   opacity: 1; }
          85%  { stroke-dashoffset: 0;   opacity: 1; }
          100% { stroke-dashoffset: 160; opacity: 0; }
        }
        @keyframes logoBreathe {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.04); }
        }
        @keyframes logoSBreathe {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.05); }
        }
        @keyframes logoCBreathe {
          0%, 100% { transform: scale(1); }
          50%      { transform: scale(1.06); }
        }

        @media (prefers-reduced-motion: reduce) {
          .bsc-app-splash-logo,
          .bsc-app-splash-bar::after,
          .bsc-app-splash-label {
            animation: none !important;
          }
        }
      `}</style>

      <div className={`bsc-app-splash ${hidden ? "is-hidden" : ""}`}>
        <BSCLogoTrace animated className="bsc-app-splash-logo" />

        {label && <p className="bsc-app-splash-label">{label}</p>}

        <div className="bsc-app-splash-bar" />
      </div>
    </>
  );
}