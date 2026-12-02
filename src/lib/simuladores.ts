/* =========================================================
   SIMULADORES DE CRÉDITO — motores de cálculo

   Reproduzem as fórmulas das folhas de cálculo dos bancos parceiros:
   • Atlântico — "Simulador Payroll Atlântico (novas taxas)"
   • ABSA      — "Simulador Absa Scheme Loan Agent Sales (Seguradora Sanlam)"
   • FCB       — "Simulador de Crédito FCB (new rates June 09 2025)"
   • FDH       — "Simulador de Crédito Retalho Final V2"

   Para actualizar taxas, altere apenas a secção TAXAS abaixo.
   Os resultados são indicativos: a decisão final é sempre do banco.
========================================================= */

export type BankId = "atlantico" | "absa" | "fcb" | "fdh";
export type Sector = "publico" | "mint";

/** Crédito que o novo banco liquida (compra de dívida) */
export interface Divida {
  credor?: string;
  /** Valor para liquidar hoje (capital em dívida) */
  saldo: number;
  /** Prestação mensal que hoje é descontada no salário */
  prestacao: number;
}

export interface SimInput {
  /** Salário líquido actual (o que recebe, já com todos os descontos) */
  liquido: number;
  /** Salário bruto (usado pelo FCB nos escalões de capacidade) */
  bruto?: number;
  /** Prestações de outros créditos já descontadas no salário */
  outrasPrestacoes: number;
  montante: number;
  prazo: number;
  sector: Sector;
  idade?: number;
  /** Compra de dívida: créditos a liquidar com o novo empréstimo */
  dividas?: Divida[];
}

export interface CompraDivida {
  saldoTotal: number;
  /** Prestações que deixam de ser descontadas (somadas ao líquido: salário reconstruído) */
  prestacoesLibertadas: number;
  liquidoReconstruido: number;
  /** O que sobra para o cliente depois de liquidar as dívidas */
  valorFinal: number;
  /** Montante mínimo para cobrir as dívidas e os custos iniciais */
  montanteMinimo: number;
  /** Prestações antigas − prestação nova (positivo = paga menos por mês) */
  diferencaMensal: number;
  viavel: boolean;
}

export interface Encargo {
  label: string;
  valor: number;
}

export interface AmortRow {
  n: number;
  prestacao: number;
  juros: number;
  capital: number;
  outros: number;
  saldo: number;
}

export interface SimResult {
  bank: BankId;
  nome: string;
  produto: string;
  disponivel: boolean;
  motivoIndisponivel?: string;
  prazo: number;
  prazoAjustado: boolean;
  taxaAnual: number;
  prestacao: number;
  encargosIniciais: Encargo[];
  totalEncargosIniciais: number;
  valorAReceber: number;
  valorAReceberEstimado?: boolean;
  totalAReembolsar: number;
  taxaEsforco: number | null;
  limiteEsforco: number | null;
  /** true = dentro dos critérios; false = fora; null = o banco não define critério na folha */
  dentroCriterios: boolean | null;
  criterioTexto: string;
  montanteMaximo: number | null;
  notas: string[];
  plano: AmortRow[];
  compra?: CompraDivida;
}

/* =========================================================
   TAXAS (actualize aqui quando os bancos mudarem as condições)
========================================================= */

