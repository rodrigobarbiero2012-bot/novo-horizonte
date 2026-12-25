import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    // Leitura de boletos/notas: fotos são comprimidas no navegador, mas PDFs
    // vão como estão. 4 MB fica abaixo do teto de 4,5 MB das funções da Vercel.
    serverActions: { bodySizeLimit: "4mb" },
  },
  async redirects() {
    return [
      // A antiga aba "Razão" virou "Lançamentos"; links salvos continuam funcionando.
      { source: "/razao", destination: "/lancamentos", permanent: true },
      // "Cronograma" no menu é só o título do grupo; o endereço sem atividade abre o café.
      { source: "/cronograma", destination: "/cronograma/cafe", permanent: false },
      // Reorganização de 24/12/2026: cada cultivo numa tela só (/cultivos/...) e o sítio todo em /sitio.
      // "Produção e vendas", "Análise por cultivo" e "Resultado por atividade" saíram; links salvos continuam funcionando.
      { source: "/cultivos", destination: "/cultivos/cafe", permanent: false },
      // Milho saiu em 25/12/2026 (só serviu para silagem; custo é despesa geral do sítio).
      { source: "/cultivos/milho", destination: "/cultivos/pecuaria", permanent: false },
      { source: "/producao/milho", destination: "/cultivos/pecuaria", permanent: false },
      { source: "/cronograma/milho", destination: "/cronograma/cafe", permanent: false },
      { source: "/producao", destination: "/cultivos/cafe?aba=producao", permanent: false },
      { source: "/producao/:atividade", destination: "/cultivos/:atividade", permanent: false },
      {
        source: "/analise-cultivo",
        has: [{ type: "query", key: "cultivo", value: "socios" }],
        destination: "/sitio",
        permanent: false,
      },
      {
        source: "/analise-cultivo",
        has: [{ type: "query", key: "cultivo", value: "(?<cultivo>cafe|maracuja|milho|pecuaria)" }],
        destination: "/cultivos/:cultivo",
        permanent: false,
      },
      { source: "/analise-cultivo", destination: "/cultivos/cafe", permanent: false },
      { source: "/resultado-atividade", destination: "/cultivos/cafe", permanent: false },
      {
        source: "/vendas",
        has: [{ type: "query", key: "atividade", value: "(?<atividade>cafe|maracuja|milho|pecuaria)" }],
        destination: "/cultivos/:atividade?aba=vendas",
        permanent: false,
      },
      { source: "/vendas", destination: "/cultivos/cafe?aba=vendas", permanent: false },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
