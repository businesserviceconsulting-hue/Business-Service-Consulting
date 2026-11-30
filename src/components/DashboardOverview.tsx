import { useMemo } from "react";
import {
  Users,
  TrendingUp,
  CheckCircle,
  Clock3,
  ArrowUpRight,
} from "lucide-react";

import type { Lead } from "../lib/supabase";

interface DashboardOverviewProps {
  leads: Lead[];
  loading: boolean;
  onRefresh: () => void;
}

export default function DashboardOverview({
  leads,
  loading,
  onRefresh,
}: DashboardOverviewProps) {
  const stats = useMemo(() => {
    const total = leads.length;

    const newLeads = leads.filter(
      (lead) => lead.status === "new"
    ).length;

    const contacted = leads.filter(
      (lead) => lead.status === "contacted"
    ).length;

    const converted = leads.filter(
      (lead) => lead.status === "converted"
    ).length;

    const conversion =
      total > 0
        ? Math.round((converted / total) * 100)
        : 0;

    return {
      total,
      newLeads,
      contacted,
      converted,
      conversion,
    };
  }, [leads]);

  const statCards = [
    {
      title: "Total de Leads",
      value: stats.total,
      icon: Users,
      description: "Todos os contactos",
      accent: "orange",
    },
    {
      title: "Novos",
      value: stats.newLeads,
      icon: Clock3,
      description: "Aguardam contacto",
      accent: "cyan",
    },
    {
      title: "Contactados",
      value: stats.contacted,
      icon: TrendingUp,
      description: "Em acompanhamento",
      accent: "purple",
    },
    {
      title: "Convertidos",
      value: stats.converted,
      icon: CheckCircle,
      description: "Resultados gerados",
      accent: "green",
    },
  ];

  return (
    <div className="space-y-3">
      {/* INTRO */}

      <section className="mb-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-orange-400/80 font-medium mb-2">
              ACTIVIDADE COMERCIAL
            </p>

            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Visão geral dos leads
            </h2>

            <p className="text-sm text-white/35 mt-2">
              Acompanhe o movimento comercial e os principais resultados.
            </p>
          </div>

          <button
            onClick={onRefresh}
            className="self-start sm:self-auto flex items-center gap-2 text-xs text-white/45 hover:text-white transition"
          >
            Actualizar
            <ArrowUpRight size={14} />
          </button>
        </div>
      </section>

      {/* STAT CARDS */}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="
                group
                relative
                overflow-hidden
                rounded-2xl
                border border-white/[0.07]
                bg-[#101722]/80
                backdrop-blur-xl
                p-5
                transition
                hover:border-white/[0.12]
                hover:-translate-y-0.5
              "
            >
              <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-orange-500/[0.035] blur-2xl" />

              <div className="relative">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.045] border border-white/[0.06] flex items-center justify-center">
                    <Icon
                      size={17}
                      className={
                        card.accent === "orange"
                          ? "text-orange-400"
                          : card.accent === "cyan"
                          ? "text-cyan-400"
                          : card.accent === "purple"
                          ? "text-purple-400"
                          : "text-emerald-400"
                      }
                    />
                  </div>

                  <ArrowUpRight
                    size={15}
                    className="text-white/20 group-hover:text-white/40 transition"
                  />
                </div>

                <div className="mt-5">
                  <p className="text-[11px] text-white/35">
                    {card.title}
                  </p>

                  <p className="text-3xl font-semibold tracking-tight mt-1">
                    {loading ? "—" : card.value}
                  </p>

                  <p className="text-[10px] text-white/25 mt-1.5">
                    {card.description}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* CONVERSION + SUMMARY */}

      <section className="grid lg:grid-cols-[1.5fr_1fr] gap-3">
        {/* CONVERSION */}

        <div className="relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[#101722]/80 backdrop-blur-xl p-6">
          <div className="absolute right-0 top-0 w-64 h-64 bg-orange-500/[0.06] blur-[80px] rounded-full" />

          <div className="relative">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-white/35">
                  PERFORMANCE
                </p>

                <h3 className="text-sm font-medium mt-1">
                  Taxa de conversão
                </h3>
              </div>

              <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/10 flex items-center justify-center">
                <TrendingUp
                  size={17}
                  className="text-orange-400"
                />
              </div>
            </div>

            <div className="mt-7 flex items-end gap-3">
              <p className="text-5xl font-semibold tracking-tight">
                {stats.conversion}%
              </p>

              <span className="mb-2 text-[11px] text-emerald-400 flex items-center gap-1">
                <TrendingUp size={12} />
                conversão
              </span>
            </div>

            <div className="mt-6">
              <div className="flex justify-between text-[10px] text-white/25 mb-2">
                <span>Conversão actual</span>
                <span>{stats.conversion}%</span>
              </div>

              <div className="h-2 rounded-full bg-white/[0.05] overflow-hidden">
                <div
                  className="
                    h-full
                    rounded-full
                    bg-gradient-to-r
                    from-orange-500
                    to-pink-500
                    transition-all
                    duration-700
                  "
                  style={{
                    width: `${stats.conversion}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SUMMARY */}

        <div className="rounded-2xl border border-white/[0.07] bg-[#101722]/80 backdrop-blur-xl p-6">
          <p className="text-xs text-white/35">RESUMO</p>

          <h3 className="text-sm font-medium mt-1">
            Estado da operação
          </h3>

          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-orange-400" />
                <span className="text-xs text-white/50">
                  Novos
                </span>
              </div>

              <span className="text-sm font-medium">
                {stats.newLeads}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-cyan-400" />
                <span className="text-xs text-white/50">
                  Contactados
                </span>
              </div>

              <span className="text-sm font-medium">
                {stats.contacted}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-xs text-white/50">
                  Convertidos
                </span>
              </div>

              <span className="text-sm font-medium">
                {stats.converted}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}