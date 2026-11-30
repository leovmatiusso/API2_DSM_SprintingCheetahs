import type { PoolConnection, ResultSetHeader, RowDataPacket } from "mysql2/promise";

import { pool } from "./db.js";

// Anexos de projeto, manutenção e O.S. ficam na mesma tabela "anexo".
// A coluna "relatorio" separa os PDFs gerados/enviados como relatório
// (relatório automático de projeto/manutenção e relatórios de teste da O.S.)
// dos anexos comuns, que o usuário inclui ao criar ou editar o item.

export type AlvoAnexo = "os" | "projeto" | "manutencao";

export interface AnexoPayload {
  nome_anexo?: string;
  anexo_tipo?: string;
  anexo_tamanho?: number;
  conteudo_arquivo_base64?: string;
}

export interface ArquivoAnexo {
  nome: string;
  tipo: string;
  tamanho: number;
  conteudo: Buffer;
}

const LIMITE_TOTAL_BYTES = 18 * 1024 * 1024;
const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const COLUNA: Record<AlvoAnexo, "os_id" | "projeto_id" | "manutencao_id"> = {
  os: "os_id",
  projeto: "projeto_id",
  manutencao: "manutencao_id",
};

export async function ensureAnexoRelatorioSchema(): Promise<void> {
  const [colunas] = await pool.query<RowDataPacket[]>("SHOW COLUMNS FROM anexo LIKE 'relatorio'");
  if (colunas.length) return;

  await pool.query(
    "ALTER TABLE anexo ADD COLUMN relatorio BOOLEAN NOT NULL DEFAULT FALSE AFTER id_usuario_envio",
  );
  // Relatórios de teste da O.S. sempre registram quem enviou o arquivo.
  await pool.query(
    "UPDATE anexo SET relatorio = TRUE WHERE os_id IS NOT NULL AND id_usuario_envio IS NOT NULL",
  );
  // Relatórios automáticos de projeto/manutenção usam um nome padronizado.
  await pool.query(
    `UPDATE anexo SET relatorio = TRUE
      WHERE os_id IS NULL
        AND nome_anexo REGEXP '^relatorio_(projeto|manutencao)_[0-9]+_[0-9]+[.]pdf$'`,
  );
}

// Valida o payload enviado pelo frontend (PDFs em base64). Retorna os arquivos
// prontos para gravar ou a mensagem de erro para devolver com status 400.
export function validarAnexos(anexos: unknown): ArquivoAnexo[] | string {
  if (!Array.isArray(anexos)) return "Anexos em formato inválido.";

  const arquivos: ArquivoAnexo[] = [];
  let tamanhoTotal = 0;
  for (const anexo of anexos as AnexoPayload[]) {
    const nome = anexo?.nome_anexo?.trim();
    const tipo = anexo?.anexo_tipo?.trim() || "application/pdf";
    const base64 = anexo?.conteudo_arquivo_base64;
    if (!nome || nome.length > 255 || tipo.length > 150 || typeof base64 !== "string" || !BASE64.test(base64)) {
      return "Um dos anexos está inválido.";
    }
    if (tipo.toLowerCase() !== "application/pdf") {
      return "Apenas arquivos PDF são permitidos.";
    }
    const conteudo = Buffer.from(base64, "base64");
    tamanhoTotal += conteudo.length;
    if (tamanhoTotal > LIMITE_TOTAL_BYTES) {
      return "O total de anexos não pode ultrapassar 18 MB.";
    }
    arquivos.push({ nome, tipo, tamanho: conteudo.length, conteudo });
  }
  return arquivos;
}

export async function inserirAnexos(
  connection: PoolConnection,
  alvo: AlvoAnexo,
  alvoId: string | number,
  arquivos: ArquivoAnexo[],
  usuarioId: string | null = null,
): Promise<void> {
  for (const arquivo of arquivos) {
    await connection.execute(
      `INSERT INTO anexo
        (os_id, projeto_id, manutencao_id, id_usuario_envio, nome_anexo, anexo_tipo, anexo_tamanho, conteudo_arquivo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        alvo === "os" ? alvoId : null,
        alvo === "projeto" ? alvoId : null,
        alvo === "manutencao" ? alvoId : null,
        usuarioId,
        arquivo.nome,
        arquivo.tipo,
        arquivo.tamanho,
        arquivo.conteudo,
      ],
    );
  }
}

export async function listarAnexos(alvo: AlvoAnexo, alvoId: string | number) {
  const [rows] = await pool.execute<RowDataPacket[]>(
    `SELECT anexo_id, nome_anexo, anexo_tipo, anexo_tamanho
       FROM anexo
      WHERE ${COLUNA[alvo]} = ? AND relatorio = FALSE
      ORDER BY anexo_id`,
    [String(alvoId)],
  );
  return rows.map((a) => ({
    id: String(a.anexo_id),
    nome: a.nome_anexo as string,
    tipo: a.anexo_tipo as string,
    tamanho: Number(a.anexo_tamanho ?? 0),
  }));
}

// Exclui um anexo comum (nunca um relatório) do item informado.
export async function excluirAnexo(
  alvo: AlvoAnexo,
  alvoId: string | number,
  anexoId: string,
): Promise<boolean> {
  const [result] = await pool.execute<ResultSetHeader>(
    `DELETE FROM anexo WHERE anexo_id = ? AND ${COLUNA[alvo]} = ? AND relatorio = FALSE`,
    [anexoId, String(alvoId)],
  );
  return result.affectedRows > 0;
}