export const TAXAS = {
  atlantico: {
    actualizadoEm: "Folha 'Novas taxas'",
    taxaPorPrazo: { 6: 0.6525, 9: 0.6525, 12: 0.6525, 15: 0.6525, 18: 0.6525, 24: 0.6525, 36: 0.599, 48: 0.599, 60: 0.5257, 72: 0.5257 } as Record<number, number>,
    comissaoOrganizacao: 0.005,
    comissaoMinima: 300,
    taxaNotario: 300,
    seguroMensal: 0.00085,
    rendimentoResidualMinimo: 3000,
  },
  absa: {
    actualizadoEm: "Folha 'Scheme Loan Agent Sales'",
    taxaAnual: 0.265,
    prazoMax: 72,
    montanteMin: 3000,
    idadeMax: 65,
    comissaoPreparos: 0.025,
    seguroVidaAnual: 0.0085,
    /** A folha calcula o DSR mas não define um limite. Preencha quando o banco confirmar (ex.: 0.5). */
    dsrMax: null as number | null,
  },
  fcb: {
    actualizadoEm: "New rates June 09 2025",
    taxaPorPrazo: { 6: 0.45, 9: 0.45, 12: 0.42, 24: 0.41, 36: 0.405, 48: 0.385, 60: 0.375, 72: 0.36, 84: 0.35 } as Record<number, number>,
    seguroMensal: 0.00109,
    taxaAdministrativa: 0.12,
    seloSobreJurosETaxa: 0.02,
  },
  fdh: {
    actualizadoEm: "Simulador Retalho Final V2",
    taxaAnual: 0.32,
    prazoMax: 60,
    comissaoPreparo: 0.015,
    comissaoDesembolso: 0.01,
    esforcoMax: 0.5,
    seguroPorPrazo: [
      { ate: 12, taxa: 0.02 },
      { ate: 24, taxa: 0.035 },
      { ate: 36, taxa: 0.0425 },
      { ate: 48, taxa: 0.05 },
      { ate: 60, taxa: 0.055 },
    ],
  },
};

/* Valores de fábrica (das folhas de cálculo), para repor no painel */
export const TAXAS_ORIGINAIS: typeof TAXAS = JSON.parse(JSON.stringify(TAXAS));

/** Volta aos valores de fábrica (usado no painel para pré-visualizar alterações) */
export function reporTaxas() {
  const orig = JSON.parse(JSON.stringify(TAXAS_ORIGINAIS)) as typeof TAXAS;
  (Object.keys(TAXAS) as (keyof typeof TAXAS)[]).forEach((k) => {
    Object.assign(TAXAS[k], orig[k]);
  });
}

/**
 * Aplica as taxas guardadas no painel (tabela simulator_rates).
 * Só substitui campos conhecidos e com o tipo certo; o resto mantém o valor de fábrica.
 */
export function aplicarTaxas(rows: { bank: string; config: Record<string, unknown> }[]) {
  for (const row of rows) {
    const alvo = (TAXAS as Record<string, Record<string, unknown>>)[row.bank];
    if (!alvo || !row.config || typeof row.config !== "object") continue;
    for (const [k, v] of Object.entries(row.config)) {
      if (!(k in alvo)) continue;
      const atual = alvo[k];
      const okTipo =
        (typeof atual === "number" && typeof v === "number" && Number.isFinite(v)) ||
        (typeof atual === "string" && typeof v === "string") ||
        (atual === null && (v === null || typeof v === "number")) ||
        (k === "dsrMax" && (v === null || typeof v === "number")) ||
        (Array.isArray(atual) && Array.isArray(v) && v.length > 0) ||
        (typeof atual === "object" && atual !== null && !Array.isArray(atual) && typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length > 0);
      if (!okTipo) continue;
      if (typeof atual === "object" && atual !== null && !Array.isArray(atual) && !Array.isArray(v)) {
        // tabela de taxas por prazo: chaves numéricas → número
        const limpo: Record<number, number> = {};
        for (const [pz, tx] of Object.entries(v as Record<string, unknown>)) {
          const n = Number(pz);
          if (Number.isFinite(n) && n > 0 && typeof tx === "number" && tx > 0 && tx < 2) limpo[n] = tx;
        }
        if (Object.keys(limpo).length) alvo[k] = limpo;
      } else if (Array.isArray(v)) {
        // escalões de seguro: [{ ate, taxa }] ordenados por prazo
        const limpo = (v as unknown[])
          .filter((x): x is { ate: number; taxa: number } => {
            const o = x as { ate?: unknown; taxa?: unknown };
            return !!o && typeof o.ate === "number" && o.ate > 0 && typeof o.taxa === "number" && o.taxa >= 0 && o.taxa < 1;
          })
          .map((x) => ({ ate: x.ate, taxa: x.taxa }))
          .sort((a, b) => a.ate - b.ate);
        if (limpo.length) alvo[k] = limpo;
      } else {
        alvo[k] = v;
      }
    }
  }
}

