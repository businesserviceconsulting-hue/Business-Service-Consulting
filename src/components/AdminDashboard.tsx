import {
  useCallback,
  useEffect,
  useState,
  type ComponentType,
} from "react";

import {
  Users,
  Search,
  LogOut,
  LayoutDashboard,
  BarChart3,
  UserRound,
  Settings,
  Circle,
  Menu,
  X,
  Briefcase,
  BookOpen,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import { supabase, type Lead } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";

import LeadsList from "../components/LeadsList";
import Analytics from "../components/Analytics";
import AdminCases from "../components/AdminCases";
import PublishStudy from "../components/PublishStudy";
import DashboardOverview from "../components/DashboardOverview";
import AdminSettings from "../components/AdminSettings";

/* =========================================================
   TYPES
========================================================= */

type AdminView =
  | "dashboard"
  | "leads"
  | "analytics"
  | "cases"
  | "studies"
  | "settings";

type LeadStatus =
  | "all"
  | "new"
  | "contacted"
  | "converted"
  | "closed";

interface NavItem {
  id: AdminView;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}

/* =========================================================
   VALID VIEWS (constante — fora do componente)
========================================================= */

const VALID_VIEWS: AdminView[] = [
  "dashboard",
  "leads",
  "analytics",
  "cases",
  "studies",
  "settings",
];

/* =========================================================
   NAVIGATION
========================================================= */

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    id: "leads",
    label: "Leads",
    icon: Users,
  },
  {
    id: "analytics",
    label: "Analytics",
    icon: BarChart3,
  },
  {
    id: "cases",
    label: "Estudos de Caso",
    icon: Briefcase,
  },
  {
    id: "studies",
    label: "Publicar Estudo",
    icon: BookOpen,
  },
  {
    id: "settings",
    label: "Definições",
    icon: Settings,
  },
];

/* =========================================================
   VIEW TITLES
========================================================= */

const VIEW_TITLES: Record<
  AdminView,
  {
    eyebrow: string;
    title: string;
  }
> = {
  dashboard: {
    eyebrow: "Painel Executivo",
    title: "Visão geral",
  },

  leads: {
    eyebrow: "CRM",
    title: "Gestão de Leads",
  },

  analytics: {
    eyebrow: "Inteligência",
    title: "Analytics",
  },

  cases: {
    eyebrow: "Conteúdo",
    title: "Estudos de Caso",
  },

  studies: {
    eyebrow: "Conteúdo",
    title: "Publicar Estudo",
  },

  settings: {
    eyebrow: "Sistema",
    title: "Definições",
  },
};

/* =========================================================
   COMPONENT
========================================================= */

