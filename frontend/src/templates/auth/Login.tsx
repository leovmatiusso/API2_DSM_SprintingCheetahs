// src/pages/Login.tsx (ajuste o caminho ao seu projeto)
import "@/style/Login.css";
import { FormEvent, KeyboardEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "@/api";
import { saveSession } from "@/auth";
import Input from "@/components/ui/Input";
import PasswordInput from "@/components/PasswordInput";
import { toast } from "sonner";
import {
  CONTAS_TESTE,
  SENHA_TESTE,
  useModoApresentacao,
} from "@/demo/apresentacao";

export function showNotificationToast() {
  // mantenha seu código atual aqui
}

type Ciclo = { opcoes: string[]; indice: number };
const cicloVazio: Ciclo = { opcoes: [], indice: -1 };

export default function Login() {
  const navigate = useNavigate();
  const modoApresentacao = useModoApresentacao();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Guarda o ciclo de Tab entre um pressionamento e outro
  const cicloRef = useRef<Ciclo>(cicloVazio);

  function handleEmailChange(valor: string) {
    // Digitar recomeça o ciclo
    cicloRef.current = cicloVazio;
    setEmail(valor);
  }

  function handleEmailKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!modoApresentacao || e.key !== "Tab" || e.shiftKey) return;

    let ciclo = cicloRef.current;

    // Começando um ciclo novo
    if (ciclo.opcoes.length === 0) {
      const base = email.trim().toLowerCase();

      // Já é uma conta completa: deixa o Tab ir para a senha
      if (CONTAS_TESTE.includes(base)) return;

      const opcoes = CONTAS_TESTE.filter((conta) => conta.startsWith(base));
      if (opcoes.length === 0) return;

      ciclo = { opcoes, indice: -1 };
      cicloRef.current = ciclo;
    }

    // Já mostrou a última opção: solta o Tab para o campo de senha
    if (ciclo.indice === ciclo.opcoes.length - 1) {
      cicloRef.current = cicloVazio;
      return;
    }

    e.preventDefault();
    ciclo.indice += 1;
    setEmail(ciclo.opcoes[ciclo.indice]);
    setPassword(SENHA_TESTE);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const result = await login(email, password);
      saveSession(result);

      if (result.user.role === "gestor") {
        navigate("/dashboard/gestor", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro no login.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page @container">
      <section className="login-side">
        <form className="login-card" onSubmit={handleSubmit}>
          <h1 className="text-4xl font-bold">Entrar</h1>

          <p className="login-muted mb-5">Acesse sua conta para continuar.</p>

          <div className="flex flex-col gap-5 mb-5">
            <Input
              type="email"
              label="E-mail"
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              onKeyDown={handleEmailKeyDown}
              placeholder="seu@email.com"
              autoComplete="username"
              required
              variant="pill"
            />

            <PasswordInput
              id="senha"
              label="Senha"
              value={password}
              onChange={(value) => setPassword(value)}
              placeholder="Digite sua senha"
              required
              variant="pill"
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button type="submit" disabled={loading} className="login-button">
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>
      </section>

      <section className="login-image">
        <img src="../../img/fundo_login.png" alt="Imagem da empresa" />
      </section>
    </main>
  );
}