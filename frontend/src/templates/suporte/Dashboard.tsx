import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getHistoricoOS, getOrdens } from "@/api";
import type { HistoricoAtividadeItem, OrdemServicoResumo } from "@/api";
import { getCurrentUser } from "@/auth";
import {
  DistribuicaoDepartamentos,
  DistribuicaoPrioridades,
  Painel,
  StatusOrdensHorizontal,
} from "@/templates/gestor/DashboardGraficos";
import { OrdensAtrasadas } from "@/templates/gestor/DashboardTabelas";

function formatarDataHora(valor: string): string {
  const data = new Date(valor.replace(" ", "T"));
  return Number.isNaN(data.getTime())
    ? valor
    : new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(data);
}

export default function DashboardSuporte() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [ordens, setOrdens] = useState<OrdemServicoResumo[]>([]);
  const [historicoOS, setHistoricoOS] = useState<HistoricoAtividadeItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarDashboard() {
      const respostaOrdens = await Promise.allSettled([getOrdens()]);
      const resultadoOrdens = respostaOrdens[0];
      const listaOrdens =
        resultadoOrdens.status === "fulfilled"
          ? resultadoOrdens.value.ordens.filter((os) => os.manutencao_id !== null)
          : [];
      if (ativo) {
        setOrdens(listaOrdens);
        if (resultadoOrdens.status === "rejected") {
          setErro("Algumas informações do dashboard não puderam ser carregadas.");
        }
      }

      const respostasHistorico = await Promise.allSettled(
        listaOrdens.map((os) => getHistoricoOS(os.id)),
      );
      const atividades = respostasHistorico.flatMap((resposta) =>
        resposta.status === "fulfilled" ? resposta.value.historico : [],
      );
      atividades.sort((a, b) => b.historico_id - a.historico_id);

      if (ativo) {
        setHistoricoOS(atividades.slice(0, 10));
        if (respostasHistorico.some((resposta) => resposta.status === "rejected")) {
          setErro("O histórico de algumas OS não pôde ser carregado.");
        }
        setCarregando(false);
      }
    }

    void carregarDashboard();
    return () => {
      ativo = false;
    };
  }, []);

  if (!user) return null;

  return (
    <main className="page min-h-full p-4 sm:p-6 lg:px-8 lg:pb-10 2xl:px-16 2xl:pt-14">
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="text-text-muted mb-1 text-sm">Painel inicial</p>
        <h1 className="mb-6 text-3xl font-bold">Olá, {user.name}!</h1>

        {erro && (
          <p
            className="border-warning/30 bg-warning/10 text-text-muted mb-4 rounded-lg border px-4 py-3 text-sm"
            role="status"
          >
            {erro} Os dados disponíveis continuam sendo exibidos.
          </p>
        )}

        {carregando ? (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
              <div className="bg-bg-tertiary h-64 animate-pulse rounded-xl" />
              <div className="bg-bg-tertiary h-64 animate-pulse rounded-xl" />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
            </div>
            <div className="bg-bg-tertiary h-72 animate-pulse rounded-xl" />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
              <DistribuicaoDepartamentos
                ordens={ordens}
                titulo="Distribuição de OS de manutenções por departamento"
                subtitulo="Total de OS de manutenções por departamento"
              />
              <OrdensAtrasadas
                ordens={ordens}
                titulo="OS atrasadas em manutenções"
                onAbrir={(id) => navigate(`/os/disponiveis/${id}`)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <StatusOrdensHorizontal
                titulo="Manutenções - OS por estado"
                subtitulo="Total de OS de manutenções por estado"
                ordens={ordens}
              />
              <DistribuicaoPrioridades ordens={ordens} />
            </div>

            <Painel
              titulo="Atividades de OS recentes"
              subtitulo="Últimas 10 alterações nas OS de manutenções"
            >
              <div className="max-h-[320px] overflow-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead className="bg-bg sticky top-0 z-10">
                    <tr className="text-text-muted border-border border-b text-xs">
                      <th className="px-2 py-2 font-semibold">Data e hora</th>
                      <th className="px-2 py-2 font-semibold">O.S.</th>
                      <th className="px-2 py-2 font-semibold">E-mail</th>
                      <th className="px-2 py-2 font-semibold">Ação</th>
                      <th className="px-2 py-2 font-semibold">Detalhes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicoOS.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-text-muted px-2 py-8 text-center">
                          Nenhuma atividade de O.S. registrada.
                        </td>
                      </tr>
                    ) : (
                      historicoOS.map((atividade) => (
                        <tr
                          key={atividade.historico_id}
                          className="border-border hover:bg-primary-muted/40 cursor-pointer border-b last:border-0"
                          tabIndex={0}
                          onClick={() => navigate(`/os/disponiveis/${atividade.os_id}`)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              navigate(`/os/disponiveis/${atividade.os_id}`);
                            }
                          }}
                        >
                          <td className="px-2 py-2.5 whitespace-nowrap">
                            {formatarDataHora(atividade.data_historico)}
                          </td>
                          <td
                            className="max-w-56 truncate px-2 py-2.5 font-medium"
                            title={atividade.os_titulo}
                          >
                            {atividade.os_titulo}
                          </td>
                          <td
                            className="max-w-52 truncate px-2 py-2.5"
                            title={atividade.usuario_email ?? undefined}
                          >
                            {atividade.usuario_email ?? "E-mail não identificado"}
                          </td>
                          <td className="px-2 py-2.5">
                            {atividade.tipo_acao === "criado"
                              ? "Criada"
                              : atividade.tipo_acao === "deletado"
                                ? "Excluída"
                                : "Atualizada"}
                          </td>
                          <td
                            className="max-w-72 truncate px-2 py-2.5"
                            title={atividade.detalhes ?? undefined}
                          >
                            {atividade.detalhes || "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </Painel>
          </div>
        )}
      </div>
    </main>
  );
}
