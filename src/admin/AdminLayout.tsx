import { lazy, Suspense, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ExternalLink,
  FileText,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Percent,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useAuth, type UserRole } from "../contexts/AuthContext";
import { BSCLogoMark } from "../components/BSCLogo";
import { useTheme } from "../pages/landing/hooks";
import { supabase } from "../lib/supabase";
import { ROLE_LABEL } from "./shared";
import "../pages/landing/landing.css";
import "./admin.css";

const Overview = lazy(() => import("./Overview"));
const Leads = lazy(() => import("./Leads"));
const Rates = lazy(() => import("./Rates"));
const Content = lazy(() => import("./Content"));
const Team = lazy(() => import("./Team"));

type ViewId = "" | "pedidos" | "taxas" | "conteudo" | "equipa";

const VIEWS: { id: ViewId; label: string; icon: typeof Inbox; roles: UserRole[]; group: string }[] = [
  { id: "", label: "Visão geral", icon: LayoutGrid, roles: ["admin", "editor", "promoter"], group: "Operação" },
  { id: "pedidos", label: "Pedidos e simulações", icon: Inbox, roles: ["admin", "editor", "promoter"], group: "Operação" },
  { id: "taxas", label: "Taxas do simulador", icon: Percent, roles: ["admin"], group: "Site" },
  { id: "conteudo", label: "Conteúdo do site", icon: FileText, roles: ["admin", "editor"], group: "Site" },
  { id: "equipa", label: "Equipa e acessos", icon: Users, roles: ["admin"], group: "Administração" },
];

export default function AdminLayout() {
  const { theme, toggle } = useTheme();
  const { profile, signOut, hasRole } = useAuth();
  const { view = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const allowed = VIEWS.filter((v) => hasRole(v.roles));
  const current = VIEWS.find((v) => v.id === view);

  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    document.title = `${current?.label ?? "Painel"} · Painel BSC`;
  }, [current]);

  // Pedidos novos (respeita o RLS: o promotor só conta os seus)
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const { count } = await supabase.from("leads").select("id", { count: "exact", head: true }).eq("status", "new");
      if (alive) setNewCount(count ?? 0);
    };
    load();
    const onChange = () => load();
    window.addEventListener("bsc:leads-changed", onChange);
    const t = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.removeEventListener("bsc:leads-changed", onChange);
      window.clearInterval(t);
    };
  }, []);

  if (!current) return <Navigate to="/admin" replace />;
  if (!hasRole(current.roles)) return <Navigate to="/admin/no-access" replace />;

  const logout = async () => {
    await signOut().catch(() => undefined);
    navigate("/admin/login", { replace: true });
  };

  const initials = (profile?.fullName || profile?.email || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const groups = Array.from(new Set(allowed.map((v) => v.group)));

  return (
    <div className="bsc adm">
      <div className="adm-layout">
        <aside className={`adm-side ${open ? "is-open" : ""}`} aria-label="Menu do painel">
          <div className="adm-brand">
            <BSCLogoMark title="BSC" />
            <div>
              <b>BSC</b>
              <small>Painel</small>
            </div>
            <button className="adm-btn is-ghost is-sm adm-close" onClick={() => setOpen(false)} aria-label="Fechar menu" style={{ marginLeft: "auto", color: "#fff", display: open ? undefined : "none" }}>
              <X />
            </button>
          </div>

          <nav className="adm-nav">
            {groups.map((g) => (
              <div key={g} style={{ display: "grid", gap: 2 }}>
                <p className="adm-nav-label">{g}</p>
                {allowed
                  .filter((v) => v.group === g)
                  .map((v) => (
                    <Link key={v.id} to={v.id ? `/admin/${v.id}` : "/admin"} className={v.id === view ? "is-active" : ""} aria-current={v.id === view ? "page" : undefined}>
                      <v.icon />
                      {v.label}
                      {v.id === "pedidos" && newCount > 0 && <span className="adm-badge">{newCount > 99 ? "99+" : newCount}</span>}
                    </Link>
                  ))}
              </div>
            ))}
          </nav>

          <div className="adm-side-foot">
            <div className="adm-me">
              <span className="adm-avatar">{initials}</span>
              <div style={{ minWidth: 0 }}>
                <p>{profile?.fullName || profile?.email}</p>
                <span>{profile ? ROLE_LABEL[profile.role] : ""}</span>
              </div>
            </div>
            <div className="adm-side-actions">
              <a href="/" target="_blank" rel="noreferrer" title="Abrir o site">
                <ExternalLink /> Site
              </a>
              <button onClick={toggle} title="Mudar tema" aria-label="Mudar tema">
                {theme === "dark" ? <Sun /> : <Moon />}
              </button>
              <button onClick={logout} title="Sair">
                <LogOut /> Sair
              </button>
            </div>
          </div>
        </aside>

        {open && <div className="adm-drawer-bg" style={{ zIndex: 19 }} onClick={() => setOpen(false)} />}

        <div style={{ minWidth: 0 }}>
          <div className="adm-topbar">
            <button className="adm-btn is-ghost" onClick={() => setOpen(true)} aria-label="Abrir menu">
              <Menu />
            </button>
            <BSCLogoMark className="mark" title="BSC" />
            <button className="adm-btn is-ghost" onClick={toggle} aria-label="Mudar tema">
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
          </div>

          <main className="adm-main" key={view}>
            <Suspense fallback={<div className="adm-loading">A carregar…</div>}>
              {view === "" && <Overview />}
              {view === "pedidos" && <Leads />}
              {view === "taxas" && <Rates />}
              {view === "conteudo" && <Content />}
              {view === "equipa" && <Team />}
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}
