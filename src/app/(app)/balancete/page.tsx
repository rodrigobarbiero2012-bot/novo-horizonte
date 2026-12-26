import type { Metadata } from "next";
import { Pagina } from "@/components/Pagina";
import { TabelaRelatorio } from "@/components/relatorios/TabelaRelatorio";
import { Abas, BotaoExportar, Cabecalho, Cartao } from "@/components/ui";
import { anosComMovimento, partidasDoRazao } from "@/lib/consultas";
import { hojeSP } from "@/lib/hoje";
import { balanceteAnual, balanceteMensal } from "@/lib/relatorios/balancete";
import { exigirUsuario } from "@/lib/usuario";

export const metadata: Metadata = { title: "Balancete" };

// Os resultados por negócio moraram aqui até 25/12/2026; agora ficam em Cultivos (café, maracujá, gado) e no Sítio todo.
const ABAS = { mensal: "Balancete mensal", anual: "Balancete anual" } as const;
type Aba = keyof typeof ABAS;

/** Endereço da tela com os filtros (os valores padrão ficam fora da URL). */
function endereco(q: Record<string, string | number | undefined>) {
  const s = new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "") as [string, string][]).toString();
  return `/balancete${s ? `?${s}` : ""}`;
}

async function Conteudo({ searchParams }: PageProps<"/balancete">) {
  await exigirUsuario();
  const busca = await searchParams;
  const aba: Aba = busca.aba === "anual" ? "anual" : "mensal";
  const modo = busca.modo === "saldo" ? "saldo" : "movimento";
  const anoAtual = Number(hojeSP().slice(0, 4));

  const [partidas, todosAnos] = await Promise.all([partidasDoRazao(), anosComMovimento()]);
  // Anos com algum lançamento (o histórico desde 2007 tem buracos: 2010, 2011, 2013 e 2014 ainda não chegaram).
  const comMovimento = new Set(partidas.map((p) => Number(p.data.slice(0, 4))));
  const anosComLancamento = todosAnos.filter((a) => comMovimento.has(a));
  const anoPedido = Number(busca.ano);
  const ano = anosComLancamento.includes(anoPedido) ? anoPedido : anoAtual;

  const relatorio = aba === "mensal" ? balanceteMensal(partidas, ano) : balanceteAnual(partidas, todosAnos, modo);
  const filtros = { aba: aba === "anual" ? "anual" : undefined, ano: aba === "mensal" && ano !== anoAtual ? ano : undefined, modo: aba === "anual" && modo === "saldo" ? "saldo" : undefined };

  return (
    <>
      <Cabecalho
        titulo="Balancete"
        subtitulo="Saldos e movimentos de cada conta, mês a mês e ano a ano, nos mesmos grupos da planilha do Antonio. O resultado de cada negócio está em Cultivos (café, maracujá, gado) e no Sítio todo."
      >
        <BotaoExportar href={`/api/exportar/balancete${endereco(filtros).replace("/balancete", "")}`} />
      </Cabecalho>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Abas atual={aba} opcoes={Object.entries(ABAS).map(([valor, rotulo]) => ({ valor, rotulo, href: endereco({ aba: valor === "anual" ? "anual" : undefined }) }))} />
        {aba === "mensal" && (
          <Abas atual={String(ano)} opcoes={[...anosComLancamento].reverse().map((a) => ({ valor: String(a), rotulo: String(a), href: endereco({ ...filtros, ano: a === anoAtual ? undefined : a }) }))} />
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
