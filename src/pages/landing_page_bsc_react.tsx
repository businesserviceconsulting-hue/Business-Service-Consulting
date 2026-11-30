import React, { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  Menu,
  X,
  ArrowRight,
  CheckCircle,
  ChevronDown,
  MessageCircle,
  MapPin,
  Phone,
  Mail,
  Sun,
  Moon,
} from "lucide-react";

// ============================================================
// CONFIGURAÇÕES
// ============================================================

const RAW_WHATSAPP =
  import.meta.env.VITE_WHATSAPP_NUMBER || "258873041010";

const WHATSAPP_NUMBER = RAW_WHATSAPP.replace(/\D/g, "");

// ============================================================
// TIPOS
// ============================================================

type FormData = {
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
};

type Status = {
  loading: boolean;
  success: string | null;
  error: string | null;
};

type CardDetail = {
  title: string;
  desc: string;
  image: string;
};

type RevealState = Record<string, boolean>;

type Theme = "light" | "dark";

// ============================================================
// HOOK DE TEMA — default dark
// ============================================================

function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "dark";
    const stored = localStorage.getItem("bsc-theme") as Theme | null;
    return stored === "light" ? "light" : "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    root.classList.toggle("dark", theme === "dark");
    localStorage.setItem("bsc-theme", theme);
  }, [theme]);

  const toggle = () =>
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return { theme, toggle };
}

// ============================================================
// LOGO SVG — variante ORBITAL (header / footer)
// Arcs giram lentamente; letras B, S, C ficam fixas.
// ============================================================

function BSCLogoOrbit({
  animated = false,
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
      {/* Grupo das arcs que roda em conjunto */}
      <g
        style={
          animated
            ? {
                transformOrigin: "100px 100px",
                animation: "spinSlow 22s linear infinite",
              }
            : undefined
        }
      >
        {/* Arco externo laranja */}
        <path
          d="M 40 30 A 90 90 0 0 0 40 170"
          fill="none"
          stroke="#ea580c"
          strokeWidth="16"
          strokeLinecap="butt"
        />

        {/* Arco interno azul */}
        <path
          d="M 65 45 A 75 75 0 0 1 145 55"
          fill="none"
          stroke="#22b8e6"
          strokeWidth="18"
          strokeLinecap="butt"
        />
      </g>

      {/* Letras fixas (fora do grupo que roda) */}

      {/* Letra B */}
      <path
        d="M 70 75 L 100 75 Q 116 75 116 91 Q 116 101 106 104 Q 118 107 118 120 Q 118 136 100 136 L 70 136 Z
           M 85 88 L 85 100 L 98 100 Q 103 100 103 94 Q 103 88 98 88 Z
           M 85 111 L 85 123 L 100 123 Q 105 123 105 117 Q 105 111 100 111 Z"
        fill="#ea580c"
      />

      {/* Letra S */}
      <path
        d="M 132 82 Q 150 82 155 96 L 142 101 Q 139 92 130 92 Q 124 92 124 98 Q 124 104 134 107 Q 156 112 156 130 Q 156 146 138 146 Q 120 146 117 132 L 130 127 Q 133 135 141 135 Q 147 135 147 129 Q 147 123 137 120 Q 115 115 115 98 Q 115 82 132 82 Z"
        fill="#22b8e6"
      />

      {/* Letra C */}
      <path
        d="M 150 158 Q 168 158 172 144 L 162 141 Q 160 148 152 148 Q 144 148 144 138 Q 144 128 152 128 Q 160 128 162 135 L 172 132 Q 168 118 150 118 Q 134 118 134 138 Q 134 158 150 158 Z"
        fill="currentColor"
      />
    </svg>
  );
}

// ============================================================
// LOGO SVG — variante TRACE (splash)
// Arcs desenham-se progressivamente; letras respiram.
// ============================================================

