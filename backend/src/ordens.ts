import { CARGOS } from "./cargos.js";
import { Router } from "express";
import type { RequestHandler } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { pool } from "./db.js";
import type { Role, User } from "./users.js";
import { isCriticalPriority, isTimeMonitoramento, validarTransicaoOS } from "./os_fluxo.js";
import { buscarAprovacaoPendente } from "./os_resumo.js";
import { excluirAnexo, inserirAnexos, listarAnexos, validarAnexos } from "./anexos_comum.js";
import { PERFIS_DE_TIME, SELECT_OS, filtroVisibilidadeOS, mapOS, podeVerOS } from "./os_comum.js";
import {
  buildOSCreatedNotificationMessage,
  buildOSCreatedNotificationTitle,
  buildOSStatusEventMessage,
  buildOSStatusNotificationTitle,
  buildOSAguardandoVerificacaoMessage,
  buildOSVerificacaoMessage,
  buildStatusNotificationMessage,
  createOSChangeNotifications,
  createNotificationsForTime,
  shouldCreateStatusNotification,
} from "./notificacoes.js";

const PERFIS_COM_ACESSO: Role[] = [
  CARGOS.GESTOR,
  CARGOS.COMERCIAL,
  CARGOS.SUPORTE,
  CARGOS.PRODUCAO,
  CARGOS.SOFTWARE,
  CARGOS.IMPLANTACAO,
  CARGOS.MONITORAMENTO,
];

// O superusuário consulta, cria e edita O.S. em qualquer projeto/manutenção
// e pode enviá-las de Review para verificação.
const PERFIS_COM_SUPER: Role[] = [...PERFIS_COM_ACESSO, CARGOS.SUPER_USUARIO];

const PRIORIDADES = ["baixa", "media", "alta", "critica"] as const;
const STATUS_OS = ["aberta", "em andamento", "concluida", "teste", "bloqueado", "review", "verificacao"] as const;
type Prioridade = (typeof PRIORIDADES)[number];
type StatusOS = (typeof STATUS_OS)[number];

const configuredPdfMaxSizeMb = Number(process.env.PDF_REPORT_MAX_SIZE_MB ?? 10);
const pdfMaxSizeMb =
  Number.isFinite(configuredPdfMaxSizeMb) && configuredPdfMaxSizeMb > 0
    ? configuredPdfMaxSizeMb
    : 10;
const pdfMaxSizeBytes = Math.floor(pdfMaxSizeMb * 1024 * 1024);

type RequireRole = (...roles: Role[]) => RequestHandler;

function isResponsavelDoTime(
  user: User,
  os: { time_responsavel_id?: number | string | null },
): boolean {
  if (os.time_responsavel_id == null || user.id == null) return false;
  const responsavelId = Number(os.time_responsavel_id);
  const usuarioId = Number(user.id);
  return Number.isFinite(responsavelId) && Number.isFinite(usuarioId)
    ? responsavelId === usuarioId
    : String(os.time_responsavel_id).trim() === String(user.id).trim();
}

function podeAcessarOSNoFluxo(
  user: User,
  os: {
    id_time_responsavel: number | null;
    projeto_id: number | null;
    manutencao_id: number | null;
    os_status?: string;
    time_responsavel_id?: number | string | null;
  },
): boolean {
  return (
    podeVerOS(user, { ...os, os_status: os.os_status }) ||
    ((os.os_status === "review" || os.os_status === "bloqueado") && isResponsavelDoTime(user, os))
  );
}

function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const parsed = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === data;
}

function dataHistorico(valor: unknown): string {
  const data = String(valor ?? "");
  const correspondencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  return correspondencia ? `${correspondencia[3]}/${correspondencia[2]}/${correspondencia[1]}` : data;
}

async function atualizarDetalhesHistoricoOS(
  connection: Awaited<ReturnType<typeof pool.getConnection>>,
  osId: string,
  detalhes: string,
): Promise<void> {
  const [historicos] = await connection.execute<RowDataPacket[]>(
    "SELECT MAX(historico_id) AS historico_id FROM historico_os WHERE os_id = ? AND tipo_acao = 'atualizado'",
    [osId],
  );
  if (historicos[0]?.historico_id) {
    await connection.execute(
      "UPDATE historico_os SET detalhes = ? WHERE historico_id = ?",
      [detalhes, historicos[0].historico_id],
    );
  }
}

const STATUS_LABEL_HISTORICO: Record<string, string> = {
  aberta: "Aberta",
  "em andamento": "Em andamento",
  concluida: "Concluída",
  teste: "Teste",
  bloqueado: "Bloqueado",
  review: "Revisão",
  verificacao: "Verificação",
};

export async function ensureOsReportSchema(): Promise<void> {
  const [tables] = await pool.query<RowDataPacket[]>("SHOW TABLES LIKE 'anexo'");
  if (!tables.length) throw new Error("A tabela anexo não existe no banco de dados.");

  const [columns] = await pool.query<RowDataPacket[]>("SHOW COLUMNS FROM anexo LIKE 'id_usuario_envio'");
  if (!columns.length) {
    await pool.query("ALTER TABLE anexo ADD COLUMN id_usuario_envio INT NULL AFTER data_anexo");
  }

  const [indexes] = await pool.execute<RowDataPacket[]>(
    `SELECT 1 FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'anexo'
        AND INDEX_NAME = 'idx_anexo_usuario_envio' LIMIT 1`,
  );
  if (!indexes.length) {
    await pool.query("ALTER TABLE anexo ADD INDEX idx_anexo_usuario_envio (id_usuario_envio)");
  }

  const [constraints] = await pool.execute<RowDataPacket[]>(
    `SELECT 1 FROM information_schema.TABLE_CONSTRAINTS
      WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'anexo'
        AND CONSTRAINT_NAME = 'fk_anexo_usuario_envio' LIMIT 1`,
  );
  if (!constraints.length) {
    await pool.query(
      `ALTER TABLE anexo
       ADD CONSTRAINT fk_anexo_usuario_envio
       FOREIGN KEY (id_usuario_envio) REFERENCES usuarios(id_usuario)
       ON DELETE SET NULL`,
    );
  }
}

export async function ensureOsVerificationSchema(): Promise<void> {
  await ensureOsStatusEnum();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS os_verificacoes (
      verificacao_id INT PRIMARY KEY AUTO_INCREMENT,
      os_id INT NOT NULL,
      resultado ENUM('aprovada', 'reprovada') NOT NULL,
      justificativa TEXT NULL,
      usuario_id INT NULL,
      data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_os_verificacoes_os (os_id, data_criacao),
      CONSTRAINT fk_verificacao_os FOREIGN KEY (os_id) REFERENCES os(os_id)
        ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT fk_verificacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id_usuario)
        ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB
  `);
}

async function ensureOsStatusEnum(): Promise<void> {
  for (const tabela of ["os", "historico_os"]) {
    const [columns] = await pool.execute<RowDataPacket[]>(
      `SELECT COLUMN_TYPE
         FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = ?
          AND COLUMN_NAME = 'os_status'
        LIMIT 1`,
      [tabela],
    );
    const columnType = String(columns[0]?.COLUMN_TYPE ?? "");
    if (!columnType) throw new Error(`A coluna ${tabela}.os_status não foi encontrada no banco conectado à API.`);
    if (columnType.includes("'verificacao'")) continue;

    await pool.query(`
      ALTER TABLE \`${tabela}\`
        MODIFY COLUMN os_status ENUM(
          'aberta', 'em andamento', 'concluida', 'teste',
          'bloqueado', 'review', 'verificacao'
        ) NOT NULL DEFAULT 'aberta'
    `);
  }
}

