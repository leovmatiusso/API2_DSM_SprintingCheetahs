import { ChevronRight, ExternalLink } from "lucide-react";

import type { OrdemServicoResumo, RegistroHistorico } from "@/api";
import { formatarData, STATUS_CLASSE, STATUS_LABEL } from "@/templates/compartilhadas/osEstilos";
import { Painel, SeloPrioridadeOS } from "./DashboardGraficos";

// Traduz os nomes internos do histórico para rótulos da interface.
const ROTULO_ENTIDADE: Record<string, string> = {
  os: "Ordem de serviço",
  projetos: "Projeto",
  manutencoes: "Manutenção",
  usuarios: "Usuário",
  time: "Equipe",
  equipamentos: "Equipamento",
  anexo: "Anexo",
  notificacoes: "Notificação",
  notificacao_leituras: "Leitura de notificação",
  item_equipamento_os: "Equipamento da OS",
};

const ROTULO_ACAO = { criado: "Criado", atualizado: "Atualizado", deletado: "Excluído" };

function lerDados(registro: RegistroHistorico): Record<string, unknown> {
  if (typeof registro.dados !== "string") return registro.dados ?? {};
  try {
    return JSON.parse(registro.dados) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function formatarDataHora(valor: string): string {
  const data = new Date(valor.replace(" ", "T"));
  return Number.isNaN(data.getTime())
    ? valor
    : new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(data);
}

function destinoRegistro(
  registro: RegistroHistorico,
  dados: Record<string, unknown>,
): string | null {
  const id = registro.registro_id;
  if (registro.tabela === "os" || registro.tabela === "item_equipamento_os") {
    return `/os/disponiveis/${dados.os_id ?? id}`;
  }
  if (registro.tabela === "projetos") return `/projetos-totais/${dados.projeto_id ?? id}`;
  if (registro.tabela === "manutencoes") return `/manutencoes-totais/${dados.manutencao_id ?? id}`;
  return null;
}

export function OrdensAtrasadas({
  ordens,
  onAbrir,
  titulo = "OS atrasadas",
}: {
  ordens: OrdemServicoResumo[];
  onAbrir: (id: string) => void;
  titulo?: string;
}) {
  // Uma ordem concluída deixa de ser considerada atrasada.
  const hoje = new Date();
  const hojeISO = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  const atrasadas = ordens
    .filter((os) => os.data_limite && os.data_limite < hojeISO && os.status !== "concluida")
    .sort((a, b) => (a.data_limite ?? "").localeCompare(b.data_limite ?? ""));

  return (
    <Painel
      titulo={titulo}
      subtitulo="Total de OS que passaram do prazo de entrega"
      contentClassName="px-2 py-2"
    >
      {atrasadas.length === 0 ? (
        <p className="text-text-muted m-0 py-10 text-center text-sm">Nenhuma OS atrasada.</p>
      ) : (
        <div className="max-h-[215px] overflow-auto">
          <table className="w-full min-w-[650px] border-collapse text-left text-sm">
            <thead className="bg-bg sticky top-0 z-10">
              <tr className="text-text-muted border-border border-b text-xs">
                <th className="px-2 py-1.5 font-semibold">Título da OS</th>
                <th className="px-2 py-1.5 font-semibold">Time</th>
                <th className="px-2 py-1.5 font-semibold">Prioridade</th>
                <th className="px-2 py-1.5 font-semibold">Status</th>
                <th className="px-2 py-1.5 font-semibold">Prazo</th>
                <th className="px-2 py-1.5">
                  <span className="sr-only">Abrir</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {atrasadas.map((os) => (
                <tr key={os.id} className="border-border border-b last:border-0">
                  <td
                    className="text-text max-w-52 truncate px-2 py-1.5 font-medium"
                    title={os.titulo}
                  >
                    {os.titulo}
                  </td>
                  <td className="px-2 py-1.5">{os.time?.nome ?? "—"}</td>
                  <td className="px-2 py-1.5">
                    <SeloPrioridadeOS prioridade={os.prioridade} />
                  </td>
                  <td className="px-2 py-1.5">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${STATUS_CLASSE[os.status]}`}
                    >
                      {STATUS_LABEL[os.status]}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">{formatarData(os.data_limite)}</td>
                  <td className="px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => onAbrir(os.id)}
                      aria-label={`Abrir ${os.titulo}`}
                      className="text-primary hover:bg-primary-muted rounded-full p-1.5"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Painel>
  );
}

export function AtividadesRecentes({
  registros,
  carregando,
  onAbrir,
}: {
  registros: RegistroHistorico[];
  carregando: boolean;
  onAbrir: (destino: string) => void;
}) {
  return (
    <Painel
      titulo="Atividades recentes"
      subtitulo="Veja as últimas atividades registradas"
      className="col-span-full"
    >
      <div className="max-h-[320px] overflow-auto">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead className="bg-bg sticky top-0 z-10">
            <tr className="text-text-muted border-border border-b text-xs">
              <th className="px-2 py-2 font-semibold">Data e hora</th>
              <th className="px-2 py-2 font-semibold">E-mail</th>
              <th className="px-2 py-2 font-semibold">Registro</th>
              <th className="px-2 py-2 font-semibold">Ação</th>
              <th className="px-2 py-2 font-semibold">Acessar</th>
            </tr>
          </thead>
          <tbody>
            {carregando ? (
              <tr>
                <td colSpan={5} className="text-text-muted px-2 py-8 text-center">
                  Carregando atividades…
                </td>
              </tr>
            ) : registros.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-text-muted px-2 py-8 text-center">
                  Nenhuma atividade registrada.
                </td>
              </tr>
            ) : (
              registros.slice(0, 6).map((registro) => {
                const dados = lerDados(registro);
                const nome = String(
                  dados.nome ?? dados.nome_time ?? dados.os_titulo ?? dados.resumo ?? "",
                );
                const destino = destinoRegistro(registro, dados);
                return (
                  <tr key={registro.historico_id} className="border-border border-b last:border-0">
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      {formatarDataHora(registro.data_historico)}
                    </td>
                    <td
                      className="max-w-52 truncate px-2 py-2.5"
                      title={registro.usuario_email ?? undefined}
                    >
                      {registro.usuario_email ?? "E-mail não identificado"}
                    </td>
                    <td className="px-2 py-2.5">
                      {ROTULO_ENTIDADE[registro.tabela] ?? registro.tabela}
                      {nome ? ` · ${nome}` : ""}
                    </td>
                    <td className="px-2 py-2.5">{ROTULO_ACAO[registro.tipo_acao]}</td>
                    <td className="px-2 py-2.5">
                      {destino ? (
                        <button
                          type="button"
                          onClick={() => onAbrir(destino)}
                          className="text-primary inline-flex items-center gap-1 rounded bg-transparent text-xs font-semibold hover:underline"
                        >
                          Abrir <ExternalLink size={13} />
                        </button>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Painel>
  );
}
