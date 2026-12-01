import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Calculator, Download, Info, Plus, Trash2, X } from "lucide-react";
import { aplicarTaxas, compararBancos, type Divida, type SimInput, type SimResult, type Sector } from "../../lib/simuladores";
import { supabase } from "../../lib/supabase";

/* =========================================================
   SIMULADOR DE CRÉDITO — o cliente compara os bancos parceiros
========================================================= */

const fmt = (n: number, dec = 2) =>
  `${(Number.isFinite(n) ? n : 0).toLocaleString("pt-PT", { minimumFractionDigits: dec, maximumFractionDigits: dec })} MT`;
const pct = (n: number | null, dec = 1) => (n == null ? "—" : `${(n * 100).toLocaleString("pt-PT", { maximumFractionDigits: dec })}%`);
const parse = (s: string) => Number(s.replace(/[^\d]/g, "")) || 0;
const group = (n: number) => (n ? n.toLocaleString("pt-PT") : "");

export interface SimRequest {
  service: string;
  message: string;
  bank?: string;
  simulation?: Record<string, unknown>;
}

const SECTORS: { id: Sector; label: string }[] = [
  { id: "publico", label: "Função pública" },
  { id: "mint", label: "Ministério do Interior" },
];

type Modo = "novo" | "compra";
const MAX_DIVIDAS = 5;

const PRAZO_MARKS = [12, 24, 36, 48, 60, 72, 84];

function MoneyField({
  label,
  hint,
  value,
  onChange,
  optional,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (n: number) => void;
  optional?: boolean;
}) {
  return (
    <label className="bsc-field bsc-sim-field">
      <span>
        {label} {optional && <em>opcional</em>}
      </span>
      <div className="bsc-sim-money">
        <input inputMode="numeric" value={group(value)} onChange={(e) => onChange(parse(e.target.value))} placeholder="0" />
        <b>MT</b>
      </div>
      {hint && <small>{hint}</small>}
    </label>
  );
}

