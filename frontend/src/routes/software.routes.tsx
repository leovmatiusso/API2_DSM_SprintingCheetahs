import { CARGOS } from "@/cargos";
import { Route } from "react-router-dom";

import Modulo from "@/templates/Modulo";

import ProtectedRoute from "@/components/ProtectedRoute";

export const softwareRoutes = (
  <Route element={<ProtectedRoute allowedRoles={[CARGOS.SOFTWARE]} />}>
    <Route
      path="/execucao/software"
      element={
        <Modulo
          title="Execução — Software"
          description="Área de trabalho para desenvolvimento, configuração e testes do software."
          items={[
            "Consultar requisitos da OS",
            "Registrar desenvolvimento",
            "Informar versão/configuração",
            "Registrar testes e validação",
            "Encaminhar para a próxima etapa",
          ]}
        />
      }
    />
  </Route>
);