// Verifica se o usuário pode abrir O.S. dentro do projeto/manutenção informado.
//  projeto:    gestor, comercial e superusuário (todos) | produção/software/implantação/monitoramento (só se o
//              projeto tiver O.S. do seu time)
//  manutenção: gestor, suporte e superusuário (todas) | produção/software/implantação/monitoramento (idem)
// Projeto/manutenção cancelado ou concluído não recebe novas O.S. até mudar de status.
// Retorna a situação (masculino) para a mensagem, ou null quando pode criar.
function situacaoQueBloqueiaNovaOS(status: string): "cancelado" | "concluído" | null {
  if (status === "cancelado" || status === "cancelada") return "cancelado";
  if (status === "concluido" || status === "concluida") return "concluído";
  return null;
}

async function podeCriarNaOrigem(
  user: User,
  tipo: "projeto" | "manutencao",
  id: string,
): Promise<boolean> {
  const tabela = tipo === "projeto" ? "projetos" : "manutencoes";
  const coluna = tipo === "projeto" ? "projeto_id" : "manutencao_id";
  const donos: Role[] =
    tipo === "projeto"
      ? [CARGOS.GESTOR, CARGOS.COMERCIAL, CARGOS.SUPER_USUARIO]
      : [CARGOS.GESTOR, CARGOS.SUPORTE, CARGOS.SUPER_USUARIO];

  if (donos.includes(user.role)) {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT ${coluna} FROM ${tabela} WHERE ${coluna} = ? LIMIT 1`,
      [id],
    );
    return rows.length > 0;
  }

  if (!PERFIS_DE_TIME.includes(user.role) || user.time_id === null) return false;

  const [rows] = await pool.execute<RowDataPacket[]>(
    tipo === "projeto"
      ? `SELECT 1
           FROM projetos p
          WHERE p.projeto_id = ?
            AND EXISTS (
              SELECT 1 FROM os o
               WHERE o.projeto_id = p.projeto_id AND o.id_time_responsavel = ?
            )
          LIMIT 1`
      : `SELECT 1
           FROM manutencoes m
          WHERE m.manutencao_id = ?
            AND EXISTS (
              SELECT 1 FROM os o
               WHERE o.manutencao_id = m.manutencao_id AND o.id_time_responsavel = ?
            )
          LIMIT 1`,
    [id, Number(user.time_id)],
  );
  return rows.length > 0;
}

export function createOrdensRouter(requireRole: RequireRole): Router {
  const router = Router();
  const requireAccessibleOS: RequestHandler = async (req, res, next) => {
    const osId = String(req.params.osId);
    if (!/^\d+$/.test(osId)) {
      res.status(404).json({ message: "Ordem de serviço não encontrada." });
      return;
    }

    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT o.id_time_responsavel, o.projeto_id, o.manutencao_id, o.os_status,
                t.responsavel_id AS time_responsavel_id
           FROM os o
           LEFT JOIN time t ON t.id_time = o.id_time_responsavel
          WHERE o.os_id = ? LIMIT 1`,
        [osId],
      );
      const os = rows[0];
      const user = res.locals.user as User;
      if (
        !os ||
        !podeAcessarOSNoFluxo(user, {
          id_time_responsavel: os.id_time_responsavel as number | null,
          projeto_id: os.projeto_id as number | null,
          manutencao_id: os.manutencao_id as number | null,
          os_status: os.os_status as string,
          time_responsavel_id: os.time_responsavel_id as number | null,
        })
      ) {
        res.status(404).json({ message: "Ordem de serviço não encontrada." });
        return;
      }
      next();
    } catch (error) {
      console.error("Erro ao validar acesso à O.S.:", error);
      res.status(500).json({ message: "Não foi possível validar o acesso à ordem de serviço." });
    }
  };

  const parsePdfUpload: RequestHandler = (req, res, next) => {
    void import("multer")
      .then(({ default: multer }) => {
        const upload = multer({
          storage: multer.memoryStorage(),
          limits: { fileSize: pdfMaxSizeBytes, files: 1 },
        });
        upload.single("arquivo")(req, res, (error: unknown) => {
          if (error instanceof multer.MulterError) {
            const tooLarge = error.code === "LIMIT_FILE_SIZE";
            res.status(tooLarge ? 413 : 400).json({
              message: tooLarge
                ? `O PDF excede o limite de ${pdfMaxSizeMb} MB.`
                : "Envie somente um arquivo no campo arquivo.",
            });
            return;
          }
          if (error) {
            console.error("Erro ao processar upload de PDF:", error);
            res.status(400).json({ message: "Não foi possível processar o arquivo enviado." });
            return;
          }
          next();
        });
      })
      .catch((error: unknown) => {
        console.error("Dependência de upload PDF indisponível:", error);
        res.status(503).json({
          message: 'Dependência "multer" ausente. Execute "npm install --prefix backend" na raiz do workspace e reinicie o backend.',
        });
      });
  };

  router.get(
    "/:osId/relatorios",
    requireRole(...PERFIS_COM_SUPER),
    requireAccessibleOS,
    async (req, res) => {
      try {
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT anexo_id, nome_anexo, anexo_tipo, anexo_tamanho,
                  DATE_FORMAT(data_anexo, '%d/%m/%Y %H:%i') AS data_envio
             FROM anexo
            WHERE os_id = ? AND relatorio = TRUE
            ORDER BY data_anexo DESC, anexo_id DESC`,
          [String(req.params.osId)],
        );
        return res.json({
          relatorios: rows.map((row) => ({
            id: String(row.anexo_id),
            nome: row.nome_anexo as string,
            tipo: row.anexo_tipo as string,
            tamanho: Number(row.anexo_tamanho ?? 0),
            data_envio: row.data_envio as string,
          })),
        });
      } catch (error) {
        console.error("Erro ao listar relatórios da O.S.:", error);
        return res.status(500).json({ message: "Não foi possível listar os relatórios." });
      }
    },
  );

  router.post(
    "/:osId/relatorios",
    requireRole(CARGOS.MONITORAMENTO),
    requireAccessibleOS,
    parsePdfUpload,
    async (req, res) => {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ message: "Selecione um arquivo PDF." });
      }
      if (
        !file.originalname.toLowerCase().endsWith(".pdf") ||
        !file.buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))
      ) {
        return res.status(400).json({ message: "O arquivo enviado não é um PDF válido." });
      }

      try {
        const { PDFDocument } = await import("pdf-lib");
        const pdf = await PDFDocument.load(file.buffer);
        if (pdf.getPageCount() < 1) {
          return res.status(400).json({ message: "O PDF precisa conter ao menos uma página." });
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes("Cannot find package 'pdf-lib'")) {
          console.error("Dependência de validação PDF indisponível:", error);
          return res.status(503).json({
            message: 'Dependência "pdf-lib" ausente. Execute "npm install --prefix backend" na raiz do workspace e reinicie o backend.',
          });
        }
        return res.status(400).json({ message: "O arquivo enviado não é um PDF válido ou está corrompido." });
      }

      const nome = file.originalname.trim();
      if (!nome || nome.length > 255) {
        return res.status(400).json({ message: "O nome do arquivo deve ter até 255 caracteres." });
      }

      try {
        const [result] = await pool.execute<ResultSetHeader>(
          `INSERT INTO anexo
            (os_id, id_usuario_envio, relatorio, nome_anexo, anexo_tipo, anexo_tamanho,
             manutencao_id, projeto_id, conteudo_arquivo)
           VALUES (?, ?, TRUE, ?, 'application/pdf', ?, NULL, NULL, ?)`,
          [String(req.params.osId), (res.locals.user as User).id, nome, file.size, file.buffer],
        );
        return res.status(201).json({
          message: "Relatório PDF anexado com sucesso.",
          relatorio: { id: String(result.insertId), nome },
        });
      } catch (error) {
        console.error("Erro ao salvar relatório da O.S.:", error);
        return res.status(500).json({ message: "Não foi possível salvar o relatório no banco de dados." });
      }
    },
  );

  router.get(
    "/:osId/relatorios/:relatorioId",
    requireRole(...PERFIS_COM_SUPER),
    requireAccessibleOS,
    async (req, res) => {
      try {
        const [rows] = await pool.execute<RowDataPacket[]>(
          `SELECT nome_anexo, conteudo_arquivo
             FROM anexo
            WHERE anexo_id = ? AND os_id = ? AND relatorio = TRUE
            LIMIT 1`,
          [String(req.params.relatorioId), String(req.params.osId)],
        );
        const report = rows[0];
        if (!report) return res.status(404).json({ message: "Relatório não encontrado." });

        const nome = report.nome_anexo as string;
        const disposition = req.query.download === "true" ? "attachment" : "inline";
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("Content-Disposition", `${disposition}; filename*=UTF-8''${encodeURIComponent(nome)}`);
        return res.send(report.conteudo_arquivo as Buffer);
      } catch (error) {
        console.error("Erro ao recuperar relatório da O.S.:", error);
        return res.status(500).json({ message: "Não foi possível abrir o relatório." });
      }
    },
  );

  // ---------------------------------------------------
  // Listagem (aba "Ordens disponíveis")
  // gestor: todas | comercial: as de projetos | suporte: as de manutenções
  // demais: apenas as direcionadas ao seu time
  // ---------------------------------------------------
  router.get("/", requireRole(...PERFIS_COM_SUPER), async (_req, res) => {
    const user = res.locals.user as User;

    try {
      const filtro = filtroVisibilidadeOS(user);
      const [rows] = await pool.execute<RowDataPacket[]>(
        `${SELECT_OS}
          WHERE (${filtro.sql})
             OR (o.os_status IN ('review', 'bloqueado') AND t.responsavel_id = ?)
          ORDER BY o.data_criacao DESC, o.os_id DESC`,
        [...filtro.params, Number(user.id)],
      );

      return res.json({ ordens: rows.map(mapOS) });
    } catch (error) {
      console.error("Erro ao listar O.S.:", error);
      return res.status(500).json({ message: "Não foi possível carregar as ordens de serviço." });
    }
  });

  // ---------------------------------------------------
  // Detalhe de uma O.S. (tela expandida)
  // ---------------------------------------------------
  router.get("/:osId", requireRole(...PERFIS_COM_SUPER), async (req, res) => {
    const user = res.locals.user as User;
    const osId = String(req.params.osId);

    if (!/^\d+$/.test(osId)) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }

    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `${SELECT_OS} WHERE o.os_id = ? LIMIT 1`,
        [osId],
      );

      const os = rows[0];
      if (
        !os ||
        !podeAcessarOSNoFluxo(user, {
          id_time_responsavel: os.id_time_responsavel as number | null,
          projeto_id: os.projeto_id as number | null,
          manutencao_id: os.manutencao_id as number | null,
          os_status: os.os_status as string,
          time_responsavel_id: os.time_responsavel_id as number | null,
        })
      ) {
        return res.status(404).json({ message: "Ordem de serviço não encontrada." });
      }

      const [equipamentos] = await pool.execute<RowDataPacket[]>(
        `SELECT e.nome_equipamento, i.quantidade
           FROM item_equipamento_os i
           JOIN equipamentos e ON e.equipamento_id = i.equipamento_id
          WHERE i.os_id = ?
          ORDER BY e.nome_equipamento`,
        [os.os_id],
      );

      const anexos = await listarAnexos("os", os.os_id as number);

      const [verificacoes] = await pool.execute<RowDataPacket[]>(
        `SELECT v.resultado,
                v.justificativa,
                u.nome AS usuario_nome,
                DATE_FORMAT(v.data_criacao, '%d/%m/%Y %H:%i') AS data_verificacao
           FROM os_verificacoes v
           LEFT JOIN usuarios u ON u.id_usuario = v.usuario_id
          WHERE v.os_id = ?
          ORDER BY v.data_criacao DESC, v.verificacao_id DESC
          LIMIT 1`,
        [os.os_id],
      );
      const ultimaVerificacao = verificacoes[0] ?? null;

      // Pedido pai (projeto ou manutenção de onde a O.S. foi criada)
      let pedidoPai: {
        tipo: "projeto" | "manutencao";
        id: string;
        titulo: string;
        data_limite: string | null;
      } | null = null;

      if (os.projeto_id !== null) {
        const [pais] = await pool.execute<RowDataPacket[]>(
          `SELECT projeto_id, nome, DATE_FORMAT(data_limite, '%Y-%m-%d') AS data_limite
             FROM projetos WHERE projeto_id = ? LIMIT 1`,
          [os.projeto_id],
        );
        if (pais[0]) {
          pedidoPai = {
            tipo: "projeto",
            id: String(pais[0].projeto_id),
            titulo: pais[0].nome as string,
            data_limite: (pais[0].data_limite as string | null) ?? null,
          };
        }
      } else if (os.manutencao_id !== null) {
        const [pais] = await pool.execute<RowDataPacket[]>(
          `SELECT manutencao_id, resumo, DATE_FORMAT(data_limite, '%Y-%m-%d') AS data_limite
             FROM manutencoes WHERE manutencao_id = ? LIMIT 1`,
          [os.manutencao_id],
        );
        if (pais[0]) {
          pedidoPai = {
            tipo: "manutencao",
            id: String(pais[0].manutencao_id),
            titulo: ((pais[0].resumo as string | null) ?? "") || `Manutenção #${pais[0].manutencao_id}`,
            data_limite: (pais[0].data_limite as string | null) ?? null,
          };
        }
      }

      return res.json({
        ordem: {
          ...mapOS(os),
          pedido_pai: pedidoPai,
          ultima_reprovacao:
            ultimaVerificacao?.resultado === "reprovada"
              ? {
                  justificativa: (ultimaVerificacao.justificativa as string | null) ?? "",
                  usuario: (ultimaVerificacao.usuario_nome as string | null) ?? null,
                  data: ultimaVerificacao.data_verificacao as string,
                }
              : null,
          // Aprovada pelo monitoramento e aguardando o líder registrar o resumo para concluir.
          aprovada_verificacao:
            os.os_status === "review" && ultimaVerificacao?.resultado === "aprovada"
              ? {
                  usuario: (ultimaVerificacao.usuario_nome as string | null) ?? null,
                  data: ultimaVerificacao.data_verificacao as string,
                }
              : null,
          equipamentos: equipamentos.map((e) => ({
            nome: e.nome_equipamento as string,
            quantidade: Number(e.quantidade),
          })),
          anexos,
        },
      });
    } catch (error) {
      console.error("Erro ao carregar O.S.:", error);
      return res.status(500).json({ message: "Não foi possível carregar a ordem de serviço." });
    }
  });

  router.get("/:osId/historico", requireRole(...PERFIS_COM_ACESSO), async (req, res) => {
    const user = res.locals.user as User;
    const osId = String(req.params.osId);
    if (!/^\d+$/.test(osId)) return res.status(404).json({ message: "Ordem de serviço não encontrada." });

    try {
      const [osRows] = await pool.execute<RowDataPacket[]>(
        `SELECT o.id_time_responsavel, o.projeto_id, o.manutencao_id, o.os_status,
                t.responsavel_id AS time_responsavel_id
           FROM os o LEFT JOIN time t ON t.id_time = o.id_time_responsavel
          WHERE o.os_id = ? LIMIT 1`,
        [osId],
      );
      const os = osRows[0];
      if (!os || !podeAcessarOSNoFluxo(user, {
        id_time_responsavel: os.id_time_responsavel as number | null,
        projeto_id: os.projeto_id as number | null,
        manutencao_id: os.manutencao_id as number | null,
        os_status: os.os_status as string,
        time_responsavel_id: os.time_responsavel_id as number | null,
      })) return res.status(404).json({ message: "Ordem de serviço não encontrada." });

      const [historico] = await pool.execute<RowDataPacket[]>(
        `SELECT historico_id, os_id, os_titulo, tipo_acao, os_status,
                id_time_responsavel, usuario_id, usuario_email, detalhes,
                DATE_FORMAT(data_historico, '%Y-%m-%d %H:%i:%s') AS data_historico,
                DATE_FORMAT(data_limite, '%Y-%m-%d') AS data_limite
           FROM historico_os WHERE os_id = ? ORDER BY historico_id DESC`,
        [osId],
      );
      return res.json({ historico });
    } catch (error) {
      console.error("Erro ao consultar histórico da O.S.:", error);
      return res.status(500).json({ message: "Não foi possível carregar o histórico da OS." });
    }
  });

  // ---------------------------------------------------
  // Download de anexo (mesma regra de acesso)
  // ---------------------------------------------------
  router.get("/:osId/anexos/:anexoId", requireRole(...PERFIS_COM_SUPER), async (req, res) => {
    const user = res.locals.user as User;

    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT a.nome_anexo, a.anexo_tipo, a.conteudo_arquivo,
                o.id_time_responsavel, o.projeto_id, o.manutencao_id, o.os_status,
                t.responsavel_id AS time_responsavel_id
           FROM anexo a
           JOIN os o ON o.os_id = a.os_id
           LEFT JOIN time t ON t.id_time = o.id_time_responsavel
          WHERE a.anexo_id = ? AND a.os_id = ?
          LIMIT 1`,
        [String(req.params.anexoId), String(req.params.osId)],
      );

      const anexo = rows[0];
      if (
        !anexo ||
        !podeAcessarOSNoFluxo(user, {
          id_time_responsavel: anexo.id_time_responsavel as number | null,
          projeto_id: anexo.projeto_id as number | null,
          manutencao_id: anexo.manutencao_id as number | null,
          os_status: anexo.os_status as string,
          time_responsavel_id: anexo.time_responsavel_id as number | null,
        })
      ) {
        return res.status(404).json({ message: "Anexo não encontrado." });
      }

      res.setHeader("Content-Type", anexo.anexo_tipo || "application/octet-stream");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename*=UTF-8''${encodeURIComponent(anexo.nome_anexo as string)}`,
      );
      return res.send(anexo.conteudo_arquivo as Buffer);
    } catch (error) {
      console.error("Erro ao baixar anexo:", error);
      return res.status(500).json({ message: "Não foi possível baixar o anexo." });
    }
  });

  // ---------------------------------------------------
  // Criação - somente a partir de um projeto OU de uma manutenção existente
  // (botão "Nova O.S." na tela expandida do projeto/manutenção)
  // ---------------------------------------------------
  router.post("/", requireRole(...PERFIS_COM_SUPER), async (req, res) => {
    const user = res.locals.user as User;

    const {
      os_titulo,
      os_descricao,
      prioridade,
      data_limite,
      id_time_responsavel,
      projeto_id,
      manutencao_id,
      equipamentos = [],
      anexos = [],
    } = (req.body ?? {}) as {
      os_titulo?: string;
      os_descricao?: string;
      prioridade?: string;
      data_limite?: string;
      id_time_responsavel?: string | number;
      projeto_id?: string | number | null;
      manutencao_id?: string | number | null;
      equipamentos?: { nome_equipamento?: string; quantidade?: number }[];
      anexos?: {
        nome_anexo?: string;
        anexo_tipo?: string;
        anexo_tamanho?: number;
        conteudo_arquivo_base64?: string;
      }[];
    };

    if (!projeto_id === !manutencao_id) {
      return res
        .status(400)
        .json({ message: "A OS deve ser criada a partir de um projeto ou de uma manutenção." });
    }
    const origemTipo = projeto_id ? "projeto" : "manutencao";
    const origemId = String(origemTipo === "projeto" ? projeto_id : manutencao_id);
    if (!/^\d+$/.test(origemId)) {
      return res.status(400).json({ message: "Projeto ou manutenção inválido." });
    }

    if (!os_titulo?.trim() || os_titulo.trim().length > 150) {
      return res.status(400).json({ message: "Informe um título válido (até 150 caracteres)." });
    }
    if (!os_descricao?.trim() || os_descricao.length > 5000) {
      return res.status(400).json({ message: "Informe a descrição (até 5000 caracteres)." });
    }
    if (!prioridade || !PRIORIDADES.includes(prioridade.toLowerCase() as Prioridade)) {
      return res.status(400).json({ message: "Prioridade inválida." });
    }
    if (!data_limite || !dataValida(data_limite)) {
      return res.status(400).json({ message: "Informe um prazo válido." });
    }
    if (!id_time_responsavel) {
      return res.status(400).json({ message: "Selecione o time responsável." });
    }
    if (!Array.isArray(equipamentos) || !Array.isArray(anexos)) {
      return res.status(400).json({ message: "Equipamentos ou anexos em formato inválido." });
    }

    try {
      if (!(await podeCriarNaOrigem(user, origemTipo, origemId))) {
        return res.status(404).json({ message: "Projeto ou manutenção não encontrado." });
      }

      // Projeto/manutenção cancelado não recebe novas O.S. até mudar de status.
      const [origens] = await pool.execute<RowDataPacket[]>(
        origemTipo === "projeto"
          ? "SELECT status FROM projetos WHERE projeto_id = ? LIMIT 1"
          : "SELECT status FROM manutencoes WHERE manutencao_id = ? LIMIT 1",
        [origemId],
      );
      const statusOrigem = String(origens[0]?.status ?? "");
      const situacaoOrigem = situacaoQueBloqueiaNovaOS(statusOrigem);
      if (situacaoOrigem) {
        return res.status(409).json({
          message:
            origemTipo === "projeto"
              ? `Este projeto está ${situacaoOrigem}. Altere o status do projeto para abrir novas OS.`
              : `Esta manutenção está ${situacaoOrigem === "cancelado" ? "cancelada" : "concluída"}. Altere o status da manutenção para abrir novas OS.`,
        });
      }

      const [times] = await pool.execute<RowDataPacket[]>(
        "SELECT id_time FROM time WHERE id_time = ? LIMIT 1",
        [String(id_time_responsavel)],
      );
      const time = times[0];
      if (!time) return res.status(400).json({ message: "Time responsável inválido." });

      const itens = new Map<string, { nome: string; quantidade: number }>();
      for (const equipamento of equipamentos) {
        const nome = equipamento?.nome_equipamento?.trim();
        const quantidade = Number(equipamento?.quantidade);
        if (!nome || nome.length > 150 || !Number.isInteger(quantidade) || quantidade < 1) {
          return res.status(400).json({ message: "Informe equipamentos válidos e quantidades positivas." });
        }
        const key = nome.toLocaleLowerCase();
        const existing = itens.get(key);
        if (existing) existing.quantidade += quantidade;
        else itens.set(key, { nome, quantidade });
      }

      const arquivos: { nome: string; tipo: string; tamanho: number; conteudo: Buffer }[] = [];
      let tamanhoTotal = 0;
      for (const anexo of anexos) {
        const anexoNome = anexo?.nome_anexo?.trim();
        const anexoTipo = anexo?.anexo_tipo?.trim() || "application/octet-stream";
        const base64 = anexo?.conteudo_arquivo_base64;
        if (
          !anexoNome ||
          anexoNome.length > 255 ||
          anexoTipo.length > 150 ||
          typeof base64 !== "string" ||
          !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)
        ) {
          return res.status(400).json({ message: "Um dos anexos está inválido." });
        }
        const conteudo = Buffer.from(base64, "base64");
        tamanhoTotal += conteudo.length;
        if (tamanhoTotal > 18 * 1024 * 1024) {
          return res.status(400).json({ message: "O total de anexos não pode ultrapassar 18 MB." });
        }
        arquivos.push({ nome: anexoNome, tipo: anexoTipo, tamanho: anexo.anexo_tamanho || conteudo.length, conteudo });
      }

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        const [result] = await connection.execute<ResultSetHeader>(
          `INSERT INTO os
            (os_titulo, os_descricao, os_status, prioridade, data_limite, id_criador,
             id_time_responsavel, projeto_id, manutencao_id)
           VALUES (?, ?, 'aberta', ?, ?, ?, ?, ?, ?)`,
          [
            os_titulo.trim(),
            os_descricao.trim(),
            prioridade.toLowerCase(),
            data_limite,
            user.id,
            time.id_time,
            origemTipo === "projeto" ? origemId : null,
            origemTipo === "manutencao" ? origemId : null,
          ],
        );
        const osId = result.insertId;

        for (const item of itens.values()) {
          await connection.execute("INSERT IGNORE INTO equipamentos (nome_equipamento) VALUES (?)", [item.nome]);
          const [rows] = await connection.execute<RowDataPacket[]>(
            "SELECT equipamento_id FROM equipamentos WHERE LOWER(nome_equipamento) = LOWER(?) LIMIT 1",
            [item.nome],
          );
          const equipamentoId = rows[0]?.equipamento_id;
          if (!equipamentoId) throw new Error("Não foi possível registrar um equipamento.");
          await connection.execute(
            `INSERT INTO item_equipamento_os (os_id, equipamento_id, quantidade) VALUES (?, ?, ?)`,
            [osId, equipamentoId, item.quantidade],
          );
        }

        for (const arquivo of arquivos) {
          await connection.execute(
            `INSERT INTO anexo
              (os_id, nome_anexo, anexo_tipo, anexo_tamanho, manutencao_id, projeto_id, conteudo_arquivo)
             VALUES (?, ?, ?, ?, NULL, NULL, ?)`,
            [osId, arquivo.nome, arquivo.tipo, arquivo.tamanho, arquivo.conteudo],
          );
        }

        const [criadorRow] = await connection.execute<RowDataPacket[]>(
          "SELECT nome FROM usuarios WHERE id_usuario = ? LIMIT 1",
          [user.id],
        );
        const criadorNome = (criadorRow[0]?.nome as string | undefined) ?? "Usuário";
        const [timeRow] = await connection.execute<RowDataPacket[]>(
          "SELECT nome_time FROM time WHERE id_time = ? LIMIT 1",
          [time.id_time],
        );
        const nomeTime = (timeRow[0]?.nome_time as string | undefined) ?? "time responsável";

        await createNotificationsForTime(connection, {
          titulo: buildOSCreatedNotificationTitle(),
          mensagem: buildOSCreatedNotificationMessage(os_titulo.trim(), criadorNome, nomeTime),
          timeId: Number(time.id_time),
          osId,
          usuarioOrigemId: user.id,
        });

        await connection.commit();
        return res.status(201).json({
          message: "Ordem de serviço aberta com sucesso!",
          os: { os_id: osId, os_status: "aberta" },
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error("Erro ao abrir O.S.:", error);
      return res.status(500).json({ message: "Erro ao abrir a ordem de serviço." });
    }
  });

  // ---------------------------------------------------
  // Edição dos dados de uma O.S. existente
  // ---------------------------------------------------
  router.put("/:osId", requireRole(...PERFIS_COM_SUPER), async (req, res) => {
    const user = res.locals.user as User;
    const osId = String(req.params.osId);
    const {
      os_titulo,
      os_descricao,
      prioridade,
      data_limite,
      id_time_responsavel,
      equipamentos,
      os_status,
    } = (req.body ?? {}) as {
      os_titulo?: string;
      os_descricao?: string;
      prioridade?: string;
      data_limite?: string;
      id_time_responsavel?: string | number;
      equipamentos?: { nome_equipamento?: string; quantidade?: number }[];
      os_status?: string;
    };
    const statusNovo = typeof os_status === "string" ? os_status.trim().toLowerCase() : os_status;
    const administrador = user.role === CARGOS.SUPER_USUARIO;

    if (!/^\d+$/.test(osId)) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }
    if (os_status !== undefined && !administrador) {
      return res.status(403).json({ message: "Somente o administrador pode alterar o status nesta edição." });
    }
    if (
      os_status !== undefined &&
      (typeof statusNovo !== "string" || !STATUS_OS.includes(statusNovo as StatusOS))
    ) {
      return res.status(400).json({ message: "Status inválido." });
    }
    if (!os_titulo?.trim() || os_titulo.trim().length > 150) {
      return res.status(400).json({ message: "Informe um título válido (até 150 caracteres)." });
    }
    if (!os_descricao?.trim() || os_descricao.trim().length > 5000) {
      return res.status(400).json({ message: "Informe a descrição (até 5000 caracteres)." });
    }
    if (!prioridade || !PRIORIDADES.includes(prioridade.toLowerCase() as Prioridade)) {
      return res.status(400).json({ message: "Prioridade inválida." });
    }
    if (!data_limite || !dataValida(data_limite)) {
      return res.status(400).json({ message: "Informe um prazo válido." });
    }
    if (id_time_responsavel == null || !/^\d+$/.test(String(id_time_responsavel))) {
      return res.status(400).json({ message: "Selecione um time responsável válido." });
    }
    if (equipamentos !== undefined && !Array.isArray(equipamentos)) {
      return res.status(400).json({ message: "Equipamentos em formato inválido." });
    }

    const itens = new Map<string, { nome: string; quantidade: number }>();
    for (const equipamento of equipamentos ?? []) {
      const nome = equipamento?.nome_equipamento?.trim();
      const quantidade = Number(equipamento?.quantidade);
      if (!nome || nome.length > 150 || !Number.isInteger(quantidade) || quantidade < 1) {
        return res.status(400).json({ message: "Informe equipamentos válidos e quantidades positivas." });
      }
      const key = nome.toLocaleLowerCase();
      const existente = itens.get(key);
      if (existente) existente.quantidade += quantidade;
      else itens.set(key, { nome, quantidade });
    }

    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `${SELECT_OS} WHERE o.os_id = ? LIMIT 1`,
        [osId],
      );
      const os = rows[0];
      if (
        !os ||
        !podeAcessarOSNoFluxo(user, {
          id_time_responsavel: os.id_time_responsavel as number | null,
          projeto_id: os.projeto_id as number | null,
          manutencao_id: os.manutencao_id as number | null,
          os_status: os.os_status as string,
          time_responsavel_id: os.time_responsavel_id as number | null,
        })
      ) {
        return res.status(404).json({ message: "Ordem de serviço não encontrada." });
      }

      const podeAlterarTimeResponsavel = [
        CARGOS.COMERCIAL,
        CARGOS.SUPORTE,
        CARGOS.GESTOR,
        CARGOS.SUPER_USUARIO,
      ].some((role) => role === user.role);
      if (
        !podeAlterarTimeResponsavel &&
        String(id_time_responsavel) !== String(os.id_time_responsavel)
      ) {
        return res.status(403).json({
          message: "Somente Comercial, Suporte, Gestor ou Administrador podem alterar o time responsável.",
        });
      }

      if (statusNovo === "verificacao") await ensureOsStatusEnum();

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        const [times] = await connection.execute<RowDataPacket[]>(
          "SELECT id_time, nome_time FROM time WHERE id_time = ? LIMIT 1",
          [String(id_time_responsavel)],
        );
        if (!times[0]) {
          await connection.rollback();
          return res.status(400).json({ message: "Time responsável inválido." });
        }

        const detalhesAlteracoes: string[] = [];
        if (String(os.id_time_responsavel ?? "") !== String(times[0].id_time)) {
          detalhesAlteracoes.push(
            `Equipe alterada: ${String(os.nome_time ?? "Sem equipe")} → ${String(times[0].nome_time)}`,
          );
        }
        const tituloAnterior = String(os.os_titulo ?? "").trim();
        const tituloNovo = os_titulo.trim();
        if (tituloAnterior !== tituloNovo) {
          detalhesAlteracoes.push(`Nome alterado: ${tituloAnterior} → ${tituloNovo}`);
        }
        const descricaoAnterior = String(os.os_descricao ?? "").trim();
        if (descricaoAnterior !== os_descricao.trim()) {
          detalhesAlteracoes.push("Descrição atualizada");
        }
        const prazoAnterior = String(os.data_limite ?? "");
        if (prazoAnterior !== data_limite) {
          detalhesAlteracoes.push(`Prazo alterado: ${dataHistorico(prazoAnterior)} → ${dataHistorico(data_limite)}`);
        }
        const prioridadeAnterior = String(os.prioridade ?? "").toLowerCase();
        const prioridadeNova = prioridade.toLowerCase();
        if (prioridadeAnterior !== prioridadeNova) {
          const nomesPrioridade: Record<string, string> = {
            baixa: "Baixa",
            media: "Média",
            alta: "Alta",
            critica: "Crítica",
          };
          detalhesAlteracoes.push(
            `Prioridade alterada: ${nomesPrioridade[prioridadeAnterior] ?? prioridadeAnterior} → ${nomesPrioridade[prioridadeNova] ?? prioridadeNova}`,
          );
        }
        if (statusNovo && String(os.os_status) !== statusNovo) {
          detalhesAlteracoes.push(
            `Status alterado: ${STATUS_LABEL_HISTORICO[String(os.os_status)] ?? String(os.os_status)} → ${STATUS_LABEL_HISTORICO[statusNovo] ?? statusNovo}`,
          );
        }

        if (equipamentos !== undefined) {
          const [atuais] = await connection.execute<RowDataPacket[]>(
            `SELECT e.nome_equipamento, i.quantidade
               FROM item_equipamento_os i
               JOIN equipamentos e ON e.equipamento_id = i.equipamento_id
              WHERE i.os_id = ?`,
            [osId],
          );
          const anteriores = new Map<string, { nome: string; quantidade: number }>(
            atuais.map((item) => [
              String(item.nome_equipamento).toLocaleLowerCase(),
              { nome: String(item.nome_equipamento), quantidade: Number(item.quantidade) },
            ]),
          );
          for (const [chave, item] of itens) {
            const anterior = anteriores.get(chave);
            if (!anterior) detalhesAlteracoes.push(`Equipamento adicionado: ${item.nome} (quantidade: ${item.quantidade})`);
            else if (anterior.quantidade !== item.quantidade) {
              detalhesAlteracoes.push(`Quantidade de ${item.nome} alterada de ${anterior.quantidade} para ${item.quantidade}`);
            }
          }
          for (const [chave, anterior] of anteriores) {
            if (!itens.has(chave)) detalhesAlteracoes.push(`Equipamento removido: ${anterior.nome}`);
          }
        }

        const statusSql = statusNovo ? ", os_status = ?" : "";
        await connection.execute(
          `UPDATE os
              SET os_titulo = ?, os_descricao = ?, prioridade = ?, data_limite = ?, id_time_responsavel = ?${statusSql}
            WHERE os_id = ?`,
          [
            os_titulo.trim(),
            os_descricao.trim(),
            prioridade.toLowerCase(),
            data_limite,
            String(id_time_responsavel),
            ...(statusNovo ? [statusNovo] : []),
            osId,
          ],
        );

        if (equipamentos !== undefined) {
          await connection.execute("DELETE FROM item_equipamento_os WHERE os_id = ?", [osId]);
          for (const item of itens.values()) {
            await connection.execute(
              "INSERT IGNORE INTO equipamentos (nome_equipamento) VALUES (?)",
              [item.nome],
            );
            const [equipamentosRows] = await connection.execute<RowDataPacket[]>(
              "SELECT equipamento_id FROM equipamentos WHERE LOWER(nome_equipamento) = LOWER(?) LIMIT 1",
              [item.nome],
            );
            const equipamentoId = equipamentosRows[0]?.equipamento_id;
            if (!equipamentoId) throw new Error("Não foi possível registrar um equipamento.");
            await connection.execute(
              "INSERT INTO item_equipamento_os (os_id, equipamento_id, quantidade) VALUES (?, ?, ?)",
              [osId, equipamentoId, item.quantidade],
            );
          }
        }
        if (detalhesAlteracoes.length) {
          await atualizarDetalhesHistoricoOS(connection, osId, detalhesAlteracoes.join("; "));
        }

        if (statusNovo && shouldCreateStatusNotification(os.os_status as string | null, statusNovo)) {
          try {
            const statusEvento = statusNovo === "concluida" || statusNovo === "bloqueado";
            const usuariosMonitoramento =
              statusNovo === "verificacao"
                ? (await connection.execute<RowDataPacket[]>(
                    "SELECT id_usuario FROM usuarios WHERE cargo = ? AND ativo = TRUE",
                    [CARGOS.MONITORAMENTO],
                  ))[0].map((row) => Number(row.id_usuario))
                : [];
            let mensagem = buildStatusNotificationMessage(os.os_status as string, statusNovo);
            if (statusEvento) {
              const [eventRows] = await connection.execute<RowDataPacket[]>(
                "SELECT DATE_FORMAT(CURRENT_TIMESTAMP, '%d/%m/%Y %H:%i:%s') AS data_evento",
              );
              mensagem = buildOSStatusEventMessage(
                os.os_id as number,
                os_titulo.trim(),
                statusNovo,
                String(times[0].nome_time ?? "time responsável"),
                user.name,
                String(eventRows[0]?.data_evento ?? "data não informada"),
              );
            } else if (statusNovo === "verificacao") {
              mensagem = buildOSAguardandoVerificacaoMessage(
                os.os_id as number,
                os_titulo.trim(),
                String(times[0].nome_time ?? "time responsável"),
                user.name,
              );
            }
            await createOSChangeNotifications(connection, {
              titulo:
                statusNovo === "verificacao"
                  ? "OS aguardando verificação"
                  : statusNovo === "review"
                    ? "OS aguardando revisão"
                    : statusNovo === "teste" && os.os_status === "bloqueado"
                      ? "OS liberada para Teste"
                      : statusNovo === "concluida" || statusNovo === "bloqueado"
                        ? buildOSStatusNotificationTitle(statusNovo)
                        : "Atualização de status",
              mensagem,
              timeId: Number(times[0].id_time),
              osId: os.os_id as number,
              usuarioOrigemId: user.id,
              usuarioNome: user.name,
              osTitulo: os_titulo.trim(),
              changes: ["status"],
              usuariosDestinoExtras: usuariosMonitoramento,
              incluirUsuarioOrigemComoDestino: statusNovo === "concluida",
              incluirResponsavelDoTimeComoDestino: statusNovo === "review",
            });
          } catch (notificationError) {
            console.error("Erro ao notificar alteração de status da O.S.:", notificationError);
          }
        }

        await connection.commit();
        return res.json({ message: "Ordem de serviço atualizada com sucesso." });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error("Erro ao editar O.S.:", error);
      return res.status(500).json({ message: "Não foi possível atualizar a ordem de serviço." });
    }
  });

  // ---------------------------------------------------
  // Anexos da O.S. (incluir/excluir na edição)
  // ---------------------------------------------------
  router.post("/:osId/anexos", requireRole(...PERFIS_COM_SUPER), requireAccessibleOS, async (req, res) => {
    const arquivos = validarAnexos(req.body?.anexos);
    if (typeof arquivos === "string") return res.status(400).json({ message: arquivos });
    if (!arquivos.length) return res.status(400).json({ message: "Selecione ao menos um PDF." });

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await inserirAnexos(connection, "os", String(req.params.osId), arquivos, (res.locals.user as User).id);
      await connection.commit();
      return res.status(201).json({ message: "Anexos adicionados com sucesso." });
    } catch (error) {
      await connection.rollback();
      console.error("Erro ao anexar arquivos na O.S.:", error);
      return res.status(500).json({ message: "Não foi possível adicionar os anexos." });
    } finally {
      connection.release();
    }
  });

  router.delete(
    "/:osId/anexos/:anexoId",
    requireRole(...PERFIS_COM_SUPER),
    requireAccessibleOS,
    async (req, res) => {
      try {
        const excluido = await excluirAnexo("os", String(req.params.osId), String(req.params.anexoId));
        if (!excluido) return res.status(404).json({ message: "Anexo não encontrado." });
        return res.json({ message: "Anexo excluído com sucesso." });
      } catch (error) {
        console.error("Erro ao excluir anexo da O.S.:", error);
        return res.status(500).json({ message: "Não foi possível excluir o anexo." });
      }
    },
  );

  router.put("/:osId/status", requireRole(...PERFIS_COM_SUPER), async (req, res) => {
    const user = res.locals.user as User;
    const administrador = user.role === CARGOS.SUPER_USUARIO;
    const osId = String(req.params.osId);
    const statusInput = req.body?.os_status ?? req.body?.status;
    const statusNovo = typeof statusInput === "string" ? statusInput.trim().toLowerCase() : statusInput;

    if (!/^\d+$/.test(osId)) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }

    if (typeof statusNovo !== "string" || !STATUS_OS.includes(statusNovo as StatusOS)) {
      return res.status(400).json({ message: "Status inválido." });
    }
    try {
      if (statusNovo === "verificacao") await ensureOsStatusEnum();

      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT o.os_id, o.os_titulo, o.os_status, o.id_time_responsavel,
          o.projeto_id, o.manutencao_id, t.nome_time,
          t.responsavel_id AS time_responsavel_id
           FROM os o
           LEFT JOIN time t ON t.id_time = o.id_time_responsavel
          WHERE o.os_id = ?
          LIMIT 1`,
        [osId],
      );

      const os = rows[0];
      if (!os) {
        return res.status(404).json({ message: "Ordem de serviço não encontrada." });
      }

      if (!podeAcessarOSNoFluxo(user, {
        id_time_responsavel: os.id_time_responsavel as number | null,
        projeto_id: os.projeto_id as number | null,
        manutencao_id: os.manutencao_id as number | null,
        os_status: os.os_status as string,
        time_responsavel_id: os.time_responsavel_id as number | null,
      })) {
        return res.status(404).json({ message: "Ordem de serviço não encontrada." });
      }

      const responsavelDoTime = isResponsavelDoTime(user, {
        time_responsavel_id: os.time_responsavel_id as number | null,
      });
      const statusAtual = os.os_status as StatusOS;
      if (
        !administrador &&
        statusNovo === "review" &&
        os.time_responsavel_id == null
      ) {
        return res.status(409).json({
          message: "Cadastre o responsável do time antes de enviar esta OS para revisão.",
        });
      }
      // Aprovada na verificação, a O.S. só sai de Review quando o líder registra o resumo.
      // Enviar de Review para Verificação não depende de consultar o histórico anterior.
      // Isso evita que uma falha/tabela de verificação desatualizada bloqueie a decisão atual do líder.
      const aprovadaNaVerificacao =
        !administrador && statusAtual === "review" && statusNovo !== "verificacao"
          ? Boolean(await buscarAprovacaoPendente(osId))
          : false;
      const suporteGerenciandoManutencao = user.role === CARGOS.SUPORTE && os.manutencao_id !== null;
      const fluxoStatusOSSuporte =
        suporteGerenciandoManutencao &&
        statusAtual !== "concluida" &&
        statusAtual !== "verificacao" &&
        statusNovo !== "concluida" &&
        statusNovo !== "verificacao" &&
        !aprovadaNaVerificacao;
      const erroTransicao = administrador || fluxoStatusOSSuporte
        ? null
        : validarTransicaoOS(
            statusAtual,
            statusNovo as StatusOS,
            responsavelDoTime,
            isTimeMonitoramento(os.departamento as string | null),
            false,
            aprovadaNaVerificacao,
          );
      if (erroTransicao) {
        return res.status(erroTransicao.status).json({ message: erroTransicao.message });
      }

      if (!shouldCreateStatusNotification(os.os_status as string | null, statusNovo)) {
        return res.json({
          message: "O status já está atualizado.",
          os: mapOS({ ...os, os_status: statusNovo }),
        });
      }

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        const [updateResult] = await connection.execute<ResultSetHeader>(
          "UPDATE os SET os_status = ? WHERE os_id = ? AND os_status = ?",
          [statusNovo, osId, os.os_status],
        );
        if (!updateResult.affectedRows) {
          const [currentRows] = await connection.execute<RowDataPacket[]>(
            "SELECT os_status FROM os WHERE os_id = ? LIMIT 1",
            [osId],
          );
          await connection.rollback();
          return res.json({
            message: "O status já foi atualizado.",
            os: mapOS({ ...os, os_status: currentRows[0]?.os_status ?? os.os_status }),
          });
        }

        await atualizarDetalhesHistoricoOS(
          connection,
          osId,
          `Status alterado: ${STATUS_LABEL_HISTORICO[statusAtual] ?? statusAtual} → ${STATUS_LABEL_HISTORICO[statusNovo] ?? statusNovo}`,
        );

        const statusEvento = statusNovo === "concluida" || statusNovo === "bloqueado";
        let mensagem = buildStatusNotificationMessage(os.os_status as string | null, statusNovo);
        if (statusEvento) {
          const [eventRows] = await connection.execute<RowDataPacket[]>(
            "SELECT DATE_FORMAT(CURRENT_TIMESTAMP, '%d/%m/%Y %H:%i:%s') AS data_evento",
          );
          mensagem = buildOSStatusEventMessage(
            os.os_id as number,
            os.os_titulo as string,
            statusNovo,
            (os.nome_time as string | undefined) ?? "time responsável",
            user.name,
            (eventRows[0]?.data_evento as string | undefined) ?? "data não informada",
          );
        }

        // Ao entrar em verificação, a equipe de monitoramento também é avisada.
        let usuariosMonitoramento: number[] = [];
        if (statusNovo === "verificacao") {
          mensagem = buildOSAguardandoVerificacaoMessage(
            os.os_id as number,
            os.os_titulo as string,
            (os.nome_time as string | undefined) ?? "time responsável",
            user.name,
          );
          const [monitoramento] = await connection.execute<RowDataPacket[]>(
            "SELECT id_usuario FROM usuarios WHERE cargo = ? AND ativo = TRUE",
            [CARGOS.MONITORAMENTO],
          );
          usuariosMonitoramento = monitoramento.map((row) => Number(row.id_usuario));
        }

        try {
          await createOSChangeNotifications(connection, {
            usuariosDestinoExtras: usuariosMonitoramento,
            titulo:
              statusNovo === "verificacao"
                ? "OS aguardando verificação"
                : statusNovo === "review"
                  ? "OS aguardando revisão"
                  : statusNovo === "teste" && statusAtual === "bloqueado"
                    ? "OS liberada para Teste"
                    : statusEvento
                      ? buildOSStatusNotificationTitle(statusNovo as "concluida" | "bloqueado")
                      : "Atualização de status",
            mensagem,
            timeId: Number(os.id_time_responsavel),
            osId: os.os_id,
            usuarioOrigemId: user.id,
            usuarioNome: user.name,
            osTitulo: os.os_titulo as string,
            changes: ["status"],
            incluirUsuarioOrigemComoDestino: statusNovo === "concluida",
            incluirResponsavelDoTimeComoDestino: statusNovo === "review",
          });
        } catch (notificationError) {
          // A falha ao avisar os usuários não deve desfazer uma transição de status válida.
          console.error("Erro ao notificar alteração de status da O.S.:", notificationError);
        }

        await connection.commit();
        return res.json({
          message: "Status atualizado com sucesso.",
          os: mapOS({ ...os, os_status: statusNovo }),
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error("Erro ao atualizar status da O.S.:", error);
      const detalhe = error instanceof Error ? error.message : String(error);
      return res.status(500).json({
        message:
          process.env.NODE_ENV === "production"
            ? "Não foi possível atualizar o status da ordem de serviço."
            : `Falha ao atualizar status da OS: ${detalhe}`,
      });
    }
  });

  // ---------------------------------------------------
  // Verificação pelo monitoramento
  // aprovada: devolve a O.S. ao time responsável em Review (aprovada); o líder registra o
  //           resumo das atividades e é isso que conclui a O.S. (ver os_resumo.ts)
  // reprovada: bloqueia e devolve ao time responsável.
  // A O.S. nunca muda de time: o time responsável continua sendo o que a executou.
  // ---------------------------------------------------
  router.post("/:osId/verificacao", requireRole(CARGOS.MONITORAMENTO, CARGOS.SUPER_USUARIO), async (req, res) => {
    const user = res.locals.user as User;
    const osId = String(req.params.osId);
    const { resultado, justificativa } = (req.body ?? {}) as {
      resultado?: unknown;
      justificativa?: unknown;
    };

    if (!/^\d+$/.test(osId)) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }
    if (resultado !== "aprovada" && resultado !== "reprovada") {
      return res.status(400).json({ message: "Informe se a verificação foi aprovada ou reprovada." });
    }

    const motivo = typeof justificativa === "string" ? justificativa.trim() : "";
    if (resultado === "reprovada" && !motivo) {
      return res.status(400).json({ message: "O motivo do bloqueio é obrigatório" });
    }
    if (motivo.length > 5000) {
      return res.status(400).json({ message: "O motivo pode ter até 5000 caracteres." });
    }

    try {
      const [rows] = await pool.execute<RowDataPacket[]>(
        `SELECT o.os_id, o.os_titulo, o.os_status, o.id_time_responsavel,
                m.responsavel_id AS manutencao_responsavel_id,
                COALESCE(p.vendedor_id, p.responsavel_id) AS projeto_responsavel_id
           FROM os o
           LEFT JOIN manutencoes m ON m.manutencao_id = o.manutencao_id
           LEFT JOIN projetos p ON p.projeto_id = o.projeto_id
          WHERE o.os_id = ?
          LIMIT 1`,
        [osId],
      );

      const os = rows[0];
      if (!os) {
        return res.status(404).json({ message: "Ordem de serviço não encontrada." });
      }
      if (os.os_status !== "verificacao") {
        return res.status(409).json({ message: "Esta OS já foi verificada." });
      }

      const statusNovo = resultado === "aprovada" ? "review" : "bloqueado";

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        // A condição de status evita duas decisões simultâneas sobre a mesma O.S.
        const [updateResult] = await connection.execute<ResultSetHeader>(
          "UPDATE os SET os_status = ? WHERE os_id = ? AND os_status = 'verificacao'",
          [statusNovo, osId],
        );
        if (!updateResult.affectedRows) {
          await connection.rollback();
          return res.status(409).json({ message: "Esta OS já foi verificada." });
        }

        await atualizarDetalhesHistoricoOS(
          connection,
          osId,
          `Status alterado: ${STATUS_LABEL_HISTORICO[os.os_status as string] ?? os.os_status} → ${STATUS_LABEL_HISTORICO[statusNovo] ?? statusNovo}`,
        );

        await connection.execute(
          `INSERT INTO os_verificacoes (os_id, resultado, justificativa, usuario_id)
           VALUES (?, ?, ?, ?)`,
          [osId, resultado, resultado === "reprovada" ? motivo : null, user.id],
        );

        const [eventRows] = await connection.execute<RowDataPacket[]>(
          "SELECT DATE_FORMAT(CURRENT_TIMESTAMP, '%d/%m/%Y %H:%i:%s') AS data_evento",
        );

        await createOSChangeNotifications(connection, {
          titulo: resultado === "aprovada" ? "OS aprovada na verificação" : buildOSStatusNotificationTitle("bloqueado"),
          mensagem: buildOSVerificacaoMessage(
            os.os_id as number,
            os.os_titulo as string,
            resultado,
            user.name,
            (eventRows[0]?.data_evento as string | undefined) ?? "data não informada",
            motivo,
          ),
          timeId: os.id_time_responsavel as number | null,
          osId: os.os_id as number,
          usuarioOrigemId: user.id,
          usuarioNome: user.name,
          osTitulo: os.os_titulo as string,
          changes: ["status"],
          incluirResponsavelDoTimeComoDestino: true,
          // Responsáveis pelo projeto/manutenção só são avisados do bloqueio; da conclusão, eles
          // são avisados quando o líder registra o resumo.
          usuariosDestinoExtras:
            resultado === "reprovada"
              ? [os.manutencao_responsavel_id as number | null, os.projeto_responsavel_id as number | null]
              : [],
        });

        await connection.commit();
        return res.json({
          message:
            resultado === "aprovada"
              ? "Verificação aprovada. A OS voltou para a equipe responsável, que deve registrar o resumo para concluí-la."
              : "Verificação reprovada. A OS voltou para a equipe responsável.",
          os: { id: String(os.os_id), status: statusNovo },
        });
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    } catch (error) {
      console.error("Erro ao registrar verificação da O.S.:", error);
      return res.status(500).json({ message: "Não foi possível registrar a verificação da ordem de serviço." });
    }
  });

  return router;
}
