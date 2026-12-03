import { CARGOS } from "@/cargos";
import {
  ChangeEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  createOrdemServico,
  getManutencao,
  getProjeto,
  getTimes,
} from "@/api";

import type { Time } from "@/types";

import { getCurrentUser } from "@/auth";

import {
  ClipboardList,
  Link,
  Upload,
  X,
  ChevronDown,
} from "lucide-react";

import { useNavigate, useSearchParams } from "react-router-dom";

import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

import { somarEquipamento } from "./CampoEquipamentos";

import "@/style/NovaOrdemServico.css";

const EQUIPAMENTOS_DISPONIVEIS = [
  "Aerostato",
  "Torre",
  "Câmera óptica",
  "Câmera térmica",
  "Switch",
  "Roteador",
  "Cabo de rede",
  "Conector RJ45",
  "Patch Cord",
  "Sensor de movimento",
];

interface Equipamento {
  nome: string;
  quantidade: number;
}

interface Anexo {
  id: number;
  nome: string;
  tamanho: string;
  arquivo: File;
}

function Obrigatorio() {
  return (
    <span
      className="text-danger ml-0.5 font-light"
      aria-hidden="true"
    >
      *
    </span>
  );
}

export default function NovaOrdemServico() {
  const navigate = useNavigate();

  // A O.S. só pode ser criada a partir de um projeto ou de uma manutenção:
  // /os/nova-os?projeto=ID  ou  /os/nova-os?manutencao=ID
  const [searchParams] = useSearchParams();
  const projetoOrigemId = searchParams.get("projeto");
  const manutencaoOrigemId = searchParams.get("manutencao");
  const origemValida = Boolean(projetoOrigemId) !== Boolean(manutencaoOrigemId);
  const origemPath = projetoOrigemId
    ? `/projetos-totais/${projetoOrigemId}`
    : manutencaoOrigemId
      ? `/manutencoes-totais/${manutencaoOrigemId}`
      : "/dashboard";
  const [origemNome, setOrigemNome] = useState<string | null>(null);
  // Projeto/manutenção cancelado ou concluído não recebe novas O.S. até mudar de status.
  const [origemCancelada, setOrigemCancelada] = useState<string | null>(null);

  const inputArquivo = useRef<HTMLInputElement>(null);
  const [projeto, setProjeto] = useState("");
  const [equipamento, setEquipamento] = useState("");
  const [titulo, setTitulo] = useState("");

  const [prazo, setPrazo] = useState("");
  const [timeResponsavel, setTimeResponsavel] = useState("");

  const [prioridade, setPrioridade] = useState("Baixa");
  const [prioridadeAberta, setPrioridadeAberta] = useState(false);

  const [descricao, setDescricao] = useState("");

  const [buscaEquipamento, setBuscaEquipamento] = useState("");
  const [
    dropdownEquipamentoAberto,
    setDropdownEquipamentoAberto,
  ] = useState(false);

  const [equipamentos, setEquipamentos] = useState<
    Equipamento[]
  >([]);

  const [anexos, setAnexos] = useState<Anexo[]>([]);

  const [times, setTimes] = useState<Time[]>([]);
  const [loadingTimes, setLoadingTimes] = useState(true);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const user = getCurrentUser();

  const manutencao = user?.role === CARGOS.SUPORTE || Boolean(manutencaoOrigemId);

  useEffect(() => {
    let ativo = true;

    async function carregarOrigem() {
      try {
        if (projetoOrigemId) {
          const { projeto } = await getProjeto(projetoOrigemId);
          if (ativo) {
            setOrigemNome(`Projeto: ${projeto.nome}`);
            setOrigemCancelada(
              projeto.status === "cancelado" || projeto.status === "concluido"
                ? `Este projeto está ${projeto.status === "cancelado" ? "cancelado" : "concluído"}. Altere o status do projeto para abrir novas OS.`
                : null,
            );
          }
        } else if (manutencaoOrigemId) {
          const { manutencao } = await getManutencao(manutencaoOrigemId);
          if (ativo) {
            setOrigemNome(`Manutenção: ${manutencao.resumo || `#${manutencao.id}`}`);
            setOrigemCancelada(
              manutencao.status_manutencao === "cancelada" || manutencao.status_manutencao === "concluida"
                ? `Esta manutenção está ${manutencao.status_manutencao === "cancelada" ? "cancelada" : "concluída"}. Altere o status da manutenção para abrir novas OS.`
                : null,
            );
          }
        }
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar o projeto/manutenção.",
          );
        }
      }
    }

    carregarOrigem();
    return () => {
      ativo = false;
    };
  }, [projetoOrigemId, manutencaoOrigemId]);

  useEffect(() => {
    async function carregarTimes() {
      try {
        const resultado = await getTimes();

        setTimes(resultado.times);
      } catch (error) {
        console.error("Erro ao carregar times:", error);
        setTimes([]);
        setErro("Não foi possível carregar os times.");
      } finally {
        setLoadingTimes(false);
      }
    }

    carregarTimes();
  }, []);

  function adicionarEquipamento(nome: string) {
    // Mesmo item de novo soma a quantidade (1x, 2x, 3x...).
    setEquipamentos((prev) => somarEquipamento(prev, nome));

    setBuscaEquipamento("");
    setDropdownEquipamentoAberto(false);
  }

  function removerEquipamento(nome: string) {
    setEquipamentos((prev) =>
      prev.filter((eq) => eq.nome !== nome),
    );
  }

  function equipamentosFiltrados() {
    return EQUIPAMENTOS_DISPONIVEIS.filter((nome) =>
      nome
        .toLowerCase()
        .includes(buscaEquipamento.toLowerCase()),
    );
  }

  function adicionarArquivos(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const arquivos = event.target.files;

    if (!arquivos) {
      return;
    }

    const arquivosPDF = Array.from(arquivos).filter(
      (arquivo) =>
        arquivo.type === "application/pdf",
    );

    const arquivosInvalidos = Array.from(
      arquivos,
    ).filter(
      (arquivo) =>
        arquivo.type !== "application/pdf",
    );

    if (arquivosInvalidos.length > 0) {
      alert("Apenas arquivos PDF são permitidos.");
    }

    const novosAnexos = arquivosPDF.map(
      (arquivo, index) => ({
        id: Date.now() + index,
        nome: arquivo.name,
        tamanho: formatarTamanho(arquivo.size),
        arquivo,
      }),
    );

    setAnexos((anterior) => [
      ...anterior,
      ...novosAnexos,
    ]);

    event.target.value = "";
  }

  function removerAnexo(id: number) {
    setAnexos((anterior) =>
      anterior.filter(
        (anexo) => anexo.id !== id,
      ),
    );
  }

  function formatarTamanho(bytes: number) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(
      bytes /
      (1024 * 1024)
    ).toFixed(1)} MB`;
  }

  function selecionarPrioridade(valor: string) {
    setPrioridade(valor);
    setPrioridadeAberta(false);
  }

  function nomePrioridade() {
    if (prioridade === "media") {
      return "Média";
    }

    if (prioridade === "critica") {
      return "Crítica";
    }

    return prioridade;
  }

  async function enviarFormulario(
    event: FormEvent,
  ) {
    event.preventDefault();

    setErro(null);

    if (!origemValida) {
      setErro("Abra a OS a partir de um projeto ou de uma manutenção.");
      return;
    }

    if (origemCancelada) {
      setErro(origemCancelada);
      return;
    }

    if (!timeResponsavel) {
      setErro("Selecione o time responsável.");
      return;
    }

    setEnviando(true);

    try {
      const anexosPayload = await Promise.all(
        anexos.map(
          (anexo) =>
            new Promise<{
              nome_anexo: string;
              anexo_tipo: string;
              anexo_tamanho: number;
              conteudo_arquivo_base64: string;
            }>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                const resultado = String(reader.result ?? "");
                const separador = resultado.indexOf(",");
                resolve({
                  nome_anexo: anexo.arquivo.name,
                  anexo_tipo: anexo.arquivo.type || "application/pdf",
                  anexo_tamanho: anexo.arquivo.size,
                  conteudo_arquivo_base64:
                    separador >= 0 ? resultado.slice(separador + 1) : resultado,
                });
              };
              reader.onerror = () =>
                reject(new Error(`Não foi possível ler ${anexo.nome}.`));
              reader.readAsDataURL(anexo.arquivo);
            }),
        ),
      );

      await createOrdemServico({
        os_titulo: titulo,
        os_descricao: descricao,
        prioridade:
          prioridade.toLowerCase() as
            | "baixa"
            | "media"
            | "alta"
            | "critica",
        data_limite: prazo,
        id_time_responsavel: timeResponsavel,
        projeto_id: projetoOrigemId ?? undefined,
        manutencao_id: manutencaoOrigemId ?? undefined,
        equipamentos: equipamentos.map(({ nome, quantidade }) => ({
          nome_equipamento: nome,
          quantidade,
        })),
        anexos: anexosPayload,
      });

      navigate(origemPath);
    } catch (error) {
      console.error(error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível abrir a ordem de serviço.",
      );
    } finally {
      setEnviando(false);
    }
  }

  if (!origemValida) {
    return (
      <main className="page nova-os-page min-h-full p-5 md:p-8">
        <div className="nova-os-card border-border mx-auto w-full max-w-[1140px] rounded-xl border p-6 shadow-sm md:p-9">
          <h1 className="text-text m-0 mb-3 text-2xl font-bold">
            Nova Ordem de Serviço
          </h1>
          <p className="text-text-muted mb-6 text-sm">
            Uma OS só pode ser criada a partir de um projeto ou de uma
            manutenção existente. Abra o projeto ou a manutenção desejada e
            clique em &quot;Nova OS&quot;.
          </p>
          <Button variant="outline" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="page nova-os-page min-h-full p-5 md:p-8">
      <form
        className="nova-os-card border-border mx-auto w-full max-w-[1140px] rounded-xl border p-6 shadow-sm md:p-9"
        onSubmit={enviarFormulario}
      >
        {/* CABEÇALHO */}

        <div className="mb-8">
          <div className="flex items-center gap-4">
            <div className="bg-primary-muted text-primary flex h-16 w-16 shrink-0 items-center justify-center rounded-full">
              <ClipboardList size={30} />
            </div>

            <div>
              <h1 className="text-text m-0 text-2xl leading-tight font-bold md:text-[28px]">
                Nova Ordem de Serviço
              </h1>
            </div>
          </div>

          {origemNome && (
            <p className="text-text mt-4 mb-0 text-sm font-semibold">
              Vinculada a — {origemNome}
            </p>
          )}

          {origemCancelada && (
            <p className="mt-4 mb-0 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {origemCancelada}
            </p>
          )}

          <p className="text-text-muted mt-4 text-xs">
            Campos marcados com{" "}
            <span className="text-red-500">*</span>{" "}
            são obrigatórios.
          </p>
        </div>

        {/* CAMPOS PRINCIPAIS */}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">

          {/* TÍTULO */}

          <div>
            <Input
              id="titulo"
              label="Título da solicitação"
              value={titulo}
              onChange={(event) =>
                setTitulo(event.target.value)
              }
              placeholder={
                manutencao
                  ? "Ex.: Manutenção de equipamento"
                  : "Ex.: Desenvolvimento de novo equipamento"
              }
              required
            />
          </div>

          {/* TIME RESPONSÁVEL */}

          <div>
            <Select
              id="timeResponsavel"
              label="Time responsável"
              value={timeResponsavel}
              onChange={(event) =>
                setTimeResponsavel(
                  event.target.value,
                )
              }
              required
              disabled={loadingTimes}
            >
              <option value="" hidden>
                {loadingTimes
                  ? "Carregando times..."
                  : "Selecione o time"}
              </option>

              {times.map((time) => (
                <option
                  key={time.id}
                  value={time.id}
                >
                  {time.nome_time}
                </option>
              ))}
            </Select>
          </div>

          {/* PRAZO */}

          <div>
            <Input
              id="prazo"
              type="date"
              value={prazo}
              onChange={(event) =>
                setPrazo(event.target.value)
              }
              required
              label="Prazo desejado"
            />
          </div>

          {/* PRIORIDADE */}

          <div>
            <label className="text-text-muted mb-2 block text-sm font-semibold">
              Prioridade
              <Obrigatorio />
            </label>

            <div className="relative w-full">
              <button
                type="button"
                className="prioridade-select border-border hover:border-border-hover flex h-11 w-full cursor-pointer items-center justify-between rounded-lg border px-3 transition outline-none"
                onClick={() =>
                  setPrioridadeAberta(
                    !prioridadeAberta,
                  )
                }
              >
                <span
                  className={`badge prioridade-${prioridade.toLowerCase()}`}
                >
                  {nomePrioridade()}
                </span>

                <ChevronDown
                  size={18}
                  className="text-text-muted"
                />
              </button>

              {prioridadeAberta && (
                <div className="prioridade-menu border-border absolute right-0 left-0 z-20 mt-1.5 rounded-lg border p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() =>
                      selecionarPrioridade(
                        "baixa",
                      )
                    }
                    className="hover:bg-bg-tertiary flex w-full cursor-pointer rounded-md p-1.5"
                  >
                    <span className="badge prioridade-baixa">
                      Baixa
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      selecionarPrioridade(
                        "media",
                      )
                    }
                    className="hover:bg-bg-tertiary flex w-full cursor-pointer rounded-md p-1.5"
                  >
                    <span className="badge prioridade-media">
                      Média
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      selecionarPrioridade(
                        "alta",
                      )
                    }
                    className="hover:bg-bg-tertiary flex w-full cursor-pointer rounded-md p-1.5"
                  >
                    <span className="badge prioridade-alta">
                      Alta
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      selecionarPrioridade(
                        "critica",
                      )
                    }
                    className="hover:bg-bg-tertiary flex w-full cursor-pointer rounded-md p-1.5"
                  >
                    <span className="badge prioridade-critica">
                      Crítica
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* DESCRIÇÃO */}

        <div className="mt-7">
          <Textarea
            id="descricao"
            label={
              manutencao
                ? "Descrição do problema"
                : "Descrição"
            }
            value={descricao}
            onChange={(event) =>
              setDescricao(event.target.value)
            }
            placeholder={
              manutencao
                ? "Descreva o problema, o relato do cliente e demais informações relevantes..."
                : "Descreva a solicitação, o que precisa ser desenvolvido e demais informações relevantes..."
            }
            required
          />
        </div>

        {/* EQUIPAMENTOS E ANEXOS */}

        <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Input
                id="equipamentos"
                type="text"
                label="Equipamentos e materiais"
                value={buscaEquipamento}
                onChange={(event) => {
                  setBuscaEquipamento(
                    event.target.value,
                  );
                  setDropdownEquipamentoAberto(
                    true,
                  );
                }}
                onFocus={() =>
                  setDropdownEquipamentoAberto(
                    true,
                  )
                }
                onBlur={() =>
                  setTimeout(
                    () =>
                      setDropdownEquipamentoAberto(
                        false,
                      ),
                    150,
                  )
                }
                placeholder="Buscar equipamentos e materiais"
              />

              {dropdownEquipamentoAberto && (
                <div className="border-border bg-bg absolute right-0 left-0 z-20 mt-1.5 max-h-56 overflow-y-auto rounded-lg border p-1.5 shadow-lg">
                  {equipamentosFiltrados()
                    .length === 0 ? (
                    <p className="text-text-muted px-2 py-1.5 text-sm">
                      Nenhum equipamento
                      encontrado.
                    </p>
                  ) : (
                    equipamentosFiltrados().map(
                      (nome) => (
                        <button
                          key={nome}
                          type="button"
                          onClick={() =>
                            adicionarEquipamento(
                              nome,
                            )
                          }
                          className="hover:bg-bg-tertiary text-text flex w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-sm"
                        >
                          {nome}
                        </button>
                      ),
                    )
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {equipamentos.map((eq) => (
                <span
                  key={eq.nome}
                  className="bg-primary/15 text-primary flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium"
                >
                  {eq.quantidade}x {eq.nome}

                  <X
                    className="h-3 w-3 cursor-pointer"
                    onClick={() =>
                      removerEquipamento(
                        eq.nome,
                      )
                    }
                  />
                </span>
              ))}
            </div>
          </div>

          <div className="border-border hidden w-px border-l md:block" />

          <div>
            <div className="text-text-muted mb-3 flex items-center gap-2 text-sm font-semibold">
              <Link size={19} />

              <span>Anexos</span>

              <span className="font-normal text-slate-400">
                (opcional)
              </span>
            </div>

            {anexos.map((anexo) => (
              <div
                key={anexo.id}
                className="flex min-h-[34px] items-center justify-between py-1.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span>📄</span>

                  <span className="text-text-muted truncate">
                    {anexo.nome}
                  </span>

                  <span className="text-text-muted shrink-0">
                    {anexo.tamanho}
                  </span>
                </div>

                <button
                  type="button"
                  className="text-text-muted ml-2 shrink-0 p-1 hover:text-red-500"
                  onClick={() =>
                    removerAnexo(anexo.id)
                  }
                >
                  <X size={15} />
                </button>
              </div>
            ))}

            <input
              ref={inputArquivo}
              id="arquivopdf"
              type="file"
              multiple
              accept=".pdf,application/pdf"
              hidden
              onChange={adicionarArquivos}
            />

            <button
              type="button"
              className="border-primary bg-primary-muted text-primary hover:border-primary-hover hover:bg-primary/25 mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition"
              onClick={() =>
                inputArquivo.current?.click()
              }
            >
              <Upload size={18} />
              Upload
            </button>
          </div>
        </div>

        {/* ERRO */}

        {erro && (
          <p className="mt-5 text-sm text-red-500">
            {erro}
          </p>
        )}

        {/* BOTÕES */}

        <div className="mt-8 flex items-center justify-end gap-6">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() =>
              navigate(origemPath)
            }
          >
            Voltar
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={enviando || Boolean(origemCancelada)}
          >
            {enviando
              ? "Enviando..."
              : "Solicitar OS"}
          </Button>
        </div>
      </form>
    </main>
  );
}
