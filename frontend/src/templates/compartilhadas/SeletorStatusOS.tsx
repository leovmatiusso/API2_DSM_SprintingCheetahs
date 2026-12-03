import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import type { OrdemStatus } from "@/api";
import { STATUS_CLASSE, STATUS_LABEL } from "./osEstilos";

function obterOpcoes(
  status: OrdemStatus,
  responsavelDoTime: boolean,
  timeMonitoramento: boolean,
  superusuario: boolean,
  aprovadaNaVerificacao: boolean,
  suporteManutencao: boolean,
): OrdemStatus[] {
  // O administrador pode escolher qualquer estado da O.S.
  if (superusuario) {
    const todosOsStatus: OrdemStatus[] = [
      "aberta",
      "em andamento",
      "teste",
      "review",
      "verificacao",
      "bloqueado",
      "concluida",
    ];
    return todosOsStatus.filter((opcao) => opcao !== status);
  }

  // Suporte pode conduzir os status operacionais das O.S. de manutenção.
  // Verificação e conclusão continuam seguindo o fluxo normal do sistema.
  if (suporteManutencao) {
    if (status === "concluida" || status === "verificacao" || aprovadaNaVerificacao) return [];
    return (["aberta", "em andamento", "teste", "review", "bloqueado"] as OrdemStatus[])
      .filter((opcao) => opcao !== status);
  }
  // Aprovada na verificação: a O.S. só sai de Review quando o líder registra o resumo (que a conclui).
  if (status === "review" && aprovadaNaVerificacao) {
    return responsavelDoTime && !timeMonitoramento ? ["verificacao"] : [];
  }
  if (status === "review") {
    if (!responsavelDoTime) return [];
    // Todas as equipes, exceto o próprio monitoramento, podem enviar para verificação.
    return timeMonitoramento ? ["teste", "bloqueado"] : ["teste", "bloqueado", "verificacao"];
  }
  if (status === "bloqueado") return responsavelDoTime ? ["teste"] : [];
  if (status === "concluida") return [];
  const opcoes: OrdemStatus[] = ["aberta", "em andamento", "teste", "review"];
  return opcoes.filter(
    (opcao) => opcao !== status,
  );
}

export default function SeletorStatusOS({
  status,
  responsavelDoTime = false,
  timeMonitoramento = false,
  superusuario = false,
  aprovadaNaVerificacao = false,
  suporteManutencao = false,
  disabled = false,
  onChange,
}: {
  status: OrdemStatus;
  responsavelDoTime?: boolean;
  timeMonitoramento?: boolean;
  superusuario?: boolean;
  aprovadaNaVerificacao?: boolean;
  suporteManutencao?: boolean;
  disabled?: boolean;
  onChange: (status: OrdemStatus) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const opcoes = obterOpcoes(
    status,
    responsavelDoTime,
    timeMonitoramento,
    superusuario,
    aprovadaNaVerificacao,
    suporteManutencao,
  );

  if (opcoes.length === 0) {
    return (
      <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${STATUS_CLASSE[status]}`}>
        {STATUS_LABEL[status] ?? status}
      </span>
    );
  }

  return (
    <div className="relative inline-flex" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        disabled={disabled}
        onClick={() => setAberto((valor) => !valor)}
        className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition disabled:cursor-wait disabled:opacity-60 ${STATUS_CLASSE[status]}`}
      >
        {STATUS_LABEL[status] ?? status}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {aberto && (
        <div
          role="listbox"
          aria-label="Selecionar status da OS"
          className="border-border bg-bg absolute top-full left-0 z-20 mt-1 min-w-36 overflow-hidden rounded-lg border p-1 shadow-lg"
        >
          {opcoes.map((opcao) => (
            <button
              key={opcao}
              type="button"
              role="option"
              aria-selected={status === opcao}
              disabled={disabled || status === opcao}
              onClick={() => {
                setAberto(false);
                onChange(opcao);
              }}
              className="text-text hover:bg-primary-muted flex w-full cursor-pointer items-center justify-between rounded px-2 py-1.5 text-left transition disabled:cursor-default"
            >
              <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_CLASSE[opcao]}`}>
                {STATUS_LABEL[opcao]}
              </span>
              {status === opcao && <Check size={15} className="text-primary" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
