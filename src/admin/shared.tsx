import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

/* =========================================================
   PAINEL — utilitários partilhados
========================================================= */

export type LeadStatus = "new" | "contacted" | "converted" | "closed";
export type LeadPriority = "low" | "medium" | "high" | "urgent";

export interface Lead {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  need: string | null;
  message: string | null;
  source: string;
  net_salary: number | null;
  profession: string | null;
  employer: string | null;
  profile_tag: string | null;
  priority: LeadPriority;
  status: LeadStatus;
  notes: string | null;
  promoter_id: string | null;
  bank: string | null;
  simulation: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "editor" | "promoter";
  phone: string | null;
  active: boolean;
  created_at: string;
}

export const STATUS: Record<LeadStatus, { label: string; cls: string }> = {
  new: { label: "Novo", cls: "is-new" },
  contacted: { label: "Contactado", cls: "is-contacted" },
  converted: { label: "Convertido", cls: "is-converted" },
  closed: { label: "Fechado", cls: "is-closed" },
};

export const PRIORITY: Record<LeadPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export const BANK_NAMES: Record<string, string> = {
  atlantico: "Atlântico",
  absa: "ABSA",
  fcb: "FCB",
  fdh: "FDH",
};

export const ROLE_LABEL: Record<TeamMember["role"], string> = {
  admin: "Administrador",
  editor: "Editor",
  promoter: "Promotor",
};

export const fmtMT = (n: unknown, dec = 0) =>
  typeof n === "number" && Number.isFinite(n)
    ? `${n.toLocaleString("pt-PT", { minimumFractionDigits: dec, maximumFractionDigits: dec })} MT`
    : "—";

export const fmtPct = (n: unknown, dec = 2) =>
  typeof n === "number" && Number.isFinite(n) ? `${(n * 100).toLocaleString("pt-PT", { maximumFractionDigits: dec })}%` : "—";

export function fmtDate(iso: string, withTime = true) {
  const d = new Date(iso);
  return d.toLocaleString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 86400 * 30) return `há ${Math.floor(s / 86400)} d`;
  return fmtDate(iso, false);
}

export const whatsapp = (phone: string, name?: string) =>
  `https://wa.me/${phone.replace(/\D/g, "").replace(/^(?!258)(8\d{8})$/, "258$1")}?text=${encodeURIComponent(
    `Olá${name ? " " + name.split(" ")[0] : ""}, fala a BSC — Business Services & Consulting.`
  )}`;

/** Lista da equipa (só o admin vê todos; os outros vêem apenas o próprio perfil) */
export function useTeam() {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, phone, active, created_at")
      .order("created_at", { ascending: true });
    setTeam((data as TeamMember[]) ?? []);
    setLoading(false);
  };
  useEffect(() => {
    reload();
  }, []);
  return { team, loading, reload };
}

/* Pequenos componentes visuais */

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="adm-empty">
      <p className="adm-empty-title">{title}</p>
      {children && <div className="t-small">{children}</div>}
    </div>
  );
}

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="adm-page-head">
      <div>
        <p className="t-eyebrow is-accent">{eyebrow}</p>
        <h1 className="t-heading">{title}</h1>
      </div>
      {children && <div className="adm-page-actions">{children}</div>}
    </header>
  );
}

export function Toast({ msg, kind = "ok", onDone }: { msg: string; kind?: "ok" | "err"; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div className={`adm-toast is-${kind}`} role="status">
      {msg}
    </div>
  );
}
