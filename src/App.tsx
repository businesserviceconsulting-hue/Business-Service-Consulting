import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import AppSplash, { type SplashTask } from "./components/AppSplash";
import { HERO_IMAGES } from "./lib/heroImages";
import { SPLASH_EXIT_EVENT } from "./components/BSCLogo";
import ProtectedRoute from "./components/ProtectedRoute";

/* =========================================================
   LAZY IMPORTS
========================================================= */

const LandingPageBSC = lazy(() => import("./pages/landing_page_bsc_react"));
const AdminLogin = lazy(() => import("./components/AdminLogin"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));
const NoAccess = lazy(() => import("./pages/NoAccess"));
const NotFound = lazy(() => import("./pages/NotFound"));

/* =========================================================
   SCROLL RESTORE
========================================================= */

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return null;
}

/* =========================================================
   ROTAS
========================================================= */

function AppRoutes() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* ---------- PÚBLICA ---------- */}
        <Route path="/" element={<LandingPageBSC />} />

        {/* ---------- AUTENTICAÇÃO ---------- */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/no-access" element={<NoAccess />} />

        {/* ---------- DASHBOARD (todos os roles autenticados) ---------- */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/:view"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* ---------- 404 ---------- */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

/* =========================================================
   BOOT SPLASH
   Mostrado uma vez por sessão. A aplicação carrega por baixo
   ao mesmo tempo; o progresso reflecte trabalho real.
========================================================= */

function preloadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

function windowLoaded() {
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise<void>((resolve) =>
    window.addEventListener("load", () => resolve(), { once: true })
  );
}

function buildBootTasks(pathname: string): SplashTask[] {
  const isAdmin = pathname.startsWith("/admin");

  return [
    {
      label: "A carregar a aplicação",
      weight: 3,
      run: () =>
        isAdmin
          ? import("./components/AdminLogin")
          : import("./pages/landing_page_bsc_react"),
    },
    ...(isAdmin
      ? []
      : [
          {
            label: "A preparar imagens",
            weight: 2,
            run: () => preloadImage(HERO_IMAGES[0]),
          },
        ]),
    {
      label: "A carregar tipografia",
      weight: 1,
      run: () => (document.fonts ? document.fonts.ready : Promise.resolve()),
    },
    {
      label: "A finalizar",
      weight: 1,
      run: windowLoaded,
    },
  ];
}

function BootGate({ children }: { children: React.ReactNode }) {
  const [booted, setBooted] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      return sessionStorage.getItem("bsc-booted") === "1";
    } catch {
      return false;
    }
  });

  const [tasks] = useState(() => buildBootTasks(window.location.pathname));

  // Avisa o cabeçalho para começar a sua animação enquanto o site aparece
  const announceExit = useCallback(() => {
    window.dispatchEvent(new Event(SPLASH_EXIT_EVENT));
  }, []);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem("bsc-booted", "1");
    } catch {
      /* modo privado: ignora */
    }
    setBooted(true);
  }, []);

  return (
    <>
      {children}
      {!booted && (
        <AppSplash
          variant="boot"
          tasks={tasks}
          onFinish={finish}
          onExitStart={announceExit}
        />
      )}
    </>
  );
}

/* =========================================================
   APP
========================================================= */

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <BootGate>
            <Suspense fallback={<AppSplash label="A carregar…" />}>
              <AppRoutes />
            </Suspense>
          </BootGate>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}