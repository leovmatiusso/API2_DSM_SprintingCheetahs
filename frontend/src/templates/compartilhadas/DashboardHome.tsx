import { CARGOS } from "@/cargos";
import { getCurrentUser } from "@/auth";
import DashboardGeral from "./Dashboard";
import DashboardGestor from "@/templates/gestor/Dashboard";
import DashboardComercial from "@/templates/comercial/Dashboard";
import DashboardSuporte from "@/templates/suporte/Dashboard";
import DashboardEquipe from "@/templates/equipe/Dashboard";

export default function DashboardHome() {
  const user = getCurrentUser();

  if (user?.role === CARGOS.SUPER_USUARIO) return <DashboardGestor />;
  if (user?.role === CARGOS.SUPORTE) return <DashboardSuporte />;
  if (user?.role === CARGOS.COMERCIAL) return <DashboardComercial />;
  if (
    user &&
    [CARGOS.PRODUCAO, CARGOS.SOFTWARE, CARGOS.IMPLANTACAO, CARGOS.MONITORAMENTO].some(
      (cargo) => cargo === user.role,
    )
  ) {
    return <DashboardEquipe />;
  }

  return <DashboardGeral />;
}
