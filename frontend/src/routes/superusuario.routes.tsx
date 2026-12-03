import { CARGOS } from "@/cargos";
import { Route } from "react-router-dom";

import ProtectedRoute from "@/components/ProtectedRoute";

import Modulo from "@/templates/Modulo";

import Times from "@/templates/superusuario/Times";
import Usuarios from "@/templates/superusuario/Usuarios";
import Dashboard from "@/templates/gestor/Dashboard";
import HistoricoAtividade from "@/templates/compartilhadas/HistoricoAtividade";

export const superusuarioRoutes = (
  <>
    <Route element={<ProtectedRoute allowedRoles={[CARGOS.SUPER_USUARIO, CARGOS.GESTOR]} />}>
      <Route path="/dashboard/superusuario" element={<Dashboard />} />
      <Route path="/historico-atividade" element={<HistoricoAtividade />} />

      <Route path="/usuarios" element={<Usuarios />} />

      <Route path="/times" element={<Times />} />
    </Route>

    <Route element={<ProtectedRoute allowedRoles={[CARGOS.SUPER_USUARIO]} />}>
      <Route
        path="/auditoria"
        element={
          <Modulo
            title="Auditoria do sistema"
            description="Histórico das ações realizadas pelos usuários no sistema."
            items={[
              "Filtrar ações por usuário, data e tipo",
              "Consultar alterações de contas e permissões",
              "Visualizar registros relacionados às OS",
              "Manter rastreabilidade das operações",
            ]}
          />
        }
      />

      <Route
        path="/equipes"
        element={
          <Modulo
            title="Times"
            description="Cadastro e organização dos times que participam do fluxo das OS."
            items={[
              "Cadastrar times",
              "Adicionar ou remover usuários dos times",
              "Definir responsáveis",
              "Visualizar composição dos times",
            ]}
          />
        }
      />
    </Route>
  </>
);