/* =========================================================
   FUNÇÕES FINANCEIRAS (equivalentes às do Excel)
========================================================= */

/** Prestação de uma renda constante (PMT do Excel, devolvida como positivo) */
export function pmt(rate: number, n: number, pv: number) {
  if (n <= 0) return 0;
  if (rate === 0) return pv / n;
  return (pv * rate) / (1 - Math.pow(1 + rate, -n));
}

/** Total de juros de 1 a n (−CUMIPMT do Excel para o empréstimo inteiro) */
export function totalJuros(rate: number, n: number, pv: number) {
  return pmt(rate, n, pv) * n - pv;
}

/** Plano francês: juros e capital por mês */
function planoFrances(rate: number, n: number, pv: number, extra: (k: number, juros: number) => number): AmortRow[] {
  const p = pmt(rate, n, pv);
  const rows: AmortRow[] = [];
  let saldo = pv;
  for (let k = 1; k <= n; k++) {
    const juros = saldo * rate;
    const capital = p - juros;
    saldo = Math.max(0, saldo - capital);
    const outros = extra(k, juros);
    rows.push({ n: k, prestacao: p + outros, juros, capital, outros, saldo });
  }
  return rows;
}

/** Imposto de selo sobre o crédito (regra comum: < 12 meses por mês; 1–5 anos 0,4%; > 5 anos 0,5%) */
function seloPorPrazo(n: number, opts: { ate12PorMes?: boolean; limite04: number }) {
  if (n < 12) return opts.ate12PorMes ? 0.0003 * n : 0.003;
  if (n <= opts.limite04) return 0.004;
  return 0.005;
}

/** Escolhe o prazo permitido mais próximo (sem ultrapassar o pedido, se possível) */
function ajustarPrazo(pedido: number, permitidos: number[]) {
  const sorted = [...permitidos].sort((a, b) => a - b);
  const abaixo = sorted.filter((p) => p <= pedido);
  const prazo = abaixo.length ? abaixo[abaixo.length - 1] : sorted[0];
  return { prazo, ajustado: prazo !== pedido };
}

function range(a: number, b: number) {
  return Array.from({ length: b - a + 1 }, (_, i) => a + i);
}

/** Maior montante (múltiplo de 500 MT) que cumpre o critério do banco */
function procurarMaximo(ok: (montante: number) => boolean, max = 5_000_000) {
  if (!ok(1000)) return 0;
  let lo = 1000;
  let hi = max;
  if (ok(hi)) return hi;
  while (hi - lo > 5) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return Math.floor(lo / 500) * 500;
}

/* =========================================================
   ATLÂNTICO — Crédito ao Funcionário Público (Payroll)
========================================================= */

function atlanticoCalc(P: number, n: number) {
  const t = TAXAS.atlantico;
  const taxa = t.taxaPorPrazo[n];
  const prestCredito = pmt(taxa / 12, n, P);
  const selo = P * seloPorPrazo(n, { ate12PorMes: true, limite04: 60 });
  const seguroTotal = P * t.seguroMensal * n;
  const prestacao = prestCredito + selo / n + seguroTotal / n;
  const comissao = Math.max(t.comissaoMinima, P * t.comissaoOrganizacao);
  return { taxa, prestCredito, selo, seguroTotal, prestacao, comissao };
}

