import 'dotenv/config';
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import crypto from "node:crypto";
import { promisify } from "node:util";
import dotenv from "dotenv";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { CARGOS, DEPARTAMENTOS } from "./cargos.js";
import { pool, runWithAuditActor } from "./db.js";
import type { Role, User } from "./users.js";
import type { Time } from "./times.js";
import { createProjetosRouter, ensureProjectStatusSchema } from "./projetos.js";
import { createManutencoesRouter, ensureMaintenanceStatusSchema } from "./manutencoes.js";
import { createOrdensRouter, ensureOsReportSchema, ensureOsVerificationSchema } from "./ordens.js";
import { createOsExclusaoRouter } from "./os_exclusao.js";
import { createOsResumoRouter, ensureOsResumoSchema } from "./os_resumo.js";
import { ensureAnexoRelatorioSchema } from "./anexos_comum.js";
import { createHistoricoRouter } from "./historico.js";
import { createDataFiltroRouter } from "./data_filtro.js";

import {
  buildOSStatusEventMessage,
  buildOSStatusNotificationTitle,
  createNotificationsForTime,
  createNotificacoesRouter,
  ensureNotificationSchema,
} from "./notificacoes.js";
import { podeVerOS } from "./os_comum.js";
import { isTimeMonitoramento } from "./os_fluxo.js";
import osConcluidasRouter from "./os_concluida.js";
import { createDashboardRouter } from "./dashboard.js";

// =====================================================
// CONFIGURAÇÃO
// =====================================================

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT ?? 3001);

const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      const origemLocal = origin ? /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) : false;
      if (!origin || allowedOrigins.includes(origin) || origemLocal) {
        callback(null, true);
        return;
      }
      callback(new Error("Origem não permitida pelo CORS."));
    },
  }),
);
app.use(express.json({ limit: "25mb" }));

// Respostas da API dependem do usuário e do estado atual do banco: o navegador
// não deve guardá-las (uma resposta antiga em cache impedia abrir a O.S.).
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Sessões são deliberadamente temporárias: dados de negócio permanecem no MySQL.
const sessions = new Map<string, string>();
app.use(express.json({ limit: "25mb" }));
const validRoles: Role[] = [
  CARGOS.SUPER_USUARIO,
  CARGOS.GESTOR,
  CARGOS.COMERCIAL,
  CARGOS.SUPORTE,
  CARGOS.PRODUCAO,
  CARGOS.SOFTWARE,
  CARGOS.IMPLANTACAO,
  CARGOS.MONITORAMENTO,
];

// =====================================================
// TIPOS DE BANCO
// =====================================================

type UserRow = RowDataPacket & {
  id_usuario: number;
  nome: string;
  email: string;
  cargo: Role;
  senha_hash: string;
  ativo: number | boolean;
  time_id: number | null;
};

type TimeRow = RowDataPacket & {
  id_time: number;
  nome_time: string;
  email_time: string | null;
  departamento: (typeof DEPARTAMENTOS)[number];
  responsavel_id: number | null;
};

type OSRow = RowDataPacket & {
  os_id: number;
  os_titulo: string;
  os_descricao: string | null;
  os_status: string;
  prioridade: string;
  data_limite: string | null;
  id_criador: number;
  id_time_responsavel: number | null;
  data_criacao: string;
};

// =====================================================
// SENHAS
// =====================================================

