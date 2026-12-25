import { percentual, reaisCurto } from "@/lib/formato";
import type { Relatorio } from "@/lib/relatorios/excel";

/** Tabela na tela de um `Relatorio` (o mesmo objeto que vira Excel): seções, contas, totais e destaques. */
export function TabelaRelatorio({ r, larguraMinima = "48rem" }: { r: Relatorio; larguraMinima?: string }) {
  const n = r.colunas.length;
  return (
    <table className="w-full text-sm" style={{ minWidth: larguraMinima }}>
      <thead>
        <tr className="border-b border-stone-200 text-stone-500">
          <th className="sticky left-0 z-10 bg-white px-4 py-2.5 text-left font-medium">R$</th>
          {r.colunas.map((c) => (
            <th key={c} className="num whitespace-nowrap px-3 py-2.5 font-medium">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {r.linhas.map((l, i) => {
          if (l.estilo === "secao")
            return (
              <tr key={i}>
                <td colSpan={n + 1} className="sticky left-0 bg-white px-4 pb-1 pt-4 text-xs font-semibold uppercase tracking-wide text-folha-700">
                  {l.rotulo}
                </td>
              </tr>
            );
          const linha =
            l.estilo === "destaque"
              ? "bg-folha-50 font-semibold"
              : l.estilo === "total"
                ? "border-t border-stone-200 font-medium"
                : l.estilo === "pct"
                  ? "italic text-stone-500"
                  : "";
          const fundo = l.estilo === "destaque" ? "bg-folha-50" : "bg-white";
          return (
            <tr key={i} className={linha}>
              <td className={`sticky left-0 z-10 whitespace-nowrap px-4 py-1.5 ${fundo} ${l.estilo === "valor" ? "pl-8 text-stone-700" : ""}`}>{l.rotulo}</td>
              {Array.from({ length: n }, (_, j) => {
                const v = l.valores[j] ?? null;
                return (
                  <td key={j} className={`num whitespace-nowrap px-3 py-1.5 ${v === null || v === 0 ? "text-stone-300" : v < 0 ? "neg" : ""}`}>
                    {v === null ? "" : l.estilo === "pct" ? percentual(v, 1) : reaisCurto(v)}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
