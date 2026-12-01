import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { BANK_NAMES, Empty, PageHead, STATUS, timeAgo, type LeadStatus } from "./shared";

interface Row {
  id: string;
  full_name: string;
  need: string | null;
  source: string;
  status: LeadStatus;
  bank: string | null;
  created_at: string;
}

const DAY = 86_400_000;

export default function Overview() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const since = new Date(Date.now() - 90 * DAY).toISOString();
    supabase
      .from("leads")
      .select("id, full_name, need, source, status, bank, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000)
      .then(({ data, error }) => {
        if (error) setErr("Não foi possível carregar os pedidos.");
        setRows((data as Row[]) ?? []);
      });
  }, []);

  const s = useMemo(() => {
    const r = rows ?? [];
    const now = Date.now();
    const last30 = r.filter((x) => now - new Date(x.created_at).getTime() < 30 * DAY);
    const prev30 = r.filter((x) => {
      const age = now - new Date(x.created_at).getTime();
      return age >= 30 * DAY && age < 60 * DAY;
    });
    const novos = r.filter((x) => x.status === "new").length;
    const conv = last30.filter((x) => x.status === "converted").length;
    const sims = last30.filter((x) => x.source === "simulador").length;

    const byBank: Record<string, number> = {};
    last30.forEach((x) => {
      if (x.bank) byBank[x.bank] = (byBank[x.bank] ?? 0) + 1;
    });
    const byNeed: Record<string, number> = {};
    last30.forEach((x) => {
      const k = x.need || "Outro";
      byNeed[k] = (byNeed[k] ?? 0) + 1;
    });
    const byStatus: Record<string, number> = { new: 0, contacted: 0, converted: 0, closed: 0 };
    last30.forEach((x) => (byStatus[x.status] += 1));

    const delta = prev30.length ? Math.round(((last30.length - prev30.length) / prev30.length) * 100) : null;
    return { last30: last30.length, delta, novos, conv, convPct: last30.length ? Math.round((conv / last30.length) * 100) : 0, sims, byBank, byNeed, byStatus };
  }, [rows]);

  const hello = (() => {
    const h = new Date().getHours();
    return h < 12 ? "Bom dia" : h < 19 ? "Boa tarde" : "Boa noite";
  })();
  const first = profile?.fullName?.split(" ")[0];

  return (
    <div className="adm-enter">
      <PageHead eyebrow={new Date().toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" })} title={`${hello}${first ? ", " + first : ""}`}>
        <Link to="/admin/pedidos" className="adm-btn is-primary">
          Ver pedidos <ArrowRight />
        </Link>
      </PageHead>

      {err && <p className="adm-err" style={{ marginBottom: 16 }}>{err}</p>}

      <div className="adm-grid adm-kpis">
        <div className="adm-kpi is-fire">
          <p>Por tratar</p>
          <strong>{rows ? s.novos : "—"}</strong>
          <small>pedidos com estado “Novo”</small>
        </div>
        <div className="adm-kpi">
          <p>Pedidos · 30 dias</p>
          <strong>{rows ? s.last30 : "—"}</strong>
          <small>{s.delta === null ? "sem dados do mês anterior" : `${s.delta >= 0 ? "+" : ""}${s.delta}% face aos 30 dias anteriores`}</small>
        </div>
        <div className="adm-kpi">
          <p>Do simulador</p>
          <strong>{rows ? s.sims : "—"}</strong>
          <small>clientes que simularam e pediram contacto</small>
        </div>
        <div className="adm-kpi">
          <p>Conversão</p>
          <strong>{rows ? `${s.convPct}%` : "—"}</strong>
          <small>{s.conv} convertidos nos últimos 30 dias</small>
        </div>
      </div>

      <div className="adm-grid adm-two" style={{ marginTop: 16 }}>
        <section className="adm-box">
          <div className="adm-box-head">
            <h2>Pedidos recentes</h2>
            <Link to="/admin/pedidos" className="adm-btn is-ghost is-sm">
              Todos <ArrowRight />
            </Link>
          </div>
          {!rows ? (
            <div className="adm-loading">A carregar…</div>
          ) : rows.length === 0 ? (
            <Empty title="Ainda não há pedidos">Os pedidos do formulário e do simulador aparecem aqui.</Empty>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <tbody>
                  {rows.slice(0, 7).map((r) => (
                    <tr key={r.id} onClick={() => navigate(`/admin/pedidos?id=${r.id}`)}>
                      <td>
                        <span className="adm-name">{r.full_name}</span>
                        <span className="adm-sub">{r.need || "—"}</span>
                      </td>
                      <td className="adm-hide-sm">{r.source === "simulador" ? <span className="adm-tag is-sim no-dot">Simulador{r.bank ? ` · ${BANK_NAMES[r.bank]}` : ""}</span> : <span className="t-small">Formulário</span>}</td>
                      <td>
                        <span className={`adm-tag ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                      </td>
                      <td className="num t-small">{timeAgo(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="adm-grid">
          <Bars title="Estado · 30 dias" data={Object.fromEntries(Object.entries(s.byStatus).map(([k, v]) => [STATUS[k as LeadStatus].label, v]))} />
          <Bars title="Banco escolhido no simulador" data={Object.fromEntries(Object.entries(s.byBank).map(([k, v]) => [BANK_NAMES[k] ?? k, v]))} empty="Nenhuma simulação enviada nos últimos 30 dias." />
          <Bars title="Serviço pedido" data={s.byNeed} empty="Sem pedidos nos últimos 30 dias." />
        </div>
      </div>
    </div>
  );
}

function Bars({ title, data, empty }: { title: string; data: Record<string, number>; empty?: string }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const total = entries.reduce((a, e) => a + e[1], 0);
  return (
    <section className="adm-box">
      <div className="adm-box-head">
        <h2>{title}</h2>
      </div>
      <div className="adm-box-body">
        {total === 0 ? (
          <p className="t-small" style={{ margin: 0 }}>{empty ?? "Sem dados."}</p>
        ) : (
          <div className="adm-bars">
            {entries.map(([k, v]) => (
              <div className="adm-bar" key={k}>
                <span className="t-small" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={k}>{k}</span>
                <div className="adm-bar-track">
                  <div className="adm-bar-fill" style={{ width: `${(v / max) * 100}%` }} />
                </div>
                <b>{v}</b>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
