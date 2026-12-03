export const CARGOS = {
  SUPER_USUARIO: "Super-Usuário",
  GESTOR: "Gestor",
  COMERCIAL: "Comercial",
  SUPORTE: "Suporte",
  PRODUCAO: "Produção",
  SOFTWARE: "Software",
  IMPLANTACAO: "Implantação",
  MONITORAMENTO: "Monitoramento",
} as const;

export type Role = (typeof CARGOS)[keyof typeof CARGOS];

export const DEPARTAMENTOS = [
  CARGOS.PRODUCAO,
  CARGOS.SOFTWARE,
  CARGOS.IMPLANTACAO,
  CARGOS.MONITORAMENTO,
] as const;

export type Departamento = (typeof DEPARTAMENTOS)[number];