const scrypt = promisify(crypto.scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  // Compatibilidade temporária com bases antigas que ainda possam ter senha em texto.
  if (!stored.startsWith("scrypt:")) {
    const current = Buffer.from(password);
    const legacy = Buffer.from(stored);
    return current.length === legacy.length && crypto.timingSafeEqual(current, legacy);
  }

  const [, salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;

  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(expectedHex, "hex");

  return expected.length === derivedKey.length && crypto.timingSafeEqual(expected, derivedKey);
}

// =====================================================
// SERIALIZAÇÃO
// =====================================================

function publicUser(row: UserRow): User {
  return {
    id: String(row.id_usuario),
    name: row.nome,
    email: row.email,
    role: row.cargo,
    active: Boolean(row.ativo),
    time_id: row.time_id === null ? null : String(row.time_id),
  };
}

async function getUserById(id: string): Promise<UserRow | undefined> {
  const [rows] = await pool.execute<UserRow[]>(
    `SELECT id_usuario, nome, email, cargo, senha_hash, ativo, time_id
       FROM usuarios
      WHERE id_usuario = ?
      LIMIT 1`,
    [id],
  );

  return rows[0];
}

async function getUserByEmail(email: string): Promise<UserRow | undefined> {
  const [rows] = await pool.execute<UserRow[]>(
    `SELECT id_usuario, nome, email, cargo, senha_hash, ativo, time_id
       FROM usuarios
      WHERE LOWER(email) = LOWER(?)
      LIMIT 1`,
    [email.trim()],
  );

  return rows[0];
}

async function getTimeById(id: string): Promise<TimeRow | undefined> {
  const [rows] = await pool.execute<TimeRow[]>(
    `SELECT id_time, nome_time, email_time, departamento, responsavel_id
       FROM time
      WHERE id_time = ?
      LIMIT 1`,
    [id],
  );

  return rows[0];
}

async function buildPublicTime(row: TimeRow): Promise<Time> {
  const [users] = await pool.execute<UserRow[]>(
    `SELECT id_usuario, nome, email, cargo, senha_hash, ativo, time_id
       FROM usuarios
      WHERE time_id = ?
      ORDER BY nome`,
    [row.id_time],
  );

  let responsavel: User | null = null;
  if (row.responsavel_id !== null) {
    const responsible = await getUserById(String(row.responsavel_id));
    if (responsible) responsavel = publicUser(responsible);
  }

  return {
    id: String(row.id_time),
    nome_time: row.nome_time,
    departamento: row.departamento,
    responsavel_id: row.responsavel_id === null ? null : String(row.responsavel_id),
    responsavel,
    pessoasVinculadas: users.map(publicUser),
  };
}

// =====================================================
// AUTENTICAÇÃO E AUTORIZAÇÃO
// =====================================================

async function getAuthenticatedUser(req: Request): Promise<User | undefined> {
  const header = req.headers.authorization ?? "";
  if (!header.startsWith("Bearer ")) return undefined;

  const token = header.slice(7);
  const userId = sessions.get(token);
  if (!userId) return undefined;

  const row = await getUserById(userId);
  if (!row || !Boolean(row.ativo)) {
    sessions.delete(token);
    return undefined;
  }

  return publicUser(row);
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Sessão inválida ou expirada." });
    }

    res.locals.user = user;
    runWithAuditActor(user, next);
  } catch (error) {
    console.error(error);
    return res.status(503).json({ message: "Não foi possível consultar o banco de dados." });
  }
}

function requireRole(...roles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Sessão inválida ou expirada." });
      }

      if (user.role !== CARGOS.SUPER_USUARIO && !roles.includes(user.role)) {
        return res.status(403).json({ message: "Você não possui permissão para esta operação." });
      }

      res.locals.user = user;
      runWithAuditActor(user, next);
    } catch (error) {
      console.error(error);
      return res.status(503).json({ message: "Não foi possível consultar o banco de dados." });
    }
  };
}

function requireNotRole(...roles: Role[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await getAuthenticatedUser(req);
      if (!user) {
        return res.status(401).json({ message: "Sessão inválida ou expirada." });
      }

      if (roles.includes(user.role)) {
        return res.status(403).json({ message: "Você não possui permissão para esta operação." });
      }

      res.locals.user = user;
      runWithAuditActor(user, next);
    } catch (error) {
      console.error(error);
      return res.status(503).json({ message: "Não foi possível consultar o banco de dados." });
    }
  };
}

// =====================================================
// HEALTH
// =====================================================

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ api: true, database: true, message: "Backend e banco de dados funcionando." });
  } catch (error) {
    console.error(error);
    res.status(503).json({ api: true, database: false, message: "Backend funcionando, mas o banco não está disponível." });
  }
});

