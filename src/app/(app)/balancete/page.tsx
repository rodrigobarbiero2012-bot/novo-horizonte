import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { TabelaRelatorio } from "@/components/relatorios/TabelaRelatorio";
import { Abas, BotaoExportar, Cabecalho, Cartao } from "@/components/ui";
import { anosComMovimento, partidasDoRazao } from "@/lib/consultas";
import { hojeSP } from "@/lib/hoje";
import { balanceteAnual, balanceteMensal, ehNegocio, NEGOCIOS, resultadoNegocio, type Negocio } from "@/lib/relatorios/balancete";
import { exigirUsuario } from "@/lib/usuario";

export const metadata: Metadata = { title: "Balancete e resultados" };

const ABAS = { resultados: "Resultados por negócio", mensal: "Balancete mensal", anual: "Balancete anual" } as const;
type Aba = keyof typeof ABAS;

/** Endereço da tela com os filtros (os valores padrão ficam fora da URL). */
function endereco(q: Record<string, string | number | undefined>) {
  const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "") as [string, string][]).toString();
  return `/balancete${s ? `?${s}` : ""}`;
}

async function Conteudo({ searchParams }: PageProps<"/balancete">) {
  await exigirUsuario();
  const busca = await searchParams;
  const aba: Aba = typeof busca.aba === "string" && busca.aba in ABAS ? (busca.aba as Aba) : "resultados";
  const negocio: Negocio = ehNegocio(busca.negocio) ? busca.negocio : "cafe";
  const visao = busca.visao === "media" ? "media" : "total";
  const modo = busca.modo === "saldo" ? "saldo" : "movimento";
  const hoje = hojeSP();
  const anoAtual = Number(hoje.slice(0, 4));
  const mesAtual = Number(hoje.slice(5, 7));

  const [partidas, todosAnos] = await Promise.all([partidasDoRazao(), anosComMovimento()]);
  // Anos com algum lançamento (o histórico desde 2007 tem buracos: 2010, 2011, 2013 e 2014 ainda não chegaram).
  const comMovimento = new Set(partidas.map((p) => Number(p.data.slice(0, 4))));
  const anosResultado = todosAnos.filter((a) => comMovimento.has(a));
  const anoPedido = Number(busca.ano);
  const ano = anosResultado.includes(anoPedido) ? anoPedido : anoAtual;

  const relatorio =
    aba === "resultados"
      ? resultadoNegocio(partidas, anosResultado, negocio, visao, anoAtual, mesAtual)
      : aba === "mensal"
        ? balanceteMensal(partidas, ano)
        : balanceteAnual(partidas, todosAnos, modo);
  const filtros = { aba: aba === "resultados" ? undefined : aba, negocio: aba === "resultados" && negocio !== "cafe" ? negocio : undefined, visao: aba === "resultados" && visao === "media" ? "media" : undefined, ano: aba === "mensal" && ano !== anoAtual ? ano : undefined, modo: aba === "anual" && modo === "saldo" ? "saldo" : undefined };
  const exportar = `/api/exportar/balancete${endereco(filtros).replace("/balancete", "")}`;

  return (
    <>
      <Cabecalho
        titulo="Balancete e resultados"
        subtitulo="Os números como o Antonio analisa na planilha: o resultado de cada negócio (café, maracujá, gado e o sítio todo) e o balancete por conta, mês a mês e ano a ano, nos mesmos grupos."
      >
        <BotaoExportar href={exportar} />
      </Cabecalho>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Abas atual={aba} opcoes={Object.entries(ABAS).map(([valor, rotulo]) => ({ valor, rotulo, href: endereco({ aba: valor === "resultados" ? undefined : valor }) }))} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {aba === "resultados" && (
          <>
            <Abas atual={negocio} opcoes={Object.entries(NEGOCIOS).map(([valor, rotulo]) => ({ valor, rotulo, href: endereco({ ...filtros, negocio: valor === "cafe" ? undefined : valor }) }))} />
            <Abas
              atual={visao}
              opcoes={[
                { valor: "total", rotulo: "Total do ano", href: endereco({ ...filtros, visao: undefined }) },
                { valor: "media", rotulo: "Média por mês", href: endereco({ ...filtros, visao: "media" }) },
              ]}
            />
          </>
        )}
        {aba === "mensal" && (
          <Abas atual={String(ano)} opcoes={[...anosResultado].reverse().slice(0, 6).map((a) => ({ valor: String(a), rotulo: String(a), href: endereco({ ...filtros, ano: a === anoAtual ? undefined : a }) }))} />
        )}
        {aba === "anual" && (
          <Abas
            atual={modo}
            opcoes={[
              { valor: "movimento", rotulo: "Movimento do ano", href: endereco({ ...filtros, modo: undefined }) },
              { valor: "saldo", rotulo: "Saldo em 31/12", href: endereco({ ...filtros, modo: "saldo" }) },
            ]}
          />
        )}
      </div>
      <p className="mb-4 text-sm text-stone-500">{relatorio.subtitulo}</p>

      <Cartao className="overflow-x-auto">
        <TabelaRelatorio r={relatorio} larguraMinima={aba === "mensal" ? "90rem" : "56rem"} />
      </Cartao>
      {relatorio.notas?.map((n) => (
        <p key={n} className="mt-3 text-xs text-stone-500">
          {n}
        </p>
      ))}
    </>
  );
}

export default function BalancetePage(props: PageProps<"/balancete">) {
  return (
    <Pagina>
      <Conteudo {...props} />
    </Pagina>
  );
}
