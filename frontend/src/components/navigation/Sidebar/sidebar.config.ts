import { CARGOS } from "@/cargos";
import {
  ClipboardList,
  Home,
  Users,
  User,
  ListTodo,
  CirclePlus,
  Wrench,
  Activity,
} from "lucide-react";

import type { SidebarItemConfig } from "./sidebar.types";

export const menuItems: SidebarItemConfig[] = [
  {
    label: "Dashboard",
    icon: Home,
    path: "/dashboard",
  },

  {
    label: "Usuários",
    icon: User,
    path: "/usuarios",
    roles: [CARGOS.SUPER_USUARIO, CARGOS.GESTOR],
  },

  {
    label: "Times",
    icon: Users,
    path: "/times",
    roles: [CARGOS.SUPER_USUARIO, CARGOS.GESTOR],
  },

  {
    label: "Histórico de atividade",
    icon: Activity,
    path: "/historico-atividade",
    roles: [CARGOS.SUPER_USUARIO, CARGOS.GESTOR],
  },

  {
    label: "Ordens disponíveis",
    icon: ListTodo,
    path: "/os/disponiveis",
  },

  {
    label: "Projetos",
    icon: ClipboardList,
    path: "/projetos-totais",
    excludedRoles: [CARGOS.SUPORTE],
  },

  {
    label: "Manutenções",
    icon: Wrench,
    path: "/manutencoes-totais",
    excludedRoles: [CARGOS.COMERCIAL],
  },

  {
    label: "Novo projeto",
    icon: CirclePlus,
    path: "/novo-projeto",
    roles: [CARGOS.COMERCIAL],
  },

  {
    label: "Nova manutenção",
    icon: CirclePlus,
    path: "/os/nova-manutencao-suporte",
    roles: [CARGOS.SUPORTE],
  },

];