export function Simulator({ onRequest }: { onRequest: (r: SimRequest) => void }) {
  const [sector, setSector] = useState<Sector>("publico");
  const [liquido, setLiquido] = useState(25000);
  const [bruto, setBruto] = useState(0);
  const [outras, setOutras] = useState(0);
  const [montante, setMontante] = useState(150000);
  const [prazo, setPrazo] = useState(48);
  const [idade, setIdade] = useState(0);
  const [ordem, setOrdem] = useState<"prestacao" | "receber">("prestacao");
  const [detalhe, setDetalhe] = useState<SimResult | null>(null);
  const [ratesVersion, setRatesVersion] = useState(0);
  const [modo, setModo] = useState<Modo>("novo");
  const [dividas, setDividas] = useState<Divida[]>([{ credor: "", saldo: 80000, prestacao: 4500 }]);
  const compra = modo === "compra";
  const setDivida = (k: number, v: Partial<Divida>) => setDividas((ds) => ds.map((d, j) => (j === k ? { ...d, ...v } : d)));

  /* Taxas actualizadas no painel (se falhar, ficam as de fábrica) */
  useEffect(() => {
    let alive = true;
    supabase
      .from("simulator_rates")
      .select("bank, config, active")
      .then(({ data }) => {
        if (!alive || !data?.length) return;
        aplicarTaxas(data.filter((r) => r.active !== false));
        setRatesVersion((v) => v + 1);
      });
    return () => {
      alive = false;
    };
  }, []);

  const input: SimInput = {
    liquido,
    bruto: bruto || undefined,
    outrasPrestacoes: outras,
    montante,
    prazo,
    sector,
    idade: idade || undefined,
    dividas: compra ? dividas : undefined,
  };
  const results = useMemo(() => compararBancos(input), [liquido, bruto, outras, montante, prazo, sector, idade, ratesVersion, compra, dividas]); // eslint-disable-line react-hooks/exhaustive-deps
  const saldoDividas = compra ? dividas.reduce((a, d) => a + d.saldo, 0) : 0;
  const receberFinal = (r: SimResult) => r.compra?.valorFinal ?? r.valorAReceber;

  const ordenados = useMemo(() => {
    // Dentro dos critérios → sujeito a análise → fora → indisponível
    const score = (r: SimResult) =>
      !r.disponivel ? 3 : r.dentroCriterios === true ? 0 : r.dentroCriterios === null ? 1 : 2;
    return [...results].sort((a, b) => {
      const s = score(a) - score(b);
      if (s) return s;
      return ordem === "prestacao" ? a.prestacao - b.prestacao : receberFinal(b) - receberFinal(a);
    });
  }, [results, ordem]);

  const elegiveis = results.filter((r) => r.disponivel && r.dentroCriterios === true);
  const emAnalise = results.filter((r) => r.disponivel && r.dentroCriterios === null);
  // Só é "melhor opção" um banco que cumpre critérios conhecidos
  const melhor = ordenados.find((r) => r.disponivel && r.dentroCriterios === true);

  const pedir = (r: SimResult) =>
    onRequest({
      service: "Intermediação de Crédito Bancário",
      bank: r.bank,
      simulation: {
        banco: r.nome,
        produto: r.produto,
        montante,
        prazo: r.prazo,
        taxaAnual: r.taxaAnual,
        prestacao: Math.round(r.prestacao * 100) / 100,
        valorAReceber: Math.round(r.valorAReceber * 100) / 100,
        taxaEsforco: r.taxaEsforco == null ? null : Math.round(r.taxaEsforco * 10000) / 10000,
        dentroCriterios: r.dentroCriterios,
        liquido,
        bruto: bruto || null,
        outrasPrestacoes: outras,
        sector,
        ...(r.compra
          ? {
              tipo: "compra_divida",
              dividas: dividas.filter((d) => d.saldo > 0 || d.prestacao > 0).map((d) => ({ credor: d.credor?.trim().slice(0, 60) || null, saldo: d.saldo, prestacao: d.prestacao })),
              saldoDividas: Math.round(r.compra.saldoTotal),
              valorFinal: Math.round(r.compra.valorFinal * 100) / 100,
              diferencaMensal: Math.round(r.compra.diferencaMensal * 100) / 100,
            }
          : {}),
      },
      message:
        `Simulação no site — ${r.compra ? "COMPRA DE DÍVIDA · " : ""}${r.nome} (${r.produto})\n` +
        `Montante: ${fmt(montante, 0)} · Prazo: ${r.prazo} meses · Prestação estimada: ${fmt(r.prestacao)}\n` +
        (r.compra
          ? `Dívidas a liquidar: ${fmt(r.compra.saldoTotal, 0)} (prestações actuais ${fmt(r.compra.prestacoesLibertadas, 0)}/mês) · Fica para o cliente: ${fmt(r.compra.valorFinal, 0)}\n`
          : "") +
        `Salário líquido: ${fmt(liquido, 0)}${outras ? ` · Outras prestações: ${fmt(outras, 0)}` : ""} · ${SECTORS.find((s) => s.id === sector)?.label}`,
    });

  return (
    <section id="simulador" className="bsc-section">
      <div className="bsc-container">
        <div className="bsc-head">
          <p className="t-eyebrow is-accent" data-reveal>
            Simulador de crédito
          </p>
          <h2 className="t-heading" data-reveal style={{ "--rd": "80ms" } as React.CSSProperties}>
            Compare os <span className="t-orange">bancos parceiros</span>
          </h2>
          <p className="t-lead bsc-head-lead" data-reveal style={{ "--rd": "160ms" } as React.CSSProperties}>
            Indique o seu salário e o crédito que procura — ou as dívidas que quer transferir. Mostramos a prestação,
            os custos e quanto recebe em cada banco, com base nas condições de cada um.
          </p>
        </div>

        <div className="bsc-sim" data-reveal>
          {/* ---------- Dados do cliente ---------- */}
          <form className="bsc-sim-form bsc-panel" onSubmit={(e) => e.preventDefault()}>
            <p className="bsc-sim-form-title">
              <Calculator size={16} /> Os seus dados
            </p>

            <div className="bsc-field">
              <span>O que pretende?</span>
              <div className="bsc-seg" role="radiogroup" aria-label="Tipo de simulação">
                <button type="button" role="radio" aria-checked={!compra} className={!compra ? "is-active" : ""} onClick={() => setModo("novo")}>
                  Crédito novo
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={compra}
                  className={compra ? "is-active" : ""}
                  onClick={() => {
                    setModo("compra");
                    // sugere um montante que cubra as dívidas
                    const s = dividas.reduce((a, d) => a + d.saldo, 0);
                    if (montante < s) setMontante(Math.ceil((s * 1.1) / 5000) * 5000);
                  }}
                >
                  Compra de dívida
                </button>
              </div>
            </div>

            <div className="bsc-field">
              <span>Onde trabalha?</span>
              <div className="bsc-seg" role="radiogroup" aria-label="Sector">
                {SECTORS.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    role="radio"
                    aria-checked={sector === s.id}
                    className={sector === s.id ? "is-active" : ""}
                    onClick={() => setSector(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <MoneyField
              label="Salário líquido"
              hint={compra ? "O que recebe hoje, já com as prestações das dívidas descontadas." : "O que recebe por mês, depois de todos os descontos."}
              value={liquido}
              onChange={setLiquido}
            />

            {compra && (
              <div className="bsc-field bsc-debts">
                <span>Dívidas a comprar</span>
                {dividas.map((d, k) => (
                  <div className="bsc-debt" key={k}>
                    <div className="bsc-debt-head">
                      <input
                        className="bsc-debt-name"
                        value={d.credor ?? ""}
                        maxLength={60}
                        placeholder={`Crédito ${k + 1} (banco ou credor)`}
                        onChange={(e) => setDivida(k, { credor: e.target.value })}
                        aria-label={`Credor da dívida ${k + 1}`}
                      />
                      {dividas.length > 1 && (
                        <button type="button" className="bsc-debt-del" onClick={() => setDividas((ds) => ds.filter((_, j) => j !== k))} aria-label={`Remover dívida ${k + 1}`}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="bsc-form-row">
                      <MoneyField label="Saldo a liquidar" value={d.saldo} onChange={(n) => setDivida(k, { saldo: n })} />
                      <MoneyField label="Prestação actual" value={d.prestacao} onChange={(n) => setDivida(k, { prestacao: n })} />
                    </div>
                  </div>
                ))}
                {dividas.length < MAX_DIVIDAS && (
                  <button type="button" className="bsc-debt-add" onClick={() => setDividas((ds) => [...ds, { credor: "", saldo: 0, prestacao: 0 }])}>
                    <Plus size={14} /> Adicionar outra dívida
                  </button>
                )}
                <small>O saldo a liquidar está na declaração de dívida do seu banco actual.</small>
              </div>
            )}

            <div className="bsc-form-row">
              <MoneyField label="Salário bruto" value={bruto} onChange={setBruto} optional />
              <MoneyField label={compra ? "Outras prestações que ficam" : "Outras prestações"} value={outras} onChange={setOutras} optional />
            </div>

            <label className="bsc-field bsc-sim-field">
              <span>Montante pretendido</span>
              <div className="bsc-sim-money">
                <input inputMode="numeric" value={group(montante)} onChange={(e) => setMontante(parse(e.target.value))} />
                <b>MT</b>
              </div>
              <input
                type="range"
                className="bsc-range"
                min={10000}
                max={2000000}
                step={5000}
                value={Math.min(Math.max(montante, 10000), 2000000)}
                onChange={(e) => setMontante(Number(e.target.value))}
                aria-label="Montante"
              />
              {compra && <small>Tem de cobrir as dívidas ({fmt(saldoDividas, 0)}) e os custos iniciais. O que sobrar é seu.</small>}
            </label>

            <label className="bsc-field bsc-sim-field">
              <span>
                Prazo <b className="bsc-sim-prazo">{prazo} meses</b>
              </span>
              <input
                type="range"
                className="bsc-range"
                min={6}
                max={84}
                step={1}
                value={prazo}
                onChange={(e) => setPrazo(Number(e.target.value))}
                aria-label="Prazo em meses"
              />
              <div className="bsc-sim-marks">
                {PRAZO_MARKS.map((m) => (
                  <button type="button" key={m} onClick={() => setPrazo(m)} className={m === prazo ? "is-active" : ""}>
                    {m}
                  </button>
                ))}
              </div>
            </label>

            <label className="bsc-field bsc-sim-field">
              <span>
                Idade <em>opcional</em>
              </span>
              <input inputMode="numeric" value={idade || ""} onChange={(e) => setIdade(parse(e.target.value))} placeholder="—" />
            </label>
          </form>

          {/* ---------- Resultados ---------- */}
          <div className="bsc-sim-results">
            <div className="bsc-sim-summary">
              <div>
                <p className="t-eyebrow">Resultado</p>
                <p className="bsc-sim-summary-text">
                  {compra && `Compra de dívidas de ${fmt(saldoDividas, 0)}. `}
                  {elegiveis.length
                    ? `${elegiveis.length} de ${results.length} bancos dentro dos critérios. Melhor opção: ${melhor?.nome}.`
                    : compra
                      ? "Nenhum banco com critérios conhecidos aceita esta compra como está. Ajuste o montante ou o prazo em cada banco."
                      : "Nenhum banco com critérios conhecidos aceita este pedido como está. Veja quanto pode pedir em cada um."}
                  {emAnalise.length > 0 && ` ${emAnalise.map((r) => r.nome).join(", ")}: sujeito a análise do banco.`}
                </p>
              </div>
              <div className="bsc-seg is-small" role="radiogroup" aria-label="Ordenar por">
                <button type="button" className={ordem === "prestacao" ? "is-active" : ""} onClick={() => setOrdem("prestacao")}>
                  Menor prestação
                </button>
                <button type="button" className={ordem === "receber" ? "is-active" : ""} onClick={() => setOrdem("receber")}>
                  Mais a receber
                </button>
              </div>
            </div>

            <div className="bsc-sim-grid">
              {ordenados.map((r) => (
                <BankCard
                  key={r.bank}
                  r={r}
                  best={melhor?.bank === r.bank}
                  onDetails={() => setDetalhe(r)}
                  onRequest={() => pedir(r)}
                  onUseMax={() => r.montanteMaximo && setMontante(r.montanteMaximo)}
                  onUseMin={() => r.compra && setMontante(r.compra.montanteMinimo)}
                />
              ))}
            </div>

            <p className="bsc-sim-disclaimer">
              <Info size={14} />
              Simulação indicativa, calculada com as condições de referência de cada banco. Taxas, seguros e critérios
              podem mudar, e a aprovação final depende sempre da análise do banco e da documentação apresentada.
            </p>
          </div>
        </div>
      </div>

      {detalhe && <DetailModal r={detalhe} montante={montante} onClose={() => setDetalhe(null)} onRequest={() => { pedir(detalhe); setDetalhe(null); }} />}
    </section>
  );
}

/* ---------- Cartão de banco ---------- */

function BankCard({
  r,
  best,
  onDetails,
  onRequest,
  onUseMax,
  onUseMin,
}: {
  r: SimResult;
  best: boolean;
  onDetails: () => void;
  onRequest: () => void;
  onUseMax: () => void;
  onUseMin: () => void;
}) {
  const status = !r.disponivel
    ? { cls: "is-off", txt: "Indisponível" }
    : r.dentroCriterios === true
      ? { cls: "is-ok", txt: "Dentro dos critérios" }
      : r.dentroCriterios === false
        ? { cls: "is-bad", txt: r.compra && r.compra.valorFinal < 0 && (r.montanteMaximo == null || r.montanteMaximo >= r.compra.montanteMinimo) ? "Montante insuficiente" : "Acima da capacidade" }
        : { cls: "is-neutral", txt: "Sujeito a análise" };

  const fill = r.taxaEsforco == null ? 0 : Math.min(1, r.taxaEsforco / Math.max(r.limiteEsforco || 0.5, 0.01));

  return (
    <article className={`bsc-bank bsc-card ${status.cls} ${best ? "is-best" : ""}`}>
      <header>
        <div>
          <h3 className="t-display">{r.nome}</h3>
          <p>{r.produto}</p>
        </div>
        <span className={`bsc-badge ${status.cls}`}>{best ? "Melhor opção" : status.txt}</span>
      </header>

      {!r.disponivel ? (
        <p className="bsc-bank-off">{r.motivoIndisponivel}</p>
      ) : (
        <>
          <div className="bsc-bank-main">
            <span className="t-eyebrow">Prestação mensal</span>
            <strong className="t-display">{fmt(r.prestacao)}</strong>
            <span className="bsc-bank-sub">
              {r.prazo} meses · taxa {pct(r.taxaAnual, 2)} ao ano
              {r.prazoAjustado && <em> · prazo ajustado</em>}
            </span>
          </div>

          <dl className={`bsc-bank-rows ${r.compra ? "is-compra" : ""}`}>
            {r.compra ? (
              <>
                <div>
                  <dt>Liquida dívidas</dt>
                  <dd>{fmt(r.compra.saldoTotal, 0)}</dd>
                </div>
                <div className={r.compra.valorFinal < 0 ? "is-neg" : "is-pos"}>
                  <dt>Fica para si{r.valorAReceberEstimado ? " (est.)" : ""}</dt>
                  <dd>{fmt(r.compra.valorFinal, 0)}</dd>
                </div>
                <div>
                  <dt>{r.compra.diferencaMensal >= 0 ? "Paga menos por mês" : "Paga mais por mês"}</dt>
                  <dd>{fmt(Math.abs(r.compra.diferencaMensal), 0)}</dd>
                </div>
              </>
            ) : (
            <div>
              <dt>Recebe{r.valorAReceberEstimado ? " (est.)" : ""}</dt>
              <dd>{fmt(r.valorAReceber, 0)}</dd>
            </div>
            )}
            {!r.compra && (
            <div>
              <dt>Custos iniciais</dt>
              <dd>{fmt(r.totalEncargosIniciais, 0)}</dd>
            </div>
            )}
            <div>
              <dt>Total a pagar</dt>
              <dd>{fmt(r.totalAReembolsar, 0)}</dd>
            </div>
          </dl>

          <div className="bsc-effort">
            <div className="bsc-effort-top">
              <span>Taxa de esforço {pct(r.taxaEsforco)}</span>
              <span>{r.limiteEsforco != null ? `limite ${pct(r.limiteEsforco, 2)}` : "limite definido pelo banco"}</span>
            </div>
            <div className="bsc-effort-bar">
              <i style={{ transform: `scaleX(${fill})` }} />
            </div>
            <p className="bsc-effort-note">{r.criterioTexto}</p>
          </div>

          {r.compra && r.compra.valorFinal < 0 && (r.montanteMaximo == null || r.montanteMaximo >= r.compra.montanteMinimo) && (
            <button type="button" className="bsc-bank-max" onClick={onUseMin}>
              Mínimo para liquidar as dívidas <b>{fmt(r.compra.montanteMinimo, 0)}</b> <span>usar →</span>
            </button>
          )}
          {r.montanteMaximo != null && (
            <button type="button" className="bsc-bank-max" onClick={onUseMax} disabled={!r.montanteMaximo}>
              {r.montanteMaximo > 0 ? (
                <>
                  Pode pedir até <b>{fmt(r.montanteMaximo, 0)}</b> <span>usar →</span>
                </>
              ) : (
                <>Sem capacidade com os dados indicados</>
              )}
            </button>
          )}
        </>
      )}

      <footer>
        <button type="button" className="bsc-link" onClick={onDetails} disabled={!r.disponivel}>
          <span className="plus">+</span> Detalhes e plano
        </button>
        {r.disponivel && (
          <button type="button" className="bsc-btn bsc-btn--outline bsc-btn--sm" onClick={onRequest}>
            Pedir à BSC <ArrowRight size={14} />
          </button>
        )}
      </footer>
    </article>
  );
}

/* ---------- Detalhe + plano de amortização ---------- */

function DetailModal({ r, montante, onClose, onRequest }: { r: SimResult; montante: number; onClose: () => void; onRequest: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const csv = () => {
    const head = "Nº;Prestação;Juros;Capital;Outros encargos;Capital em dívida";
    const lines = r.plano.map((p) => [p.n, p.prestacao, p.juros, p.capital, p.outros, p.saldo].map((v, i) => (i ? v.toFixed(2).replace(".", ",") : v)).join(";"));
    const blob = new Blob([[head, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `simulacao-${r.bank}-${montante}-${r.prazo}m.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="bsc-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Detalhes ${r.nome}`}>
      <div className="bsc-modal-card bsc-panel bsc-sim-modal" onClick={(e) => e.stopPropagation()}>
        <div className="bsc-sim-modal-head">
          <div>
            <p className="t-eyebrow is-accent">{r.produto}</p>
            <h3 className="t-display">{r.nome}</h3>
          </div>
          <button className="bsc-icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="bsc-sim-modal-body">
          <div className="bsc-sim-kpis">
            <div>
              <span>Montante</span>
              <b>{fmt(montante, 0)}</b>
            </div>
            <div>
              <span>Prestação</span>
              <b>{fmt(r.prestacao)}</b>
            </div>
            <div>
              <span>Prazo</span>
              <b>{r.prazo} meses</b>
            </div>
            <div>
              <span>Taxa anual</span>
              <b>{pct(r.taxaAnual, 2)}</b>
            </div>
          </div>

          <h4>Custos no início do contrato</h4>
          <ul className="bsc-sim-costs">
            {r.encargosIniciais.map((e) => (
              <li key={e.label}>
                <span>{e.label}</span>
                <b>{fmt(e.valor)}</b>
              </li>
            ))}
            <li className="is-total">
              <span>Valor a receber{r.valorAReceberEstimado ? " (estimado)" : ""}</span>
              <b>{fmt(r.valorAReceber)}</b>
            </li>
            {r.compra && (
              <>
                <li>
                  <span>Liquidação das dívidas</span>
                  <b>−{fmt(r.compra.saldoTotal)}</b>
                </li>
                <li className="is-total">
                  <span>Fica para si depois da compra</span>
                  <b>{fmt(r.compra.valorFinal)}</b>
                </li>
                <li>
                  <span>Prestações que deixa de pagar</span>
                  <b>{fmt(r.compra.prestacoesLibertadas)}</b>
                </li>
                <li>
                  <span>Nova prestação</span>
                  <b>{fmt(r.prestacao)}</b>
                </li>
              </>
            )}
          </ul>

          {r.notas.length > 0 && (
            <ul className="bsc-sim-notes">
              {r.notas.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}

          <div className="bsc-sim-plan-head">
            <h4>Plano de pagamentos</h4>
            <button className="bsc-link" onClick={csv}>
              <Download size={13} /> Descarregar (CSV)
            </button>
          </div>
          <div className="bsc-sim-table">
            <table>
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Prestação</th>
                  <th>Juros</th>
                  <th>Capital</th>
                  <th>Outros</th>
                  <th>Em dívida</th>
                </tr>
              </thead>
              <tbody>
                {r.plano.map((p) => (
                  <tr key={p.n}>
                    <td>{p.n}</td>
                    <td>{p.prestacao.toLocaleString("pt-PT", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</td>
                    <td>{p.juros.toLocaleString("pt-PT", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</td>
                    <td>{p.capital.toLocaleString("pt-PT", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</td>
                    <td>{p.outros.toLocaleString("pt-PT", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</td>
                    <td>{p.saldo.toLocaleString("pt-PT", { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bsc-modal-actions">
            <button className="bsc-btn bsc-btn--solid" onClick={onRequest}>
              Pedir este crédito à BSC <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const SIM_CSS = `
  .bsc-sim { display: grid; gap: 20px; align-items: start; }
  @media (min-width: 1080px) { .bsc-sim { grid-template-columns: 380px 1fr; gap: 28px; } }

  .bsc-sim-form { padding: clamp(22px, 2.6vw, 30px); display: grid; gap: 16px; }
  @media (min-width: 1080px) { .bsc-sim-form { position: sticky; top: calc(var(--header-h) + 20px); } }
  .bsc-sim-form-title {
    margin: 0 0 4px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-family: var(--font-display);
    font-weight: 750;
    font-stretch: 88%;
    font-size: 18px;
    text-transform: uppercase;
  }
  .bsc-sim-form-title svg { color: var(--orange); }
  .bsc-sim-field small { font-size: 11px; color: var(--subtle); line-height: 1.4; }
  .bsc-sim-money { position: relative; }
  .bsc-sim-money input { padding-right: 46px !important; font-variant-numeric: tabular-nums; font-weight: 600; }
  .bsc-sim-money b { position: absolute; right: 14px; top: 50%; translate: 0 -50%; font-size: 11px; letter-spacing: 0.12em; color: var(--subtle); }
  .bsc-sim-prazo { margin-left: 6px; color: var(--text); letter-spacing: 0.04em; }

  .bsc-seg {
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--bg) 40%, transparent);
  }
  .bsc-seg button {
    flex: 1;
    padding: 9px 8px;
    border-radius: 9px;
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
    transition: background-color 300ms ease, color 300ms ease;
    line-height: 1.2;
  }
  .bsc-seg button:hover { color: var(--text); }
  .bsc-seg button.is-active { background: var(--fire); color: #fff; }
  .bsc-seg.is-small button { padding: 7px 12px; font-size: 11px; flex: none; }

  .bsc-field input.bsc-range,
  .bsc-range {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 4px;
    margin: 12px 0 4px;
    border-radius: 999px;
    background: var(--line-strong);
    outline: none;
    padding: 0;
    border: 0;
    box-shadow: none;
  }
  .bsc-field input.bsc-range:focus { box-shadow: none; border: 0; }
  .bsc-range::-webkit-slider-runnable-track { height: 4px; border-radius: 999px; background: transparent; }
  .bsc-range::-webkit-slider-thumb { margin-top: -7px; }
  .bsc-range::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 18px;
    height: 18px;
    border-radius: 999px;
    background: #fff;
    border: 4px solid var(--orange);
    cursor: grab;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  }
  .bsc-range::-moz-range-thumb { width: 12px; height: 12px; border-radius: 999px; background: #fff; border: 4px solid var(--orange); cursor: grab; }
  .bsc-sim-marks { display: flex; justify-content: space-between; margin-top: 6px; }
  .bsc-sim-marks button { font-size: 10px; font-weight: 700; color: var(--subtle); padding: 2px 4px; border-radius: 6px; }
  .bsc-sim-marks button.is-active, .bsc-sim-marks button:hover { color: var(--orange); }

  .bsc-sim-summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-bottom: 16px;
  }
  .bsc-sim-summary-text { margin: 6px 0 0; font-size: 14px; color: var(--text); max-width: 520px; }

  .bsc-sim-grid { display: grid; gap: 16px; }
  @media (min-width: 720px) { .bsc-sim-grid { grid-template-columns: 1fr 1fr; } }

  .bsc-bank { padding: 22px; display: flex; flex-direction: column; gap: 18px; position: relative; }
  .bsc-bank.is-best { border-color: color-mix(in srgb, var(--orange) 55%, var(--line)); box-shadow: 0 20px 50px -30px rgba(231, 8, 0, 0.55); }
  .bsc-bank.is-off { opacity: 0.62; }
  .bsc-bank header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
  .bsc-bank h3 { margin: 0; font-size: 26px; }
  .bsc-bank header p { margin: 4px 0 0; font-size: 12px; color: var(--muted); }
  .bsc-badge {
    flex: none;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    padding: 6px 10px;
    border-radius: 999px;
    border: 1px solid var(--line);
    color: var(--muted);
    white-space: nowrap;
  }
  .bsc-badge.is-ok { color: #34d399; border-color: rgba(52, 211, 153, 0.35); background: rgba(52, 211, 153, 0.08); }
  [data-theme="light"] .bsc-badge.is-ok { color: #0f7a52; }
  .bsc-badge.is-bad { color: #ff7a59; border-color: rgba(255, 74, 28, 0.35); background: rgba(255, 74, 28, 0.08); }
  [data-theme="light"] .bsc-badge.is-bad { color: #c41d00; }
  .is-best .bsc-badge { color: #fff; background: var(--fire); border-color: transparent; }

  .bsc-bank-off { margin: 0; font-size: 13px; color: var(--muted); }
  .bsc-bank-main { display: flex; flex-direction: column; gap: 4px; }
  .bsc-bank-main strong { font-size: clamp(28px, 3vw, 36px); font-stretch: 82%; line-height: 1; font-variant-numeric: tabular-nums; }
  .bsc-bank-sub { font-size: 12px; color: var(--muted); }
  .bsc-bank-sub em { font-style: normal; color: var(--orange); }

  .bsc-bank-rows { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 0; padding: 14px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  .bsc-bank-rows dt { font-size: 9.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--subtle); }
  .bsc-bank-rows dd { margin: 4px 0 0; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
  .bsc-bank-rows.is-compra { grid-template-columns: repeat(2, 1fr); }
  .bsc-bank-rows .is-pos dd { color: #34d399; }
  .bsc-bank-rows .is-neg dd { color: var(--orange); }
  [data-theme="light"] .bsc-bank-rows .is-pos dd { color: #15803d; }
  .bsc-bank-max + .bsc-bank-max { margin-top: 8px; }

  .bsc-debts { gap: 10px; }
  .bsc-debt { display: grid; gap: 10px; padding: 12px; border-radius: 14px; border: 1px solid var(--line); background: color-mix(in srgb, var(--panel-2) 55%, transparent); }
  .bsc-debt-head { display: flex; align-items: center; gap: 8px; }
  .bsc-debt-name { flex: 1; min-width: 0; height: 34px; padding: 0 10px; border-radius: 9px; border: 1px solid var(--line); background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 600; outline: none; }
  .bsc-debt-name:focus { border-color: var(--orange); }
  .bsc-debt-del { width: 34px; height: 34px; flex: none; display: grid; place-items: center; border-radius: 9px; color: var(--subtle); border: 1px solid var(--line); }
  .bsc-debt-del:hover { color: var(--orange); border-color: var(--orange); }
  .bsc-debt-add { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 38px; border-radius: 10px; border: 1px dashed var(--line-strong); color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: 0.04em; transition: border-color 250ms ease, color 250ms ease; }
  .bsc-debt-add:hover { border-color: var(--orange); color: var(--text); }
  .bsc-debts > small { font-size: 11px; color: var(--subtle); }

  .bsc-effort-top { display: flex; justify-content: space-between; gap: 10px; font-size: 11px; color: var(--muted); }
  .bsc-effort-bar { margin-top: 8px; height: 5px; border-radius: 999px; background: var(--line); overflow: hidden; }
  .bsc-effort-bar i { display: block; height: 100%; background: linear-gradient(90deg, #34d399, #f5b84a 70%, var(--orange)); transform-origin: left; transition: transform 500ms var(--ease); }
  .is-bad .bsc-effort-bar i { background: var(--fire); }
  .bsc-effort-note { margin: 8px 0 0; font-size: 11px; color: var(--subtle); line-height: 1.45; }

  .bsc-bank-max {
    text-align: left;
    font-size: 12px;
    color: var(--muted);
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px dashed var(--line-strong);
    transition: border-color 300ms ease, color 300ms ease;
  }
  .bsc-bank-max b { color: var(--text); }
  .bsc-bank-max span { float: right; color: var(--orange); font-weight: 700; }
  .bsc-bank-max:hover:not(:disabled) { border-color: var(--orange); color: var(--text); }
  .bsc-bank-max:disabled { cursor: default; }

  .bsc-bank footer { margin-top: auto; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .bsc-bank footer .bsc-link { white-space: nowrap; letter-spacing: 0.14em; }
  .bsc-bank footer .bsc-link:disabled { opacity: 0.4; cursor: default; }

  .bsc-sim-disclaimer { margin: 18px 0 0; display: flex; gap: 8px; align-items: flex-start; font-size: 11.5px; color: var(--subtle); line-height: 1.5; }
  .bsc-sim-disclaimer svg { flex: none; margin-top: 2px; }

  /* Modal */
  .bsc-sim-modal { width: min(760px, 100%); }
  .bsc-sim-modal-head { display: flex; justify-content: space-between; align-items: flex-start; padding: 24px clamp(20px, 3vw, 32px) 8px; }
  .bsc-sim-modal-head h3 { margin: 6px 0 0; font-size: 34px; }
  .bsc-sim-modal-body { padding: 8px clamp(20px, 3vw, 32px) 28px; }
  .bsc-sim-modal-body h4 { margin: 22px 0 10px; font-size: 11px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: var(--subtle); }
  .bsc-sim-kpis { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
  @media (min-width: 600px) { .bsc-sim-kpis { grid-template-columns: repeat(4, 1fr); } }
  .bsc-sim-kpis div { padding: 12px 14px; border-radius: 12px; border: 1px solid var(--line); display: flex; flex-direction: column; gap: 4px; }
  .bsc-sim-kpis span { font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--subtle); }
  .bsc-sim-kpis b { font-size: 15px; font-variant-numeric: tabular-nums; }
  .bsc-sim-costs { list-style: none; margin: 0; padding: 0; }
  .bsc-sim-costs li { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--line); font-size: 13px; color: var(--muted); }
  .bsc-sim-costs b { color: var(--text); font-variant-numeric: tabular-nums; }
  .bsc-sim-costs li.is-total { color: var(--text); font-weight: 700; border-top-color: var(--line-strong); }
  .bsc-sim-costs li.is-total b { color: var(--orange); }
  .bsc-sim-notes { margin: 14px 0 0; padding-left: 18px; font-size: 12px; color: var(--muted); display: grid; gap: 4px; }
  .bsc-sim-plan-head { display: flex; justify-content: space-between; align-items: center; }
  .bsc-sim-plan-head h4 { margin-bottom: 10px; }
  .bsc-sim-table { max-height: 300px; overflow: auto; border: 1px solid var(--line); border-radius: 12px; }
  .bsc-sim-table table { width: 100%; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
  .bsc-sim-table th { position: sticky; top: 0; background: var(--panel-2); text-align: right; padding: 9px 10px; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--subtle); }
  .bsc-sim-table td { text-align: right; padding: 7px 10px; border-top: 1px solid var(--line); color: var(--muted); white-space: nowrap; }
  .bsc-sim-table th:first-child, .bsc-sim-table td:first-child { text-align: left; }
`;
