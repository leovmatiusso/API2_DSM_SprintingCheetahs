import type { Departamento } from "./cargos.js";

export interface Time {
  id: string;
  nome_time: string;
  departamento: Departamento;
  responsavel_id: string | null;
  responsavel: unknown;
  pessoasVinculadas: unknown[];
}