export function simularAtlantico(i: SimInput): SimResult {
  const t = TAXAS.atlantico;
  const { prazo, ajustado } = ajustarPrazo(i.prazo, Object.keys(t.taxaPorPrazo).map(Number));
  const c = atlanticoCalc(i.montante, prazo);
  const renda = i.liquido;
  const limite = renda < 15000 ? 0.3333 : 0.5;
  const crit = (prest: number) => prest / renda <= limite && renda - prest >= t.rendimentoResidualMinimo;

  return {
    bank: "atlantico",
    nome: "Atlântico",
    produto: "Crédito ao Funcionário Público (Payroll)",
    disponivel: true,
    prazo,
    prazoAjustado: ajustado,
    taxaAnual: c.taxa,
    prestacao: c.prestacao,
    encargosIniciais: [
      { label: "Comissão de organização", valor: c.comissao },
      { label: "Taxa administrativa (notário)", valor: t.taxaNotario },
    ],
    totalEncargosIniciais: c.comissao + t.taxaNotario,
    valorAReceber: i.montante - c.comissao - t.taxaNotario,
    totalAReembolsar: c.prestacao * prazo + c.comissao + t.taxaNotario,
    taxaEsforco: renda > 0 ? c.prestacao / renda : null,
    limiteEsforco: limite,
    dentroCriterios: renda > 0 ? crit(c.prestacao) : false,
    criterioTexto: `Esforço até ${Math.round(limite * 10000) / 100}% do líquido e sobra mínima de ${t.rendimentoResidualMinimo.toLocaleString("pt-PT")} MT`,
    montanteMaximo: renda > 0 ? procurarMaximo((m) => crit(atlanticoCalc(m, prazo).prestacao)) : 0,
    notas: [
      "Imposto de selo e seguro (0,085%/mês) incluídos na prestação.",
      "Entidades com protocolo, ex.: CEDSIF, MINT, Defesa, Hospital Geral da Machava.",
    ],
    plano: planoFrances(c.taxa / 12, prazo, i.montante, () => c.selo / prazo + c.seguroTotal / prazo),
  };
}

/* =========================================================
   ABSA — Scheme Loan (Seguradora Sanlam)
========================================================= */

function absaCalc(P: number, n: number) {
  const t = TAXAS.absa;
  const r = t.taxaAnual;
  const base45 = P + (P * r * 45) / 360;
  const base30 = P + (P * r * 30) / 360;
  const prestacao = pmt(r / 12, n, base45) + (totalJuros(r / 12, n, base30) / n) * 0.02;
  const preparos = P * t.comissaoPreparos;
  const selo = P * (n < 12 ? 0.003 : n <= 48 ? 0.004 : 0.005);
  const seguro = (P * t.seguroVidaAnual * n) / 12;
  return { r, base45, prestacao, preparos, selo, seguro };
}

export function simularAbsa(i: SimInput): SimResult {
  const t = TAXAS.absa;
  const { prazo, ajustado } = ajustarPrazo(i.prazo, range(1, t.prazoMax));
  const c = absaCalc(i.montante, prazo);
  const rendimento = i.liquido + i.outrasPrestacoes;
  const dsr = rendimento > 0 ? (c.prestacao + i.outrasPrestacoes) / rendimento : null;
  const encargos = c.preparos + c.selo + c.seguro;
  const idadeOk = !i.idade || i.idade <= t.idadeMax;
  const montanteOk = i.montante >= t.montanteMin;
  const disponivel = idadeOk && montanteOk;
  const crit =
    t.dsrMax == null
      ? null
      : (m: number) => (absaCalc(m, prazo).prestacao + i.outrasPrestacoes) / rendimento <= (t.dsrMax as number);

  return {
    bank: "absa",
    nome: "ABSA",
    produto: "Scheme Loan · Seguro Sanlam",
    disponivel,
    motivoIndisponivel: !idadeOk
      ? `Idade máxima: ${t.idadeMax} anos.`
      : !montanteOk
        ? `Montante mínimo: ${t.montanteMin.toLocaleString("pt-PT")} MT.`
        : undefined,
    prazo,
    prazoAjustado: ajustado,
    taxaAnual: c.r,
    prestacao: c.prestacao,
    encargosIniciais: [
      { label: "Comissão de preparos (2,5%)", valor: c.preparos },
      { label: "Imposto de selo", valor: c.selo },
      { label: "Seguro de vida (0,85%/ano)", valor: c.seguro },
    ],
    totalEncargosIniciais: encargos,
    valorAReceber: i.montante - encargos,
    totalAReembolsar: c.prestacao * prazo + encargos,
    taxaEsforco: dsr,
    limiteEsforco: t.dsrMax,
    // Sem limite definido pelo banco: só se marca como fora quando a prestação
    // ultrapassa o próprio rendimento (DSR ≥ 100%).
    dentroCriterios: dsr == null ? false : crit ? crit(i.montante) : dsr >= 1 ? false : null,
    criterioTexto:
      t.dsrMax == null
        ? dsr != null && dsr >= 1
          ? "A prestação ultrapassa o rendimento indicado"
          : "Taxa de esforço (DSR) avaliada pelo banco caso a caso"
        : `Taxa de esforço (DSR) até ${Math.round(t.dsrMax * 100)}%`,
    montanteMaximo: crit && rendimento > 0 ? procurarMaximo(crit) : null,
    notas: [
      "Inclui juros intercalares no início do contrato.",
      "Disponível para trabalhadores de empresas com protocolo Scheme Loan.",
    ],
    plano: planoFrances(c.r / 12, prazo, c.base45, () => c.prestacao - pmt(c.r / 12, prazo, c.base45)),
  };
}

