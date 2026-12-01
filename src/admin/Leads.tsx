import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Mail, MessageCircle, Phone, RefreshCw, Search, Trash2, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import {
  BANK_NAMES,
  Empty,
  PageHead,
  PRIORITY,
  STATUS,
  Toast,
  fmtDate,
  fmtMT,
  fmtPct,
  timeAgo,
  useTeam,
  whatsapp,
  type Lead,
  type LeadPriority,
  type LeadStatus,
} from "./shared";

const SECTOR: Record<string, string> = { publico: "Função pública", mint: "MINT / Defesa", privado: "Sector privado" };

const changed = () => window.dispatchEvent(new Event("bsc:leads-changed"));

export default function Leads() {
  const { profile, hasRole } = useAuth();
  const isAdmin = hasRole(["admin"]);
  const [params, setParams] = useSearchParams();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [fStatus, setFStatus] = useState<"" | LeadStatus>("");
  const [fSource, setFSource] = useState("");
  const [fBank, setFBank] = useState("");
  const [toast, setToast] = useState<{ msg: string; kind?: "ok" | "err" } | null>(null);
  const { team } = useTeam();

  const load = useCallback(async () => {
    setErr(null);
    const { data, error } = await supabase.from("leads").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) setErr("Não foi possível carregar os pedidos.");
    setLeads((data as Lead[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selectedId = params.get("id");
  const selected = leads?.find((l) => l.id === selectedId) ?? null;
  const open = (id: string | null) => {
    const p = new URLSearchParams(params);
    if (id) p.set("id", id);
    else p.delete("id");
    setParams(p, { replace: true });
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (leads ?? []).filter((l) => {
      if (fStatus && l.status !== fStatus) return false;
      if (fSource === "simulador" && l.source !== "simulador") return false;
      if (fSource === "formulario" && l.source === "simulador") return false;
      if (fBank && l.bank !== fBank) return false;
      if (term && ![l.full_name, l.phone, l.email, l.need, l.employer].some((v) => v?.toLowerCase().includes(term))) return false;
      return true;
    });
  }, [leads, q, fStatus, fSource, fBank]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { "": leads?.length ?? 0 };
    (leads ?? []).forEach((l) => (c[l.status] = (c[l.status] ?? 0) + 1));
    return c;
  }, [leads]);

  const patch = async (id: string, values: Partial<Lead>) => {
    const { data, error } = await supabase.from("leads").update(values).eq("id", id).select("*").single();
    if (error || !data) {
      setToast({ msg: "Não foi possível guardar (sem permissão ou ligação).", kind: "err" });
      return false;
    }
    setLeads((ls) => (ls ?? []).map((l) => (l.id === id ? (data as Lead) : l)));
    changed();
    return true;
  };

  const remove = async (l: Lead) => {
    if (!window.confirm(`Apagar o pedido de ${l.full_name}? Esta acção não pode ser desfeita.`)) return;
    const { error } = await supabase.from("leads").delete().eq("id", l.id);
    if (error) {
      setToast({ msg: "Não foi possível apagar.", kind: "err" });
      return;
    }
    setLeads((ls) => (ls ?? []).filter((x) => x.id !== l.id));
    open(null);
    changed();
    setToast({ msg: "Pedido apagado." });
  };

  const exportCsv = () => {
    const cols: [string, (l: Lead) => unknown][] = [
      ["Data", (l) => fmtDate(l.created_at)],
      ["Nome", (l) => l.full_name],
      ["Telefone", (l) => l.phone],
      ["Email", (l) => l.email],
      ["Serviço", (l) => l.need],
      ["Origem", (l) => (l.source === "simulador" ? "Simulador" : "Formulário")],
      ["Banco", (l) => (l.bank ? BANK_NAMES[l.bank] : "")],
      ["Montante", (l) => (l.simulation?.montante as number) ?? ""],
      ["Prazo (meses)", (l) => (l.simulation?.prazo as number) ?? ""],
      ["Prestação", (l) => (l.simulation?.prestacao as number) ?? ""],
      ["Estado", (l) => STATUS[l.status].label],
      ["Prioridade", (l) => PRIORITY[l.priority]],
      ["Mensagem", (l) => l.message],
    ];
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? "" : String(v);
      // evita fórmulas ao abrir no Excel
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const csv = [cols.map((c) => esc(c[0])).join(";"), ...list.map((l) => cols.map((c) => esc(c[1](l))).join(";"))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pedidos-bsc-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canEdit = (l: Lead) => isAdmin || (profile?.role === "promoter" && l.promoter_id === profile.id);

  return (
    <div className="adm-enter">
      <PageHead eyebrow={profile?.role === "promoter" ? "Os seus pedidos" : "Clientes"} title="Pedidos e simulações">
        <button className="adm-btn" onClick={load} title="Actualizar">
          <RefreshCw /> Actualizar
        </button>
        <button className="adm-btn" onClick={exportCsv} disabled={!list.length}>
          <Download /> Exportar CSV
        </button>
      </PageHead>

      <div className="adm-tabs" role="tablist" aria-label="Estado">
        {(["", "new", "contacted", "converted", "closed"] as const).map((s) => (
          <button key={s || "all"} className={fStatus === s ? "is-active" : ""} onClick={() => setFStatus(s)} role="tab" aria-selected={fStatus === s}>
            {s ? STATUS[s].label : "Todos"} <span style={{ opacity: 0.6, marginLeft: 4 }}>{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="adm-toolbar">
        <label className="adm-search">
          <Search />
          <input className="adm-input" placeholder="Procurar nome, telefone, email…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <select className="adm-select" value={fSource} onChange={(e) => setFSource(e.target.value)} aria-label="Origem">
          <option value="">Todas as origens</option>
          <option value="simulador">Simulador</option>
          <option value="formulario">Formulário</option>
        </select>
        <select className="adm-select" value={fBank} onChange={(e) => setFBank(e.target.value)} aria-label="Banco">
          <option value="">Todos os bancos</option>
          {Object.entries(BANK_NAMES).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {err && <p className="adm-err" style={{ marginBottom: 16 }}>{err}</p>}

      <section className="adm-box">
        {!leads ? (
          <div className="adm-loading">A carregar…</div>
        ) : list.length === 0 ? (
          <Empty title={leads.length ? "Nenhum pedido com estes filtros" : "Ainda não há pedidos"}>
            {leads.length ? "Experimente limpar a pesquisa ou os filtros." : "Quando um cliente enviar o formulário ou uma simulação, o pedido aparece aqui."}
          </Empty>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th className="adm-hide-sm">Origem</th>
                  <th className="adm-hide-sm num">Montante</th>
                  <th>Estado</th>
                  <th className="adm-hide-sm">Prioridade</th>
                  <th className="num">Recebido</th>
                </tr>
              </thead>
              <tbody>
                {list.map((l) => (
                  <tr key={l.id} onClick={() => open(l.id)} className={l.id === selectedId ? "is-selected" : ""}>
                    <td>
                      <span className="adm-name">{l.full_name}</span>
                      <span className="adm-sub">{l.need || l.phone}</span>
                    </td>
                    <td className="adm-hide-sm">
                      {l.source === "simulador" ? <span className="adm-tag is-sim no-dot">Simulador{l.bank ? ` · ${BANK_NAMES[l.bank]}` : ""}</span> : <span className="t-small">Formulário</span>}
                    </td>
                    <td className="adm-hide-sm num">{l.simulation ? fmtMT(l.simulation.montante) : "—"}</td>
                    <td>
                      <span className={`adm-tag ${STATUS[l.status].cls}`}>{STATUS[l.status].label}</span>
                    </td>
                    <td className="adm-hide-sm">
                      <span className={`adm-tag no-dot ${l.priority === "urgent" ? "is-urgent" : l.priority === "high" ? "is-high" : ""}`}>{PRIORITY[l.priority]}</span>
                    </td>
                    <td className="num t-small" title={fmtDate(l.created_at)}>{timeAgo(l.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {leads && list.length > 0 && <p className="t-small" style={{ marginTop: 10 }}>{list.length} de {leads.length} pedidos</p>}

      {selected && (
        <LeadDrawer
          lead={selected}
          editable={canEdit(selected)}
          isAdmin={isAdmin}
          promoters={team.filter((t) => t.role === "promoter" && t.active)}
          onClose={() => open(null)}
          onPatch={(v) => patch(selected.id, v)}
          onDelete={() => remove(selected)}
          onToast={(msg, kind) => setToast({ msg, kind })}
        />
      )}

      {toast && <Toast msg={toast.msg} kind={toast.kind} onDone={() => setToast(null)} />}
    </div>
  );
}

/* ---------------------------------------------------------
   Detalhe do pedido
--------------------------------------------------------- */

interface Note {
  id: string;
  note: string;
  user_id: string;
  created_at: string;
  profiles: { full_name: string | null; email: string } | null;
}

function LeadDrawer({
  lead,
  editable,
  isAdmin,
  promoters,
  onClose,
  onPatch,
  onDelete,
  onToast,
}: {
  lead: Lead;
  editable: boolean;
  isAdmin: boolean;
  promoters: { id: string; full_name: string | null; email: string }[];
  onClose: () => void;
  onPatch: (v: Partial<Lead>) => Promise<boolean>;
  onDelete: () => void;
  onToast: (msg: string, kind?: "ok" | "err") => void;
}) {
  const { profile } = useAuth();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const sim = lead.simulation as Record<string, unknown> | null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    setNotes(null);
    supabase
      .from("admin_notes")
      .select("id, note, user_id, created_at, profiles(full_name, email)")
      .eq("lead_id", lead.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setNotes((data as unknown as Note[]) ?? []));
  }, [lead.id]);

  const addNote = async () => {
    const text = draft.trim();
    if (!text) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("admin_notes")
      .insert({ lead_id: lead.id, note: text })
      .select("id, note, user_id, created_at, profiles(full_name, email)")
      .single();
    setSaving(false);
    if (error || !data) {
      onToast("Não foi possível guardar a nota.", "err");
      return;
    }
    setNotes((n) => [data as unknown as Note, ...(n ?? [])]);
    setDraft("");
  };

  const delNote = async (id: string) => {
    const { error } = await supabase.from("admin_notes").delete().eq("id", id);
    if (error) return onToast("Não foi possível apagar a nota.", "err");
    setNotes((n) => (n ?? []).filter((x) => x.id !== id));
  };

  const setField = async (v: Partial<Lead>, ok: string) => {
    if (await onPatch(v)) onToast(ok);
  };

  return (
    <>
      <div className="adm-drawer-bg" onClick={onClose} />
      <aside className="adm-drawer" role="dialog" aria-modal="true" aria-label={`Pedido de ${lead.full_name}`}>
        <header className="adm-drawer-head">
          <div>
            <p className="t-eyebrow is-accent" style={{ margin: 0 }}>{lead.need || "Pedido"}</p>
            <h2>{lead.full_name}</h2>
            <p className="t-small" style={{ margin: "6px 0 0" }}>Recebido {fmtDate(lead.created_at)} · {lead.source === "simulador" ? "pelo simulador" : "pelo formulário"}</p>
          </div>
          <button className="adm-btn is-ghost" onClick={onClose} aria-label="Fechar">
            <X />
          </button>
        </header>

        <div className="adm-drawer-body">
          <div className="adm-quick">
            <a className="adm-btn is-primary" href={whatsapp(lead.phone, lead.full_name)} target="_blank" rel="noreferrer">
              <MessageCircle /> WhatsApp
            </a>
            <a className="adm-btn" href={`tel:${lead.phone.replace(/\s/g, "")}`}>
              <Phone /> Ligar
            </a>
            {lead.email && (
              <a className="adm-btn" href={`mailto:${lead.email}`}>
                <Mail /> Email
              </a>
            )}
          </div>

          <div className="adm-form-row">
            <label className="adm-field">
              <span>Estado</span>
              <select className="adm-select" value={lead.status} disabled={!editable} onChange={(e) => setField({ status: e.target.value as LeadStatus }, "Estado actualizado.")}>
                {Object.entries(STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </label>
            <label className="adm-field">
              <span>Prioridade</span>
              <select className="adm-select" value={lead.priority} disabled={!editable} onChange={(e) => setField({ priority: e.target.value as LeadPriority }, "Prioridade actualizada.")}>
                {Object.entries(PRIORITY).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          {isAdmin && (
            <label className="adm-field">
              <span>Promotor responsável</span>
              <select className="adm-select" value={lead.promoter_id ?? ""} onChange={(e) => setField({ promoter_id: e.target.value || null }, "Responsável actualizado.")}>
                <option value="">— Sem responsável —</option>
                {promoters.map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name || p.email}</option>
                ))}
              </select>
              <small>O promotor passa a ver e tratar este pedido no painel dele.</small>
            </label>
          )}
          {!editable && <p className="adm-note-inline">Só de leitura: {profile?.role === "editor" ? "o perfil Editor gere conteúdo, não pedidos." : "este pedido não está atribuído a si."}</p>}

          {sim && (
            <div className="adm-sim">
              <div className="adm-sim-head">
                <b>{String(sim.banco ?? (lead.bank ? BANK_NAMES[lead.bank] : "Simulação"))}{sim.tipo === "compra_divida" ? " · compra de dívida" : ""}</b>
                <span className="t-small" style={{ color: "rgba(243,245,250,0.6)" }}>{String(sim.produto ?? "")}</span>
              </div>
              <div className="adm-sim-grid">
                <div><p>Montante</p><strong>{fmtMT(sim.montante)}</strong></div>
                <div><p>Prazo</p><strong>{typeof sim.prazo === "number" ? `${sim.prazo} meses` : "—"}</strong></div>
                <div><p>Taxa anual</p><strong>{fmtPct(sim.taxaAnual)}</strong></div>
                <div><p>Prestação</p><strong>{fmtMT(sim.prestacao, 2)}</strong></div>
                <div><p>A receber</p><strong>{fmtMT(sim.valorAReceber)}</strong></div>
                <div><p>Taxa de esforço</p><strong>{fmtPct(sim.taxaEsforco, 1)}</strong></div>
              </div>
              {sim.tipo === "compra_divida" && (
                <div className="adm-sim-grid" style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                  <div><p>Compra de dívida</p><strong>{fmtMT(sim.saldoDividas)}</strong></div>
                  <div><p>Fica para o cliente</p><strong>{fmtMT(sim.valorFinal)}</strong></div>
                  <div><p>Diferença mensal</p><strong>{typeof sim.diferencaMensal === "number" ? `${sim.diferencaMensal >= 0 ? "−" : "+"}${fmtMT(Math.abs(sim.diferencaMensal))}` : "—"}</strong></div>
                  {Array.isArray(sim.dividas) &&
                    (sim.dividas as { credor?: string | null; saldo?: number; prestacao?: number }[]).map((d, k) => (
                      <div key={k} style={{ gridColumn: "1 / -1" }}>
                        <p>{d.credor || `Dívida ${k + 1}`}</p>
                        <strong style={{ fontSize: 13 }}>Saldo {fmtMT(d.saldo)} · prestação {fmtMT(d.prestacao)}</strong>
                      </div>
                    ))}
                </div>
              )}
              <div className="adm-sim-foot">
                {sim.dentroCriterios === true ? "✓ Dentro dos critérios do banco" : sim.dentroCriterios === false ? "✕ Fora dos critérios do banco" : "Sujeito a análise do banco"}
                {" · "}Líquido {fmtMT(sim.liquido)}
                {typeof sim.bruto === "number" && sim.bruto > 0 ? ` · Bruto ${fmtMT(sim.bruto)}` : ""}
                {typeof sim.outrasPrestacoes === "number" && sim.outrasPrestacoes > 0 ? ` · Outras prestações ${fmtMT(sim.outrasPrestacoes)}` : ""}
                {typeof sim.sector === "string" ? ` · ${SECTOR[sim.sector] ?? sim.sector}` : ""}
              </div>
            </div>
          )}

          <div>
            <p className="adm-section-title">Dados do cliente</p>
            <dl className="adm-dl">
              <dt>Telefone</dt>
              <dd>{lead.phone}</dd>
              <dt>Email</dt>
              <dd>{lead.email || "—"}</dd>
              {lead.profession && (<><dt>Profissão</dt><dd>{lead.profession}</dd></>)}
              {lead.employer && (<><dt>Entidade</dt><dd>{lead.employer}</dd></>)}
              {lead.net_salary !== null && (<><dt>Salário líquido</dt><dd>{fmtMT(lead.net_salary)}</dd></>)}
              {lead.profile_tag && (<><dt>Perfil</dt><dd>{lead.profile_tag}</dd></>)}
              <dt>Última alteração</dt>
              <dd>{fmtDate(lead.updated_at)}</dd>
            </dl>
          </div>

          {lead.message && (
            <div>
              <p className="adm-section-title">Mensagem</p>
              <div className="adm-note"><p>{lead.message}</p></div>
            </div>
          )}

          <div>
            <p className="adm-section-title">Notas internas</p>
            <div className="adm-form" style={{ marginBottom: 12 }}>
              <textarea className="adm-textarea" placeholder="Ex.: Liguei às 10h, pediu para voltar a contactar na sexta." value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={4000} />
              <button className="adm-btn is-primary" style={{ justifySelf: "end" }} onClick={addNote} disabled={saving || !draft.trim()}>
                {saving ? "A guardar…" : "Adicionar nota"}
              </button>
            </div>
            {!notes ? (
              <div className="adm-loading" style={{ padding: 16 }}>A carregar…</div>
            ) : notes.length === 0 ? (
              <p className="t-small" style={{ margin: 0 }}>Sem notas. Registe aqui cada contacto com o cliente.</p>
            ) : (
              <div className="adm-notes">
                {notes.map((n) => (
                  <div key={n.id} className="adm-note">
                    <p>{n.note}</p>
                    <footer>
                      <span>{n.user_id === profile?.id ? "Você" : n.profiles?.full_name || n.profiles?.email || "Equipa"} · {timeAgo(n.created_at)}</span>
                      {(isAdmin || n.user_id === profile?.id) && (
                        <button onClick={() => delNote(n.id)} aria-label="Apagar nota">Apagar</button>
                      )}
                    </footer>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isAdmin && (
            <button className="adm-btn is-danger" style={{ justifySelf: "start" }} onClick={onDelete}>
              <Trash2 /> Apagar pedido
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
