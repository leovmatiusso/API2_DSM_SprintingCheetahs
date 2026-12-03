import { CARGOS } from "@/cargos";
import type { OrdemServicoResumo, StatusItem, StatusProjeto } from "@/api";
import type { Role } from "@/types";

export const PRIORIDADE_LABEL: Record<OrdemServicoResumo["prioridade"], string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  critica: "Crítica",
};

export const PRIORIDADE_CLASSE: Record<OrdemServicoResumo["prioridade"], string> = {
  baixa: "bg-success-alt text-success-alt-inverted",
  media: "bg-warning-alt text-warning-alt-inverted",
  alta: "bg-laranja-alt text-laranja-alt-inverted",
  critica: "bg-danger-alt text-danger-alt-inverted",
};

export const STATUS_LABEL: Record<OrdemServicoResumo["status"], string> = {
  aberta: "Aberta",
  "em andamento": "Em andamento",
  concluida: "Concluída",
  teste: "Teste",
  bloqueado: "Bloqueado",
  review: "Revisão",
  verificacao: "Verificação",
};

export const STATUS_CLASSE: Record<OrdemServicoResumo["status"], string> = {
  aberta: "bg-primary-muted text-primary",
  "em andamento": "bg-success-alt text-success-alt-inverted",
  concluida: "bg-success-alt text-success-alt-inverted",
  teste: "bg-warning-alt text-warning-alt-inverted",
  bloqueado: "bg-danger-alt text-danger-alt-inverted",
  review: "bg-laranja-alt text-laranja-alt-inverted",
  verificacao:
    "bg-[color-mix(in_srgb,var(--rosa-400)_20%,var(--color-bg))] text-[var(--rosa-700)] dark:text-[var(--rosa-400)]",
};

export function isTimeMonitoramento(departamento: string | null | undefined): boolean {
  return departamento === CARGOS.MONITORAMENTO;
}

// Status de projeto/manutenção (derivado das O.S.)
export const STATUS_ITEM_LABEL: Record<StatusItem, string> = {
  nao_iniciado: "Não iniciado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const STATUS_ITEM_CLASSE: Record<StatusItem, string> = {
  nao_iniciado: "bg-bg-tertiary text-text-muted",
  em_andamento: "bg-success-alt text-success-alt-inverted",
  concluido: "bg-primary-muted text-primary",
  cancelado: "bg-danger-alt text-danger-alt-inverted",
};

// Projetos e manutenções usam os mesmos nomes de status.
export const STATUS_PROJETO_LABEL: Record<StatusProjeto, string> = {
  aberto: "Aberto",
  em_andamento: "Em Andamento",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export const STATUS_PROJETO_CLASSE: Record<StatusProjeto, string> = {
  aberto: "bg-bg-tertiary text-text-muted",
  em_andamento: "bg-primary-muted text-primary",
  concluido: "bg-success-alt text-success-alt-inverted",
  cancelado: "bg-danger-alt text-danger-alt-inverted",
};

// Somente comercial, gestor e superusuário concluem o projeto; os demais mudam para os outros estados.
export const PERFIS_CONCLUEM_PROJETO: Role[] = [CARGOS.COMERCIAL, CARGOS.GESTOR, CARGOS.SUPER_USUARIO];

export function formatarData(data: string | null): string {
  if (!data) return "—";
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

export function formatarTamanho(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
