import { TabelaRelatorio } from "@/components/relatorios/TabelaRelatorio";
import { Abas, BotaoExportar, Cartao } from "@/components/ui";
import { resultadoNegocio } from "@/lib/relatorios/balancete";
import { anosComMovimento, partidasDoRazao } from "@/lib/consultas";
import { percentual, reaisCurto } from "@/lib/formato";
import { hojeSP } from "@/lib/hoje";
import { dividaEm } from "@/lib/contabil/painel";
import { retornoDosSocios, saudeFinanceira } from "@/lib/gerencial/investimento";
import { cdiMensal, valorTerra } from "@/lib/gerencial/parametros";

const taxa = (v: number | null) => (v === null ? "—" : percentual(v, 1));

function Numero({ rotulo, valor, nota, sinal }: { rotulo: string; valor: string; nota?: React.ReactNode; sinal?: number | null }) {
  return (
    <Cartao className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{rotulo}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${valor === "—" ? "text-stone-300" : sinal !== undefined && sinal !== null && sinal < 0 ? "neg" : ""}`}>{valor}</p>
      {nota && <p className="mt-0.5 text-xs text-stone-500">{nota}</p>}
    </Cartao>
  );
}

/** Sítio todo: o dinheiro dos sócios, o sítio contra o CDI e a saúde financeira. */
export async function SitioTodo({ visao = "total" }: { visao?: "total" | "media" }) {
  const hoje = hojeSP();
  const anoAtual = Number(hoje.slice(0, 4));
  const [partidas, anos, terra, cdi] = await Promise.all([partidasDoRazao(), anosComMovimento(), valorTerra(), cdiMensal()]);
  const balancete = resultadoNegocio(partidas, anos.filter((a) => partidas.some((p) => p.data.startsWith(`${a}-`))), "sitio", visao, anoAtual, Number(hoje.slice(5, 7)));
    const s = retornoDosSocios(partidas, anos, anoAtual, terra?.valorCentavos ?? 0, cdi);
    const { completos, corrente, aportadoLiquido, tirContabil, tirMercado, plHoje, fim, noCdi, cdiPeriodo, semSitio, tirCom, empate } = s;
    const aMercado = () => s.patrimonioMercadoHoje ?? plHoje;
    const patrimonio = new Map([...completos, corrente].map((a) => [a.ano, a.patrimonio]));
    // Saúde financeira do sítio (anos fechados).
    const saude = saudeFinanceira(partidas, anos).filter((x) => x.ano > anos[0] && x.ano < anoAtual);
    const ultimaSaude = saude.at(-1);
    const ebitdaMedio3 = saude.slice(-3).reduce((soma, x) => soma + x.ebitda, 0) / Math.max(1, saude.slice(-3).length);
    const divida = dividaEm(partidas, hoje);
    const dividaPorEbitda = ebitdaMedio3 > 0 ? divida / ebitdaMedio3 : null;
    const tres = saude.slice(-3);
    const juros3 = tres.reduce((soma, x) => soma + x.juros, 0);
    const cobertura = juros3 > 0 ? tres.reduce((soma, x) => soma + x.ebitda, 0) / juros3 : null;
    const anosSemJuros = tres.filter((x) => x.juros === 0).map((x) => x.ano);
    const rendimento = terra && ebitdaMedio3 ? ebitdaMedio3 / terra.valorCentavos : null;
    const vezes = (v: number | null) => (v === null ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}×`);
    return (
      <>
        <Cartao className="mb-6 overflow-x-auto p-5">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-stone-800">Resultado do sítio — balancete</h2>
            <div className="flex flex-wrap items-center gap-2">
              <Abas
                atual={visao}
                opcoes={[
                  { valor: "total", rotulo: "Total do ano", href: "/sitio" },
                  { valor: "media", rotulo: "Média por mês", href: "/sitio?visao=media" },
                ]}
              />
              <BotaoExportar href={`/api/exportar/balancete?aba=resultados&negocio=sitio${visao === "media" ? "&visao=media" : ""}`} />
            </div>
          </div>
          <p className="mb-3 text-xs text-stone-500">{balancete.subtitulo} Mesmas linhas da planilha do Antonio: cada cultivo, outros custos, despesas, despesas bancárias e juros.</p>
          <TabelaRelatorio r={balancete} larguraMinima="56rem" />
        </Cartao>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Numero rotulo={`Aportado pelos sócios desde ${anos[1]}`} valor={`R$ ${reaisCurto(aportadoLiquido)}`} nota="aportes − retiradas (conta Capital Sócio)" />
          <Numero
            rotulo="Patrimônio hoje"
            valor={`R$ ${reaisCurto(terra ? aMercado() : plHoje)}`}
            nota={terra ? `com o sítio porteira fechada a R$ ${reaisCurto(terra.valorCentavos)}, menos as dívidas · contábil R$ ${reaisCurto(plHoje)}` : "ativos − dívidas, pelo balanço"}
          />
          <Numero
            rotulo={`Retorno ao ano pelo balanço (TIR ${anos[0]}–${anoAtual - 1})`}
            valor={taxa(tirContabil)}
            sinal={tirContabil}
            nota="TIR pelo balanço: aportes e retiradas de cada ano contra o patrimônio contábil no fim"
          />
          <Numero
            rotulo={`Retorno ao ano com o sítio a mercado (TIR ${anos[0]}–${anoAtual - 1})`}
            valor={taxa(tirMercado)}
            sinal={tirMercado}
            nota={
              terra
                ? `começa no que foi aportado e termina com o sítio porteira fechada a R$ ${reaisCurto(terra.valorCentavos)}: inclui a valorização`
                : "informe o valor de mercado em Cultivos → Café"
            }
          />
        </div>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">Saúde financeira do sítio</h2>
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Numero
            rotulo="EBITDA médio (últimos 3 anos)"
            valor={saude.length ? `R$ ${reaisCurto(ebitdaMedio3)}` : "—"}
            sinal={ebitdaMedio3}
            nota={ultimaSaude ? `${ultimaSaude.ano}: R$ ${reaisCurto(ultimaSaude.ebitda)} · receita − custeio − despesas administrativas, antes dos juros` : undefined}
          />
          <Numero
            rotulo="Dívida bancária ÷ EBITDA"
            valor={dividaPorEbitda === null ? (divida > 0 ? "EBITDA negativo" : "—") : vezes(dividaPorEbitda)}
            sinal={dividaPorEbitda === null ? (divida > 0 ? -1 : null) : 3 - dividaPorEbitda}
            nota={`dívida hoje R$ ${reaisCurto(divida)} · em quantos anos de geração de caixa ela seria paga; até 2–3× costuma ser considerado confortável`}
          />
          <Numero
            rotulo="Cobertura de juros (últimos 3 anos)"
            valor={vezes(cobertura)}
            sinal={cobertura === null ? null : cobertura - 1}
            nota={`EBITDA ÷ juros pagos (R$ ${reaisCurto(juros3)} em ${tres.map((x) => x.ano).join(", ")}); abaixo de 1× a operação não paga os juros${anosSemJuros.length ? `. Sem juros lançados em ${anosSemJuros.join(", ")}: a cobertura real é menor` : ""}`}
          />
          <Numero
            rotulo="Rendimento operacional do patrimônio"
            valor={rendimento === null ? "—" : `${taxa(rendimento)} ao ano`}
            sinal={rendimento}
            nota={terra ? `EBITDA médio ÷ sítio a R$ ${reaisCurto(terra.valorCentavos)}: quanto o patrimônio rende só com a operação (CDI no período: ${taxa(cdiPeriodo)})` : "informe o valor de mercado em Cultivos → Café"}
          />
        </div>

        {noCdi !== null && (
          <Cartao className="mb-6 overflow-x-auto p-5">
            <h2 className="mb-1 font-semibold text-stone-800">Vale a pena? O sítio comparado ao CDI</h2>
            <p className="mb-3 text-xs text-stone-500">
              Mesmo dinheiro, nas mesmas datas: o que entrou e saiu da conta dos sócios em cada ano, aplicado no CDI até 31/12/{fim}. Fonte do CDI: Banco
              Central (série 4391).
            </p>
            <table className="w-full min-w-[32rem] text-sm">
              <thead className="text-xs text-stone-500">
                <tr className="border-b border-stone-200">
                  <th className="py-2 text-left font-medium">Se o dinheiro estivesse…</th>
                  <th className="py-2 text-right font-medium">Valeria em 31/12/{fim}</th>
                  <th className="py-2 text-right font-medium">Retorno ao ano</th>
                </tr>
              </thead>
              <tbody>
                {terra && (
                  <tr className="border-t border-stone-100 font-medium">
                    <td className="py-1.5">no sítio, a R$ {reaisCurto(terra.valorCentavos)} porteira fechada</td>
                    <td className="num py-1.5">{reaisCurto(semSitio + terra.valorCentavos)}</td>
                    <td className={`num py-1.5 ${(tirMercado ?? 0) < 0 ? "neg" : ""}`}>{taxa(tirMercado)}</td>
                  </tr>
                )}
                <tr className="border-t border-stone-100">
                  <td className="py-1.5">no CDI</td>
                  <td className="num py-1.5">{reaisCurto(noCdi)}</td>
                  <td className="num py-1.5">{taxa(cdiPeriodo)}</td>
                </tr>
                <tr className="border-t border-stone-100 text-stone-500">
                  <td className="py-1.5">no sítio, pelo valor contábil</td>
                  <td className="num py-1.5">{reaisCurto(patrimonio.get(fim) ?? 0)}</td>
                  <td className="num py-1.5">{taxa(tirContabil)}</td>
                </tr>
              </tbody>
            </table>
            <div className="mt-3 space-y-1 text-sm text-stone-700">
              {terra && (
                <p>
                  {semSitio + terra.valorCentavos >= noCdi ? (
                    <span className="text-folha-700">O sítio vale R$ {reaisCurto(semSitio + terra.valorCentavos - noCdi)} a mais do que o mesmo dinheiro no CDI.</span>
                  ) : (
                    <span className="neg">O sítio vale R$ {reaisCurto(noCdi - semSitio - terra.valorCentavos)} a menos do que o mesmo dinheiro no CDI.</span>
                  )}
                </p>
              )}
              {empate !== null && empate > 0 && <p>Para empatar com o CDI, o sítio porteira fechada precisa valer R$ {reaisCurto(empate)}.</p>}
              {terra && (
                <p className="text-xs text-stone-500">
                  Sensibilidade ao valor do sítio:{" "}
                  {[-50_000_000, 50_000_000]
                    .map((d) => terra.valorCentavos + d)
                    .filter((v) => v > 0)
                    .map((v) => `a R$ ${reaisCurto(v)}, ${taxa(tirCom(v))} ao ano`)
                    .join("; ")}
                  .
                </p>
              )}
            </div>
          </Cartao>
        )}
        <Cartao className="overflow-x-auto p-5">
          <h2 className="mb-1 font-semibold text-stone-800">Dinheiro dos sócios por ano</h2>
          <p className="mb-3 text-xs text-stone-500">
            A conta Capital Sócio é movimentada como uma conta corrente dos sócios: aportes e retiradas são altos nos dois sentidos todo ano. O que conta é
            o líquido.
          </p>
          <table className="w-full min-w-[32rem] text-sm">
            <thead className="text-xs text-stone-500">
              <tr className="border-b border-stone-200">
                <th className="py-2 text-left font-medium">Ano</th>
                <th className="py-2 text-right font-medium">Aportes</th>
                <th className="py-2 text-right font-medium">Retiradas</th>
                <th className="py-2 text-right font-medium">Líquido aportado</th>
                <th className="py-2 text-right font-medium">Patrimônio em 31/12</th>
              </tr>
            </thead>
            <tbody>
              {[...completos, corrente].map((a, i) => (
                <tr key={a.ano} className="border-t border-stone-100">
                  <td className="py-1.5">
                    {a.ano}
                    {i === 0 && <span className="text-xs text-stone-500"> (saldos iniciais)</span>}
                    {a.ano === anoAtual && <span className="text-xs text-stone-500"> (até hoje)</span>}
                  </td>
                  <td className="num py-1.5">{reaisCurto(a.aportes)}</td>
                  <td className="num py-1.5">{reaisCurto(a.retiradas)}</td>
                  <td className={`num py-1.5 ${a.aportes - a.retiradas < 0 ? "neg" : ""}`}>{reaisCurto(a.aportes - a.retiradas)}</td>
                  <td className="num py-1.5">{reaisCurto(a.patrimonio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
      </>
    );
}