/* =========================================================
   FCB — Crédito pessoal
========================================================= */

function fcbCalc(P: number, n: number) {
  const t = TAXAS.fcb;
  const r = t.taxaPorPrazo[n];
  const taxaAdm = (P * t.taxaAdministrativa) / n;
  const prestacao =
    pmt(r / 12, n, P) + P * t.seguroMensal + (r / 12) * P * t.seloSobreJurosETaxa + taxaAdm + taxaAdm * t.seloSobreJurosETaxa;
  const juros = totalJuros(r / 12, n, P);
  const encargosTotais =
    P * t.seguroMensal * n + P * t.taxaAdministrativa + P * t.taxaAdministrativa * 0.02 + juros * 0.02 + juros;
  const seloDesembolso = P * (n < 12 ? 0.0003 * n : n < 60 ? 0.004 : 0.005);
  return { r, prestacao, encargosTotais, seloDesembolso, taxaAdm };
}

/** Escalões de capacidade do FCB (salário bruto e líquido) */
export function capacidadeFcb(bruto: number, liquido: number) {
  if (bruto > 8400 && bruto <= 15000 && liquido >= 8000) return liquido / 3;
  if (bruto > 15000 && liquido >= 8000 && liquido <= 15000) return liquido / 3;
  if (liquido > 15000) return liquido * 0.5;
  if (bruto === 8400 && liquido >= 6000) return liquido / 3;
  return 0;
}

export function simularFcb(i: SimInput): SimResult {
  const t = TAXAS.fcb;
  const { prazo, ajustado } = ajustarPrazo(i.prazo, Object.keys(t.taxaPorPrazo).map(Number));
  const c = fcbCalc(i.montante, prazo);
  const bruto = i.bruto && i.bruto > 0 ? i.bruto : i.liquido;
  const capacidade = capacidadeFcb(bruto, i.liquido);
  const crit = (m: number) => fcbCalc(m, prazo).prestacao <= capacidade;

  return {
    bank: "fcb",
    nome: "FCB",
    produto: "Crédito pessoal",
    disponivel: true,
    prazo,
    prazoAjustado: ajustado,
    taxaAnual: c.r,
    prestacao: c.prestacao,
    encargosIniciais: [{ label: "Imposto de selo sobre o desembolso", valor: c.seloDesembolso }],
    totalEncargosIniciais: c.seloDesembolso,
    valorAReceber: i.montante - c.seloDesembolso,
    valorAReceberEstimado: true,
    totalAReembolsar: i.montante + c.encargosTotais,
    taxaEsforco: i.liquido > 0 ? c.prestacao / i.liquido : null,
    limiteEsforco: i.liquido > 0 && capacidade > 0 ? capacidade / i.liquido : 0,
    dentroCriterios: capacidade > 0 && c.prestacao <= capacidade,
    criterioTexto:
      capacidade > 0
        ? `Prestação até ${Math.round(capacidade).toLocaleString("pt-PT")} MT (${capacidade / i.liquido > 0.4 ? "50%" : "1/3"} do líquido)`
        : "Sem capacidade: o FCB exige líquido a partir de 8 000 MT (ou 6 000 MT com bruto de 8 400 MT)",
    montanteMaximo: capacidade > 0 ? procurarMaximo(crit) : 0,
    notas: [
      "Prestação inclui seguro (0,109%/mês), taxa administrativa (12% repartida) e imposto de selo.",
      bruto === i.liquido && !i.bruto ? "Sem salário bruto indicado: usado o líquido nos escalões." : "",
    ].filter(Boolean),
    plano: planoFrances(c.r / 12, prazo, i.montante, (_k, juros) => {
      const fixo = i.montante * t.seguroMensal + c.taxaAdm * 1.02;
      return fixo + juros * 0.02;
    }),
  };
}

