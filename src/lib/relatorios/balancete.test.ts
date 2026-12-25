import { describe, expect, it } from "vitest";
import type { PartidaContabil } from "../contabil/tipos";
import { balanceteAnual, balanceteMensal, grupoDaConta, resultadoNegocio } from "./balancete";

const p = (data: string, conta: string, categoria: string, atividade: string, valorCentavos: number) =>
  ({ data, conta, categoria, atividade, valorCentavos }) as PartidaContabil;

const PARTIDAS = [
  p("2024-12-31", "CC Cocred", "Ativo Caixa/Banco", "N/A", 1000),
  p("2025-02-10", "Receita de Vendas - Café", "Receita", "Café", -50000),
  p("2025-02-10", "CC Cocred", "Ativo Caixa/Banco", "N/A", 50000),
  p("2025-03-05", "Custeio Adubos", "Custeio", "Café", 20000),
  p("2025-03-05", "Custeio em Geral", "Custeio", "Geral", 6000),
  p("2025-03-05", "Custeio Ração e Tratamento - Peixes", "Custeio", "Geral", 1000),
  p("2025-03-05", "CC Cocred", "Ativo Caixa/Banco", "N/A", -27000),
];

describe("grupoDaConta", () => {
  it("usa os grupos da planilha do Antonio", () => {
    expect(grupoDaConta("CC Cocred", "Ativo Caixa/Banco").grupo).toBe("Cocred");
    expect(grupoDaConta("Imobilizado - Reforma Cafezal", "Ativo Imobilizado").grupo).toBe("Plantações Café");
    expect(grupoDaConta("Financiamento Bradesco - Trator Agrale", "Passivo Empréstimo").grupo).toBe("Finame Agrícola");
  });
});

describe("balanceteMensal", () => {
  it("leva o saldo anterior, soma os meses e fecha o saldo final", () => {
    const r = balanceteMensal(PARTIDAS, 2025);
    const cocred = r.linhas.find((l) => l.rotulo === "Cocred")!.valores;
    expect(cocred[0]).toBe(1000); // saldo anterior
    expect(cocred[2]).toBe(50000); // fevereiro
    expect(cocred[3]).toBe(-27000); // março
    expect(cocred[13]).toBe(23000); // movimento do ano
    expect(cocred[14]).toBe(24000); // saldo final
  });
});

describe("balanceteAnual", () => {
  it("acumula os saldos ano a ano", () => {
    const r = balanceteAnual(PARTIDAS, [2024, 2025], "saldo");
    expect(r.linhas.find((l) => l.rotulo === "Cocred")!.valores).toEqual([1000, 24000]);
  });
});

describe("resultadoNegocio", () => {
  it("café: receita menos o custo da cafeicultura (custeio do café + geral, sem a ração dos peixes)", () => {
    const r = resultadoNegocio(PARTIDAS, [2025], "cafe", "total", 2026, 12);
    expect(r.linhas.find((l) => l.rotulo === "Resultado do café")!.valores).toEqual([24000]);
    expect(r.linhas.some((l) => l.rotulo.includes("Peixes"))).toBe(false);
  });
  it("sítio todo: a ração dos peixes entra como outros custos; média por mês divide por 12", () => {
    const r = resultadoNegocio(PARTIDAS, [2025], "sitio", "media", 2026, 12);
    expect(r.linhas.find((l) => l.rotulo === "Resultado do período")!.valores).toEqual([Math.round(23000 / 12)]);
    expect(r.linhas.some((l) => l.rotulo === "Outros custos (fora dos cultivos)")).toBe(true);
  });
});
