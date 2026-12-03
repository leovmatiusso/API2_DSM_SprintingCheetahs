import { CARGOS } from "./cargos.js";
import { Router } from "express";
import type { RequestHandler } from "express";
import type { RowDataPacket } from "mysql2";

import { pool } from "./db.js";
import type { Role } from "./users.js";

type RequireRole = (...roles: Role[]) => RequestHandler;

function dataValida(data: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const parsed = new Date(`${data}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === data;
}

export function createHistoricoRouter(requireRole: RequireRole): Router {
  const router = Router();
  const perfis = [CARGOS.SUPER_USUARIO, CARGOS.GESTOR] as const;

  router.get("/registros", requireRole(...perfis), async (req, res) => {
    const data = typeof req.query.data === "string" ? req.query.data : undefined;
    if (data && !dataValida(data)) {
      return res.status(400).json({ message: "Data do filtro inválida." });
    }

    try {
      const [registros] = await pool.execute<RowDataPacket[]>(
        `SELECT historico_id, tabela, registro_id, tipo_acao, dados, usuario_id, usuario_email,
                DATE_FORMAT(data_historico, '%Y-%m-%d %H:%i:%s') AS data_historico
           FROM historico_registros
          WHERE (? IS NULL OR DATE(data_historico) = ?)
          ORDER BY historico_id DESC
          LIMIT 500`,
        [data ?? null, data ?? null],
      );
      return res.json({ registros });
    } catch (error) {
      console.error("Erro ao listar registros de auditoria:", error);
      return res.status(500).json({ message: "Não foi possível carregar o histórico geral." });
    }
  });

  router.get("/", requireRole(...perfis), async (req, res) => {
    const data = typeof req.query.data === "string" ? req.query.data : undefined;

    if (data && !dataValida(data)) {
      return res.status(400).json({ message: "Data do filtro inválida." });
    }

    try {
      const [historico] = await pool.execute<RowDataPacket[]>(
        `SELECT h.historico_id,
                h.os_id,
                h.os_titulo,
                h.tipo_acao,
                h.os_status,
                h.id_time_responsavel,
                t.nome_time,
                h.usuario_id,
                h.usuario_email,
                DATE_FORMAT(h.data_historico, '%Y-%m-%d %H:%i:%s') AS data_historico,
                DATE_FORMAT(h.data_limite, '%Y-%m-%d') AS data_limite
           FROM historico_os h
           LEFT JOIN time t ON t.id_time = h.id_time_responsavel
          WHERE (? IS NULL OR h.data_limite = ?)
          ORDER BY h.historico_id DESC`,
        [data ?? null, data ?? null],
      );

      return res.json({ historico });
    } catch (error) {
      console.error("Erro ao listar histórico:", error);
      return res.status(500).json({ message: "Não foi possível carregar o histórico." });
    }
  });

  router.get("/:id", requireRole(...perfis), async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Identificador da ordem de serviço inválido." });
    }

    try {
      const [historico] = await pool.execute<RowDataPacket[]>(
        `SELECT h.historico_id,
                h.os_id,
                h.os_titulo,
                h.tipo_acao,
                h.os_status,
                h.id_time_responsavel,
                t.nome_time,
                h.usuario_id,
                h.usuario_email,
                DATE_FORMAT(h.data_historico, '%Y-%m-%d %H:%i:%s') AS data_historico,
                DATE_FORMAT(h.data_limite, '%Y-%m-%d') AS data_limite
           FROM historico_os h
           LEFT JOIN time t ON t.id_time = h.id_time_responsavel
          WHERE h.os_id = ?
          ORDER BY h.historico_id DESC`,
        [id],
      );

      return res.json({ historico });
    } catch (error) {
      console.error("Erro ao carregar histórico da OS:", error);
      return res.status(500).json({ message: "Não foi possível carregar o histórico da OS." });
    }
  });

  return router;
}
