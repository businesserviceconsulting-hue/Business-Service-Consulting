import { Suspense, lazy, useEffect, useState } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./contexts/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import AppSplash from "./components/AppSplash";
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
========================================================= */

function BootGate({ children }: { children: React.ReactNode }) {
  const [booted, setBooted] = useState(() => {
    if (typeof window === "undefined") return true;
    return sessionStorage.getItem("bsc-booted") === "1";
  });

  useEffect(() => {
    if (booted) return;
    sessionStorage.setItem("bsc-booted", "1");
  }, [booted]);

  if (booted) return <>{children}</>;

  return <AppSplash autoHide duration={1400} onFinish={() => setBooted(true)} />;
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