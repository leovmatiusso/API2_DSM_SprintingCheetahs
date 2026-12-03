import type { Role } from "./cargos.js";

export type { Role } from "./cargos.js";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  time_id: string | null;
  active?: boolean;
}
