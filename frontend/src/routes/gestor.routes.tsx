import { CARGOS } from "@/cargos";
import { Route } from "react-router-dom";

import Modulo from "@/templates/Modulo";
import Dashboard from "@/templates/gestor/Dashboard";

import ProtectedRoute from "@/components/ProtectedRoute";

export const gestorRoutes = (
  <Route element={<ProtectedRoute allowedRoles={[CARGOS.GESTOR, CARGOS.SUPER_USUARIO]} />}>
    <Route path="/dashboard/gestor" element={<Dashboard />} />

    <Route
      path="/projetos"
      element={
        <Modulo
          title="Projetos"
          description="Consulta dos projetos dos clientes e das OS relacionadas a cada projeto."
          items={[
            "Consultar projetos",
            "Visualizar OS vinculadas",
            "Acompanhar histórico do projeto",
            "Identificar equipamentos e atendimentos anteriores",
          ]}
        />
      }
    />

    <Route
      path="/equipes-gestao"
      element={
        <Modulo
          title="Gestão de equipes"
          description="Tela operacional para acompanhar equipes e distribuir trabalho."
          items={[
            "Visualizar equipes",
            "Consultar usuários de cada equipe",
            "Acompanhar OS atribuídas",
            "Organizar responsáveis",
          ]}
        />
      }
    />

    <Route
      path="/auditoria-gestor"
      element={
        <Modulo
          title="Auditoria"
          description="Consulta dos registros de alterações relevantes feitas nas OS e na operação."
          items={[
            "Quem alterou uma OS",
            "Alterações de prioridade",
            "Encaminhamentos entre equipes",
            "Alterações de status e lançamentos",
          ]}
        />
      }
    />
  </Route>
);