function BSCLogoTrace({
  animated = false,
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
      {/* Arco externo laranja — desenha-se */}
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

      {/* Arco interno azul — desenha-se com delay */}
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

      {/* Letra B */}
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

      {/* Letra S */}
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

      {/* Letra C */}
      <path
        d="M 150 158 Q 168 158 172 144 L 162 141 Q 160 148 152 148 Q 144 148 144 138 Q 144 128 152 128 Q 160 128 162 135 L 172 132 Q 168 118 150 118 Q 134 118 134 138 Q 134 158 150 158 Z"
        fill="currentColor"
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

// ============================================================
// CONSTANTES
// ============================================================

const NAV_SECTIONS = [
  { id: "resolve", label: "O que resolvemos" },
  { id: "services", label: "Serviços" },
  { id: "process", label: "Processo" },
  { id: "cases", label: "Casos" },
  { id: "team", label: "Equipa" },
];

// ============================================================
// HERO
// ============================================================

const HERO_IMAGES = [
  "https://images.pexels.com/photos/33516344/pexels-photo-33516344.jpeg?auto=compress&cs=tinysrgb&w=1800",
  "https://images.pexels.com/photos/30188152/pexels-photo-30188152.jpeg?auto=compress&cs=tinysrgb&w=1800",
  "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&q=85&w=1800",
  "https://images.pexels.com/photos/36335769/pexels-photo-36335769.jpeg?auto=compress&cs=tinysrgb&w=1800",
];

// ============================================================
// SERVIÇOS
// ============================================================

const SERVICES: CardDetail[] = [
  {
    title: "Intermediação de Crédito Bancário",
    desc: "Análise do perfil, selecção do banco mais compatível entre os parceiros e acompanhamento do processo.",
    image:
      "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=1000",
  },
  {
    title: "Legalização de Empresas",
    desc: "Constituição, licenciamento, NUIT, UFSA e organização das obrigações fiscais e laborais.",
    image:
      "https://images.pexels.com/photos/36335769/pexels-photo-36335769.jpeg?auto=compress&cs=tinysrgb&w=1000",
  },
  {
    title: "Estruturação de Projectos",
    desc: "Modelação de projectos empresariais e agrários, organização de requisitos e preparação para submissão.",
    image:
      "https://images.pexels.com/photos/33516344/pexels-photo-33516344.jpeg?auto=compress&cs=tinysrgb&w=1000",
  },
  {
    title: "Planos, Dossiers e Propostas",
    desc: "Planos de negócio, dossiers empresariais, apresentações, cartas e memorandos.",
    image:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1000",
  },
  {
    title: "Diagnóstico Operacional",
    desc: "Leitura do contexto, mapeamento de gargalos, priorização e definição de um plano de correcção.",
    image:
      "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1000",
  },
  {
    title: "Capacitação e Formação",
    desc: "Formação em secretariado executivo, empreendedorismo, liderança, produtividade e gestão de stock.",
    image:
      "https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&q=80&w=1000",
  },
];

// ============================================================
// ESTILOS DOS CARDS
// ============================================================

const SERVICE_STYLES = [
  { dot: "bg-orange-500", line: "via-orange-500/70", glow: "bg-orange-500/10" },
  { dot: "bg-amber-400", line: "via-amber-400/70", glow: "bg-amber-400/10" },
  { dot: "bg-cyan-400", line: "via-cyan-400/60", glow: "bg-cyan-400/10" },
  { dot: "bg-orange-500", line: "via-orange-500/70", glow: "bg-orange-500/10" },
  { dot: "bg-cyan-400", line: "via-cyan-400/60", glow: "bg-cyan-400/10" },
  { dot: "bg-amber-400", line: "via-amber-400/70", glow: "bg-amber-400/10" },
];

const SERVICE_COLOR_GRADE = [
  { brightness: 0.68, contrast: 1.15, saturate: 0.75 },
  { brightness: 0.55, contrast: 1.20, saturate: 0.70 },
  { brightness: 0.62, contrast: 1.15, saturate: 0.80 },
  { brightness: 0.70, contrast: 1.10, saturate: 0.72 },
  { brightness: 0.88, contrast: 1.05, saturate: 0.92 },
  { brightness: 0.82, contrast: 1.06, saturate: 0.85 },
];

// ============================================================
// CONTEÚDO
// ============================================================

const PARTNERS = ["Bayport", "FDH", "ABSA", "FCB", "Micro Banco Atlântico"];

const STATS = [
  { value: "+200", label: "Processos de crédito acompanhados" },
  { value: "+20", label: "Empresas legalizadas" },
  { value: "5", label: "Bancos parceiros activos" },
  { value: "5+", label: "Anos de experiência no mercado local" },
];

const PROBLEMAS = [
  "Tem uma ideia ou necessidade operacional, mas não sabe por onde começar.",
  "Precisa de organizar documentação, processo ou dossier para avançar.",
  "Perde tempo com pedidos mal estruturados e retrabalho.",
  "Precisa de crédito bancário mas não sabe qual banco serve o seu perfil.",
  "Opera informalmente e perde oportunidades por não estar legalizado.",
];

const RESPOSTAS = [
  "Diagnóstico rápido do contexto e do objectivo.",
  "Análise do perfil e selecção do banco mais compatível.",
  "Estruturação do pedido, da informação e dos requisitos.",
  "Preparação de documentos, planos, dossiers e materiais de suporte.",
  "Acompanhamento técnico até à entrega ou próximo passo.",
];

const PROCESS_STEPS = [
  { n: 1, title: "Diagnóstico", desc: "Compreensão do contexto, objectivo e ponto de bloqueio." },
  { n: 2, title: "Estruturação", desc: "Organização da informação, documentos e prioridades." },
  { n: 3, title: "Planeamento", desc: "Definição da solução, escopo, entregáveis e cronograma." },
  { n: 4, title: "Execução Assistida", desc: "Preparação técnica, revisão, ajustes e acompanhamento." },
  { n: 5, title: "Entrega", desc: "Consolidação final, submissão e orientação para o passo seguinte." },
];

const CASES = [
  {
    tag: "Crédito Bancário",
    title: "Funcionário público com crédito recusado",
    desc: "Cliente com processo recusado por documentação incompleta. A BSC reorganizou o dossier, identificou uma alternativa compatível com o perfil e acompanhou a nova submissão.",
  },
  {
    tag: "Legalização",
    title: "Empresa informal em processo de formalização",
    desc: "Negócio a operar há 3 anos sem registo. A BSC tratou da constituição, NUIT, cadastro UFSA e organização da documentação necessária à formalização.",
  },
  {
    tag: "Projecto Agrário",
    title: "Estruturação de projecto para financiamento",
    desc: "Apoio na estruturação documental, diagnóstico de campo e preparação dos requisitos necessários para apresentação do projecto a financiamento.",
  },
  {
    tag: "Capacitação",
    title: "Formação em contexto empresarial",
    desc: "Acção formativa em secretariado executivo e empreendedorismo para equipa de PME, com foco na organização dos processos internos.",
  },
];

const VALUES = [
  "Confiança",
  "Discrição",
  "Transparência",
  "Cooperação",
  "Disciplina",
  "Foco no resultado prático",
];

const WHY_BSC = [
  { title: "Intermediário neutro", desc: "Trabalhamos com vários bancos parceiros e analisamos qual deles é mais compatível com o perfil apresentado." },
  { title: "Clareza operacional", desc: "Transformamos pedidos difusos em etapas compreensíveis e executáveis." },
  { title: "Força documental", desc: "Organizamos planos, dossiers, propostas e materiais de suporte com rigor." },
  { title: "Acompanhamento contínuo", desc: "O trabalho não termina no aconselhamento. Acompanhamos a execução do processo." },
  { title: "Discrição e confiança", desc: "Competência técnica, comunicação clara e tratamento responsável da informação do cliente." },
];

const TEAM = [
  { name: "Ertnia Joaquim Sitoe", role: "Assistente", desc: "Apoio operacional e acompanhamento de processos." },
  { name: "Palmira Hele", role: "Secretária", desc: "Organização documental e atendimento ao cliente." },
  { name: "Custodio Massinga Junior", role: "Designer Gráfico", desc: "Comunicação visual, branding e materiais de campanha." },
  { name: "Célio da Conceição", role: "Consultor Ambiental", desc: "Consultoria técnica em projectos agrários e ambientais." },
];

const FAQS = [
  {
    q: "Quanto tempo demora um processo de crédito bancário?",
    a: "O prazo depende do banco, do tipo de operação e da documentação apresentada. Um dossier bem estruturado tende a reduzir atrasos e retrabalho.",
  },
  {
    q: "A legalização da minha empresa começa do zero?",
    a: "Sim. Podemos acompanhar o processo desde a constituição e NUIT até ao licenciamento e organização das obrigações necessárias.",
  },
  {
    q: "Com que bancos trabalham?",
    a: "A BSC trabalha actualmente com Bayport, FDH, ABSA, FCB e Micro Banco Atlântico, analisando a compatibilidade de cada solução com o perfil do cliente.",
  },
  {
    q: "Como começo?",
    a: "Preencha o formulário ou fale directamente connosco pelo WhatsApp. A partir das informações iniciais, fazemos uma leitura do seu caso e indicamos o próximo passo.",
  },
];

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export default function LandingPageBSC() {
  const { theme, toggle } = useTheme();

  // Splash
  const [isBooting, setIsBooting] = useState(true);

  const [form, setForm] = useState<FormData>({
    name: "",
    email: "",
    phone: "",
    service: "Intermediação de Crédito Bancário",
    message: "",
  });

  const [status, setStatus] = useState<Status>({
    loading: false,
    success: null,
    error: null,
  });

  const [selectedCardDetail, setSelectedCardDetail] =
    useState<CardDetail | null>(null);

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("resolve");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroSlide, setHeroSlide] = useState(0);
  const [visibleSections, setVisibleSections] = useState<RevealState>({});

  // ==========================================================
  // SPLASH TIMER
  // ==========================================================

  useEffect(() => {
    const t = window.setTimeout(() => setIsBooting(false), 1800);
    return () => window.clearTimeout(t);
  }, []);

  // ==========================================================
  // HERO AUTO SLIDE
  // ==========================================================

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 6500);
    return () => window.clearInterval(interval);
  }, []);

  // ==========================================================
  // URL / SCROLL INICIAL
  // ==========================================================

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
    window.scrollTo(0, 0);

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("servico");
    if (requested) {
      const match = SERVICES.find((service) =>
        service.title.toLowerCase().includes(requested.toLowerCase())
      );
      if (match) {
        setForm((prev) => ({ ...prev, service: match.title }));
      }
    }
  }, []);

  // ==========================================================
  // SCROLL SPY
  // ==========================================================

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    NAV_SECTIONS.forEach((section) => {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  // ==========================================================
  // REVEAL ON SCROLL
  // ==========================================================

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisibleSections((prev) => ({
              ...prev,
              [entry.target.id]: true,
            }));
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    document
      .querySelectorAll("[data-reveal]")
      .forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, []);

  // ==========================================================
  // FORM
  // ==========================================================

  function handleChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function validate() {
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = "Nome é obrigatório.";
    if (!form.phone.trim()) errors.phone = "Telefone é necessário.";
    if (
      form.email.trim() &&
      !form.email.match(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)
    ) {
      errors.email = "Email inválido.";
    }
    return errors;
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    setStatus({ loading: false, success: null, error: null });

    const errors = validate();
    if (Object.keys(errors).length) {
      setStatus({
        loading: false,
        success: null,
        error: "Por favor, verifique os campos obrigatórios.",
      });
      return;
    }

    setStatus({ loading: true, success: null, error: null });

    try {
      if (!import.meta.env.VITE_SUPABASE_URL) {
        throw new Error("Configuração do Supabase ausente.");
      }

      // Só as colunas que o público pode preencher (ver migração v2).
      const { error } = await supabase.from("leads").insert({
        full_name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        need: form.service,
        message: form.message.trim() || null,
        source: "landing_bsc",
      });

      if (error) throw error;

      setStatus({
        loading: false,
        success: "Recebemos o seu pedido. Entraremos em contacto brevemente.",
        error: null,
      });

      setForm({
        name: "",
        email: "",
        phone: "",
        service: "Intermediação de Crédito Bancário",
        message: "",
      });
    } catch (error) {
      console.error("Erro detalhado:", error);
      setStatus({
        loading: false,
        success: null,
        error:
          "Não foi possível enviar o pedido. Tente novamente ou contacte-nos via WhatsApp.",
      });
    }
  }

  // ==========================================================
  // WHATSAPP
  // ==========================================================

  const whatsappLink =
    `https://wa.me/${WHATSAPP_NUMBER}?text=` +
    encodeURIComponent("Olá BSC, gostaria de informações sobre " + form.service);

  // ==========================================================
  // SCROLL
  // ==========================================================

  const scrollToSection = (id: string) => {
    setIsMobileMenuOpen(false);
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const revealClass = (id: string) =>
    `transition-all duration-700 ease-out ${
      visibleSections[id]
        ? "opacity-100 translate-y-0"
        : "opacity-0 translate-y-8"
    }`;

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <>
      <style>{`
        @import url('https://fonts.cdnfonts.com/css/coolvetica-2');

        :root,
        [data-theme="dark"] {
          --bsc-bg: 0 0 0;
          --bsc-surface: 10 10 10;
          --bsc-surface-2: 23 23 23;
          --bsc-border: 255 255 255 / 0.06;
          --bsc-border-strong: 255 255 255 / 0.15;
          --bsc-text: 245 245 245;
          --bsc-text-muted: 163 163 163;
          --bsc-text-subtle: 115 115 115;
          --bsc-input-bg: 23 23 23;
          --bsc-input-border: 38 38 38;
          color-scheme: dark;
        }

        [data-theme="light"] {
          --bsc-bg: 250 250 249;
          --bsc-surface: 255 255 255;
          --bsc-surface-2: 245 245 244;
          --bsc-border: 0 0 0 / 0.08;
          --bsc-border-strong: 0 0 0 / 0.14;
          --bsc-text: 23 23 23;
          --bsc-text-muted: 82 82 82;
          --bsc-text-subtle: 115 115 115;
          --bsc-input-bg: 245 245 244;
          --bsc-input-border: 214 211 209;
          color-scheme: light;
        }

        .font-coolvetica {
          font-family: 'Coolvetica', sans-serif;
          font-weight: 400;
        }

        html { scroll-behavior: smooth; }

        .bg-app { background-color: rgb(var(--bsc-bg)); }
        .bg-surface { background-color: rgb(var(--bsc-surface)); }
        .bg-surface-2 { background-color: rgb(var(--bsc-surface-2)); }
        .text-app { color: rgb(var(--bsc-text)); }
        .text-muted { color: rgb(var(--bsc-text-muted)); }
        .text-subtle { color: rgb(var(--bsc-text-subtle)); }
        .border-app { border-color: rgb(var(--bsc-border)); }
        .border-strong { border-color: rgb(var(--bsc-border-strong)); }
        .bg-input { background-color: rgb(var(--bsc-input-bg)); }
        .border-input { border-color: rgb(var(--bsc-input-border)); }

        html, body, .bg-app, .bg-surface, .bg-surface-2,
        .text-app, .text-muted, .text-subtle,
        .border-app, .border-strong, .bg-input, .border-input {
          transition: background-color 350ms ease, color 350ms ease, border-color 350ms ease;
        }

        /* SVG do logo — nunca cortar */
        svg[role="img"] {
          overflow: visible;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }

        /* ============ LOGO — ORBITAL (header / footer) ============ */
        @keyframes spinSlow {
          to { transform: rotate(360deg); }
        }

        /* ============ LOGO — TRACE (splash) ============ */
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

        .hero-floating { animation: float 5s ease-in-out infinite; }
        .text-balance { text-wrap: balance; }

        /* ============ SPLASH SCREEN ============ */
        .bsc-splash {
          position: fixed;
          inset: 0;
          z-index: 200;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #000;
          transition: opacity 600ms ease, visibility 600ms ease;
        }
        .bsc-splash.is-hidden {
          opacity: 0;
          visibility: hidden;
          pointer-events: none;
        }
        .bsc-splash-logo {
          width: 180px;
          height: 180px;
          color: #ffffff;
          animation: splashPulse 2.4s ease-in-out infinite;
        }
        .bsc-splash-bar {
          position: absolute;
          bottom: 18%;
          left: 50%;
          transform: translateX(-50%);
          width: 180px;
          height: 2px;
          background: rgba(255,255,255,0.08);
          border-radius: 999px;
          overflow: hidden;
        }
        .bsc-splash-bar::after {
          content: "";
          position: absolute;
          inset: 0;
          width: 40%;
          background: linear-gradient(90deg, transparent, #ea580c, transparent);
          animation: splashBar 1.1s ease-in-out infinite;
        }
        @keyframes splashPulse {
          0%, 100% { transform: scale(1);    filter: drop-shadow(0 0 20px rgba(234,88,12,0.25)); }
          50%      { transform: scale(1.05); filter: drop-shadow(0 0 40px rgba(234,88,12,0.55)); }
        }
        @keyframes splashBar {
          0%   { transform: translateX(-120%); }
          100% { transform: translateX(320%); }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
          .bsc-splash-logo,
          .bsc-splash-bar::after {
            animation: none !important;
          }
          [style*="spinSlow"],
          [style*="arcTrace"],
          [style*="logoBreathe"],
          [style*="logoSBreathe"],
          [style*="logoCBreathe"] {
            animation: none !important;
          }
        }
      `}</style>

      {/* ====================================================
          SPLASH SCREEN — variante TRACE
      ==================================================== */}

      <div className={`bsc-splash ${!isBooting ? "is-hidden" : ""}`}>
        <BSCLogoTrace animated className="bsc-splash-logo" />
        <div className="bsc-splash-bar" />
      </div>

      <div className="min-h-screen bg-app text-app font-sans text-sm selection:bg-orange-500 selection:text-black">

        {/* ====================================================
            HEADER — logo variante ORBIT
        ==================================================== */}

        <header className="fixed top-0 w-full z-50 bg-app/75 backdrop-blur-2xl border-b border-app">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

            <div
              className="flex items-center gap-2.5 cursor-pointer group"
              onClick={() => scrollToSection("top")}
            >
              <div className="relative w-10 h-10 transition-transform duration-500 group-hover:scale-105">
                <BSCLogoOrbit animated className="w-full h-full text-app" />
              </div>

              <div className="hidden sm:flex flex-col leading-none">
                <span className="font-coolvetica text-xl tracking-tight text-app">
                  BSC
                </span>
                <span className="text-[8px] uppercase tracking-[0.18em] text-subtle mt-0.5">
                  Business Services
                </span>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-7 font-bold text-[11px] uppercase tracking-widest text-muted">

              {NAV_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className={`relative transition-colors ${
                    activeSection === section.id
                      ? "text-orange-500"
                      : "hover:text-orange-500"
                  }`}
                >
                  {section.label}
                  {activeSection === section.id && (
                    <span className="absolute -bottom-2 left-0 right-0 h-px bg-orange-500" />
                  )}
                </button>
              ))}

              <button
                onClick={toggle}
                aria-label={
                  theme === "dark"
                    ? "Activar modo claro"
                    : "Activar modo escuro"
                }
                className="p-2 rounded-xl border border-app bg-surface/60 hover:text-orange-500 hover:border-orange-500/40 transition-all"
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                onClick={() => scrollToSection("contact-anchor")}
                className="group bg-orange-600 text-white px-5 py-2.5 rounded-xl hover:bg-orange-500 transition-all normal-case tracking-normal flex items-center gap-2 shadow-lg shadow-orange-950/20"
              >
                Fale Conosco
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            </nav>

            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={toggle}
                aria-label={
                  theme === "dark"
                    ? "Activar modo claro"
                    : "Activar modo escuro"
                }
                className="p-2 rounded-xl border border-app bg-surface/60 text-app"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="p-2 text-app"
                aria-label="Abrir menu"
              >
                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
              </button>
            </div>
          </div>

          {isMobileMenuOpen && (
            <div className="md:hidden absolute top-16 left-0 w-full bg-app/95 backdrop-blur-2xl border-b border-app p-6 flex flex-col gap-4 animate-[fadeIn_0.2s_ease-out]">

              {NAV_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  onClick={() => scrollToSection(section.id)}
                  className="text-left py-2 font-coolvetica text-xl text-app hover:text-orange-500 transition-colors"
                >
                  {section.label}
                </button>
              ))}

              <button
                onClick={() => scrollToSection("contact-anchor")}
                className="py-3 bg-orange-600 text-white rounded-xl font-bold text-center mt-2"
              >
                Solicitar Consultoria
              </button>
            </div>
          )}
        </header>

        {/* ====================================================
            HERO
        ==================================================== */}

        <section id="top" className="px-3 md:px-4 pt-20">
          <div className="relative max-w-7xl mx-auto min-h-[720px] rounded-[2.5rem] overflow-hidden border border-white/[0.08] bg-black shadow-2xl shadow-black">

            <div className="absolute inset-0 overflow-hidden">
              {HERO_IMAGES.map((image, index) => (
                <div
                  key={image}
                  className={`absolute inset-0 transition-all duration-[1800ms] ease-out ${
                    index === heroSlide
                      ? "opacity-100 scale-100"
                      : "opacity-0 scale-105"
                  }`}
                >
                  <img
                    src={image}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}

              <div className="absolute inset-0 bg-black/10" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute -top-48 -right-24 w-[680px] h-[680px] rounded-full bg-orange-500/[0.08] blur-[160px]" />
              <div className="absolute top-1/3 right-[-12%] w-[420px] h-[420px] rounded-full bg-cyan-500/[0.035] blur-[140px]" />
            </div>

            <div className="relative z-10 min-h-[720px] grid md:grid-cols-2 gap-10 px-6 md:px-14 py-20 md:py-28 items-center">

              <div className="space-y-7 max-w-2xl animate-[fadeUp_0.8s_ease-out]">

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 border border-white/10 text-orange-400 text-xs font-bold backdrop-blur-md">
                  <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                  Portfólio Institucional
                </div>

                <h1 className="font-coolvetica text-4xl md:text-6xl leading-[1.02] tracking-tight text-white text-balance">
                  Consultoria
                  <br />
                  orientada à{" "}
                  <span className="text-orange-500">execução.</span>
                </h1>

                <p className="text-base md:text-lg text-white/75 max-w-md leading-relaxed">
                  Intermediação de crédito bancário, estruturação empresarial e
                  legalização de empresas em Moçambique, com acompanhamento
                  próximo.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 pt-2">

                  <button
                    onClick={() => scrollToSection("contact-anchor")}
                    className="group px-8 py-4 bg-orange-600 text-white rounded-2xl font-bold hover:bg-orange-500 hover:-translate-y-1 transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-3 shadow-xl shadow-orange-950/30"
                  >
                    Solicitar Consultoria
                    <ArrowRight
                      size={18}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </button>

                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="group px-8 py-4 border border-white/15 bg-black/20 backdrop-blur-md rounded-2xl font-bold hover:border-orange-500 hover:text-orange-400 transition-all text-center text-white flex items-center justify-center gap-2"
                  >
                    Falar no WhatsApp
                    <MessageCircle
                      size={17}
                      className="transition-transform group-hover:scale-110"
                    />
                  </a>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-6 md:pl-10 md:border-l md:border-white/15 animate-[fadeUp_1s_ease-out]">

                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                  <span className="text-[10px] uppercase tracking-[0.25em] text-white/60 font-bold">
                    Business Services & Consulting
                  </span>
                </div>

                <div>
                  <p className="font-coolvetica text-3xl md:text-4xl text-white leading-tight">
                    Estrutura para
                    <span className="text-orange-500"> avançar.</span>
                  </p>
                  <p className="text-white/65 leading-relaxed max-w-sm mt-4">
                    Transformamos necessidades empresariais em processos claros,
                    estruturados e executáveis.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {["Estratégia", "Estrutura", "Execução"].map((item, index) => (
                    <span
                      key={item}
                      className={`px-3 py-1.5 rounded-full border text-[10px] uppercase tracking-wider ${
                        index === 1
                          ? "border-cyan-400/20 bg-cyan-400/[0.06] text-cyan-200/70"
                          : "border-white/10 bg-white/5 text-white/65"
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute bottom-7 left-6 md:left-14 z-20 flex items-center gap-2">
              {HERO_IMAGES.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setHeroSlide(index)}
                  aria-label={`Ver imagem ${index + 1}`}
                  className={`h-1 rounded-full transition-all duration-500 ${
                    heroSlide === index
                      ? "w-10 bg-orange-500"
                      : "w-2 bg-white/35 hover:bg-white/65"
                  }`}
                />
              ))}
            </div>

            <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-black/35 backdrop-blur-md grid grid-cols-2 md:grid-cols-4">
              {STATS.map((stat, index) => (
                <div
                  key={stat.label}
                  className="px-6 md:px-10 py-7 border-r border-white/10 last:border-r-0 opacity-0 animate-[fadeUp_0.7s_ease-out_forwards]"
                  style={{ animationDelay: `${0.2 + index * 0.12}s` }}
                >
                  <span className="font-coolvetica text-3xl md:text-4xl text-orange-500">
                    {stat.value}
                  </span>
                  <p className="text-white/50 text-xs mt-1 leading-snug max-w-[160px]">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ====================================================
            PARCEIROS
        ==================================================== */}

        <section className="px-3 md:px-4 mt-6">
          <div className="max-w-7xl mx-auto rounded-[2rem] border border-app bg-surface px-6 md:px-14 py-10 flex flex-col md:flex-row items-center gap-6 md:gap-10">

            <p className="text-subtle text-xs font-bold uppercase tracking-widest text-center md:text-left shrink-0">
              Financiamento via
              <br className="hidden md:block" />
              bancos parceiros
            </p>

            <div className="flex flex-wrap justify-center md:justify-start gap-x-10 gap-y-3 text-muted font-coolvetica text-xl">
              {PARTNERS.map((partner) => (
                <span
                  key={partner}
                  className="hover:text-orange-400 hover:-translate-y-0.5 transition-all duration-300"
                >
                  {partner}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ====================================================
            MAIN
        ==================================================== */}

        <main className="max-w-6xl mx-auto px-6 space-y-40 py-32">

          {/* RESOLVE */}

          <section
            id="resolve"
            data-reveal
            className={`space-y-10 ${revealClass("resolve")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Diagnóstico
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                O que a BSC resolve
              </h2>
              <p className="text-muted mt-3 max-w-xl leading-relaxed">
                Não começamos pela solução. Começamos por compreender o
                problema, organizar a informação e definir o próximo passo.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">

              <div className="bg-surface border border-app rounded-[2rem] p-8 md:p-10 space-y-6 hover:border-strong transition-colors">

                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-neutral-500" />
                  <h3 className="font-coolvetica text-xl text-app">
                    Cenário típico do cliente
                  </h3>
                </div>

                <ul className="space-y-4">
                  {PROBLEMAS.map((problem) => (
                    <li
                      key={problem}
                      className="flex gap-3 text-muted text-sm leading-relaxed"
                    >
                      <span className="w-1.5 h-1.5 mt-2 rounded-full bg-neutral-500 shrink-0" />
                      {problem}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className="relative overflow-hidden border border-orange-500/15 rounded-[2rem] p-8 md:p-10 space-y-6 hover:-translate-y-1 transition-transform duration-500"
                style={{
                  backgroundImage:
                    theme === "light"
                      ? "linear-gradient(135deg, #fff7ed 0%, #ffedd5 40%, #fed7aa 100%)"
                      : "linear-gradient(135deg, #0f0f0f 0%, #0f0f0f 40%, #18120e 100%)",
                }}
              >
                <div className="absolute -right-20 -top-20 w-56 h-56 rounded-full bg-orange-500/10 blur-3xl" />

                <div className="relative flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-orange-500" />
                  <h3
                    className={`font-coolvetica text-xl ${
                      theme === "light" ? "text-neutral-900" : "text-white"
                    }`}
                  >
                    Resposta da BSC
                  </h3>
                </div>

                <ul className="relative space-y-4">
                  {RESPOSTAS.map((response) => (
                    <li
                      key={response}
                      className={`flex gap-3 text-sm leading-relaxed ${
                        theme === "light"
                          ? "text-neutral-800"
                          : "text-white/75"
                      }`}
                    >
                      <CheckCircle
                        size={16}
                        className="text-orange-600 shrink-0 mt-0.5"
                      />
                      {response}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* SERVIÇOS */}

          <section
            id="services"
            data-reveal
            className={`space-y-10 ${revealClass("services")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Competências
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Linhas de Serviço
              </h2>
              <div className="w-16 h-1 bg-orange-600 mt-4 rounded-full" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
              {SERVICES.map((service, index) => {
                const style = SERVICE_STYLES[index % SERVICE_STYLES.length];
                const grade =
                  SERVICE_COLOR_GRADE[index % SERVICE_COLOR_GRADE.length];

                const brightness =
                  theme === "light"
                    ? Math.min(grade.brightness + 0.15, 1)
                    : grade.brightness;

                return (
                  <div
                    key={service.title}
                    onClick={() => setSelectedCardDetail(service)}
                    className="group relative h-56 md:h-72 rounded-2xl md:rounded-[1.5rem] overflow-hidden cursor-pointer shadow-lg shadow-black/40 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-black/60 border border-white/[0.05] hover:border-white/15"
                  >
                    <img
                      src={service.image}
                      alt={service.title}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                      style={{
                        filter: `brightness(${brightness}) contrast(${grade.contrast}) saturate(${grade.saturate})`,
                      }}
                    />

                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500/[0.06] via-transparent to-black/25 mix-blend-overlay pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/10 pointer-events-none" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.30)_100%)] pointer-events-none" />

                    <div
                      className={`absolute -right-16 -top-16 w-40 h-40 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 ${style.glow}`}
                    />

                    <div
                      className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent ${style.line} to-transparent opacity-70`}
                    />

                    <div className="relative h-full flex flex-col justify-between p-4 md:p-5 text-white">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${style.dot}`}
                        />
                        <span className="font-coolvetica text-2xl md:text-3xl text-white/30 leading-none ml-auto group-hover:text-white/70 transition-colors">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-coolvetica text-base md:text-lg leading-tight max-w-[95%]">
                          {service.title}
                        </h3>

                        <div className="hidden md:flex items-end justify-between gap-3 mt-2">
                          <p className="text-[11px] text-white/65 max-w-[85%] leading-snug opacity-0 group-hover:opacity-100 transition-opacity duration-500 line-clamp-2">
                            {service.desc}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 mt-2.5 text-[9px] uppercase tracking-widest text-white/50 group-hover:text-white transition-colors">
                          Explorar
                          <ArrowRight
                            size={11}
                            className="transition-transform group-hover:translate-x-1"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* PROCESSO */}

          <section
            id="process"
            data-reveal
            className={`space-y-12 ${revealClass("process")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Método
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Modelo de Trabalho
              </h2>
              <div className="w-16 h-1 bg-orange-600 mt-4 rounded-full" />
            </div>

            <div className="relative grid grid-cols-1 md:grid-cols-5 gap-5 md:gap-6">
              <div className="hidden md:block absolute left-5 right-5 top-5 h-px bg-gradient-to-r from-neutral-800 via-orange-500/20 to-neutral-800" />

              {PROCESS_STEPS.map((step) => (
                <div key={step.n} className="relative space-y-4">
                  <div
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-coolvetica text-white border-4 border-app transition-transform duration-300 hover:scale-110 ${
                      step.n === 2
                        ? "bg-orange-600"
                        : step.n === 4
                        ? "bg-amber-500"
                        : "bg-neutral-800"
                    }`}
                  >
                    {step.n}
                  </div>

                  <div className="bg-surface border border-app rounded-2xl p-6 h-full hover:border-orange-500/40 hover:-translate-y-1 transition-all duration-300">
                    <h3 className="font-coolvetica text-lg text-app">
                      {step.title}
                    </h3>
                    <p className="text-muted text-xs mt-2 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CASOS */}

          <section
            id="cases"
            data-reveal
            className={`space-y-12 ${revealClass("cases")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Experiência
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Casos de Intervenção
              </h2>
              <p className="text-muted mt-3">
                Exemplos de contextos em que a estruturação fez diferença.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CASES.map((item, index) => (
                <div
                  key={item.title}
                  className="relative overflow-hidden p-8 bg-surface rounded-[2rem] border border-app hover:border-orange-500/40 transition-all duration-500 group hover:-translate-y-1"
                >
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-3xl ${
                      index % 2 === 0
                        ? "bg-orange-500/[0.04]"
                        : "bg-cyan-500/[0.03]"
                    }`}
                  />

                  <span
                    className={`relative text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                      index % 2 === 0
                        ? "bg-orange-500/10 text-orange-500"
                        : "bg-cyan-400/[0.08] text-cyan-500 dark:text-cyan-300/70"
                    }`}
                  >
                    {item.tag}
                  </span>

                  <h3 className="relative font-coolvetica text-xl mt-4 mb-3 text-app group-hover:text-orange-500 transition-colors">
                    {item.title}
                  </h3>

                  <p className="relative text-muted text-xs leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* VISÃO MISSÃO VALORES */}

          <section
            data-reveal
            id="vision"
            className={`space-y-12 ${revealClass("vision")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Identidade
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Visão, Missão e Valores
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-surface-2 rounded-[2rem] p-8 space-y-4 hover:-translate-y-1 transition-transform duration-300 border border-app">
                <span className="text-[10px] uppercase tracking-widest text-subtle">
                  01
                </span>
                <h3 className="font-coolvetica text-xl text-app">Visão</h3>
                <p className="text-muted text-sm leading-relaxed">
                  Ajudar empresas e profissionais a ganhar capacidade de
                  execução, produtividade e formalização.
                </p>
              </div>

              <div className="relative overflow-hidden bg-gradient-to-br from-orange-600 via-orange-600 to-[#9a3100] rounded-[2rem] p-8 space-y-4 hover:-translate-y-1 transition-transform duration-300">
                <div className="absolute -right-16 -top-16 w-40 h-40 rounded-full bg-white/10 blur-3xl" />
                <span className="relative text-[10px] uppercase tracking-widest text-white/60">
                  02
                </span>
                <h3 className="relative font-coolvetica text-xl text-white">
                  Missão
                </h3>
                <p className="relative text-white/90 text-sm leading-relaxed">
                  Transformar necessidades empresariais em soluções claras,
                  estruturadas e accionáveis, com acompanhamento próximo e
                  responsabilidade de entrega.
                </p>
              </div>

              <div className="bg-surface border border-app rounded-[2rem] p-8 space-y-4 hover:border-orange-500/40 transition-colors">
                <span className="text-[10px] uppercase tracking-widest text-subtle">
                  03
                </span>
                <h3 className="font-coolvetica text-xl text-app">Valores</h3>
                <ul className="space-y-3">
                  {VALUES.map((value) => (
                    <li
                      key={value}
                      className="flex items-center gap-3 text-muted text-sm"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
                      {value}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* PORQUÊ BSC */}

          <section
            data-reveal
            id="why"
            className={`space-y-12 ${revealClass("why")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Diferencial
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Porquê a BSC
              </h2>
            </div>

            <div className="grid md:grid-cols-2 gap-5 md:gap-6">
              {WHY_BSC.map((item, index) => (
                <div
                  key={item.title}
                  className={`group bg-surface rounded-r-2xl p-7 border-t border-r border-b border-app hover:bg-surface-2 transition-colors duration-300 ${
                    index === WHY_BSC.length - 1
                      ? "md:col-span-2 md:max-w-[50%]"
                      : ""
                  }`}
                  style={{
                    borderLeftWidth: "2px",
                    borderLeftColor:
                      index === 2
                        ? "rgba(34,211,238,0.7)"
                        : "rgb(234,88,12)",
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="font-coolvetica text-lg text-app">
                      {item.title}
                    </h3>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 mt-2 ${
                        index === 2
                          ? "bg-cyan-400"
                          : index === 1
                          ? "bg-amber-400"
                          : "bg-orange-500"
                      }`}
                    />
                  </div>
                  <p className="text-muted text-xs mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* EQUIPA */}

          <section
            id="team"
            data-reveal
            className={`space-y-12 ${revealClass("team")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Pessoas
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Comité Executivo
              </h2>
              <p className="text-muted mt-3">
                Uma equipa multidisciplinar orientada à execução e ao resultado
                do cliente.
              </p>
            </div>

            <div className="relative overflow-hidden max-w-sm mx-auto bg-gradient-to-br from-orange-600 to-[#8f2d00] rounded-[2rem] p-7 text-center hover:-translate-y-1 transition-transform duration-300">
              <div className="absolute -right-16 -top-16 w-40 h-40 rounded-full bg-white/10 blur-3xl" />

              <div className="relative">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-black/15 border border-white/10 flex items-center justify-center mb-5">
                  <span className="font-coolvetica text-3xl text-white">A</span>
                </div>
                <h3 className="font-coolvetica text-2xl text-white">
                  Augusta Guirrugo Matuele
                </h3>
                <p className="text-white/75 text-xs font-bold uppercase tracking-widest mt-1">
                  PCA
                </p>
                <p className="text-white/85 text-xs mt-3 leading-relaxed">
                  Gestão estratégica e liderança operacional da BSC.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-6">
              {TEAM.map((member) => (
                <div
                  key={member.name}
                  className="bg-surface border border-app rounded-2xl p-6 text-center space-y-3 hover:border-orange-500/40 hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="w-12 h-12 mx-auto rounded-full bg-surface-2 border border-app flex items-center justify-center">
                    <span className="font-coolvetica text-lg text-orange-500">
                      {member.name.charAt(0)}
                    </span>
                  </div>

                  <h4 className="font-coolvetica text-base text-app leading-tight">
                    {member.name}
                  </h4>

                  <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-orange-500 bg-orange-500/10 px-2 py-1 rounded-full">
                    {member.role}
                  </span>

                  <p className="text-subtle text-[11px] leading-relaxed">
                    {member.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ */}

          <section
            data-reveal
            id="faq"
            className={`space-y-8 ${revealClass("faq")}`}
          >
            <div>
              <span className="text-[10px] uppercase tracking-[0.25em] text-orange-500 font-bold">
                Esclarecimentos
              </span>
              <h2 className="font-coolvetica text-3xl md:text-4xl text-app mt-2">
                Perguntas Frequentes
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((faq, index) => (
                <div
                  key={faq.q}
                  className="bg-surface border border-app rounded-2xl overflow-hidden hover:border-strong transition-colors"
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="w-full flex items-center justify-between px-6 py-5 text-left"
                  >
                    <span className="font-bold text-app text-sm pr-6">
                      {faq.q}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`text-orange-500 shrink-0 transition-transform duration-300 ${
                        openFaq === index ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      openFaq === index
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-6 pb-5 text-muted text-sm leading-relaxed">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CONTACTO */}

          <div
            id="contact-anchor"
            data-reveal
            className={`scroll-mt-24 ${revealClass("contact-anchor")}`}
          >
            <section className="relative overflow-hidden bg-[#f3f1ed] text-black p-8 md:p-16 rounded-[3rem] grid md:grid-cols-2 gap-12">
              <div className="absolute -right-32 -top-32 w-96 h-96 rounded-full bg-orange-500/10 blur-3xl pointer-events-none" />

              <div className="relative space-y-8">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.25em] text-orange-700 font-bold">
                    Próximo passo
                  </span>
                  <h2 className="font-coolvetica text-3xl md:text-5xl text-black mt-3 leading-[1.02] max-w-lg">
                    Vamos estruturar o próximo passo do seu negócio.
                  </h2>
                  <p className="text-neutral-600 mt-5 max-w-sm leading-relaxed">
                    Conte-nos brevemente o que precisa. Analisamos o contexto e
                    indicamos o caminho mais adequado.
                  </p>
                </div>

                <div className="space-y-4 text-sm font-medium">
                  <div className="flex items-center gap-4 p-4 bg-white/70 rounded-2xl border border-black/[0.06] hover:border-orange-500/40 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600">
                      <MapPin size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                        Localização
                      </p>
                      <p className="text-black font-bold">
                        Matola-Fomento, próximo ao Comando Provincial
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white/70 rounded-2xl border border-black/[0.06] hover:border-orange-500/40 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600">
                      <Phone size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                        Telefone
                      </p>
                      <p className="text-black font-bold">
                        +258 84 550 9956 · +258 82 600 1010
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-white/70 rounded-2xl border border-black/[0.06] hover:border-orange-500/40 transition-colors">
                    <div className="w-10 h-10 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-600">
                      <Mail size={18} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-500">
                        Email
                      </p>
                      <p className="text-black font-bold break-all">
                        businesserviceconsulting@gmail.com
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleSubmit}
                className="relative space-y-4 bg-black p-6 md:p-8 rounded-[2rem] border border-black/[0.08] shadow-2xl shadow-black/10"
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="text-white font-coolvetica text-xl">
                      Fale com a BSC
                    </p>
                    <p className="text-neutral-500 text-xs mt-1">
                      Os campos essenciais são marcados no formulário.
                    </p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-500 ml-2">
                      NOME
                    </label>
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="Seu nome"
                      className="w-full p-4 rounded-xl bg-neutral-900 text-white border border-neutral-800 outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600 transition-all"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-500 ml-2">
                      WHATSAPP
                    </label>
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+258 ..."
                      className="w-full p-4 rounded-xl bg-neutral-900 text-white border border-neutral-800 outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600 transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-500 ml-2">
                    EMAIL
                    <span className="text-neutral-700 ml-1">OPCIONAL</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="email@exemplo.com"
                    className="w-full p-4 rounded-xl bg-neutral-900 text-white border border-neutral-800 outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-500 ml-2">
                    INTERESSE
                  </label>
                  <select
                    name="service"
                    value={form.service}
                    onChange={handleChange}
                    className="w-full p-4 rounded-xl bg-neutral-900 text-white border border-neutral-800 outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600 transition-all cursor-pointer"
                  >
                    {SERVICES.map((service) => (
                      <option key={service.title}>{service.title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-500 ml-2">
                    MENSAGEM
                    <span className="text-neutral-700 ml-1">OPCIONAL</span>
                  </label>
                  <textarea
                    name="message"
                    rows={3}
                    value={form.message}
                    onChange={handleChange}
                    placeholder="Conte-nos brevemente o que precisa..."
                    className="w-full p-4 rounded-xl bg-neutral-900 text-white border border-neutral-800 outline-none focus:border-orange-600 focus:ring-1 focus:ring-orange-600 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status.loading}
                  className="group w-full py-4 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-500 hover:-translate-y-0.5 transition-all duration-300 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {status.loading ? (
                    <span className="animate-pulse">Enviando...</span>
                  ) : (
                    <>
                      Enviar Solicitação
                      <ArrowRight
                        size={18}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>

                {status.success && (
                  <div className="p-4 bg-green-500/10 text-green-500 rounded-xl text-center text-xs font-bold flex items-center justify-center gap-2 animate-[fadeIn_0.3s_ease-out]">
                    <CheckCircle size={16} />
                    {status.success}
                  </div>
                )}

                {status.error && (
                  <div className="p-4 bg-red-500/10 text-red-500 rounded-xl text-center text-xs font-bold animate-[fadeIn_0.3s_ease-out]">
                    {status.error}
                  </div>
                )}
              </form>
            </section>
          </div>
        </main>

        {/* ====================================================
            FOOTER — logo variante ORBIT
        ==================================================== */}

        <footer className="bg-surface pt-16 pb-8 border-t border-app">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8">
                  <BSCLogoOrbit animated className="w-full h-full text-app" />
                </div>
                <span className="font-coolvetica text-lg tracking-tight text-app">
                  BSC
                </span>
              </div>
              <p className="text-subtle text-xs leading-relaxed">
                Business Services & Consulting.
                <br />
                Consultoria e estruturação empresarial em Moçambique.
              </p>
            </div>

            {[
              {
                title: "Serviços",
                links: [
                  "Intermediação de Crédito",
                  "Legalização",
                  "Estruturação de Projectos",
                  "Capacitação",
                ],
              },
              {
                title: "Empresa",
                links: [
                  "Visão e Missão",
                  "Comité Executivo",
                  "Casos de Intervenção",
                ],
              },
              {
                title: "Contacto",
                links: [
                  "+258 84 550 9956",
                  "+258 82 600 1010",
                  "businesserviceconsulting@gmail.com",
                ],
              },
            ].map((column) => (
              <div key={column.title}>
                <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-orange-500 mb-6">
                  {column.title}
                </h4>
                <ul className="text-subtle text-xs space-y-3">
                  {column.links.map((link) => (
                    <li
                      key={link}
                      className="hover:text-muted transition-colors"
                    >
                      {link}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="max-w-6xl mx-auto px-6 pt-8 border-t border-app text-center text-[10px] text-subtle">
            {new Date().getFullYear()} BSC - Business Services & Consulting.
            Matola-Fomento, Moçambique.
          </div>
        </footer>

        {/* ====================================================
            WHATSAPP FLUTUANTE
        ==================================================== */}

        <a
          href={whatsappLink}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-6 right-6 z-40 group"
          aria-label="Falar no WhatsApp"
        >
          <div className="absolute inset-0 rounded-full bg-orange-500/25 blur-xl group-hover:bg-orange-500/45 transition-all" />
          <div className="relative w-14 h-14 rounded-full bg-orange-600 border border-orange-400/30 shadow-xl shadow-black/50 flex items-center justify-center text-white transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-1">
            <MessageCircle size={23} />
          </div>
        </a>

        {/* ====================================================
            MODAL SERVIÇO
        ==================================================== */}

        {selectedCardDetail && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]"
            onClick={() => setSelectedCardDetail(null)}
          >
            <div
              className="bg-surface w-full max-w-lg rounded-[2.5rem] overflow-hidden border border-app relative shadow-2xl shadow-black/60 animate-[fadeUp_0.3s_ease-out]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="relative h-52">
                <img
                  src={selectedCardDetail.image}
                  className="w-full h-full object-cover"
                  alt={selectedCardDetail.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
                <button
                  onClick={() => setSelectedCardDetail(null)}
                  className="absolute top-4 right-4 p-2 bg-black/40 hover:bg-black/70 text-white rounded-full transition-all hover:rotate-90 border border-white/10"
                  aria-label="Fechar"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-8 space-y-6 -mt-12 relative z-10">
                <div>
                  <span className="text-[10px] uppercase tracking-widest text-orange-500 font-bold">
                    Linha de Serviço
                  </span>
                  <h3 className="font-coolvetica text-3xl text-app mt-2 leading-tight">
                    {selectedCardDetail.title}
                  </h3>
                  <div className="w-12 h-1 bg-orange-600 mt-3 rounded-full" />
                </div>

                <p className="text-muted text-sm leading-relaxed">
                  {selectedCardDetail.desc}
                </p>

                <button
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      service: selectedCardDetail.title,
                    }));
                    setSelectedCardDetail(null);
                    scrollToSection("contact-anchor");
                  }}
                  className="group w-full py-4 bg-orange-600 text-white rounded-xl font-bold hover:bg-orange-500 transition-all flex items-center justify-center gap-2"
                >
                  Solicitar este Serviço
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}