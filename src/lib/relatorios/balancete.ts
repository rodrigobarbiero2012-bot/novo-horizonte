import { CUSTEIO_FORA_DOS_CULTIVOS } from "../gerencial/investimento";
import type { PartidaContabil } from "../contabil/tipos";
import type { Relatorio } from "./excel";

// Balancete e resultados por negócio, no formato que o Antonio usa na planilha
// "planificacao contabilidade novo horizonte" (abas Balancete tabela, balancete
// sds anuais e demos). Decisão de 25/12/2026: balancete mensal e anual agrupado
// pelos grupos dele (Cta Demonstração) e as análises Resultado do café, do
// maracujá, do gado, do sítio todo e Custo da cafeicultura.

export const MESES_CURTOS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

type Macro = "Ativo" | "Passivo e patrimônio" | "Resultado";

/** Grupo da conta no balancete (os nomes dos grupos são os da planilha do Antonio). */
export function grupoDaConta(conta: string, categoria: string): { macro: Macro; grupo: string } {
  const n = conta.toLowerCase();
  switch (categoria) {
    case "Ativo Caixa/Banco":
      return { macro: "Ativo", grupo: n.includes("cocred") ? "Cocred" : n.includes("bradesco") ? "Bradesco" : n.includes("brasil") ? "Banco do Brasil" : conta };
    case "Ativo Aplicação Financeira":
      return { macro: "Ativo", grupo: n.includes("capitaliza") ? "Títulos Capitalização" : "Aplicação Financeira" };
    case "Ativo Estoque":
      return { macro: "Ativo", grupo: n.includes("gado") ? "Gado" : "Estoques" };
    case "Ativo Imobilizado":
      return {
        macro: "Ativo",
        grupo: n.includes("cafezal")
          ? "Plantações Café"
          : n.includes("terra")
            ? "Terra Nua e Benfeitorias"
            : n.includes("máquina") || n.includes("maquina")
              ? "Máquinas e Equipamentos"
              : n.includes("veículo") || n.includes("veiculo")
                ? "Veículos"
                : n.includes("prédio") || n.includes("predio")
                  ? "Prédios"
                  : "Outros bens",
      };
    case "Passivo Empréstimo":
      return { macro: "Passivo e patrimônio", grupo: n.includes("trator") || n.includes("bradesco") ? "Finame Agrícola" : "Financiamentos Custeio" };
    case "Passivo Fornecedor":
      return { macro: "Passivo e patrimônio", grupo: "Contas a Pagar" };
    case "PL Capital Sócio":
      return { macro: "Passivo e patrimônio", grupo: n.includes("implanta") ? "Implantação Saldos" : "CC ACM (recursos próprios)" };
    case "Receita":
      return { macro: "Resultado", grupo: "Receitas" };
    case "Custeio":
      return { macro: "Resultado", grupo: "Custeio" };
    case "Despesa Administrativa":
      return { macro: "Resultado", grupo: "Despesas administrativas" };
    case "Despesa Financeira":
      return { macro: "Resultado", grupo: "Despesas financeiras" };
    default:
      return { macro: "Resultado", grupo: "Outras receitas e baixas" };
  }
}

const ORDEM_MACRO: Macro[] = ["Ativo", "Passivo e patrimônio", "Resultado"];

type Coluna = (p: PartidaContabil) => number | null; // índice da coluna onde a partida entra, ou null

/** Monta as linhas agrupadas (macro → grupo → conta) somando cada partida na coluna que `coluna` indicar. */
function linhasAgrupadas(partidas: PartidaContabil[], nColunas: number, coluna: Coluna, acumular = false): Relatorio["linhas"] {
  const porConta = new Map<string, { macro: Macro; grupo: string; valores: number[] }>();
  for (const p of partidas) {
    const i = coluna(p);
    if (i === null) continue;
    const nome = p.conta ?? "?";
    const c = porConta.get(nome) ?? { ...grupoDaConta(nome, p.categoria), valores: Array(nColunas).fill(0) };
    c.valores[i] += p.valorCentavos;
    porConta.set(nome, c);
  }
  if (acumular) for (const c of porConta.values()) for (let i = 1; i < nColunas; i++) c.valores[i] += c.valores[i - 1];
  const linhas: Relatorio["linhas"] = [];
  for (const macro of ORDEM_MACRO) {
    const contas = [...porConta.entries()].filter(([, c]) => c.macro === macro && c.valores.some((v) => v !== 0));
    if (!contas.length) continue;
    linhas.push({ rotulo: macro, estilo: "secao", valores: [] });
    const grupos = [...new Set(contas.map(([, c]) => c.grupo))];
    for (const g of grupos) {
      const doGrupo = contas.filter(([, c]) => c.grupo === g).sort(([a], [b]) => a.localeCompare(b, "pt-BR"));
      linhas.push({ rotulo: g, estilo: "total", valores: Array.from({ length: nColunas }, (_, i) => doGrupo.reduce((s, [, c]) => s + c.valores[i], 0)) });
      if (doGrupo.length > 1 || doGrupo[0][0] !== g) for (const [nome, c] of doGrupo) linhas.push({ rotulo: nome, estilo: "valor", valores: c.valores });
    }
  }
  return linhas;
}

