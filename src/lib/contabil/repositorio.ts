import type { PrismaClient } from "@prisma/client";
import { ehAtividade, ehCategoria, type PartidaContabil } from "./tipos";

/**
 * Todas as partidas do razão, já classificadas pela conta, para os relatórios.
 * `soPelaConta`: ignora o cultivo marcado na linha (para conferir com a planilha original).
 * `soPlanilha`: só os lançamentos importados da planilha (os feitos no sistema, como a
 * baixa de animais mortos, não existem nela e não entram na conferência).
 */
export async function carregarPartidas(prisma: PrismaClient, opcoes: { soPelaConta?: boolean; soPlanilha?: boolean } = {}): Promise<PartidaContabil[]> {
  const partidas = await prisma.partida.findMany({
    where: opcoes.soPlanilha ? { lancamento: { origem: "PLANILHA" } } : undefined,
    select: { data: true, valorCentavos: true, atividade: true, conta: { select: { nome: true, categoria: true, atividade: true } } },
  });
  return partidas.map((p) => {
    const { categoria, nome } = p.conta;
    // O cultivo marcado na linha do lançamento vale sobre o da conta.
    const atividade = (!opcoes.soPelaConta && p.atividade) || p.conta.atividade;
    if (!ehCategoria(categoria) || !ehAtividade(atividade)) {
      throw new Error(`conta "${nome}" com categoria/atividade inválida: ${categoria} / ${atividade}`);
    }
    return { data: p.data.toISOString().slice(0, 10), categoria, atividade, valorCentavos: p.valorCentavos, conta: nome };
  });
}
