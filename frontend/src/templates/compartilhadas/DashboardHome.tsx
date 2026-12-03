import { getCurrentUser } from "@/auth";
import DashboardGeral from "./Dashboard";
import DashboardGestor from "@/templates/gestor/Dashboard";
import DashboardComercial from "@/templates/comercial/Dashboard";
import DashboardSuporte from "@/templates/suporte/Dashboard";
import DashboardEquipe from "@/templates/equipe/Dashboard";

export default function DashboardHome() {
  const user = getCurrentUser();
  if (user?.role === "superusuario") return <DashboardGestor />;
  if (user?.role === "suporte") return <DashboardSuporte />;
  if (user?.role === "comercial") return <DashboardComercial />;
  if (["producao", "software", "implantacao", "monitoramento"].includes(user?.role ?? "")) {
    return <DashboardEquipe />;
  }
  return <DashboardGeral />;
}
