import { CARGOS } from "@/cargos";
import type { ManutencaoResumo, OrdemServicoResumo, StatusProjeto } from "@/api";
import { PRIORIDADE_CLASSE, PRIORIDADE_LABEL } from "@/templates/compartilhadas/osEstilos";

interface PainelProps {
  titulo: string;
  subtitulo: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function Painel({
  titulo,
  subtitulo,
  children,
  className = "",
  contentClassName = "p-4",
}: PainelProps) {
  return (
    <section
      className={`border-border bg-bg min-w-0 overflow-hidden rounded-xl border ${className}`}
    >
      <header className="border-border border-b px-4 py-3">
        <h2 className="text-text m-0 text-sm font-semibold sm:text-base">{titulo}</h2>
        <p className="text-text-muted m-0 text-xs">{subtitulo}</p>
      </header>
      <div className={contentClassName}>{children}</div>
    </section>
  );
}

// Cores acompanham as variáveis do tema claro e escuro.
const DEPARTAMENTOS = [
  { chave: CARGOS.PRODUCAO, rotulo: CARGOS.PRODUCAO, cor: "var(--primary-400)" },
  { chave: CARGOS.SOFTWARE, rotulo: CARGOS.SOFTWARE, cor: "var(--success-500)" },
  { chave: CARGOS.IMPLANTACAO, rotulo: CARGOS.IMPLANTACAO, cor: "var(--color-orange-300)" },
  { chave: CARGOS.MONITORAMENTO, rotulo: CARGOS.MONITORAMENTO, cor: "var(--rosa-300)" },
] as const;

export function DistribuicaoDepartamentos({
  ordens,
  titulo = "Distribuição de OS por departamento",
  subtitulo = "Total de OS por departamento",
}: {
  ordens: OrdemServicoResumo[];
  titulo?: string;
  subtitulo?: string;
}) {
  // Conta as ordens reais, agrupadas pelo departamento responsável.
  const conhecidos = DEPARTAMENTOS.map((departamento) => ({
    ...departamento,
    total: ordens.filter((os) => os.departamento === departamento.chave).length,
  }));
  const totalConhecido = conhecidos.reduce((soma, item) => soma + item.total, 0);
  const outros = Math.max(0, ordens.length - totalConhecido);
  const dados = outros
    ? [
        ...conhecidos,
        {
          chave: "outros",
          rotulo: "Outros / sem departamento",
          cor: "var(--color-text-muted)",
          total: outros,
        },
      ]
    : conhecidos;
  const total = dados.reduce((soma, item) => soma + item.total, 0);
  const raio = 42;
  const circunferencia = 2 * Math.PI * raio;
  let deslocamento = 0;

  return (
    <Painel titulo={titulo} subtitulo={subtitulo} contentClassName="@container p-4">
      {/* Rosca e legenda lado a lado só quando o próprio card tem espaço. */}
      <div className="flex flex-col items-center gap-5 @md:flex-row @md:justify-around">
        <div
          className="relative size-32 shrink-0 @md:size-36"
          role="img"
          aria-label={`Total de ${total} ordens de serviço`}
        >
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r={raio}
              fill="none"
              stroke="var(--color-bg-tertiary)"
              strokeWidth="14"
            />
            {dados.map((item) => {
              const parte = total ? (item.total / total) * circunferencia : 0;
              const offset = deslocamento;
              deslocamento += parte;
              return (
                <circle
                  key={item.chave}
                  cx="50"
                  cy="50"
                  r={raio}
                  fill="none"
                  stroke={item.cor}
                  strokeWidth="14"
                  strokeDasharray={`${parte} ${circunferencia - parte}`}
                  strokeDashoffset={-offset}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-text-muted text-xs">Total de</span>
            <strong className="text-text text-lg">{total}</strong>
          </div>
        </div>

        <ul className="m-0 w-full max-w-xs min-w-0 list-none space-y-3 p-0">
          {dados.map((item) => (
            <li key={item.chave} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="size-3 shrink-0 rounded-full"
                  style={{ backgroundColor: item.cor }}
                />
                <span className="min-w-0 break-words">{item.rotulo}</span>
              </span>
              <span className="shrink-0 text-right whitespace-nowrap">
                <strong>{item.total}</strong>
                <span className="text-text-muted ml-1 text-xs">
                  ({total ? Math.round((item.total / total) * 100) : 0}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Painel>
  );
}

// Todos os estados existentes de uma ordem aparecem neste gráfico.
const STATUS_OS: { chave: OrdemServicoResumo["status"]; rotulo: string; cor: string }[] = [
  { chave: "aberta", rotulo: "Aberta", cor: "bg-primary" },
  { chave: "em andamento", rotulo: "Em andamento", cor: "bg-success" },
  { chave: "teste", rotulo: "Testes", cor: "bg-warning" },
  { chave: "review", rotulo: "Revisão", cor: "bg-laranja" },
  { chave: "verificacao", rotulo: "Verificação", cor: "bg-[var(--rosa-400)]" },
  { chave: "bloqueado", rotulo: "Bloqueada", cor: "bg-danger" },
];

// Mostra cada estado como uma barra horizontal com escala comum.
export function StatusOrdensHorizontal({
  titulo,
  subtitulo = "Total de OS por estado",
  ordens,
}: {
  titulo: string;
  subtitulo?: string;
  ordens: OrdemServicoResumo[];
}) {
  const dados = STATUS_OS.map((item) => ({
    ...item,
    total: ordens.filter((os) => os.status === item.chave).length,
  }));
  const maiorTotal = Math.max(0, ...dados.map((item) => item.total));
  const escala = Math.max(10, Math.ceil(maiorTotal / 10) * 10);

  return (
    <Painel titulo={titulo} subtitulo={subtitulo} contentClassName="px-4 py-5 sm:px-6">
      <div className="space-y-2.5" role="img" aria-label={titulo}>
        {dados.map((item) => (
          <div
            key={item.chave}
            className="grid grid-cols-[6.25rem_minmax(0,1fr)_2rem] items-center gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_2.5rem] sm:gap-3"
          >
            <span className="text-text-muted truncate text-xs sm:text-sm">{item.rotulo}</span>
            <div className="h-6 min-w-0">
              <div
                className={`h-full min-w-0 rounded-r-sm ${item.cor}`}
                style={{ width: `${(item.total / escala) * 100}%` }}
                aria-hidden="true"
              />
            </div>
            <span className="text-text text-xs sm:text-sm">{item.total}</span>
          </div>
        ))}

        <div className="grid grid-cols-[6.25rem_minmax(0,1fr)_2rem] gap-2 sm:grid-cols-[7rem_minmax(0,1fr)_2.5rem] sm:gap-3">
          <span aria-hidden="true" />
          <div className="border-border flex h-2 justify-between border-b">
            {Array.from({ length: 11 }, (_, indice) => (
              <span key={indice} className="border-border h-2 border-l" aria-hidden="true" />
            ))}
          </div>
          <span aria-hidden="true" />
        </div>
      </div>
    </Painel>
  );
}

export function StatusOrdens({
  titulo,
  subtitulo = "Total de OS por estado",
  ordens,
}: {
  titulo: string;
  subtitulo?: string;
  ordens: OrdemServicoResumo[];
}) {
  const maximo = Math.max(
    1,
    ...STATUS_OS.map((item) => ordens.filter((os) => os.status === item.chave).length),
  );

  return (
    <Painel titulo={titulo} subtitulo={subtitulo}>
      <div className="space-y-2.5">
        {STATUS_OS.map((item) => {
          const total = ordens.filter((os) => os.status === item.chave).length;

          return (
            <div key={item.chave}>
              <div className="flex items-center gap-1 text-sm">
                <span className={`size-2.5 shrink-0 rounded-full ${item.cor}`} />
                <span>{item.rotulo}</span>
              </div>

              <div className="flex items-center gap-2">
                <div className="bg-bg-tertiary h-2.5 min-w-0 flex-1 overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full ${item.cor}`}
                    style={{ width: `${(total / maximo) * 100}%` }}
                  />
                </div>
                <strong className="w-7 text-right text-sm">{total}</strong>
              </div>
            </div>
          );
        })}
      </div>
    </Painel>
  );
}

// Os estados de projeto e manutenção são comparados lado a lado.
const STATUS_COMPARACAO: {
  chave: "aberto" | "em_andamento" | "cancelado";
  rotulo: string;
}[] = [
  { chave: "aberto", rotulo: "Aberto" },
  { chave: "em_andamento", rotulo: "Em andamento" },
  { chave: "cancelado", rotulo: "Cancelado" },
];

export function ComparativoItens({
  projetos,
  manutencoes,
}: {
  projetos: { status: StatusProjeto }[];
  manutencoes: Pick<ManutencaoResumo, "status_manutencao">[];
}) {
  const statusManutencao = {
    aberto: "aberta",
    em_andamento: "em_andamento",
    cancelado: "cancelada",
  } as const;
  const dados = STATUS_COMPARACAO.map((item) => ({
    ...item,
    projetos: projetos.filter((projeto) => projeto.status === item.chave).length,
    manutencoes: manutencoes.filter(
      (manutencao) => manutencao.status_manutencao === statusManutencao[item.chave],
    ).length,
  }));
  const maximo = Math.max(1, ...dados.flatMap((item) => [item.projetos, item.manutencoes]));

  return (
    <Painel
      titulo="Estado - Projetos x Manutenções"
      subtitulo="Comparação do estado dos projetos e manutenções"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {dados.map((item) => (
          <div key={item.chave} className="bg-bg-secondary min-w-0 rounded-lg p-3">
            <h3 className="bg-primary-muted text-primary mb-3 rounded-full px-2 py-1 text-center text-xs font-semibold">
              {item.rotulo}
            </h3>
            <div className="border-border flex h-28 items-end justify-center gap-3 border-b px-2">
              {[
                { label: "Projetos", valor: item.projetos, cor: "bg-primary" },
                { label: "Manutenções", valor: item.manutencoes, cor: "bg-[var(--secondary-700)]" },
              ].map((barra) => (
                <div
                  key={barra.label}
                  className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-text-muted text-xs">{barra.valor}</span>
                  <div
                    className={`w-full max-w-10 rounded-t-sm ${barra.cor}`}
                    style={{
                      height: `${barra.valor ? Math.max(8, (barra.valor / maximo) * 75) : 0}px`,
                    }}
                    role="img"
                    aria-label={`${barra.label}: ${barra.valor}`}
                  />
                </div>
              ))}
            </div>
            <div className="text-text-muted mt-2 flex justify-around gap-1 text-center text-[10px]">
              <span>Projetos</span>
              <span>Manutenções</span>
            </div>
          </div>
        ))}
      </div>
    </Painel>
  );
}

// Exibe a quantidade e a proporção de cada prioridade.
const PRIORIDADES = ["baixa", "media", "alta", "critica"] as const;
const CORES_PRIORIDADE = [
  "var(--success-400)",
  "var(--color-yellow-300)",
  "var(--color-orange-300)",
  "var(--color-rose-400)",
];

export function DistribuicaoPrioridades({ ordens }: { ordens: OrdemServicoResumo[] }) {
  const dados = PRIORIDADES.map((prioridade, indice) => ({
    prioridade,
    total: ordens.filter((os) => os.prioridade === prioridade).length,
    cor: CORES_PRIORIDADE[indice],
  }));
  const total = dados.reduce((soma, item) => soma + item.total, 0);
  const circunferencia = 2 * Math.PI * 42;
  let deslocamento = 0;

  return (
    <Painel titulo="OS por prioridade" subtitulo="Total de OS por prioridade" contentClassName="@container p-4">
      {/* Rosca e legenda lado a lado só quando o próprio card tem espaço. */}
      <div className="flex flex-col items-center justify-center gap-5 @md:flex-row @md:justify-around">
        <div
          className="relative size-32 shrink-0 @md:size-36"
          role="img"
          aria-label={`Prioridades de ${total} ordens de serviço`}
        >
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="var(--color-bg-tertiary)"
              strokeWidth="14"
            />
            {dados.map((item) => {
              const parte = total ? (item.total / total) * circunferencia : 0;
              const offset = deslocamento;
              deslocamento += parte;
              return (
                <circle
                  key={item.prioridade}
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={item.cor}
                  strokeWidth="14"
                  strokeDasharray={`${parte} ${circunferencia - parte}`}
                  strokeDashoffset={-offset}
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-text-muted text-xs">Total de</span>
            <strong className="text-text text-lg">{total}</strong>
          </div>
        </div>

        <ul className="m-0 w-full max-w-xs min-w-0 list-none space-y-3 p-0">
          {dados.map((item) => (
            <li key={item.prioridade} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <i className="size-3 shrink-0 rounded-full" style={{ backgroundColor: item.cor }} />
                <span className="min-w-0 break-words">{PRIORIDADE_LABEL[item.prioridade]}</span>
              </span>

              <span className="shrink-0 whitespace-nowrap">
                <strong>{item.total}</strong>
                <span className="text-text-muted ml-1 text-xs">
                  ({total ? Math.round((item.total / total) * 100) : 0}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Painel>
  );
}

export function SeloPrioridadeOS({ prioridade }: { prioridade: OrdemServicoResumo["prioridade"] }) {
  return (
    <span
      className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${PRIORIDADE_CLASSE[prioridade]}`}
    >
      {PRIORIDADE_LABEL[prioridade]}
    </span>
  );
}