/** Balancete mensal: saldo anterior, movimento de cada mês, movimento do ano e saldo final (acumulado desde o início). */
export function balanceteMensal(partidas: PartidaContabil[], ano: number): Relatorio {
  const colunas = ["Saldo anterior", ...MESES_CURTOS, "Movimento do ano", "Saldo final"];
  const linhas = linhasAgrupadas(partidas, colunas.length, (p) => {
    const a = Number(p.data.slice(0, 4));
    return a < ano ? 0 : a === ano ? Number(p.data.slice(5, 7)) : null;
  });
  for (const l of linhas) {
    if (l.estilo === "secao") continue;
    const v = l.valores as number[];
    v[13] = v.slice(1, 13).reduce((s, x) => s + x, 0);
    v[14] = v[0] + v[13];
  }
  return {
    titulo: `Balancete ${ano}`,
    subtitulo: "Movimento por mês e saldo acumulado, no sinal do razão (débito +, crédito −), agrupado como na planilha do Antonio.",
    colunas,
    linhas,
  };
}

/** Balancete anual: movimento de cada ano ou saldo no fim de cada ano. */
export function balanceteAnual(partidas: PartidaContabil[], anos: number[], modo: "movimento" | "saldo"): Relatorio {
  const idx = new Map(anos.map((a, i) => [a, i]));
  const linhas = linhasAgrupadas(partidas, anos.length, (p) => idx.get(Number(p.data.slice(0, 4))) ?? null, modo === "saldo");
  return {
    titulo: modo === "saldo" ? "Balancete — saldos anuais" : "Balancete — movimentos anuais",
    subtitulo: `${modo === "saldo" ? "Saldo em 31/12 de cada ano (o ano em curso, até hoje)" : "Movimento de cada ano"}, no sinal do razão (débito +, crédito −).`,
    colunas: anos.map(String),
    linhas,
  };
}

// ---------------- Resultados por negócio ----------------

export const NEGOCIOS = { cafe: "Café", maracuja: "Maracujá", gado: "Gado", sitio: "Sítio todo" } as const;
export type Negocio = keyof typeof NEGOCIOS;
export const ehNegocio = (v: unknown): v is Negocio => typeof v === "string" && v in NEGOCIOS;

const PROVISAO = "Receita de Vendas - Provisão Estoque";
const foraDosCultivos = (p: PartidaContabil) => p.categoria === "Custeio" && CUSTEIO_FORA_DOS_CULTIVOS.includes(p.conta ?? "");

/** Blocos do resultado de cada negócio: cada bloco junta contas por um filtro e fecha num subtotal. */
const BLOCOS: Record<Negocio, { rotulo: string; filtro: (p: PartidaContabil) => boolean }[]> = {
  cafe: [
    { rotulo: "Receitas do café", filtro: (p) => p.categoria === "Receita" && p.atividade === "Café" },
    { rotulo: "Custo da cafeicultura", filtro: (p) => p.categoria === "Custeio" && (p.atividade === "Café" || p.atividade === "Geral") && !foraDosCultivos(p) },
  ],
  maracuja: [
    { rotulo: "Receitas do maracujá", filtro: (p) => p.categoria === "Receita" && p.atividade === "Maracujá" },
    { rotulo: "Custo do maracujá", filtro: (p) => p.categoria === "Custeio" && p.atividade === "Maracujá" },
  ],
  gado: [
    { rotulo: "Receitas do gado", filtro: (p) => p.categoria === "Receita" && p.atividade === "Pecuária" },
    { rotulo: "Custo do gado", filtro: (p) => p.categoria === "Custeio" && p.atividade === "Pecuária" },
  ],
  sitio: [
    { rotulo: "Receitas", filtro: (p) => p.categoria === "Receita" && (p.atividade === "Café" || p.atividade === "Maracujá" || p.atividade === "Pecuária") },
    { rotulo: "Custo da cafeicultura", filtro: (p) => p.categoria === "Custeio" && (p.atividade === "Café" || p.atividade === "Geral") && !foraDosCultivos(p) },
    { rotulo: "Custo do maracujá", filtro: (p) => p.categoria === "Custeio" && p.atividade === "Maracujá" },
    { rotulo: "Custo do gado", filtro: (p) => p.categoria === "Custeio" && p.atividade === "Pecuária" },
    { rotulo: "Outros custos (fora dos cultivos)", filtro: foraDosCultivos },
    { rotulo: "Despesas", filtro: (p) => p.categoria === "Despesa Administrativa" && p.conta !== "Despesas Bancárias" },
    { rotulo: "Despesas bancárias e juros", filtro: (p) => p.categoria === "Despesa Financeira" || p.conta === "Despesas Bancárias" },
    {
      rotulo: "Outras receitas e baixas",
      filtro: (p) =>
        (p.categoria === "Receita" && !["Café", "Maracujá", "Pecuária"].includes(p.atividade)) || p.categoria === "Receita Não Operacional",
    },
  ],
};

