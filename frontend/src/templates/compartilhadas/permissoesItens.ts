import { CARGOS } from "@/cargos";
import type { Role } from "@/types";

const PERFIS_EDITAM_PROJETO: Role[] = [
  CARGOS.GESTOR,
  CARGOS.SUPER_USUARIO,
  CARGOS.COMERCIAL,
];

const PERFIS_EDITAM_MANUTENCAO: Role[] = [
  CARGOS.GESTOR,
  CARGOS.SUPER_USUARIO,
  CARGOS.SUPORTE,
];

export function podeEditarProjeto(role?: Role | null): boolean {
  return role != null && PERFIS_EDITAM_PROJETO.includes(role);
}

export function podeEditarManutencao(role?: Role | null): boolean {
  return role != null && PERFIS_EDITAM_MANUTENCAO.includes(role);
}