// =====================================================
// LOGIN
// =====================================================

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    return res.status(400).json({ message: "E-mail e senha são obrigatórios." });
  }

  try {
    const user = await getUserByEmail(email);

    if (!user || !(await verifyPassword(password, user.senha_hash))) {
      return res.status(401).json({ message: "E-mail ou senha inválidos." });
    }

    if (!Boolean(user.ativo)) {
      return res.status(403).json({ message: "Este usuário está desativado. Entre em contato com o administrador." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, String(user.id_usuario));

    return res.json({ token, user: publicUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(503).json({ message: "Não foi possível conectar ao banco de dados." });
  }
});

// =====================================================
// LOGOUT / CONTA
// =====================================================

app.post("/api/logout", requireAuth, (req, res) => {
  const token = (req.headers.authorization ?? "").slice(7);
  sessions.delete(token);
  res.json({ message: "Sessão encerrada." });
});

app.get("/api/account", requireAuth, (req, res) => {
  res.json({ user: res.locals.user as User });
});

app.put("/api/change-password", requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Senha atual e nova senha são obrigatórias." });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ message: "A nova senha deve possuir pelo menos 6 caracteres." });
  }

  try {
    const user = await getUserById((res.locals.user as User).id);
    if (!user || !(await verifyPassword(currentPassword, user.senha_hash))) {
      return res.status(401).json({ message: "A senha atual está incorreta." });
    }

    const newHash = await hashPassword(newPassword);
    await pool.execute("UPDATE usuarios SET senha_hash = ? WHERE id_usuario = ?", [newHash, user.id_usuario]);

    res.json({ message: "Senha atualizada com sucesso." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível alterar a senha." });
  }
});

// =====================================================
// USUÁRIOS
// =====================================================

app.get("/api/users", requireRole(CARGOS.SUPER_USUARIO, CARGOS.GESTOR), async (_req, res) => {
  try {
    const [rows] = await pool.execute<UserRow[]>(
      `SELECT id_usuario, nome, email, cargo, senha_hash, ativo, time_id
         FROM usuarios
        ORDER BY nome`,
    );

    res.json({ users: rows.map(publicUser) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível consultar os usuários." });
  }
});

app.post("/api/users", requireRole(CARGOS.SUPER_USUARIO, CARGOS.GESTOR), async (req, res) => {
  const { name, email, password, role, time_id } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: Role;
    time_id?: string | null;
  };

  if (!name?.trim() || !email?.trim() || !password || !role) {
    return res.status(400).json({ message: "Nome, e-mail, senha e perfil são obrigatórios." });
  }
  if (!validRoles.includes(role)) return res.status(400).json({ message: "Perfil inválido." });
  if (password.length < 6) return res.status(400).json({ message: "A senha deve possuir pelo menos 6 caracteres." });

  // Comercial e suporte não pertencem a times
  const timeIdFinal = PERFIS_SEM_TIME.includes(role) ? null : time_id || null;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [existing] = await connection.execute<RowDataPacket[]>(
      "SELECT id_usuario FROM usuarios WHERE LOWER(email) = LOWER(?) LIMIT 1",
      [email.trim()],
    );
    if (existing.length) {
      await connection.rollback();
      return res.status(409).json({ message: "Este e-mail já está cadastrado." });
    }

    if (timeIdFinal) {
      const [timeRows] = await connection.execute<RowDataPacket[]>(
        "SELECT id_time FROM time WHERE id_time = ? LIMIT 1",
        [timeIdFinal],
      );
      if (!timeRows.length) {
        await connection.rollback();
        return res.status(400).json({ message: "Time inválido." });
      }
    }

    const passwordHash = await hashPassword(password);
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO usuarios (nome, email, cargo, senha_hash, ativo, time_id)
       VALUES (?, ?, ?, ?, TRUE, ?)`,
      [name.trim(), email.trim().toLowerCase(), role, passwordHash, timeIdFinal],
    );

    await connection.commit();

    const created = await getUserById(String(result.insertId));
    if (!created) return res.status(500).json({ message: "Usuário criado, mas não foi possível recuperá-lo." });

    res.status(201).json({ user: publicUser(created) });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ message: "Não foi possível cadastrar o usuário." });
  } finally {
    connection.release();
  }
});

app.put("/api/users/:id", requireRole(CARGOS.SUPER_USUARIO), async (req, res) => {
  const id = String(req.params.id);
  const { name, email, password, role, active, time_id } = req.body as Partial<{
    name: string;
    email: string;
    password: string;
    role: Role;
    active: boolean;
    time_id: string | null;
  }>;

  if (role !== undefined && !validRoles.includes(role)) {
    return res.status(400).json({ message: "Perfil inválido." });
  }
  if (password !== undefined && password.length < 6) {
    return res.status(400).json({ message: "A senha deve possuir pelo menos 6 caracteres." });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute<UserRow[]>(
      `SELECT id_usuario, nome, email, cargo, senha_hash, ativo, time_id
         FROM usuarios WHERE id_usuario = ? FOR UPDATE`,
      [id],
    );
    const current = rows[0];
    if (!current) {
      await connection.rollback();
      return res.status(404).json({ message: "Usuário não encontrado." });
    }

    if (email !== undefined) {
      const [duplicate] = await connection.execute<RowDataPacket[]>(
        `SELECT id_usuario FROM usuarios
          WHERE LOWER(email) = LOWER(?) AND id_usuario <> ? LIMIT 1`,
        [email.trim(), id],
      );
      if (duplicate.length) {
        await connection.rollback();
        return res.status(409).json({ message: "Este e-mail já está cadastrado." });
      }
    }

    if (time_id !== undefined && time_id !== null) {
      const [timeRows] = await connection.execute<RowDataPacket[]>(
        "SELECT id_time FROM time WHERE id_time = ? LIMIT 1",
        [time_id],
      );
      if (!timeRows.length) {
        await connection.rollback();
        return res.status(400).json({ message: "Time inválido." });
      }
    }

    const novoCargo = role === undefined ? (current.cargo as Role) : role;
    const newTimeId = PERFIS_SEM_TIME.includes(novoCargo)
      ? null
      : time_id === undefined
        ? current.time_id
        : time_id;
    const newHash = password === undefined ? current.senha_hash : await hashPassword(password);

    await connection.execute(
      `UPDATE usuarios
          SET nome = ?, email = ?, cargo = ?, senha_hash = ?, ativo = ?, time_id = ?
        WHERE id_usuario = ?`,
      [
        name === undefined ? current.nome : name.trim(),
        email === undefined ? current.email : email.trim().toLowerCase(),
        role === undefined ? current.cargo : role,
        newHash,
        active === undefined ? Boolean(current.ativo) : active,
        newTimeId,
        id,
      ],
    );

    if (String(current.time_id ?? "") !== String(newTimeId ?? "")) {
      if (current.time_id !== null) {
        await connection.execute(
          "UPDATE time SET responsavel_id = NULL WHERE id_time = ? AND responsavel_id = ?",
          [current.time_id, id],
        );
      }
    }

    if (active === false) {
      for (const [token, userId] of sessions) {
        if (userId === id) sessions.delete(token);
      }
    }

    await connection.commit();

    const updated = await getUserById(id);
    if (!updated) return res.status(500).json({ message: "Não foi possível recuperar o usuário atualizado." });

    res.json({ user: publicUser(updated) });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ message: "Não foi possível editar o usuário." });
  } finally {
    connection.release();
  }
});

app.delete("/api/users/:id", requireRole(CARGOS.SUPER_USUARIO), async (req, res) => {
  const currentUser = res.locals.user as User;
  const userId = String(req.params.id);
  if (currentUser.id === userId) {
    return res.status(400).json({ message: "O próprio usuário logado não pode ser excluído." });
  }

  try {
    const [result] = await pool.execute<ResultSetHeader>(
      "DELETE FROM usuarios WHERE id_usuario = ?",
      [userId],
    );

    if (!result.affectedRows) return res.status(404).json({ message: "Usuário não encontrado." });
    res.json({ message: "Usuário excluído com sucesso." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível excluir o usuário." });
  }
});

// =====================================================
// TIMES
// =====================================================

app.get("/api/times", requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.execute<TimeRow[]>(
      `SELECT id_time, nome_time, email_time, departamento, responsavel_id
         FROM time
        ORDER BY nome_time`,
    );

    const result = await Promise.all(
      rows.map(buildPublicTime),
    );

    return res.json({
      times: result,
    });
  } catch (error) {
    console.error(
      "ERRO AO CONSULTAR TIMES:",
      error,
    );

    return res.status(500).json({
      message:
        error instanceof Error
          ? error.message
          : "Não foi possível consultar os times.",
    });
  }
});

// Comercial e suporte não pertencem a times: enxergam projetos/manutenções
// diretamente. Só produção, software, implantação e monitoramento são alocados em times.
const PERFIS_SEM_TIME: Role[] = [CARGOS.COMERCIAL, CARGOS.SUPORTE];

async function validateTimePayload(
  nome_time: string | undefined,
  departamento: string | undefined,
  responsavel_id: string | null | undefined,
  usuarios_ids: string[] | undefined,
  ignoreId?: string,
) {
  if (!nome_time?.trim() || !departamento?.trim()) {
    return "Nome do time e equipe relacionada são obrigatórios.";
  }
  if (!DEPARTAMENTOS.some((value) => value === departamento.trim())) {
    return "Departamento inválido.";
  }

  const ids = [...new Set(Array.isArray(usuarios_ids) ? usuarios_ids.map(String) : [])];
  if (responsavel_id && !ids.includes(String(responsavel_id))) ids.push(String(responsavel_id));

  if (responsavel_id) {
    const responsible = await getUserById(String(responsavel_id));
    if (!responsible) return "Pessoa responsável inválida.";
  }

  if (ids.length) {
    const placeholders = ids.map(() => "?").join(",");
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT id_usuario, cargo FROM usuarios WHERE id_usuario IN (${placeholders})`,
      ids,
    );
    if (rows.length !== ids.length) return "Uma ou mais pessoas vinculadas são inválidas.";
    if (rows.some((row) => PERFIS_SEM_TIME.includes(row.cargo as Role))) {
      return "Usuários das equipes Comercial e Suporte não podem ser alocados em times.";
    }
  }

  const [duplicates] = await pool.execute<RowDataPacket[]>(
    `SELECT id_time FROM time WHERE LOWER(nome_time) = LOWER(?) ${ignoreId ? "AND id_time <> ?" : ""} LIMIT 1`,
    ignoreId ? [nome_time.trim(), ignoreId] : [nome_time.trim()],
  );
  if (duplicates.length) return "Este time já está cadastrado.";

  return null;
}

app.post("/api/times", requireRole(CARGOS.SUPER_USUARIO, CARGOS.GESTOR), async (req, res) => {
  const { nome_time, departamento, responsavel_id, usuarios_ids } = req.body as {
    nome_time?: string;
    departamento?: string;
    responsavel_id?: string | null;
    usuarios_ids?: string[];
  };

  try {
    const error = await validateTimePayload(nome_time, departamento, responsavel_id, usuarios_ids);
    if (error) return res.status(400).json({ message: error });

    const ids = [...new Set([...(usuarios_ids ?? []).map(String), ...(responsavel_id ? [String(responsavel_id)] : [])])];
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        `INSERT INTO time (nome_time, email_time, departamento, responsavel_id)
         VALUES (?, NULL, ?, ?)`,
        [nome_time!.trim(), departamento!.trim(), responsavel_id || null],
      );

      if (ids.length) {
        const placeholders = ids.map(() => "?").join(",");
        await connection.execute(
          `UPDATE usuarios SET time_id = ? WHERE id_usuario IN (${placeholders})`,
          [result.insertId, ...ids],
        );
      }

      await connection.commit();
      const created = await getTimeById(String(result.insertId));
      if (!created) return res.status(500).json({ message: "Time criado, mas não foi possível recuperá-lo." });
      res.status(201).json({ time: await buildPublicTime(created) });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível cadastrar o time." });
  }
});

app.put("/api/times/:id", requireRole(CARGOS.SUPER_USUARIO, CARGOS.GESTOR), async (req, res) => {
  const timeId = String(req.params.id);
  const { nome_time, departamento, responsavel_id, usuarios_ids } = req.body as {
    nome_time?: string;
    departamento?: string;
    responsavel_id?: string | null;
    usuarios_ids?: string[];
  };

  try {
    const current = await getTimeById(timeId);
    if (!current) return res.status(404).json({ message: "Time não encontrado." });

    const error = await validateTimePayload(nome_time, departamento, responsavel_id, usuarios_ids, timeId);
    if (error) return res.status(400).json({ message: error });

    const ids = [...new Set([...(usuarios_ids ?? []).map(String), ...(responsavel_id ? [String(responsavel_id)] : [])])];
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      await connection.execute(
        `UPDATE time SET nome_time = ?, departamento = ?, responsavel_id = ? WHERE id_time = ?`,
        [nome_time!.trim(), departamento!.trim(), responsavel_id || null, timeId],
      );

      await connection.execute("UPDATE usuarios SET time_id = NULL WHERE time_id = ?", [timeId]);

      if (ids.length) {
        const placeholders = ids.map(() => "?").join(",");
        await connection.execute(
          `UPDATE usuarios SET time_id = ? WHERE id_usuario IN (${placeholders})`,
          [timeId, ...ids],
        );
      }

      await connection.commit();
      const updated = await getTimeById(timeId);
      if (!updated) return res.status(500).json({ message: "Não foi possível recuperar o time atualizado." });
      res.json({ time: await buildPublicTime(updated) });
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Não foi possível editar o time." });
  }
});

app.delete("/api/times/:id", requireRole(CARGOS.SUPER_USUARIO, CARGOS.GESTOR), async (req, res) => {
  const timeId = String(req.params.id);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("UPDATE usuarios SET time_id = NULL WHERE time_id = ?", [timeId]);
    const [result] = await connection.execute<ResultSetHeader>("DELETE FROM time WHERE id_time = ?", [timeId]);

    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: "Time não encontrado." });
    }

    await connection.commit();
    res.json({ message: "Time excluído com sucesso." });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ message: "Não foi possível excluir o time." });
  } finally {
    connection.release();
  }
});