/**
 * Resultado de um negócio por ano (receitas +, custos −), conta a conta, com
 * subtotais, o resultado, a margem e o resultado sem a provisão de venda do
 * estoque de café. `visao: "media"` divide cada ano pelos meses (o ano em curso,
 * pelos meses até `mesAtual`).
 */
export function resultadoNegocio(
  partidas: PartidaContabil[],
  anos: number[],
  negocio: Negocio,
  visao: "total" | "media",
  anoAtual: number,
  mesAtual: number,
): Relatorio {
  const idx = new Map(anos.map((a, i) => [a, i]));
  const divisor = anos.map((a) => (visao === "media" ? (a === anoAtual ? Math.max(1, mesAtual) : 12) : 1));
  const ajustar = (v: number[]) => v.map((x, i) => Math.round(x / divisor[i]));
  const linhas: Relatorio["linhas"] = [];
  const resultado = Array(anos.length).fill(0) as number[];
  const receita = Array(anos.length).fill(0) as number[];
  const provisao = Array(anos.length).fill(0) as number[];
  for (const [b, bloco] of BLOCOS[negocio].entries()) {
    const porConta = new Map<string, number[]>();
    for (const p of partidas) {
      const i = idx.get(Number(p.data.slice(0, 4)));
      if (i === undefined || !bloco.filtro(p)) continue;
      const v = porConta.get(p.conta ?? "?") ?? Array(anos.length).fill(0);
      v[i] -= p.valorCentavos; // receitas a crédito viram +, custos a débito viram −
      porConta.set(p.conta ?? "?", v);
      if (p.conta === PROVISAO) provisao[i] -= p.valorCentavos;
    }
    const contas = [...porConta.entries()].filter(([, v]) => v.some((x) => x !== 0)).sort(([, a], [, b]) => a.reduce((s, x) => s + x, 0) - b.reduce((s, x) => s + x, 0));
    if (!contas.length) continue;
    linhas.push({ rotulo: bloco.rotulo, estilo: "secao", valores: [] });
    const sub = Array.from({ length: anos.length }, (_, i) => contas.reduce((s, [, v]) => s + v[i], 0));
    for (const [nome, v] of contas) linhas.push({ rotulo: nome, estilo: "valor", valores: ajustar(v) });
    linhas.push({ rotulo: `Subtotal — ${bloco.rotulo.toLowerCase()}`, estilo: "total", valores: ajustar(sub) });
    sub.forEach((x, i) => (resultado[i] += x));
    if (b === 0) sub.forEach((x, i) => (receita[i] += x));
  }
  linhas.push({ rotulo: negocio === "sitio" ? "Resultado do período" : `Resultado do ${NEGOCIOS[negocio].toLowerCase()}`, estilo: "destaque", valores: ajustar(resultado) });
  linhas.push({ rotulo: "Margem sobre a receita", estilo: "pct", valores: resultado.map((r, i) => (receita[i] > 0 ? r / receita[i] : null)) });
  if (provisao.some((x) => x !== 0)) linhas.push({ rotulo: "Resultado sem a provisão de venda do estoque", estilo: "total", valores: ajustar(resultado.map((r, i) => r - provisao[i])) });
  return {
    titulo: `Resultado — ${NEGOCIOS[negocio]}`,
    subtitulo: `${visao === "media" ? "Média por mês" : "Total do ano"}; receitas positivas e custos negativos. ${anoAtual} é parcial, até hoje.`,
    colunas: anos.map((a) => (a === anoAtual ? `${a}*` : String(a))),
    linhas,
    notas:
      negocio === "gado"
        ? ["A compra de animais vai para o estoque (ativo), não para o custo; o resultado do rebanho a valor de mercado está em Cultivos → Gado."]
        : negocio === "cafe"
          ? ["Custo da cafeicultura = custeio do café + custeio geral (decisão de 23/10/2026), sem milho e ração dos peixes (despesas do sítio)."]
          : undefined,
  };
}
