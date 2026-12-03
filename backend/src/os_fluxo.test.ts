import assert from "node:assert/strict";
import test from "node:test";

import { CARGOS } from "./cargos.js";
import { isTimeMonitoramento, isTimeSoftware, validarTransicaoOS } from "./os_fluxo.js";

test("qualquer usuário pode encaminhar uma OS ativa para Review", () => {
  assert.equal(validarTransicaoOS("aberta", "review", false), null);
  assert.equal(validarTransicaoOS("em andamento", "review", false), null);
  assert.equal(validarTransicaoOS("teste", "review", false), null);
});

test("somente o responsável decide uma OS em Review", () => {
  assert.equal(validarTransicaoOS("review", "teste", true), null);
  assert.equal(validarTransicaoOS("review", "bloqueado", true), null);
  assert.equal(validarTransicaoOS("review", "concluida", true)?.status, 409);
  assert.equal(validarTransicaoOS("review", "teste", false)?.status, 403);
  assert.equal(validarTransicaoOS("review", "concluida", false)?.status, 403);
});

test("somente o responsável libera uma OS bloqueada para Teste", () => {
  assert.equal(validarTransicaoOS("bloqueado", "teste", true), null);
  assert.equal(validarTransicaoOS("bloqueado", "teste", false)?.status, 403);
  assert.equal(validarTransicaoOS("bloqueado", "review", true)?.status, 409);
});

test("bloquear ou concluir exige Review e OS concluída não reabre", () => {
  assert.equal(validarTransicaoOS("teste", "bloqueado", true)?.status, 409);
  assert.equal(validarTransicaoOS("em andamento", "concluida", true)?.status, 409);
  assert.equal(validarTransicaoOS("concluida", "teste", true)?.status, 409);
});

test("nenhuma OS é concluída pelo status: a conclusão acontece ao registrar o resumo", () => {
  assert.equal(validarTransicaoOS("review", "concluida", true, false)?.status, 409);
  assert.equal(validarTransicaoOS("review", "concluida", true, true)?.status, 409);
  assert.match(validarTransicaoOS("review", "concluida", true, true)?.message ?? "", /registre o resumo/);
});

test("OS aprovada na verificação (Review) só sai da etapa pelo resumo do líder", () => {
  for (const novo of ["teste", "bloqueado", "concluida", "verificacao", "aberta"] as const) {
    assert.equal(validarTransicaoOS("review", novo, true, false, false, true)?.status, 409, novo);
  }
  // Inclusive para o superusuário, que antes podia reenviar para verificação.
  assert.equal(validarTransicaoOS("review", "verificacao", false, false, true, true)?.status, 409);
  // Permanecer em Review não é mudança.
  assert.equal(validarTransicaoOS("review", "review", true, false, false, true), null);
  // Sem aprovação, as regras de sempre continuam valendo.
  assert.equal(validarTransicaoOS("review", "teste", true, false, false, false), null);
  assert.equal(validarTransicaoOS("review", "verificacao", true, false, false, false), null);
});

test("responsável de qualquer time, exceto monitoramento, envia a OS em Review para verificação", () => {
  assert.equal(validarTransicaoOS("review", "verificacao", true), null);
  assert.equal(validarTransicaoOS("review", "verificacao", false)?.status, 403);
  assert.equal(validarTransicaoOS("review", "verificacao", true, true)?.status, 409);
  assert.equal(validarTransicaoOS("teste", "verificacao", true)?.status, 409);
  assert.equal(validarTransicaoOS("bloqueado", "verificacao", true)?.status, 409);
});

test("superusuário envia a OS em Review para verificação sem ser responsável", () => {
  assert.equal(validarTransicaoOS("review", "verificacao", false, false, true), null);
  assert.equal(validarTransicaoOS("review", "verificacao", false, true, true)?.status, 409);
  assert.equal(validarTransicaoOS("teste", "verificacao", false, false, true)?.status, 403);
});

test("superusuário não faz outras mudanças de status", () => {
  assert.equal(validarTransicaoOS("aberta", "review", false, false, true)?.status, 403);
  assert.equal(validarTransicaoOS("review", "teste", false, false, true)?.status, 403);
  assert.equal(validarTransicaoOS("review", "concluida", false, false, true)?.status, 403);
});

test("OS em verificação não muda de status pela rota comum", () => {
  assert.equal(validarTransicaoOS("verificacao", "concluida", true)?.status, 409);
  assert.equal(validarTransicaoOS("verificacao", "bloqueado", true)?.status, 409);
  assert.equal(validarTransicaoOS("verificacao", "teste", true)?.status, 409);
});

test("identifica times de software pelo departamento", () => {
  assert.equal(isTimeSoftware(CARGOS.SOFTWARE), true);
  assert.equal(isTimeSoftware(CARGOS.SOFTWARE.toLowerCase()), false);
  assert.equal(isTimeSoftware(CARGOS.PRODUCAO), false);
  assert.equal(isTimeSoftware(null), false);
});

test("identifica o time de monitoramento pelo valor exato do departamento", () => {
  assert.equal(isTimeMonitoramento(CARGOS.MONITORAMENTO), true);
  assert.equal(isTimeMonitoramento(CARGOS.MONITORAMENTO.toLowerCase()), false);
  assert.equal(isTimeMonitoramento(null), false);
});