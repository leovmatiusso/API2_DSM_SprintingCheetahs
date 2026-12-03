import { CARGOS } from "@/cargos";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import Pagination from "@/components/ui/Pagination";

import { getCurrentUser } from "@/auth";
import { getProjetos } from "@/api";
import type { ProjetoResumo } from "@/api";

import { ItemLista, Selo, Ticket, TicketLinha } from "./Ticket";
import {
  PRIORIDADE_CLASSE,
  PRIORIDADE_LABEL,
} from "./osEstilos";
import SeletorStatusProjeto from "./SeletorStatusProjeto";
import AlternarVisualizacao, { useModoVisualizacao } from "./AlternarVisualizacao";
import FiltroItens from "./FiltroItens";
import { STATUS_PROJETO_LABEL } from "./osEstilos";

const ITENS_POR_PAGINA = 10;

export default function Projetos() {
  const navigate = useNavigate();
  const [modo, setModo] = useModoVisualizacao("projetos");
  // Mantém a permissão de status existente para todos que já acessam projetos.
  const podeAlterarStatus = getCurrentUser()?.role !== CARGOS.SUPORTE;

  const [projetos, setProjetos] = useState<ProjetoResumo[]>([]);
  const [filtros, setFiltros] = useState({ status: "", prioridade: "" });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [pagina, setPagina] = useState(0);

  const projetosFiltrados = projetos.filter((p) => (!filtros.status || p.status === filtros.status) && (!filtros.prioridade || p.prioridade === filtros.prioridade));
  const totalPaginas = Math.ceil(projetosFiltrados.length / ITENS_POR_PAGINA);
  const paginaAtual = Math.min(pagina, Math.max(0, totalPaginas - 1));
  const projetosDaPagina = projetosFiltrados.slice(paginaAtual * ITENS_POR_PAGINA, (paginaAtual + 1) * ITENS_POR_PAGINA);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const resposta = await getProjetos();
        if (ativo) setProjetos(resposta.projetos);
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os projetos.",
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregar();
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <main className="page min-h-full p-5 md:p-8">
      <div className="mx-auto w-full max-w-[1320px]">
        <section className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-primary-muted text-primary flex h-16 w-16 shrink-0 items-center justify-center rounded-full">
              <ClipboardList size={32} />
            </div>
            <div>
              <h1 className="text-text m-0 text-2xl leading-tight font-bold">
                Projetos
              </h1>
              <p className="text-text-muted mt-1 mb-0 text-sm md:text-base">
                Acompanhe e gerencie todos os projetos
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <FiltroItens status={filtros.status} prioridade={filtros.prioridade} opcoesStatus={Object.entries(STATUS_PROJETO_LABEL).map(([value, label]) => ({ value, label }))} aoMudar={(campo, valor) => { setPagina(0); setFiltros((atuais) => ({ ...atuais, [campo]: valor })); }} />
            <AlternarVisualizacao modo={modo} onChange={setModo} />
          </div>
        </section>

        {carregando ? (
          <p className="text-text-muted text-sm">Carregando projetos...</p>
        ) : erro ? (
          <p className="text-danger text-sm" role="alert">
            {erro}
          </p>
        ) : projetosFiltrados.length === 0 ? (
          <p className="text-text-muted text-sm">Nenhum projeto disponível.</p>
        ) : (
          <div
            className={
              modo === "lista"
                ? "flex flex-col gap-2"
                : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            }
          >
            {projetosDaPagina.map((projeto) => {
              const abrir = () => navigate(`/projetos-totais/${projeto.id}`);
              const prioridade = (
                <Selo classe={PRIORIDADE_CLASSE[projeto.prioridade]}>
                  {PRIORIDADE_LABEL[projeto.prioridade] ?? projeto.prioridade}
                </Selo>
              );
              const status = (
                <SeletorStatusProjeto
                  projetoId={projeto.id}
                  projetoNome={projeto.nome}
                  status={projeto.status}
                  podeAlterar={podeAlterarStatus}
                  onStatusChange={(status) => {
                    setProjetos((atuais) => atuais.map((item) => item.id === projeto.id ? { ...item, status } : item));
                  }}
                />
              );

              return modo === "lista" ? (
                <ItemLista
                  key={projeto.id}
                  titulo={projeto.nome}
                  responsavel={projeto.responsavel ?? "—"}
                  prioridade={prioridade}
                  status={status}
                  onClick={abrir}
                />
              ) : (
                <Ticket key={projeto.id} titulo={projeto.nome} onClick={abrir}>
                  <TicketLinha rotulo="Responsável">
                    <span className="font-normal">{projeto.responsavel ?? "—"}</span>
                  </TicketLinha>
                  <TicketLinha rotulo="Prioridade">{prioridade}</TicketLinha>
                  <TicketLinha rotulo="Status">{status}</TicketLinha>
                </Ticket>
              );
            })}
          </div>
        )}
        {!carregando && !erro && projetosFiltrados.length > 0 && <Pagination page={paginaAtual} pageSize={ITENS_POR_PAGINA} totalItems={projetosFiltrados.length} onPageChange={setPagina} itemLabel="projetos" />}
      </div>
    </main>
  );
}