/* =========================================================
   FDH — Crédito Retalho
========================================================= */

function fdhCalc(P: number, n: number) {
  const t = TAXAS.fdh;
  const r = t.taxaAnual;
  const juros = totalJuros(r / 12, n, P);
  const seloJuros = (juros / n) * 0.02;
  const prestacao = pmt(r / 12, n, P) + seloJuros;
  const segTaxa = (t.seguroPorPrazo.find((s) => n <= s.ate) ?? t.seguroPorPrazo[t.seguroPorPrazo.length - 1]).taxa;
  const seguro = P * segTaxa;
  const preparo = P * t.comissaoPreparo;
  const desembolso = P * t.comissaoDesembolso;
  const selo = P * (n <= 11 ? 0.0003 : n <= 59 ? 0.004 : 0.005);
  return { r, prestacao, seloJuros, seguro, segTaxa, preparo, desembolso, selo };
}

export function simularFdh(i: SimInput): SimResult {
  const t = TAXAS.fdh;
  const { prazo, ajustado } = ajustarPrazo(i.prazo, range(1, t.prazoMax));
  const c = fdhCalc(i.montante, prazo);
  const reconstruido = i.liquido + i.outrasPrestacoes;
  const esforco = reconstruido > 0 ? (c.prestacao + i.outrasPrestacoes) / reconstruido : null;
  const crit = (m: number) => (fdhCalc(m, prazo).prestacao + i.outrasPrestacoes) / reconstruido <= t.esforcoMax;
  const encargos = c.seguro + c.preparo + c.desembolso + c.selo;
  const disponivel = i.sector !== "mint";

  return {
    bank: "fdh",
    nome: "FDH",
    produto: "Crédito Retalho",
    disponivel,
    motivoIndisponivel: disponivel ? undefined : "O FDH não financia clientes do Ministério do Interior.",
    prazo,
    prazoAjustado: ajustado,
    taxaAnual: c.r,
    prestacao: c.prestacao,
    encargosIniciais: [
      { label: `Seguro (${(c.segTaxa * 100).toLocaleString("pt-PT")}%)`, valor: c.seguro },
      { label: "Comissão de preparo (1,5%)", valor: c.preparo },
      { label: "Comissão de desembolso (1%)", valor: c.desembolso },
      { label: "Imposto de selo", valor: c.selo },
    ],
    totalEncargosIniciais: encargos,
    valorAReceber: i.montante - encargos,
    totalAReembolsar: c.prestacao * prazo + encargos,
    taxaEsforco: esforco,
    limiteEsforco: t.esforcoMax,
    dentroCriterios: esforco == null ? false : esforco <= t.esforcoMax,
    criterioTexto: "Taxa de esforço até 50% do salário (incluindo outras prestações)",
    montanteMaximo: reconstruido > 0 ? procurarMaximo(crit) : 0,
    notas: ["Imposto de selo sobre os juros incluído na prestação."],
    plano: planoFrances(c.r / 12, prazo, i.montante, () => c.seloJuros),
  };
}

/* =========================================================
   COMPARAÇÃO
========================================================= */

export const BANKS: { id: BankId; nome: string; simular: (i: SimInput) => SimResult }[] = [
  { id: "fdh", nome: "FDH", simular: simularFdh },
  { id: "fcb", nome: "FCB", simular: simularFcb },
  { id: "absa", nome: "ABSA", simular: simularAbsa },
  { id: "atlantico", nome: "Atlântico", simular: simularAtlantico },
];

