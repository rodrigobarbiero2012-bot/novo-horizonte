import type { Metadata } from "next";
import { SitioTodo } from "@/components/cultivos/SitioTodo";
import { Pagina } from "@/components/Pagina";
import { Cabecalho } from "@/components/ui";
import { exigirUsuario } from "@/lib/usuario";

export const metadata: Metadata = { title: "Sítio todo" };

async function Conteudo({ searchParams }: PageProps<"/sitio">) {
  await exigirUsuario();
  const busca = await searchParams;
  return (
    <>
      <Cabecalho
        titulo="Sítio todo"
        subtitulo="O investimento dos sócios como um todo: quanto foi aportado, quanto o sítio vale, o retorno ao ano comparado ao CDI e a saúde financeira (dívida e juros). Para cada cultivo separado, veja o menu Cultivos."
      />
      <SitioTodo visao={busca.visao === "media" ? "media" : "total"} />
    </>
  );
}

export default function SitioPage(props: PageProps<"/sitio">) {
  return (
    <Pagina>
      <Conteudo {...props} />
    </Pagina>
  );
}
