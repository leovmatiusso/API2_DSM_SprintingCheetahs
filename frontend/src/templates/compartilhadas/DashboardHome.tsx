import { CARGOS } from "@/cargos";
import { getCurrentUser } from "@/auth";
import DashboardOperacional from "./DashboardOperacional";
import DashboardGeral from "./Dashboard";
import DashboardGestor from "@/templates/gestor/Dashboard";

export default function DashboardHome() {
  const user = getCurrentUser();
  if (user?.role === CARGOS.SUPER_USUARIO) return <DashboardGestor />;
  if (user?.role === CARGOS.SUPORTE) return <DashboardOperacional tipo={CARGOS.SUPORTE} />;
  if (user?.role === CARGOS.COMERCIAL) return <DashboardOperacional tipo={CARGOS.COMERCIAL} />;
  return <DashboardGeral />;
}
