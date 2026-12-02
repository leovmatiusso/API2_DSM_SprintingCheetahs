import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getCurrentUser } from "@/auth";
import { getManutencoes, getOrdens, getProjetos, getRegistrosHistorico } from "@/api";
import type { ManutencaoResumo, OrdemServicoResumo, ProjetoResumo, RegistroHistorico } from "@/api";
import { AtividadesRecentes, OrdensAtrasadas } from "./DashboardTabelas";
import {
  ComparativoItens,
  DistribuicaoDepartamentos,
  DistribuicaoPrioridades,
  StatusOrdens,
} from "./DashboardGraficos";

// Carrega os dados usados pelos cartões e gráficos do dashboard.
export default function Dashboard() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [ordens, setOrdens] = useState<OrdemServicoResumo[]>([]);
  const [projetos, setProjetos] = useState<ProjetoResumo[]>([]);
  const [manutencoes, setManutencoes] = useState<ManutencaoResumo[]>([]);
  const [atividades, setAtividades] = useState<RegistroHistorico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarDashboard() {
      const resultados = await Promise.allSettled([
        getOrdens(),
        getProjetos(),
        getManutencoes(),
        getRegistrosHistorico(),
      ]);

      if (!ativo) return;
      if (resultados[0].status === "fulfilled") setOrdens(resultados[0].value.ordens);
      if (resultados[1].status === "fulfilled") setProjetos(resultados[1].value.projetos);
      if (resultados[2].status === "fulfilled") setManutencoes(resultados[2].value.manutencoes);
      if (resultados[3].status === "fulfilled") setAtividades(resultados[3].value.registros);

      const falha = resultados.find((resultado) => resultado.status === "rejected");
      if (falha?.status === "rejected") {
        setErro("Algumas informações do dashboard não puderam ser carregadas.");
      }
      setCarregando(false);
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
        <h1 className="mb-6 text-3xl font-bold">
          Olá, {user.name}!
        </h1>

        {erro && (
          <p
            className="border-warning/30 bg-warning/10 text-text-muted mb-4 rounded-lg border px-4 py-3 text-sm"
            role="status"
          >
            {erro} Os dados disponíveis continuam sendo exibidos.
          </p>
        )}

        {carregando ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
              <div className="bg-bg-tertiary h-64 animate-pulse rounded-xl" />
              <div className="bg-bg-tertiary h-64 animate-pulse rounded-xl" />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[7fr_6fr]">
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
              <div className="bg-bg-tertiary h-80 animate-pulse rounded-xl" />
            </div>
            <div className="bg-bg-tertiary h-72 animate-pulse rounded-xl" />
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
              <DistribuicaoDepartamentos ordens={ordens} />
              <OrdensAtrasadas
                ordens={ordens}
                onAbrir={(id) => navigate(`/os/disponiveis/${id}`)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <StatusOrdens
                titulo="Projetos - OS por estado"
                ordens={ordens.filter((os) => os.projeto_id !== null)}
              />
              <StatusOrdens
                titulo="Manutenções - OS por estado"
                ordens={ordens.filter((os) => os.manutencao_id !== null)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_1fr]">
              <ComparativoItens projetos={projetos} manutencoes={manutencoes} />
              <DistribuicaoPrioridades ordens={ordens} />
            </div>

            <AtividadesRecentes
              registros={atividades}
              carregando={carregando}
              onAbrir={(destino) => navigate(destino)}
            />
          </div>
        )}
      </div>
    </main>
  );
}
