"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Link = { href: string; rotulo: string };
type Item = Link | { grupo: string; itens: Link[] };

// Menu por temas: só o Painel fica solto; o resto em grupos que abrem ao clicar.
const ITENS: Item[] = [
  { href: "/", rotulo: "Painel" },
  {
    // Cada cultivo numa tela só: resultado e retorno, produção e estoque, vendas e área.
    grupo: "Cultivos",
    itens: [
      { href: "/cultivos/cafe", rotulo: "Café" },
      { href: "/cultivos/maracuja", rotulo: "Maracujá" },
      { href: "/cultivos/pecuaria", rotulo: "Gado" },
    ],
  },
  { href: "/sitio", rotulo: "Sítio todo" },
  {
    grupo: "Financeiro",
    itens: [
      { href: "/lancamentos", rotulo: "Lançamentos" },
      { href: "/a-pagar-receber", rotulo: "A pagar e receber" },
      { href: "/conciliacao", rotulo: "Conciliação bancária" },
      { href: "/financiamentos", rotulo: "Financiamentos" },
    ],
  },
  {
    grupo: "Contabilidade",
    itens: [
      { href: "/balancete", rotulo: "Balancete e resultados" },
      { href: "/dre", rotulo: "DRE" },
      { href: "/balanco", rotulo: "Balanço" },
      { href: "/fluxo-caixa", rotulo: "Fluxo de caixa" },
      { href: "/orcamento", rotulo: "Orçamento × realizado" },
    ],
  },
  {
    grupo: "Rotina",
    itens: [
      { href: "/mao-de-obra", rotulo: "Mão de obra" },
      { href: "/cronograma", rotulo: "Cronograma" },
    ],
  },
  {
    grupo: "Configurações",
    itens: [
      { href: "/contas", rotulo: "Contas e backup" },
      { href: "/depreciacao", rotulo: "Depreciação dos bens" },
      { href: "/lembretes", rotulo: "Lembretes por e-mail" },
      { href: "/whatsapp", rotulo: "WhatsApp" },
      { href: "/convites", rotulo: "Convidar sócio" }, // temporário
    ],
  },
];

/**
 * Menu. Os grupos ficam recolhidos e abrem ao clicar; o grupo da página atual
 * já vem aberto. Sem `caminho` (antes da URL ser
 * conhecida), nada aparece destacado.
 */
export function ListaNav({ caminho }: { caminho?: string }) {
  const ativo = (href: string) => caminho !== undefined && (href === "/" ? caminho === "/" : caminho.startsWith(href));
  // Escolha manual de abrir/fechar por grupo; sem escolha, abre o grupo que contém a página atual.
  const [escolha, setEscolha] = useState<Record<string, boolean>>({});

  const link = (href: string, rotulo: string, sub = false) => (
    <Link
      key={href}
      href={href}
      className={`whitespace-nowrap rounded-md py-2 text-sm transition-colors ${sub ? "pl-7 pr-3 md:py-1.5" : "px-3"} ${
        ativo(href) ? "bg-white/15 font-medium text-white" : "text-folha-100/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      {rotulo}
    </Link>
  );

  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-x-visible">
      {ITENS.map((i) => {
        if (!("grupo" in i)) return link(i.href, i.rotulo);
        const temAtivo = i.itens.some((s) => ativo(s.href));
        const aberto = escolha[i.grupo] ?? temAtivo;
        return (
          <div key={i.grupo} className="flex gap-1 md:flex-col md:gap-0.5">
            <button
              type="button"
              onClick={() => setEscolha((e) => ({ ...e, [i.grupo]: !aberto }))}
              aria-expanded={aberto}
              className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-white/10 hover:text-white ${
                temAtivo && !aberto ? "bg-white/15 font-medium text-white" : "text-folha-100/80"
              }`}
            >
              {i.grupo}
              <span aria-hidden className={`text-xs transition-transform ${aberto ? "rotate-90" : ""}`}>
                ▸
              </span>
            </button>
            {aberto && i.itens.map((s) => link(s.href, s.rotulo, true))}
          </div>
        );
      })}
    </nav>
  );
}

export function NavLateral() {
  return <ListaNav caminho={usePathname()} />;
}
