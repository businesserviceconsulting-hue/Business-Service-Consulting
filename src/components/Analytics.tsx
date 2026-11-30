import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import {
  supabase,
  type Lead,
} from "../lib/supabase";

interface NeedStats {
  need: string;
  new: number;
  contacted: number;
  converted: number;
  closed: number;
}

interface TimelineStats {
  date: string;
  leads: number;
  converted: number;
}

export default function Analytics() {
  const [leads, setLeads] =
    useState<Lead[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [period, setPeriod] =
    useState<"7" | "30" | "90">("30");

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    setLoading(true);

    try {
      const { data, error } =
        await supabase
          .from("leads")
          .select("*")
          .order("created_at", {
            ascending: true,
          });

      if (error) throw error;

      setLeads(
        (data || []) as Lead[]
      );
    } catch (error) {
      console.error(
        "Erro ao carregar analytics:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredLeads = useMemo(() => {
    const days = Number(period);

    const limit = new Date();

    limit.setDate(
      limit.getDate() - days
    );

    return leads.filter(
      (lead) =>
        new Date(
          lead.created_at
        ) >= limit
    );
  }, [leads, period]);

  const needData = useMemo(() => {
    const grouped: Record<
      string,
      NeedStats
    > = {};

    filteredLeads.forEach((lead) => {
      const need =
        lead.need?.trim() ||
        "Não especificada";

      if (!grouped[need]) {
        grouped[need] = {
          need,
          new: 0,
          contacted: 0,
          converted: 0,
          closed: 0,
        };
      }

      if (
        lead.status === "new" ||
        lead.status === "contacted" ||
        lead.status === "converted" ||
        lead.status === "closed"
      ) {
        grouped[need][
          lead.status
        ]++;
      }
    });

    return Object.values(
      grouped
    ).sort(
      (a, b) =>
        b.new +
        b.contacted +
        b.converted +
        b.closed -
        (a.new +
          a.contacted +
          a.converted +
          a.closed)
    );
  }, [filteredLeads]);

  const timelineData = useMemo(() => {
    const grouped: Record<
      string,
      TimelineStats
    > = {};

    filteredLeads.forEach((lead) => {
      const date = new Date(
        lead.created_at
      ).toLocaleDateString(
        "pt-MZ",
        {
          day: "2-digit",
          month: "2-digit",
        }
      );

      if (!grouped[date]) {
        grouped[date] = {
          date,
          leads: 0,
          converted: 0,
        };
      }

      grouped[date].leads++;

      if (
        lead.status === "converted"
      ) {
        grouped[date].converted++;
      }
    });

    return Object.values(
      grouped
    );
  }, [filteredLeads]);

  if (loading) {
    return (
      <div className="p-10 text-center text-white/30">
        Carregando análises...
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* HEADER */}

      <div className="
        flex
        flex-col
        md:flex-row
        md:items-center
        justify-between
        gap-3
      ">

        <div>
          <h2 className="text-lg font-semibold">
            Analytics
          </h2>

          <p className="text-xs text-white/30 mt-1">
            Desempenho comercial dos leads.
          </p>
        </div>

        <select
          value={period}
          onChange={(e) =>
            setPeriod(
              e.target.value as
                | "7"
                | "30"
                | "90"
            )
          }
          className="
            border
            border-white/[0.07]
            rounded-xl
            px-3
            py-2
            bg-white/[0.035]
            text-xs
            text-white/60
            outline-none
          "
        >
          <option
            value="7"
            className="bg-[#101722]"
          >
            Últimos 7 dias
          </option>

          <option
            value="30"
            className="bg-[#101722]"
          >
            Últimos 30 dias
          </option>

          <option
            value="90"
            className="bg-[#101722]"
          >
            Últimos 90 dias
          </option>
        </select>

      </div>

      {!filteredLeads.length ? (
        <div className="
          rounded-2xl
          border
          border-white/[0.06]
          bg-white/[0.02]
          p-10
          text-center
          text-white/25
          text-xs
        ">
          Não existem dados para este período.
        </div>
      ) : (
        <>

          {/* EVOLUTION */}

          <div className="
            rounded-2xl
            border
            border-white/[0.06]
            bg-white/[0.02]
            p-5
          ">

            <h3 className="text-sm font-medium mb-5">
              Evolução dos Leads
            </h3>

            <div className="h-72">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <LineChart
                  data={timelineData}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />

                  <XAxis
                    dataKey="date"
                    tick={{
                      fill: "rgba(255,255,255,0.3)",
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fill: "rgba(255,255,255,0.3)",
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background:
                        "#111827",
                      border:
                        "1px solid rgba(255,255,255,0.08)",
                      borderRadius:
                        "12px",
                      color: "#fff",
                      fontSize:
                        "11px",
                    }}
                  />

                  <Line
                    type="monotone"
                    dataKey="leads"
                    stroke="#f97316"
                    strokeWidth={2}
                    dot={false}
                    name="Leads"
                  />

                  <Line
                    type="monotone"
                    dataKey="converted"
                    stroke="#34d399"
                    strokeWidth={2}
                    dot={false}
                    name="Convertidos"
                  />

                </LineChart>
              </ResponsiveContainer>

            </div>
          </div>

          {/* NEED */}

          <div className="
            rounded-2xl
            border
            border-white/[0.06]
            bg-white/[0.02]
            p-5
          ">

            <h3 className="text-sm font-medium mb-5">
              Leads por Necessidade
            </h3>

            <div className="h-80">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <BarChart
                  data={needData}
                  margin={{
                    left: 0,
                    right: 10,
                    top: 5,
                    bottom: 5,
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.05)"
                  />

                  <XAxis
                    dataKey="need"
                    tick={{
                      fill: "rgba(255,255,255,0.3)",
                      fontSize: 9,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    tick={{
                      fill: "rgba(255,255,255,0.3)",
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background:
                        "#111827",
                      border:
                        "1px solid rgba(255,255,255,0.08)",
                      borderRadius:
                        "12px",
                      color: "#fff",
                      fontSize:
                        "11px",
                    }}
                  />

                  <Bar
                    dataKey="new"
                    stackId="a"
                    fill="#f97316"
                    name="Novos"
                  />

                  <Bar
                    dataKey="contacted"
                    stackId="a"
                    fill="#facc15"
                    name="Contactados"
                  />

                  <Bar
                    dataKey="converted"
                    stackId="a"
                    fill="#34d399"
                    name="Convertidos"
                  />

                  <Bar
                    dataKey="closed"
                    stackId="a"
                    fill="#6b7280"
                    name="Fechados"
                  />

                </BarChart>
              </ResponsiveContainer>

            </div>
          </div>

        </>
      )}
    </div>
  );
}