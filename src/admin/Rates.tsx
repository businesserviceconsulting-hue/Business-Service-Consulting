import { useEffect, useMemo, useState } from "react";
import { Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import {
  BANKS,
  TAXAS_ORIGINAIS,
  aplicarTaxas,
  reporTaxas,
  type BankId,
  type Sector,
} from "../lib/simuladores";
import { BANK_NAMES, PageHead, Toast, fmtDate, fmtMT, fmtPct } from "./shared";

type Config = Record<string, unknown>;
type Kind = "pct" | "mt" | "int" | "text" | "pctNull";

const FIELDS: Record<BankId, { key: string; label: string; kind: Kind; help?: string }[]> = {
  atlantico: [
    { key: "comissaoOrganizacao", label: "Comissão de organização", kind: "pct", help: "Sobre o montante" },
    { key: "comissaoMinima", label: "Comissão mínima", kind: "mt" },
    { key: "taxaNotario", label: "Taxa de notário", kind: "mt" },
    { key: "seguroMensal", label: "Seguro mensal", kind: "pct", help: "Sobre o montante, por mês" },
    { key: "rendimentoResidualMinimo", label: "Rendimento residual mínimo", kind: "mt", help: "O que tem de sobrar do salário" },
  ],
  absa: [
    { key: "taxaAnual", label: "Taxa de juro anual", kind: "pct" },
    { key: "prazoMax", label: "Prazo máximo (meses)", kind: "int" },
    { key: "montanteMin", label: "Montante mínimo", kind: "mt" },
    { key: "idadeMax", label: "Idade máxima no fim", kind: "int" },
    { key: "comissaoPreparos", label: "Comissão de preparos", kind: "pct" },
    { key: "seguroVidaAnual", label: "Seguro de vida anual", kind: "pct" },
    { key: "dsrMax", label: "Taxa de esforço máxima", kind: "pctNull", help: "Vazio = sujeito a análise (o banco não definiu)" },
  ],
  fcb: [
    { key: "seguroMensal", label: "Seguro mensal", kind: "pct" },
    { key: "taxaAdministrativa", label: "Taxa administrativa", kind: "pct" },
    { key: "seloSobreJurosETaxa", label: "Imposto de selo (juros + taxa)", kind: "pct" },
  ],
  fdh: [
    { key: "taxaAnual", label: "Taxa de juro anual", kind: "pct" },
    { key: "prazoMax", label: "Prazo máximo (meses)", kind: "int" },
    { key: "comissaoPreparo", label: "Comissão de preparo", kind: "pct" },
    { key: "comissaoDesembolso", label: "Comissão de desembolso", kind: "pct" },
    { key: "esforcoMax", label: "Taxa de esforço máxima", kind: "pct" },
  ],
};

const ORDER: BankId[] = ["fdh", "fcb", "absa", "atlantico"];
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const round = (n: number, d = 6) => Math.round(n * 10 ** d) / 10 ** d;

interface SavedRow {
  bank: BankId;
  config: Config;
  updated_at: string;
  updated_by: string | null;
}

export default function Rates() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole(["admin"]);
  const [bank, setBank] = useState<BankId>("fdh");
  const [saved, setSaved] = useState<Record<string, SavedRow>>({});
  const [drafts, setDrafts] = useState<Record<string, Config> | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind?: "ok" | "err" } | null>(null);

  // pré-visualização
  const [liquido, setLiquido] = useState(25000);
  const [montante, setMontante] = useState(150000);
  const [prazo, setPrazo] = useState(48);
  const [sector, setSector] = useState<Sector>("publico");

  useEffect(() => {
    supabase
      .from("simulator_rates")
      .select("bank, config, updated_at, updated_by")
      .then(({ data }) => {
        const map: Record<string, SavedRow> = {};
        (data as SavedRow[] | null)?.forEach((r) => (map[r.bank] = r));
        setSaved(map);
        const d: Record<string, Config> = {};
        ORDER.forEach((b) => {
          d[b] = { ...clone(TAXAS_ORIGINAIS[b]), ...(map[b]?.config ?? {}) };
        });
        setDrafts(d);
      });
    return () => reporTaxas(); // não deixar taxas de pré-visualização na memória
  }, []);

  const draft = drafts?.[bank];
  const base = useMemo(() => (saved[bank] ? { ...clone(TAXAS_ORIGINAIS[bank]), ...saved[bank].config } : clone(TAXAS_ORIGINAIS[bank])), [saved, bank]);
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(base);
  const isFactory = !!draft && JSON.stringify(draft) === JSON.stringify(TAXAS_ORIGINAIS[bank]);

  const set = (key: string, value: unknown) => setDrafts((d) => (d ? { ...d, [bank]: { ...d[bank], [key]: value } } : d));

  const preview = useMemo(() => {
    if (!drafts) return null;
    reporTaxas();
    aplicarTaxas(ORDER.map((b) => ({ bank: b, config: drafts[b] })));
    const sim = BANKS.find((b) => b.id === bank)!.simular({ liquido, outrasPrestacoes: 0, montante, prazo, sector });
    return sim;
  }, [drafts, bank, liquido, montante, prazo, sector]);

  const save = async () => {
    if (!draft) return;
    const err = validate(bank, draft);
    if (err) {
      setToast({ msg: err, kind: "err" });
      return;
    }
    setBusy(true);
    const { data, error } = await supabase
      .from("simulator_rates")
      .upsert({ bank, config: draft, active: true }, { onConflict: "bank" })
      .select("bank, config, updated_at, updated_by")
      .single();
    setBusy(false);
    if (error || !data) {
      setToast({ msg: "Não foi possível guardar. Só o administrador pode alterar taxas.", kind: "err" });
      return;
    }
    setSaved((s) => ({ ...s, [bank]: data as SavedRow }));
    setToast({ msg: `Taxas do ${BANK_NAMES[bank]} publicadas no site.` });
  };

  const factory = () => {
    if (!window.confirm(`Repor os valores das folhas de cálculo originais do ${BANK_NAMES[bank]}? Fica só no rascunho até carregar em Guardar.`)) return;
    setDrafts((d) => (d ? { ...d, [bank]: clone(TAXAS_ORIGINAIS[bank]) as Config } : d));
  };

  if (!drafts || !draft) return <div className="adm-loading">A carregar…</div>;

  const porPrazo = draft.taxaPorPrazo as Record<string, number> | undefined;
  const seguros = draft.seguroPorPrazo as { ate: number; taxa: number }[] | undefined;

  return (
    <div className="adm-enter">
      <PageHead eyebrow="Simulador de crédito" title="Taxas dos bancos">
        <button className="adm-btn" onClick={factory} disabled={isFactory}>
          <RotateCcw /> Valores de fábrica
        </button>
        <button className="adm-btn is-primary" onClick={save} disabled={!dirty || busy || !isAdmin}>
          <Save /> {busy ? "A guardar…" : "Guardar e publicar"}
        </button>
      </PageHead>

      <div className="adm-tabs">
        {ORDER.map((b) => (
          <button key={b} className={b === bank ? "is-active" : ""} onClick={() => setBank(b)}>
            {BANK_NAMES[b]}
            {drafts[b] && JSON.stringify(drafts[b]) !== JSON.stringify(saved[b] ? { ...clone(TAXAS_ORIGINAIS[b]), ...saved[b].config } : TAXAS_ORIGINAIS[b]) ? " •" : ""}
          </button>
        ))}
      </div>

      <div className="adm-grid adm-two">
        <div className="adm-grid">
          <section className="adm-box">
            <div className="adm-box-head">
              <h2>{BANK_NAMES[bank]} · condições</h2>
              <span className="t-small">{saved[bank] ? `Publicado ${fmtDate(saved[bank].updated_at)}` : "A usar os valores de fábrica"}</span>
            </div>
            <div className="adm-box-body adm-form">
              <label className="adm-field">
                <span>Referência das taxas</span>
                <input className="adm-input" value={String(draft.actualizadoEm ?? "")} maxLength={80} onChange={(e) => set("actualizadoEm", e.target.value)} placeholder="Ex.: Tabela de Dezembro 2026" />
                <small>Aparece no simulador como origem das taxas.</small>
              </label>
              <div className="adm-rate-grid">
                {FIELDS[bank].map((f) => (
                  <NumField key={f.key} label={f.label} help={f.help} kind={f.kind} value={draft[f.key] as number | null} original={(TAXAS_ORIGINAIS[bank] as Config)[f.key] as number | null} onChange={(v) => set(f.key, v)} />
                ))}
              </div>
            </div>
          </section>

          {porPrazo && (
            <section className="adm-box">
              <div className="adm-box-head">
                <h2>Taxa anual por prazo</h2>
                <button
                  className="adm-btn is-sm"
                  onClick={() => {
                    const keys = Object.keys(porPrazo).map(Number);
                    const next = (keys.length ? Math.max(...keys) : 0) + 12;
                    set("taxaPorPrazo", { ...porPrazo, [next]: porPrazo[Math.max(...keys)] ?? 0.3 });
                  }}
                >
                  <Plus /> Prazo
                </button>
              </div>
              <div className="adm-box-body">
                <p className="t-small" style={{ marginTop: 0 }}>Só estes prazos são oferecidos. Se o cliente escolher outro, o simulador usa o prazo da lista imediatamente abaixo.</p>
                <div className="adm-rate-grid">
                  {Object.keys(porPrazo)
                    .map(Number)
                    .sort((a, b) => a - b)
                    .map((pz) => (
                      <div key={pz} style={{ position: "relative" }}>
                        <NumField
                          label={`${pz} meses`}
                          kind="pct"
                          value={porPrazo[pz]}
                          original={((TAXAS_ORIGINAIS[bank] as Config).taxaPorPrazo as Record<number, number>)?.[pz] ?? null}
                          onChange={(v) => set("taxaPorPrazo", { ...porPrazo, [pz]: v ?? 0 })}
                        />
                        {Object.keys(porPrazo).length > 1 && (
                          <button
                            className="adm-btn is-ghost is-sm"
                            style={{ position: "absolute", top: -6, right: -6, padding: 0, width: 26 }}
                            title="Remover prazo"
                            onClick={() => {
                              const n = { ...porPrazo };
                              delete n[pz];
                              set("taxaPorPrazo", n);
                            }}
                          >
                            <Trash2 />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </section>
          )}

          {seguros && (
            <section className="adm-box">
              <div className="adm-box-head">
                <h2>Seguro por prazo</h2>
              </div>
              <div className="adm-box-body adm-rate-grid">
                {seguros.map((s, i) => (
                  <NumField
                    key={s.ate}
                    label={`Até ${s.ate} meses`}
                    kind="pct"
                    help="Sobre o montante, pago uma vez"
                    value={s.taxa}
                    original={(TAXAS_ORIGINAIS.fdh.seguroPorPrazo.find((x) => x.ate === s.ate)?.taxa) ?? null}
                    onChange={(v) => set("seguroPorPrazo", seguros.map((x, j) => (j === i ? { ...x, taxa: v ?? 0 } : x)))}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="adm-box adm-preview">
          <div className="adm-box-head">
            <h2>Teste rápido</h2>
            <span className="t-small">com o rascunho</span>
          </div>
          <div className="adm-box-body adm-form">
            <div className="adm-form-row">
              <label className="adm-field">
                <span>Salário líquido</span>
                <input className="adm-input" type="number" min={0} step={500} value={liquido} onChange={(e) => setLiquido(Number(e.target.value) || 0)} />
              </label>
              <label className="adm-field">
                <span>Sector</span>
                <select className="adm-select" value={sector} onChange={(e) => setSector(e.target.value as Sector)}>
                  <option value="publico">Função pública</option>
                  <option value="mint">MINT / Defesa</option>
                  <option value="privado">Privado</option>
                </select>
              </label>
              <label className="adm-field">
                <span>Montante</span>
                <input className="adm-input" type="number" min={0} step={5000} value={montante} onChange={(e) => setMontante(Number(e.target.value) || 0)} />
              </label>
              <label className="adm-field">
                <span>Prazo (meses)</span>
                <input className="adm-input" type="number" min={1} max={120} value={prazo} onChange={(e) => setPrazo(Math.max(1, Number(e.target.value) || 1))} />
              </label>
            </div>

            {preview && (
              <div>
                {!preview.disponivel && <p className="adm-err" style={{ marginBottom: 10 }}>{preview.motivoIndisponivel || "Indisponível com estes dados."}</p>}
                <div className="adm-preview-row"><span className="t-muted">Produto</span><b>{preview.produto}</b></div>
                <div className="adm-preview-row"><span className="t-muted">Taxa anual</span><b>{fmtPct(preview.taxaAnual)}</b></div>
                <div className="adm-preview-row"><span className="t-muted">Prazo usado</span><b>{preview.prazo} meses{preview.prazoAjustado ? " (ajustado)" : ""}</b></div>
                <div className="adm-preview-row"><span className="t-muted">Prestação mensal</span><b>{fmtMT(preview.prestacao, 2)}</b></div>
                {preview.encargosIniciais.map((e) => (
                  <div className="adm-preview-row" key={e.label}><span className="t-muted">{e.label}</span><b>{fmtMT(e.valor, 2)}</b></div>
                ))}
                <div className="adm-preview-row"><span className="t-muted">Valor a receber</span><b>{fmtMT(preview.valorAReceber, 2)}</b></div>
                <div className="adm-preview-row"><span className="t-muted">Total a reembolsar</span><b>{fmtMT(preview.totalAReembolsar, 2)}</b></div>
                <div className="adm-preview-row"><span className="t-muted">Taxa de esforço</span><b>{fmtPct(preview.taxaEsforco, 1)}{preview.limiteEsforco ? ` / ${fmtPct(preview.limiteEsforco, 0)}` : ""}</b></div>
              </div>
            )}
            <p className="adm-note-inline">As alterações só chegam ao site depois de <b>Guardar e publicar</b>. Os clientes vêem-nas no próximo carregamento da página.</p>
          </div>
        </aside>
      </div>

      {toast && <Toast msg={toast.msg} kind={toast.kind} onDone={() => setToast(null)} />}
    </div>
  );
}

function NumField({
  label,
  help,
  kind,
  value,
  original,
  onChange,
}: {
  label: string;
  help?: string;
  kind: Kind;
  value: number | null;
  original: number | null;
  onChange: (v: number | null) => void;
}) {
  const isPct = kind === "pct" || kind === "pctNull";
  const shown = value === null || value === undefined ? "" : isPct ? String(round(value * 100, 4)) : String(value);
  const changed = value !== original;
  return (
    <label className={`adm-field ${changed ? "adm-changed" : ""}`} title={changed && original !== null ? `Original: ${isPct ? fmtPct(original, 4) : original}` : undefined}>
      <span>{label}</span>
      <div className="adm-pct">
        <input
          className="adm-input"
          type="number"
          inputMode="decimal"
          step={isPct ? 0.01 : kind === "mt" ? 50 : 1}
          min={0}
          value={shown}
          placeholder={kind === "pctNull" ? "Sem limite" : ""}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === "") return onChange(kind === "pctNull" ? null : 0);
            const n = Number(raw);
            if (!Number.isFinite(n)) return;
            onChange(isPct ? round(n / 100) : kind === "int" ? Math.round(n) : n);
          }}
        />
        <i>{isPct ? "%" : kind === "mt" ? "MT" : ""}</i>
      </div>
      {help && <small>{help}</small>}
    </label>
  );
}

function validate(bank: BankId, c: Config): string | null {
  for (const f of FIELDS[bank]) {
    const v = c[f.key];
    if (f.kind === "pctNull" && v === null) continue;
    if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return `“${f.label}” tem um valor inválido.`;
    if ((f.kind === "pct" || f.kind === "pctNull") && v >= 1.5) return `“${f.label}” parece demasiado alta (${fmtPct(v)}).`;
    if (f.kind === "int" && v < 1) return `“${f.label}” tem de ser pelo menos 1.`;
  }
  const pp = c.taxaPorPrazo as Record<string, number> | undefined;
  if (pp && Object.values(pp).some((t) => !(t > 0 && t < 2))) return "Há uma taxa por prazo vazia ou inválida.";
  if (JSON.stringify(c).length > 3800) return "Configuração demasiado grande.";
  return null;
}
