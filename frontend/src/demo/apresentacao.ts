import { useSyncExternalStore } from "react";

export const CONTAS_TESTE = [
  "admin@empresa.com",
  "gestor@empresa.com",
  "comercial@empresa.com",
  "suporte@empresa.com",
  "producao@empresa.com",
  "software@empresa.com",
  "implantacao@empresa.com",
  "monitoramento@empresa.com",
];

export const SENHA_TESTE = "123456";

// Estado só em memória: some quando a página é fechada ou recarregada
let ativo = false;
const ouvintes = new Set<() => void>();

export function ativarApresentacao() {
  if (ativo) return;
  ativo = true;
  ouvintes.forEach((avisar) => avisar());
  console.info("Modo apresentação ativo. Foque no e-mail e use Tab.");
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  return () => {
    ouvintes.delete(avisar);
  };
}

export function useModoApresentacao() {
  return useSyncExternalStore(assinar, () => ativo);
}

declare global {
  interface Window {
    apresentacao: () => void;
  }
}

// Disponível no console: digite apresentacao() e aperte Enter
window.apresentacao = ativarApresentacao;