export default function AdminDashboard() {
  const { user, signOut } = useAuth();

  const navigate = useNavigate();
  const params = useParams<{ view?: string }>();

  /* -------------------------------------------------------
     DERIVAR VIEW DA URL
  ------------------------------------------------------- */

  const urlView = params.view as AdminView | undefined;

  const activeView: AdminView =
    urlView && VALID_VIEWS.includes(urlView)
      ? urlView
      : "dashboard";

  /* -------------------------------------------------------
     ESTADO
  ------------------------------------------------------- */

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] =
    useState<LeadStatus>("all");

  const [searchQuery, setSearchQuery] = useState("");

  const [mobileMenuOpen, setMobileMenuOpen] =
    useState(false);

  /* =======================================================
     LOAD LEADS
  ======================================================= */

  const loadLeads = useCallback(async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (error) {
        console.error("Erro ao carregar leads:", error);
        setLeads([]);
        return;
      }

      setLeads((data ?? []) as Lead[]);
    } catch (error) {
      console.error(
        "Erro inesperado ao carregar leads:",
        error
      );
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  /* =======================================================
     NAVIGATION (via router)
  ======================================================= */

  const handleNavigate = useCallback(
    (view: AdminView) => {
      const path =
        view === "dashboard"
          ? "/admin"
          : `/admin/${view}`;

      navigate(path);
      setMobileMenuOpen(false);
    },
    [navigate]
  );

  /* =======================================================
     MOBILE MENU
  ======================================================= */

  const openMobileMenu = useCallback(() => {
    setMobileMenuOpen(true);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  /* =======================================================
     VIEW META
  ======================================================= */

  const { eyebrow, title } = VIEW_TITLES[activeView];

  /* =======================================================
     CONTENT RENDERER
  ======================================================= */

  const renderContent = () => {
    switch (activeView) {
      case "dashboard":
        return (
          <DashboardOverview
            leads={leads}
            loading={loading}
            onRefresh={loadLeads}
          />
        );

      case "leads":
        return (
          <section>
            {/* FILTERS */}
            <div
              className="
                rounded-2xl
                border border-white/[0.07]
                bg-[#101722]/80
                backdrop-blur-xl
                p-3
                mb-3
                flex flex-col
                lg:flex-row
                gap-3
              "
            >
              {/* SEARCH */}
              <div className="relative flex-1">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="
                    absolute
                    left-3.5
                    top-1/2
                    -translate-y-1/2
                    text-white/25
                  "
                />

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) =>
                    setSearchQuery(event.target.value)
                  }
                  placeholder="Pesquisar por nome, telefone ou email..."
                  aria-label="Pesquisar leads"
                  className="
                    w-full
                    pl-10
                    pr-4
                    py-3
                    rounded-xl
                    bg-white/[0.035]
                    border border-white/[0.06]
                    text-sm
                    text-white
                    placeholder:text-white/20
                    outline-none
                    focus:border-orange-500/30
                    focus:ring-2
                    focus:ring-orange-500/5
                    transition
                  "
                />
              </div>

              {/* STATUS */}
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(
                    event.target.value as LeadStatus
                  )
                }
                aria-label="Filtrar leads por estado"
                className="
                  lg:w-52
                  px-4
                  py-3
                  rounded-xl
                  bg-[#151d2a]
                  border border-white/[0.06]
                  text-sm
                  text-white/70
                  outline-none
                  focus:border-orange-500/30
                  transition
                "
              >
                <option value="all">Todos os estados</option>
                <option value="new">Novos</option>
                <option value="contacted">Contactados</option>
                <option value="converted">Convertidos</option>
                <option value="closed">Fechados</option>
              </select>
            </div>

            {/* LEADS */}
            <AdminPanel>
              <LeadsList
                filterStatus={statusFilter}
                searchQuery={searchQuery}
                onUpdate={loadLeads}
              />
            </AdminPanel>
          </section>
        );

      case "analytics":
        return (
          <AdminPanel>
            <Analytics />
          </AdminPanel>
        );

      case "cases":
        return (
          <AdminPanel>
            <AdminCases />
          </AdminPanel>
        );

      case "studies":
        return (
          <AdminPanel>
            <PublishStudy />
          </AdminPanel>
        );

      case "settings":
        return (
          <AdminPanel>
            <AdminSettings />
          </AdminPanel>
        );

      default:
        return null;
    }
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="min-h-screen bg-[#070b12] text-white">
      {/* ===================================================
          BACKGROUND
      =================================================== */}

      <div
        className="
          fixed
          inset-0
          pointer-events-none
          overflow-hidden
        "
        aria-hidden="true"
      >
        <div
          className="
            absolute
            -top-40
            -right-40
            w-[500px]
            h-[500px]
            rounded-full
            bg-orange-500/10
            blur-[140px]
          "
        />

        <div
          className="
            absolute
            bottom-0
            -left-40
            w-[450px]
            h-[450px]
            rounded-full
            bg-purple-500/5
            blur-[140px]
          "
        />
      </div>

      <div className="relative flex min-h-screen">
        {/* =================================================
            MOBILE OVERLAY
        ================================================= */}

        {mobileMenuOpen && (
          <div
            className="
              fixed
              inset-0
              bg-black/60
              backdrop-blur-sm
              z-40
              lg:hidden
            "
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
        )}

        {/* =================================================
            SIDEBAR
        ================================================= */}

        <aside
          className={`
            fixed
            lg:sticky
            top-0
            left-0
            z-50
            h-screen
            w-[250px]
            shrink-0
            border-r
            border-white/[0.07]
            bg-[#0b111c]/95
            backdrop-blur-2xl
            transition-transform
            duration-300
            ${
              mobileMenuOpen
                ? "translate-x-0"
                : "-translate-x-full lg:translate-x-0"
            }
          `}
        >
          <div className="flex h-full flex-col">
            {/* LOGO */}
            <div
              className="
                h-[88px]
                px-6
                flex
                items-center
                border-b
                border-white/[0.06]
              "
            >
              <div className="flex items-center gap-2">
                <div
                  className="
                    w-8
                    h-8
                    rounded-xl
                    bg-gradient-to-br
                    from-orange-400
                    to-pink-500
                    flex
                    items-center
                    justify-center
                    shadow-lg
                    shadow-orange-500/20
                  "
                >
                  <span className="font-black text-sm">
                    B
                  </span>
                </div>

                <div>
                  <p className="font-bold tracking-tight">
                    BSC
                  </p>

                  <p
                    className="
                      text-[9px]
                      uppercase
                      tracking-[0.22em]
                      text-white/35
                    "
                  >
                    Executive
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Fechar menu"
                className="
                  ml-auto
                  lg:hidden
                  p-2
                  rounded-lg
                  hover:bg-white/5
                  transition
                "
              >
                <X size={18} />
              </button>
            </div>

            {/* USER */}
            <div className="px-4 pt-5">
              <div
                className="
                  rounded-2xl
                  border border-white/[0.06]
                  bg-white/[0.025]
                  p-3
                "
              >
                <div className="flex items-center gap-3">
                  <div
                    className="
                      w-9
                      h-9
                      rounded-xl
                      bg-gradient-to-br
                      from-orange-400/30
                      to-pink-500/20
                      border
                      border-orange-400/20
                      flex
                      items-center
                      justify-center
                      shrink-0
                    "
                  >
                    <UserRound
                      size={17}
                      className="text-orange-300"
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">
                      Administrador
                    </p>

                    <p
                      className="
                        text-[10px]
                        text-white/35
                        truncate
                      "
                    >
                      {user?.email ?? "Sessão administrativa"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* NAVIGATION */}
            <nav
              className="px-4 mt-7 space-y-1"
              aria-label="Navegação administrativa"
            >
              <p
                className="
                  px-3
                  mb-3
                  text-[9px]
                  font-semibold
                  uppercase
                  tracking-[0.2em]
                  text-white/25
                "
              >
                Gestão
              </p>

              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`
                      w-full
                      flex
                      items-center
                      gap-3
                      px-3
                      py-2.5
                      rounded-xl
                      transition
                      ${
                        isActive
                          ? "bg-orange-500/10 text-orange-300 border border-orange-500/10"
                          : "text-white/50 hover:text-white hover:bg-white/[0.035] border border-transparent"
                      }
                    `}
                  >
                    <Icon size={17} aria-hidden="true" />

                    <span
                      className={`
                        text-sm
                        ${isActive ? "font-medium" : ""}
                      `}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* BOTTOM */}
            <div className="mt-auto px-4 pb-5 space-y-1">
              <button
                type="button"
                onClick={() => handleNavigate("settings")}
                className="
                  w-full
                  flex
                  items-center
                  gap-3
                  px-3
                  py-2.5
                  rounded-xl
                  text-white/40
                  hover:text-white
                  hover:bg-white/[0.035]
                  transition
                "
              >
                <Settings size={17} aria-hidden="true" />

                <span className="text-sm">Definições</span>
              </button>

              <button
                type="button"
                onClick={signOut}
                className="
                  w-full
                  flex
                  items-center
                  gap-3
                  px-3
                  py-2.5
                  rounded-xl
                  text-white/40
                  hover:text-red-300
                  hover:bg-red-500/5
                  transition
                "
              >
                <LogOut size={17} aria-hidden="true" />

                <span className="text-sm">Terminar sessão</span>
              </button>

              <div className="pt-4 px-3">
                <p className="text-[9px] text-white/20">
                  BSC — Business Services & Consulting
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* =================================================
            MAIN
        ================================================= */}

        <main className="flex-1 min-w-0">
          {/* HEADER */}
          <header
            className="
              h-[88px]
              border-b
              border-white/[0.06]
              bg-[#070b12]/75
              backdrop-blur-xl
            "
          >
            <div
              className="
                h-full
                px-5
                sm:px-8
                lg:px-10
                flex
                items-center
                justify-between
              "
            >
              <div className="flex items-center gap-3">
                {/* MOBILE MENU */}
                <button
                  type="button"
                  onClick={openMobileMenu}
                  aria-label="Abrir menu"
                  className="
                    lg:hidden
                    p-2.5
                    rounded-xl
                    bg-white/[0.04]
                    border
                    border-white/[0.06]
                    hover:bg-white/[0.07]
                    transition
                  "
                >
                  <Menu size={18} />
                </button>

                {/* PAGE TITLE */}
                <div>
                  <p className="text-xs text-white/35">
                    {eyebrow}
                  </p>

                  <h1
                    className="
                      text-lg
                      sm:text-xl
                      font-semibold
                      tracking-tight
                    "
                  >
                    {title}
                  </h1>
                </div>
              </div>

              {/* SYSTEM STATUS */}
              <div className="flex items-center gap-3">
                <div
                  className="
                    hidden
                    sm:flex
                    items-center
                    gap-2
                    px-3
                    py-2
                    rounded-full
                    border
                    border-white/[0.06]
                    bg-white/[0.025]
                  "
                >
                  <Circle
                    size={7}
                    fill="currentColor"
                    aria-hidden="true"
                    className="text-emerald-400"
                  />

                  <span className="text-[11px] text-white/45">
                    Sistema operacional
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* CONTENT */}
          <div
            className="
              px-5
              sm:px-8
              lg:px-10
              py-7
              lg:py-9
              w-full
              max-w-[1500px]
              mx-auto
            "
          >
            {renderContent()}

            {/* FOOTER */}
            <footer
              className="
                py-10
                mt-8
                border-t
                border-white/[0.05]
              "
            >
              <p className="text-[10px] text-white/20 text-center">
                BSC — Business Services & Consulting
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

/* =========================================================
   REUSABLE ADMIN PANEL
========================================================= */

interface AdminPanelProps {
  children: React.ReactNode;
}

function AdminPanel({ children }: AdminPanelProps) {
  return (
    <div
      className="
        rounded-2xl
        border border-white/[0.07]
        bg-[#101722]/80
        backdrop-blur-xl
        overflow-hidden
        p-5
      "
    >
      {children}
    </div>
  );
}