// =====================================================
// PROJETOS (rotas em projetos.ts)
// =====================================================
app.use("/api/projetos", createProjetosRouter(requireRole));

// =====================================================
// CONCLUIR ORDEM DE SERVIÇO
// =====================================================

app.patch("/api/os/:id/concluir", requireRole(CARGOS.GESTOR, CARGOS.COMERCIAL, CARGOS.SUPORTE, CARGOS.PRODUCAO, CARGOS.SOFTWARE, CARGOS.IMPLANTACAO, CARGOS.MONITORAMENTO), async (req, res) => {
  const user = res.locals.user as User;
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "Identificador da ordem de serviço inválido." });
  }

  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT o.os_status, o.os_titulo, o.id_time_responsavel, o.projeto_id,
              o.manutencao_id, t.responsavel_id AS time_responsavel_id,
              t.nome_time
         FROM os o
         LEFT JOIN time t ON t.id_time = o.id_time_responsavel
        WHERE o.os_id = ? LIMIT 1`,
      [id],
    );

    if (!rows.length) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }

    const responsavelDoTime = String(rows[0].time_responsavel_id) === String(user.id);
    const podeAcessar = podeVerOS(user, {
      id_time_responsavel: rows[0].id_time_responsavel as number | null,
      projeto_id: rows[0].projeto_id as number | null,
      manutencao_id: rows[0].manutencao_id as number | null,
      os_status: rows[0].os_status as string,
    });
    if (!podeAcessar && !(rows[0].os_status === "review" && responsavelDoTime)) {
      return res.status(404).json({ message: "Ordem de serviço não encontrada." });
    }

    if (rows[0].os_status === "concluida") {
      return res.status(409).json({ message: "Esta ordem de serviço já foi concluída." });
    }

    if (rows[0].os_status !== "review" || String(rows[0].time_responsavel_id) !== String(user.id)) {
      return res.status(403).json({ message: "Somente o responsável do time pode concluir uma OS em revisão." });
    }

    if (!isTimeMonitoramento(rows[0].departamento as string | null)) {
      return res.status(409).json({ message: "A OS precisa ser aprovada na verificação do monitoramento para ser concluída." });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute<ResultSetHeader>(
        "UPDATE os SET os_status = 'concluida' WHERE os_id = ? AND os_status = 'review'",
        [id],
      );
      if (!result.affectedRows) {
        await connection.rollback();
        return res.status(409).json({ message: "O status da OS foi alterado. Atualize a tela e tente novamente." });
      }

      const [eventRows] = await connection.execute<RowDataPacket[]>(
        "SELECT DATE_FORMAT(CURRENT_TIMESTAMP, '%d/%m/%Y %H:%i:%s') AS data_evento",
      );
      await createNotificationsForTime(connection, {
        titulo: buildOSStatusNotificationTitle("concluida"),
        mensagem: buildOSStatusEventMessage(
          id,
          rows[0].os_titulo as string,
          "concluida",
          (rows[0].nome_time as string | undefined) ?? "time responsável",
          user.name,
          (eventRows[0]?.data_evento as string | undefined) ?? "data não informada",
        ),
        timeId: Number(rows[0].id_time_responsavel),
        osId: id,
        usuarioOrigemId: user.id,
        incluirUsuarioOrigemComoDestino: true,
      });
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    return res.json({ message: "Ordem de serviço concluída com sucesso." });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Não foi possível concluir a ordem de serviço." });
  }
});

// =====================================================
// ORDENS DE SERVIÇO
// =====================================================

// Resumo das atividades da O.S. (US24) - rotas em os_resumo.ts (/api/os/:osId/resumo)
app.use("/api/os", createOsResumoRouter(requireRole));
app.use("/api/os", createOsExclusaoRouter(requireRole));
app.use("/api/os", createOrdensRouter(requireRole));

// =====================================================
// EDITAR ORDENS DE SERVIÇO
// =====================================================

app.use("/api/os-concluidas", osConcluidasRouter);;

// =====================================================
// NOTIFICAÇÕES
// =====================================================
app.use("/api/notificacoes", createNotificacoesRouter(requireAuth));

// =====================================================
// MANUTENÇÕES (rotas em manutencoes.ts)
// =====================================================
app.use("/api/manutencoes", createManutencoesRouter(requireRole));

// =====================================================
// HISTÓRICO DE ORDENS DE SERVIÇO
// =====================================================
app.use("/api/historico", createHistoricoRouter(requireRole));
app.use("/api/historico-filtro", createDataFiltroRouter(requireRole));

// =====================================================
// DASHBOARD
// =====================================================
app.use("/api/dashboard", createDashboardRouter(requireRole));

// =====================================================
// ERROS E START
// =====================================================

app.use((_req, res) => {
  res.status(404).json({ message: "Rota não encontrada." });
});

async function startServer() {
  try {
    await ensureProjectStatusSchema();
    await ensureMaintenanceStatusSchema();
    await ensureNotificationSchema();
    await ensureOsReportSchema();
    await ensureOsVerificationSchema();
    await ensureOsResumoSchema();
    await ensureAnexoRelatorioSchema();
    app.listen(PORT, () => {
      console.log(`Backend Express rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Erro ao inicializar o schema do banco de dados:", error);
    process.exit(1);
  }
}

startServer();
