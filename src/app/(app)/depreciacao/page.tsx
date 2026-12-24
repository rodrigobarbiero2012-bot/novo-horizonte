import type { Metadata } from "next";
import { TabelaDepreciacao, type LinhaDepreciacao } from "@/components/gerencial/Formularios";
import { Pagina } from "@/components/Pagina";
import { Cabecalho, Cartao, botaoSecundario, campo } from "@/components/ui";
import { anosComMovimento, partidasDoRazao } from "@/lib/consultas";
import { depreciacaoNoAno, type Camada } from "@/lib/gerencial/depreciacao";
import { taxasDepreciacao } from "@/lib/gerencial/parametros";
import { exigirUsuario } from "@/lib/usuario";

export const metadata: Metadata = { title: "Depreciação dos bens" };

async function Conteudo({ searchParams }: PageProps<"/depreciacao">) {
  await exigirUsuario();
  const params = await searchParams;
  const [partidas, anos, taxas] = await Promise.all([partidasDoRazao(), anosComMovimento(), taxasDepreciacao()]);
  const anosValidos = anos.filter((a) => a > anos[0]); // o 1º ano só tem saldos iniciais
  const pedido = Number(params.ano);
  const ano = anosValidos.includes(pedido) ? pedido : anosValidos.at(-1)!;

  // Depreciação gerencial de cada conta de imobilizado no ano.
  const camadas = new Map<string, Camada[]>();
  for (const p of partidas) {
    if (p.categoria !== "Ativo Imobilizado" || !p.conta) continue;
    camadas.set(p.conta, [...(camadas.get(p.conta) ?? []), { data: p.data, valorCentavos: p.valorCentavos }]);
  }
  const linhas: LinhaDepreciacao[] = taxas.map((t) => ({ ...t, ...depreciacaoNoAno(camadas.get(t.nome) ?? [], t.taxa, ano) }));
  const aConfirmar = taxas.filter((t) => !t.definida && t.confirmar);

  return (
    <>
      <Cabecalho
        titulo="Depreciação dos bens"
        subtitulo="Taxas de depreciação das máquinas, prédios, veículos e lavouras. Entram no resultado e no retorno de cada cultivo (visão gerencial); não alteram a DRE nem o Balanço."
      >
        <form className="flex items-center gap-2">
          <select name="ano" defaultValue={ano} className={`${campo} w-28`} aria-label="Ano">
            {[...anosValidos].reverse().map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <button className={botaoSecundario}>Ver</button>
        </form>
      </Cabecalho>
      <Cartao className="p-5">
        <h2 className="mb-1 font-semibold text-stone-800">Depreciação do imobilizado — {ano}</h2>
        <p className="mb-3 text-xs text-stone-500">
          Linha reta, a partir do mês seguinte a cada compra, sobre os valores lançados nas contas de imobilizado. Campos em amarelo são sugestões ainda não
          confirmadas: ajuste se precisar e grave.
        </p>
        {aConfirmar.length > 0 && (
          <ul className="mb-3 space-y-1 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {aConfirmar.map((t) => (
              <li key={t.contaId}>
                <strong>{t.nome.replace(/^Imobilizado - /, "")}:</strong> {t.confirmar}
              </li>
            ))}
          </ul>
        )}
        <TabelaDepreciacao linhas={linhas} ano={ano} />
      </Cartao>
    </>
  );
}

export default function DepreciacaoPage(props: PageProps<"/depreciacao">) {
  return (
    <Pagina>
      <Conteudo {...props} />
    </Pagina>
  );
}
