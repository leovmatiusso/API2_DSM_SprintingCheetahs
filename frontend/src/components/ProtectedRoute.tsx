import { CARGOS } from "@/cargos";
import { Navigate, Outlet } from "react-router-dom";
import { getCurrentUser } from "@/auth";
import type { Role } from "@/types";

interface Props {
  allowedRoles?: Role[];
  excludedRoles?: Role[];
}

export default function ProtectedRoute({ allowedRoles, excludedRoles }: Props) {
  const user = getCurrentUser();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== CARGOS.SUPER_USUARIO && allowedRoles && !allowedRoles.includes(user.role))
    return <Navigate to="/dashboard" replace />;
  if (user.role !== CARGOS.SUPER_USUARIO && excludedRoles?.includes(user.role))
    return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
