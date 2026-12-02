import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, Plus } from "lucide-react";

import type { OrdemServicoResumo } from "@/api";
import Button from "@/components/ui/Button";
import Pagination from "@/components/ui/Pagination";

import OrdemTicket, { CabecalhoListaOS } from "./OrdemTicket";
import AlternarVisualizacao, { useModoVisualizacao } from "./AlternarVisualizacao";
import FiltrosOS, { FILTROS_VAZIOS, aplicarFiltros } from "./FiltrosOS";
import type { FiltrosOrdens } from "./FiltrosOS";

const ITENS_POR_PAGINA = 10;

// Seção "Ordens de serviço" exibida abaixo do projeto/manutenção expandido:
// botão "Nova O.S." (única forma de criar O.S.) + O.S. já criadas, em tickets ou em lista,
// com filtros por departamento, prioridade, status e atrasadas.
export default function OrdensDoItem({
  ordens,
  novaOsPath,
  bloqueioNovaOs,
}: {
  ordens: OrdemServicoResumo[];
  novaOsPath: string;
  // Quando informado, o botão "Nova O.S." fica desabilitado e a mensagem explica o motivo.
  bloqueioNovaOs?: string | null;
}) {
  const navigate = useNavigate();
  const [modo, setModo] = useModoVisualizacao("ordens-do-item");
  const [filtros, setFiltros] = useState<FiltrosOrdens>(FILTROS_VAZIOS);
  const [pagina, setPagina] = useState(0);
  // Cópia local para os filtros enxergarem o status alterado direto no seletor.
  const [lista, setLista] = useState(ordens);

  useEffect(() => {
    setLista(ordens);
  }, [ordens]);

  function atualizarStatus(id: string, status: OrdemServicoResumo["status"]) {
    setLista((atuais) => atuais.map((os) => (os.id === id ? { ...os, status } : os)));
  }

  const filtradas = aplicarFiltros(lista, filtros);
  const totalPaginas = Math.ceil(filtradas.length / ITENS_POR_PAGINA);
  const paginaAtual = Math.min(pagina, Math.max(0, totalPaginas - 1));
  const ordensDaPagina = filtradas.slice(paginaAtual * ITENS_POR_PAGINA, (paginaAtual + 1) * ITENS_POR_PAGINA);

  return (
    <section className="mt-10">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-primary-muted text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
            <ClipboardList size={24} />
          </div>
          <div>
            <h2 className="text-text m-0 text-xl leading-tight font-bold">
              Ordens de serviço
            </h2>
            <p className="text-text-muted mt-1 mb-0 text-sm">
              Acompanhe e gerencie as OS
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 lg:justify-end">
          {lista.length > 0 && <FiltrosOS ordens={lista} filtros={filtros} onChange={(novosFiltros) => { setPagina(0); setFiltros(novosFiltros); }} />}
          <AlternarVisualizacao modo={modo} onChange={setModo} />
          <Button
            onClick={() => navigate(novaOsPath)}
            disabled={Boolean(bloqueioNovaOs)}
            title={bloqueioNovaOs ?? undefined}
          >
            <span className="flex items-center gap-2">
              <Plus size={18} />
              Nova O.S.
            </span>
          </Button>
        </div>
      </div>

      {bloqueioNovaOs && (
        <p className="border-border bg-bg-secondary text-text-muted mb-6 rounded-lg border px-4 py-3 text-sm" role="status">
          {bloqueioNovaOs}
        </p>
      )}

      {lista.length === 0 ? (
        <p className="text-text-muted text-sm">
          Nenhuma ordem de serviço criada até o momento.
        </p>
      ) : filtradas.length === 0 ? (
        <p className="text-text-muted text-sm">
          Nenhuma ordem de serviço encontrada com os filtros selecionados.
        </p>
      ) : modo === "lista" ? (
        <div className="flex flex-col gap-2">
          <CabecalhoListaOS />
          {ordensDaPagina.map((os) => (
            <OrdemTicket
              key={os.id}
              os={os}
              formato="lista"
              onStatusChange={(status) => atualizarStatus(os.id, status)}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ordensDaPagina.map((os) => (
            <OrdemTicket
              key={os.id}
              os={os}
              onStatusChange={(status) => atualizarStatus(os.id, status)}
            />
          ))}
        </div>
      )}
      {filtradas.length > 0 && <Pagination page={paginaAtual} pageSize={ITENS_POR_PAGINA} totalItems={filtradas.length} onPageChange={setPagina} itemLabel="ordens de serviço" />}
    </section>
  );
}