/* =========================================================
   COMPRA DE DÍVIDA
   Como nas folhas do FDH ("Compra de dívida" / "Depois da compra"),
   do FCB ("Prestação à liquidar" somada ao líquido) e do ABSA
   ("Compra de Dívida 1–5" abatidas ao valor líquido). O Atlântico não faz compra de dívida.
   • as prestações das dívidas compradas deixam de ser descontadas,
     por isso voltam a contar no salário (líquido reconstruído);
   • o saldo das dívidas é pago pelo banco e sai do valor a receber.
========================================================= */

/** Bancos que aceitam compra de dívida (o Atlântico não faz) */
export const BANCOS_COM_COMPRA: BankId[] = ["fdh", "fcb", "absa"];

export function simularComCompra(simular: (i: SimInput) => SimResult, i: SimInput): SimResult {
  const dividas = (i.dividas ?? []).filter((d) => d.saldo > 0 || d.prestacao > 0);
  if (!dividas.length) return simular(i);

  const saldoTotal = dividas.reduce((a, d) => a + Math.max(0, d.saldo), 0);
  const libertadas = dividas.reduce((a, d) => a + Math.max(0, d.prestacao), 0);
  const base: SimInput = { ...i, liquido: i.liquido + libertadas, dividas: undefined };
  const r = simular(base);
  if (!r.disponivel) return r;
  if (!BANCOS_COM_COMPRA.includes(r.bank)) {
    return {
      ...r,
      disponivel: false,
      dentroCriterios: false,
      motivoIndisponivel: `O ${r.nome} não faz compra de dívida. Pode simular aqui um crédito novo.`,
    };
  }

  // Montante mínimo: dívidas + custos iniciais (que também crescem com o montante)
  let m = saldoTotal;
  for (let k = 0; k < 6; k++) {
    const custos = simular({ ...base, montante: Math.max(m, 1) }).totalEncargosIniciais;
    const next = saldoTotal + custos;
    if (Math.abs(next - m) < 1) break;
    m = next;
  }
  const montanteMinimo = Math.ceil(m / 500) * 500;
  const valorFinal = r.valorAReceber - saldoTotal;
  const cabeNoMaximo = r.montanteMaximo == null || r.montanteMaximo >= montanteMinimo;
  const viavel = valorFinal >= 0 && cabeNoMaximo;

  const compra: CompraDivida = {
    saldoTotal,
    prestacoesLibertadas: libertadas,
    liquidoReconstruido: base.liquido,
    valorFinal,
    montanteMinimo,
    diferencaMensal: libertadas - r.prestacao,
    viavel,
  };

  const out: SimResult = {
    ...r,
    compra,
    notas: [
      `Compra de dívida: as prestações a liquidar (${Math.round(libertadas).toLocaleString("pt-PT")} MT) voltam a contar no salário, que passa a ${Math.round(base.liquido).toLocaleString("pt-PT")} MT para a análise.`,
      ...r.notas,
    ],
  };

  if (!cabeNoMaximo && r.montanteMaximo != null) {
    out.dentroCriterios = false;
    out.criterioTexto =
      r.montanteMaximo > 0
        ? `Para liquidar as dívidas precisa de pelo menos ${montanteMinimo.toLocaleString("pt-PT")} MT, acima do que este banco empresta (${r.montanteMaximo.toLocaleString("pt-PT")} MT).`
        : "Sem capacidade para comprar estas dívidas com os dados indicados.";
  } else if (valorFinal < 0) {
    out.dentroCriterios = false;
    out.criterioTexto = `O montante não chega para liquidar as dívidas: peça pelo menos ${montanteMinimo.toLocaleString("pt-PT")} MT.`;
  }
  return out;
}

export function compararBancos(i: SimInput) {
  return BANKS.map((b) => simularComCompra(b.simular, i));
}

export const PRAZOS_SUGERIDOS = [12, 24, 36, 48, 60, 72, 84];
