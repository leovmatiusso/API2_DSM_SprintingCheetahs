import "@/style/MinhasOS.css";
import { CARGOS } from "@/cargos";
import Modulo from "@/templates/Modulo";
import { getCurrentUser } from "@/auth";
import type { Role } from "@/types";

const data: Partial<Record<Role, { title: string; description: string; items: string[] }>> = {
  [CARGOS.COMERCIAL]: {
    title: "Minhas Ordens de Serviço — Comercial",
    description: "Acompanhamento das OS de novos projetos abertas pelo usuário Comercial.",
    items: [
      "Consultar OS abertas pelo usuário",
      "Acompanhar status e etapa atual",
      "Visualizar histórico",
      "Consultar informações e anexos permitidos",
    ],
  },
  [CARGOS.SUPORTE]: {
    title: "Minhas Ordens de Serviço — Suporte",
    description: "Acompanhamento das OS de manutenção abertas pelo usuário de Suporte.",
    items: [
      "Consultar chamados registrados",
      "Acompanhar andamento",
      "Visualizar equipe responsável",
      "Consultar histórico do atendimento",
    ],
  },
  [CARGOS.PRODUCAO]: {
    title: "Minhas Ordens de Serviço — Produção",
    description: "OS encaminhadas para a equipe de Produção.",
    items: [
      "Visualizar OS atribuídas",
      "Abrir detalhes da demanda",
      "Iniciar montagem/configuração",
      "Registrar peças e materiais usados",
      "Concluir etapa de Produção",
    ],
  },
  [CARGOS.SOFTWARE]: {
    title: "Minhas Ordens de Serviço — Software",
    description: "OS encaminhadas para desenvolvimento ou configuração de software.",
    items: [
      "Visualizar OS atribuídas",
      "Consultar requisitos",
      "Registrar desenvolvimento/configuração",
      "Registrar testes e validação",
      "Concluir desenvolvimento",
    ],
  },
  [CARGOS.IMPLANTACAO]: {
    title: "Minhas Ordens de Serviço — Implantação",
    description: "OS encaminhadas para instalação ou manutenção no cliente.",
    items: [
      "Visualizar OS atribuídas",
      "Consultar endereço e dados do cliente",
      "Abrir atendimento",
      "Atualizar andamento",
      "Consultar histórico",
    ],
  },
  [CARGOS.MONITORAMENTO]: {
    title: "Minhas Ordens de Serviço — Monitoramento",
    description: "OS encaminhadas para a equipe de Monitoramento.",
    items: [
      "Visualizar OS atribuídas",
      "Abrir detalhes da demanda",
      "Acompanhar sistemas e equipamentos",
      "Atualizar andamento",
      "Concluir etapa de Monitoramento",
    ],
  },
};
export default function MinhasOS() {
  const user = getCurrentUser();
  if (!user) return null;
  const d = data[user.role];
  if (!d) return null;
  return <Modulo {...d} pageClassName="minhas-os-page" />;
}
