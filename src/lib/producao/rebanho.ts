// Retorno do rebanho como investimento: compras (saídas de caixa nas datas)
// contra o valor de mercado de hoje, comparado com o mesmo dinheiro no CDI.

export type Fluxo = { data: string; valor: number }; // ISO yyyy-mm-dd; valor em centavos (negativo = saída)

const DIA = 86_400_000;
const dias = (de: string, ate: string) => Math.round((Date.parse(ate) - Date.parse(de)) / DIA);

/** TIR anual com datas exatas (XIRR, base 365). Null sem troca de sinal ou sem convergência. */
export function xirr(fluxos: Fluxo[]): number | null {
  if (!fluxos.some((f) => f.valor < 0) || !fluxos.some((f) => f.valor > 0)) return null;
  const inicio = fluxos.reduce((m, f) => (f.data < m ? f.data : m), fluxos[0].data);
  const vpl = (taxa: number) => fluxos.reduce((s, f) => s + f.valor / Math.pow(1 + taxa, dias(inicio, f.data) / 365), 0);
  let baixa = -0.9999;
  let alta = 1e6;
  if (vpl(baixa) * vpl(alta) > 0) return null;
  for (let i = 0; i < 300; i++) {
    const meio = (baixa + alta) / 2;
    if (vpl(baixa) * vpl(meio) <= 0) alta = meio;
    else baixa = meio;
  }
  return (baixa + alta) / 2;
}

/**
 * Fator do CDI entre duas datas, a partir do CDI mensal ("yyyy-mm" → % no mês),
 * proporcional aos dias corridos de cada mês. O mês sem taxa (o corrente, antes
 * da primeira divulgação) usa a do último mês conhecido. Null sem nenhuma taxa.
 */
export function fatorCdi(mensal: Record<string, number>, de: string, ate: string): number | null {
  const meses = Object.keys(mensal).sort();
  if (!meses.length || ate <= de) return meses.length ? 1 : null;
  let fator = 1;
  let cursor = de;
  while (cursor < ate) {
    const [a, m] = cursor.slice(0, 7).split("-").map(Number);
    const proximoMes = new Date(Date.UTC(a, m, 1)).toISOString().slice(0, 10);
    const fim = proximoMes < ate ? proximoMes : ate;
    const diasNoMes = new Date(Date.UTC(a, m, 0)).getUTCDate();
    const chave = cursor.slice(0, 7);
    const taxa = mensal[chave] ?? mensal[meses.filter((k) => k <= chave).at(-1) ?? ""];
    if (taxa === undefined) return null;
    fator *= Math.pow(1 + taxa / 100, dias(cursor, fim) / diasNoMes);
    cursor = fim;
  }
  return fator;
}

export type RetornoRebanho = {
  investido: number; // centavos
  valorHoje: number;
  ganho: number;
  roi: number; // no período
  dias: number; // desde a primeira compra
  tirAno: number | null;
  tirMes: number | null;
  cdiPeriodo: number | null; // rendimento do CDI no mesmo período (fração)
  cdiAno: number | null; // o mesmo, ao ano
  valorNoCdi: number | null; // as mesmas compras aplicadas no CDI
  empatePorCabeca: number | null; // preço por cabeça que empata com o CDI
};

export function retornoRebanho(p: { compras: Fluxo[]; valorHoje: number; cabecas: number; ate: string; cdi: Record<string, number> }): RetornoRebanho | null {
  const compras = p.compras.filter((c) => c.valor > 0 && c.data <= p.ate);
  const investido = compras.reduce((s, c) => s + c.valor, 0);
  if (!investido) return null;
  const inicio = compras.reduce((m, c) => (c.data < m ? c.data : m), compras[0].data);
  const fluxos: Fluxo[] = [...compras.map((c) => ({ data: c.data, valor: -c.valor })), { data: p.ate, valor: p.valorHoje }];
  const tirAno = xirr(fluxos);
  const fatores = compras.map((c) => fatorCdi(p.cdi, c.data, p.ate));
  const valorNoCdi = fatores.every((f) => f !== null) ? Math.round(compras.reduce((s, c, i) => s + c.valor * fatores[i]!, 0)) : null;
  const d = dias(inicio, p.ate);
  const cdiPeriodo = valorNoCdi !== null ? valorNoCdi / investido - 1 : null;
  return {
    investido,
    valorHoje: p.valorHoje,
    ganho: p.valorHoje - investido,
    roi: p.valorHoje / investido - 1,
    dias: d,
    tirAno,
    tirMes: tirAno !== null ? Math.pow(1 + tirAno, 30 / 365) - 1 : null,
    cdiPeriodo,
    cdiAno: cdiPeriodo !== null && d > 0 ? Math.pow(1 + cdiPeriodo, 365 / d) - 1 : null,
    valorNoCdi,
    empatePorCabeca: valorNoCdi !== null && p.cabecas > 0 ? Math.round(valorNoCdi / p.cabecas) : null,
  };
}
