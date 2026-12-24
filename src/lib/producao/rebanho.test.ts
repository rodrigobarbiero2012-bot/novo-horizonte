import { describe, expect, it } from "vitest";
import { fatorCdi, retornoRebanho, xirr } from "./rebanho";

describe("xirr", () => {
  it("dá 10% ao ano para 100 → 110 em 365 dias", () => {
    expect(xirr([{ data: "2025-01-01", valor: -100 }, { data: "2026-01-01", valor: 110 }])).toBeCloseTo(0.1, 6);
  });
  it("null sem troca de sinal", () => {
    expect(xirr([{ data: "2025-01-01", valor: 100 }])).toBeNull();
  });
});

describe("fatorCdi", () => {
  it("proporcional aos dias de cada mês e usa o último mês conhecido no corrente", () => {
    const mensal = { "2026-10": 1, "2026-11": 1 };
    // 15/10→01/11: 17 de 31 dias de out; nov inteiro; dez sem taxa usa a de nov (10 de 31 dias)
    const f = fatorCdi(mensal, "2026-10-15", "2026-12-11")!;
    expect(f).toBeCloseTo(Math.pow(1.01, 17 / 31) * 1.01 * Math.pow(1.01, 10 / 31), 10);
  });
});

describe("retornoRebanho", () => {
  it("lote do gado: R$ 20.050 em 02/10 valendo R$ 25.829 em 24/12", () => {
    const r = retornoRebanho({
      compras: [{ data: "2026-10-02", valor: 2_005_000 }],
      valorHoje: 2_582_899,
      cabecas: 6.5,
      ate: "2026-12-24",
      cdi: { "2026-10": 1.07, "2026-11": 0.97, "2026-12": 0.87 },
    })!;
    expect(r.dias).toBe(83);
    expect(r.ganho).toBe(577_899);
    expect(r.roi).toBeCloseTo(0.2882, 4);
    expect(r.tirAno!).toBeCloseTo(Math.pow(2_582_899 / 2_005_000, 365 / 83) - 1, 6);
    expect(r.cdiPeriodo!).toBeGreaterThan(0.025);
    expect(r.cdiPeriodo!).toBeLessThan(0.03);
    expect(r.empatePorCabeca!).toBeGreaterThan(315_000);
  });
  it("null sem compras com valor", () => {
    expect(retornoRebanho({ compras: [], valorHoje: 1, cabecas: 1, ate: "2026-12-24", cdi: {} })).toBeNull();
  });
});
