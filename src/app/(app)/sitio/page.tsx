import type { Metadata } from "next";
import { SitioTodo } from "@/components/cultivos/SitioTodo";
import { Pagina } from "@/components/Pagina";
import { Cabecalho } from "@/components/ui";
import { exigirUsuario } from "@/lib/usuario";

export const metadata: Metadata = { title: "Sítio todo" };

async function Conteudo() {
  await exigirUsuario();
  return (
    <>
      <Cabecalho
        titulo="Sítio todo"
        subtitulo="O investimento dos sócios como um todo: quanto foi aportado, quanto o sítio vale, o retorno ao ano comparado ao CDI e a saúde financeira (dívida e juros). Para cada cultivo separado, veja o menu Cultivos."
      />
      <SitioTodo />
    </>
  );
}

export default function SitioPage() {
  return (
    <Pagina>
      <Conteudo />
    </Pagina>
  );
}
