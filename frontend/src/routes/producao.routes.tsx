import { CARGOS } from "@/cargos";
import { Route } from "react-router-dom";

import Modulo from "@/templates/Modulo";

import ProtectedRoute from "@/components/ProtectedRoute";

export const producaoRoutes = (
  <Route element={<ProtectedRoute allowedRoles={[CARGOS.PRODUCAO]} />}>
    <Route
      path="/execucao/producao"
      element={
        <Modulo
          title="Execução — Produção"
          description="Área de trabalho para montagem e configuração inicial dos equipamentos."
          items={[
            "Consultar dados técnicos da OS",
            "Registrar montagem e configuração",
            "Lançar peças/equipamentos e serviços",
            "Registrar observações e anexos",
            "Concluir a etapa e encaminhar para a próxima equipe",
          ]}
        />
      }
    />
  </Route>
);
